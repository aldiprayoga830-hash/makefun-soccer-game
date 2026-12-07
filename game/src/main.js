// Ember League entry point: menu handling, fixed-step loop, shot staging.
import { makeState, startMatch, updateMatch } from './match.js';
import { drawScene } from './render.js';
import { attachInput, input, tapped, endFrame } from './input.js';
import { ensureAudio, toggleMute, sfx } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const state = makeState();
attachInput(canvas);

const DIFFS = ['rookie', 'pro', 'legend'];
const DURS = [2, 3, 5];
function cycle(list, current, step) {
  return list[(list.indexOf(current) + step + list.length) % list.length];
}
function handleMenus() {
  if (tapped('KeyM')) { ensureAudio(); toggleMute(); }
  if (state.mode === 'title') {
    if (tapped('ArrowLeft', 'KeyA')) { state.difficulty = cycle(DIFFS, state.difficulty, -1); sfx.click(); }
    if (tapped('ArrowRight', 'KeyD')) { state.difficulty = cycle(DIFFS, state.difficulty, 1); sfx.click(); }
    if (tapped('ArrowUp', 'KeyW')) { state.durationMin = cycle(DURS, state.durationMin, 1); sfx.click(); }
    if (tapped('ArrowDown', 'KeyS')) { state.durationMin = cycle(DURS, state.durationMin, -1); sfx.click(); }
    if (input.mouse.clicked) {
      const { x, y } = input.mouse;
      DIFFS.forEach((d, i) => {
        if (Math.abs(y - 468) < 26 && Math.abs(x - (580 + i * 170)) < 74) state.difficulty = d;
      });
      DURS.forEach((m, i) => {
        if (Math.abs(y - 516) < 26 && Math.abs(x - (580 + i * 170)) < 74) state.durationMin = m;
      });
      if (y > 556) { ensureAudio(); startMatch(state); }
    }
    if (tapped('Enter', 'Space')) { ensureAudio(); startMatch(state); }
  } else if (state.mode === 'fulltime') {
    if (tapped('Enter', 'Space') || input.mouse.clicked) { ensureAudio(); startMatch(state); }
  } else if (state.mode === 'playing' && tapped('KeyP', 'Escape')) {
    state.paused = !state.paused;
  }
}

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const staged = shot ? stageShot(state, shot) : false;

let last = performance.now();
let accumulator = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!staged) {
    handleMenus();
    accumulator += dt;
    const step = 1 / 60;
    while (accumulator >= step) {
      updateMatch(state, step);
      accumulator -= step;
    }
    endFrame();
  }
  drawScene(ctx, state);
}
requestAnimationFrame(frame);

// Read-only state handle for scripted playtests and capture checks.
window.EmberLeague = { get state() { return state; } };
