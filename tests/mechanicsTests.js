(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  function runMechanicsTests(assert) {
    const AE = MA.AutoclaveEntities;

    // 1. Valve activation & cooldown
    const v1 = AE.createValve({ id: 'V1', pitch: 'C4', x: 300, y: 400, cooldown: 0.5 });
    const particles = MA.Physics.createParticleSystem();
    const res1 = AE.ValveSystem.toggleValve(v1, particles);
    assert.ok(res1.toggled && v1.active, 'Valve toggles on');
    const res2 = AE.ValveSystem.toggleValve(v1, particles);
    assert.ok(!res2.toggled && res2.reason === 'cooldown', 'Valve blocks double-trigger during cooldown');
    AE.ValveSystem.updateValves([v1], 0.6, particles);
    assert.ok(v1.cooldownTimer === 0, 'Valve cooldown recovers after dt');

    // 2. Pressure & Temperature & Sterilization gate
    const c1 = AE.createChamber({
      index: 0,
      id: 'T1',
      x: 500,
      y: 280,
      initialPressure: 55,
      safeMin: 40,
      safeMax: 75,
      initialTemp: 90,
      targetTemp: 118,
      requiredCycles: 1,
      cycleDuration: 4.0
    });
    // Below targetTemp, sterilization should not advance
    const sCold = MA.SterilizationSystem.updateChamber(c1, 0.5, particles);
    assert.ok(!sCold.cycleCompleted && c1.sterilizationProgress === 0, 'Sterilization blocked below target temperature');

    // Heat up chamber with active valve
    for (let step = 0; step < 300; step++) {
      MA.PressureSystem.updateChamber(c1, [v1], 1 / 60, step / 60, particles);
      MA.TemperatureSystem.updateChamber(c1, [v1], 1 / 60);
    }
    assert.ok(c1.temperature >= c1.targetTemp, 'Active valve heats chamber above targetTemp');

    // Release steam lowers pressure
    const beforeRelease = c1.pressure;
    MA.PressureSystem.releaseSteam(c1, particles);
    assert.ok(c1.pressure < beforeRelease, 'Steam release reduces chamber pressure');

    // 3. Crystal balance physics
    const crystal = MA.CrystalBalance.createState({ cx: 640, cy: 175, initialAngle: 0.28, initialOffset: 0.1 });
    for (let i = 0; i < 90; i++) {
      MA.CrystalBalance.update(crystal, [], null, 1 / 60, i / 60);
    }
    assert.ok(crystal.crystalOffset > 0.1, 'Positive beam tilt slides crystal right via gravity');

    const fallCrystal = MA.CrystalBalance.createState({ cx: 640, cy: 175, initialAngle: 0.35, initialOffset: 0.99, driftAmp: 0 });
    fallCrystal.crystalVel = 0.5;
    const fRes = MA.CrystalBalance.update(fallCrystal, [], null, 0.1, 0);
    assert.ok(fRes.fallen, 'Crystal fall triggers when exceeding safe beam edge');

    // 4. Acoustic dampener warning & lock
    const damp = MA.AcousticDampener.createState({
      nodes: [{ id: 'D1', x: 400, y: 500, targetValves: [0], interval: 6.0, warnDuration: 1.5, activeDuration: 2.0, phaseOffset: 0 }]
    });
    const dWarn = MA.AcousticDampener.update(damp, [v1], 0.016, 3.0);
    assert.ok(dWarn.anyWarning && !v1.dampened, 'Dampener warns before locking valve');
    const dLock = MA.AcousticDampener.update(damp, [v1], 0.016, 4.6);
    assert.ok(dLock.anyActive && v1.dampened, 'Dampener temporarily locks targeted valve');

    // 5. Collision & Obstacles
    assert.ok(MA.Collision.circleCircle(10, 10, 10, 20, 10, 5), 'Circle-circle collision detects overlap');
    assert.ok(!MA.Collision.circleCircle(10, 10, 5, 40, 10, 5), 'Circle-circle returns false when separated');
    assert.ok(MA.Collision.circleRect(15, 15, 10, 20, 10, 30, 30), 'Circle-rect collision detects overlap');

    // 6. Shared manifold cross-flow
    const manifold = MA.PressureSystem.createSharedManifold({
      initialReserve: 100,
      crossFlowRate: 0.2,
      links: [[0, 1]]
    });
    const chA = AE.createChamber({ index: 0, x: 300, y: 260, initialPressure: 70 });
    const chB = AE.createChamber({ index: 1, x: 700, y: 260, initialPressure: 30 });
    manifold.update([chA, chB], [], 1 / 60);
    assert.ok(manifold.getChamberFlow(chA) < 0 && manifold.getChamberFlow(chB) > 0, 'Shared manifold equalizes pressure between linked nodes');
  }

  MA.Tests = MA.Tests || {};
  MA.Tests.runMechanicsTests = runMechanicsTests;
})(window);
