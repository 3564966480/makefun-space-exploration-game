// Astral Drift — canvas rendering. Draws the world, HUD, log, minimap and screens.
import { VIEW, WORLD, SHIP } from './config.js';
import { scoreOf, speedOf, surveyedCount } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_COMPLETE = 'complete';

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function cameraFor(world) {
  const s = world.ship;
  return {
    x: clamp(s.x - VIEW.width / 2, 0, WORLD.width - VIEW.width),
    y: clamp(s.y - VIEW.height / 2, 0, WORLD.height - VIEW.height),
  };
}

function drawStars(ctx, world, cam, time) {
  ctx.fillStyle = '#070a18';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (const st of world.stars) {
    const x = st.x - cam.x * st.layer;
    const y = st.y - cam.y * st.layer;
    if (x < -4 || x > VIEW.width + 4 || y < -4 || y > VIEW.height + 4) continue;
    const a = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.7 + st.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#cfe0ff';
    ctx.beginPath();
    ctx.arc(x, y, st.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Soft nebula blobs, fixed in world space.
  const blobs = [
    { x: 500, y: 300, r: 320, c: 'rgba(94, 120, 220, 0.10)' },
    { x: 2100, y: 1300, r: 380, c: 'rgba(180, 90, 160, 0.08)' },
    { x: 1300, y: 900, r: 420, c: 'rgba(60, 180, 160, 0.06)' },
  ];
  for (const b of blobs) {
    const g = ctx.createRadialGradient(b.x - cam.x, b.y - cam.y, 0, b.x - cam.x, b.y - cam.y, b.r);
    g.addColorStop(0, b.c);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(b.x - cam.x - b.r, b.y - cam.y - b.r, b.r * 2, b.r * 2);
  }
}

function drawSites(ctx, world, cam) {
  for (const site of world.sites) {
    const x = site.x - cam.x;
    const y = site.y - cam.y;
    if (x < -160 || x > VIEW.width + 160 || y < -160 || y > VIEW.height + 160) continue;
    // Survey ring.
    ctx.strokeStyle = site.surveyed ? 'rgba(120, 230, 150, 0.55)' : 'rgba(160, 190, 255, 0.30)';
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.arc(x, y, site.radius + 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // Planet body.
    const g = ctx.createRadialGradient(x - site.radius * 0.35, y - site.radius * 0.35, site.radius * 0.1, x, y, site.radius);
    g.addColorStop(0, site.color);
    g.addColorStop(1, '#0a0d1a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, site.radius, 0, Math.PI * 2);
    ctx.fill();
    // Surface bands.
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(x, y - site.radius * 0.3, site.radius * 0.8, site.radius * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, y + site.radius * 0.35, site.radius * 0.7, site.radius * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (site.ring) {
      ctx.strokeStyle = 'rgba(220, 200, 255, 0.65)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(x, y, site.radius * 1.7, site.radius * 0.42, -0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1;
    }
    if (site.station) {
      ctx.strokeStyle = '#f2d06b';
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 18, y - 8, 36, 16);
      ctx.beginPath();
      ctx.moveTo(x - 30, y);
      ctx.lineTo(x - 18, y);
      ctx.moveTo(x + 18, y);
      ctx.lineTo(x + 30, y);
      ctx.stroke();
      ctx.lineWidth = 1;
    }
    // Label + survey state.
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = site.surveyed ? '#8fe6a8' : '#dfe8ff';
    ctx.fillText(site.surveyed ? `✓ ${site.name}` : site.name, x, y - site.radius - 56);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = '#9fb2d8';
    ctx.fillText(`${site.resource} · ${site.credits}cr`, x, y - site.radius - 40);
    // Survey progress ring.
    if (site.progress > 0 && !site.surveyed) {
      ctx.strokeStyle = '#8fe6a8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y, site.radius + 12, -Math.PI / 2, -Math.PI / 2 + site.progress * Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1;
    }
  }
  ctx.textAlign = 'left';
}

function drawAsteroids(ctx, world, cam) {
  ctx.fillStyle = '#8a7f74';
  ctx.strokeStyle = '#5d554d';
  for (const a of world.asteroids) {
    const x = a.x - cam.x;
    const y = a.y - cam.y;
    if (x < -50 || x > VIEW.width + 50 || y < -50 || y > VIEW.height + 50) continue;
    ctx.beginPath();
    a.points.forEach((p, i) => {
      const px = x + (p.x * Math.cos(a.rot) - p.y * Math.sin(a.rot)) * a.radius;
      const py = y + (p.x * Math.sin(a.rot) + p.y * Math.cos(a.rot)) * a.radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

function drawShip(ctx, world, cam) {
  const s = world.ship;
  const x = s.x - cam.x;
  const y = s.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(s.angle);
  if (world.invuln > 0 && Math.floor(world.time * 12) % 2 === 0) ctx.globalAlpha = 0.45;
  // Flame.
  if (s.thrusting) {
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-12, 5);
    ctx.lineTo(-24 - Math.random() * 6, 0);
    ctx.lineTo(-12, -5);
    ctx.closePath();
    ctx.fill();
  }
  // Hull.
  ctx.fillStyle = '#e8eefc';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, 10);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, -10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4aa3ff';
  ctx.beginPath();
  ctx.arc(6, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Waypoint marker.
  if (world.waypoint) {
    const wx = world.waypoint.x - cam.x;
    const wy = world.waypoint.y - cam.y;
    ctx.strokeStyle = '#ffd166';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(wx, wy, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function bar(ctx, x, y, w, h, frac, color, label, value) {
  ctx.fillStyle = 'rgba(10, 14, 28, 0.72)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x + 2, y + 2, (w - 4) * clamp(frac, 0, 1), h - 4);
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#eaf0ff';
  ctx.fillText(label, x + 6, y + h / 2 + 4);
  ctx.textAlign = 'right';
  ctx.fillText(value, x + w - 6, y + h / 2 + 4);
  ctx.textAlign = 'left';
}

function drawHud(ctx, world) {
  const s = world.ship;
  ctx.textAlign = 'left';
  // Top-left panel.
  ctx.fillStyle = 'rgba(8, 12, 26, 0.66)';
  ctx.fillRect(14, 14, 250, 150);
  ctx.strokeStyle = 'rgba(140, 170, 230, 0.35)';
  ctx.strokeRect(14, 14, 250, 150);
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('ASTRAL DRIFT', 26, 36);
  bar(ctx, 26, 46, 226, 20, s.hull / 100, '#e86a6a', 'HULL', `${Math.round(s.hull)}%`);
  bar(ctx, 26, 70, 226, 20, s.fuel / 100, '#4aa3ff', 'FUEL', `${Math.round(s.fuel)}%`);
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillStyle = '#eaf0ff';
  ctx.fillText(`Credits  ${world.credits} cr`, 26, 110);
  ctx.fillText(`Surveyed  ${surveyedCount(world)} / 6`, 26, 130);
  ctx.fillStyle = '#9fb2d8';
  ctx.font = '12px system-ui, sans-serif';
  const spd = Math.round(speedOf(s));
  ctx.fillText(`Speed ${spd} u/s · ${Math.floor(world.time)}s`, 26, 150);

  // Cargo + hint, top-right.
  ctx.fillStyle = 'rgba(8, 12, 26, 0.66)';
  ctx.fillRect(VIEW.width - 264, 14, 250, 96);
  ctx.strokeStyle = 'rgba(140, 170, 230, 0.35)';
  ctx.strokeRect(VIEW.width - 264, 14, 250, 96);
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = '#eaf0ff';
  ctx.fillText('CARGO HOLD', VIEW.width - 252, 36);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#c7d4ef';
  const cargo = world.cargo.length ? world.cargo.slice(-3) : ['— empty —'];
  cargo.forEach((c, i) => ctx.fillText(c, VIEW.width - 252, 56 + i * 16));
  ctx.fillStyle = '#9fb2d8';
  ctx.fillText(world.hint ?? '', VIEW.width - 252, 104);

  // Discovery log, bottom-left.
  ctx.fillStyle = 'rgba(8, 12, 26, 0.66)';
  const logH = 24 + world.log.length * 17;
  ctx.fillRect(14, VIEW.height - 14 - logH, 460, logH);
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('DISCOVERY LOG', 26, VIEW.height - 14 - logH + 17);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#c7d4ef';
  world.log.forEach((line, i) => ctx.fillText(line, 26, VIEW.height - 14 - logH + 36 + i * 17));

  // Minimap, bottom-right.
  const mw = 190;
  const mh = 132;
  const mx = VIEW.width - 14 - mw;
  const my = VIEW.height - 14 - mh;
  ctx.fillStyle = 'rgba(8, 12, 26, 0.66)';
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = 'rgba(140, 170, 230, 0.35)';
  ctx.strokeRect(mx, my, mw, mh);
  const sx = mw / WORLD.width;
  const sy = mh / WORLD.height;
  for (const site of world.sites) {
    ctx.fillStyle = site.surveyed ? '#8fe6a8' : site.color;
    ctx.beginPath();
    ctx.arc(mx + site.x * sx, my + site.y * sy, site.surveyed ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mx + world.ship.x * sx, my + world.ship.y * sy, 3, 0, Math.PI * 2);
  ctx.fill();

  // Controls reminder.
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(200, 212, 239, 0.75)';
  ctx.textAlign = 'center';
  ctx.fillText('W thrust · A/D steer · S brake · Q auto-pilot to marker · Click sets marker · P pause · R restart', VIEW.width / 2, VIEW.height - 6);
  ctx.textAlign = 'left';
}

function overlay(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(4, 6, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = '800 44px system-ui, sans-serif';
  ctx.fillStyle = accent;
  ctx.fillText(title, VIEW.width / 2, VIEW.height / 2 - 70);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#dfe8ff';
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, VIEW.height / 2 - 24 + i * 28));
  ctx.textAlign = 'left';
}

export function render(ctx, world, screen, time) {
  const cam = cameraFor(world);
  drawStars(ctx, world, cam, time);
  drawSites(ctx, world, cam);
  drawAsteroids(ctx, world, cam);
  drawShip(ctx, world, cam);
  drawHud(ctx, world);
  if (screen === SCREEN_TITLE) {
    overlay(ctx, 'ASTRAL DRIFT', [
      'A salvage-run space exploration game.',
      'Survey all six sites. Watch your fuel — Halcyon Gate refuels.',
      'Dodge the asteroids. Your log records everything you find.',
      '',
      'Press ENTER or click to launch.',
    ], '#ffd166');
  } else if (screen === SCREEN_OVER) {
    overlay(ctx, 'MISSION LOST', [
      `You surveyed ${surveyedCount(world)} of 6 sites and banked ${world.credits} credits.`,
      'Press R to fly again.',
    ], '#e86a6a');
  } else if (screen === SCREEN_COMPLETE) {
    overlay(ctx, 'MISSION COMPLETE', [
      `All six sites surveyed. Final score: ${scoreOf(world)}.`,
      `Credits ${world.credits} · Hull ${Math.round(world.ship.hull)}% · Time ${Math.floor(world.time)}s.`,
      'Press R to fly again.',
    ], '#8fe6a8');
  }
}
