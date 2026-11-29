// input.js — mouse + keyboard, converted into canvas coordinates and into
// the small action set main.js consumes. No game logic lives here.
import { toolbarHit } from './render.js';

export function createInput(canvas, onPointer) {
  const state = { mouse: { x: 640, y: 400, down: false }, keys: new Set() };
  function toCanvas(ev) {
    const r = canvas.getBoundingClientRect();
    return { x: (ev.clientX - r.left) * (canvas.width / r.width), y: (ev.clientY - r.top) * (canvas.height / r.height) };
  }
  canvas.addEventListener('mousemove', (ev) => { state.mouse = { ...toCanvas(ev), down: state.mouse.down }; onPointer('move', state.mouse); });
  canvas.addEventListener('mousedown', (ev) => {
    const p = toCanvas(ev);
    state.mouse = { ...p, down: true };
    const hit = toolbarHit(p.x, p.y);
    onPointer(hit ? (hit.type === 'tool' ? 'tool' : 'action') : 'field', { ...p, id: hit?.id });
  });
  window.addEventListener('mouseup', () => { state.mouse.down = false; onPointer('up', state.mouse); });
  window.addEventListener('keydown', (ev) => {
    if (ev.repeat) return;
    state.keys.add(ev.key.toLowerCase());
    onPointer('key', { key: ev.key.toLowerCase() });
  });
  window.addEventListener('keyup', (ev) => state.keys.delete(ev.key.toLowerCase()));
  return state;
}
