(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});
  const CHECKPOINT_STORAGE_KEY = 'marimba_autoclave_checkpoints_v1';

  const Checkpoint = {
    cache: {},

    _loadAll() {
      try {
        const raw = global.localStorage.getItem(CHECKPOINT_STORAGE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
      } catch (err) {
        return {};
      }
    },

    _saveAll(map) {
      this.cache = map;
      try {
        global.localStorage.setItem(CHECKPOINT_STORAGE_KEY, JSON.stringify(map));
      } catch (err) {
        // Ignore storage errors gracefully
      }
    },

    saveFromGameplay(gp, levelTime) {
      if (!gp || gp.levelIndex == null || !gp.chambers) return null;
      const all = this._loadAll();
      const key = String(gp.levelIndex);

      const safeLevelTime =
        gp.timeLimit && levelTime > gp.timeLimit - 25
          ? Math.max(0, gp.timeLimit - 25)
          : Math.max(0, Math.round(levelTime * 10) / 10);

      const snapshot = {
        version: 1,
        levelIndex: gp.levelIndex,
        levelTime: safeLevelTime,
        score: gp.scoring ? Math.max(0, gp.scoring.score) : 0,
        savedAt: Date.now(),
        chambers: gp.chambers.map((c) => {
          const midP = (c.safeMin + c.safeMax) / 2;
          const safeP = c.pressure < c.safeMin || c.pressure > c.safeMax ? midP : c.pressure;
          const safeT = Math.min(c.maxSafeTemp - 8, Math.max(c.initialTemp || 80, c.temperature));
          return {
            index: c.index,
            completedCycles: c.completedCycles,
            sterilizationProgress: c.sterilized ? 1 : c.sterilizationProgress,
            sterilized: Boolean(c.sterilized),
            lockedUntilOrder: Boolean(c.lockedUntilOrder),
            pressure: Math.round(safeP * 10) / 10,
            temperature: Math.round(safeT * 10) / 10
          };
        }),
        valves: (gp.valves || []).map((v) => ({
          id: v.id,
          active: Boolean(v.active)
        })),
        operatorX: gp.operator ? gp.operator.x : 640,
        operatorDamage: gp.operator ? Math.min(50, gp.operator.damage || 0) : 0,
        crystalOffset: gp.crystal ? Math.max(-0.3, Math.min(0.3, gp.crystal.crystalOffset * 0.3)) : 0,
        manifoldReserve: gp.sharedManifold ? Math.max(60, gp.sharedManifold.reserve) : null
      };

      all[key] = snapshot;
      this._saveAll(all);
      return snapshot;
    },

    get(levelIndex) {
      const key = String(levelIndex);
      if (this.cache && this.cache[key]) return this.cache[key];
      const all = this._loadAll();
      this.cache = all;
      const cp = all[key];
      if (!cp || typeof cp !== 'object' || !Array.isArray(cp.chambers)) return null;
      return cp;
    },

    hasCheckpoint(levelIndex) {
      return Boolean(this.get(levelIndex));
    },

    restoreIntoGameplay(gp) {
      if (!gp) return null;
      const cp = this.get(gp.levelIndex);
      if (!cp) return null;

      if (gp.scoring && typeof cp.score === 'number') {
        gp.scoring.score = Math.max(0, cp.score);
      }

      if (Array.isArray(cp.chambers) && gp.chambers) {
        for (let i = 0; i < gp.chambers.length; i++) {
          const savedCh = cp.chambers[i];
          const ch = gp.chambers[i];
          if (!savedCh || !ch) continue;
          ch.completedCycles = Math.max(0, Math.min(ch.requiredCycles, Number(savedCh.completedCycles) || 0));
          ch.sterilized = Boolean(savedCh.sterilized);
          ch.sterilizationProgress = ch.sterilized
            ? 1
            : Math.max(0, Math.min(0.99, Number(savedCh.sterilizationProgress) || 0));
          ch.lockedUntilOrder = Boolean(savedCh.lockedUntilOrder);

          const midP = (ch.safeMin + ch.safeMax) / 2;
          const p = Number(savedCh.pressure);
          ch.pressure = Number.isFinite(p) ? Math.max(ch.safeMin, Math.min(ch.safeMax, p)) : midP;
          const t = Number(savedCh.temperature);
          ch.temperature = Number.isFinite(t) ? Math.max(65, Math.min(ch.maxSafeTemp - 6, t)) : ch.targetTemp;
          ch.criticalTimer = 0;
          ch.overheatTimer = 0;
          ch.pressureWarning = null;
          ch.tempWarning = false;
        }
      }

      if (Array.isArray(cp.valves) && gp.valves) {
        for (let i = 0; i < gp.valves.length; i++) {
          const sv = cp.valves[i];
          const v = gp.valves[i];
          if (!sv || !v) continue;
          const ch = gp.chambers ? gp.chambers[v.chamberIndex] : null;
          v.active = ch && (ch.sterilized || ch.lockedUntilOrder) ? false : Boolean(sv.active);
          v.cooldownTimer = 0;
          v.dampened = false;
        }
      }

      if (gp.operator) {
        gp.operator.x = Math.max(90, Math.min(1190, Number(cp.operatorX) || 640));
        gp.operator.damage = Math.max(0, Math.min(50, Number(cp.operatorDamage) || 0));
        gp.operator.invulnTimer = 1.6;
      }

      if (gp.crystal) {
        gp.crystal.angle = 0;
        gp.crystal.angularVel = 0;
        gp.crystal.crystalOffset = Math.max(-0.3, Math.min(0.3, Number(cp.crystalOffset) || 0));
        gp.crystal.crystalVel = 0;
        gp.crystal.warningActive = false;
        gp.crystal.fallen = false;
      }

      if (gp.sharedManifold && cp.manifoldReserve != null) {
        gp.sharedManifold.reserve = Math.max(60, Math.min(gp.sharedManifold.maxReserve, Number(cp.manifoldReserve) || 80));
      }

      return Math.max(0, Number(cp.levelTime) || 0);
    },

    clear(levelIndex) {
      const all = this._loadAll();
      delete all[String(levelIndex)];
      this._saveAll(all);
    },

    clearAll() {
      this._saveAll({});
    }
  };

  MA.Checkpoint = Checkpoint;
})(window);
