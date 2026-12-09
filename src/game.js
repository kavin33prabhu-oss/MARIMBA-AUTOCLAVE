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

    init(canvas, overlay) {
      this.canvas = canvas;
      this.overlay = overlay;

      if (MA.Renderer) {
        MA.Renderer.init(canvas);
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

    update(dt) {
      this.elapsed += dt;
      if (MA.Renderer) {
        MA.Renderer.updateAmbient(dt);
      }
    },

    render() {
      if (MA.Renderer) {
        MA.Renderer.render({
          elapsed: this.elapsed
        });
      }
    }
  };

  MA.Game = Game;
})(window);
