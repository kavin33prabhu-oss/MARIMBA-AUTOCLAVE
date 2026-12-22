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
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'hidden') {
            this.pause();
          }
        });
      }
      if (MA.Progression && typeof MA.Progression.load === 'function') {
        MA.Progression.load();
      }
      if (MA.Audio && typeof MA.Audio.init === 'function') {
        MA.Audio.init(MA.Progression ? MA.Progression.getSettings() : null);
      }
      if (MA.UI && typeof MA.UI.init === 'function') {
        MA.UI.init(overlay, this);
      }
      if (MA.GameState) {
        MA.GameState.onChange((next, prev, payload) => {
          if (MA.Audio && typeof MA.Audio.setMusicMode === 'function') {
            const S = MA.GameState.STATES;
            if (next === S.PLAYING) {
              MA.Audio.setMusicMode('ambience');
            } else if (next === S.PAUSED || next === S.LOADING) {
              MA.Audio.setMusicMode('none');
            } else {
              MA.Audio.setMusicMode('menu');
            }
          }
          if (MA.UI && typeof MA.UI.onStateChange === 'function') {
            MA.UI.onStateChange(next, prev, payload);
          }
        });

        this.runBootSequence();
      }

      this.startLoop();
    },

    runBootSequence() {
      const steps = [
        { label: 'Verifying Canvas Renderer...', check: () => Boolean(MA.Renderer && MA.Renderer.ctx) },
        { label: 'Loading Saved Progression...', check: () => Boolean(MA.Progression) },
        { label: 'Initializing Web Audio Synthesizer...', check: () => Boolean(MA.Audio) },
        { label: 'Validating 10 Amphitheater Levels...', check: () => Boolean(MA.Levels && MA.Levels.getAll().length === 10) },
        { label: 'Preparing Physics & Autoclave Systems...', check: () => Boolean(MA.Physics && MA.PressureSystem && MA.CrystalBalance) }
      ];

      MA.GameState.transition(MA.GameState.STATES.LOADING, { progress: 0, status: 'Initializing engine...' });
      let idx = 0;
      const warnings = [];

      const stepNext = () => {
        if (idx >= steps.length) {
          if (MA.UI && typeof MA.UI.updateLoadingProgress === 'function') {
            MA.UI.updateLoadingProgress(100, warnings.length ? 'Ready (with fallback audio)' : 'Amphitheater Ready!');
          }
          global.setTimeout(() => {
            if (MA.GameState.is(MA.GameState.STATES.LOADING)) {
              MA.GameState.transition(MA.GameState.STATES.MENU, { initial: true });
            }
          }, 120);
          return;
        }

        const s = steps[idx];
        let ok = false;
        try {
          ok = Boolean(s.check());
        } catch (err) {
          ok = false;
        }
        if (!ok) {
          warnings.push(s.label);
        }
        idx += 1;
        const pct = (idx / steps.length) * 100;
        if (MA.UI && typeof MA.UI.updateLoadingProgress === 'function') {
          MA.UI.updateLoadingProgress(pct, s.label);
        }
        global.setTimeout(stepNext, 45);
      };

      stepNext();
    },

    setupLevelState(levelIndex) {
      const AE = MA.AutoclaveEntities;
      if (this.particles) this.particles.clear();
      if (this.stepper) this.stepper.reset();

      const built = MA.Levels && typeof MA.Levels.buildLevel === 'function'
        ? MA.Levels.buildLevel(levelIndex)
        : null;

      this.gameplay = {
        levelIndex,
        levelTheme: built ? built.theme : {},
        chambers: built ? built.chambers : [],
        valves: built ? built.valves : [],
        pipes: built ? built.pipes : [],
        operator: AE ? AE.createOperator(640) : null,
        particles: this.particles,
        scoring: MA.Scoring ? MA.Scoring.createTracker() : null,
        sequentialMode: built ? built.sequentialMode : false,
        timeTarget: built ? built.timeTarget : 75,
        timeLimit: built ? built.timeLimit : null,
        hasCrystal: built ? built.hasCrystal : false,
        crystal: built && built.crystalConfig && MA.CrystalBalance
          ? MA.CrystalBalance.createState(built.crystalConfig)
          : null,
        dampeners: built && built.dampenerConfig && MA.AcousticDampener
          ? MA.AcousticDampener.createState(built.dampenerConfig)
          : null,
        obstacles: built && built.obstacleConfig && MA.Obstacles
          ? MA.Obstacles.createState(built.obstacleConfig)
          : null,
        sharedManifold: built && built.sharedManifoldConfig && MA.PressureSystem
          ? MA.PressureSystem.createSharedManifold(built.sharedManifoldConfig)
          : null,
        objectiveText: built ? built.objectiveText : ''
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

      if (options.fromCheckpoint && MA.Checkpoint && MA.Checkpoint.hasCheckpoint(levelIndex)) {
        const restoredTime = MA.Checkpoint.restoreIntoGameplay(this.gameplay);
        if (restoredTime != null) {
          this.levelTime = restoredTime;
        }
        if (MA.UI && typeof MA.UI.showToastNotification === 'function') {
          MA.UI.showToastNotification('Checkpoint Restored — Systems Stabilized');
        }
      } else if (options.isRestart && MA.Checkpoint) {
        MA.Checkpoint.clear(levelIndex);
      }

      if (MA.Tutorial && typeof MA.Tutorial.startLevel === 'function') {
        MA.Tutorial.startLevel(levelIndex);
      }
      if (MA.Renderer && typeof MA.Renderer.triggerTransition === 'function') {
        MA.Renderer.triggerTransition();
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

    retryFromCheckpoint() {
      this.startLevel(this.currentLevelIndex, { fromCheckpoint: true, isRestart: true, skipIntro: true });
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

        const sens =
          MA.Progression && MA.Progression.getSettings
            ? Number(MA.Progression.getSettings().moveSensitivity) || 1.0
            : 1.0;
        op.vx = moveDir * op.speed * sens;
        if (moveDir !== 0) {
          op.facing = moveDir;
          op.walkPhase += dt;
        }
        if (op.strikeTimer > 0) {
          op.strikeTimer = Math.max(0, op.strikeTimer - dt);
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
              const tRes = AE.ValveSystem.toggleValve(targetValve, gp.particles);
              if (tRes.toggled) op.strikeTimer = 0.25;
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
          const p = gp.pipes[i];
          const vIdx = p.valveIndex != null ? p.valveIndex : i;
          const v = gp.valves[vIdx];
          p.active = Boolean(v && v.active);
          if (v && p.followValve && p.points && p.points.length > 0) {
            p.points[0].x = v.x;
            p.points[0].y = v.y;
          }
        }
      }
      let warningText = '';

      if (gp.dampeners && MA.AcousticDampener) {
        const dRes = MA.AcousticDampener.update(gp.dampeners, gp.valves, dt, this.levelTime);
        if (dRes.anyActive) warningText = 'ACOUSTIC DAMPENER LOCKING VALVES!';
        else if (dRes.anyWarning) warningText = 'ACOUSTIC PULSE INCOMING...';
      }

      if (gp.crystal && MA.CrystalBalance) {
        const cRes = MA.CrystalBalance.update(gp.crystal, gp.valves, gp.operator, dt, this.levelTime);
        if (cRes.warningTriggered && gp.scoring && MA.Scoring) {
          MA.Scoring.applyCrystalWarning(gp.scoring);
        }
        if (gp.crystal.warningActive && !warningText) {
          warningText = 'CRYSTAL TILTING! BALANCE VALVES OR POSITION';
        }
        if (cRes.fallen) {
          this.triggerGameOver('The fragile resonant crystal fell off the balance beam.');
          return;
        }
      }

      if (gp.obstacles && MA.Obstacles) {
        const obsRes = MA.Obstacles.update(
          gp.obstacles,
          gp.valves,
          gp.chambers,
          gp.operator,
          dt,
          this.levelTime,
          gp.particles
        );
        if (obsRes.hitOperator && gp.scoring && MA.Scoring) {
          MA.Scoring.applyCollisionPenalty(gp.scoring);
          warningText = `MECHANICAL HIT! HULL ${Math.max(0, 100 - gp.operator.damage)}%`;
        }
        if (obsRes.excessiveDamage) {
          this.triggerGameOver('Operator equipment suffered excessive mechanical damage.');
          return;
        }
      }

      if (gp.sharedManifold && gp.chambers) {
        gp.sharedManifold.update(gp.chambers, gp.valves, dt);
      }

      if (MA.PressureSystem && gp.chambers) {
        for (let i = 0; i < gp.chambers.length; i++) {
          const pRes = MA.PressureSystem.updateChamber(
            gp.chambers[i],
            gp.valves,
            dt,
            this.levelTime,
            gp.particles,
            gp.sharedManifold
          );
          if (pRes.instabilityTick && gp.scoring && MA.Scoring) {
            MA.Scoring.applyPressureInstability(gp.scoring);
          }
          if (pRes.criticalFailure) {
            this.triggerGameOver(`${gp.chambers[i].id} suffered critical pressure rupture.`);
            return;
          }
          if (pRes.warning === 'HIGH') warningText = `${gp.chambers[i].id}: HIGH PRESSURE — PRESS [Q]`;
        }
      }
      if (MA.TemperatureSystem && gp.chambers) {
        for (let i = 0; i < gp.chambers.length; i++) {
          const tRes = MA.TemperatureSystem.updateChamber(gp.chambers[i], gp.valves, dt);
          if (tRes.overheatFailure) {
            this.triggerGameOver(`${gp.chambers[i].id} suffered severe overheating.`);
            return;
          }
          if (tRes.overheating && !warningText) warningText = `${gp.chambers[i].id}: OVERHEATING`;
        }
      }
      if (MA.SterilizationSystem && gp.chambers) {
        MA.SterilizationSystem.updateSequentialLocks(gp.chambers, gp.sequentialMode);
        let milestoneReached = false;
        for (let i = 0; i < gp.chambers.length; i++) {
          const sRes = MA.SterilizationSystem.updateChamber(gp.chambers[i], dt, gp.particles);
          if (sRes.cycleCompleted) {
            milestoneReached = true;
            if (gp.scoring && MA.Scoring) {
              MA.Scoring.awardCycle(gp.scoring);
            }
          }
          if (sRes.perfectHold && gp.scoring && MA.Scoring) {
            MA.Scoring.awardPerfectPressure(gp.scoring);
            if (MA.Achievements && typeof MA.Achievements.evaluateOnPerfectPressure === 'function') {
              MA.Achievements.evaluateOnPerfectPressure();
            }
          }
          if (!gp.chambers[i].sterilized && gp.chambers[i].sterilizationProgress >= 0.5 && !gp._midCheckpointSaved) {
            gp._midCheckpointSaved = true;
            milestoneReached = true;
          }
        }
        if (MA.SterilizationSystem.areAllSterilized(gp.chambers)) {
          this.triggerVictory();
          return;
        }
        if (milestoneReached && MA.Checkpoint) {
          MA.Checkpoint.saveFromGameplay(gp, this.levelTime);
        }
      }

      if (gp.timeLimit && this.levelTime >= gp.timeLimit) {
        this.triggerGameOver('Time limit expired before sterilization completed.');
        return;
      }

      if (gp.particles) {
        gp.particles.update(dt);
      }

      if (MA.Tutorial && typeof MA.Tutorial.update === 'function') {
        MA.Tutorial.update(gp, dt);
      }

      if (MA.UI && typeof MA.UI.updateHud === 'function') {
        const curScore = gp.scoring ? gp.scoring.score : 0;
        const activeChamber =
          gp.operator && gp.chambers && gp.chambers[gp.operator.selectedChamberIndex]
            ? gp.chambers[gp.operator.selectedChamberIndex].id
            : '--';
        MA.UI.updateHud(curScore, this.levelTime, gp.timeLimit, warningText, activeChamber);
        if (typeof MA.UI.updateTutorialBanner === 'function') {
          MA.UI.updateTutorialBanner(MA.Tutorial ? MA.Tutorial.activeHint : null);
        }
      }
    },

    triggerVictory() {
      const gp = this.gameplay;
      if (!gp || !MA.GameState) return;
      const totalCycles = gp.chambers
        ? gp.chambers.reduce((sum, c) => sum + (c.requiredCycles || 1), 0)
        : 1;

      const summary = gp.scoring && MA.Scoring
        ? MA.Scoring.finalizeLevel(gp.scoring, {
            elapsed: this.levelTime,
            timeTarget: gp.timeTarget || 75,
            hasCrystal: Boolean(gp.hasCrystal),
            restarted: this.restartedThisAttempt,
            totalCycles
          })
        : { score: 500, rank: 'B', bonuses: [], time: this.levelTime };

      const levelNum = this.currentLevelIndex + 1;
      if (MA.Checkpoint) {
        MA.Checkpoint.clear(this.currentLevelIndex);
      }
      if (MA.Progression) {
        MA.Progression.recordLevelCompletion(levelNum, summary.score, summary.rank, summary.time);
      }
      if (MA.Achievements && typeof MA.Achievements.evaluateOnLevelComplete === 'function') {
        MA.Achievements.evaluateOnLevelComplete(levelNum, summary, gp.scoring, Boolean(gp.hasCrystal));
      }
      if (MA.Audio && typeof MA.Audio.playVictory === 'function') {
        MA.Audio.playVictory();
      }
      if (gp.particles) {
        gp.particles.spawnSteamBurst(420, 260, 16, 'rgba(255, 224, 138, 0.9)');
        gp.particles.spawnSteamBurst(860, 260, 16, 'rgba(66, 232, 245, 0.9)');
      }
      if (MA.Input) MA.Input.clearAll();

      if (levelNum === 10) {
        const bestRank = MA.Progression ? MA.Progression.getHighestRankAchieved() : summary.rank;
        const totalTime = MA.Progression ? MA.Progression.getTotalBestTime() : summary.time;
        MA.GameState.transition(MA.GameState.STATES.GRAND_VICTORY, {
          score: MA.Progression ? MA.Progression.getTotalBestScore() : summary.score,
          levelScore: summary.score,
          completedLevels: MA.Progression ? MA.Progression.getCompletedLevelsCount() : 10,
          totalTime: totalTime || summary.time,
          overallRank: summary.rank,
          bestAchievement: `Rank ${bestRank} Maestro — Finale Cleared in ${summary.time.toFixed(1)}s`
        });
      } else {
        MA.GameState.transition(MA.GameState.STATES.VICTORY, summary);
      }
    },

    triggerGameOver(reason) {
      const gp = this.gameplay;
      if (!MA.GameState) return;
      const score = gp && gp.scoring ? gp.scoring.score : 0;
      const hasCheckpoint = Boolean(MA.Checkpoint && MA.Checkpoint.hasCheckpoint(this.currentLevelIndex));
      if (MA.Audio && typeof MA.Audio.playGameOver === 'function') {
        MA.Audio.playGameOver();
      }
      if (MA.Input) MA.Input.clearAll();
      MA.GameState.transition(MA.GameState.STATES.GAME_OVER, { reason, score, hasCheckpoint });
    },

    update(dt) {
      this.handleGlobalInput();

      if (MA.GameState && MA.GameState.is(MA.GameState.STATES.PAUSED)) {
        return;
      }

      this.elapsed += dt;
      if (MA.Renderer) {
        MA.Renderer.updateAmbient(dt);
      }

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
          levelTheme: isPlayOrPaused && this.gameplay ? this.gameplay.levelTheme : null,
          gameplay: isPlayOrPaused ? this.gameplay : null
        });
      }
    }
  };

  MA.Game = Game;
})(window);
