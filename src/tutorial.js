(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  const LEVEL_HINTS = {
    0: [
      {
        id: 'l1_activate_valve',
        title: 'Step 1: Open a Steam Valve',
        text: 'Press SPACE / E or Click Valve V1 to inject steam and heat Node A1.',
        targetType: 'valve',
        targetIndex: 0,
        completeWhen: (gp) => Boolean(gp.valves && gp.valves.some((v) => v.active))
      },
      {
        id: 'l1_sterilize_safe',
        title: 'Step 2: Hold Safe Pressure',
        text: 'Keep the needle inside the green arc until the tray reaches 100%. Press Q or click VENT [Q] if pressure gets too high.',
        targetType: 'chamber',
        targetIndex: 0,
        completeWhen: (gp) => Boolean(gp.chambers && gp.chambers[0] && gp.chambers[0].sterilizationProgress >= 0.45)
      }
    ],
    1: [
      {
        id: 'l2_sequential',
        title: 'Sequential Chambers',
        text: 'Sterilize C1 first to unlock C2! Use W / S (or click) to toggle upper and lower valves.',
        targetType: 'chamber',
        targetIndex: 0,
        completeWhen: (gp) => Boolean(gp.chambers && gp.chambers[0] && gp.chambers[0].sterilized)
      }
    ],
    2: [
      {
        id: 'l3_pulse',
        title: 'Pressure Pulses',
        text: 'Pressure surges rhythmically here. Vent excess steam with Q or click VENT [Q] whenever pressure nears the red zone.',
        targetType: 'vent',
        targetIndex: 0,
        completeWhen: (gp, elapsed) => elapsed >= 10
      }
    ],
    3: [
      {
        id: 'l4_mallets',
        title: 'Moving Mallets & Windows',
        text: 'Step clear of swinging mallets and activate moving valves when their LOCKED tag disappears.',
        targetType: 'valve',
        targetIndex: 1,
        completeWhen: (gp) => Boolean(gp.valves && gp.valves[1] && gp.valves[1].active)
      }
    ],
    4: [
      {
        id: 'l5_crystal',
        title: 'Crystal Balance Beam',
        text: 'Left/right valves and your position tilt the beam. Keep the crystal inside the green center zone!',
        targetType: 'crystal',
        targetIndex: 0,
        completeWhen: (gp, elapsed) => elapsed >= 10
      }
    ],
    5: [
      {
        id: 'l6_dampeners',
        title: 'Acoustic Dampeners',
        text: 'Amber pulsing gongs warn before red waves temporarily lock connected valves. Time your toggles between pulses.',
        targetType: 'dampener',
        targetIndex: 0,
        completeWhen: (gp, elapsed) => elapsed >= 10
      }
    ],
    6: [
      {
        id: 'l7_manifold',
        title: 'Shared Steam Manifold',
        text: 'All three nodes share one central steam reserve. Close valves on full chambers so the manifold does not run dry.',
        targetType: 'manifold',
        targetIndex: 0,
        completeWhen: (gp, elapsed) => elapsed >= 10
      }
    ],
    7: [
      {
        id: 'l8_vault',
        title: 'Rotating Vault & Steam Jets',
        text: 'Toggle rotating valves during the lower green window, dodge sweeping steam jets, and watch the crystal.',
        targetType: 'valve',
        targetIndex: 0,
        completeWhen: (gp, elapsed) => elapsed >= 11
      }
    ]
  };

  const Tutorial = {
    activeHint: null,
    levelElapsed: 0,
    dismissedThisLevel: new Set(),

    startLevel(levelIndex) {
      this.activeHint = null;
      this.levelElapsed = 0;
      this.dismissedThisLevel.clear();
      this._pickNextHint(levelIndex);
    },

    _isSeen(id) {
      return Boolean(MA.Progression && MA.Progression.hasSeenTutorial && MA.Progression.hasSeenTutorial(id));
    },

    _markSeen(id) {
      if (MA.Progression && MA.Progression.markTutorialSeen) {
        MA.Progression.markTutorialSeen(id);
      }
    },

    _pickNextHint(levelIndex) {
      const list = LEVEL_HINTS[levelIndex];
      if (!list) {
        this.activeHint = null;
        return;
      }
      for (let i = 0; i < list.length; i++) {
        const h = list[i];
        if (!this._isSeen(h.id) && !this.dismissedThisLevel.has(h.id)) {
          this.activeHint = h;
          return;
        }
      }
      this.activeHint = null;
    },

    dismissCurrent(levelIndex) {
      if (!this.activeHint) return;
      const id = this.activeHint.id;
      this.dismissedThisLevel.add(id);
      this._markSeen(id);
      this._pickNextHint(levelIndex);
      if (MA.UI && typeof MA.UI.updateTutorialBanner === 'function') {
        MA.UI.updateTutorialBanner(this.activeHint);
      }
    },

    update(gp, dt) {
      if (!gp) return;
      this.levelElapsed += dt;
      if (!this.activeHint) return;

      if (typeof this.activeHint.completeWhen === 'function' && this.activeHint.completeWhen(gp, this.levelElapsed)) {
        const doneId = this.activeHint.id;
        this.dismissedThisLevel.add(doneId);
        this._markSeen(doneId);
        this._pickNextHint(gp.levelIndex);
      }
    },

    getTargetPoint(gp) {
      const h = this.activeHint;
      if (!h || !gp) return null;
      if (h.targetType === 'valve' && gp.valves && gp.valves[h.targetIndex]) {
        const v = gp.valves[h.targetIndex];
        return { x: v.x, y: v.y, r: (v.radius || 28) + 14 };
      }
      if (h.targetType === 'chamber' && gp.chambers && gp.chambers[h.targetIndex]) {
        const c = gp.chambers[h.targetIndex];
        return { x: c.x, y: c.y, r: 90 };
      }
      if (h.targetType === 'vent' && gp.chambers && gp.chambers[h.targetIndex]) {
        const c = gp.chambers[h.targetIndex];
        return { x: c.x, y: c.y - c.height / 2 - 14, r: 44 };
      }
      if (h.targetType === 'crystal' && gp.crystal) {
        return { x: gp.crystal.cx, y: gp.crystal.cy, r: 78 };
      }
      if (h.targetType === 'dampener' && gp.dampeners && gp.dampeners.nodes && gp.dampeners.nodes[h.targetIndex]) {
        const d = gp.dampeners.nodes[h.targetIndex];
        return { x: d.x, y: d.y, r: 42 };
      }
      if (h.targetType === 'manifold' && gp.sharedManifold) {
        return { x: 640, y: 71, r: 58 };
      }
      return null;
    },

    replayAll() {
      if (MA.Progression && typeof MA.Progression.resetTutorials === 'function') {
        MA.Progression.resetTutorials();
      }
      this.dismissedThisLevel.clear();
      this.activeHint = null;
    }
  };

  MA.Tutorial = Tutorial;
})(window);
