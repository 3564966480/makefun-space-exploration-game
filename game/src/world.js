// Astral Drift — world state and simulation. Pure logic, no DOM: the same step()
// drives the live game and the screenshot autopilot.
import { ASTEROIDS, SCORE, SHIP, SITES, SURVEY, WORLD } from './config.js';
import { mulberry32, range } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_SURVEYED = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_COMPLETE = 8;
export const EVENT_REFUEL = 16;

export const KIND_SITE = 'site';
export const KIND_ASTEROID = 'asteroid';

export function createWorld(seed = 20261204) {
  const rng = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < 340; i += 1) {
    stars.push({
      x: rng() * WORLD.width,
      y: rng() * WORLD.height,
      r: range(rng, 0.5, 1.9),
      tw: range(rng, 0, Math.PI * 2),
      layer: rng() < 0.5 ? 0.35 : 0.7,
    });
  }
  const asteroids = [];
  for (let i = 0; i < ASTEROIDS.count; i += 1) {
    let x = 0;
    let y = 0;
    // Keep the launch lane and the sites clear of rocks.
    for (let tries = 0; tries < 40; tries += 1) {
      x = range(rng, 80, WORLD.width - 80);
      y = range(rng, 80, WORLD.height - 80);
      const nearSite = SITES.some((s) => Math.hypot(s.x - x, s.y - y) < s.radius + 130);
      const nearStart = Math.hypot(1300 - x, 900 - y) < 180;
      if (!nearSite && !nearStart) break;
    }
    const a = range(rng, 0, Math.PI * 2);
    asteroids.push({
      x, y,
      radius: range(rng, ASTEROIDS.minRadius, ASTEROIDS.maxRadius),
      vx: Math.cos(a) * range(rng, 4, ASTEROIDS.maxSpeed),
      vy: Math.sin(a) * range(rng, 4, ASTEROIDS.maxSpeed),
      rot: range(rng, 0, Math.PI * 2),
      spin: range(rng, -0.4, 0.4),
      points: Array.from({ length: 9 }, (_, k) => {
        const ang = (k / 9) * Math.PI * 2;
        return { x: Math.cos(ang) * range(rng, 0.72, 1), y: Math.sin(ang) * range(rng, 0.72, 1) };
      }),
    });
  }
  return {
    seed,
    time: 0,
    stars,
    asteroids,
    sites: SITES.map((s) => ({ ...s, surveyed: false, progress: 0 })),
    ship: {
      x: 1300, y: 900, vx: 0, vy: 0, angle: -Math.PI / 2,
      hull: SHIP.hull, fuel: SHIP.fuel, thrusting: false,
    },
    credits: 0,
    cargo: [],
    log: ['Astral Drift online. Survey all six sites.', 'Halcyon Gate refuels your tanks.'],
    invuln: 0,
    over: false,
    complete: false,
    lastEvent: EVENT_NONE,
    lastSurveyed: null,
  };
}

export function speedOf(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

function nearestUnsurveyed(world) {
  let best = null;
  let bestD = Infinity;
  for (const site of world.sites) {
    if (site.surveyed) continue;
    const d = Math.hypot(site.x - world.ship.x, site.y - world.ship.y);
    if (d < bestD) {
      bestD = d;
      best = site;
    }
  }
  return best;
}

export function hintFor(world) {
  const site = nearestUnsurveyed(world);
  if (!site) return 'All sites surveyed.';
  return `Nearest: ${site.name} — ${Math.round(Math.hypot(site.x - world.ship.x, site.y - world.ship.y))}u`;
}

// One fixed step. `input` is { left, right, thrust, brake, survey, waypoint } where
// waypoint is { x, y } in world coordinates or null. Returns an event bitmask.
export function stepWorld(world, dt, input) {
  const ship = world.ship;
  let events = EVENT_NONE;
  if (world.over || world.complete) return events;
  world.time += dt;
  if (world.invuln > 0) world.invuln -= dt;

  // Steering: waypoint auto-pilot (Q) turns toward the marker; manual keys override it.
  let turn = 0;
  if (input.left) turn -= 1;
  if (input.right) turn += 1;
  if (turn === 0 && input.auto && input.waypoint) {
    const want = Math.atan2(input.waypoint.y - ship.y, input.waypoint.x - ship.x);
    let diff = want - ship.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    turn = diff > 0.12 ? 1 : diff < -0.12 ? -1 : 0;
    if (Math.abs(diff) < 0.5) input.thrust = true;
  }
  ship.angle += turn * SHIP.turnRate * dt;

  const thrusting = input.thrust && ship.fuel > 0;
  ship.thrusting = thrusting;
  if (thrusting) {
    ship.vx += Math.cos(ship.angle) * SHIP.thrust * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelDrain * dt);
  }
  if (input.brake) {
    const sp = speedOf(ship);
    if (sp > 1) {
      const k = Math.max(0, 1 - (SHIP.brake / sp) * dt);
      ship.vx *= k;
      ship.vy *= k;
    }
  }
  const drag = Math.exp(-SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const sp = speedOf(ship);
  if (sp > SHIP.maxSpeed) {
    ship.vx = (ship.vx / sp) * SHIP.maxSpeed;
    ship.vy = (ship.vy / sp) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // World edge: soft bounce.
  if (ship.x < 20) { ship.x = 20; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD.width - 20) { ship.x = WORLD.width - 20; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 20) { ship.y = 20; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD.height - 20) { ship.y = WORLD.height - 20; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Asteroids drift and wrap.
  for (const a of world.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.spin * dt;
    if (a.x < -40) a.x = WORLD.width + 40;
    if (a.x > WORLD.width + 40) a.x = -40;
    if (a.y < -40) a.y = WORLD.height + 40;
    if (a.y > WORLD.height + 40) a.y = -40;
  }

  // Collisions.
  if (world.invuln <= 0) {
    for (const a of world.asteroids) {
      const d = Math.hypot(a.x - ship.x, a.y - ship.y);
      if (d < a.radius + SHIP.radius) {
        ship.hull -= ASTEROIDS.hitDamage;
        world.invuln = ASTEROIDS.invulnSeconds;
        // Bounce away from the rock.
        const nx = (ship.x - a.x) / (d || 1);
        const ny = (ship.y - a.y) / (d || 1);
        ship.vx = nx * 140;
        ship.vy = ny * 140;
        world.log.push(`Hull hit by an asteroid — ${Math.max(0, Math.round(ship.hull))}% left.`);
        events |= EVENT_HIT;
        break;
      }
    }
  }

  // Survey: hold still-ish inside a site's ring and the scan runs.
  const curSpeed = speedOf(ship);
  for (const site of world.sites) {
    if (site.surveyed) continue;
    const d = Math.hypot(site.x - ship.x, site.y - ship.y);
    const inRange = d < site.radius + SURVEY.range;
    if (inRange && curSpeed < SURVEY.maxSpeed) {
      site.progress += dt / SURVEY.seconds;
      if (site.progress >= 1) {
        site.surveyed = true;
        site.progress = 0;
        world.credits += site.credits;
        world.cargo.push(`${site.resource} +${site.credits}cr`);
        world.lastSurveyed = site.name;
        world.log.push(`Surveyed ${site.name} — ${site.resource} +${site.credits}cr.`);
        if (site.station) {
          ship.fuel = SHIP.fuel;
          world.log.push('Halcyon Gate: tanks refilled.');
          events |= EVENT_REFUEL;
        }
        events |= EVENT_SURVEYED;
      }
    } else {
      site.progress = Math.max(0, site.progress - dt * 0.5);
    }
  }
  if (world.log.length > 6) world.log.splice(0, world.log.length - 6);

  if (world.sites.every((s) => s.surveyed)) {
    world.complete = true;
    world.log.push('All six sites surveyed. Mission complete.');
    events |= EVENT_COMPLETE;
  } else if (ship.hull <= 0) {
    ship.hull = 0;
    world.over = true;
    world.log.push('Hull breached. The Drift claims another ship.');
    events |= EVENT_OVER;
  } else if (ship.fuel <= 0 && curSpeed < 5) {
    // Stranded only once truly adrift; give the player a chance while coasting.
    const nearStation = world.sites.some((s) => s.station && Math.hypot(s.x - ship.x, s.y - ship.y) < s.radius + SURVEY.range + 120);
    if (!nearStation) {
      world.over = true;
      world.log.push('Out of fuel, adrift in the dark.');
      events |= EVENT_OVER;
    }
  }
  world.lastEvent = events;
  return events;
}

export function scoreOf(world) {
  const timeBonus = Math.max(0, Math.round(SCORE.timeBonusCap - world.time)) * SCORE.timeBonusPerSecond;
  return world.credits + Math.round(world.ship.hull) * SCORE.hullBonus + (world.complete ? timeBonus : 0);
}

export function surveyedCount(world) {
  return world.sites.filter((s) => s.surveyed).length;
}
