(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  MA.VERSION = '0.1.0';
  MA.LOGICAL_WIDTH = 1280;
  MA.LOGICAL_HEIGHT = 720;

  function boot() {
    const canvas = document.getElementById('game-canvas');
    const overlay = document.getElementById('ui-overlay');

    if (!canvas) {
      console.error('Marimba Autoclave: #game-canvas not found.');
      return;
    }

    if (MA.Game && typeof MA.Game.init === 'function') {
      MA.Game.init(canvas, overlay);
      return;
    }

    // Initial foundation check before rendering engine is wired
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#1b1026';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#f0b94a';
      ctx.font = 'bold 36px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('MARIMBA AUTOCLAVE', canvas.width / 2, canvas.height / 2 - 12);
      ctx.fillStyle = '#42e8f5';
      ctx.font = '18px Segoe UI, sans-serif';
      ctx.fillText('Project G1607 — Initializing Engine...', canvas.width / 2, canvas.height / 2 + 28);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
