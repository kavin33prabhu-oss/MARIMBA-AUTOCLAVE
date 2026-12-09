(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  const POINTS = {
    STERILIZATION_CYCLE: 500,
    PERFECT_PRESSURE: 150,
    CRYSTAL_BALANCE: 200,
    NO_DAMAGE: 250,
    WITHIN_TIME_TARGET: 150,
    NO_RESTART: 100
  };

  const PENALTIES = {
    PRESSURE_INSTABILITY: 50,
    CRYSTAL_WARNING: 25,
    MECHANICAL_COLLISION: 75
  };

  const Scoring = {
    POINTS,
    PENALTIES,

    createTracker() {
      return {
        score: 0,
        bonuses: [],
        penaltiesCount: {
          pressure: 0,
          crystal: 0,
          collision: 0
        },
        hadDamage: false,
        hadCrystalWarning: false,
        perfectPressureAwardedCount: 0
      };
    },

    addPoints(tracker, amount) {
      if (!tracker) return 0;
      tracker.score = Math.max(0, tracker.score + amount);
      return tracker.score;
    },

    awardCycle(tracker) {
      this.addPoints(tracker, POINTS.STERILIZATION_CYCLE);
      tracker.bonuses.push({ label: 'Sterilization Cycle', points: POINTS.STERILIZATION_CYCLE });
    },

    awardPerfectPressure(tracker) {
      if (tracker.perfectPressureAwardedCount >= 4) return;
      tracker.perfectPressureAwardedCount += 1;
      this.addPoints(tracker, POINTS.PERFECT_PRESSURE);
      tracker.bonuses.push({ label: 'Perfect Pressure Hold', points: POINTS.PERFECT_PRESSURE });
    },

    applyPressureInstability(tracker) {
      tracker.penaltiesCount.pressure += 1;
      this.addPoints(tracker, -PENALTIES.PRESSURE_INSTABILITY);
    },

    applyCrystalWarning(tracker) {
      tracker.hadCrystalWarning = true;
      tracker.penaltiesCount.crystal += 1;
      this.addPoints(tracker, -PENALTIES.CRYSTAL_WARNING);
    },

    applyCollisionPenalty(tracker) {
      tracker.hadDamage = true;
      tracker.penaltiesCount.collision += 1;
      this.addPoints(tracker, -PENALTIES.MECHANICAL_COLLISION);
    },

    finalizeLevel(tracker, options) {
      const opts = options || {};
      const elapsed = opts.elapsed || 0;
      const timeTarget = opts.timeTarget || 75;
      const hasCrystal = Boolean(opts.hasCrystal);
      const restarted = Boolean(opts.restarted);

      if (!tracker.hadDamage) {
        this.addPoints(tracker, POINTS.NO_DAMAGE);
        tracker.bonuses.push({ label: 'No Damage Bonus', points: POINTS.NO_DAMAGE });
      }
      if (elapsed <= timeTarget) {
        this.addPoints(tracker, POINTS.WITHIN_TIME_TARGET);
        tracker.bonuses.push({ label: 'Speed Target Bonus', points: POINTS.WITHIN_TIME_TARGET });
      }
      if (hasCrystal && !tracker.hadCrystalWarning) {
        this.addPoints(tracker, POINTS.CRYSTAL_BALANCE);
        tracker.bonuses.push({ label: 'Crystal Balance Bonus', points: POINTS.CRYSTAL_BALANCE });
      }
      if (!restarted) {
        this.addPoints(tracker, POINTS.NO_RESTART);
        tracker.bonuses.push({ label: 'First-Try Clean Run', points: POINTS.NO_RESTART });
      }

      const rank = this.calculateRank(tracker, opts);
      return {
        score: tracker.score,
        rank,
        bonuses: tracker.bonuses.slice(),
        time: elapsed
      };
    },

    calculateRank(tracker, opts) {
      const totalCycles = Math.max(1, opts.totalCycles || 1);
      const expectedBase = totalCycles * POINTS.STERILIZATION_CYCLE + 500;
      const ratio = tracker.score / expectedBase;
      const totalPenalties =
        tracker.penaltiesCount.pressure +
        tracker.penaltiesCount.crystal +
        tracker.penaltiesCount.collision;

      if (ratio >= 1.15 && totalPenalties === 0) return 'S';
      if (ratio >= 0.98 && totalPenalties <= 2) return 'A';
      if (ratio >= 0.8) return 'B';
      if (ratio >= 0.6) return 'C';
      return 'D';
    }
  };

  MA.Scoring = Scoring;
})(window);
