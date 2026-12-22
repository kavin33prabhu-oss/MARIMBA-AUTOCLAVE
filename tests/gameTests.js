(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  function runGameTests(assert) {
    // 1. GameState transitions
    MA.GameState.reset();
    assert.equal(MA.GameState.current, MA.GameState.STATES.MENU, 'GameState starts in MENU');
    assert.ok(MA.GameState.transition(MA.GameState.STATES.LEVEL_SELECT), 'Transition to LEVEL_SELECT succeeds');
    assert.ok(MA.GameState.transition(MA.GameState.STATES.PLAYING), 'Transition to PLAYING succeeds');
    assert.ok(MA.GameState.transition(MA.GameState.STATES.PAUSED), 'Transition to PAUSED succeeds');
    assert.ok(!MA.GameState.transition('INVALID_STATE'), 'Invalid state transition is rejected');
    MA.GameState.reset();

    // 2. Scoring system rules & non-negativity
    const tracker = MA.Scoring.createTracker();
    MA.Scoring.applyPressureInstability(tracker);
    assert.equal(tracker.score, 0, 'Score never becomes negative after penalty');

    MA.Scoring.awardCycle(tracker);
    MA.Scoring.awardPerfectPressure(tracker);
    assert.equal(tracker.score, 650, 'Cycle (+500) + Perfect Pressure (+150) = 650');

    MA.Scoring.applyCollisionPenalty(tracker);
    assert.equal(tracker.score, 575, 'Collision penalty subtracts 75 points');

    const cleanTracker = MA.Scoring.createTracker();
    MA.Scoring.awardCycle(cleanTracker);
    MA.Scoring.awardPerfectPressure(cleanTracker);
    const result = MA.Scoring.finalizeLevel(cleanTracker, {
      elapsed: 30,
      timeTarget: 60,
      hasCrystal: true,
      restarted: false,
      totalCycles: 1
    });
    assert.ok(result.score >= 1350, 'Clean crystal run receives full bonuses');
    assert.equal(result.rank, 'S', 'Exceptional clean run earns S rank');

    // 3. Progression save/load/unlock persistence
    MA.Progression.resetProgress();
    assert.ok(MA.Progression.isLevelUnlocked(1), 'Level 1 unlocked by default');
    assert.ok(!MA.Progression.isLevelUnlocked(2), 'Level 2 locked initially');

    MA.Progression.recordLevelCompletion(1, 1150, 'A', 42.3);
    assert.ok(MA.Progression.isLevelUnlocked(2), 'Completing Level 1 unlocks Level 2');
    assert.equal(MA.Progression.getBestScore(1), 1150, 'Best score persisted for Level 1');
    assert.equal(MA.Progression.getBestRank(1), 'A', 'Best rank persisted for Level 1');

    // Reload from localStorage
    MA.Progression.load();
    assert.equal(MA.Progression.getBestScore(1), 1150, 'Best score survives localStorage reload');
    assert.ok(MA.Progression.isLevelUnlocked(2), 'Unlock state survives localStorage reload');

    // Settings update
    MA.Progression.updateSettings({
      masterVolume: 0.55,
      soundEnabled: false,
      graphicsQuality: 'low',
      controlScheme: 'wasd',
      moveSensitivity: 1.2,
      touchControls: 'on'
    });
    MA.Progression.load();
    assert.equal(MA.Progression.getSettings().masterVolume, 0.55, 'Master volume persists');
    assert.equal(MA.Progression.getSettings().soundEnabled, false, 'Sound toggle persists');
    assert.equal(MA.Progression.getSettings().graphicsQuality, 'low', 'Graphics quality persists');
    assert.equal(MA.Progression.getSettings().controlScheme, 'wasd', 'Control scheme persists');
    assert.equal(MA.Progression.getSettings().moveSensitivity, 1.2, 'Operator speed sensitivity persists');
    assert.equal(MA.Progression.getSettings().touchControls, 'on', 'Touch controls preference persists');

    // Control scheme filtering + virtual touch input
    MA.Input.clearAll();
    MA.Input.keysDown.add('ArrowLeft');
    assert.ok(!MA.Input.isActionDown('left'), 'ArrowLeft ignored when controlScheme is wasd');
    MA.Input.keysDown.add('KeyA');
    assert.ok(MA.Input.isActionDown('left'), 'KeyA active when controlScheme is wasd');
    MA.Input.clearAll();
    MA.Input.setVirtualAction('right', true);
    assert.ok(MA.Input.isActionDown('right'), 'Virtual touch action activates right movement');
    MA.Input.clearAll();

    MA.Progression.resetSettings();
    assert.equal(MA.Progression.getSettings().graphicsQuality, 'high', 'Reset settings restores defaults');

    // Interactive Tutorial progression & replay
    MA.Tutorial.replayAll();
    MA.Tutorial.startLevel(0);
    assert.ok(Boolean(MA.Tutorial.activeHint), 'Level 1 shows initial interactive valve tutorial');
    assert.equal(MA.Tutorial.activeHint.id, 'l1_activate_valve', 'First hint targets valve activation');
    MA.Tutorial.dismissCurrent(0);
    assert.equal(MA.Tutorial.activeHint.id, 'l1_sterilize_safe', 'Dismissing step 1 advances to step 2');
    MA.Tutorial.dismissCurrent(0);
    assert.equal(MA.Tutorial.activeHint, null, 'Seen tutorials do not repeat after dismissal');
    MA.Tutorial.startLevel(0);
    assert.equal(MA.Tutorial.activeHint, null, 'Re-entering level does not repeat seen tutorials');
    MA.Tutorial.replayAll();
    MA.Tutorial.startLevel(0);
    assert.equal(MA.Tutorial.activeHint.id, 'l1_activate_valve', 'Replay Tutorials re-enables hints');

    // Checkpoint & Safe Recovery tests
    MA.Progression.resetProgress();
    MA.Progression.recordLevelCompletion(1, 1200, 'S', 25.0);
    MA.Checkpoint.clearAll();

    const builtL5 = MA.Levels.buildLevel(4);
    const gpSim = {
      levelIndex: 4,
      chambers: builtL5.chambers,
      valves: builtL5.valves,
      operator: MA.AutoclaveEntities.createOperator(520),
      crystal: MA.CrystalBalance.createState(builtL5.crystalConfig),
      scoring: MA.Scoring.createTracker()
    };
    gpSim.chambers[0].sterilized = true;
    gpSim.chambers[0].completedCycles = 1;
    gpSim.chambers[1].pressure = 96; // dangerously high at save moment
    gpSim.chambers[1].temperature = 165; // overheating at save moment
    gpSim.crystal.crystalOffset = 0.9; // near edge
    gpSim.operator.damage = 80;
    gpSim.scoring.score = 650;

    MA.Checkpoint.saveFromGameplay(gpSim, 42.5);
    assert.ok(MA.Checkpoint.hasCheckpoint(4), 'Checkpoint saved for Level 5');

    // Restore into a fresh level build and verify safe stabilization
    const freshL5 = MA.Levels.buildLevel(4);
    const gpRestored = {
      levelIndex: 4,
      chambers: freshL5.chambers,
      valves: freshL5.valves,
      operator: MA.AutoclaveEntities.createOperator(640),
      crystal: MA.CrystalBalance.createState(freshL5.crystalConfig),
      scoring: MA.Scoring.createTracker()
    };
    const restoredTime = MA.Checkpoint.restoreIntoGameplay(gpRestored);
    assert.equal(restoredTime, 42.5, 'Restored checkpoint preserves level time');
    assert.ok(gpRestored.chambers[0].sterilized, 'Restored checkpoint preserves completed chamber');
    assert.ok(
      gpRestored.chambers[1].pressure >= gpRestored.chambers[1].safeMin &&
        gpRestored.chambers[1].pressure <= gpRestored.chambers[1].safeMax,
      'Restored chamber pressure is clamped inside safe range'
    );
    assert.ok(Math.abs(gpRestored.crystal.crystalOffset) <= 0.3, 'Restored crystal is stabilized near beam center');
    assert.equal(gpRestored.scoring.score, 650, 'Restored checkpoint preserves earned score');
    assert.equal(MA.Progression.getBestScore(1), 1200, 'Checkpoint data does not corrupt saved Progression');
    MA.Checkpoint.clearAll();

    // Achievements unlocking & persistence
    MA.Progression.resetProgress();
    assert.equal(MA.Achievements.getUnlockedCount(), 0, 'Achievements start locked after reset');
    const mockTracker = MA.Scoring.createTracker();
    mockTracker.perfectPressureAwardedCount = 1;
    for (let lvl = 1; lvl <= 8; lvl++) {
      MA.Progression.recordLevelCompletion(lvl, 1300, 'S', 20);
      MA.Achievements.evaluateOnLevelComplete(lvl, { rank: 'S' }, mockTracker, lvl === 5);
    }
    assert.ok(MA.Achievements.isUnlocked('first_victory'), 'First Victory achievement unlocked');
    assert.ok(MA.Achievements.isUnlocked('crystal_collector'), 'Crystal Collector achievement unlocked');
    assert.ok(MA.Achievements.isUnlocked('perfect_pressure'), 'Perfect Pressure achievement unlocked');
    assert.ok(MA.Achievements.isUnlocked('rhythm_master'), 'Rhythm Master achievement unlocked');
    assert.ok(MA.Achievements.isUnlocked('eight_level_champion'), 'Eight-Level Champion achievement unlocked');
    MA.Progression.load();
    assert.ok(MA.Achievements.isUnlocked('eight_level_champion'), 'Achievements persist across localStorage reload');

    MA.Progression.resetProgress();

    // 4. UI Overlay & State Integration
    const mockCanvas = document.createElement('canvas');
    mockCanvas.width = 1280;
    mockCanvas.height = 720;
    const mockOverlay = document.createElement('div');
    MA.UI.init(mockOverlay, MA.Game);
    MA.UI.renderForState(MA.GameState.STATES.LOADING, { progress: 60, status: 'Loading Levels...' });
    assert.ok(Boolean(mockOverlay.querySelector('.ma-loading-card')), 'Loading screen renders progress card');
    assert.equal(mockOverlay.querySelector('#ma-load-pct').textContent, '60%', 'Loading screen shows real percentage');

    MA.UI.renderForState(MA.GameState.STATES.MENU);
    assert.ok(Boolean(mockOverlay.querySelector('.ma-title')), 'Main Menu renders MARIMBA AUTOCLAVE title');
    assert.equal(mockOverlay.querySelectorAll('.ma-btn').length, 6, 'Main Menu renders all 6 navigation buttons');

    MA.UI.renderForState(MA.GameState.STATES.ACHIEVEMENTS);
    assert.equal(mockOverlay.querySelectorAll('.ma-ach-card').length, 6, 'Achievements screen renders all 6 badges');

    MA.UI.renderForState(MA.GameState.STATES.LEVEL_SELECT);
    assert.equal(mockOverlay.querySelectorAll('.ma-level-tile').length, 10, 'Level Selection displays all 10 levels');
    assert.equal(mockOverlay.querySelectorAll('.ma-level-tile.is-unlocked').length, 1, 'Only Level 1 is unlocked initially');
    assert.equal(mockOverlay.querySelectorAll('.ma-level-tile.is-locked').length, 9, 'Levels 2-10 show locked state initially');

    // Simulate unlocking & completing levels 1..8 and verify cards reflect completion, best scores, difficulty badges
    for (let lvl = 1; lvl <= 8; lvl++) {
      MA.Progression.recordLevelCompletion(lvl, 1000 + lvl * 50, 'A', 20 + lvl);
    }
    MA.UI.renderForState(MA.GameState.STATES.LEVEL_SELECT);
    assert.equal(mockOverlay.querySelectorAll('.ma-level-tile.is-completed').length, 8, '8 completed level cards rendered');
    assert.ok(
      mockOverlay.querySelector('[data-level="8"] .ma-lvl-score').textContent.indexOf('1400 pts') !== -1,
      'Level 8 card shows best score'
    );
    assert.ok(
      Boolean(mockOverlay.querySelector('[data-level="5"] .ma-diff-moderate')),
      'Level 5 card shows difficulty badge'
    );
    MA.Progression.resetProgress();

    MA.UI.renderForState(MA.GameState.STATES.PLAYING);
    assert.ok(Boolean(mockOverlay.querySelector('#hud-score')), 'Gameplay HUD renders score pill');
    assert.ok(Boolean(mockOverlay.querySelector('#hud-timer')), 'Gameplay HUD renders timer pill');

    // Pause freezes gameplay time and renders pause overlay
    MA.Game.setupLevelState(0);
    MA.Game.levelTime = 12.5;
    MA.GameState.transition(MA.GameState.STATES.PLAYING);
    MA.Game.pause();
    assert.ok(MA.GameState.is(MA.GameState.STATES.PAUSED), 'Game transitions to PAUSED');
    MA.Game.update(0.5);
    assert.equal(MA.Game.levelTime, 12.5, 'Paused state freezes levelTime completely');
    MA.UI.renderForState(MA.GameState.STATES.PAUSED);
    assert.ok(Boolean(mockOverlay.querySelector('.ma-pause-panel')), 'Pause menu overlay renders');
    MA.Game.resume();
    assert.ok(MA.GameState.is(MA.GameState.STATES.PLAYING), 'Game resumes to PLAYING');

    // Save system reliability: corrupted primary recovers from backup
    MA.Progression.resetProgress();
    MA.Progression.recordLevelCompletion(1, 1450, 'S', 22.4);
    localStorage.setItem('marimba_autoclave_save_v1', '{CORRUPT_JSON');
    MA.Progression.load();
    assert.equal(MA.Progression.getBestScore(1), 1450, 'Corrupted primary save recovers best score from backup');
    assert.equal(MA.Progression.getBestRank(1), 'S', 'Corrupted primary save recovers rank from backup');

    // Missing save data falls back cleanly to defaults
    localStorage.removeItem('marimba_autoclave_save_v1');
    localStorage.removeItem('marimba_autoclave_save_v1_backup');
    MA.Progression.load();
    assert.equal(MA.Progression.data.unlockedLevel, 1, 'Missing save data initializes safely to Level 1');

    // Restart resets levelTime and level state cleanly
    MA.Game.startLevel(0, { skipIntro: true });
    MA.Game.levelTime = 33.3;
    MA.Game.restartLevel();
    assert.equal(MA.Game.levelTime, 0, 'Restarting level resets levelTime to 0');
    assert.ok(MA.Game.restartedThisAttempt, 'Restarting level marks restartedThisAttempt');

    MA.Progression.resetProgress();

    MA.UI.renderForState(MA.GameState.STATES.GRAND_VICTORY, {
      score: 9999,
      levelScore: 1500,
      completedLevels: 10,
      totalTime: 245.5,
      overallRank: 'S'
    });
    assert.ok(
      mockOverlay.textContent.indexOf('THE GRAND MARIMBA IS RESTORED!') !== -1,
      'Grand Victory screen shows restoration banner'
    );
  }

  MA.Tests = MA.Tests || {};
  MA.Tests.runGameTests = runGameTests;
})(window);
