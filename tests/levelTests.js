(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  function runLevelTests(assert) {
    const allMeta = MA.Levels.getAll();
    assert.equal(allMeta.length, 10, 'Exactly 10 levels exist in catalog');

    const seenNames = new Set();
    const signatures = new Set();

    for (let i = 0; i < 10; i++) {
      const built = MA.Levels.buildLevel(i);
      assert.ok(built && built.meta, `Level ${i + 1} builds cleanly`);
      assert.ok(!seenNames.has(built.meta.name), `Level ${i + 1} has unique name: ${built.meta.name}`);
      seenNames.add(built.meta.name);

      assert.ok(built.chambers.length >= 1, `Level ${i + 1} has at least 1 chamber`);
      assert.ok(built.valves.length >= 2, `Level ${i + 1} has at least 2 valves`);

      // Verify each level has a distinct gameplay configuration signature
      const sig = JSON.stringify({
        chambers: built.chambers.map((c) => [c.x, c.safeMin, c.safeMax, c.requiredCycles, c.pulseAmplitude > 0, c.isAuxiliary]),
        valves: built.valves.length,
        seq: built.sequentialMode,
        crystal: built.hasCrystal,
        damp: Boolean(built.dampenerConfig),
        obs: built.obstacleConfig ? Object.keys(built.obstacleConfig) : [],
        manifold: Boolean(built.sharedManifoldConfig),
        timeLimit: built.timeLimit
      });
      assert.ok(!signatures.has(sig), `Level ${i + 1} has unique mechanical configuration`);
      signatures.add(sig);

      // Simulate an intelligent operator playing each level to completion!
      const result = simulatePlayableLevel(built);
      assert.ok(
        result.completed,
        `Level ${i + 1} (${built.meta.name}) completes cleanly in simulation (time=${result.time.toFixed(1)}s, reason=${result.reason})`
      );
    }
  }

  // Headless closed-loop bot simulation verifying every level is genuinely winnable
  function simulatePlayableLevel(built) {
    const chambers = built.chambers;
    const valves = built.valves;
    const particles = MA.Physics.createParticleSystem();
    const crystal = built.crystalConfig ? MA.CrystalBalance.createState(built.crystalConfig) : null;
    const dampeners = built.dampenerConfig ? MA.AcousticDampener.createState(built.dampenerConfig) : null;
    const obstacles = built.obstacleConfig ? MA.Obstacles.createState(built.obstacleConfig) : null;
    const manifold = built.sharedManifoldConfig ? MA.PressureSystem.createSharedManifold(built.sharedManifoldConfig) : null;
    const operator = MA.AutoclaveEntities.createOperator(640);

    const dt = 1 / 60;
    const maxTime = built.timeLimit ? built.timeLimit - 1 : 120;
    const maxSteps = 15000;
    const startWall = Date.now();
    const wallTimeoutMs = 2500;
    let steps = 0;
    let t = 0;

    while (t < maxTime && steps < maxSteps) {
      steps++;
      if (steps % 500 === 0 && Date.now() - startWall > wallTimeoutMs) {
        return { completed: false, time: t, reason: 'wall_timeout' };
      }
      t += dt;

      if (dampeners) MA.AcousticDampener.update(dampeners, valves, dt, t);
      if (crystal) {
        // Move operator slightly to help counterweight crystal
        operator.x = MA.Physics.clamp(640 - crystal.crystalOffset * 280, 120, 1160);
        const cRes = MA.CrystalBalance.update(crystal, valves, operator, dt, t);
        if (cRes.fallen) return { completed: false, time: t, reason: 'crystal_fallen' };
      }
      if (obstacles) {
        // Keep operator clear of hazards when no crystal
        if (!crystal) operator.x = 640;
        const oRes = MA.Obstacles.update(obstacles, valves, chambers, null, dt, t, particles);
        if (oRes.excessiveDamage) return { completed: false, time: t, reason: 'damage' };
      }

      MA.AutoclaveEntities.ValveSystem.updateValves(valves, dt, particles);
      MA.AutoclaveEntities.ChamberSystem.updateCooldowns(chambers, dt);
      if (manifold) manifold.update(chambers, valves, dt);

      MA.SterilizationSystem.updateSequentialLocks(chambers, built.sequentialMode);

      // Simple smart operator controller: keep each active chamber inside safeMin..safeMax & targetTemp
      for (let ci = 0; ci < chambers.length; ci++) {
        const ch = chambers[ci];
        if (ch.sterilized || ch.lockedUntilOrder) {
          // Turn off valves for completed/locked chambers
          for (let vi = 0; vi < valves.length; vi++) {
            if (valves[vi].chamberIndex === ch.index && valves[vi].active && MA.AutoclaveEntities.ValveSystem.canActivate(valves[vi])) {
              MA.AutoclaveEntities.ValveSystem.toggleValve(valves[vi], particles);
            }
          }
          continue;
        }

        const midP = (ch.safeMin + ch.safeMax) / 2;
        const needHeatOrPressure = ch.pressure < midP || ch.temperature < ch.targetTemp + 4;
        const tooHigh = ch.pressure > ch.safeMax - 4 || ch.temperature > ch.maxSafeTemp - 6;

        if (ch.pressure > ch.safeMax + 2) {
          MA.PressureSystem.releaseSteam(ch, particles);
        }

        for (let vi = 0; vi < valves.length; vi++) {
          const v = valves[vi];
          if (v.chamberIndex !== ch.index) continue;
          if (!MA.AutoclaveEntities.ValveSystem.canActivate(v)) continue;
          if (tooHigh && v.active) {
            MA.AutoclaveEntities.ValveSystem.toggleValve(v, particles);
          } else if (needHeatOrPressure && !tooHigh && !v.active) {
            MA.AutoclaveEntities.ValveSystem.toggleValve(v, particles);
          }
        }
      }

      for (let ci = 0; ci < chambers.length; ci++) {
        const pRes = MA.PressureSystem.updateChamber(chambers[ci], valves, dt, t, particles, manifold);
        if (pRes.criticalFailure) return { completed: false, time: t, reason: `pressure_fail_${chambers[ci].id}` };
        const tRes = MA.TemperatureSystem.updateChamber(chambers[ci], valves, dt);
        if (tRes.overheatFailure) return { completed: false, time: t, reason: `overheat_${chambers[ci].id}` };
        MA.SterilizationSystem.updateChamber(chambers[ci], dt, particles);
      }

      if (MA.SterilizationSystem.areAllSterilized(chambers)) {
        return { completed: true, time: t, reason: 'ok' };
      }
    }

    return { completed: false, time: t, reason: 'timeout' };
  }

  MA.Tests = MA.Tests || {};
  MA.Tests.runLevelTests = runLevelTests;
})(window);
