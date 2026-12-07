// Deterministic screenshot staging: ?shot=cover|press|goal|fulltime arranges
// a genuine gameplay moment (same state the live game renders), then flags
// window.__shotReady so a capture script knows the frame is settled.
import { CX, CY } from './config.js';
import { resetKickoff } from './players.js';

function place(state, team, slot, x, y, faceX = 1, faceY = 0) {
  const p = state.players.find((q) => q.team === team && q.slot === slot);
  p.x = x; p.y = y; p.vx = 0; p.vy = 0; p.faceX = faceX; p.faceY = faceY;
  return p;
}
function baseMatch(state, score, clockFrac) {
  state.difficulty = 'pro'; state.durationMin = 3; state.durationSec = 180;
  state.score = score; state.clock = 180 * clockFrac;
  state.mode = 'playing'; state.paused = false; state.banner = ''; state.bannerT = 0;
  state.flash = ''; state.flashT = 0; state.crowdExcite = 0.25; state.time = 42;
  resetKickoff(state, 0);
}
export function stageShot(state, name) {
  if (name === 'cover') {
    // Ember mid-attack: No.10 carrying toward the Tide box, support either side.
    baseMatch(state, [2, 1], 0.71);
    place(state, 0, 0, 150, CY + 20);
    place(state, 0, 1, 330, 250); place(state, 0, 2, 300, 430); place(state, 0, 3, 360, 560);
    place(state, 0, 4, 640, 300);
    const carrier = place(state, 0, 5, 820, 420, 0.9, -0.35);
    place(state, 0, 6, 1010, 320, 1, 0.2);
    place(state, 1, 0, 1130, 350, -1, 0);
    place(state, 1, 1, 950, 240, -0.8, 0.4); place(state, 1, 2, 980, 470, -0.9, -0.3);
    place(state, 1, 3, 900, 580, -1, -0.2);
    place(state, 1, 4, 720, 520, -0.7, -0.6); place(state, 1, 5, 690, 230, -0.8, 0.5);
    place(state, 1, 6, 520, 390, -1, 0);
    state.ball.owner = carrier; state.ball.lastTouch = 0;
    state.ball.x = carrier.x + 19; state.ball.y = carrier.y - 3;
    carrier.stamina = 0.78;
    state.active = carrier;
    state.flash = 'Ember break forward!'; state.flashT = 2;
  } else if (name === 'press') {
    // Tide carrier squeezed by two Ember pressers; stamina and switch ring show.
    baseMatch(state, [1, 1], 0.44);
    place(state, 0, 0, 150, CY - 10);
    place(state, 0, 1, 420, 270); place(state, 0, 2, 390, 470); place(state, 0, 3, 470, 580);
    const presser = place(state, 0, 4, 655, 330, 0.85, 0.5);
    place(state, 0, 5, 760, 470, -0.5, -0.8);
    place(state, 0, 6, 880, 300, -0.9, 0.3);
    place(state, 1, 0, 1130, CY);
    place(state, 1, 1, 940, 260); place(state, 1, 2, 920, 480); place(state, 1, 3, 980, 580);
    const carrier = place(state, 1, 4, 710, 385, -0.9, 0.25);
    place(state, 1, 5, 830, 240, -1, 0.2);
    place(state, 1, 6, 560, 540, -0.8, -0.4);
    state.ball.owner = carrier; state.ball.lastTouch = 1;
    state.ball.x = carrier.x - 19; state.ball.y = carrier.y + 8;
    presser.stamina = 0.52;
    state.active = presser;
    state.flash = 'Pressing! Space to tackle'; state.flashT = 2;
    state.crowdExcite = 0.45;
  } else if (name === 'goal') {
    // Ball in the Tide net, banner up, confetti falling, crowd bouncing.
    baseMatch(state, [3, 1], 0.83);
    place(state, 0, 0, 180, CY);
    place(state, 0, 1, 430, 280); place(state, 0, 2, 410, 470); place(state, 0, 3, 500, 570);
    place(state, 0, 4, 780, 300, 1, -0.3);
    const scorer = place(state, 0, 5, 1015, 455, 0.8, -0.5);
    place(state, 0, 6, 1085, 300, 0.6, 0.6);
    place(state, 1, 0, 1115, 430, -1, 0.3);
    place(state, 1, 1, 960, 250); place(state, 1, 2, 990, 520); place(state, 1, 3, 900, 600);
    place(state, 1, 4, 700, 500); place(state, 1, 5, 660, 260); place(state, 1, 6, 540, 390);
    state.ball.owner = null;
    state.ball.x = 1212; state.ball.y = CY - 18; state.ball.vx = 0; state.ball.vy = 0;
    state.ball.z = 6; state.ball.lastTouch = 0;
    state.active = scorer;
    state.mode = 'goal'; state.goalTeam = 0; state.goalT = 2.4;
    state.banner = 'GOAL! EMBER'; state.bannerT = 1.5;
    state.crowdExcite = 1;
    state.confetti = [];
    for (let i = 0; i < 130; i++) {
      state.confetti.push({
        x: 980 + ((i * 137) % 260), y: 190 + ((i * 89) % 260),
        vx: 0, vy: 0, rot: i * 0.7, vr: 0,
        color: ['#f2621b', '#ffd23f', '#0e7c86', '#ffffff', '#ff5d8f'][i % 5], life: 2.4,
      });
    }
  } else if (name === 'fulltime') {
    baseMatch(state, [3, 2], 1);
    state.mode = 'fulltime';
    state.banner = ''; state.bannerT = 0;
    state.stats = { shots: [9, 7], saves: [3, 4], possession: [96, 84] };
    state.crowdExcite = 0.8;
    state.ball.owner = null; state.ball.x = CX + 60; state.ball.y = CY + 40;
  } else {
    return false;
  }
  window.__shotReady = true;
  return true;
}
