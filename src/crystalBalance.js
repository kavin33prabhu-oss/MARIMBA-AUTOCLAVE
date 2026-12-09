(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  const CrystalBalance = {
    createState(config) {
      const cfg = config || {};
      return {
        cx: cfg.cx || 640,
        cy: cfg.cy || 175,
        beamWidth: cfg.beamWidth || 320,
        maxAngle: cfg.maxAngle || 0.36, // radians (~20.6 deg)
        angle: cfg.initialAngle || 0.04,
        angularVel: 0,
        crystalOffset: cfg.initialOffset || 0, // -1 .. +1 normalized along half-beam
        crystalVel: 0,
        safeZone: cfg.safeZone != null ? cfg.safeZone : 0.62,
        warningZone: cfg.warningZone != null ? cfg.warningZone : 0.72,
        fallThreshold: cfg.fallThreshold != null ? cfg.fallThreshold : 1.02,
        gravityAccel: cfg.gravityAccel || 2.15,
        steamTorque: cfg.steamTorque || 0.55,
        driftFreq: cfg.driftFreq || 0.85,
        driftAmp: cfg.driftAmp || 0.14,
        warningActive: false,
        warningSoundCooldown: 0,
        fallen: false
      };
    },

    update(state, valves, operator, dt, time) {
      if (!state || state.fallen) {
        return { warningTriggered: false, fallen: Boolean(state && state.fallen) };
      }

      // Left/right valves apply torque based on their side relative to beam center
      let valveTorque = 0;
      for (let i = 0; i < valves.length; i++) {
        const v = valves[i];
        if (!v.active) continue;
        const side = Math.sign(v.baseX - state.cx);
        valveTorque += side * state.steamTorque;
      }

      // Operator subtle counterweight when moving on left/right side of stage
      let operatorTorque = 0;
      if (operator) {
        const opSide = (operator.x - state.cx) / 480;
        operatorTorque = opSide * 0.24;
      }

      // Gentle harmonic steam vibration on the beam
      const harmonicTorque = Math.sin(time * state.driftFreq) * state.driftAmp;

      // Crystal weight also pulls the beam slightly toward the side it is on
      const weightTorque = state.crystalOffset * 0.35;

      // Restoring spring keeps beam controllable
      const springTorque = -state.angle * 1.45;

      const angularAccel = valveTorque + operatorTorque + harmonicTorque + weightTorque + springTorque;
      state.angularVel = (state.angularVel + angularAccel * dt) * 0.94;
      state.angle = Math.max(-state.maxAngle, Math.min(state.maxAngle, state.angle + state.angularVel * dt));

      // Gravity slides crystal along the tilted beam
      const slideAccel = Math.sin(state.angle) * state.gravityAccel;
      state.crystalVel = (state.crystalVel + slideAccel * dt) * 0.965;
      state.crystalOffset += state.crystalVel * dt;

      const absOffset = Math.abs(state.crystalOffset);
      const wasWarning = state.warningActive;
      state.warningActive = absOffset >= state.warningZone;

      if (state.warningSoundCooldown > 0) {
        state.warningSoundCooldown = Math.max(0, state.warningSoundCooldown - dt);
      }

      let warningTriggered = false;
      if (state.warningActive && (!wasWarning || state.warningSoundCooldown <= 0)) {
        warningTriggered = true;
        state.warningSoundCooldown = 1.6;
        if (MA.Audio && typeof MA.Audio.playCrystalWarning === 'function') {
          MA.Audio.playCrystalWarning();
        }
      }

      if (absOffset >= state.fallThreshold) {
        state.fallen = true;
      }

      return {
        warningTriggered,
        fallen: state.fallen,
        stabilityPct: Math.max(0, Math.round((1 - Math.min(1, absOffset / state.fallThreshold)) * 100))
      };
    }
  };

  MA.CrystalBalance = CrystalBalance;
})(window);
