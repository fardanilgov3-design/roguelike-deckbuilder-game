// input.js — mouse and keyboard for Lumen Delve.
// Clicks resolve against render.js hotspots; keys map to game actions.
// This file knows nothing about combat rules — it only reports intent.
import { hotspots } from './render.js';

/** Convert a pointer event into canvas coordinates (canvas is 1280x800). */
function canvasPoint(canvas, ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - rect.left) * (1280 / rect.width),
    y: (ev.clientY - rect.top) * (800 / rect.height),
  };
}

/** Wire the canvas and keyboard to an action handler.
 *  onAction receives {type:'click', id, data} or {type:'key', key}. */
export function attachInput(canvas, onAction) {
  canvas.addEventListener('click', (ev) => {
    const p = canvasPoint(canvas, ev);
    for (let i = hotspots.length - 1; i >= 0; i--) {
      const h = hotspots[i];
      if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) {
        onAction({ type: 'click', id: h.id, data: h.data });
        return;
      }
    }
    onAction({ type: 'click', id: 'background', data: null });
  });

  window.addEventListener('keydown', (ev) => {
    const k = ev.key.toLowerCase();
    if (k >= '1' && k <= '9') { onAction({ type: 'key', key: k }); return; }
    if (k === 'e') { onAction({ type: 'key', key: 'e' }); return; }
    if (k === 'd') { onAction({ type: 'key', key: 'd' }); return; }
    if (k === 'm') { onAction({ type: 'key', key: 'm' }); return; }
    if (k === 'escape') { onAction({ type: 'key', key: 'escape' }); return; }
    if (k === 'enter' || k === ' ') { onAction({ type: 'key', key: 'enter' }); return; }
  });
}
