// Screenshot scenes behind ?shot=start|play|end|complete. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (turn toward the nearest unsurveyed site, thrust when lined up, brake
// when close and fast), so the frame is what a short game really looks like and the
// same seed always gives the same frame.
import { STEP } from './config.js';
import { EVENT_COMPLETE, EVENT_OVER, stepWorld, surveyedCount } from './world.js';
import { SCREEN_COMPLETE, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 30;
const END_LIMIT_SECONDS = 600;
const SAMPLE = STEP;

/** Steer toward the nearest unsurveyed site; returns a step input for the world. */
function autopilot(world) {
  const ship = world.ship;
  let target = null;
  let bestD = Infinity;
  for (const site of world.sites) {
    if (site.surveyed) continue;
    const d = Math.hypot(site.x - ship.x, site.y - ship.y);
    if (d < bestD) {
      bestD = d;
      target = site;
    }
  }
  if (!target) return { left: false, right: false, thrust: false, brake: true, auto: false, waypoint: null };
  const want = Math.atan2(target.y - ship.y, target.x - ship.x);
  let diff = want - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const speed = Math.hypot(ship.vx, ship.vy);
  const input = { left: false, right: false, thrust: false, brake: false, auto: false, waypoint: null };
  if (diff > 0.1) input.right = true;
  else if (diff < -0.1) input.left = true;
  if (Math.abs(diff) < 0.45 && bestD > 140) input.thrust = true;
  if (bestD < 220 && speed > 90) input.brake = true;
  if (bestD < 130 && speed > 45) input.brake = true;
  return input;
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: a few seconds of drift under the title. play: ~30s of real flight.
 * end: autopilot until the mission completes (or the ship is lost).
 */
export function stageShot(name, world) {
  if (name === 'mid') {
    for (let i = 0; i < 75 / SAMPLE; i += 1) {
      if (stepWorld(world, SAMPLE, autopilot(world)) & (EVENT_COMPLETE | EVENT_OVER)) break;
    }
    return { screen: world.complete ? SCREEN_COMPLETE : world.over ? SCREEN_OVER : SCREEN_PLAY };
  }
  if (name === 'play') {
    for (let i = 0; i < PLAY_SECONDS / SAMPLE; i += 1) {
      if (stepWorld(world, SAMPLE, autopilot(world)) & (EVENT_COMPLETE | EVENT_OVER)) break;
    }
    return { screen: world.complete ? SCREEN_COMPLETE : world.over ? SCREEN_OVER : SCREEN_PLAY };
  }
  if (name === 'end' || name === 'complete') {
    for (let i = 0; i < END_LIMIT_SECONDS / SAMPLE; i += 1) {
      if (stepWorld(world, SAMPLE, autopilot(world)) & (EVENT_COMPLETE | EVENT_OVER)) break;
    }
    return { screen: world.complete ? SCREEN_COMPLETE : SCREEN_OVER };
  }
  for (let i = 0; i < START_SECONDS / SAMPLE; i += 1) stepWorld(world, SAMPLE, { left: false, right: false, thrust: false, brake: false, auto: false, waypoint: null });
  return { screen: SCREEN_TITLE, best: surveyedCount(world) };
}
