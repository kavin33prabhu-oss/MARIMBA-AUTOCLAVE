(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  const PressureSystem = {
    updateChamber(chamber, valves, dt, time, particles, sharedManifold = null) {
      if (!chamber) return { warning: false, criticalFailure: false, instabilityTick: false };

      let activeValveGain = 0;
      for (let i = 0; i < valves.length; i++) {
        const v = valves[i];
        if (v.chamberIndex === chamber.index && v.active) {
          activeValveGain += v.pressureContribution;
        }
      }

      // Optional shared manifold contribution (used in multi-node levels 7-10)
      let manifoldDelta = 0;
      if (sharedManifold && typeof sharedManifold.getChamberFlow === 'function') {
        manifoldDelta = sharedManifold.getChamberFlow(chamber);
      }

      // Optional dynamic pressure pulse wave (levels 3, 8, 9, 10)
      let pulseDelta = 0;
      if (chamber.pulseAmplitude > 0) {
        pulseDelta = Math.sin(time * (chamber.pulseFrequency || 1.2) + chamber.index * 1.3) * chamber.pulseAmplitude;
      }

      // Optional environmental pressure zone surge
      const envDelta = chamber.envPressureBias || 0;

      // Natural steam bleed & manual vent decay
      const bleed = chamber.naturalDecayRate != null ? chamber.naturalDecayRate : 5.5;
      const manualVent = chamber.ventTimer > 0 ? chamber.releaseRate : 0;
      if (chamber.ventTimer > 0) {
        chamber.ventTimer = Math.max(0, chamber.ventTimer - dt);
      }

      const netRate = activeValveGain + manifoldDelta + pulseDelta + envDelta - bleed - manualVent;
      chamber.pressure = Math.max(0, Math.min(chamber.maxLimit, chamber.pressure + netRate * dt));

      // Automatic safety relief (if level uses auto-release threshold)
      if (chamber.autoReleaseThreshold && chamber.pressure >= chamber.autoReleaseThreshold) {
        chamber.pressure = Math.max(chamber.safeMin, chamber.pressure - 18);
        if (particles) {
          particles.spawnSteamBurst(chamber.x, chamber.y - chamber.height / 2 - 12, 12, 'rgba(255, 224, 138, 0.8)');
        }
        if (MA.Audio && typeof MA.Audio.playSteamRelease === 'function') {
          MA.Audio.playSteamRelease();
        }
      }

      // Evaluate safe / warning / critical states
      const inSafe = chamber.pressure >= chamber.safeMin && chamber.pressure <= chamber.safeMax;
      const overMax = chamber.pressure > chamber.safeMax;
      const underMin = chamber.pressure < chamber.safeMin;
      const nearCriticalHigh = chamber.pressure >= chamber.criticalHigh;

      chamber.pressureInSafe = inSafe;
      chamber.pressureWarning = overMax ? 'HIGH' : underMin && chamber.sterilizationProgress > 0.05 ? 'LOW' : null;

      let instabilityTick = false;
      if (nearCriticalHigh) {
        chamber.criticalTimer += dt;
        if (chamber.warningSoundCooldown <= 0) {
          chamber.warningSoundCooldown = 1.2;
          instabilityTick = true;
          if (MA.Audio && typeof MA.Audio.playWarning === 'function') {
            MA.Audio.playWarning();
          }
        }
      } else {
        chamber.criticalTimer = Math.max(0, chamber.criticalTimer - dt * 1.6);
      }

      if (chamber.warningSoundCooldown > 0) {
        chamber.warningSoundCooldown = Math.max(0, chamber.warningSoundCooldown - dt);
      }

      const criticalFailure = chamber.criticalTimer >= chamber.criticalGraceSeconds;
      return {
        inSafe,
        warning: chamber.pressureWarning,
        criticalFailure,
        instabilityTick
      };
    },

    releaseSteam(chamber, particles) {
      if (!chamber) return false;
      if (chamber.releaseCooldown > 0) return false;
      chamber.ventTimer = 0.55;
      chamber.releaseCooldown = 0.4;
      chamber.pressure = Math.max(0, chamber.pressure - 12);

      if (particles) {
        particles.spawnSteamBurst(chamber.x, chamber.y - chamber.height / 2 - 10, 14, 'rgba(242, 246, 250, 0.85)');
      }
      if (MA.Audio && typeof MA.Audio.playSteamRelease === 'function') {
        MA.Audio.playSteamRelease();
      }
      return true;
    }
  };

  MA.PressureSystem = PressureSystem;
})(window);
