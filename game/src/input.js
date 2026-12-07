// Keyboard + mouse + basic touch input, mapped to canvas coordinates.
export const input = {
  keys: new Set(), pressed: new Set(),
  mouse: { x: 640, y: 360, down: false, clicked: false, released: false },
  touchDir: null,
};
const PREVENT = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab']);

export function attachInput(canvas) {
  const toCanvas = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width),
             y: (e.clientY - r.top) * (canvas.height / r.height) };
  };
  window.addEventListener('keydown', (e) => {
    if (PREVENT.has(e.code)) e.preventDefault();
    if (!e.repeat) input.pressed.add(e.code);
    input.keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  canvas.addEventListener('mousemove', (e) => Object.assign(input.mouse, toCanvas(e)));
  canvas.addEventListener('mousedown', (e) => {
    Object.assign(input.mouse, toCanvas(e));
    input.mouse.down = true; input.mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => {
    if (input.mouse.down) input.mouse.released = true;
    input.mouse.down = false;
  });
  let touchStart = null;
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const p = toCanvas(e.touches[0]);
    touchStart = p; Object.assign(input.mouse, p);
    input.mouse.down = true; input.mouse.clicked = true;
  }, { passive: false });
  canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    const p = toCanvas(e.touches[0]);
    Object.assign(input.mouse, p);
    if (touchStart) {
      const dx = p.x - touchStart.x, dy = p.y - touchStart.y;
      const m = Math.hypot(dx, dy);
      input.touchDir = m > 14 ? { x: dx / m, y: dy / m } : null;
    }
  }, { passive: false });
  canvas.addEventListener('touchend', (e) => {
    e.preventDefault();
    input.mouse.down = false; input.mouse.released = true;
    input.touchDir = null; touchStart = null;
  }, { passive: false });
}

export function moveVector() {
  let x = 0, y = 0;
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) x -= 1;
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) x += 1;
  if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) y -= 1;
  if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) y += 1;
  if (x === 0 && y === 0 && input.touchDir) return input.touchDir;
  const m = Math.hypot(x, y);
  return m ? { x: x / m, y: y / m } : { x: 0, y: 0 };
}
export const held = (...codes) => codes.some((c) => input.keys.has(c));
export const tapped = (...codes) => codes.some((c) => input.pressed.has(c));
// Called at the end of each frame so taps/clicks fire exactly once.
export function endFrame() {
  input.pressed.clear();
  input.mouse.clicked = false;
  input.mouse.released = false;
}
