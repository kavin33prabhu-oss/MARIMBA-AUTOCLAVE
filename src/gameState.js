(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  const STATES = {
    LOADING: 'LOADING',
    MENU: 'MENU',
    LEVEL_SELECT: 'LEVEL_SELECT',
    HOW_TO_PLAY: 'HOW_TO_PLAY',
    SETTINGS: 'SETTINGS',
    ACHIEVEMENTS: 'ACHIEVEMENTS',
    CREDITS: 'CREDITS',
    CONTROLS_INTRO: 'CONTROLS_INTRO',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    VICTORY: 'VICTORY',
    GAME_OVER: 'GAME_OVER',
    GRAND_VICTORY: 'GRAND_VICTORY'
  };

  const VALID_STATES = new Set(Object.values(STATES));

  const GameState = {
    STATES,
    current: STATES.MENU,
    previous: null,
    listeners: [],

    is(state) {
      return this.current === state;
    },

    transition(nextState, payload = null) {
      if (!VALID_STATES.has(nextState)) {
        console.warn('Invalid game state:', nextState);
        return false;
      }
      if (this.current === nextState && !payload) {
        return false;
      }
      this.previous = this.current;
      this.current = nextState;
      for (let i = 0; i < this.listeners.length; i++) {
        try {
          this.listeners[i](nextState, this.previous, payload);
        } catch (err) {
          console.error('State listener error:', err);
        }
      }
      return true;
    },

    onChange(fn) {
      if (typeof fn === 'function') {
        this.listeners.push(fn);
      }
    },

    reset() {
      this.previous = null;
      this.current = STATES.MENU;
    }
  };

  MA.GameState = GameState;
})(window);
