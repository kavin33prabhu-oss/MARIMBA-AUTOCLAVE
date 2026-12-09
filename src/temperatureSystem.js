(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  const TemperatureSystem = {
    updateChamber(chamber, valves, dt) {
      if (!chamber) return { atTarget: false, overheating: false, overheatFailure: false };

      let activeHeat = 0;
      for (let i = 0; i < valves.length; i++) {
        const v = valves[i];
        if (v.chamberIndex === chamber.index && v.active) {
          activeHeat += v.heatContribution;
        }
      }

      // Pressure helps sustain heat; venting cools the chamber noticeably
      const pressureWarmth = (chamber.pressure / 100) * 6.5;
      const ventCooling = chamber.ventTimer > 0 ? 18 : 0;
      const cooling = (chamber.coolingRate || 5.5) + (chamber.temperature - 65) * 0.12 + ventCooling;

      const netHeat = activeHeat + pressureWarmth - cooling;
      chamber.temperature = Math.max(40, Math.min(180, chamber.temperature + netHeat * dt));

      const atTarget = chamber.temperature >= chamber.targetTemp && chamber.temperature <= chamber.maxSafeTemp;
      const overheating = chamber.temperature > chamber.maxSafeTemp;
      const criticalOverheat = chamber.temperature >= chamber.criticalTemp;

      chamber.tempWarning = overheating;

      if (criticalOverheat) {
        chamber.overheatTimer += dt;
      } else {
        chamber.overheatTimer = Math.max(0, chamber.overheatTimer - dt * 1.4);
      }

      const overheatFailure = chamber.overheatTimer >= chamber.overheatGraceSeconds;
      return {
        atTarget,
        overheating,
        overheatFailure
      };
    }
  };

  MA.TemperatureSystem = TemperatureSystem;
})(window);
