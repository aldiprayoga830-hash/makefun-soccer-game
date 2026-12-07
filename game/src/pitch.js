// Pitch and stadium rendering: striped grass, full line markings, goals,
// animated crowd strips that bounce harder when a goal goes in.
import { W, H, PITCH, CX, CY, GOAL_HALF, GOAL_DEPTH } from './config.js';

// Deterministic crowd dots so the stands look the same every frame.
const CROWD = [];
for (let i = 0; i < 1500; i++) {
  const top = i % 2 === 0;
  CROWD.push({
    x: 12 + ((i * 7919) % 1256),
    y: top ? 10 + ((i * 104729) % 62) : H - 72 + ((i * 15485863) % 60),
    c: ['#f4a261', '#e9c46a', '#2a9d8f', '#e76f51', '#f1fa8c', '#a8dadc', '#ffffff'][(i * 31) % 7],
    ph: (i % 17) * 0.37,
  });
}
function drawStands(ctx, time, excite) {
  ctx.fillStyle = '#1b2a3a';
  ctx.fillRect(0, 0, W, 82);
  ctx.fillRect(0, H - 82, W, 82);
  ctx.fillStyle = '#24384e';
  for (let y = 16; y < 82; y += 16) ctx.fillRect(0, y, W, 2);
  for (let y = H - 78; y < H - 8; y += 16) ctx.fillRect(0, y, W, 2);
  const bounce = 1.1 + excite * 5.5;
  for (const fan of CROWD) {
    const bob = Math.sin(time * (2.2 + excite * 5) + fan.ph) * bounce;
    ctx.fillStyle = fan.c;
    ctx.beginPath();
    ctx.arc(fan.x, fan.y + bob, 3.1, 0, 6.283);
    ctx.fill();
  }
  // Ad boards between crowd and grass.
  ctx.fillStyle = '#0d3b4c';
  ctx.fillRect(0, 82, W, 20);
  ctx.fillRect(0, H - 102, W, 20);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 14px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  for (let x = 110; x < W; x += 220) {
    ctx.fillText('EMBER LEAGUE', x, 97);
    ctx.fillText('EMBER LEAGUE', x, H - 87);
  }
}
function drawGrass(ctx) {
  const stripes = 12, sw = PITCH.w / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? '#2f8f3e' : '#37a047';
    ctx.fillRect(PITCH.x + i * sw, PITCH.y, sw + 1, PITCH.h);
  }
  ctx.fillStyle = '#2a7d36';
  ctx.fillRect(0, 102, PITCH.x, PITCH.h + 4);
  ctx.fillRect(PITCH.x + PITCH.w, 102, W - PITCH.x - PITCH.w, PITCH.h + 4);
}
function drawLines(ctx) {
  const { x, y, w, h } = PITCH;
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath(); ctx.moveTo(CX, y); ctx.lineTo(CX, y + h); ctx.stroke();
  ctx.beginPath(); ctx.arc(CX, CY, 74, 0, 6.283); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(CX, CY, 4, 0, 6.283); ctx.fill();
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + w;
    const dir = side === 0 ? 1 : -1;
    // Penalty box, six-yard box, penalty spot and arc.
    ctx.strokeRect(Math.min(gx, gx + dir * 150), CY - 150, 150, 300);
    ctx.strokeRect(Math.min(gx, gx + dir * 58), CY - 82, 58, 164);
    ctx.beginPath(); ctx.arc(gx + dir * 104, CY, 4, 0, 6.283); ctx.fill();
    ctx.beginPath();
    ctx.arc(gx + dir * 104, CY, 62, side === 0 ? -0.93 : Math.PI - 0.93,
            side === 0 ? 0.93 : Math.PI + 0.93);
    ctx.stroke();
    // Corner arcs (quarter circles inside the pitch).
    for (const cy of [y, y + h]) {
      const a0 = side === 0 ? (cy === y ? 0 : -Math.PI / 2)
                            : (cy === y ? Math.PI / 2 : Math.PI);
      ctx.beginPath();
      ctx.arc(gx, cy, 14, a0, a0 + Math.PI / 2);
      ctx.stroke();
    }
  }
}
function drawGoal(ctx, side) {
  const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
  const dir = side === 0 ? -1 : 1;
  const back = gx + dir * GOAL_DEPTH;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(Math.min(gx, back), CY - GOAL_HALF, GOAL_DEPTH, GOAL_HALF * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 5; i++) {
    const nx = gx + dir * (GOAL_DEPTH / 5) * i;
    ctx.beginPath(); ctx.moveTo(nx, CY - GOAL_HALF); ctx.lineTo(nx, CY + GOAL_HALF); ctx.stroke();
  }
  for (let i = 1; i < 7; i++) {
    const ny = CY - GOAL_HALF + (GOAL_HALF * 2 / 7) * i;
    ctx.beginPath(); ctx.moveTo(gx, ny); ctx.lineTo(back, ny); ctx.stroke();
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(gx, CY - GOAL_HALF); ctx.lineTo(back, CY - GOAL_HALF);
  ctx.lineTo(back, CY + GOAL_HALF); ctx.lineTo(gx, CY + GOAL_HALF);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  for (const py of [CY - GOAL_HALF, CY + GOAL_HALF]) {
    ctx.beginPath(); ctx.arc(gx, py, 5, 0, 6.283); ctx.fill();
  }
}
export function drawPitch(ctx, state) {
  drawStands(ctx, state.time, state.crowdExcite);
  drawGrass(ctx);
  drawLines(ctx);
  drawGoal(ctx, 0);
  drawGoal(ctx, 1);
}
