(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  const Obstacles = {
    createState(config) {
      if (!config) return null;
      return {
        mallets: (config.mallets || []).map((m) => ({
          anchorX: m.anchorX,
          anchorY: m.anchorY,
          length: m.length || 240,
          radius: m.radius || 20,
          speed: m.speed || 1.8,
          amplitude: m.amplitude || 0.55,
          phase: m.phase || 0,
          damage: m.damage || 25,
          headX: m.anchorX,
          headY: m.anchorY + (m.length || 240),
          angle: 0,
          warning: false
        })),
        movingValves: config.movingValves || [],
        rotatingPlatforms: (config.rotatingPlatforms || []).map((p) => ({
          cx: p.cx,
          cy: p.cy,
          radius: p.radius || 95,
          speed: p.speed || 0.75,
          angle: p.phase || 0,
          valveIndices: p.valveIndices || [],
          windowHalfAngle: p.windowHalfAngle || 0.9
        })),
        movingPipes: (config.movingPipes || []).map((mp) => ({
          x: mp.x,
          baseX: mp.x,
          y: mp.y,
          width: mp.width || 38,
          height: mp.height || 130,
          rangeX: mp.rangeX || 140,
          speed: mp.speed || 1.3,
          phase: mp.phase || 0,
          jetActive: false,
          damage: mp.damage || 22
        })),
        pressureZones: (config.pressureZones || []).map((pz) => ({
          x: pz.x,
          y: pz.y,
          width: pz.width || 220,
          chamberIndex: pz.chamberIndex || 0,
          period: pz.period || 7.0,
          phase: pz.phase || 0,
          biasAmount: pz.biasAmount || 8,
          active: false
        }))
      };
    },

    update(state, valves, chambers, operator, dt, time, particles) {
      if (!state) return { hitOperator: false, damageTaken: 0 };

      let hitOperator = false;
      let damageTaken = 0;

      if (operator && operator.invulnTimer > 0) {
        operator.invulnTimer = Math.max(0, operator.invulnTimer - dt);
      }

      // 1. Swinging mechanical mallets
      for (let i = 0; i < state.mallets.length; i++) {
        const m = state.mallets[i];
        m.angle = Math.sin(time * m.speed + m.phase) * m.amplitude;
        m.headX = m.anchorX + Math.sin(m.angle) * m.length;
        m.headY = m.anchorY + Math.cos(m.angle) * m.length;
        m.warning = m.headY >= 470;

        if (operator && operator.invulnTimer <= 0 && MA.Collision) {
          if (MA.Collision.circleCircle(operator.x, operator.y - 6, 20, m.headX, m.headY, m.radius)) {
            hitOperator = true;
            damageTaken += m.damage;
            operator.invulnTimer = 1.4;
            if (particles) {
              particles.spawnSteamBurst(operator.x, operator.y - 10, 12, 'rgba(255, 77, 90, 0.8)');
            }
          }
        }
      }

      // 2. Oscillating moving valve platforms & timed interaction windows
      for (let i = 0; i < state.movingValves.length; i++) {
        const mv = state.movingValves[i];
        const v = valves[mv.valveIndex];
        if (!v) continue;
        const offset = Math.sin(time * (mv.speed || 1.1) + (mv.phase || 0));
        v.x = v.baseX + offset * (mv.rangeX || 75);
        v.y = v.baseY + Math.cos(time * (mv.speed || 1.1) + (mv.phase || 0)) * (mv.rangeY || 22);
        if (mv.windowWidth != null) {
          v.inWindow = Math.abs(offset) <= mv.windowWidth;
        } else {
          v.inWindow = true;
        }
      }

      // 3. Rotating mechanical platforms (Levels 8 & 10)
      for (let i = 0; i < state.rotatingPlatforms.length; i++) {
        const rp = state.rotatingPlatforms[i];
        rp.angle += rp.speed * dt;
        const count = rp.valveIndices.length;
        for (let k = 0; k < count; k++) {
          const v = valves[rp.valveIndices[k]];
          if (!v) continue;
          const a = rp.angle + (k * Math.PI * 2) / Math.max(1, count);
          v.x = rp.cx + Math.cos(a) * rp.radius;
          v.y = rp.cy + Math.sin(a) * rp.radius;
          // Safe interaction window when valve is on the lower/accessible half of the rotation
          const normY = Math.sin(a);
          v.inWindow = normY >= -0.35;
        }
      }

      // 4. Moving steam pipes (Levels 8 & 10)
      for (let i = 0; i < state.movingPipes.length; i++) {
        const mp = state.movingPipes[i];
        mp.x = mp.baseX + Math.sin(time * mp.speed + mp.phase) * mp.rangeX;
        mp.jetActive = Math.sin(time * 2.4 + mp.phase) > 0.15;
        if (mp.jetActive && particles && Math.random() < dt * 10) {
          particles.spawnSteamBurst(mp.x, mp.y + mp.height / 2, 1, 'rgba(255, 170, 43, 0.55)');
        }
        if (mp.jetActive && operator && operator.invulnTimer <= 0 && MA.Collision) {
          if (
            MA.Collision.circleRect(
              operator.x,
              operator.y - 4,
              18,
              mp.x - mp.width / 2,
              mp.y,
              mp.width,
              mp.height
            )
          ) {
            hitOperator = true;
            damageTaken += mp.damage;
            operator.invulnTimer = 1.4;
          }
        }
      }

      // 5. Environmental pressure zones
      for (let i = 0; i < chambers.length; i++) {
        chambers[i].envPressureBias = 0;
      }
      for (let i = 0; i < state.pressureZones.length; i++) {
        const pz = state.pressureZones[i];
        const cycle = Math.sin((time / pz.period) * Math.PI * 2 + pz.phase);
        pz.active = cycle > 0.35;
        if (pz.active && chambers[pz.chamberIndex]) {
          chambers[pz.chamberIndex].envPressureBias += pz.biasAmount;
        }
      }

      if (hitOperator && operator) {
        operator.damage = Math.min(operator.maxDamage, operator.damage + damageTaken);
        if (MA.Audio && typeof MA.Audio.playWarning === 'function') {
          MA.Audio.playWarning();
        }
      }

      return {
        hitOperator,
        damageTaken,
        excessiveDamage: operator ? operator.damage >= operator.maxDamage : false
      };
    }
  };

  MA.Obstacles = Obstacles;
})(window);
