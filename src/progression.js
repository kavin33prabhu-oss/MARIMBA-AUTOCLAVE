(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});
  const STORAGE_KEY = 'marimba_autoclave_save_v1';

  const DEFAULT_DATA = {
    unlockedLevel: 1,
    bestScores: {},
    bestRanks: {},
    bestTimes: {},
    controlsSeen: false,
    seenTutorials: {},
    achievements: {},
    settings: {
      soundEnabled: true,
      musicEnabled: true,
      masterVolume: 0.8,
      musicVolume: 0.65,
      sfxVolume: 0.85,
      graphicsQuality: 'high',
      controlScheme: 'both',
      moveSensitivity: 1.0,
      touchControls: 'auto'
    }
  };

  const RANK_ORDER = { S: 5, A: 4, B: 3, C: 2, D: 1 };

  const Progression = {
    data: JSON.parse(JSON.stringify(DEFAULT_DATA)),

    load() {
      try {
        const raw = global.localStorage.getItem(STORAGE_KEY);
        if (!raw) {
          this.data = JSON.parse(JSON.stringify(DEFAULT_DATA));
          return this.data;
        }
        const parsed = JSON.parse(raw);
        this.data = {
          unlockedLevel: Math.max(1, Math.min(10, Number(parsed.unlockedLevel) || 1)),
          bestScores: parsed.bestScores && typeof parsed.bestScores === 'object' ? parsed.bestScores : {},
          bestRanks: parsed.bestRanks && typeof parsed.bestRanks === 'object' ? parsed.bestRanks : {},
          bestTimes: parsed.bestTimes && typeof parsed.bestTimes === 'object' ? parsed.bestTimes : {},
          controlsSeen: Boolean(parsed.controlsSeen),
          seenTutorials: parsed.seenTutorials && typeof parsed.seenTutorials === 'object' ? parsed.seenTutorials : {},
          achievements: parsed.achievements && typeof parsed.achievements === 'object' ? parsed.achievements : {},
          settings: Object.assign({}, DEFAULT_DATA.settings, parsed.settings || {})
        };
      } catch (err) {
        this.data = JSON.parse(JSON.stringify(DEFAULT_DATA));
      }
      return this.data;
    },

    save() {
      try {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      } catch (err) {
        // Ignore storage quota / privacy mode errors gracefully
      }
    },

    isLevelUnlocked(levelNumber) {
      return levelNumber >= 1 && levelNumber <= this.data.unlockedLevel;
    },

    isLevelCompleted(levelNumber) {
      return Boolean(this.data.bestRanks[String(levelNumber)]);
    },

    getBestScore(levelNumber) {
      return this.data.bestScores[String(levelNumber)] || 0;
    },

    getBestRank(levelNumber) {
      return this.data.bestRanks[String(levelNumber)] || null;
    },

    getBestTime(levelNumber) {
      return this.data.bestTimes[String(levelNumber)] || null;
    },

    recordLevelCompletion(levelNumber, score, rank, timeSeconds) {
      const key = String(levelNumber);
      const prevScore = this.data.bestScores[key] || 0;
      if (score > prevScore) {
        this.data.bestScores[key] = score;
      }

      const prevRank = this.data.bestRanks[key];
      if (!prevRank || (RANK_ORDER[rank] || 0) > (RANK_ORDER[prevRank] || 0)) {
        this.data.bestRanks[key] = rank;
      }

      const prevTime = this.data.bestTimes[key];
      if (prevTime == null || timeSeconds < prevTime) {
        this.data.bestTimes[key] = Math.round(timeSeconds * 10) / 10;
      }

      if (levelNumber >= this.data.unlockedLevel && levelNumber < 10) {
        this.data.unlockedLevel = levelNumber + 1;
      }
      this.save();
    },

    getSettings() {
      return this.data.settings;
    },

    updateSettings(partial) {
      Object.assign(this.data.settings, partial);
      this.save();
      if (MA.Audio && typeof MA.Audio.applySettings === 'function') {
        MA.Audio.applySettings(this.data.settings);
      }
      if (MA.Renderer && typeof MA.Renderer.applyQuality === 'function') {
        MA.Renderer.applyQuality(this.data.settings.graphicsQuality);
      }
    },

    resetSettings() {
      this.data.settings = Object.assign({}, DEFAULT_DATA.settings);
      this.save();
      if (MA.Audio && typeof MA.Audio.applySettings === 'function') {
        MA.Audio.applySettings(this.data.settings);
      }
      if (MA.Renderer && typeof MA.Renderer.applyQuality === 'function') {
        MA.Renderer.applyQuality(this.data.settings.graphicsQuality);
      }
      return this.data.settings;
    },

    hasSeenControls() {
      return Boolean(this.data.controlsSeen);
    },

    markControlsSeen() {
      this.data.controlsSeen = true;
      this.save();
    },

    hasSeenTutorial(id) {
      return Boolean(this.data.seenTutorials && this.data.seenTutorials[id]);
    },

    markTutorialSeen(id) {
      if (!this.data.seenTutorials || typeof this.data.seenTutorials !== 'object') {
        this.data.seenTutorials = {};
      }
      this.data.seenTutorials[id] = true;
      this.save();
    },

    resetTutorials() {
      this.data.controlsSeen = false;
      this.data.seenTutorials = {};
      this.save();
    },

    unlockAchievement(id) {
      if (!this.data.achievements || typeof this.data.achievements !== 'object') {
        this.data.achievements = {};
      }
      if (!this.data.achievements[id]) {
        this.data.achievements[id] = { unlockedAt: Date.now() };
        this.save();
      }
    },

    getTotalBestScore() {
      let total = 0;
      for (let i = 1; i <= 10; i++) {
        total += this.getBestScore(i);
      }
      return total;
    },

    getTotalBestTime() {
      let total = 0;
      for (let i = 1; i <= 10; i++) {
        const t = this.getBestTime(i);
        if (t != null) total += t;
      }
      return Math.round(total * 10) / 10;
    },

    getCompletedLevelsCount() {
      let count = 0;
      for (let i = 1; i <= 10; i++) {
        if (this.isLevelCompleted(i)) count++;
      }
      return count;
    },

    getHighestRankAchieved() {
      let best = null;
      for (let i = 1; i <= 10; i++) {
        const r = this.getBestRank(i);
        if (r && (!best || (RANK_ORDER[r] || 0) > (RANK_ORDER[best] || 0))) {
          best = r;
        }
      }
      return best || 'C';
    },

    resetProgress() {
      const settings = Object.assign({}, this.data.settings);
      this.data = JSON.parse(JSON.stringify(DEFAULT_DATA));
      this.data.settings = settings;
      this.save();
    }
  };

  MA.Progression = Progression;
})(window);
