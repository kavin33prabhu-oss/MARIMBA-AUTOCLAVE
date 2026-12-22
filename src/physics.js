(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  const Physics = {
    FIXED_DT: 1 / 60,

    clamp(v, min, max) {
      return Math.max(min, Math.min(max, v));
    },

    lerp(a, b, t) {
      return a + (b - a) * t;
    },

    approach(current, target, maxDelta) {
      if (Math.abs(target - current) <= maxDelta) return target;
      return current + Math.sign(target - current) * maxDelta;
    },

    createFixedStepper(fixedDt = 1 / 60) {
      return {
        dt: fixedDt,
        accumulator: 0,
        step(frameDt, fn) {
          this.accumulator = Math.min(this.accumulator + frameDt, 0.2);
          let steps = 0;
          while (this.accumulator >= this.dt && steps < 6) {
            fn(this.dt);
            this.accumulator -= this.dt;
            steps++;
          }
        },
        reset() {
          this.accumulator = 0;
        }
      };
    },

    createParticleSystem() {
      return {
        items: [],
        maxItems: 220,
        setMaxItems(maxCount) {
          this.maxItems = Math.max(40, maxCount || 220);
          while (this.items.length > this.maxItems) {
            this.items.shift();
          }
        },
        spawn(x, y, vx, vy, radius, life, color) {
          if (this.items.length >= this.maxItems) {
            this.items.shift();
          }
          this.items.push({
            x,
            y,
            vx,
            vy,
            radius: radius || 6,
            life: life || 0.9,
            maxLife: life || 0.9,
            color: color || 'rgba(242, 246, 250, 0.7)'
          });
        },
        spawnSteamBurst(x, y, count = 8, tint = null) {
          for (let i = 0; i < count; i++) {
            const ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.1;
            const spd = 45 + Math.random() * 80;
            this.spawn(
              x + (Math.random() - 0.5) * 10,
              y + (Math.random() - 0.5) * 6,
              Math.cos(ang) * spd,
              Math.sin(ang) * spd,
              5 + Math.random() * 7,
              0.55 + Math.random() * 0.45,
              tint || 'rgba(242, 246, 250, 0.75)'
            );
          }
        },
        update(dt) {
          for (let i = this.items.length - 1; i >= 0; i--) {
            const p = this.items[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vx *= 0.96;
            p.vy -= 18 * dt;
            p.radius += 10 * dt;
            p.life -= dt;
            if (p.life <= 0) {
              this.items.splice(i, 1);
            }
          }
        },
        clear() {
          this.items.length = 0;
        }
      };
    }
  };

  MA.Physics = Physics;
})(window);
