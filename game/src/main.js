// Astral Drift — live game loop. Serves the page and, via ?shot=, the screenshot
// scenes the kit's shots.json asks for (real play, steered by an autopilot).
import { STEP, VIEW, WORLD } from './config.js';
import { createWorld, stepWorld, surveyedCount, scoreOf, hintFor, EVENT_COMPLETE, EVENT_OVER } from './world.js';
import { render, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, SCREEN_COMPLETE } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '20261204');
const shotName = params.get('shot');
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = VIEW.width * dpr;
  canvas.height = VIEW.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const world = createWorld(seed);
world.waypoint = null;
let screen = SCREEN_TITLE;
let acc = 0;
let last = performance.now();

// Screenshot mode: stage the named scene from the real simulation, draw once,
// and mark the page ready so a headless browser can capture it.
if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  world.hint = hintFor(world);
  render(ctx, world, screen, 0);
  document.title = `Astral Drift — ${shotName}`;
  document.body.dataset.shotReady = 'true';
  status.textContent = `Astral Drift screenshot scene ${shotName}: ${surveyedCount(world)} of 6 sites surveyed, ${world.credits} credits.`;
} else {
  const { input, attach } = createInput();
  const pump = attach(canvas, (px, py) => {
    // Screen -> world coordinates through the camera.
    const camX = Math.max(0, Math.min(WORLD.width - VIEW.width, world.ship.x - VIEW.width / 2));
    const camY = Math.max(0, Math.min(WORLD.height - VIEW.height, world.ship.y - VIEW.height / 2));
    const scaleX = canvas.getBoundingClientRect().width / VIEW.width;
    const scaleY = canvas.getBoundingClientRect().height / VIEW.height;
    return { x: camX + px / scaleX, y: camY + py / scaleY };
  });

  // Tiny WebAudio blips: survey chime, hit thud, complete fanfare. No assets.
  let audio = null;
  function beep(freq, dur, type = 'sine', gain = 0.08) {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const o = audio.createOscillator();
      const g = audio.createGain();
      o.type = type;
      o.frequency.value = freq;
      g.gain.value = gain;
      o.connect(g).connect(audio.destination);
      o.start();
      g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
      o.stop(audio.currentTime + dur);
    } catch {
      // Headless or no audio: the game plays silently.
    }
  }
  let lastEvent = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const clicked = pump.consumeClick();
    if (clicked) {
      world.waypoint = clicked;
      input.auto = true;
    }
    if (pump.consumeConfirm() && screen === SCREEN_TITLE) screen = SCREEN_PLAY;
    if (input.restart) {
      input.restart = false;
      const fresh = createWorld(seed);
      Object.assign(world, fresh);
      world.waypoint = null;
      screen = SCREEN_PLAY;
    }
    if (screen === SCREEN_PLAY && !input.paused) {
      acc += dt;
      while (acc >= STEP) {
        acc -= STEP;
        const ev = stepWorld(world, STEP, { ...input, waypoint: world.waypoint });
        if (ev & EVENT_COMPLETE) {
          screen = SCREEN_COMPLETE;
          beep(523, 0.18);
          setTimeout(() => beep(659, 0.18), 160);
          setTimeout(() => beep(784, 0.3), 320);
        } else if (ev & EVENT_OVER) {
          screen = SCREEN_OVER;
          beep(110, 0.4, 'sawtooth', 0.1);
        } else if (ev && ev !== lastEvent) {
          beep(880, 0.12);
        }
        lastEvent = ev;
      }
      world.hint = hintFor(world);
      status.textContent = `Astral Drift: ${surveyedCount(world)} of 6 sites surveyed, ${world.credits} credits, hull ${Math.round(world.ship.hull)} percent. Score ${scoreOf(world)}.`;
    }
    render(ctx, world, screen, now / 1000);
  }
  requestAnimationFrame(frame);
}
