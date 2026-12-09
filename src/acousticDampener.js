(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  const AcousticDampener = {
    createState(config) {
      if (!config) return null;
      return {
        nodes: (config.nodes || []).map((n, idx) => ({
          id: n.id || `D${idx + 1}`,
          x: n.x,
          y: n.y,
          targetValves: n.targetValves || [],
          interval: n.interval || 6.5,
          warnDuration: n.warnDuration || 1.4,
          activeDuration: n.activeDuration || 2.3,
          phaseOffset: n.phaseOffset != null ? n.phaseOffset : idx * 2.4,
          state: 'IDLE', // 'IDLE' | 'WARNING' | 'ACTIVE'
          progress: 0,
          pulseRadius: 0
        }))
      };
    },

    update(state, valves, dt, time) {
      if (!state || !valves) return { anyActive: false, anyWarning: false };

      for (let i = 0; i < valves.length; i++) {
        valves[i].dampened = false;
      }

      let anyActive = false;
      let anyWarning = false;

      for (let i = 0; i < state.nodes.length; i++) {
        const d = state.nodes[i];
        const cycleLen = d.interval;
        const t = (time + d.phaseOffset) % cycleLen;
        const warnStart = cycleLen - d.warnDuration - d.activeDuration;
        const activeStart = cycleLen - d.activeDuration;

        const prevState = d.state;
        if (t >= activeStart) {
          d.state = 'ACTIVE';
          d.progress = (t - activeStart) / d.activeDuration;
          anyActive = true;
          for (let k = 0; k < d.targetValves.length; k++) {
            const v = valves[d.targetValves[k]];
            if (v) v.dampened = true;
          }
          if (prevState !== 'ACTIVE' && MA.Audio && typeof MA.Audio.playDampener === 'function') {
            MA.Audio.playDampener();
          }
        } else if (t >= warnStart) {
          d.state = 'WARNING';
          d.progress = (t - warnStart) / d.warnDuration;
          anyWarning = true;
        } else {
          d.state = 'IDLE';
          d.progress = t / Math.max(0.1, warnStart);
        }

        d.pulseRadius = d.state === 'ACTIVE' ? 42 + Math.sin(time * 16) * 8 : d.state === 'WARNING' ? 28 + d.progress * 18 : 22;
      }

      return { anyActive, anyWarning };
    }
  };

  MA.AcousticDampener = AcousticDampener;
})(window);
