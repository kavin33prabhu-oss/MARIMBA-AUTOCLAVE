(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});
  const STORAGE_KEY = 'marimba_autoclave_save_v1';
  const BACKUP_STORAGE_KEY = 'marimba_autoclave_save_v1_backup';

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

    _sanitize(parsed) {
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return null;
      }

      const cleanScores = {};
      if (parsed.bestScores && typeof parsed.bestScores === 'object' && !Array.isArray(parsed.bestScores)) {
        Object.keys(parsed.bestScores).forEach((k) => {
          const val = Number(parsed.bestScores[k]);
          if (Number.isFinite(val) && val >= 0) cleanScores[k] = Math.round(val);
        });
      }

      const cleanRanks = {};
      if (parsed.bestRanks && typeof parsed.bestRanks === 'object' && !Array.isArray(parsed.bestRanks)) {
        Object.keys(parsed.bestRanks).forEach((k) => {
          const r = parsed.bestRanks[k];
          if (RANK_ORDER[r]) cleanRanks[k] = r;
        });
      }

      const cleanTimes = {};
      if (parsed.bestTimes && typeof parsed.bestTimes === 'object' && !Array.isArray(parsed.bestTimes)) {
        Object.keys(parsed.bestTimes).forEach((k) => {
          const t = Number(parsed.bestTimes[k]);
          if (Number.isFinite(t) && t >= 0) cleanTimes[k] = Math.round(t * 10) / 10;
        });
      }

      const rawSettings =
        parsed.settings && typeof parsed.settings === 'object' && !Array.isArray(parsed.settings)
          ? parsed.settings
          : {};
      const clamp01 = (v, fallback) => {
        const n = Number(v);
        return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : fallback;
      };
      const cleanSettings = {
        soundEnabled: rawSettings.soundEnabled !== undefined ? Boolean(rawSettings.soundEnabled) : DEFAULT_DATA.settings.soundEnabled,
        musicEnabled: rawSettings.musicEnabled !== undefined ? Boolean(rawSettings.musicEnabled) : DEFAULT_DATA.settings.musicEnabled,
        masterVolume: clamp01(rawSettings.masterVolume, DEFAULT_DATA.settings.masterVolume),
        musicVolume: clamp01(rawSettings.musicVolume, DEFAULT_DATA.settings.musicVolume),
        sfxVolume: clamp01(rawSettings.sfxVolume, DEFAULT_DATA.settings.sfxVolume),
        graphicsQuality: ['low', 'medium', 'high'].includes(rawSettings.graphicsQuality)
          ? rawSettings.graphicsQuality
          : DEFAULT_DATA.settings.graphicsQuality,
        controlScheme: ['both', 'wasd', 'arrows'].includes(rawSettings.controlScheme)
          ? rawSettings.controlScheme
          : DEFAULT_DATA.settings.controlScheme,
        moveSensitivity: Number.isFinite(Number(rawSettings.moveSensitivity))
          ? Math.max(0.5, Math.min(1.5, Number(rawSettings.moveSensitivity)))
          : DEFAULT_DATA.settings.moveSensitivity,
        touchControls: ['auto', 'on', 'off'].includes(rawSettings.touchControls)
          ? rawSettings.touchControls
          : DEFAULT_DATA.settings.touchControls
      };

      return {
        unlockedLevel: Math.max(1, Math.min(10, Math.floor(Number(parsed.unlockedLevel) || 1))),
        bestScores: cleanScores,
        bestRanks: cleanRanks,
        bestTimes: cleanTimes,
        controlsSeen: Boolean(parsed.controlsSeen),
        seenTutorials:
          parsed.seenTutorials && typeof parsed.seenTutorials === 'object' && !Array.isArray(parsed.seenTutorials)
            ? parsed.seenTutorials
            : {},
        achievements:
          parsed.achievements && typeof parsed.achievements === 'object' && !Array.isArray(parsed.achievements)
            ? parsed.achievements
            : {},
        settings: cleanSettings
      };
    },

    _tryReadKey(key) {
      try {
        const raw = global.localStorage.getItem(key);
        if (!raw) return null;
        return this._sanitize(JSON.parse(raw));
      } catch (err) {
        return null;
      }
    },

    load() {
      const primary = this._tryReadKey(STORAGE_KEY);
      if (primary) {
        this.data = primary;
        return this.data;
      }
      const backup = this._tryReadKey(BACKUP_STORAGE_KEY);
      if (backup) {
        this.data = backup;
        this.save();
        return this.data;
      }
      this.data = JSON.parse(JSON.stringify(DEFAULT_DATA));
      return this.data;
    },

    save() {
      try {
        const serialized = JSON.stringify(this.data);
        global.localStorage.setItem(STORAGE_KEY, serialized);
        global.localStorage.setItem(BACKUP_STORAGE_KEY, serialized);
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
