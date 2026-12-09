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
      tier: config.tier || 'upper', // 'upper' | 'lower'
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
      walkPhase: 0
    };
  }

  MA.AutoclaveEntities = {
    createValve,
    createOperator,
    ValveSystem
  };
})(window);
