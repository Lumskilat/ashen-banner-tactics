// HUD: top banner, side panel (unit card, menu, preview, log), overlays.
import { CLASSES } from "./unit-classes.js";
import { terrainAt } from "./board-terrain.js";

export const LAYOUT = {
  W: 1280, H: 720, tile: 72, boardX: 20, boardY: 84,
  panelX: 828, panelY: 84, panelW: 432, panelH: 576,
};
export const tileCenter = (x, y) => ({
  x: LAYOUT.boardX + x * LAYOUT.tile + LAYOUT.tile / 2,
  y: LAYOUT.boardY + y * LAYOUT.tile + LAYOUT.tile / 2,
});

function panel(ctx, x, y, w, h, fill = "rgba(26,20,15,.92)") {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = "#6b543a"; ctx.lineWidth = 2; ctx.stroke();
}
function text(ctx, str, x, y, size = 18, color = "#e8dcc4", align = "left", bold = false) {
  ctx.font = `${bold ? "bold " : ""}${size}px Georgia, serif`;
  ctx.fillStyle = color; ctx.textAlign = align;
  ctx.fillText(str, x, y);
}
function wrap(ctx, str, x, y, maxW, size = 16, color = "#cbbc9c", lh = 21) {
  ctx.font = `${size}px Georgia, serif`; ctx.fillStyle = color; ctx.textAlign = "left";
  const words = str.split(" ");
  let line = "", yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) {
      ctx.fillText(line.trim(), x, yy); yy += lh; line = "";
    }
    line += w + " ";
  }
  if (line.trim()) { ctx.fillText(line.trim(), x, yy); yy += lh; }
  return yy;
}

export function endTurnButton() {
  return { x: 1052, y: 12, w: 208, h: 42, label: "End Turn  (E)" };
}
export function menuButtons(state) {
  if (state.mode !== "menu" || !state.selected) return [];
  const labels = state.menuLabels || [];
  return labels.map((label, i) => ({
    x: LAYOUT.panelX + 24, y: 372 + i * 54, w: LAYOUT.panelW - 48, h: 46, label,
  }));
}

export function drawTopBar(ctx, state) {
  panel(ctx, 12, 8, 1256, 58, "rgba(22,17,12,.95)");
  text(ctx, "⚑ Ashen Banner", 30, 46, 27, "#f0c75e", "left", true);
  const phase = state.phase === "player" ? "▶ Player Phase" : "▶ Enemy Phase";
  text(ctx, `${phase} · Turn ${state.turn}`, 330, 46, 22,
    state.phase === "player" ? "#9fd08a" : "#e88a7a", "left", true);
  text(ctx, state.map.title.replace(/^Map \d+ — /, ""), 640, 46, 20, "#cbbc9c");
  const b = endTurnButton();
  const active = state.phase === "player" && !state.busy;
  ctx.fillStyle = active ? "#7a4a21" : "#3a3128";
  ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 9); ctx.fill();
  ctx.strokeStyle = "#c9a227"; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, b.label, b.x + b.w / 2, b.y + 29, 20, active ? "#ffe9b0" : "#8a7c64", "center", true);
}

export function drawSidePanel(ctx, state) {
  const { panelX: px, panelY: py, panelW: pw, panelH: ph } = LAYOUT;
  panel(ctx, px, py, pw, ph);
  text(ctx, "Objective", px + 22, py + 34, 17, "#a8977a", "left", true);
  let y = wrap(ctx, state.map.objective, px + 22, py + 60, pw - 44, 19, "#f0e2c4", 24);
  const enemies = state.units.filter(u => !u.dead && u.side === "enemy").length;
  const heroes = state.units.filter(u => !u.dead && u.side === "player").length;
  const ready = state.units.filter(u => !u.dead && u.side === "player" && !u.acted).length;
  text(ctx, `Heroes ${heroes} (${ready} ready)  ·  Enemies ${enemies}  ·  Map ${state.mapIndex + 1}/4`,
    px + 22, y + 8, 17, "#cbbc9c");
  // campaign progress dots
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i < state.mapIndex ? "#69b455" : i === state.mapIndex ? "#f0c75e" : "#4a3826";
    ctx.beginPath(); ctx.arc(px + pw - 88 + i * 22, y + 2, 7, 0, 7); ctx.fill();
  }
  y += 30;
  ctx.strokeStyle = "#4a3826"; ctx.beginPath();
  ctx.moveTo(px + 18, y); ctx.lineTo(px + pw - 18, y); ctx.stroke();

  const u = state.focusUnit;
  if (u) {
    const c = CLASSES[u.cls];
    const team = u.side === "player" ? "#7db3e8" : "#e88a7a";
    text(ctx, `${c.icon} ${u.name}`, px + 22, y + 36, 26, team, "left", true);
    text(ctx, c.name, px + pw - 22, y + 36, 19, "#a8977a", "right");
    // hp bar
    const bw = pw - 44;
    ctx.fillStyle = "#241c14"; ctx.fillRect(px + 22, y + 48, bw, 16);
    const frac = Math.max(0, u.hp / u.maxHp);
    ctx.fillStyle = frac > .5 ? "#69b455" : frac > .25 ? "#e0a83c" : "#d64533";
    ctx.fillRect(px + 22, y + 48, bw * frac, 16);
    text(ctx, `HP ${u.hp}/${u.maxHp}`, px + 30, y + 61, 14, "#14100d", "left", true);
    text(ctx, `Atk ${u.atk}   Def ${u.def}   Move ${c.move}   Range ${c.range[0]}-${c.range[1]}`,
      px + 22, y + 92, 18, "#e8dcc4");
    const t = terrainAt(state.map, u.x, u.y);
    text(ctx, `On ${t.name}: ${t.note}`, px + 22, y + 118, 15, "#a8c69a");
    text(ctx, `${c.ability}: ${c.abilityNote}`, px + 22, y + 142, 15, "#f0c75e");
    y += 156;
  }

  if (state.mode === "preview" && state.preview) {
    const p = state.preview;
    panel(ctx, px + 16, 350, pw - 32, 262, "rgba(46,32,20,.97)");
    text(ctx, "⚔ Damage Preview", px + 36, 374, 22, "#f0c75e", "left", true);
    text(ctx, `${p.attackerName} (${p.attackerCls}) → ${p.defenderName} (${p.defenderCls})`,
      px + 36, 404, 18, "#f0e2c4");
    text(ctx, `Hit ${p.hit}%    Damage ${p.dmg}${p.lethal ? "  — LETHAL ☠" : ""}`,
      px + 36, 438, 23, p.lethal ? "#ff9a7a" : "#ffffff", "left", true);
    // HP before -> after bars, damage shown as the red bite
    const hpBar = (label, hp, after, max, yy, color) => {
      text(ctx, label, px + 36, yy, 15, "#cbbc9c");
      const bx = px + 150, bw = pw - 230;
      ctx.fillStyle = "#241c14"; ctx.fillRect(bx, yy - 13, bw, 15);
      ctx.fillStyle = color; ctx.fillRect(bx, yy - 13, bw * Math.max(0, after / max), 15);
      ctx.fillStyle = "#d64533";
      ctx.fillRect(bx + bw * Math.max(0, after / max), yy - 13,
        bw * Math.max(0, (hp - after) / max), 15);
      text(ctx, `${hp}→${after}`, bx + bw + 8, yy, 15, "#ffffff", "left", true);
    };
    hpBar(p.defenderName.split(" ").pop(), p.defenderHp, p.defenderHpAfter,
      p.defenderMaxHp, 468, "#e88a7a");
    hpBar(p.attackerName.split(" ").pop(), p.attackerHp, p.attackerHpAfter,
      p.attackerMaxHp, 494, "#7db3e8");
    text(ctx, p.counter
      ? `Counter: ${p.counter.hit}% for ${p.counter.dmg} if it survives`
      : "Counter: none — out of range, or it dies",
      px + 36, 526, 17, "#cbbc9c");
    let yy = 548;
    for (const r of p.reasons.slice(0, 3)) {
      text(ctx, "• " + r, px + 36, yy, 15, "#a8c69a"); yy += 19;
    }
    text(ctx, "Click target again / Enter to strike · Esc back",
      px + 36, 604, 14, "#a8977a");
  } else if (state.mode === "menu") {
    text(ctx, `${state.selected.name} — choose an action`, px + 22, 356, 18, "#f0c75e", "left", true);
    for (const b of menuButtons(state)) {
      const hover = state.hoverButton === b.label;
      ctx.fillStyle = hover ? "#7a4a21" : "#3d2f20";
      ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 9); ctx.fill();
      ctx.strokeStyle = "#c9a227"; ctx.lineWidth = 1.6; ctx.stroke();
      text(ctx, b.label, b.x + 22, b.y + 30, 20, "#ffe9b0", "left", true);
    }
  } else {
    // Turn order: who acts, who is done, who is coming for you
    text(ctx, state.phase === "player" ? "Turn Order — your heroes, then the enemy" : "Turn Order — enemy moving…",
      px + 22, 363, 16, "#a8977a", "left", true);
    let ty = 373;
    const row = (u) => {
      const c = CLASSES[u.cls];
      const done = u.side === "player" && u.acted;
      ctx.fillStyle = u === state.selected ? "rgba(240,199,94,.22)"
        : u.side === "player" ? "rgba(47,111,178,.20)" : "rgba(178,58,47,.20)";
      ctx.beginPath(); ctx.roundRect(px + 18, ty, pw - 36, 22, 6); ctx.fill();
      text(ctx, `${c.icon} ${u.name}`, px + 28, ty + 16, 15,
        done ? "#8a7c64" : u.side === "player" ? "#bcd6f2" : "#f2c4bc", "left", true);
      text(ctx, u.dead ? "fallen ☠" : u.overwatch ? "◎ overwatch" : done ? "done ✓" : u.side === "player" ? "ready ●" : "waiting",
        px + pw - 158, ty + 16, 13.5, done ? "#8a7c64" : "#f0c75e");
      text(ctx, `HP ${Math.max(0, u.hp)}`, px + pw - 28, ty + 16, 13.5, "#e8dcc4", "right", true);
      ty += 25;
    };
    for (const u of state.units.filter(u => u.side === "player")) row(u);
    ty += 2;
    for (const u of state.units.filter(u => u.side === "enemy" && !u.dead).slice(0, 2)) row(u);
    const more = state.units.filter(u => u.side === "enemy" && !u.dead).length - 2;
    if (more > 0) text(ctx, `…and ${more} more enemies waiting`, px + 28, ty + 15, 13.5, "#a8977a");
    // terrain legend at the foot of the panel
    text(ctx, "🌲 Forest −20% · ⛰ Hill +aim · 🏰 Fort heals · 🔥 Vent burns 4",
      px + 22, py + ph - 42, 14.5, "#a8c69a");
  }
  text(ctx, "Blue move · red attack · Tab next · E end · D danger · M mute",
    px + 22, py + ph - 16, 13.5, "#8a7c64");
}

export function drawBanner(ctx, str, sub, color = "#f0c75e") {
  ctx.fillStyle = "rgba(12,9,6,.55)";
  ctx.fillRect(0, 300, LAYOUT.W, 128);
  text(ctx, str, LAYOUT.W / 2, 362, 52, color, "center", true);
  if (sub) text(ctx, sub, LAYOUT.W / 2, 400, 21, "#e8dcc4", "center");
}

export function drawOverlay(ctx, state) {
  if (!state.overlay) return;
  const o = state.overlay;
  ctx.fillStyle = "rgba(10,8,5,.58)";
  ctx.fillRect(0, 0, LAYOUT.W, LAYOUT.H);
  panel(ctx, 290, 130, 700, 460, "rgba(30,23,16,.98)");
  text(ctx, o.title, LAYOUT.W / 2, 225, 48, o.color || "#f0c75e", "center", true);
  let y = 275;
  for (const line of o.lines) {
    y = wrapCenter(ctx, line, y, 600, 20, "#e8dcc4", 28);
  }
  if (o.stats) {
    y += 8;
    for (const s of o.stats) {
      text(ctx, s, LAYOUT.W / 2, y, 19, "#a8c69a", "center"); y += 27;
    }
  }
  text(ctx, o.prompt, LAYOUT.W / 2, 548, 21, "#ffe9b0", "center", true);
}
function wrapCenter(ctx, str, y, maxW, size, color, lh) {
  ctx.font = `${size}px Georgia, serif`; ctx.fillStyle = color; ctx.textAlign = "center";
  const words = str.split(" ");
  let line = "", yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) {
      ctx.fillText(line.trim(), LAYOUT.W / 2, yy); yy += lh; line = "";
    }
    line += w + " ";
  }
  if (line.trim()) { ctx.fillText(line.trim(), LAYOUT.W / 2, yy); yy += lh; }
  return yy;
}
