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
    stepper: null,
    particles: null,
    gameplay: null,
    sessionStats: {
      totalScore: 0,
      totalTime: 0,
      completedCount: 0
    },

    init(canvas, overlay) {
      this.canvas = canvas;
      this.overlay = overlay;
      this.stepper = MA.Physics ? MA.Physics.createFixedStepper(1 / 60) : null;
      this.particles = MA.Physics ? MA.Physics.createParticleSystem() : null;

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

    setupLevelState(levelIndex) {
      const AE = MA.AutoclaveEntities;
      if (this.particles) this.particles.clear();
      if (this.stepper) this.stepper.reset();

      const chambers = AE
        ? [AE.createChamber({ index: 0, id: 'C1', name: 'Primary Chamber', x: 640, y: 290 })]
        : [];

      const valves = AE
        ? [
            AE.createValve({ id: 'V1', label: 'V1', pitch: 'C4', x: 380, y: 420, tier: 'upper', chamberIndex: 0 }),
            AE.createValve({ id: 'V2', label: 'V2', pitch: 'G4', x: 900, y: 420, tier: 'upper', chamberIndex: 0 })
          ]
        : [];

      const pipes = [
        { points: [{ x: 380, y: 420 }, { x: 380, y: 290 }, { x: 545, y: 290 }], active: false },
        { points: [{ x: 900, y: 420 }, { x: 900, y: 290 }, { x: 735, y: 290 }], active: false }
      ];

      this.gameplay = {
        levelIndex,
        chambers,
        valves,
        pipes,
        operator: AE ? AE.createOperator(640) : null,
        particles: this.particles
      };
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

      this.setupLevelState(levelIndex);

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

    updateGameplay(dt) {
      const gp = this.gameplay;
      if (!gp) return;
      const AE = MA.AutoclaveEntities;
      const op = gp.operator;

      if (op && MA.Input) {
        let moveDir = 0;
        if (MA.Input.isActionDown('left')) moveDir -= 1;
        if (MA.Input.isActionDown('right')) moveDir += 1;

        op.vx = moveDir * op.speed;
        if (moveDir !== 0) {
          op.facing = moveDir;
          op.walkPhase += dt;
        }
        op.x = MA.Physics.clamp(op.x + op.vx * dt, 90, 1190);

        if (MA.Input.wasActionPressed('up')) op.selectedTier = 'upper';
        if (MA.Input.wasActionPressed('down')) op.selectedTier = 'lower';

        if (AE && gp.valves.length > 0) {
          const nearest = AE.ValveSystem.findNearestValve(gp.valves, op.x, op.selectedTier);
          if (nearest >= 0) op.selectedValveIndex = nearest;

          if (gp.chambers && gp.chambers.length > 0) {
            op.selectedChamberIndex = AE.ChamberSystem.findNearestChamber(gp.chambers, op.x);
          }

          if (MA.Input.wasActionPressed('activate') || MA.Input.wasActionPressed('interact')) {
            const targetValve = gp.valves[op.selectedValveIndex];
            if (targetValve) {
              AE.ValveSystem.toggleValve(targetValve, gp.particles);
              op.selectedChamberIndex = targetValve.chamberIndex;
            }
          }

          if (MA.Input.wasActionPressed('release') && gp.chambers && gp.chambers[op.selectedChamberIndex]) {
            if (MA.PressureSystem) {
              MA.PressureSystem.releaseSteam(gp.chambers[op.selectedChamberIndex], gp.particles);
            }
          }
        }

        const clicks = MA.Input.consumeClicks();
        for (let i = 0; i < clicks.length; i++) {
          const c = clicks[i];
          if (AE) {
            const hitVent = gp.chambers ? AE.ChamberSystem.hitTestVentButton(gp.chambers, c.x, c.y) : -1;
            if (hitVent >= 0) {
              op.selectedChamberIndex = hitVent;
              if (MA.PressureSystem) {
                MA.PressureSystem.releaseSteam(gp.chambers[hitVent], gp.particles);
              }
              continue;
            }
            const hitIdx = AE.ValveSystem.hitTestValve(gp.valves, c.x, c.y);
            if (hitIdx >= 0) {
              op.selectedValveIndex = hitIdx;
              op.selectedChamberIndex = gp.valves[hitIdx].chamberIndex;
              AE.ValveSystem.toggleValve(gp.valves[hitIdx], gp.particles);
              continue;
            }
            const hitChamber = gp.chambers ? AE.ChamberSystem.hitTestChamber(gp.chambers, c.x, c.y) : -1;
            if (hitChamber >= 0) {
              op.selectedChamberIndex = hitChamber;
            }
          }
        }
      }

      if (AE) {
        AE.ValveSystem.updateValves(gp.valves, dt, gp.particles);
        if (gp.chambers) {
          AE.ChamberSystem.updateCooldowns(gp.chambers, dt);
        }
      }
      if (gp.pipes) {
        for (let i = 0; i < gp.pipes.length; i++) {
          gp.pipes[i].active = Boolean(gp.valves[i] && gp.valves[i].active);
        }
      }
      if (MA.PressureSystem && gp.chambers) {
        for (let i = 0; i < gp.chambers.length; i++) {
          MA.PressureSystem.updateChamber(gp.chambers[i], gp.valves, dt, this.levelTime, gp.particles);
        }
      }
      if (MA.TemperatureSystem && gp.chambers) {
        for (let i = 0; i < gp.chambers.length; i++) {
          MA.TemperatureSystem.updateChamber(gp.chambers[i], gp.valves, dt);
        }
      }
      if (MA.SterilizationSystem && gp.chambers) {
        MA.SterilizationSystem.updateSequentialLocks(gp.chambers, gp.sequentialMode);
        for (let i = 0; i < gp.chambers.length; i++) {
          MA.SterilizationSystem.updateChamber(gp.chambers[i], dt, gp.particles);
        }
      }
      if (gp.particles) {
        gp.particles.update(dt);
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
        if (this.stepper) {
          this.stepper.step(dt, (fdt) => this.updateGameplay(fdt));
        } else {
          this.updateGameplay(dt);
        }
      }
    },

    render() {
      if (MA.Renderer) {
        const isPlayOrPaused =
          MA.GameState &&
          (MA.GameState.is(MA.GameState.STATES.PLAYING) || MA.GameState.is(MA.GameState.STATES.PAUSED));
        MA.Renderer.render({
          elapsed: this.elapsed,
          state: MA.GameState ? MA.GameState.current : 'MENU',
          levelIndex: this.currentLevelIndex,
          gameplay: isPlayOrPaused ? this.gameplay : null
        });
      }
    }
  };

  MA.Game = Game;
})(window);
