// Ember League — shared constants: pitch geometry, teams, difficulty tuning.
export const W = 1280;
export const H = 720;

// Playing rectangle (goal lines at PITCH.x and PITCH.x + PITCH.w).
export const PITCH = { x: 84, y: 104, w: 1112, h: 532 };
export const CX = PITCH.x + PITCH.w / 2;
export const CY = PITCH.y + PITCH.h / 2;
export const GOAL_HALF = 58;      // half height of the goal mouth
export const GOAL_DEPTH = 30;
export const PLAYER_R = 13;
export const BALL_R = 8;

export const TEAMS = [
  { id: 'ember', short: 'EMB', name: 'Ember', shirt: '#f2621b', trim: '#ffd23f',
    shorts: '#7a1d05', keeper: '#ffe45e', skin: ['#f2c79b', '#c68642', '#8d5524', '#ffdbac'] },
  { id: 'tide', short: 'TID', name: 'Tide', shirt: '#0e7c86', trim: '#b8f1f5',
    shorts: '#06323d', keeper: '#c77dff', skin: ['#ffdbac', '#e0ac69', '#8d5524', '#f2c79b'] },
];

// 7v7 formation, normalised: fx 0 = own goal line, 1 = opponent goal line.
export const FORMATION = [
  { role: 'GK', fx: 0.035, fy: 0.50, num: 1 },
  { role: 'DF', fx: 0.20, fy: 0.24, num: 4 },
  { role: 'DF', fx: 0.17, fy: 0.55, num: 5 },
  { role: 'DF', fx: 0.20, fy: 0.80, num: 3 },
  { role: 'MF', fx: 0.42, fy: 0.36, num: 8 },
  { role: 'MF', fx: 0.42, fy: 0.68, num: 10 },
  { role: 'FW', fx: 0.43, fy: 0.50, num: 9 },
];

export const DIFFICULTY = {
  rookie: { label: 'Rookie', aiSpeed: 0.82, react: 0.55, shotErr: 46, press: 0.45, keeper: 0.8 },
  pro:    { label: 'Pro',    aiSpeed: 0.97, react: 0.8,  shotErr: 26, press: 0.75, keeper: 1.0 },
  legend: { label: 'Legend', aiSpeed: 1.1,  react: 1.05, shotErr: 12, press: 1.0,  keeper: 1.18 },
};

export const DURATIONS = [2, 3, 5]; // real minutes for a 90-minute match clock
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
export const lerp = (a, b, t) => a + (b - a) * t;
