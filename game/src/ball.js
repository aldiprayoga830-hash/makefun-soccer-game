// Ball physics: friction, height (z) for shots, post bounces, goal detection.
import { PITCH, CY, GOAL_HALF, GOAL_DEPTH, BALL_R, clamp } from './config.js';
import { sfx } from './audio.js';

export function makeBall() {
  return { x: PITCH.x + PITCH.w / 2, y: CY, vx: 0, vy: 0, z: 0, vz: 0,
           owner: null, lastTouch: null, spin: 0 };
}
export const ballSpeed = (b) => Math.hypot(b.vx, b.vy);

export function kickBall(state, from, tx, ty, power, lift = 0) {
  const b = state.ball;
  const dx = tx - b.x, dy = ty - b.y;
  const m = Math.hypot(dx, dy) || 1;
  b.vx = (dx / m) * power;
  b.vy = (dy / m) * power;
  b.vz = lift;
  b.owner = null;
  b.lastTouch = from ? from.team : b.lastTouch;
  b.spin = (dx / m) * power * 0.02;
}

// Returns 'goal-left' | 'goal-right' | 'out' | null for the match rules.
export function updateBall(state, dt) {
  const b = state.ball;
  if (b.owner) {
    const o = b.owner;
    const lead = 20;
    b.x = o.x + o.faceX * lead;
    b.y = o.y + o.faceY * lead + 4;
    b.vx = o.vx; b.vy = o.vy; b.z = 0; b.vz = 0;
    return null;
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  if (b.z > 0 || b.vz > 0) {
    b.z += b.vz * dt;
    b.vz -= 900 * dt;
    if (b.z <= 0) { b.z = 0; b.vz = 0; b.vx *= 0.82; b.vy *= 0.82; }
  }
  const friction = Math.pow(0.32, dt); // strong grass drag, arcade feel
  b.vx *= friction; b.vy *= friction;
  if (ballSpeed(b) < 6) { b.vx = 0; b.vy = 0; }

  const left = PITCH.x, right = PITCH.x + PITCH.w;
  const top = PITCH.y, bottom = PITCH.y + PITCH.h;
  const inMouth = Math.abs(b.y - CY) < GOAL_HALF - 2;

  // Goal posts: small circles at each end of both mouths.
  for (const px of [left, right]) {
    for (const py of [CY - GOAL_HALF, CY + GOAL_HALF]) {
      const dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy);
      if (d < BALL_R + 4 && d > 0.01 && b.z < 26) {
        const nx = dx / d, ny = dy / d;
        const dot = b.vx * nx + b.vy * ny;
        if (dot < 0) {
          b.vx = (b.vx - 2 * dot * nx) * 0.72;
          b.vy = (b.vy - 2 * dot * ny) * 0.72;
          b.x = px + nx * (BALL_R + 5); b.y = py + ny * (BALL_R + 5);
          sfx.post();
          state.flash = 'Off the post!';
        }
      }
    }
  }
  if (b.x < left - GOAL_DEPTH * 0.45 && inMouth && b.z < 34) return 'goal-left';
  if (b.x > right + GOAL_DEPTH * 0.45 && inMouth && b.z < 34) return 'goal-right';
  // Net back/sides slow the ball once it is inside the goal frame.
  if (inMouth && (b.x < left || b.x > right)) { b.vx *= 0.86; b.vy *= 0.86; }
  if (b.x < left - 46 || b.x > right + 46 || b.y < top - 40 || b.y > bottom + 40) return 'out';
  b.y = clamp(b.y, top - 38, bottom + 38);
  return null;
}
