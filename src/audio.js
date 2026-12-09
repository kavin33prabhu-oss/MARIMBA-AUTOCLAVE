(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  const PITCH_FREQS = {
    C4: 261.63,
    D4: 293.66,
    E4: 329.63,
    F4: 349.23,
    G4: 392.0,
    A4: 440.0,
    B4: 493.88,
    C5: 523.25,
    D5: 587.33
  };

  const AudioSystem = {
    ctx: null,
    masterGain: null,
    musicGain: null,
    sfxGain: null,
    unlocked: false,
    musicTimer: null,
    musicMode: 'none', // 'none' | 'menu' | 'ambience'
    stepIndex: 0,
    settings: {
      soundEnabled: true,
      musicEnabled: true,
      masterVolume: 0.8,
      musicVolume: 0.65,
      sfxVolume: 0.85
    },

    init(initialSettings) {
      if (initialSettings) {
        this.settings = Object.assign({}, this.settings, initialSettings);
      }
      const unlockHandler = () => this.unlock();
      global.addEventListener('pointerdown', unlockHandler, { passive: true });
      global.addEventListener('keydown', unlockHandler, { passive: true });
    },

    ensureContext() {
      if (this.ctx) return true;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return false;
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        this.musicGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
        this.applySettings(this.settings);
        return true;
      } catch (err) {
        return false;
      }
    },

    unlock() {
      if (!this.ensureContext()) return;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.unlocked) {
        this.unlocked = true;
        if (this.musicMode !== 'none') {
          this._restartMusicLoop();
        }
      }
    },

    applySettings(newSettings) {
      this.settings = Object.assign({}, this.settings, newSettings || {});
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const master = Math.max(0, Math.min(1, this.settings.masterVolume));
      const music = this.settings.musicEnabled ? Math.max(0, Math.min(1, this.settings.musicVolume)) : 0;
      const sfx = this.settings.soundEnabled ? Math.max(0, Math.min(1, this.settings.sfxVolume)) : 0;

      this.masterGain.gain.setTargetAtTime(master, now, 0.03);
      this.musicGain.gain.setTargetAtTime(music * 0.4, now, 0.04);
      this.sfxGain.gain.setTargetAtTime(sfx, now, 0.03);
    },

    setMusicMode(mode) {
      if (this.musicMode === mode) return;
      this.musicMode = mode;
      this._restartMusicLoop();
    },

    _restartMusicLoop() {
      if (this.musicTimer) {
        global.clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      if (!this.unlocked || this.musicMode === 'none') return;

      const menuNotes = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 392.0];
      const ambienceNotes = [196.0, 246.94, 293.66, 261.63];

      this.stepIndex = 0;
      const intervalMs = this.musicMode === 'menu' ? 420 : 1400;
      this.musicTimer = global.setInterval(() => {
        if (!this.ctx || this.ctx.state !== 'running' || !this.settings.musicEnabled) return;
        const seq = this.musicMode === 'menu' ? menuNotes : ambienceNotes;
        const freq = seq[this.stepIndex % seq.length];
        this.stepIndex++;
        this._playMusicTone(freq, this.musicMode === 'menu' ? 0.35 : 1.1, this.musicMode === 'menu' ? 0.14 : 0.08);
      }, intervalMs);
    },

    _playMusicTone(freq, duration, gainLevel) {
      if (!this.ctx || !this.musicGain) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(gainLevel, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + duration + 0.03);
    },

    _canPlaySfx() {
      return Boolean(this.unlocked && this.ctx && this.ctx.state === 'running' && this.settings.soundEnabled);
    },

    playClick() {
      if (!this._canPlaySfx()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.06);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.08);
    },

    playValve(pitchName, active) {
      if (!this._canPlaySfx()) return;
      const now = this.ctx.currentTime;
      const baseFreq = PITCH_FREQS[pitchName] || 329.63;
      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(active ? baseFreq : baseFreq * 0.78, now);
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(baseFreq * 2, now);

      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      osc.connect(gain);
      overtone.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      overtone.start(now);
      osc.stop(now + 0.3);
      overtone.stop(now + 0.3);
    },

    playSteamRelease() {
      if (!this._canPlaySfx()) return;
      const now = this.ctx.currentTime;
      const length = Math.floor(this.ctx.sampleRate * 0.28);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2200, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.005, now + 0.28);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      src.start(now);
    },

    playWarning() {
      if (!this._canPlaySfx()) return;
      const now = this.ctx.currentTime;
      for (let i = 0; i < 2; i++) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(i === 0 ? 480 : 380, now + i * 0.11);
        gain.gain.setValueAtTime(0.11, now + i * 0.11);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.09);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + i * 0.11);
        osc.stop(now + i * 0.11 + 0.1);
      }
    },

    playDampener() {
      if (!this._canPlaySfx()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(88, now + 0.35);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.4);
    },

    playCrystalWarning() {
      if (!this._canPlaySfx()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.2);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.24);
    },

    playSterilize() {
      if (!this._canPlaySfx()) return;
      const notes = [523.25, 659.25, 783.99];
      const now = this.ctx.currentTime;
      for (let i = 0; i < notes.length; i++) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(notes[i], now + i * 0.08);
        gain.gain.setValueAtTime(0.18, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.28);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.3);
      }
    },

    playVictory() {
      if (!this._canPlaySfx()) return;
      const notes = [392.0, 493.88, 587.33, 783.99];
      const now = this.ctx.currentTime;
      for (let i = 0; i < notes.length; i++) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(notes[i], now + i * 0.11);
        gain.gain.setValueAtTime(0.22, now + i * 0.11);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.45);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + i * 0.11);
        osc.stop(now + i * 0.11 + 0.48);
      }
    },

    playGameOver() {
      if (!this._canPlaySfx()) return;
      const notes = [329.63, 293.66, 246.94, 196.0];
      const now = this.ctx.currentTime;
      for (let i = 0; i < notes.length; i++) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(notes[i], now + i * 0.13);
        gain.gain.setValueAtTime(0.12, now + i * 0.13);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.13 + 0.32);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + i * 0.13);
        osc.stop(now + i * 0.13 + 0.35);
      }
    }
  };

  MA.Audio = AudioSystem;
})(window);
