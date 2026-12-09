(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  const SterilizationSystem = {
    updateChamber(chamber, dt, particles) {
      if (!chamber || chamber.sterilized || chamber.lockedUntilOrder) {
        return { cycleCompleted: false, trayCompleted: false, perfectHold: false };
      }

      const pressureOk = chamber.pressure >= chamber.safeMin && chamber.pressure <= chamber.safeMax;
      const tempOk = chamber.temperature >= chamber.targetTemp && chamber.temperature <= chamber.maxSafeTemp;

      let cycleCompleted = false;
      let trayCompleted = false;
      let perfectHold = false;

      if (pressureOk && tempOk) {
        const rate = 1 / Math.max(2, chamber.cycleDuration || 7.5);
        chamber.sterilizationProgress = Math.min(1, chamber.sterilizationProgress + rate * dt);

        // Track perfect pressure center band for bonus scoring
        const mid = (chamber.safeMin + chamber.safeMax) / 2;
        const halfBand = (chamber.safeMax - chamber.safeMin) * 0.28;
        if (Math.abs(chamber.pressure - mid) <= halfBand) {
          chamber.perfectPressureTimer += dt;
          if (chamber.perfectPressureTimer >= 2.5) {
            chamber.perfectPressureTimer = 0;
            perfectHold = true;
          }
        }

        if (chamber.sterilizationProgress >= 1) {
          chamber.completedCycles += 1;
          cycleCompleted = true;
          if (particles) {
            particles.spawnSteamBurst(chamber.x, chamber.y - 20, 16, 'rgba(69, 224, 138, 0.85)');
          }
          if (MA.Audio && typeof MA.Audio.playSterilize === 'function') {
            MA.Audio.playSterilize();
          }

          if (chamber.completedCycles >= chamber.requiredCycles) {
            chamber.sterilized = true;
            chamber.sterilizationProgress = 1;
            trayCompleted = true;
          } else {
            chamber.sterilizationProgress = 0;
          }
        }
      } else {
        // Gentle stagnation/decay if conditions fall outside safe window
        chamber.sterilizationProgress = Math.max(0, chamber.sterilizationProgress - 0.03 * dt);
      }

      return {
        cycleCompleted,
        trayCompleted,
        perfectHold
      };
    },

    updateSequentialLocks(chambers, sequentialMode) {
      if (!sequentialMode || !chambers) return;
      for (let i = 0; i < chambers.length; i++) {
        if (i === 0) {
          chambers[i].lockedUntilOrder = false;
        } else {
          chambers[i].lockedUntilOrder = !chambers[i - 1].sterilized;
        }
      }
    },

    areAllSterilized(chambers) {
      if (!chambers || chambers.length === 0) return false;
      for (let i = 0; i < chambers.length; i++) {
        if (!chambers[i].sterilized) return false;
      }
      return true;
    }
  };

  MA.SterilizationSystem = SterilizationSystem;
})(window);
