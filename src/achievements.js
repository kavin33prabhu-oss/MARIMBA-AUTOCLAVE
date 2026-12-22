(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  const CATALOG = [
    {
      id: 'first_victory',
      title: 'First Victory',
      description: 'Complete Level 1: First Steam Symphony.',
      icon: '🎵',
      reward: '+100 Prestige'
    },
    {
      id: 'crystal_collector',
      title: 'Crystal Collector',
      description: 'Complete a crystal level with zero balance warnings.',
      icon: '💎',
      reward: '+200 Prestige'
    },
    {
      id: 'perfect_pressure',
      title: 'Perfect Pressure',
      description: 'Hold steam pressure in the center band to earn a Perfect Pressure bonus.',
      icon: '⏱️',
      reward: '+150 Prestige'
    },
    {
      id: 'rhythm_master',
      title: 'Rhythm Master',
      description: 'Achieve an S Rank performance rating on any level.',
      icon: '🏆',
      reward: '+250 Prestige'
    },
    {
      id: 'eight_level_champion',
      title: 'Eight-Level Champion',
      description: 'Complete Levels 1 through 8 across four amphitheater worlds.',
      icon: '🔥',
      reward: '+400 Prestige'
    },
    {
      id: 'grand_maestro',
      title: 'Grand Marimba Maestro',
      description: 'Stabilize all 10 levels and restore the Grand Marimba.',
      icon: '👑',
      reward: '+600 Prestige'
    }
  ];

  const Achievements = {
    getCatalog() {
      return CATALOG;
    },

    isUnlocked(id) {
      if (!MA.Progression || !MA.Progression.data || !MA.Progression.data.achievements) {
        return false;
      }
      return Boolean(MA.Progression.data.achievements[id]);
    },

    getUnlockedCount() {
      let count = 0;
      for (let i = 0; i < CATALOG.length; i++) {
        if (this.isUnlocked(CATALOG[i].id)) count++;
      }
      return count;
    },

    unlock(id) {
      if (this.isUnlocked(id)) return false;
      const entry = CATALOG.find((a) => a.id === id);
      if (!entry) return false;

      if (MA.Progression && typeof MA.Progression.unlockAchievement === 'function') {
        MA.Progression.unlockAchievement(id);
      }
      if (MA.UI && typeof MA.UI.showAchievementNotification === 'function') {
        MA.UI.showAchievementNotification(entry);
      }
      return true;
    },

    evaluateOnPerfectPressure() {
      this.unlock('perfect_pressure');
    },

    evaluateOnLevelComplete(levelNum, summary, tracker, hasCrystal) {
      const unlockedNow = [];
      if (levelNum >= 1 && this.unlock('first_victory')) unlockedNow.push('first_victory');
      if (hasCrystal && tracker && !tracker.hadCrystalWarning && this.unlock('crystal_collector')) {
        unlockedNow.push('crystal_collector');
      }
      if (tracker && tracker.perfectPressureAwardedCount > 0 && this.unlock('perfect_pressure')) {
        unlockedNow.push('perfect_pressure');
      }
      if (summary && summary.rank === 'S' && this.unlock('rhythm_master')) {
        unlockedNow.push('rhythm_master');
      }

      if (MA.Progression) {
        let clearedOneToEight = true;
        for (let i = 1; i <= 8; i++) {
          if (!MA.Progression.isLevelCompleted(i)) {
            clearedOneToEight = false;
            break;
          }
        }
        if (clearedOneToEight && this.unlock('eight_level_champion')) {
          unlockedNow.push('eight_level_champion');
        }
        if (MA.Progression.getCompletedLevelsCount() >= 10 && this.unlock('grand_maestro')) {
          unlockedNow.push('grand_maestro');
        }
      }
      return unlockedNow;
    }
  };

  MA.Achievements = Achievements;
})(window);
