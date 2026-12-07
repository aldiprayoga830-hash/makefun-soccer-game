// Teams, formation homes and AI: support runs, pressing, marking, keepers.
import { PITCH, CX, CY, FORMATION, TEAMS, DIFFICULTY, clamp, dist } from './config.js';
import { kickBall } from './ball.js';
import { sfx } from './audio.js';

export const attackDir = (team) => (team === 0 ? 1 : -1);
export const goalX = (team) => (team === 0 ? PITCH.x + PITCH.w : PITCH.x); // goal they attack

export function homePosition(team, slot) {
  const f = FORMATION[slot];
  const fx = team === 0 ? f.fx : 1 - f.fx;
  return { x: PITCH.x + fx * PITCH.w, y: PITCH.y + f.fy * PITCH.h };
}
export function makePlayers() {
  const players = [];
  for (let team = 0; team < 2; team++) {
    FORMATION.forEach((f, slot) => {
      const home = homePosition(team, slot);
      players.push({
        team, slot, role: f.role, num: f.num,
        x: home.x, y: home.y, vx: 0, vy: 0,
        faceX: attackDir(team), faceY: 0,
        stamina: 1, decisionCd: 0, tackleCd: 0, stun: 0,
        skin: TEAMS[team].skin[slot % TEAMS[team].skin.length],
        seed: (team * 7 + slot) * 1.37,
      });
    });
  }
  return players;
}
export function resetKickoff(state, concedingTeam) {
  for (const p of state.players) {
    const home = homePosition(p.team, p.slot);
    p.x = home.x; p.y = home.y; p.vx = 0; p.vy = 0;
    p.faceX = attackDir(p.team); p.faceY = 0; p.stun = 0;
  }
  const b = state.ball;
  b.x = CX; b.y = CY; b.vx = 0; b.vy = 0; b.z = 0; b.vz = 0; b.owner = null;
  const striker = state.players.find((p) => p.team === concedingTeam && p.role === 'FW');
  striker.x = CX - attackDir(concedingTeam) * 24; striker.y = CY;
  b.owner = striker; b.lastTouch = concedingTeam;
  state.active = concedingTeam === 0 ? striker : closestToBall(state, 0);
}
export function closestToBall(state, team, excludeKeeper = true) {
  let best = null, bd = 1e9;
  for (const p of state.players) {
    if (p.team !== team || (excludeKeeper && p.role === 'GK')) continue;
    const d = dist(p.x, p.y, state.ball.x, state.ball.y);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}
function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
  if (d < 4) { p.vx *= 0.7; p.vy *= 0.7; return d; }
  const sp = Math.min(speed, d / Math.max(dt, 0.001));
  p.vx = (dx / d) * sp; p.vy = (dy / d) * sp;
  p.faceX = dx / d; p.faceY = dy / d;
  return d;
}
const baseSpeed = (p) => (p.role === 'FW' ? 218 : p.role === 'MF' ? 205 : p.role === 'DF' ? 196 : 190)
  * (0.72 + 0.28 * p.stamina);

// One AI brain tick for a player the human is not controlling.
export function updateAIPlayer(state, p, dt) {
  const diff = DIFFICULTY[state.difficulty];
  const b = state.ball;
  const mine = b.owner && b.owner.team === p.team;
  const theirs = b.owner && b.owner.team !== p.team;
  const speed = baseSpeed(p) * (p.team === 1 ? diff.aiSpeed : 0.96);
  p.decisionCd -= dt; p.tackleCd -= dt;
  if (p.stun > 0) { p.stun -= dt; p.vx *= 0.8; p.vy *= 0.8; return; }

  if (p.role === 'GK') return updateKeeper(state, p, dt, speed);
  if (b.owner === p) return aiCarrier(state, p, dt, speed);

  const home = homePosition(p.team, p.slot);
  // Whole team slides toward the ball side; attackers push up, defenders drop.
  const shiftX = (b.x - CX) * (mine ? 0.34 : 0.26);
  const shiftY = (b.y - CY) * 0.22;
  let tx = home.x + shiftX, ty = home.y + shiftY;
  if (mine && p.role !== 'DF') { tx += attackDir(p.team) * 90; ty += Math.sin(state.time * 1.3 + p.seed) * 26; }
  if (theirs && p.role === 'FW') tx -= attackDir(p.team) * 40;

  const chaser = closestToBall(state, p.team);
  const loose = !b.owner;
  if ((theirs || loose) && chaser === p) {
    // Pressing: sprint at the carrier, drain stamina, tackle in range.
    const pressSpeed = speed * (p.team === 1 ? 0.9 + 0.25 * diff.press : 1.02);
    moveToward(p, b.x + b.vx * 0.12, b.y + b.vy * 0.12, pressSpeed, dt);
    p.stamina = clamp(p.stamina - dt * 0.055, 0.25, 1);
    if (theirs && p.tackleCd <= 0 && dist(p.x, p.y, b.owner.x, b.owner.y) < 30) {
      p.tackleCd = 1.1;
      let chance = p.team === 1 ? 0.34 * diff.react + 0.18 : 0.42;
      if (b.owner === state.active) chance *= 0.35; // human carrier gets a fair duel
      if (Math.random() < chance) {
        b.owner = p; b.lastTouch = p.team; sfx.tackle();
        state.flash = TEAMS[p.team].name + ' win it back!';
        if (p.team === 0) state.active = p;
      } else { p.stun = 0.45; }
    }
    return;
  }
  // Second defender contains: goal-side of the carrier.
  if (theirs && p.role === 'DF') {
    tx = (tx + b.x - attackDir(p.team) * -70) / 2;
    ty = (ty + b.y) / 2;
  }
  moveToward(p, clamp(tx, PITCH.x + 16, PITCH.x + PITCH.w - 16),
             clamp(ty, PITCH.y + 16, PITCH.y + PITCH.h - 16), speed * 0.92, dt);
}

function updateKeeper(state, p, dt, speed) {
  const diff = DIFFICULTY[state.difficulty];
  const b = state.ball;
  const ownGoalX = p.team === 0 ? PITCH.x : PITCH.x + PITCH.w;
  const out = p.team === 0 ? 34 : -34;
  const ballThreat = Math.abs(b.x - ownGoalX) < 330;
  const trackY = CY + (b.y - CY) * (ballThreat ? 0.62 : 0.34);
  const kSpeed = speed * (p.team === 1 ? diff.keeper : 1) * (ballThreat ? 1.25 : 0.9);
  moveToward(p, ownGoalX + out + (ballThreat ? out * 0.5 : 0), clamp(trackY, CY - 86, CY + 86), kSpeed, dt);
  // Claim a loose slow ball, or parry a fast shot away from goal.
  const d = dist(p.x, p.y, b.x, b.y);
  if (!b.owner && d < 34 && b.z < 30) {
    const sp = Math.hypot(b.vx, b.vy);
    if (sp > 330) {
      const away = attackDir(p.team);
      kickBall(state, p, p.x + away * 260, b.y + (b.y < CY ? -190 : 190), 520, 120);
      sfx.save(); state.flash = 'Saved by the keeper!';
      state.stats.saves[p.team]++;
    } else if (sp < 260) {
      b.owner = p; b.lastTouch = p.team; p.decisionCd = 0.7;
      if (p.team === 0) state.active = closestToBall(state, 0);
    }
  }
  if (b.owner === p && p.decisionCd <= 0) {
    // Distribute to the most open midfielder.
    const mates = state.players.filter((m) => m.team === p.team && m.role === 'MF');
    const target = mates[Math.floor(Math.random() * mates.length)];
    kickBall(state, p, target.x, target.y, 560, 150);
    sfx.pass(); p.decisionCd = 1;
  }
}

function aiCarrier(state, p, dt, speed) {
  const diff = DIFFICULTY[state.difficulty];
  const gx = goalX(p.team);
  const distGoal = Math.abs(gx - p.x);
  // Dribble toward goal, veering away from the nearest opponent.
  let tx = gx, ty = CY + Math.sin(state.time * 0.9 + p.seed) * 60;
  const foe = closestToBall(state, 1 - p.team);
  if (foe && dist(p.x, p.y, foe.x, foe.y) < 95) {
    ty = p.y + (p.y < foe.y ? -120 : 120);
    tx = p.x + attackDir(p.team) * 160;
  }
  moveToward(p, tx, clamp(ty, PITCH.y + 30, PITCH.y + PITCH.h - 30), speed * 0.94, dt);
  if (p.decisionCd > 0) return;
  const react = p.team === 1 ? diff.react : 0.85;
  if (distGoal < 300 && Math.random() < 0.75 * react + 0.2) {
    const err = (p.team === 1 ? diff.shotErr : 30) * (Math.random() * 2 - 1);
    kickBall(state, p, gx, CY + err, 640 + Math.random() * 160, 130);
    sfx.kick(); state.stats.shots[p.team]++;
    p.decisionCd = 1.2;
    return;
  }
  if (foe && dist(p.x, p.y, foe.x, foe.y) < 105 && Math.random() < 0.8) {
    const mates = state.players.filter((m) => m.team === p.team && m !== p && m.role !== 'GK');
    mates.sort((a, c) => (attackDir(p.team) * (c.x - a.x)));
    const target = mates[Math.floor(Math.random() * Math.min(3, mates.length))];
    kickBall(state, p, target.x + target.vx * 0.3, target.y + target.vy * 0.3, 470);
    sfx.pass(); p.decisionCd = 0.9;
  }
}
