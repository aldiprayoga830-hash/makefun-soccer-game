// Match state and rules: clock, kickoff, goals, restarts, user control.
import { PITCH, CX, CY, GOAL_HALF, clamp, dist } from './config.js';
import { makeBall, updateBall, kickBall, ballSpeed } from './ball.js';
import { makePlayers, resetKickoff, closestToBall, updateAIPlayer, attackDir, goalX } from './players.js';
import { input, moveVector, held, tapped } from './input.js';
import { sfx, updateMusic } from './audio.js';

export function makeState() {
  return {
    mode: 'title', // title | playing | goal | fulltime
    players: makePlayers(), ball: makeBall(), active: null,
    score: [0, 0], clock: 0, durationSec: 180, difficulty: 'pro', durationMin: 3,
    time: 0, banner: '', bannerT: 0, flash: '', flashT: 0, paused: false,
    shotCharge: -1, confetti: [], crowdExcite: 0, goalTeam: -1, goalT: 0,
    stats: { shots: [0, 0], saves: [0, 0], possession: [0, 0] },
    menuIndex: 1, durationIndex: 1, restartNote: '',
  };
}
export function startMatch(state) {
  state.players = makePlayers();
  state.ball = makeBall();
  state.score = [0, 0]; state.clock = 0;
  state.durationSec = state.durationMin * 60;
  state.stats = { shots: [0, 0], saves: [0, 0], possession: [0, 0] };
  state.confetti = []; state.paused = false; state.shotCharge = -1;
  resetKickoff(state, 0);
  state.mode = 'playing';
  showBanner(state, 'KICK OFF');
  sfx.whistle();
}
export function showBanner(state, text, seconds = 1.6) {
  state.banner = text; state.bannerT = seconds;
}
export const matchMinute = (state) => Math.min(90, Math.floor((state.clock / state.durationSec) * 90));
export const clockText = (state) => {
  const total = Math.floor((state.clock / state.durationSec) * 90 * 60);
  return Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0');
};

function bestPassTarget(state, from, through) {
  const dir = attackDir(from.team);
  const aimX = from.faceX, aimY = from.faceY;
  let best = null, bestScore = -1e9;
  for (const m of state.players) {
    if (m.team !== from.team || m === from || m.role === 'GK') continue;
    const dx = m.x - from.x, dy = m.y - from.y, d = Math.hypot(dx, dy) || 1;
    const align = (dx / d) * aimX + (dy / d) * aimY;
    const forward = dir * dx;
    const score = align * 320 + (through ? forward * 0.9 : forward * 0.25) - d * 0.22;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  return best;
}
function userPass(state, through) {
  const p = state.active, target = bestPassTarget(state, p, through);
  if (!target) return;
  const lead = through ? 0.85 : 0.35;
  const tx = target.x + target.vx * lead + (through ? attackDir(0) * 70 : 0);
  const ty = target.y + target.vy * lead;
  const d = dist(p.x, p.y, tx, ty);
  kickBall(state, p, tx, ty, clamp(300 + d * 1.15, 380, 760), through ? 60 : 0);
  sfx.pass();
  state.active = target;
}
function userShoot(state, power01) {
  const p = state.active;
  const aimY = clamp(input.mouse.y, CY - GOAL_HALF - 26, CY + GOAL_HALF + 26);
  const useMouse = dist(input.mouse.x, input.mouse.y, p.x, p.y) > 60;
  kickBall(state, p, goalX(0), useMouse ? aimY : CY + p.faceY * 40,
           560 + power01 * 520, 60 + power01 * 190);
  sfx.kick();
  state.stats.shots[0]++;
}
function userTackle(state) {
  const p = state.active, b = state.ball;
  p.vx += p.faceX * 240; p.vy += p.faceY * 240;
  p.stamina = clamp(p.stamina - 0.06, 0.25, 1);
  if (b.owner && b.owner.team === 1 && dist(p.x, p.y, b.owner.x, b.owner.y) < 42) {
    if (Math.random() < 0.72) {
      b.owner = p; b.lastTouch = 0; sfx.tackle();
      state.flash = 'Tackle won!'; state.flashT = 1.4;
    } else { p.stun = 0.5; state.flash = 'Beaten!'; state.flashT = 1.2; }
  } else sfx.tackle();
}

function controlActive(state, dt) {
  const p = state.active;
  if (!p) return;
  if (tapped('KeyQ', 'Tab')) {
    const mates = state.players.filter((m) => m.team === 0 && m.role !== 'GK' && m !== p);
    mates.sort((a, c) => dist(a.x, a.y, state.ball.x, state.ball.y)
                       - dist(c.x, c.y, state.ball.x, state.ball.y));
    state.active = mates[0];
    return;
  }
  const mv = moveVector();
  const sprint = held('ShiftLeft', 'ShiftRight') && p.stamina > 0.28;
  const carrying = state.ball.owner === p;
  let speed = (carrying ? 224 : 238) * (0.72 + 0.28 * p.stamina);
  if (sprint && (mv.x || mv.y)) {
    speed *= 1.38;
    p.stamina = clamp(p.stamina - dt * 0.16, 0.25, 1);
  } else {
    p.stamina = clamp(p.stamina + dt * 0.045, 0.25, 1);
  }
  if (p.stun > 0) { p.stun -= dt; p.vx *= 0.82; p.vy *= 0.82; }
  else if (mv.x || mv.y) {
    p.vx = mv.x * speed; p.vy = mv.y * speed;
    p.faceX = mv.x; p.faceY = mv.y;
  } else { p.vx *= 0.72; p.vy *= 0.72; }

  if (carrying) {
    if (tapped('Space', 'KeyJ')) userPass(state, false);
    else if (tapped('KeyL')) userPass(state, true);
    const charging = held('KeyK') || input.mouse.down;
    if (charging && state.shotCharge < 0 && (tapped('KeyK') || input.mouse.clicked)) state.shotCharge = 0;
    if (state.shotCharge >= 0) {
      state.shotCharge = clamp(state.shotCharge + dt * 1.5, 0, 1);
      if (!charging) { userShoot(state, state.shotCharge); state.shotCharge = -1; }
    }
  } else {
    state.shotCharge = -1;
    if (tapped('Space', 'KeyJ')) userTackle(state);
  }
}

// Loose-ball pickup: nearest eligible player collects a slow ball.
function collectLooseBall(state) {
  const b = state.ball;
  if (b.owner || b.z > 24 || ballSpeed(b) > 430) return;
  let best = null, bd = 30;
  for (const p of state.players) {
    if (p.role === 'GK' || p.stun > 0) continue;
    const d = dist(p.x, p.y, b.x, b.y);
    if (d < bd) { bd = d; best = p; }
  }
  if (best) {
    b.owner = best; b.lastTouch = best.team; best.decisionCd = Math.max(best.decisionCd, 0.35);
    if (best.team === 0) state.active = best;
  }
}

function restartOut(state) {
  const b = state.ball;
  const left = PITCH.x, right = PITCH.x + PITCH.w;
  const top = PITCH.y, bottom = PITCH.y + PITCH.h;
  const last = b.lastTouch ?? 0;
  let note = 'Throw-in';
  if (b.y < top || b.y > bottom) {
    b.y = clamp(b.y, top + 14, bottom - 14);
    b.x = clamp(b.x, left + 40, right - 40);
  } else {
    const defendingLeft = b.x < left;
    const attackerTouched = defendingLeft ? last === 1 : last === 0;
    if (attackerTouched) {
      note = 'Goal kick';
      b.x = defendingLeft ? left + 90 : right - 90; b.y = CY;
    } else {
      note = 'Corner kick';
      b.x = defendingLeft ? left + 18 : right - 18;
      b.y = b.y < CY ? top + 18 : bottom - 18;
    }
  }
  b.vx = 0; b.vy = 0; b.z = 0; b.vz = 0;
  const takerTeam = 1 - last;
  const taker = closestToBall(state, takerTeam);
  taker.x = b.x - attackDir(takerTeam) * 22; taker.y = b.y;
  taker.faceX = attackDir(takerTeam); taker.faceY = 0;
  b.owner = taker; b.lastTouch = takerTeam;
  if (takerTeam === 0) state.active = taker;
  state.restartNote = note + ' — ' + (takerTeam === 0 ? 'Ember' : 'Tide');
  state.flash = state.restartNote; state.flashT = 1.6;
  sfx.whistle();
}

function onGoal(state, side) {
  const scorer = side === 'goal-right' ? 0 : 1;
  state.score[scorer]++;
  state.mode = 'goal'; state.goalTeam = scorer; state.goalT = 2.6;
  state.crowdExcite = 1;
  showBanner(state, scorer === 0 ? 'GOAL! EMBER' : 'GOAL! TIDE', 2.4);
  sfx.goal(); sfx.whistle();
  const gx = scorer === 0 ? PITCH.x + PITCH.w : PITCH.x;
  for (let i = 0; i < 130; i++) {
    state.confetti.push({
      x: gx + (Math.random() - 0.5) * 320, y: CY - 120 + Math.random() * 60,
      vx: (Math.random() - 0.5) * 190, vy: -40 - Math.random() * 150,
      rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 9,
      color: ['#f2621b', '#ffd23f', '#0e7c86', '#ffffff', '#ff5d8f'][i % 5], life: 2.6,
    });
  }
}

export function updateMatch(state, dt) {
  state.time += dt;
  if (state.bannerT > 0) state.bannerT -= dt;
  if (state.flashT > 0) state.flashT -= dt;
  state.crowdExcite = Math.max(0, state.crowdExcite - dt * 0.32);
  for (const c of state.confetti) {
    c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 260 * dt;
    c.rot += c.vr * dt; c.life -= dt;
  }
  state.confetti = state.confetti.filter((c) => c.life > 0);
  updateMusic(dt, state.mode === 'playing' && !state.paused);

  if (state.mode === 'goal') {
    state.goalT -= dt;
    for (const p of state.players) { p.x += p.vx * dt * 0.3; p.y += p.vy * dt * 0.3; }
    updateBall(state, dt);
    if (state.goalT <= 0) {
      if (state.clock >= state.durationSec) return finishMatch(state);
      resetKickoff(state, 1 - state.goalTeam);
      state.mode = 'playing';
      showBanner(state, 'KICK OFF', 1.1);
      sfx.whistle();
    }
    return;
  }
  if (state.mode !== 'playing' || state.paused) return;

  state.clock += dt;
  if (state.ball.owner) state.stats.possession[state.ball.owner.team] += dt;
  // Auto-switch to the nearest Ember player when Tide have the ball.
  if (state.ball.owner && state.ball.owner.team === 1) {
    const near = closestToBall(state, 0);
    if (near && dist(near.x, near.y, state.ball.x, state.ball.y) <
        dist(state.active.x, state.active.y, state.ball.x, state.ball.y) - 70) state.active = near;
  }
  controlActive(state, dt);
  for (const p of state.players) {
    if (p === state.active && p.team === 0) continue;
    updateAIPlayer(state, p, dt);
  }
  for (const p of state.players) {
    p.x = clamp(p.x + p.vx * dt, PITCH.x - 22, PITCH.x + PITCH.w + 22);
    p.y = clamp(p.y + p.vy * dt, PITCH.y + 8, PITCH.y + PITCH.h - 8);
    if (p !== state.active) p.stamina = clamp(p.stamina + dt * 0.02, 0.25, 1);
  }
  // Gentle separation so players do not stack into one blob.
  for (let i = 0; i < state.players.length; i++) {
    for (let j = i + 1; j < state.players.length; j++) {
      const a = state.players[i], c = state.players[j];
      const dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy);
      if (d > 0.01 && d < 24) {
        const push = (24 - d) / 2, nx = dx / d, ny = dy / d;
        a.x -= nx * push; a.y -= ny * push; c.x += nx * push; c.y += ny * push;
      }
    }
  }
  const event = updateBall(state, dt);
  if (event === 'goal-left' || event === 'goal-right') onGoal(state, event);
  else if (event === 'out') restartOut(state);
  else collectLooseBall(state);

  if (state.clock >= state.durationSec && state.mode === 'playing') finishMatch(state);
}
function finishMatch(state) {
  state.mode = 'fulltime';
  state.shotCharge = -1;
  showBanner(state, 'FULL TIME', 2.2);
  sfx.whistle(true);
  if (state.score[0] > state.score[1]) state.crowdExcite = 1;
}
