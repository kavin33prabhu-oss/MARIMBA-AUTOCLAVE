(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  const UI = {
    overlay: null,
    game: null,
    elements: {},
    activeModal: null,

    init(overlay, game) {
      this.overlay = overlay;
      this.game = game;
      this.renderShell();
    },

    renderShell() {
      if (!this.overlay) return;
      this.overlay.innerHTML = '';

      const screenHost = document.createElement('div');
      screenHost.id = 'ui-screen-host';
      this.overlay.appendChild(screenHost);
      this.elements.screenHost = screenHost;
    },

    onStateChange(nextState, prevState, payload) {
      this.renderForState(nextState, payload);
    },

    renderForState(state, payload) {
      const host = this.elements.screenHost;
      if (!host || !MA.GameState) return;
      const S = MA.GameState.STATES;
      host.innerHTML = '';

      if (state === S.LOADING) {
        host.appendChild(this.buildLoadingScreen(payload || {}));
      } else if (state === S.MENU) {
        host.appendChild(this.buildMainMenu());
      } else if (state === S.LEVEL_SELECT) {
        host.appendChild(this.buildLevelSelect());
      } else if (state === S.HOW_TO_PLAY) {
        host.appendChild(this.buildHowToPlay());
      } else if (state === S.SETTINGS) {
        host.appendChild(this.buildSettings(this._settingsReturnState || S.MENU));
      } else if (state === S.ACHIEVEMENTS) {
        host.appendChild(this.buildAchievementsScreen());
      } else if (state === S.CREDITS) {
        host.appendChild(this.buildCredits());
      } else if (state === S.CONTROLS_INTRO) {
        host.appendChild(this.buildControlsIntro(payload && payload.levelIndex ? payload.levelIndex : 0));
      } else if (state === S.PLAYING) {
        host.appendChild(this.buildGameplayHudBar());
        host.appendChild(this.buildTutorialBannerShell());
        if (MA.Tutorial && MA.Tutorial.activeHint) {
          this.updateTutorialBanner(MA.Tutorial.activeHint);
        }
        const touchBar = this.buildTouchControls();
        if (touchBar) host.appendChild(touchBar);
      } else if (state === S.PAUSED) {
        host.appendChild(this.buildGameplayHudBar());
        host.appendChild(this.buildPauseMenu());
      } else if (state === S.VICTORY) {
        host.appendChild(this.buildVictoryScreen(payload || {}));
      } else if (state === S.GAME_OVER) {
        host.appendChild(this.buildGameOverScreen(payload || {}));
      } else if (state === S.GRAND_VICTORY) {
        host.appendChild(this.buildGrandVictoryScreen(payload || {}));
      }
    },

    _makeButton(label, cls, onClick) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ma-btn ' + (cls || '');
      btn.textContent = label;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (MA.Audio && typeof MA.Audio.playClick === 'function') {
          MA.Audio.playClick();
        }
        onClick(e);
      });
      return btn;
    },

    buildLoadingScreen(data) {
      const wrap = document.createElement('div');
      wrap.className = 'ma-screen ma-menu-screen';
      const card = document.createElement('div');
      card.className = 'ma-menu-card ma-loading-card';
      const pct = Math.max(0, Math.min(100, Math.round(data.progress || 0)));
      card.innerHTML = `
        <div class="ma-eyebrow">PROJECT G1607 • INITIALIZING</div>
        <h1 class="ma-title">MARIMBA AUTOCLAVE</h1>
        <div class="ma-load-status" id="ma-load-status">${data.status || 'Preparing amphitheater...'}</div>
        <div class="ma-load-bar-bg">
          <div class="ma-load-bar-fill" id="ma-load-bar-fill" style="width:${pct}%"></div>
        </div>
        <div class="ma-load-pct" id="ma-load-pct">${pct}%</div>
      `;
      wrap.appendChild(card);
      return wrap;
    },

    updateLoadingProgress(pct, statusText) {
      const bar = document.getElementById('ma-load-bar-fill');
      const pctEl = document.getElementById('ma-load-pct');
      const statusEl = document.getElementById('ma-load-status');
      const clamped = Math.max(0, Math.min(100, Math.round(pct)));
      if (bar) bar.style.width = clamped + '%';
      if (pctEl) pctEl.textContent = clamped + '%';
      if (statusEl && statusText) statusEl.textContent = statusText;
    },

    buildMainMenu() {
      const wrap = document.createElement('div');
      wrap.className = 'ma-screen ma-menu-screen';

      const card = document.createElement('div');
      card.className = 'ma-menu-card';

      const subtitle = document.createElement('div');
      subtitle.className = 'ma-eyebrow';
      subtitle.textContent = 'PROJECT G1607 • PERCUSSION STEAM ADVENTURE';

      const title = document.createElement('h1');
      title.className = 'ma-title';
      title.textContent = 'MARIMBA AUTOCLAVE';

      const tagline = document.createElement('p');
      tagline.className = 'ma-tagline';
      tagline.textContent =
        'Command musical steam valves, tame surging pressure chambers, and sterilize sealed trays across ten harmonic amphitheaters.';

      const btnCol = document.createElement('div');
      btnCol.className = 'ma-menu-buttons';

      const highestUnlocked = MA.Progression ? MA.Progression.data.unlockedLevel : 1;
      const playLabel = highestUnlocked > 1 ? `Play (Level ${highestUnlocked})` : 'Play';

      btnCol.appendChild(
        this._makeButton(playLabel, 'ma-btn-primary', () => {
          this.game.startLevel(highestUnlocked - 1);
        })
      );
      btnCol.appendChild(
        this._makeButton('Level Selection', 'ma-btn-secondary', () => {
          MA.GameState.transition(MA.GameState.STATES.LEVEL_SELECT);
        })
      );
      btnCol.appendChild(
        this._makeButton('How to Play', 'ma-btn-secondary', () => {
          MA.GameState.transition(MA.GameState.STATES.HOW_TO_PLAY);
        })
      );
      btnCol.appendChild(
        this._makeButton('Settings', 'ma-btn-secondary', () => {
          this._settingsReturnState = MA.GameState.STATES.MENU;
          MA.GameState.transition(MA.GameState.STATES.SETTINGS);
        })
      );
      btnCol.appendChild(
        this._makeButton('Achievements', 'ma-btn-secondary', () => {
          MA.GameState.transition(MA.GameState.STATES.ACHIEVEMENTS);
        })
      );
      btnCol.appendChild(
        this._makeButton('Credits', 'ma-btn-ghost', () => {
          MA.GameState.transition(MA.GameState.STATES.CREDITS);
        })
      );

      card.appendChild(subtitle);
      card.appendChild(title);
      card.appendChild(tagline);
      card.appendChild(btnCol);
      wrap.appendChild(card);
      return wrap;
    },

    buildLevelSelect() {
      const wrap = document.createElement('div');
      wrap.className = 'ma-screen ma-panel-screen';

      const panel = document.createElement('div');
      panel.className = 'ma-panel ma-panel-wide ma-panel-scrollable';

      const completedCount = MA.Progression ? MA.Progression.getCompletedLevelsCount() : 0;
      const totalScore = MA.Progression ? MA.Progression.getTotalBestScore() : 0;

      const header = document.createElement('div');
      header.className = 'ma-panel-header';
      header.innerHTML = `<h2>SELECT AMPHITHEATER LEVEL</h2><span>Cleared: ${completedCount}/10 &bull; Total Best: ${totalScore} pts</span>`;
      panel.appendChild(header);

      const grid = document.createElement('div');
      grid.className = 'ma-level-grid';

      const levels = MA.Levels ? MA.Levels.getAll() : [];
      for (let i = 0; i < levels.length; i++) {
        const lvl = levels[i];
        const unlocked = MA.Progression ? MA.Progression.isLevelUnlocked(lvl.number) : lvl.number === 1;
        const completed = MA.Progression ? MA.Progression.isLevelCompleted(lvl.number) : false;
        const bestScore = MA.Progression ? MA.Progression.getBestScore(lvl.number) : 0;
        const bestRank = MA.Progression ? MA.Progression.getBestRank(lvl.number) : null;
        const bestTime = MA.Progression ? MA.Progression.getBestTime(lvl.number) : null;

        const tile = document.createElement('div');
        tile.className =
          'ma-level-tile ' + (unlocked ? (completed ? 'is-completed' : 'is-unlocked') : 'is-locked');
        tile.setAttribute('data-level', String(lvl.number));

        const statusIcon = completed ? '✓' : unlocked ? '▶' : '🔒';
        const topRow = document.createElement('div');
        topRow.className = 'ma-level-top';
        topRow.innerHTML = `<span class="ma-lvl-num">${statusIcon} LVL ${lvl.number}</span><span class="ma-lvl-badge ${
          completed ? 'is-rank' : ''
        }">${bestRank ? 'RANK ' + bestRank : unlocked ? 'OPEN' : 'LOCKED'}</span>`;

        const nameEl = document.createElement('div');
        nameEl.className = 'ma-lvl-name';
        nameEl.textContent = lvl.name;

        const tagsRow = document.createElement('div');
        tagsRow.className = 'ma-lvl-tags';
        const diffEl = document.createElement('span');
        diffEl.className = 'ma-lvl-diff ma-diff-' + (lvl.difficultyTier || 'moderate');
        diffEl.textContent = lvl.difficulty;
        tagsRow.appendChild(diffEl);

        const mechEl = document.createElement('div');
        mechEl.className = 'ma-lvl-mech';
        mechEl.textContent = lvl.mechanicTag || '';

        const scoreEl = document.createElement('div');
        scoreEl.className = 'ma-lvl-score';
        if (completed) {
          scoreEl.textContent = bestTime != null ? `Best: ${bestScore} pts • ${bestTime}s` : `Best: ${bestScore} pts`;
        } else {
          scoreEl.textContent = unlocked ? 'Ready to Play' : `Clear LVL ${lvl.number - 1} to unlock`;
        }

        tile.appendChild(topRow);
        tile.appendChild(nameEl);
        tile.appendChild(tagsRow);
        tile.appendChild(mechEl);
        tile.appendChild(scoreEl);

        if (unlocked) {
          tile.tabIndex = 0;
          tile.setAttribute('role', 'button');
          tile.setAttribute('aria-label', `Play Level ${lvl.number}: ${lvl.name}`);
          tile.addEventListener('click', () => {
            this.game.startLevel(lvl.number - 1);
          });
          tile.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              this.game.startLevel(lvl.number - 1);
            }
          });
        } else {
          tile.setAttribute('aria-disabled', 'true');
        }

        grid.appendChild(tile);
      }

      panel.appendChild(grid);

      const footer = document.createElement('div');
      footer.className = 'ma-panel-footer';
      footer.appendChild(
        this._makeButton('Back to Main Menu', 'ma-btn-secondary', () => {
          MA.GameState.transition(MA.GameState.STATES.MENU);
        })
      );
      panel.appendChild(footer);

      wrap.appendChild(panel);
      return wrap;
    },

    buildHowToPlay() {
      const wrap = document.createElement('div');
      wrap.className = 'ma-screen ma-panel-screen';

      const panel = document.createElement('div');
      panel.className = 'ma-panel';

      panel.innerHTML = `
        <div class="ma-panel-header">
          <h2>HOW TO PLAY</h2>
          <span>Autoclave Operator Manual</span>
        </div>
        <div class="ma-guide-grid">
          <div class="ma-guide-box">
            <h3>1. Core Objective</h3>
            <p>Activate mallet-pitch steam valves to heat each autoclave chamber and hold pressure inside the <strong>green safe zone</strong> until all sealed trays reach 100% sterilization.</p>
          </div>
          <div class="ma-guide-box">
            <h3>2. Pressure & Temperature</h3>
            <p>Active valves raise pressure and temperature. Too little pressure stalls sterilization; excess pressure risks critical rupture. Press <strong>Q</strong> or click Release to vent excess steam.</p>
          </div>
          <div class="ma-guide-box">
            <h3>3. Keyboard Controls</h3>
            <p><strong>A / D</strong> or <strong>← / →</strong>: Move operator & select chambers<br/>
            <strong>W / S</strong> or <strong>↑ / ↓</strong>: Target upper / lower valves<br/>
            <strong>SPACE / E</strong>: Activate valve &bull; <strong>Q</strong>: Release steam<br/>
            <strong>ESC</strong>: Pause &bull; <strong>R</strong>: Restart level</p>
          </div>
          <div class="ma-guide-box">
            <h3>4. Mouse & Hazards</h3>
            <p><strong>Left Click</strong> valves, chamber nodes, or steam vents directly. Keep the <strong>Crystal</strong> centered on tilting beams, avoid moving mallets, and time inputs around <strong>Acoustic Dampeners</strong>.</p>
          </div>
        </div>
      `;

      const footer = document.createElement('div');
      footer.className = 'ma-panel-footer';
      footer.appendChild(
        this._makeButton('Replay Tutorials', 'ma-btn-secondary', () => {
          if (MA.Tutorial && typeof MA.Tutorial.replayAll === 'function') {
            MA.Tutorial.replayAll();
          }
          this.game.startLevel(0);
        })
      );
      footer.appendChild(
        this._makeButton('Back to Main Menu', 'ma-btn-primary', () => {
          MA.GameState.transition(MA.GameState.STATES.MENU);
        })
      );
      panel.appendChild(footer);
      wrap.appendChild(panel);
      return wrap;
    },

    buildSettings(returnState) {
      const wrap = document.createElement('div');
      wrap.className = 'ma-screen ma-panel-screen';

      const panel = document.createElement('div');
      panel.className = 'ma-panel ma-panel-scrollable';

      const settings = MA.Progression ? MA.Progression.getSettings() : {
        soundEnabled: true,
        musicEnabled: true,
        masterVolume: 0.8,
        musicVolume: 0.65,
        sfxVolume: 0.85,
        graphicsQuality: 'high',
        controlScheme: 'both',
        moveSensitivity: 1.0,
        touchControls: 'auto'
      };

      const header = document.createElement('div');
      header.className = 'ma-panel-header';
      header.innerHTML = '<h2>ADVANCED SETTINGS</h2><span>Audio, Graphics &amp; Controls</span>';
      panel.appendChild(header);

      const body = document.createElement('div');
      body.className = 'ma-settings-sections';

      const makeToggle = (label, key) => {
        const row = document.createElement('label');
        row.className = 'ma-setting-row';
        const span = document.createElement('span');
        span.textContent = label;
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.checked = Boolean(settings[key]);
        input.addEventListener('change', () => {
          if (MA.Progression) MA.Progression.updateSettings({ [key]: input.checked });
        });
        row.appendChild(span);
        row.appendChild(input);
        return row;
      };

      const makeSlider = (label, key, minPct, maxPct, scale = 100) => {
        const row = document.createElement('label');
        row.className = 'ma-setting-row';
        const span = document.createElement('span');
        span.textContent = label;
        const right = document.createElement('div');
        right.className = 'ma-slider-wrap';
        const input = document.createElement('input');
        input.type = 'range';
        input.min = String(minPct);
        input.max = String(maxPct);
        input.value = String(Math.round((settings[key] != null ? settings[key] : 1) * scale));
        const val = document.createElement('span');
        val.className = 'ma-slider-val';
        val.textContent = input.value + '%';
        input.addEventListener('input', () => {
          val.textContent = input.value + '%';
          if (MA.Progression) MA.Progression.updateSettings({ [key]: Number(input.value) / scale });
        });
        right.appendChild(input);
        right.appendChild(val);
        row.appendChild(span);
        row.appendChild(right);
        return row;
      };

      const makeSelect = (label, key, options) => {
        const row = document.createElement('label');
        row.className = 'ma-setting-row';
        const span = document.createElement('span');
        span.textContent = label;
        const select = document.createElement('select');
        select.className = 'ma-select';
        for (let i = 0; i < options.length; i++) {
          const opt = document.createElement('option');
          opt.value = options[i].value;
          opt.textContent = options[i].label;
          if (settings[key] === options[i].value) opt.selected = true;
          select.appendChild(opt);
        }
        select.addEventListener('change', () => {
          if (MA.Progression) MA.Progression.updateSettings({ [key]: select.value });
        });
        row.appendChild(span);
        row.appendChild(select);
        return row;
      };

      const audioSec = document.createElement('div');
      audioSec.className = 'ma-setting-group';
      audioSec.innerHTML = '<h3>Audio</h3>';
      audioSec.appendChild(makeToggle('Sound Effects (ON/OFF)', 'soundEnabled'));
      audioSec.appendChild(makeToggle('Music & Ambience (ON/OFF)', 'musicEnabled'));
      audioSec.appendChild(makeSlider('Master Volume', 'masterVolume', 0, 100));
      audioSec.appendChild(makeSlider('Music Volume', 'musicVolume', 0, 100));
      audioSec.appendChild(makeSlider('Effects Volume', 'sfxVolume', 0, 100));

      const gfxCtrlSec = document.createElement('div');
      gfxCtrlSec.className = 'ma-setting-group';
      gfxCtrlSec.innerHTML = '<h3>Graphics &amp; Controls</h3>';
      gfxCtrlSec.appendChild(
        makeSelect('Graphics Quality', 'graphicsQuality', [
          { value: 'high', label: 'High (Full Particles & DPR)' },
          { value: 'medium', label: 'Medium (Balanced)' },
          { value: 'low', label: 'Low (Mobile Performance)' }
        ])
      );
      gfxCtrlSec.appendChild(
        makeSelect('Keyboard Layout', 'controlScheme', [
          { value: 'both', label: 'WASD + Arrow Keys' },
          { value: 'wasd', label: 'WASD Only' },
          { value: 'arrows', label: 'Arrow Keys Only' }
        ])
      );
      gfxCtrlSec.appendChild(makeSlider('Operator Speed', 'moveSensitivity', 75, 135));
      gfxCtrlSec.appendChild(
        makeSelect('Touch / Mobile Controls', 'touchControls', [
          { value: 'auto', label: 'Auto (Touch / Narrow Screens)' },
          { value: 'on', label: 'Always Show On-Screen Pad' },
          { value: 'off', label: 'Hidden' }
        ])
      );

      body.appendChild(audioSec);
      body.appendChild(gfxCtrlSec);
      panel.appendChild(body);

      const footer = document.createElement('div');
      footer.className = 'ma-panel-footer';
      footer.appendChild(
        this._makeButton('Replay Tutorials', 'ma-btn-secondary', () => {
          if (MA.Tutorial && typeof MA.Tutorial.replayAll === 'function') {
            MA.Tutorial.replayAll();
          }
          this.showToastNotification('Tutorials reset — mechanic hints will appear as you play.');
        })
      );
      footer.appendChild(
        this._makeButton('Reset Defaults', 'ma-btn-ghost', () => {
          if (MA.Progression && typeof MA.Progression.resetSettings === 'function') {
            MA.Progression.resetSettings();
          }
          this.renderForState(MA.GameState.STATES.SETTINGS);
        })
      );
      footer.appendChild(
        this._makeButton('Done', 'ma-btn-primary', () => {
          MA.GameState.transition(returnState || MA.GameState.STATES.MENU);
        })
      );
      panel.appendChild(footer);
      wrap.appendChild(panel);
      return wrap;
    },

    buildAchievementsScreen() {
      const wrap = document.createElement('div');
      wrap.className = 'ma-screen ma-panel-screen';
      const panel = document.createElement('div');
      panel.className = 'ma-panel ma-panel-scrollable';

      const catalog = MA.Achievements ? MA.Achievements.getCatalog() : [];
      const unlockedCount = MA.Achievements ? MA.Achievements.getUnlockedCount() : 0;

      const header = document.createElement('div');
      header.className = 'ma-panel-header';
      header.innerHTML = `<h2>ACHIEVEMENTS &amp; REWARDS</h2><span>Unlocked: ${unlockedCount} / ${catalog.length}</span>`;
      panel.appendChild(header);

      const grid = document.createElement('div');
      grid.className = 'ma-guide-grid';
      for (let i = 0; i < catalog.length; i++) {
        const ach = catalog[i];
        const unlocked = MA.Achievements ? MA.Achievements.isUnlocked(ach.id) : false;
        const card = document.createElement('div');
        card.className = 'ma-ach-card ' + (unlocked ? 'is-unlocked' : 'is-locked');
        card.innerHTML = `
          <div class="ma-ach-icon">${unlocked ? ach.icon : '🔒'}</div>
          <div class="ma-ach-body">
            <div class="ma-ach-title">${ach.title}</div>
            <div class="ma-ach-desc">${ach.description}</div>
            <div class="ma-ach-reward">${unlocked ? 'UNLOCKED • ' + ach.reward : ach.reward}</div>
          </div>
        `;
        grid.appendChild(card);
      }
      panel.appendChild(grid);

      const footer = document.createElement('div');
      footer.className = 'ma-panel-footer';
      footer.appendChild(
        this._makeButton('Back to Main Menu', 'ma-btn-primary', () => {
          MA.GameState.transition(MA.GameState.STATES.MENU);
        })
      );
      panel.appendChild(footer);
      wrap.appendChild(panel);
      return wrap;
    },

    showAchievementNotification(ach) {
      if (!this.overlay || !ach) return;
      const banner = document.createElement('div');
      banner.className = 'ma-ach-toast';
      banner.innerHTML = `
        <span class="ma-ach-toast-icon">${ach.icon}</span>
        <div>
          <div class="ma-ach-toast-eyebrow">ACHIEVEMENT UNLOCKED!</div>
          <div class="ma-ach-toast-title">${ach.title} (${ach.reward})</div>
        </div>
      `;
      this.overlay.appendChild(banner);
      global.setTimeout(() => {
        banner.remove();
      }, 3600);
    },

    buildCredits() {
      const wrap = document.createElement('div');
      wrap.className = 'ma-screen ma-panel-screen';
      const panel = document.createElement('div');
      panel.className = 'ma-panel ma-panel-narrow';
      panel.innerHTML = `
        <div class="ma-panel-header">
          <h2>CREDITS</h2>
          <span>Marimba Autoclave — G1607</span>
        </div>
        <div class="ma-credits-body">
          <p><strong>Design & Engineering:</strong> Project G1607 Team</p>
          <p><strong>Visual Art:</strong> Custom 2D HTML5 Canvas Brass & Percussion Architecture</p>
          <p><strong>Audio Engine:</strong> Original Procedural Web Audio API Percussion & Steam Synthesizer</p>
          <p><strong>Technology:</strong> Vanilla HTML5, CSS3, JavaScript (Zero External Assets)</p>
        </div>
      `;
      const footer = document.createElement('div');
      footer.className = 'ma-panel-footer';
      footer.appendChild(
        this._makeButton('Replay Tutorials', 'ma-btn-secondary', () => {
          if (MA.Tutorial && typeof MA.Tutorial.replayAll === 'function') {
            MA.Tutorial.replayAll();
          }
          this.game.startLevel(0);
        })
      );
      footer.appendChild(
        this._makeButton('Back to Main Menu', 'ma-btn-primary', () => {
          MA.GameState.transition(MA.GameState.STATES.MENU);
        })
      );
      panel.appendChild(footer);
      wrap.appendChild(panel);
      return wrap;
    },

    buildControlsIntro(levelIndex) {
      const wrap = document.createElement('div');
      wrap.className = 'ma-screen ma-panel-screen';
      const panel = document.createElement('div');
      panel.className = 'ma-panel ma-panel-narrow';
      panel.innerHTML = `
        <div class="ma-panel-header">
          <h2>OPERATOR BRIEFING</h2>
          <span>Controls Before Level 1</span>
        </div>
        <div class="ma-credits-body">
          <p><strong>Move / Select:</strong> A / D or Left / Right Arrows (or Click directly)</p>
          <p><strong>Upper / Lower Valves:</strong> W / S or Up / Down Arrows</p>
          <p><strong>Activate Valve:</strong> SPACE, E, or Left Click</p>
          <p><strong>Release Steam:</strong> Q or Click the Steam Vent</p>
          <p><strong>Pause / Restart:</strong> ESC to Pause &bull; R to Restart</p>
        </div>
      `;
      const footer = document.createElement('div');
      footer.className = 'ma-panel-footer';
      footer.appendChild(
        this._makeButton('Begin First Symphony', 'ma-btn-primary', () => {
          this.game.startLevel(levelIndex, { skipIntro: true });
        })
      );
      panel.appendChild(footer);
      wrap.appendChild(panel);
      return wrap;
    },

    buildTutorialBannerShell() {
      const box = document.createElement('div');
      box.id = 'tutorial-banner';
      box.className = 'ma-tutorial-banner';
      box.style.display = 'none';

      const content = document.createElement('div');
      content.className = 'ma-tutorial-content';
      const title = document.createElement('div');
      title.id = 'tutorial-title';
      title.className = 'ma-tutorial-title';
      const text = document.createElement('div');
      text.id = 'tutorial-text';
      text.className = 'ma-tutorial-text';
      content.appendChild(title);
      content.appendChild(text);

      const dismissBtn = this._makeButton('Got It', 'ma-btn-hud ma-btn-primary', () => {
        if (MA.Tutorial) {
          MA.Tutorial.dismissCurrent(this.game.currentLevelIndex);
        }
      });

      box.appendChild(content);
      box.appendChild(dismissBtn);
      return box;
    },

    updateTutorialBanner(hint) {
      const box = document.getElementById('tutorial-banner');
      if (!box) return;
      if (!hint) {
        box.style.display = 'none';
        return;
      }
      const title = document.getElementById('tutorial-title');
      const text = document.getElementById('tutorial-text');
      if (title) title.textContent = hint.title;
      if (text) text.textContent = hint.text;
      box.style.display = 'flex';
    },

    showToastNotification(message) {
      if (!this.overlay) return;
      const toast = document.createElement('div');
      toast.className = 'ma-toast';
      toast.textContent = message;
      this.overlay.appendChild(toast);
      global.setTimeout(() => {
        toast.remove();
      }, 2800);
    },

    buildTouchControls() {
      const mode =
        MA.Progression && MA.Progression.getSettings
          ? MA.Progression.getSettings().touchControls
          : 'auto';
      if (mode === 'off') return null;

      const isTouchCapable =
        (typeof global.matchMedia === 'function' && global.matchMedia('(pointer: coarse)').matches) ||
        'ontouchstart' in global ||
        global.innerWidth <= 960;

      if (mode === 'auto' && !isTouchCapable) return null;

      const bar = document.createElement('div');
      bar.id = 'mobile-controls';
      bar.className = 'ma-touch-controls';

      const bindHold = (btn, action) => {
        const down = (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (MA.Input) MA.Input.setVirtualAction(action, true);
        };
        const up = (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (MA.Input) MA.Input.setVirtualAction(action, false);
        };
        btn.addEventListener('pointerdown', down);
        btn.addEventListener('pointerup', up);
        btn.addEventListener('pointercancel', up);
        btn.addEventListener('pointerleave', up);
      };

      const bindTap = (btn, action) => {
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (MA.Input) MA.Input.triggerVirtualAction(action);
        });
      };

      const leftGroup = document.createElement('div');
      leftGroup.className = 'ma-touch-group';
      const btnLeft = this._makeButton('◀', 'ma-touch-btn', () => {});
      const btnRight = this._makeButton('▶', 'ma-touch-btn', () => {});
      const btnUp = this._makeButton('▲', 'ma-touch-btn', () => {});
      const btnDown = this._makeButton('▼', 'ma-touch-btn', () => {});
      bindHold(btnLeft, 'left');
      bindHold(btnRight, 'right');
      bindTap(btnUp, 'up');
      bindTap(btnDown, 'down');
      leftGroup.appendChild(btnLeft);
      leftGroup.appendChild(btnUp);
      leftGroup.appendChild(btnDown);
      leftGroup.appendChild(btnRight);

      const rightGroup = document.createElement('div');
      rightGroup.className = 'ma-touch-group';
      const btnValve = this._makeButton('VALVE', 'ma-touch-btn ma-touch-primary', () => {});
      const btnVent = this._makeButton('VENT', 'ma-touch-btn ma-touch-warn', () => {});
      bindTap(btnValve, 'activate');
      bindTap(btnVent, 'release');
      rightGroup.appendChild(btnValve);
      rightGroup.appendChild(btnVent);

      bar.appendChild(leftGroup);
      bar.appendChild(rightGroup);
      return bar;
    },

    buildGameplayHudBar() {
      const hud = document.createElement('div');
      hud.className = 'ma-hud-top';
      const meta = MA.Levels ? MA.Levels.getMeta(this.game.currentLevelIndex) : { number: 1, name: 'Level 1' };

      const left = document.createElement('div');
      left.className = 'ma-hud-group';
      left.innerHTML = `<span class="ma-hud-pill">LVL ${meta.number}: ${meta.name}</span><span id="hud-chamber" class="ma-hud-pill">NODE: --</span><span id="hud-score" class="ma-hud-pill">SCORE: 0</span><span id="hud-timer" class="ma-hud-pill">TIME: 00:00</span><span id="hud-warning" class="ma-hud-pill ma-hud-warn" style="display:none"></span>`;

      const right = document.createElement('div');
      right.className = 'ma-hud-group';
      right.appendChild(
        this._makeButton('Restart (R)', 'ma-btn-hud', () => {
          this.game.restartLevel();
        })
      );
      right.appendChild(
        this._makeButton('Pause (ESC)', 'ma-btn-hud', () => {
          this.game.pause();
        })
      );

      hud.appendChild(left);
      hud.appendChild(right);
      return hud;
    },

    buildPauseMenu() {
      const wrap = document.createElement('div');
      wrap.className = 'ma-screen ma-modal-backdrop';
      const panel = document.createElement('div');
      panel.className = 'ma-panel ma-panel-narrow ma-pause-panel';

      const meta = MA.Levels ? MA.Levels.getMeta(this.game.currentLevelIndex) : { number: 1, name: 'Level 1' };
      const curScore = this.game.gameplay && this.game.gameplay.scoring ? this.game.gameplay.scoring.score : 0;
      const curTime = (this.game.levelTime || 0).toFixed(1);

      const header = document.createElement('div');
      header.className = 'ma-panel-header';
      header.innerHTML = `<h2>PAUSED</h2><span>LVL ${meta.number}: ${meta.name}</span>`;
      panel.appendChild(header);

      const summary = document.createElement('div');
      summary.className = 'ma-pause-summary';
      summary.innerHTML = `<span>Score: <strong>${curScore}</strong></span><span>Time: <strong>${curTime}s</strong></span>`;
      panel.appendChild(summary);

      const settings = MA.Progression ? MA.Progression.getSettings() : { soundEnabled: true, musicEnabled: true };
      const quickAudio = document.createElement('div');
      quickAudio.className = 'ma-pause-audio';
      const mkQuickToggle = (label, key) => {
        const lbl = document.createElement('label');
        lbl.className = 'ma-setting-row';
        const span = document.createElement('span');
        span.textContent = label;
        const inp = document.createElement('input');
        inp.type = 'checkbox';
        inp.checked = Boolean(settings[key]);
        inp.addEventListener('change', () => {
          if (MA.Progression) MA.Progression.updateSettings({ [key]: inp.checked });
        });
        lbl.appendChild(span);
        lbl.appendChild(inp);
        return lbl;
      };
      quickAudio.appendChild(mkQuickToggle('Sound Effects', 'soundEnabled'));
      quickAudio.appendChild(mkQuickToggle('Music', 'musicEnabled'));
      panel.appendChild(quickAudio);

      const btns = document.createElement('div');
      btns.className = 'ma-menu-buttons';
      btns.appendChild(this._makeButton('Resume (ESC / P)', 'ma-btn-primary', () => this.game.resume()));
      btns.appendChild(this._makeButton('Restart Level (R)', 'ma-btn-secondary', () => this.game.restartLevel()));
      btns.appendChild(
        this._makeButton('Sound & Control Settings', 'ma-btn-secondary', () => {
          this._settingsReturnState = MA.GameState.STATES.PAUSED;
          MA.GameState.transition(MA.GameState.STATES.SETTINGS);
        })
      );
      btns.appendChild(
        this._makeButton('Controls', 'ma-btn-secondary', () => {
          this.showControlsPopup();
        })
      );
      btns.appendChild(
        this._makeButton('Main Menu', 'ma-btn-ghost', () => {
          MA.GameState.transition(MA.GameState.STATES.MENU);
        })
      );

      panel.appendChild(btns);
      wrap.appendChild(panel);
      return wrap;
    },

    showControlsPopup() {
      const host = this.elements.screenHost;
      if (!host) return;
      const modal = document.createElement('div');
      modal.className = 'ma-screen ma-modal-backdrop';
      const panel = document.createElement('div');
      panel.className = 'ma-panel ma-panel-narrow';
      panel.innerHTML = `
        <div class="ma-panel-header"><h2>CONTROLS</h2><span>Quick Reference</span></div>
        <div class="ma-credits-body">
          <p><strong>A / D or Arrows:</strong> Move &amp; Select</p>
          <p><strong>W / S or Up / Down:</strong> Select Upper / Lower Mechanism</p>
          <p><strong>SPACE / E / Click:</strong> Activate Steam Valve</p>
          <p><strong>Q / Click Vent:</strong> Release Excess Pressure</p>
          <p><strong>ESC:</strong> Pause &bull; <strong>R:</strong> Restart</p>
        </div>
      `;
      const footer = document.createElement('div');
      footer.className = 'ma-panel-footer';
      footer.appendChild(
        this._makeButton('Back', 'ma-btn-primary', () => {
          modal.remove();
        })
      );
      panel.appendChild(footer);
      modal.appendChild(panel);
      host.appendChild(modal);
    },

    buildVictoryScreen(data) {
      const wrap = document.createElement('div');
      wrap.className = 'ma-screen ma-modal-backdrop';
      const panel = document.createElement('div');
      panel.className = 'ma-panel ma-panel-narrow';
      const hasNext = this.game.currentLevelIndex < 9;
      const bonuses = Array.isArray(data.bonuses) ? data.bonuses : [];
      const bonusSummary = {};
      for (let i = 0; i < bonuses.length; i++) {
        const b = bonuses[i];
        bonusSummary[b.label] = (bonusSummary[b.label] || 0) + b.points;
      }
      const bonusRows = Object.keys(bonusSummary)
        .map((k) => `<div class="ma-bonus-row"><span>${k}</span><span>+${bonusSummary[k]}</span></div>`)
        .join('');

      panel.innerHTML = `
        <div class="ma-panel-header">
          <h2>LEVEL COMPLETED</h2>
          <span>Rank ${data.rank || 'B'}</span>
        </div>
        <div class="ma-credits-body">
          <p><strong>Final Score:</strong> ${data.score || 0} pts</p>
          <p><strong>Completion Time:</strong> ${(data.time || 0).toFixed(1)}s</p>
          ${bonusRows ? `<div class="ma-bonus-list">${bonusRows}</div>` : ''}
        </div>
      `;
      const footer = document.createElement('div');
      footer.className = 'ma-panel-footer';
      footer.appendChild(this._makeButton('Retry', 'ma-btn-secondary', () => this.game.restartLevel()));
      if (hasNext) {
        footer.appendChild(
          this._makeButton('Next Level', 'ma-btn-primary', () => this.game.startLevel(this.game.currentLevelIndex + 1))
        );
      }
      footer.appendChild(
        this._makeButton('Level Selection', 'ma-btn-secondary', () =>
          MA.GameState.transition(MA.GameState.STATES.LEVEL_SELECT)
        )
      );
      footer.appendChild(
        this._makeButton('Main Menu', 'ma-btn-ghost', () => MA.GameState.transition(MA.GameState.STATES.MENU))
      );
      panel.appendChild(footer);
      wrap.appendChild(panel);
      return wrap;
    },

    updateHud(score, timeSeconds, timeLimit, warningText, activeChamberLabel) {
      const chamberEl = document.getElementById('hud-chamber');
      if (chamberEl && activeChamberLabel) {
        chamberEl.textContent = `NODE: ${activeChamberLabel}`;
      }
      const scoreEl = document.getElementById('hud-score');
      if (scoreEl) {
        scoreEl.textContent = `SCORE: ${score}`;
      }
      const timerEl = document.getElementById('hud-timer');
      if (timerEl) {
        const displaySec = timeLimit ? Math.max(0, timeLimit - timeSeconds) : timeSeconds;
        const mins = Math.floor(displaySec / 60);
        const secs = Math.floor(displaySec % 60);
        const mm = String(mins).padStart(2, '0');
        const ss = String(secs).padStart(2, '0');
        timerEl.textContent = timeLimit ? `LEFT: ${mm}:${ss}` : `TIME: ${mm}:${ss}`;
        timerEl.style.borderColor = timeLimit && displaySec <= 15 ? 'var(--danger)' : '';
      }
      const warnEl = document.getElementById('hud-warning');
      if (warnEl) {
        warnEl.textContent = warningText || '';
        warnEl.style.display = warningText ? 'inline-block' : 'none';
      }
    },

    buildGameOverScreen(data) {
      const wrap = document.createElement('div');
      wrap.className = 'ma-screen ma-modal-backdrop';
      const panel = document.createElement('div');
      panel.className = 'ma-panel ma-panel-narrow';
      panel.innerHTML = `
        <div class="ma-panel-header">
          <h2>AUTOCLAVE FAILURE</h2>
          <span>${data.reason || 'System Instability'}</span>
        </div>
        <div class="ma-credits-body">
          <p><strong>Score:</strong> ${data.score || 0}</p>
        </div>
      `;
      const footer = document.createElement('div');
      footer.className = 'ma-panel-footer';
      if (data.hasCheckpoint && typeof this.game.retryFromCheckpoint === 'function') {
        footer.appendChild(
          this._makeButton('Retry from Checkpoint', 'ma-btn-primary', () => this.game.retryFromCheckpoint())
        );
        footer.appendChild(this._makeButton('Restart Level', 'ma-btn-secondary', () => this.game.restartLevel()));
      } else {
        footer.appendChild(this._makeButton('Retry', 'ma-btn-primary', () => this.game.restartLevel()));
      }
      footer.appendChild(
        this._makeButton('Main Menu', 'ma-btn-ghost', () => MA.GameState.transition(MA.GameState.STATES.MENU))
      );
      panel.appendChild(footer);
      wrap.appendChild(panel);
      return wrap;
    },

    buildGrandVictoryScreen(data) {
      const wrap = document.createElement('div');
      wrap.className = 'ma-screen ma-modal-backdrop';
      const panel = document.createElement('div');
      panel.className = 'ma-panel';
      panel.innerHTML = `
        <div class="ma-panel-header">
          <h2>THE GRAND MARIMBA IS RESTORED!</h2>
          <span>Master Percussion Engineer</span>
        </div>
        <div class="ma-credits-body">
          <p><strong>Final Score:</strong> ${data.score || 0} pts (Finale: ${data.levelScore || 0} pts)</p>
          <p><strong>Total Completed Levels:</strong> ${data.completedLevels || 10} / 10</p>
          <p><strong>Total Time:</strong> ${(data.totalTime || 0).toFixed(1)}s</p>
          <p><strong>Overall Performance Rating:</strong> Rank ${data.overallRank || 'S'}</p>
          <p><strong>Best Achievement:</strong> ${data.bestAchievement || 'Grand Marimba Restorer'}</p>
        </div>
      `;
      const footer = document.createElement('div');
      footer.className = 'ma-panel-footer';
      footer.appendChild(this._makeButton('Replay Finale', 'ma-btn-secondary', () => this.game.restartLevel()));
      footer.appendChild(
        this._makeButton('Replay From Level 1', 'ma-btn-secondary', () => this.game.startLevel(0, { skipIntro: true }))
      );
      footer.appendChild(
        this._makeButton('Main Menu', 'ma-btn-primary', () => MA.GameState.transition(MA.GameState.STATES.MENU))
      );
      panel.appendChild(footer);
      wrap.appendChild(panel);
      return wrap;
    }
  };

  MA.UI = UI;
})(window);
