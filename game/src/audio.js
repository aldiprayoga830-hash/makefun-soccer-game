// Synthesised WebAudio: whistle, kicks, crowd cheer and a bassline loop.
// Everything is generated — no audio files, no network.
let ctx = null, master = null, muted = false, crowdGain = null, bassTimer = 0, bassStep = 0;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9;
  master.connect(ctx.destination);
  startCrowd();
}
export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.9;
  return muted;
}
export const isMuted = () => muted;

function noiseBuffer(seconds) {
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}
function startCrowd() {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(3); src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 520;
  crowdGain = ctx.createGain(); crowdGain.gain.value = 0.035;
  src.connect(filter).connect(crowdGain).connect(master);
  src.start();
}
export function crowdSwell(amount = 0.22, seconds = 2.4) {
  if (!ctx || !crowdGain) return;
  const t = ctx.currentTime;
  crowdGain.gain.cancelScheduledValues(t);
  crowdGain.gain.setValueAtTime(crowdGain.gain.value, t);
  crowdGain.gain.linearRampToValueAtTime(amount, t + 0.18);
  crowdGain.gain.exponentialRampToValueAtTime(0.035, t + seconds);
}
function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function thump(vol = 0.35, freq = 130) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource(); src.buffer = noiseBuffer(0.12);
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
  src.connect(f).connect(g).connect(master); src.start(t);
  tone(freq, 0.14, 'sine', vol * 0.8, freq * 0.45);
}
export const sfx = {
  kick: () => thump(0.4, 120),
  pass: () => thump(0.22, 170),
  tackle: () => thump(0.3, 90),
  post: () => { tone(880, 0.35, 'triangle', 0.16); tone(1318, 0.25, 'sine', 0.08); },
  save: () => { thump(0.3, 150); crowdSwell(0.13, 1.4); },
  goal: () => {
    crowdSwell(0.3, 3.4);
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.16, null, i * 0.11));
  },
  whistle: (long = false) => {
    if (!ctx) return;
    const t = ctx.currentTime, dur = long ? 0.85 : 0.32;
    const o = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    o.type = 'square'; o.frequency.value = 2350;
    lfo.frequency.value = 38; lg.gain.value = 260;
    lfo.connect(lg).connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.07, t + 0.03);
    g.gain.setValueAtTime(0.07, t + dur - 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master); o.start(t); lfo.start(t);
    o.stop(t + dur + 0.02); lfo.stop(t + dur + 0.02);
  },
  click: () => tone(660, 0.07, 'triangle', 0.1),
};
// Gentle bassline while a match runs; call every frame with dt seconds.
const BASS = [110, 0, 110, 0, 131, 0, 98, 0, 110, 0, 110, 0, 147, 131, 98, 0];
export function updateMusic(dt, playing) {
  if (!ctx || muted || !playing) return;
  bassTimer -= dt;
  if (bassTimer <= 0) {
    bassTimer = 0.24;
    const f = BASS[bassStep++ % BASS.length];
    if (f) tone(f, 0.2, 'triangle', 0.055);
  }
}
