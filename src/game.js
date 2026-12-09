(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  const Game = {
    canvas: null,
    overlay: null,
    rafId: null,
    lastTimestamp: 0,
    elapsed: 0,
    running: false,
    currentLevelIndex: 0,
    levelTime: 0,
    restartedThisAttempt: false,
    sessionStats: {
      totalScore: 0,
      totalTime: 0,
      completedCount: 0
    },

    init(canvas, overlay) {
      this.canvas = canvas;
      this.overlay = overlay;

      if (MA.Renderer) {
        MA.Renderer.init(canvas);
      }
      if (MA.Input) {
        MA.Input.init(canvas);
      }
      if (MA.Progression && typeof MA.Progression.load === 'function') {
        MA.Progression.load();
      }
      if (MA.UI && typeof MA.UI.init === 'function') {
        MA.UI.init(overlay, this);
      }
      if (MA.GameState) {
        MA.GameState.onChange((next, prev, payload) => {
          if (MA.UI && typeof MA.UI.onStateChange === 'function') {
            MA.UI.onStateChange(next, prev, payload);
          }
        });
        MA.GameState.transition(MA.GameState.STATES.MENU);
      }

      this.startLoop();
    },

    startLoop() {
      if (this.running) return;
      this.running = true;
      this.lastTimestamp = performance.now();
      const tick = (now) => {
        if (!this.running) return;
        const rawDt = (now - this.lastTimestamp) / 1000;
        this.lastTimestamp = now;
        const dt = Math.min(Math.max(rawDt, 0), 0.05);

        this.update(dt);
        this.render();

        if (MA.Input) {
          MA.Input.endFrame();
        }
        this.rafId = global.requestAnimationFrame(tick);
      };
      this.rafId = global.requestAnimationFrame(tick);
    },

    stopLoop() {
      this.running = false;
      if (this.rafId !== null) {
        global.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    },

    startLevel(levelIndex, options = {}) {
      this.currentLevelIndex = levelIndex;
      this.levelTime = 0;
      this.restartedThisAttempt = Boolean(options.isRestart);

      if (levelIndex === 0 && !options.skipIntro && !options.isRestart && MA.GameState) {
        if (MA.Progression && !MA.Progression.hasSeenControls()) {
          MA.Progression.markControlsSeen();
          MA.GameState.transition(MA.GameState.STATES.CONTROLS_INTRO, { levelIndex });
          return;
        }
      }

      if (MA.Input) {
        MA.Input.clearAll();
      }
      if (MA.GameState) {
        MA.GameState.transition(MA.GameState.STATES.PLAYING, { levelIndex });
      }
    },

    pause() {
      if (MA.GameState && MA.GameState.is(MA.GameState.STATES.PLAYING)) {
        if (MA.Input) MA.Input.clearAll();
        MA.GameState.transition(MA.GameState.STATES.PAUSED);
      }
    },

    resume() {
      if (MA.GameState && MA.GameState.is(MA.GameState.STATES.PAUSED)) {
        if (MA.Input) MA.Input.clearAll();
        MA.GameState.transition(MA.GameState.STATES.PLAYING);
      }
    },

    restartLevel() {
      this.startLevel(this.currentLevelIndex, { isRestart: true, skipIntro: true });
    },

    handleGlobalInput() {
      if (!MA.Input || !MA.GameState) return;
      const S = MA.GameState.STATES;

      if (MA.Input.wasActionPressed('pause')) {
        if (MA.GameState.is(S.PLAYING)) {
          this.pause();
          return;
        }
        if (MA.GameState.is(S.PAUSED)) {
          this.resume();
          return;
        }
      }

      if (MA.Input.wasActionPressed('restart')) {
        if (MA.GameState.is(S.PLAYING) || MA.GameState.is(S.PAUSED) || MA.GameState.is(S.GAME_OVER)) {
          this.restartLevel();
          return;
        }
      }
    },

    update(dt) {
      this.elapsed += dt;
      if (MA.Renderer) {
        MA.Renderer.updateAmbient(dt);
      }

      this.handleGlobalInput();

      if (MA.GameState && MA.GameState.is(MA.GameState.STATES.PLAYING)) {
        this.levelTime += dt;
      }
    },

    render() {
      if (MA.Renderer) {
        MA.Renderer.render({
          elapsed: this.elapsed,
          state: MA.GameState ? MA.GameState.current : 'MENU',
          levelIndex: this.currentLevelIndex
        });
      }
    }
  };

  MA.Game = Game;
})(window);
