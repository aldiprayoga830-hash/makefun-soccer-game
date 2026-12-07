// Rendering players, ball, HUD, banners and the title / full-time screens.
import { W, H, TEAMS, DIFFICULTY, PLAYER_R, BALL_R, clamp } from './config.js';
import { drawPitch } from './pitch.js';
import { clockText } from './match.js';
import { isMuted } from './audio.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function drawPlayer(ctx, state, p) {
  const kit = TEAMS[p.team];
  const shirt = p.role === 'GK' ? kit.keeper : kit.shirt;
  const run = Math.hypot(p.vx, p.vy);
  const bob = run > 20 ? Math.sin(state.time * 13 + p.seed * 7) * 1.6 : 0;
  // Shadow, then boots/shorts, shirt disc, head, number.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(p.x + 3, p.y + 15, 13, 5, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = kit.shorts;
  ctx.beginPath(); ctx.arc(p.x, p.y + 7 + bob * 0.4, 10, 0, 6.283); ctx.fill();
  ctx.fillStyle = shirt;
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(p.x, p.y + bob * 0.4, PLAYER_R, 0, 6.283); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = kit.trim; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(p.x, p.y + bob * 0.4, PLAYER_R - 3, Math.atan2(p.faceY, p.faceX) - 0.8,
          Math.atan2(p.faceY, p.faceX) + 0.8);
  ctx.stroke();
  ctx.fillStyle = p.skin;
  ctx.beginPath(); ctx.arc(p.x, p.y - 3 + bob * 0.4, 6.4, 0, 6.283); ctx.fill();
  ctx.fillStyle = 'rgba(30,20,12,0.85)';
  ctx.beginPath(); ctx.arc(p.x, p.y - 5.5 + bob * 0.4, 5.4, Math.PI, 6.283); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 8.5 + bob * 0.4);
  if (p === state.active && state.mode === 'playing') {
    ctx.strokeStyle = '#ffe45e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 14, 19, 7, 0, 0, 6.283); ctx.stroke();
    // Stamina arc over the controlled player.
    ctx.strokeStyle = p.stamina > 0.45 ? '#7CFC9a' : '#ff6b6b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 4, 19, -Math.PI / 2, -Math.PI / 2 + p.stamina * 6.283);
    ctx.stroke();
  }
  if (state.ball.owner === p) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.moveTo(p.x - 6, p.y - 30); ctx.lineTo(p.x + 6, p.y - 30); ctx.lineTo(p.x, p.y - 21);
    ctx.closePath(); ctx.fill();
  }
}
function drawBall(ctx, state) {
  const b = state.ball;
  const scale = 1 + b.z / 90;
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(b.x + b.z * 0.22, b.y + 7, BALL_R * (1 - b.z / 260), 4, 0, 0, 6.283);
  ctx.fill();
  const r = BALL_R * scale, by = b.y - b.z * 0.55;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(b.x, by, r, 0, 6.283); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#22262b';
  const spin = state.time * 4 + b.x * 0.02;
  for (let i = 0; i < 5; i++) {
    const a = spin + i * 1.257;
    ctx.beginPath();
    ctx.arc(b.x + Math.cos(a) * r * 0.58, by + Math.sin(a) * r * 0.58, r * 0.24, 0, 6.283);
    ctx.fill();
  }
  ctx.beginPath(); ctx.arc(b.x, by, r * 0.3, 0, 6.283); ctx.fill();
}
function drawHud(ctx, state) {
  // Broadcast-style scorebug, top left over the stands.
  roundRect(ctx, 26, 22, 330, 56, 10);
  ctx.fillStyle = 'rgba(10,18,28,0.88)'; ctx.fill();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 30px Trebuchet MS, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ff8c42'; ctx.fillText('EMB', 44, 51);
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
  ctx.fillText(state.score[0] + ' – ' + state.score[1], 168, 51);
  ctx.fillStyle = '#4fd8e8'; ctx.textAlign = 'left';
  ctx.fillText('TID', 218, 51);
  ctx.fillStyle = '#ffe45e'; ctx.font = 'bold 24px Trebuchet MS, sans-serif';
  ctx.fillText(clockText(state), 284, 51);
  roundRect(ctx, W - 236, 20, 210, 58, 10);
  ctx.fillStyle = 'rgba(10,18,28,0.88)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,63,0.7)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.font = 'bold 15px Trebuchet MS, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.textAlign = 'right';
  ctx.fillText(DIFFICULTY[state.difficulty].label + (isMuted() ? '  ·  MUTED' : ''), W - 30, 40);
  if (state.active && state.mode === 'playing') {
    ctx.fillText('Stamina', W - 118, 64);
    roundRect(ctx, W - 108, 57, 78, 12, 6);
    ctx.fillStyle = 'rgba(10,18,28,0.8)'; ctx.fill();
    roundRect(ctx, W - 108, 57, 78 * clamp(state.active.stamina, 0, 1), 12, 6);
    ctx.fillStyle = state.active.stamina > 0.45 ? '#7CFC9a' : '#ff6b6b'; ctx.fill();
  }
  if (state.flashT > 0 && state.flash) {
    ctx.font = 'bold 21px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10,18,28,0.75)';
    const w = ctx.measureText(state.flash).width + 36;
    roundRect(ctx, W / 2 - w / 2, 118, w, 36, 9); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(state.flash, W / 2, 137);
  }
  if (state.shotCharge >= 0 && state.active) {
    const p = state.active;
    roundRect(ctx, p.x - 34, p.y - 52, 68, 11, 5);
    ctx.fillStyle = 'rgba(10,18,28,0.8)'; ctx.fill();
    roundRect(ctx, p.x - 34, p.y - 52, 68 * state.shotCharge, 11, 5);
    ctx.fillStyle = state.shotCharge > 0.82 ? '#ff5252' : '#ffd23f'; ctx.fill();
  }
}

function drawBanner(ctx, state) {
  if (state.bannerT <= 0 || !state.banner) return;
  const pop = 1 + Math.max(0, state.bannerT - 1.25) * 0.35;
  ctx.save();
  ctx.translate(W / 2, H / 2 - 30);
  ctx.scale(pop, pop);
  ctx.font = '900 84px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(10,18,28,0.85)';
  ctx.strokeText(state.banner, 0, 0);
  ctx.fillStyle = state.banner.startsWith('GOAL') ? '#ffd23f' : '#ffffff';
  ctx.fillText(state.banner, 0, 0);
  ctx.restore();
}
function drawConfetti(ctx, state) {
  for (const c of state.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y); ctx.rotate(c.rot);
    ctx.fillStyle = c.color;
    ctx.fillRect(-4, -2, 8, 4);
    ctx.restore();
  }
}
export const MENU = { diffY: 468, durY: 516, startY: 578 };
function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(8,16,26,0.62)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 96px Trebuchet MS, sans-serif';
  ctx.lineWidth = 14; ctx.strokeStyle = 'rgba(10,18,28,0.9)';
  ctx.strokeText('EMBER LEAGUE', W / 2, 168);
  const grad = ctx.createLinearGradient(0, 110, 0, 220);
  grad.addColorStop(0, '#ffd23f'); grad.addColorStop(1, '#f2621b');
  ctx.fillStyle = grad;
  ctx.fillText('EMBER LEAGUE', W / 2, 168);
  ctx.font = 'bold 27px Trebuchet MS, sans-serif';
  ctx.fillStyle = '#eaf6ff';
  ctx.fillText('Arcade 7v7 soccer — Ember vs Tide. Pass, press, shoot, manage stamina.', W / 2, 242);
  // Kit preview chips.
  for (const [i, label] of ['EMBER (you)', 'TIDE (AI)'].entries()) {
    const x = W / 2 + (i === 0 ? -190 : 60);
    ctx.fillStyle = TEAMS[i].shirt;
    ctx.beginPath(); ctx.arc(x, 300, 24, 0, 6.283); ctx.fill();
    ctx.strokeStyle = TEAMS[i].trim; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 20px Trebuchet MS, sans-serif';
    ctx.fillText(label, x + 112, 300);
  }
  const diffs = ['rookie', 'pro', 'legend'];
  ctx.font = 'bold 23px Trebuchet MS, sans-serif';
  ctx.fillStyle = '#cfe6f5';
  ctx.fillText('Difficulty  (← →)', W / 2 - 300, MENU.diffY);
  diffs.forEach((d, i) => {
    const x = W / 2 - 60 + i * 170;
    const sel = state.difficulty === d;
    roundRect(ctx, x - 72, MENU.diffY - 24, 144, 48, 12);
    ctx.fillStyle = sel ? '#f2621b' : 'rgba(20,36,52,0.9)'; ctx.fill();
    ctx.strokeStyle = sel ? '#ffd23f' : '#4a6a86'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(DIFFICULTY[d].label, x, MENU.diffY);
  });
  ctx.fillStyle = '#cfe6f5';
  ctx.fillText('Match length  (↑ ↓)', W / 2 - 300, MENU.durY);
  [2, 3, 5].forEach((m, i) => {
    const x = W / 2 - 60 + i * 170;
    const sel = state.durationMin === m;
    roundRect(ctx, x - 72, MENU.durY - 24, 144, 48, 12);
    ctx.fillStyle = sel ? '#0e7c86' : 'rgba(20,36,52,0.9)'; ctx.fill();
    ctx.strokeStyle = sel ? '#b8f1f5' : '#4a6a86'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(m + ' min', x, MENU.durY);
  });
  ctx.font = 'bold 19px Trebuchet MS, sans-serif';
  ctx.fillStyle = '#d7e9f5';
  ctx.fillText('WASD/arrows move · Shift sprint · Space pass/tackle · hold K or mouse to shoot · L through ball · Q switch', W / 2, 560);
  const pulse = 0.75 + Math.sin(state.time * 4) * 0.25;
  ctx.font = '900 34px Trebuchet MS, sans-serif';
  ctx.fillStyle = 'rgba(255,210,63,' + pulse.toFixed(3) + ')';
  ctx.fillText('Press ENTER or click to kick off', W / 2, 622);
}
function drawFullTime(ctx, state) {
  ctx.fillStyle = 'rgba(8,16,26,0.58)';
  ctx.fillRect(0, 0, W, H);
  roundRect(ctx, W / 2 - 330, 150, 660, 420, 22);
  ctx.fillStyle = 'rgba(12,24,38,0.94)'; ctx.fill();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 58px Trebuchet MS, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('FULL TIME', W / 2, 214);
  const [a, b] = state.score;
  ctx.font = '900 40px Trebuchet MS, sans-serif';
  ctx.fillStyle = a > b ? '#ffd23f' : a < b ? '#4fd8e8' : '#ffffff';
  ctx.fillText(a > b ? 'EMBER WIN!' : a < b ? 'TIDE WIN' : 'IT ENDS LEVEL', W / 2, 276);
  ctx.font = '900 76px Trebuchet MS, sans-serif';
  ctx.fillStyle = '#ff8c42'; ctx.fillText('EMB ' + a, W / 2 - 170, 352);
  ctx.fillStyle = '#ffffff'; ctx.fillText('–', W / 2, 352);
  ctx.fillStyle = '#4fd8e8'; ctx.fillText(b + ' TID', W / 2 + 170, 352);
  const poss = state.stats.possession;
  const total = Math.max(1, poss[0] + poss[1]);
  ctx.font = 'bold 23px Trebuchet MS, sans-serif';
  ctx.fillStyle = '#d7e9f5';
  ctx.fillText('Shots  ' + state.stats.shots[0] + ' – ' + state.stats.shots[1] +
               '    Saves  ' + state.stats.saves[0] + ' – ' + state.stats.saves[1] +
               '    Possession  ' + Math.round(poss[0] / total * 100) + '% – ' +
               Math.round(poss[1] / total * 100) + '%', W / 2, 432);
  ctx.font = 'bold 20px Trebuchet MS, sans-serif';
  ctx.fillText(DIFFICULTY[state.difficulty].label + ' · ' + state.durationMin + ' minute match', W / 2, 472);
  const pulse = 0.75 + Math.sin(state.time * 4) * 0.25;
  ctx.font = '900 30px Trebuchet MS, sans-serif';
  ctx.fillStyle = 'rgba(255,210,63,' + pulse.toFixed(3) + ')';
  ctx.fillText('Press ENTER or click to play again', W / 2, 528);
}
export function drawScene(ctx, state) {
  drawPitch(ctx, state);
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, state, p);
  drawBall(ctx, state);
  drawConfetti(ctx, state);
  if (state.mode !== 'title') drawHud(ctx, state);
  drawBanner(ctx, state);
  if (state.paused && state.mode === 'playing') {
    ctx.fillStyle = 'rgba(8,16,26,0.55)'; ctx.fillRect(0, 0, W, H);
    ctx.font = '900 64px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('PAUSED — press P', W / 2, H / 2);
  }
  if (state.mode === 'title') drawTitle(ctx, state);
  if (state.mode === 'fulltime') drawFullTime(ctx, state);
}
