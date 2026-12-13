// Input: mouse clicks/hover on the canvas, keyboard cursor and shortcuts.
import { LAYOUT } from "./hud-panels.js";

export function canvasPos(canvas, event) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - r.left) * LAYOUT.W / r.width,
    y: (event.clientY - r.top) * LAYOUT.H / r.height,
  };
}
export function tileAtPos(pos) {
  const x = Math.floor((pos.x - LAYOUT.boardX) / LAYOUT.tile);
  const y = Math.floor((pos.y - LAYOUT.boardY) / LAYOUT.tile);
  if (x < 0 || x > 10 || y < 0 || y > 7) return null;
  return { x, y };
}
export function inRect(pos, r) {
  return pos.x >= r.x && pos.x <= r.x + r.w && pos.y >= r.y && pos.y <= r.y + r.h;
}

export function attachInput(canvas, handlers) {
  canvas.addEventListener("mousemove", e => handlers.onHover(canvasPos(canvas, e)));
  canvas.addEventListener("click", e => handlers.onClick(canvasPos(canvas, e)));
  window.addEventListener("keydown", e => {
    const k = e.key;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " ", "Tab"].includes(k))
      e.preventDefault();
    handlers.onKey(k);
  });
}
