(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  function createValve(config) {
    return {
      id: config.id,
      label: config.label || config.id,
      pitch: config.pitch || 'C4',
      x: config.x,
      y: config.y,
      baseX: config.x,
      baseY: config.y,
      radius: config.radius || 28,
      chamberIndex: config.chamberIndex || 0,
      tier: config.tier || 'upper',
      pressureContribution: config.pressureContribution != null ? config.pressureContribution : 14,
      heatContribution: config.heatContribution != null ? config.heatContribution : 11,
      cooldown: config.cooldown != null ? config.cooldown : 0.45,
      cooldownTimer: 0,
      active: Boolean(config.active),
      available: config.available !== false,
      dampened: false,
      inWindow: true,
      angle: 0,
      pulse: 0,
      orderIndex: config.orderIndex != null ? config.orderIndex : null
    };
  }

  function createChamber(config) {
    return {
      index: config.index || 0,
      id: config.id || `C${(config.index || 0) + 1}`,
      name: config.name || `Chamber ${(config.index || 0) + 1}`,
      x: config.x,
      y: config.y,
      width: config.width || 190,
      height: config.height || 170,
      pressure: config.initialPressure != null ? config.initialPressure : 28,
      safeMin: config.safeMin != null ? config.safeMin : 40,
      safeMax: config.safeMax != null ? config.safeMax : 74,
      criticalHigh: config.criticalHigh != null ? config.criticalHigh : 88,
      maxLimit: config.maxLimit != null ? config.maxLimit : 100,
      naturalDecayRate: config.naturalDecayRate != null ? config.naturalDecayRate : 5.2,
      releaseRate: config.releaseRate != null ? config.releaseRate : 26,
      autoReleaseThreshold: config.autoReleaseThreshold || null,
      pulseAmplitude: config.pulseAmplitude || 0,
      pulseFrequency: config.pulseFrequency || 1.2,
      envPressureBias: 0,
      ventTimer: 0,
      releaseCooldown: 0,
      criticalTimer: 0,
      criticalGraceSeconds: config.criticalGraceSeconds != null ? config.criticalGraceSeconds : 4.0,
      warningSoundCooldown: 0,
      pressureInSafe: false,
      pressureWarning: null,
      // Temperature properties (used by TemperatureSystem)
      temperature: config.initialTemp != null ? config.initialTemp : 70,
      targetTemp: config.targetTemp != null ? config.targetTemp : 121,
      maxSafeTemp: config.maxSafeTemp != null ? config.maxSafeTemp : 145,
      criticalTemp: config.criticalTemp != null ? config.criticalTemp : 158,
      heatingRate: config.heatingRate != null ? config.heatingRate : 14,
      coolingRate: config.coolingRate != null ? config.coolingRate : 5.5,
      tempWarning: false,
      overheatTimer: 0,
      overheatGraceSeconds: config.overheatGraceSeconds != null ? config.overheatGraceSeconds : 4.0,
      // Sterilization properties (used by SterilizationSystem)
      requiredCycles: config.requiredCycles != null ? config.requiredCycles : 1,
      completedCycles: 0,
      sterilizationProgress: 0,
      cycleDuration: config.cycleDuration != null ? config.cycleDuration : 7.5,
      sterilized: Boolean(config.isAuxiliary),
      isAuxiliary: Boolean(config.isAuxiliary),
      lockedUntilOrder: Boolean(config.lockedUntilOrder),
      perfectPressureTimer: 0
    };
  }

  const ValveSystem = {
    updateValves(valves, dt, particles) {
      for (let i = 0; i < valves.length; i++) {
        const v = valves[i];
        if (v.cooldownTimer > 0) {
          v.cooldownTimer = Math.max(0, v.cooldownTimer - dt);
        }
        if (v.pulse > 0) {
          v.pulse = Math.max(0, v.pulse - dt * 2.5);
        }
        const spinSpeed = v.active ? 3.2 : 0;
        v.angle += spinSpeed * dt;
        v.available = !v.dampened && v.inWindow;

        if (v.active && particles && Math.random() < dt * 8) {
          particles.spawnSteamBurst(v.x, v.y - 18, 1, 'rgba(242, 246, 250, 0.42)');
        }
      }
    },

    canActivate(valve) {
      return Boolean(valve && valve.available && valve.cooldownTimer <= 0);
    },

    toggleValve(valve, particles) {
      if (!valve) return { toggled: false, reason: 'missing' };
      if (!valve.available) {
        valve.pulse = 0.8;
        return { toggled: false, reason: valve.dampened ? 'dampened' : 'out_of_window' };
      }
      if (valve.cooldownTimer > 0) {
        return { toggled: false, reason: 'cooldown' };
      }

      valve.active = !valve.active;
      valve.cooldownTimer = valve.cooldown;
      valve.pulse = 1;

      if (particles) {
        particles.spawnSteamBurst(
          valve.x,
          valve.y - 16,
          valve.active ? 10 : 5,
          valve.active ? 'rgba(66, 232, 245, 0.65)' : 'rgba(242, 246, 250, 0.55)'
        );
      }

      if (MA.Audio && typeof MA.Audio.playValve === 'function') {
        MA.Audio.playValve(valve.pitch, valve.active);
      }
      return { toggled: true, active: valve.active };
    },

    findNearestValve(valves, x, tier) {
      if (!valves || valves.length === 0) return -1;
      let bestIdx = -1;
      let bestScore = Infinity;
      for (let i = 0; i < valves.length; i++) {
        const v = valves[i];
        const tierPenalty = tier && v.tier !== tier ? 140 : 0;
        const dist = Math.abs(v.x - x) + tierPenalty;
        if (dist < bestScore) {
          bestScore = dist;
          bestIdx = i;
        }
      }
      return bestIdx;
    },

    hitTestValve(valves, px, py) {
      for (let i = 0; i < valves.length; i++) {
        const v = valves[i];
        const dx = px - v.x;
        const dy = py - v.y;
        const hitR = v.radius + 10;
        if (dx * dx + dy * dy <= hitR * hitR) {
          return i;
        }
      }
      return -1;
    }
  };

  const ChamberSystem = {
    updateCooldowns(chambers, dt) {
      for (let i = 0; i < chambers.length; i++) {
        if (chambers[i].releaseCooldown > 0) {
          chambers[i].releaseCooldown = Math.max(0, chambers[i].releaseCooldown - dt);
        }
      }
    },

    hitTestChamber(chambers, px, py) {
      for (let i = 0; i < chambers.length; i++) {
        const c = chambers[i];
        if (
          px >= c.x - c.width / 2 &&
          px <= c.x + c.width / 2 &&
          py >= c.y - c.height / 2 - 26 &&
          py <= c.y + c.height / 2
        ) {
          return i;
        }
      }
      return -1;
    },

    hitTestVentButton(chambers, px, py) {
      for (let i = 0; i < chambers.length; i++) {
        const c = chambers[i];
        const vx = c.x;
        const vy = c.y - c.height / 2 - 14;
        if (Math.abs(px - vx) <= 44 && Math.abs(py - vy) <= 16) {
          return i;
        }
      }
      return -1;
    },

    findNearestChamber(chambers, x) {
      let best = 0;
      let bestDist = Infinity;
      for (let i = 0; i < chambers.length; i++) {
        const d = Math.abs(chambers[i].x - x);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      }
      return best;
    }
  };

  function createOperator(startX = 640) {
    return {
      x: startX,
      y: 556,
      vx: 0,
      speed: 380,
      width: 44,
      height: 60,
      facing: 1,
      selectedTier: 'upper',
      selectedValveIndex: 0,
      selectedChamberIndex: 0,
      damage: 0,
      maxDamage: 100,
      invulnTimer: 0,
      strikeTimer: 0,
      walkPhase: 0
    };
  }

  MA.AutoclaveEntities = {
    createValve,
    createChamber,
    createOperator,
    ValveSystem,
    ChamberSystem
  };
})(window);
