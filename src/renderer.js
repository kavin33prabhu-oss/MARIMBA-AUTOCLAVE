(function (global) {
  'use strict';

  const MA = (global.MA = global.MA || {});

  const LOGICAL_W = 1280;
  const LOGICAL_H = 720;

  const COLORS = {
    bgDeep: '#12091c',
    bgPurple: '#241438',
    bgMid: '#311a47',
    bronzeDark: '#3f2416',
    bronze: '#7c4b29',
    bronzeLight: '#ab6c3b',
    copper: '#c87542',
    gold: '#f0b94a',
    goldBright: '#ffe08a',
    steelDark: '#38434f',
    steel: '#6b7b8c',
    steelLight: '#9fb0c2',
    steam: '#f2f6fa',
    cyan: '#42e8f5',
    cyanSoft: 'rgba(66, 232, 245, 0.25)',
    danger: '#ff4d5a',
    warning: '#ffaa2b',
    success: '#45e08a'
  };

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  const DrawUtils = {
    roundedRect(ctx, x, y, w, h, r) {
      const radius = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + w - radius, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
      ctx.lineTo(x + w, y + h - radius);
      ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
      ctx.lineTo(x + radius, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.closePath();
    },

    drawRivets(ctx, x, y, w, h, inset = 8) {
      const pts = [
        [x + inset, y + inset],
        [x + w - inset, y + inset],
        [x + inset, y + h - inset],
        [x + w - inset, y + h - inset]
      ];
      for (let i = 0; i < pts.length; i++) {
        ctx.beginPath();
        ctx.arc(pts[i][0], pts[i][1], 2.5, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.gold;
        ctx.fill();
        ctx.strokeStyle = COLORS.bronzeDark;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    },

    drawPipe(ctx, points, width = 14, color = COLORS.copper, flowPhase = 0) {
      if (!points || points.length < 2) return;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Outer shadow/casing
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y);
      }
      ctx.strokeStyle = COLORS.bronzeDark;
      ctx.lineWidth = width + 4;
      ctx.stroke();

      // Main metallic pipe
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();

      // Highlight strip
      ctx.strokeStyle = 'rgba(255, 232, 180, 0.28)';
      ctx.lineWidth = Math.max(2, width * 0.28);
      ctx.stroke();

      // Animated steam pulse inside pipe if flowPhase > 0
      if (flowPhase > 0) {
        ctx.setLineDash([10, 18]);
        ctx.lineDashOffset = -flowPhase * 45;
        ctx.strokeStyle = 'rgba(66, 232, 245, 0.45)';
        ctx.lineWidth = Math.max(2, width * 0.35);
        ctx.stroke();
      }

      // Joint collars
      for (let i = 1; i < points.length - 1; i++) {
        ctx.beginPath();
        ctx.arc(points[i].x, points[i].y, width * 0.65, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.gold;
        ctx.fill();
        ctx.strokeStyle = COLORS.bronzeDark;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    },

    drawMarimbaBar(ctx, x, y, w, h, vibration = 0, active = false) {
      ctx.save();
      const offsetY = Math.sin(vibration * 38) * (active ? 3.5 : 0.8);
      ctx.translate(x + w / 2, y + h / 2 + offsetY);

      const grad = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
      grad.addColorStop(0, active ? '#b46b38' : '#733e22');
      grad.addColorStop(0.5, active ? '#d88a4a' : '#96542f');
      grad.addColorStop(1, active ? '#8d4c26' : '#532a16');

      DrawUtils.roundedRect(ctx, -w / 2, -h / 2, w, h, 6);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = active ? COLORS.goldBright : COLORS.gold;
      ctx.stroke();

      // Resonator pins
      ctx.fillStyle = COLORS.gold;
      ctx.beginPath();
      ctx.arc(-w * 0.32, 0, 2.5, 0, Math.PI * 2);
      ctx.arc(w * 0.32, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },

    drawSharedManifold(ctx, manifold) {
      if (!manifold) return;
      ctx.save();
      const x = 440;
      const y = 62;
      const w = 400;
      const h = 18;
      DrawUtils.roundedRect(ctx, x, y, w, h, 7);
      ctx.fillStyle = 'rgba(18, 10, 28, 0.88)';
      ctx.fill();
      const frac = clamp(manifold.reserve / Math.max(1, manifold.maxReserve), 0, 1);
      ctx.fillStyle = frac < 0.25 ? COLORS.danger : frac < 0.5 ? COLORS.warning : COLORS.cyan;
      if (frac > 0.01) {
        DrawUtils.roundedRect(ctx, x + 2, y + 2, (w - 4) * frac, h - 4, 5);
        ctx.fill();
      }
      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 1.5;
      DrawUtils.roundedRect(ctx, x, y, w, h, 7);
      ctx.stroke();

      ctx.fillStyle = COLORS.goldBright;
      ctx.font = 'bold 11px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`SHARED STEAM MANIFOLD: ${Math.round(manifold.reserve)}%`, 640, y - 5);
      ctx.restore();
    },

    drawAcousticDampeners(ctx, dampeners, valves, time) {
      if (!dampeners || !dampeners.nodes) return;
      ctx.save();
      for (let i = 0; i < dampeners.nodes.length; i++) {
        const d = dampeners.nodes[i];
        const isWarn = d.state === 'WARNING';
        const isActive = d.state === 'ACTIVE';

        // Connect dampener bell to targeted valves
        if (valves && (isWarn || isActive)) {
          ctx.save();
          ctx.setLineDash([6, 6]);
          ctx.lineDashOffset = -time * 30;
          ctx.strokeStyle = isActive ? 'rgba(255, 77, 90, 0.7)' : 'rgba(255, 170, 43, 0.55)';
          ctx.lineWidth = 2.5;
          for (let k = 0; k < d.targetValves.length; k++) {
            const v = valves[d.targetValves[k]];
            if (!v) continue;
            ctx.beginPath();
            ctx.moveTo(d.x, d.y);
            ctx.lineTo(v.x, v.y);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Expanding acoustic pulse ring
        if (isWarn || isActive) {
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.pulseRadius, 0, Math.PI * 2);
          ctx.strokeStyle = isActive ? 'rgba(255, 77, 90, 0.75)' : 'rgba(255, 170, 43, 0.65)';
          ctx.lineWidth = isActive ? 3 : 2;
          ctx.stroke();
        }

        // Acoustic dampener gong housing
        ctx.beginPath();
        ctx.arc(d.x, d.y, 20, 0, Math.PI * 2);
        ctx.fillStyle = isActive ? '#6e1e2c' : isWarn ? '#5c3c1b' : '#2a1c3b';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = isActive ? COLORS.danger : isWarn ? COLORS.warning : COLORS.cyan;
        ctx.stroke();

        ctx.fillStyle = COLORS.steam;
        ctx.font = 'bold 10px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(d.id, d.x, d.y + 4);
      }
      ctx.restore();
    },

    drawCrystalBeam(ctx, crystal, time) {
      if (!crystal) return;
      ctx.save();
      const halfW = crystal.beamWidth / 2;

      // Fulcrum pedestal
      ctx.beginPath();
      ctx.moveTo(crystal.cx - 26, crystal.cy + 36);
      ctx.lineTo(crystal.cx, crystal.cy + 4);
      ctx.lineTo(crystal.cx + 26, crystal.cy + 36);
      ctx.closePath();
      ctx.fillStyle = COLORS.bronzeDark;
      ctx.fill();
      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.translate(crystal.cx, crystal.cy);
      ctx.rotate(crystal.angle);

      // Safe zone indicator strip
      const safeHalf = halfW * crystal.safeZone;
      ctx.fillStyle = 'rgba(69, 224, 138, 0.25)';
      ctx.fillRect(-safeHalf, -9, safeHalf * 2, 18);

      // Danger endcaps
      ctx.fillStyle = 'rgba(255, 77, 90, 0.32)';
      ctx.fillRect(-halfW, -9, halfW - safeHalf, 18);
      ctx.fillRect(safeHalf, -9, halfW - safeHalf, 18);

      // Brass balance beam
      DrawUtils.roundedRect(ctx, -halfW, -7, crystal.beamWidth, 14, 6);
      ctx.fillStyle = COLORS.bronzeLight;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = crystal.warningActive ? COLORS.danger : COLORS.goldBright;
      ctx.stroke();

      // Glowing resonant crystal payload
      const cX = crystal.crystalOffset * halfW;
      const cY = -24;
      ctx.save();
      ctx.translate(cX, cY);
      const pulse = 1 + Math.sin(time * 5) * 0.05;
      ctx.scale(pulse, pulse);

      // Glow aura
      ctx.beginPath();
      ctx.arc(0, 0, 28 + Math.sin(time * 4) * 3, 0, Math.PI * 2);
      ctx.fillStyle = crystal.warningActive ? 'rgba(255, 77, 90, 0.28)' : 'rgba(66, 232, 245, 0.26)';
      ctx.fill();

      // Orbiting crystal sparkle glints (skipped on low quality for mobile perf)
      if (Renderer.quality !== 'low') {
        for (let g = 0; g < 3; g++) {
          const ga = time * 2.2 + (g * Math.PI * 2) / 3;
          const gx = Math.cos(ga) * 23;
          const gy = Math.sin(ga) * 14;
          ctx.beginPath();
          ctx.arc(gx, gy, 2.2, 0, Math.PI * 2);
          ctx.fillStyle = crystal.warningActive ? COLORS.goldBright : '#d9fdff';
          ctx.fill();
        }
      }

      // Crystal diamond polygon
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.lineTo(14, -3);
      ctx.lineTo(9, 17);
      ctx.lineTo(-9, 17);
      ctx.lineTo(-14, -3);
      ctx.closePath();
      const grad = ctx.createLinearGradient(-12, -20, 12, 17);
      grad.addColorStop(0, '#c6fbff');
      grad.addColorStop(0.5, crystal.warningActive ? COLORS.warning : COLORS.cyan);
      grad.addColorStop(1, '#1c6d9c');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = COLORS.steam;
      ctx.stroke();
      ctx.restore();

      ctx.restore();

      // Stability label above beam
      ctx.save();
      const stability = Math.max(0, Math.round((1 - Math.min(1, Math.abs(crystal.crystalOffset))) * 100));
      ctx.fillStyle = crystal.warningActive ? COLORS.danger : COLORS.cyan;
      ctx.font = 'bold 12px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        crystal.warningActive ? `CRYSTAL UNSTABLE! (${stability}%)` : `CRYSTAL STABILITY: ${stability}%`,
        crystal.cx,
        crystal.cy - 54
      );
      ctx.restore();
    },

    drawObstacles(ctx, obstacles, time) {
      if (!obstacles) return;
      ctx.save();

      // Environmental pressure zones
      if (obstacles.pressureZones) {
        for (let i = 0; i < obstacles.pressureZones.length; i++) {
          const pz = obstacles.pressureZones[i];
          ctx.save();
          ctx.fillStyle = pz.active ? 'rgba(255, 170, 43, 0.16)' : 'rgba(66, 232, 245, 0.05)';
          DrawUtils.roundedRect(ctx, pz.x - pz.width / 2, 130, pz.width, 455, 14);
          ctx.fill();
          ctx.strokeStyle = pz.active ? 'rgba(255, 170, 43, 0.65)' : 'rgba(66, 232, 245, 0.18)';
          ctx.setLineDash([8, 6]);
          ctx.lineWidth = 2;
          ctx.stroke();
          if (pz.active) {
            ctx.fillStyle = COLORS.warning;
            ctx.font = 'bold 11px Consolas, monospace';
            ctx.textAlign = 'center';
            ctx.fillText('PRESSURE SURGE ZONE', pz.x, 152);
          }
          ctx.restore();
        }
      }

      // Rotating platforms
      if (obstacles.rotatingPlatforms) {
        for (let i = 0; i < obstacles.rotatingPlatforms.length; i++) {
          const rp = obstacles.rotatingPlatforms[i];
          ctx.save();
          ctx.translate(rp.cx, rp.cy);
          ctx.beginPath();
          ctx.arc(0, 0, rp.radius, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(240, 185, 74, 0.35)';
          ctx.lineWidth = 6;
          ctx.stroke();

          ctx.rotate(rp.angle);
          for (let s = 0; s < 4; s++) {
            const a = (s * Math.PI) / 2;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(a) * rp.radius, Math.sin(a) * rp.radius);
            ctx.strokeStyle = COLORS.bronze;
            ctx.lineWidth = 5;
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.arc(0, 0, 14, 0, Math.PI * 2);
          ctx.fillStyle = COLORS.gold;
          ctx.fill();
          ctx.restore();
        }
      }

      // Moving steam pipes
      if (obstacles.movingPipes) {
        for (let i = 0; i < obstacles.movingPipes.length; i++) {
          const mp = obstacles.movingPipes[i];
          ctx.save();
          DrawUtils.roundedRect(ctx, mp.x - mp.width / 2, mp.y, mp.width, mp.height * 0.45, 6);
          ctx.fillStyle = COLORS.steelDark;
          ctx.fill();
          ctx.strokeStyle = mp.jetActive ? COLORS.warning : COLORS.steelLight;
          ctx.lineWidth = 2;
          ctx.stroke();

          if (mp.jetActive) {
            const jetGrad = ctx.createLinearGradient(mp.x, mp.y + mp.height * 0.45, mp.x, mp.y + mp.height);
            jetGrad.addColorStop(0, 'rgba(255, 224, 138, 0.85)');
            jetGrad.addColorStop(1, 'rgba(255, 77, 90, 0.05)');
            ctx.fillStyle = jetGrad;
            ctx.fillRect(mp.x - mp.width * 0.36, mp.y + mp.height * 0.45, mp.width * 0.72, mp.height * 0.55);
          }
          ctx.restore();
        }
      }

      // Swinging mechanical mallets
      if (obstacles.mallets) {
        for (let i = 0; i < obstacles.mallets.length; i++) {
          const m = obstacles.mallets[i];
          ctx.save();
          ctx.beginPath();
          ctx.arc(m.anchorX, m.anchorY, 8, 0, Math.PI * 2);
          ctx.fillStyle = COLORS.gold;
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(m.anchorX, m.anchorY);
          ctx.lineTo(m.headX, m.headY);
          ctx.strokeStyle = m.warning ? COLORS.danger : COLORS.steelLight;
          ctx.lineWidth = 5;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(m.headX, m.headY, m.radius, 0, Math.PI * 2);
          ctx.fillStyle = m.warning ? '#b7323f' : COLORS.bronze;
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = m.warning ? COLORS.goldBright : COLORS.gold;
          ctx.stroke();
          ctx.restore();
        }
      }

      ctx.restore();
    },

    drawChamber(ctx, chamber, selected, time) {
      const x = chamber.x - chamber.width / 2;
      const y = chamber.y - chamber.height / 2;
      const w = chamber.width;
      const h = chamber.height;
      ctx.save();

      // Steam release vent cap at top
      const ventX = chamber.x;
      const ventY = y - 14;
      DrawUtils.roundedRect(ctx, ventX - 40, ventY - 12, 80, 22, 6);
      ctx.fillStyle = chamber.ventTimer > 0 ? COLORS.cyan : '#3a2439';
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = COLORS.gold;
      ctx.stroke();
      ctx.fillStyle = chamber.ventTimer > 0 ? '#0d1b22' : COLORS.goldBright;
      ctx.font = 'bold 10px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('VENT [Q]', ventX, ventY + 3);

      // Selected chamber glow
      if (selected) {
        DrawUtils.roundedRect(ctx, x - 6, y - 6, w + 12, h + 12, 16);
        ctx.strokeStyle = COLORS.cyan;
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // Main autoclave body
      const bodyGrad = ctx.createLinearGradient(x, y, x, y + h);
      bodyGrad.addColorStop(0, '#4f3548');
      bodyGrad.addColorStop(0.5, '#342236');
      bodyGrad.addColorStop(1, '#231626');
      DrawUtils.roundedRect(ctx, x, y, w, h, 14);
      ctx.fillStyle = bodyGrad;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = chamber.criticalTimer > 0.2 || chamber.overheatTimer > 0.2
        ? COLORS.danger
        : chamber.sterilized
        ? COLORS.success
        : COLORS.bronzeLight;
      ctx.stroke();

      DrawUtils.drawRivets(ctx, x, y, w, h, 10);

      // Chamber sterilization glow & heat aura
      const activeSterilizing =
        !chamber.sterilized &&
        !chamber.lockedUntilOrder &&
        chamber.pressure >= chamber.safeMin &&
        chamber.pressure <= chamber.safeMax &&
        chamber.temperature >= chamber.targetTemp &&
        chamber.temperature <= chamber.maxSafeTemp;

      if (activeSterilizing || chamber.sterilized) {
        ctx.save();
        DrawUtils.roundedRect(ctx, x + 6, y + 24, w - 12, h - 62, 10);
        const glowAlpha = chamber.sterilized ? 0.16 : 0.1 + 0.08 * Math.sin(time * 6);
        ctx.fillStyle = chamber.sterilized
          ? `rgba(69, 224, 138, ${glowAlpha})`
          : `rgba(66, 232, 245, ${glowAlpha})`;
        ctx.fill();
        ctx.restore();
      }

      // Pressure gauge on left half
      DrawUtils.drawGauge(
        ctx,
        chamber.x - w * 0.22,
        chamber.y - 16,
        34,
        chamber.pressure,
        0,
        chamber.maxLimit,
        chamber.safeMin,
        chamber.safeMax,
        `${Math.round(chamber.pressure)} PSI`
      );

      // Temperature vertical bar on right half
      const tx = chamber.x + w * 0.24;
      const ty = chamber.y - 48;
      const th = 68;
      ctx.fillStyle = '#150d1e';
      DrawUtils.roundedRect(ctx, tx - 9, ty, 18, th, 6);
      ctx.fill();
      const tempFrac = clamp((chamber.temperature - 40) / 130, 0, 1);
      const fillH = th * tempFrac;
      ctx.fillStyle =
        chamber.temperature >= chamber.maxSafeTemp
          ? COLORS.danger
          : chamber.temperature >= chamber.targetTemp
          ? COLORS.warning
          : COLORS.cyan;
      DrawUtils.roundedRect(ctx, tx - 6, ty + th - fillH, 12, Math.max(4, fillH), 4);
      ctx.fill();
      ctx.fillStyle = COLORS.steam;
      ctx.font = 'bold 10px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${Math.round(chamber.temperature)}°C`, tx, ty + th + 13);

      // Sealed tray sterilization progress bar at bottom of chamber
      const barW = w - 28;
      const bx = x + 14;
      const by = y + h - 34;
      DrawUtils.roundedRect(ctx, bx, by, barW, 14, 5);
      ctx.fillStyle = '#140c1c';
      ctx.fill();
      ctx.fillStyle = chamber.sterilized ? COLORS.success : COLORS.cyan;
      const progW = Math.max(0, barW * clamp(chamber.sterilizationProgress, 0, 1));
      if (progW > 2) {
        DrawUtils.roundedRect(ctx, bx, by, progW, 14, 5);
        ctx.fill();
      }
      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 1.2;
      DrawUtils.roundedRect(ctx, bx, by, barW, 14, 5);
      ctx.stroke();

      ctx.fillStyle = COLORS.goldBright;
      ctx.font = 'bold 11px Segoe UI, sans-serif';
      const cycleText = chamber.isAuxiliary
        ? `${chamber.id}: AUX NODE`
        : chamber.lockedUntilOrder
        ? `${chamber.id}: SEQUENCE LOCK`
        : chamber.sterilized
        ? `${chamber.id}: STERILIZED`
        : `${chamber.id} • Tray ${Math.min(chamber.completedCycles + 1, chamber.requiredCycles)}/${chamber.requiredCycles}`;
      ctx.fillText(cycleText, chamber.x, y + 18);

      // Critical warning flash
      if (chamber.criticalTimer > 0.2 || chamber.overheatTimer > 0.2) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 14);
        ctx.fillStyle = `rgba(255, 77, 90, ${0.4 + pulse * 0.5})`;
        ctx.font = 'bold 12px Segoe UI, sans-serif';
        ctx.fillText(chamber.overheatTimer > 0.2 ? 'OVERHEAT!' : 'PRESSURE CRITICAL!', chamber.x, by - 6);
      }

      ctx.restore();
    },

    drawValve(ctx, valve, selected, time) {
      ctx.save();
      const x = valve.x;
      const y = valve.y;
      const r = valve.radius || 28;

      // Marimba resonator bar behind valve
      DrawUtils.drawMarimbaBar(ctx, x - 34, y + r + 4, 68, 13, time + x * 0.01, valve.active);

      // Activation pulse ripple
      if (valve.pulse > 0) {
        ctx.beginPath();
        ctx.arc(x, y, r + (1 - valve.pulse) * 28, 0, Math.PI * 2);
        ctx.strokeStyle = valve.available
          ? `rgba(66, 232, 245, ${valve.pulse * 0.75})`
          : `rgba(255, 77, 90, ${valve.pulse * 0.75})`;
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // Active steam aura
      if (valve.active) {
        ctx.beginPath();
        ctx.arc(x, y, r + 9, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(66, 232, 245, 0.14)';
        ctx.fill();
      }

      // Selection halo
      if (selected) {
        ctx.beginPath();
        ctx.arc(x, y, r + 10 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
        ctx.strokeStyle = COLORS.cyan;
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // Outer housing
      ctx.beginPath();
      ctx.arc(x, y, r + 4, 0, Math.PI * 2);
      ctx.fillStyle = valve.available ? COLORS.bronzeDark : '#2d1c24';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = valve.active ? COLORS.cyan : valve.available ? COLORS.gold : COLORS.danger;
      ctx.stroke();

      // Rotating spoked handwheel
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(valve.angle || 0);

      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      ctx.strokeStyle = valve.active ? COLORS.goldBright : COLORS.copper;
      ctx.lineWidth = 6;
      ctx.stroke();

      for (let s = 0; s < 4; s++) {
        const a = (s * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
        ctx.strokeStyle = valve.active ? COLORS.goldBright : COLORS.bronzeLight;
        ctx.lineWidth = 3.5;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fillStyle = valve.active ? COLORS.cyan : COLORS.gold;
      ctx.fill();
      ctx.restore();

      // Cooldown arc
      if (valve.cooldownTimer > 0 && valve.cooldown > 0) {
        const frac = clamp(valve.cooldownTimer / valve.cooldown, 0, 1);
        ctx.beginPath();
        ctx.arc(x, y, r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
        ctx.strokeStyle = COLORS.warning;
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // Pitch / Label badge
      ctx.fillStyle = valve.available ? COLORS.steam : COLORS.danger;
      ctx.font = 'bold 11px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(valve.pitch || valve.label, x, y - r - 9);

      if (valve.dampened) {
        ctx.fillStyle = 'rgba(255, 77, 90, 0.9)';
        ctx.font = 'bold 10px Segoe UI, sans-serif';
        ctx.fillText('DAMPENED', x, y + 4);
      } else if (!valve.inWindow) {
        ctx.fillStyle = 'rgba(255, 170, 43, 0.95)';
        ctx.font = 'bold 10px Segoe UI, sans-serif';
        ctx.fillText('LOCKED', x, y + 4);
      }

      ctx.restore();
    },

    drawOperator(ctx, op, time) {
      if (!op) return;
      ctx.save();
      const bob = Math.abs(op.vx) > 5 ? Math.sin(op.walkPhase * 12) * 3 : Math.sin(time * 2.4) * 1.2;
      ctx.translate(op.x, op.y + bob);

      if (op.invulnTimer > 0 && Math.floor(op.invulnTimer * 14) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }

      // Shadow on catwalk
      ctx.beginPath();
      ctx.ellipse(0, 30 - bob, 18, 5, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fill();

      // Brass coat body
      DrawUtils.roundedRect(ctx, -14, -12, 28, 36, 8);
      ctx.fillStyle = '#5c3468';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = COLORS.gold;
      ctx.stroke();

      // Steam pack
      DrawUtils.roundedRect(ctx, op.facing > 0 ? -20 : 12, -8, 8, 22, 3);
      ctx.fillStyle = COLORS.copper;
      ctx.fill();

      // Helmet / Head with glowing goggles
      ctx.beginPath();
      ctx.arc(0, -22, 13, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.bronzeLight;
      ctx.fill();
      ctx.strokeStyle = COLORS.goldBright;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Goggles
      const gx = op.facing * 4;
      ctx.beginPath();
      ctx.arc(gx - 3, -22, 4, 0, Math.PI * 2);
      ctx.arc(gx + 5, -22, 4, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.cyan;
      ctx.fill();

      // Mallet held in hand (swings forward on valve activation)
      const strikeOffset = op.strikeTimer > 0 ? Math.sin((op.strikeTimer / 0.25) * Math.PI) * 0.65 : 0;
      ctx.save();
      ctx.translate(op.facing * 12, 4);
      ctx.rotate(op.facing * strikeOffset);
      ctx.strokeStyle = COLORS.goldBright;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(op.facing * 12, -18);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(op.facing * 12, -20, 5, 0, Math.PI * 2);
      ctx.fillStyle = op.strikeTimer > 0 ? COLORS.cyan : COLORS.gold;
      ctx.fill();
      ctx.restore();

      ctx.restore();
    },

    drawParticles(ctx, particles) {
      if (!particles || !particles.items) return;
      ctx.save();
      for (let i = 0; i < particles.items.length; i++) {
        const p = particles.items[i];
        const alpha = clamp(p.life / p.maxLife, 0, 1);
        ctx.globalAlpha = alpha * 0.75;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
      }
      ctx.restore();
    },

    drawGauge(ctx, cx, cy, radius, value, minVal, maxVal, safeMin, safeMax, label) {
      ctx.save();
      const norm = clamp((value - minVal) / Math.max(1, maxVal - minVal), 0, 1);
      const safeStartNorm = clamp((safeMin - minVal) / Math.max(1, maxVal - minVal), 0, 1);
      const safeEndNorm = clamp((safeMax - minVal) / Math.max(1, maxVal - minVal), 0, 1);
      const startAng = Math.PI * 0.78;
      const sweep = Math.PI * 1.44;

      // Brass dial housing
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 5, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.bronzeDark;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = COLORS.gold;
      ctx.stroke();

      // Dial face
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = '#171123';
      ctx.fill();

      // Danger low / safe / danger high arcs
      ctx.lineWidth = Math.max(4, radius * 0.18);
      ctx.lineCap = 'butt';

      ctx.beginPath();
      ctx.arc(cx, cy, radius * 0.78, startAng, startAng + sweep * safeStartNorm);
      ctx.strokeStyle = 'rgba(255, 170, 43, 0.5)';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, radius * 0.78, startAng + sweep * safeStartNorm, startAng + sweep * safeEndNorm);
      ctx.strokeStyle = 'rgba(69, 224, 138, 0.85)';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, radius * 0.78, startAng + sweep * safeEndNorm, startAng + sweep);
      ctx.strokeStyle = 'rgba(255, 77, 90, 0.85)';
      ctx.stroke();

      // Needle
      const needleAng = startAng + sweep * norm;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(needleAng) * (radius * 0.72), cy + Math.sin(needleAng) * (radius * 0.72));
      ctx.strokeStyle = COLORS.steam;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.gold;
      ctx.fill();

      if (label) {
        ctx.fillStyle = COLORS.goldBright;
        ctx.font = 'bold 11px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(label, cx, cy + radius * 0.56);
      }
      ctx.restore();
    }
  };

  const Renderer = {
    canvas: null,
    ctx: null,
    dpr: 1,
    scaleX: 1,
    scaleY: 1,
    ambientMotes: [],
    transitionAlpha: 0,
    quality: 'high',
    maxDpr: 2,
    moteCount: 36,

    applyQuality(quality) {
      const q = quality === 'low' || quality === 'medium' ? quality : 'high';
      this.quality = q;
      this.maxDpr = q === 'low' ? 1 : q === 'medium' ? 1.5 : 2;
      this.moteCount = q === 'low' ? 10 : q === 'medium' ? 22 : 36;
      this.initAmbientMotes();
      if (MA.Game && MA.Game.particles && typeof MA.Game.particles.setMaxItems === 'function') {
        MA.Game.particles.setMaxItems(q === 'low' ? 65 : q === 'medium' ? 130 : 220);
      }
      this.resize();
    },

    triggerTransition() {
      this.transitionAlpha = 0.85;
    },

    init(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      if (MA.Progression && typeof MA.Progression.getSettings === 'function') {
        this.applyQuality(MA.Progression.getSettings().graphicsQuality);
      } else {
        this.initAmbientMotes();
      }
      this.resize();
      global.addEventListener('resize', () => this.resize());
    },

    initAmbientMotes() {
      this.ambientMotes = [];
      const count = this.moteCount || 36;
      for (let i = 0; i < count; i++) {
        this.ambientMotes.push({
          x: Math.random() * LOGICAL_W,
          y: Math.random() * LOGICAL_H,
          r: 1.2 + Math.random() * 2.4,
          vx: (Math.random() - 0.5) * 14,
          vy: -8 - Math.random() * 18,
          alpha: 0.15 + Math.random() * 0.35
        });
      }
    },

    resize() {
      if (!this.canvas) return;
      const rect = this.canvas.getBoundingClientRect();
      const dpr = Math.min(global.devicePixelRatio || 1, this.maxDpr || 2);
      this.dpr = dpr;
      const w = Math.max(320, Math.floor(rect.width * dpr));
      const h = Math.max(180, Math.floor(rect.height * dpr));
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
      this.scaleX = w / LOGICAL_W;
      this.scaleY = h / LOGICAL_H;
    },

    screenToLogical(clientX, clientY) {
      if (!this.canvas) return { x: 0, y: 0 };
      const rect = this.canvas.getBoundingClientRect();
      const x = ((clientX - rect.left) / Math.max(1, rect.width)) * LOGICAL_W;
      const y = ((clientY - rect.top) / Math.max(1, rect.height)) * LOGICAL_H;
      return { x: clamp(x, 0, LOGICAL_W), y: clamp(y, 0, LOGICAL_H) };
    },

    updateAmbient(dt) {
      if (this.transitionAlpha > 0) {
        this.transitionAlpha = Math.max(0, this.transitionAlpha - dt * 2.2);
      }
      for (let i = 0; i < this.ambientMotes.length; i++) {
        const m = this.ambientMotes[i];
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.y < -10) {
          m.y = LOGICAL_H + 10;
          m.x = Math.random() * LOGICAL_W;
        }
        if (m.x < -10) m.x = LOGICAL_W + 10;
        if (m.x > LOGICAL_W + 10) m.x = -10;
      }
    },

    drawAmphitheaterBackground(ctx, time, theme = {}) {
      const topColor = theme.bgTop || '#12081c';
      const midColor = theme.bgMid || '#28153c';
      const floorColor = theme.bgFloor || '#1a0f24';

      const sky = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
      sky.addColorStop(0, topColor);
      sky.addColorStop(0.65, midColor);
      sky.addColorStop(1, floorColor);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Radial stage glow
      const glow = ctx.createRadialGradient(LOGICAL_W * 0.5, 260, 40, LOGICAL_W * 0.5, 290, 600);
      glow.addColorStop(0, theme.stageGlow || 'rgba(240, 185, 74, 0.14)');
      glow.addColorStop(0.55, 'rgba(66, 232, 245, 0.05)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Amphitheater acoustic arches
      ctx.save();
      for (let i = 0; i < 4; i++) {
        const inset = i * 85;
        ctx.beginPath();
        ctx.arc(LOGICAL_W / 2, 620, 560 - inset, Math.PI, 0, false);
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(200, 117, 66, 0.16)' : 'rgba(240, 185, 74, 0.11)';
        ctx.lineWidth = 10 - i * 1.5;
        ctx.stroke();
      }

      // Decorative vertical organ/resonator pipes in backdrop
      const pipeCount = 18;
      for (let i = 0; i < pipeCount; i++) {
        const px = 90 + i * 64;
        const distCenter = Math.abs(i - (pipeCount - 1) / 2);
        const ph = 240 - distCenter * 15;
        const py = 120 + distCenter * 7;
        ctx.fillStyle = 'rgba(75, 46, 30, 0.35)';
        ctx.fillRect(px, py, 22, ph);
        ctx.strokeStyle = 'rgba(240, 185, 74, 0.15)';
        ctx.lineWidth = 1;
        ctx.strokeRect(px, py, 22, ph);
      }

      // Upper decorative marimba arc
      for (let i = 0; i < 13; i++) {
        const bx = 190 + i * 72;
        const bw = 54;
        const bh = 16 + Math.abs(6 - i) * 2.5;
        const by = 82 + Math.sin(i * 0.45) * 10;
        DrawUtils.drawMarimbaBar(ctx, bx, by, bw, bh, time * 0.5 + i, false);
      }

      // Stage floor & brass catwalk
      ctx.fillStyle = '#24152e';
      ctx.fillRect(0, 595, LOGICAL_W, 125);
      ctx.fillStyle = COLORS.bronzeDark;
      ctx.fillRect(0, 588, LOGICAL_W, 14);
      ctx.fillStyle = COLORS.gold;
      ctx.fillRect(0, 588, LOGICAL_W, 3);

      // Ambient motes
      for (let i = 0; i < this.ambientMotes.length; i++) {
        const m = this.ambientMotes[i];
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = i % 3 === 0 ? `rgba(66, 232, 245, ${m.alpha})` : `rgba(240, 185, 74, ${m.alpha})`;
        ctx.fill();
      }
      ctx.restore();
    },

    render(snapshot) {
      if (!this.ctx || !this.canvas) return;
      const ctx = this.ctx;
      ctx.save();
      ctx.setTransform(this.scaleX, 0, 0, this.scaleY, 0, 0);

      const time = snapshot ? snapshot.elapsed || 0 : 0;
      const theme = snapshot && snapshot.levelTheme ? snapshot.levelTheme : {};
      this.drawAmphitheaterBackground(ctx, time, theme);

      if (snapshot && typeof snapshot.customDraw === 'function') {
        snapshot.customDraw(ctx, DrawUtils, COLORS, time);
      } else if (snapshot && snapshot.gameplay) {
        const gp = snapshot.gameplay;
        if (gp.pipes) {
          for (let i = 0; i < gp.pipes.length; i++) {
            const p = gp.pipes[i];
            DrawUtils.drawPipe(ctx, p.points, p.width || 12, COLORS.copper, p.active ? time : 0);
          }
        }
        if (gp.sharedManifold) {
          DrawUtils.drawSharedManifold(ctx, gp.sharedManifold);
        }
        if (gp.dampeners) {
          DrawUtils.drawAcousticDampeners(ctx, gp.dampeners, gp.valves, time);
        }
        if (gp.crystal) {
          DrawUtils.drawCrystalBeam(ctx, gp.crystal, time);
        }
        if (gp.obstacles) {
          DrawUtils.drawObstacles(ctx, gp.obstacles, time);
        }
        if (gp.chambers) {
          for (let i = 0; i < gp.chambers.length; i++) {
            const c = gp.chambers[i];
            const selected = gp.operator && gp.operator.selectedChamberIndex === i;
            DrawUtils.drawChamber(ctx, c, selected, time);
          }
        }
        if (gp.valves) {
          for (let i = 0; i < gp.valves.length; i++) {
            const v = gp.valves[i];
            const selected = gp.operator && gp.operator.selectedValveIndex === i;
            DrawUtils.drawValve(ctx, v, selected, time);
          }
        }
        if (gp.operator) {
          DrawUtils.drawOperator(ctx, gp.operator, time);
          if (gp.obstacles && ((gp.obstacles.mallets && gp.obstacles.mallets.length) || (gp.obstacles.movingPipes && gp.obstacles.movingPipes.length))) {
            // Hull integrity bar near bottom-left
            ctx.save();
            const hullFrac = clamp((gp.operator.maxDamage - gp.operator.damage) / gp.operator.maxDamage, 0, 1);
            DrawUtils.roundedRect(ctx, 22, 632, 165, 22, 7);
            ctx.fillStyle = 'rgba(18, 10, 28, 0.85)';
            ctx.fill();
            ctx.fillStyle = hullFrac > 0.45 ? COLORS.success : COLORS.danger;
            if (hullFrac > 0.01) {
              DrawUtils.roundedRect(ctx, 25, 635, 159 * hullFrac, 16, 5);
              ctx.fill();
            }
            ctx.strokeStyle = COLORS.gold;
            ctx.lineWidth = 1.4;
            DrawUtils.roundedRect(ctx, 22, 632, 165, 22, 7);
            ctx.stroke();
            ctx.fillStyle = COLORS.steam;
            ctx.font = 'bold 10px Consolas, monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`HULL: ${Math.round(hullFrac * 100)}%`, 104, 647);
            ctx.restore();
          }
        }
        if (gp.particles) {
          DrawUtils.drawParticles(ctx, gp.particles);
        }
        if (MA.Tutorial && MA.Tutorial.activeHint) {
          const pt = MA.Tutorial.getTargetPoint(gp);
          if (pt) {
            ctx.save();
            const pulse = 1 + Math.sin(time * 5.5) * 0.12;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.r * pulse, 0, Math.PI * 2);
            ctx.strokeStyle = COLORS.cyan;
            ctx.lineWidth = 3;
            ctx.setLineDash([8, 6]);
            ctx.lineDashOffset = -time * 24;
            ctx.stroke();

            // Floating downward arrow indicator above target
            const ay = pt.y - pt.r - 16 + Math.sin(time * 6) * 4;
            ctx.beginPath();
            ctx.moveTo(pt.x, ay + 10);
            ctx.lineTo(pt.x - 8, ay);
            ctx.lineTo(pt.x + 8, ay);
            ctx.closePath();
            ctx.fillStyle = COLORS.goldBright;
            ctx.fill();
            ctx.restore();
          }
        }
        if (gp.objectiveText) {
          ctx.save();
          DrawUtils.roundedRect(ctx, 210, 626, 860, 36, 10);
          ctx.fillStyle = 'rgba(18, 10, 28, 0.85)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(240, 185, 74, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.fillStyle = COLORS.goldBright;
          ctx.font = '600 13px Segoe UI, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(gp.objectiveText, 640, 649);
          ctx.restore();
        }
      } else {
        // Animated amphitheater centerpiece for menu & navigation screens
        DrawUtils.drawPipe(
          ctx,
          [
            { x: 180, y: 588 },
            { x: 180, y: 340 },
            { x: 640, y: 340 },
            { x: 1100, y: 340 },
            { x: 1100, y: 588 }
          ],
          16,
          COLORS.copper,
          time
        );

        // Animated hanging mallets
        for (let m = 0; m < 4; m++) {
          const anchorX = 250 + m * 260;
          const swing = Math.sin(time * 2.1 + m * 1.1) * 0.25;
          ctx.save();
          ctx.translate(anchorX, 120);
          ctx.rotate(swing);
          ctx.strokeStyle = COLORS.bronzeLight;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, 95);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 102, 13, 0, Math.PI * 2);
          ctx.fillStyle = COLORS.gold;
          ctx.fill();
          ctx.strokeStyle = COLORS.bronzeDark;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.restore();
        }

        // Animated steam puffs from side gauges
        for (let s = 0; s < 5; s++) {
          const life = (time * 0.65 + s * 0.2) % 1;
          const alpha = (1 - life) * 0.35;
          ctx.beginPath();
          ctx.arc(180 + Math.sin(life * 5 + s) * 12, 330 - life * 110, 10 + life * 18, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(242, 246, 250, ${alpha})`;
          ctx.fill();
          ctx.beginPath();
          ctx.arc(1100 + Math.cos(life * 5 + s) * 12, 330 - life * 110, 10 + life * 18, 0, Math.PI * 2);
          ctx.fill();
        }

        DrawUtils.drawGauge(ctx, 180, 340, 36, 48 + Math.sin(time * 1.7) * 18, 0, 100, 35, 75, 'IN');
        DrawUtils.drawGauge(ctx, 1100, 340, 36, 56 + Math.cos(time * 1.9) * 16, 0, 100, 35, 75, 'OUT');
      }

      // Smooth level transition fade-in overlay
      if (this.transitionAlpha > 0.01) {
        ctx.fillStyle = `rgba(14, 7, 22, ${this.transitionAlpha})`;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

      ctx.restore();
    }
  };

  MA.COLORS = COLORS;
  MA.DrawUtils = DrawUtils;
  MA.Renderer = Renderer;
})(window);
