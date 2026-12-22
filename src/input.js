(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  const ACTION_KEYS = {
    left: ['KeyA', 'ArrowLeft'],
    right: ['KeyD', 'ArrowRight'],
    up: ['KeyW', 'ArrowUp'],
    down: ['KeyS', 'ArrowDown'],
    activate: ['Space'],
    interact: ['KeyE'],
    release: ['KeyQ'],
    pause: ['Escape', 'KeyP'],
    restart: ['KeyR']
  };

  const SCHEME_KEYS = {
    wasd: {
      left: ['KeyA'],
      right: ['KeyD'],
      up: ['KeyW'],
      down: ['KeyS']
    },
    arrows: {
      left: ['ArrowLeft'],
      right: ['ArrowRight'],
      up: ['ArrowUp'],
      down: ['ArrowDown']
    }
  };

  const PREVENT_DEFAULT_CODES = new Set([
    'Space',
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight'
  ]);

  const Input = {
    keysDown: new Set(),
    justPressedCodes: new Set(),
    virtualDown: new Set(),
    virtualJustPressed: new Set(),
    mouse: {
      x: 640,
      y: 360,
      inside: false,
      down: false
    },
    clickQueue: [],
    initialized: false,
    canvas: null,

    init(canvas) {
      this.canvas = canvas;
      if (this.initialized) return;
      this.initialized = true;

      global.addEventListener('keydown', (e) => this._onKeyDown(e));
      global.addEventListener('keyup', (e) => this._onKeyUp(e));
      global.addEventListener('blur', () => this.clearAll());

      if (canvas) {
        canvas.addEventListener('mousemove', (e) => this._onMouseMove(e));
        canvas.addEventListener('mouseenter', () => {
          this.mouse.inside = true;
        });
        canvas.addEventListener('mouseleave', () => {
          this.mouse.inside = false;
          this.mouse.down = false;
        });
        canvas.addEventListener('mousedown', (e) => this._onMouseDown(e));
        global.addEventListener('mouseup', () => {
          this.mouse.down = false;
        });
      }
    },

    _onKeyDown(e) {
      if (PREVENT_DEFAULT_CODES.has(e.code)) {
        e.preventDefault();
      }
      if (e.repeat) return;
      if (!this.keysDown.has(e.code)) {
        this.keysDown.add(e.code);
        this.justPressedCodes.add(e.code);
      }
    },

    _onKeyUp(e) {
      this.keysDown.delete(e.code);
    },

    _onMouseMove(e) {
      if (MA.Renderer && typeof MA.Renderer.screenToLogical === 'function') {
        const pt = MA.Renderer.screenToLogical(e.clientX, e.clientY);
        this.mouse.x = pt.x;
        this.mouse.y = pt.y;
      }
    },

    _onMouseDown(e) {
      if (e.button !== 0) return;
      this._onMouseMove(e);
      this.mouse.down = true;
      this.clickQueue.push({
        x: this.mouse.x,
        y: this.mouse.y,
        button: e.button,
        timestamp: performance.now()
      });
    },

    _getActionCodes(action) {
      const scheme =
        MA.Progression && MA.Progression.getSettings
          ? MA.Progression.getSettings().controlScheme
          : 'both';
      if (scheme && SCHEME_KEYS[scheme] && SCHEME_KEYS[scheme][action]) {
        return SCHEME_KEYS[scheme][action];
      }
      return ACTION_KEYS[action];
    },

    setVirtualAction(action, isDown) {
      if (isDown) {
        if (!this.virtualDown.has(action)) {
          this.virtualDown.add(action);
          this.virtualJustPressed.add(action);
        }
      } else {
        this.virtualDown.delete(action);
      }
    },

    triggerVirtualAction(action) {
      this.virtualJustPressed.add(action);
    },

    isActionDown(action) {
      if (this.virtualDown.has(action)) return true;
      const codes = this._getActionCodes(action);
      if (!codes) return false;
      for (let i = 0; i < codes.length; i++) {
        if (this.keysDown.has(codes[i])) return true;
      }
      return false;
    },

    wasActionPressed(action) {
      if (this.virtualJustPressed.has(action)) return true;
      const codes = this._getActionCodes(action);
      if (!codes) return false;
      for (let i = 0; i < codes.length; i++) {
        if (this.justPressedCodes.has(codes[i])) return true;
      }
      return false;
    },

    consumeClicks() {
      if (this.clickQueue.length === 0) return [];
      const out = this.clickQueue.slice();
      this.clickQueue.length = 0;
      return out;
    },

    endFrame() {
      this.justPressedCodes.clear();
      this.virtualJustPressed.clear();
      this.clickQueue.length = 0;
    },

    clearAll() {
      this.keysDown.clear();
      this.justPressedCodes.clear();
      this.virtualDown.clear();
      this.virtualJustPressed.clear();
      this.mouse.down = false;
      this.clickQueue.length = 0;
    }
  };

  MA.Input = Input;
})(window);
