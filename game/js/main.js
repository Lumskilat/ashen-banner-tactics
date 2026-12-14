// Ashen Banner main: game state, rendering, and the turn loop glue.
import { drawTile, terrainAt } from "./board-terrain.js";
import { CLASSES, makeUnit, drawUnit } from "./unit-classes.js";
import { MAPS } from "./maps-campaign.js";
import { moveRange, pathTo, attackTiles, inRange, unitAt, key, dist } from "./move-ranges.js";
import { forecast, missReason } from "./damage-preview.js";
import { planEnemyAction } from "./enemy-ai.js";
import { startPhase, fortHealing, ventDamage, checkEnd } from "./turn-flow.js";
import { Effects } from "./battle-animation.js";
import { LAYOUT, tileCenter, drawTopBar, drawSidePanel, drawBanner, drawOverlay,
         endTurnButton, menuButtons } from "./hud-panels.js";
import { attachInput, tileAtPos, inRect } from "./input-controls.js";
import { sfx } from "./sound-synth.js";

const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fx = new Effects();

const state = {
  mapIndex: 0, map: MAPS[0], units: [], turn: 1, phase: "player",
  mode: "overlay", selected: null, range: null, attackSet: new Set(),
  menuLabels: [], pendingAction: null, preview: null, previewTarget: null,
  cursor: { x: 2, y: 3 }, hoverTile: null, hoverButton: null, focusUnit: null,
  log: [], busy: false, banner: null, overlay: null, anim: null, danger: false,
  stats: { kills: 0, lost: 0, turns: 0 },
};
let preMovePos = null;

function logLine(str) { state.log.push(str); if (state.log.length > 30) state.log.shift(); }
function showBanner(str, sub, color, ms = 1300) {
  state.banner = { str, sub, color, until: performance.now() + ms };
}

function loadMap(index, keepStats = true) {
  state.mapIndex = index;
  state.map = MAPS[index];
  state.units = [
    ...state.map.players.map(([cls, name, x, y]) => makeUnit(cls, "player", name, x, y)),
    ...state.map.enemies.map(([cls, name, x, y]) =>
      makeUnit(cls, "enemy", name, x, y,
        state.map.bossScale && state.map.bossName && name.includes(state.map.bossName) ? state.map.bossScale : 1)),
  ];
  state.turn = 1; state.phase = "player"; state.mode = "idle"; state._reinforced = false;
  state.selected = null; state.range = null; state.preview = null;
  state.log = [state.map.intro];
  state.focusUnit = state.units[0];
  if (!keepStats) state.stats = { kills: 0, lost: 0, turns: 0 };
}

function showTitle() {
  state.mode = "overlay";
  state.overlay = {
    title: "⚑ Ashen Banner",
    lines: [
      "Six heroes. Four maps. One banner to raise again.",
      "Move on blue, strike in red, and always read the damage preview —",
      "forest cover, hilltops and fort walls decide who walks home.",
    ],
    stats: ["Knight guards · Archer volleys · Mage burns",
            "Cavalry charges · Spearman shoves · Cleric mends",
            "Overwatch ◎ shoots movers · flank +10%/+2 · ember vents burn"],
    prompt: "Click or press Enter to begin Map 1",
    next: () => { state.overlay = null; state.mode = "idle";
      showBanner("Player Phase", state.map.objective, "#9fd08a"); sfx.turn(); },
  };
}

function endOverlay(result) {
  state.mode = "overlay";
  const last = state.mapIndex >= MAPS.length - 1;
  if (result === "victory") {
    sfx.victory();
    state.overlay = {
      title: last ? "⚑ The Banner Rises!" : "Victory!",
      color: "#9fd08a",
      lines: [last
        ? "Warlord Vess has fallen and the Ashen Banner flies over the Cinder Gate once more. The ford, the pines, the keep and the gate are free."
        : `${state.map.title} is won. The company marches on, wounds bound and banner high.`],
      stats: [`Turns taken: ${state.turn}`, `Enemies defeated: ${state.stats.kills}`,
              `Heroes lost: ${state.stats.lost}`,
              `Campaign: map ${state.mapIndex + 1} of ${MAPS.length} complete`],
      prompt: last ? "Click to play the campaign again" : "Click for the next map",
      next: () => {
        if (last) { loadMap(0, false); } else loadMap(state.mapIndex + 1);
        state.overlay = null; state.mode = "idle";
        showBanner(state.map.title, state.map.objective, "#f0c75e", 1800); sfx.turn();
      },
    };
  } else {
    sfx.defeat();
    state.overlay = {
      title: "The Banner Falls",
      color: "#e88a7a",
      lines: ["The company is scattered. But banners have been raised from worse ash than this."],
      stats: [`Survived ${state.turn} turns`, `Enemies defeated: ${state.stats.kills}`],
      prompt: "Click to retry this map",
      next: () => { loadMap(state.mapIndex); state.overlay = null; state.mode = "idle";
        showBanner("Player Phase", state.map.objective, "#9fd08a"); },
    };
  }
}

function maybeEnd() {
  const result = checkEnd(state.map, state.units);
  if (result && state.mode !== "overlay") { endOverlay(result); return true; }
  return false;
}

// ---------- selection & menus ----------
function selectUnit(unit) {
  state.selected = unit;
  state.focusUnit = unit;
  preMovePos = { x: unit.x, y: unit.y };
  state.range = moveRange(state.map, state.units, unit);
  state.attackSet = new Set();
  for (const tile of state.range.values())
    for (const t of attackTiles(state.map, unit, tile.x, tile.y))
      state.attackSet.add(key(t.x, t.y));
  state.mode = "move";
  sfx.select();
}
function deselect() {
  state.selected = null; state.range = null; state.preview = null;
  state.attackSet = new Set(); state.mode = "idle";
}
function openMenu(unit) {
  const c = CLASSES[unit.cls];
  state.menuLabels = ["⚔ Attack", `${c.icon} ${c.ability}`,
    ...(unit.cls === "archer" || unit.cls === "mage" ? ["◎ Overwatch"] : []), "⏸ Wait"];
  state.mode = "menu";
  state.range = null; state.attackSet = new Set();
}
function targetsFor(unit, action) {
  if (action === "ability" && unit.cls === "cleric")
    return state.units.filter(u => !u.dead && u.side === "player" &&
      dist(unit, u) <= 2 && u.hp < u.maxHp);
  if (action === "ability" && unit.cls === "knight") return [unit];
  if (action === "ability" && unit.cls === "spearman")
    return state.units.filter(u => !u.dead && u.side !== unit.side && dist(unit, u) === 1);
  return state.units.filter(u => !u.dead && u.side !== unit.side &&
    inRange(state.map, unit, u));
}
function beginTargeting(action) {
  const unit = state.selected;
  if (action === "ability" && unit.cls === "knight") return doShieldWall(unit);
  const targets = targetsFor(unit, action);
  if (!targets.length) {
    logLine(action === "ability" && unit.cls === "cleric"
      ? "No wounded ally in healing range." : "No enemy in range from here.");
    fx.text(tileCenter(unit.x, unit.y).x, tileCenter(unit.x, unit.y).y - 44,
      "No target in range", "#e8dcc4");
    return;
  }
  state.pendingAction = action;
  state.mode = "target";
  state.attackSet = new Set(attackTiles(state.map, unit).map(t => key(t.x, t.y)));
  logLine(action === "ability"
    ? `Choose a target for ${CLASSES[unit.cls].ability}.` : "Choose a target to attack.");
}

async function animateMove(unit, path) {
  if (path.length < 2) return;
  state.busy = true; sfx.move();
  for (let i = 1; i < path.length; i++) {
    const from = tileCenter(path[i - 1].x, path[i - 1].y);
    const to = tileCenter(path[i].x, path[i].y);
    const start = performance.now();
    while (performance.now() - start < 150) {
      const t = (performance.now() - start) / 150;
      state.anim = { unit, x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
      await sleep(16);
    }
  }
  state.anim = null;
  unit.x = path[path.length - 1].x;
  unit.y = path[path.length - 1].y;
  unit.movedTiles = path.length - 1;
  state.busy = false;
}

// ---------- combat resolution ----------
async function strike(attacker, defender, opts = {}) {
  const f = forecast(state.map, state.units, attacker, defender, opts);
  const aC = tileCenter(attacker.x, attacker.y), dC = tileCenter(defender.x, defender.y);
  const ranged = dist(attacker, defender) > 1;
  if (ranged) {
    const kind = attacker.cls === "mage" ? "fire" : attacker.cls === "archer" ? "arrow" : "bolt";
    if (kind === "fire") sfx.fire(); else sfx.swing();
    await new Promise(res => fx.projectile(aC, dC, kind, res));
  } else {
    sfx.swing();
    state.anim = { unit: attacker, x: aC.x + (dC.x - aC.x) * 0.35, y: aC.y + (dC.y - aC.y) * 0.35 };
    await sleep(170); state.anim = null;
  }
  if (Math.random() * 100 < f.hit) {
    defender.hp -= f.dmg; defender.flash = 1;
    fx.burst(dC.x, dC.y, "#e8dcc4", 14);
    fx.text(dC.x, dC.y - 46, `-${f.dmg}`, "#ffd76a", f.lethal);
    if (f.lethal) fx.shake = 7;
    sfx.hit();
    logLine(`${attacker.name} hits ${defender.name} for ${f.dmg}.`);
    if (defender.hp <= 0) await killUnit(defender, attacker);
  } else {
    fx.text(dC.x, dC.y - 46, missReason(state.map, defender), "#bcd6f2");
    sfx.miss();
    logLine(`${attacker.name} misses ${defender.name} (${f.hit}% to hit).`);
  }
  await sleep(420);
  return f;
}
async function killUnit(unit, killer) {
  unit.dead = true; unit.hp = 0;
  const c = tileCenter(unit.x, unit.y);
  fx.burst(c.x, c.y, unit.side === "player" ? "#7db3e8" : "#e88a7a", 26);
  fx.text(c.x, c.y - 58, `${unit.name} falls!`, "#ffffff", true);
  sfx.death();
  if (unit.side === "enemy") state.stats.kills++; else state.stats.lost++;
  logLine(`${unit.name} has fallen.`);
  await sleep(450);
}
async function resolveAttack(attacker, defender, opts = {}) {
  state.busy = true;
  const f = await strike(attacker, defender, opts);
  if (!defender.dead && f.counter && !attacker.dead && !maybeEnd()) {
    logLine(`${defender.name} counterattacks!`);
    await strike(defender, attacker);
  }
  attacker.acted = true;
  state.busy = false;
  if (!maybeEnd() && state.phase === "player") afterPlayerAction();
}
async function doAbility(unit, target) {
  state.busy = true;
  const uC = tileCenter(unit.x, unit.y), tC = tileCenter(target.x, target.y);
  if (unit.cls === "cleric") {
    sfx.heal();
    await new Promise(res => fx.projectile(uC, tC, "heal", res));
    const amount = Math.min(12, target.maxHp - target.hp);
    target.hp += amount;
    fx.text(tC.x, tC.y - 46, `+${amount} HP`, "#9fe8a8", true);
    fx.burst(tC.x, tC.y, "#9fe8a8", 18);
    logLine(`${unit.name} heals ${target.name} for ${amount}.`);
    await sleep(420);
  } else if (unit.cls === "mage") {
    sfx.fire();
    await new Promise(res => fx.projectile(uC, tC, "fire", res));
    fx.shake = 6;
    fx.burst(tC.x, tC.y, "#f2762e", 34);
    const victims = state.units.filter(u => !u.dead && u.side === "enemy" &&
      Math.abs(u.x - target.x) <= 1 && Math.abs(u.y - target.y) <= 1);
    for (const v of victims) {
      const f = forecast(state.map, state.units, unit, v);
      const dmg = v === target ? f.dmg : Math.max(1, Math.ceil(f.dmg / 2));
      if (Math.random() * 100 < f.hit) {
        v.hp -= dmg; v.flash = 1;
        const vc = tileCenter(v.x, v.y);
        fx.text(vc.x, vc.y - 46, `-${dmg}`, "#ffb26a", v === target);
        logLine(`Fireball burns ${v.name} for ${dmg}.`);
        if (v.hp <= 0) await killUnit(v, unit);
      } else {
        const vc = tileCenter(v.x, v.y);
        fx.text(vc.x, vc.y - 46, missReason(state.map, v), "#bcd6f2");
      }
    }
    await sleep(460);
  } else if (unit.cls === "archer") {
    const victims = state.units.filter(u => !u.dead && u.side === "enemy" &&
      (u === target || dist(u, target) === 1));
    for (const v of victims) {
      const f = forecast(state.map, state.units, unit, v);
      const vc = tileCenter(v.x, v.y);
      sfx.swing();
      await new Promise(res => fx.projectile(uC, vc, "arrow", res));
      if (Math.random() * 100 < f.hit) {
        const dmg = v === target ? f.dmg : Math.max(1, Math.ceil(f.dmg / 2));
        v.hp -= dmg; v.flash = 1;
        fx.text(vc.x, vc.y - 46, `-${dmg}`, "#ffd76a");
        logLine(`Volley strikes ${v.name} for ${dmg}.`);
        if (v.hp <= 0) await killUnit(v, unit);
      } else fx.text(vc.x, vc.y - 46, missReason(state.map, v), "#bcd6f2");
    }
    await sleep(320);
  } else if (unit.cls === "spearman") {
    // Shove: strike, then push the target one tile away from Pell.
    // Into a wall, river or another unit it crashes for +4 instead;
    // onto an ember vent or off a fort, positioning does the rest.
    const f = forecast(state.map, state.units, unit, target);
    sfx.swing();
    state.anim = { unit, x: uC.x + (tC.x - uC.x) * 0.35, y: uC.y + (tC.y - uC.y) * 0.35 };
    await sleep(170); state.anim = null;
    if (Math.random() * 100 < f.hit) {
      const dx = Math.sign(target.x - unit.x), dy = Math.sign(target.y - unit.y);
      const nx = target.x + dx, ny = target.y + dy;
      const dest = terrainAt(state.map, nx, ny);
      const blocked = !dest || !dest.passable || unitAt(state.units, nx, ny);
      const dmg = f.dmg + (blocked ? 4 : 0);
      target.hp -= dmg; target.flash = 1;
      fx.burst(tC.x, tC.y, "#e8dcc4", 14);
      fx.text(tC.x, tC.y - 52, blocked ? `CRASH -${dmg}` : `Shoved! -${dmg}`,
        "#ffd76a", true);
      logLine(blocked
        ? `${unit.name} shoves ${target.name} into the ${dest ? dest.name.toLowerCase() : "edge"} for ${dmg}.`
        : `${unit.name} shoves ${target.name} back for ${dmg}.`);
      sfx.hit();
      if (target.hp <= 0) await killUnit(target, unit);
      else if (!blocked) {
        const from = tileCenter(target.x, target.y), to = tileCenter(nx, ny);
        const start = performance.now();
        while (performance.now() - start < 220) {
          const t = (performance.now() - start) / 220;
          state.anim = { unit: target, x: from.x + (to.x - from.x) * t,
                         y: from.y + (to.y - from.y) * t };
          await sleep(16);
        }
        state.anim = null; target.x = nx; target.y = ny;
        if (state.map.rows[ny][nx] === "E")
          fx.text(to.x, to.y - 52, "Onto the vent!", "#ffb26a", true);
      }
    } else {
      fx.text(tC.x, tC.y - 46, missReason(state.map, target), "#bcd6f2");
      sfx.miss();
      logLine(`${unit.name}'s shove misses ${target.name}.`);
    }
    await sleep(420);
  } else if (unit.cls === "cavalry") {
    await resolveAttack(unit, target, { charge: unit.movedTiles >= 3 });
    return; // resolveAttack finishes the turn bookkeeping
  }
  unit.acted = true;
  state.busy = false;
  if (!maybeEnd() && state.phase === "player") afterPlayerAction();
}
async function doShieldWall(unit) {
  state.busy = true;
  const amount = Math.min(8, unit.maxHp - unit.hp);
  unit.hp += amount;
  const c = tileCenter(unit.x, unit.y);
  fx.text(c.x, c.y - 46, `Shield Wall +${amount} HP`, "#9fd0e8", true);
  fx.burst(c.x, c.y, "#9fd0e8", 16);
  sfx.heal();
  logLine(`${unit.name} raises a shield wall and recovers ${amount} HP.`);
  await sleep(500);
  unit.acted = true; state.busy = false;
  if (!maybeEnd()) afterPlayerAction();
}
function afterPlayerAction() {
  deselect();
  const ready = state.units.filter(u => !u.dead && u.side === "player" && !u.acted);
  if (!ready.length && state.phase === "player" && state.mode !== "overlay")
    endPlayerPhase();
  else if (ready.length) state.focusUnit = ready[0];
}

// Overwatch: a ranged hero who waited shoots the first enemy that
// ends its move in range, once, before that enemy can act.
async function overwatchShots(mover) {
  for (const w of state.units.filter(u => !u.dead && u.side === "player" && u.overwatch)) {
    if (mover.dead) return;
    if (!inRange(state.map, w, mover)) continue;
    w.overwatch = false;
    const c = tileCenter(w.x, w.y);
    fx.text(c.x, c.y - 54, "◎ Overwatch!", "#f0c75e", true);
    logLine(`${w.name} fires from overwatch at ${mover.name}!`);
    await sleep(320);
    await strike(w, mover);
    if (maybeEnd()) return;
  }
}
async function applyVents(side) {
  for (const b of ventDamage(state.map, state.units, side)) {
    const c = tileCenter(b.unit.x, b.unit.y);
    fx.text(c.x, c.y - 46, `Vent -${b.amount}`, "#ffb26a", true);
    fx.burst(c.x, c.y, "#f2762e", 16);
    logLine(`The ember vent burns ${b.unit.name} for ${b.amount}.`);
    if (b.unit.hp <= 0) await killUnit(b.unit, null);
  }
}

// ---------- phases ----------
async function endPlayerPhase() {
  if (state.phase !== "player" || state.busy) return;
  deselect();
  state.phase = "enemy"; state.busy = true;
  showBanner("Enemy Phase", "", "#e88a7a", 1000); sfx.turn();
  await sleep(1050);
  startPhase(state.units, "enemy");
  await applyVents("enemy");
  if (maybeEnd()) { state.busy = false; return; }
  for (const h of fortHealing(state.map, state.units, "enemy")) {
    const c = tileCenter(h.unit.x, h.unit.y);
    fx.text(c.x, c.y - 46, `Fort +${h.amount}`, "#9fe8a8");
  }
  for (const unit of state.units.filter(u => !u.dead && u.side === "enemy")) {
    if (state.mode === "overlay") break;
    state.focusUnit = unit;
    const plan = planEnemyAction(state.map, state.units, unit);
    if (plan.moveTo && (plan.moveTo.x !== unit.x || plan.moveTo.y !== unit.y)) {
      const range = moveRange(state.map, state.units, unit);
      await animateMove(unit, pathTo(range, plan.moveTo.x, plan.moveTo.y));
      await sleep(160);
      await overwatchShots(unit);
      if (state.mode === "overlay" || unit.dead) { unit.acted = true; continue; }
    }
    if (plan.heal && !plan.heal.dead) {
      state.selected = unit;
      await doAbility(unit, plan.heal);
    } else if (plan.target && !plan.target.dead) {
      await strike(unit, plan.target,
        { charge: unit.cls === "cavalry" && unit.movedTiles >= 3 });
      const target = plan.target;
      if (!target.dead && !unit.dead && inRange(state.map, target, unit) &&
          target.cls !== "cleric")
        await strike(target, unit);
      unit.acted = true;
      if (maybeEnd()) break;
    } else unit.acted = true;
    await sleep(220);
  }
  state.busy = false;
  if (state.mode === "overlay") return;
  if (maybeEnd()) return;
  state.turn++; state.stats.turns = state.turn;
  state.phase = "player";
  startPhase(state.units, "player");
  for (const u of state.units) u.overwatch = false;
  await applyVents("player");
  if (maybeEnd()) return;
  const rein = state.map.reinforcements;
  if (rein && state.turn === rein.turn && !state._reinforced) {
    state._reinforced = true;
    for (const [cls, name, x, y] of rein.units)
      if (!unitAt(state.units, x, y)) {
        const u = makeUnit(cls, "enemy", name, x, y);
        state.units.push(u);
        const c = tileCenter(x, y);
        fx.burst(c.x, c.y, "#e88a7a", 22);
        fx.text(c.x, c.y - 54, `${name} arrives!`, "#e88a7a", true);
      }
    showBanner("Reinforcements!", "Vess's riders have arrived — turn 3", "#e88a7a", 1600);
    logLine("Enemy reinforcements arrive at the gate!");
    await sleep(900);
  }
  for (const h of fortHealing(state.map, state.units, "player")) {
    const c = tileCenter(h.unit.x, h.unit.y);
    fx.text(c.x, c.y - 46, `Fort +${h.amount}`, "#9fe8a8");
    logLine(`${h.unit.name} rests in the fort (+${h.amount} HP).`);
  }
  showBanner("Player Phase", `Turn ${state.turn} — ${state.map.objective}`, "#9fd08a");
  sfx.turn();
  const ready = state.units.find(u => !u.dead && u.side === "player");
  if (ready) state.focusUnit = ready;
}

// ---------- input ----------
async function onTileClick(tile) {
  if (state.busy || state.phase !== "player") return;
  state.cursor = tile;
  const clicked = unitAt(state.units, tile.x, tile.y);
  if (clicked) state.focusUnit = clicked;

  if (state.mode === "idle") {
    if (clicked && clicked.side === "player" && !clicked.acted) selectUnit(clicked);
    return;
  }
  if (state.mode === "move") {
    const unit = state.selected;
    if (clicked === unit) { openMenu(unit); return; }
    if (clicked && clicked.side === "player" && !clicked.acted) { selectUnit(clicked); return; }
    if (state.range.has(key(tile.x, tile.y))) {
      const path = pathTo(state.range, tile.x, tile.y);
      state.range = null; state.attackSet = new Set();
      await animateMove(unit, path);
      if (!maybeEnd()) openMenu(unit);
      return;
    }
    deselect();
    return;
  }
  if (state.mode === "target") {
    const unit = state.selected;
    const targets = targetsFor(unit, state.pendingAction);
    if (clicked && targets.includes(clicked)) {
      if (state.pendingAction === "ability" && unit.cls !== "cavalry") {
        state.mode = "idle"; state.attackSet = new Set();
        await doAbility(unit, clicked);
      } else {
        state.preview = forecast(state.map, state.units, unit, clicked,
          { charge: unit.cls === "cavalry" && state.pendingAction === "ability" &&
                    unit.movedTiles >= 3 });
        state.previewTarget = clicked;
        state.mode = "preview";
        sfx.select();
      }
      return;
    }
    state.mode = "menu"; state.attackSet = new Set();
    return;
  }
  if (state.mode === "preview") {
    if (clicked === state.previewTarget) {
      const unit = state.selected, target = state.previewTarget;
      const charge = unit.cls === "cavalry" && state.pendingAction === "ability" &&
        unit.movedTiles >= 3;
      state.mode = "idle"; state.preview = null; state.attackSet = new Set();
      await resolveAttack(unit, target, { charge });
      return;
    }
    state.mode = "target"; state.preview = null;
  }
}
function onClick(pos) {
  if (state.overlay) { const next = state.overlay.next; state.overlay = null; next(); return; }
  if (inRect(pos, endTurnButton())) { endPlayerPhase(); return; }
  if (state.mode === "menu" && !state.busy) {
    for (const b of menuButtons(state)) {
      if (inRect(pos, b)) {
        if (b.label.includes("Attack")) beginTargeting("attack");
        else if (b.label.includes("Overwatch")) {
          state.selected.overwatch = true;
          state.selected.acted = true;
          logLine(`${state.selected.name} sets overwatch ◎ — first enemy to move into range gets shot.`);
          afterPlayerAction();
        } else if (b.label.includes("Wait")) {
          state.selected.acted = true;
          logLine(`${state.selected.name} waits.`);
          afterPlayerAction();
        } else beginTargeting("ability");
        return;
      }
    }
  }
  const tile = tileAtPos(pos);
  if (tile) onTileClick(tile);
}
function onHover(pos) {
  state.hoverTile = tileAtPos(pos);
  state.hoverButton = null;
  if (state.mode === "menu")
    for (const b of menuButtons(state))
      if (inRect(pos, b)) state.hoverButton = b.label;
  if (state.hoverTile && !state.selected) {
    const u = unitAt(state.units, state.hoverTile.x, state.hoverTile.y);
    if (u) state.focusUnit = u;
  }
}
function onKey(k) {
  if (state.overlay) {
    if (k === "Enter" || k === " ") { const n = state.overlay.next; state.overlay = null; n(); }
    return;
  }
  const c = state.cursor;
  if (k === "ArrowLeft") c.x = Math.max(0, c.x - 1);
  else if (k === "ArrowRight") c.x = Math.min(10, c.x + 1);
  else if (k === "ArrowUp") c.y = Math.max(0, c.y - 1);
  else if (k === "ArrowDown") c.y = Math.min(7, c.y + 1);
  else if (k === "d" || k === "D") {
    state.danger = !state.danger;
    logLine(state.danger ? "Danger zone on: purple tiles are enemy reach." : "Danger zone off.");
  }
  else if (k === "Enter" || k === " ") onTileClick({ ...c });
  else if (k === "Escape") {
    if (state.mode === "preview") { state.mode = "target"; state.preview = null; }
    else if (state.mode === "target") { state.mode = "menu"; state.attackSet = new Set(); }
    else if (state.mode === "menu" && preMovePos && state.selected) {
      state.selected.x = preMovePos.x; state.selected.y = preMovePos.y;
      selectUnit(state.selected);
    } else deselect();
  }
  else if (k === "e" || k === "E") endPlayerPhase();
  else if (k === "m" || k === "M") logLine(sfx.toggleMute() ? "Sound off." : "Sound on.");
  else if (k === "Tab") {
    const ready = state.units.filter(u => !u.dead && u.side === "player" && !u.acted);
    if (ready.length) {
      const next = ready[(ready.indexOf(state.selected) + 1) % ready.length];
      state.cursor = { x: next.x, y: next.y };
      if (state.mode === "idle" || state.mode === "move") selectUnit(next);
    }
  }
  const u = unitAt(state.units, c.x, c.y);
  if (u && !state.selected) state.focusUnit = u;
}

// ---------- rendering ----------
function draw(now) {
  ctx.save();
  if (fx.shake > 0)
    ctx.translate((Math.random() - .5) * fx.shake, (Math.random() - .5) * fx.shake);
  ctx.fillStyle = "#1d1712"; ctx.fillRect(-12, -12, LAYOUT.W + 24, LAYOUT.H + 24);
  const { boardX: bx, boardY: by, tile } = LAYOUT;
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 11; x++)
      drawTile(ctx, state.map.rows[y][x], bx + x * tile, by + y * tile, tile, x, y, now);

  // danger zone: every tile an enemy can strike next phase (D toggles)
  if (state.danger && state.phase === "player") {
    const sig = state.units.map(u => `${u.x},${u.y},${u.dead ? 1 : 0}`).join(";");
    if (state._dangerSig !== sig) {
      state._dangerSig = sig; state._dangerSet = new Set();
      for (const e of state.units.filter(u => !u.dead && u.side === "enemy")) {
        for (const t of moveRange(state.map, state.units, e).values())
          for (const a of attackTiles(state.map, e, t.x, t.y))
            state._dangerSet.add(key(a.x, a.y));
      }
    }
    ctx.fillStyle = "rgba(150,60,200,.34)";
    for (const k of state._dangerSet) {
      const [x, y] = k.split(",").map(Number);
      ctx.fillRect(bx + x * tile + 2, by + y * tile + 2, tile - 4, tile - 4);
    }
  }
  // Range overlays: saturated blue = can move there, red = can strike
  // there. Bright rims and centre marks keep them unmistakable over any
  // terrain colour while the board underneath stays readable.
  const rangeTile = (x, y, fill, rim, mark) => {
    const px = bx + x * tile, py = by + y * tile;
    ctx.fillStyle = fill;
    ctx.fillRect(px + 2, py + 2, tile - 4, tile - 4);
    ctx.strokeStyle = rim; ctx.lineWidth = 2.4;
    ctx.strokeRect(px + 3, py + 3, tile - 6, tile - 6);
    ctx.fillStyle = rim;
    if (mark === "dot") {
      ctx.beginPath(); ctx.arc(px + tile / 2, py + tile / 2, 5, 0, 7); ctx.fill();
    } else {
      ctx.font = "bold 20px Georgia, serif"; ctx.textAlign = "center";
      ctx.fillText("✕", px + tile / 2, py + tile / 2 + 7);
    }
  };
  if (state.mode === "move" && state.range) {
    for (const k of state.attackSet) {
      const [x, y] = k.split(",").map(Number);
      if (!state.range.has(k))
        rangeTile(x, y, "rgba(225,45,35,.52)", "rgba(255,120,100,.95)", "x");
    }
    for (const t of state.range.values())
      rangeTile(t.x, t.y, "rgba(35,105,235,.55)", "rgba(150,205,255,.95)", "dot");
    // path preview: a chevron trail to the hovered tile
    const h = state.hoverTile;
    if (h && state.range.has(key(h.x, h.y))) {
      const path = pathTo(state.range, h.x, h.y);
      ctx.strokeStyle = "#ffe9a8"; ctx.lineWidth = 5; ctx.lineCap = "round";
      ctx.beginPath();
      path.forEach((p, i) => {
        const c = tileCenter(p.x, p.y);
        if (i === 0) ctx.moveTo(c.x, c.y); else ctx.lineTo(c.x, c.y);
      });
      ctx.stroke();
      const end = tileCenter(h.x, h.y);
      ctx.fillStyle = "#ffe9a8";
      ctx.beginPath(); ctx.arc(end.x, end.y, 10, 0, 7); ctx.fill();
      ctx.strokeStyle = "#7a4a21"; ctx.lineWidth = 2.4; ctx.stroke();
    }
  }
  if ((state.mode === "target" || state.mode === "preview") && state.selected) {
    for (const k of state.attackSet) {
      const [x, y] = k.split(",").map(Number);
      rangeTile(x, y, "rgba(225,45,35,.52)", "rgba(255,120,100,.95)", "x");
    }
    // AoE footprint for fireball / volley hover
    const unit = state.selected, h = state.hoverTile;
    if (h && state.pendingAction === "ability" && (unit.cls === "mage" || unit.cls === "archer")) {
      ctx.fillStyle = "rgba(242,120,40,.55)";
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (unit.cls === "archer" && Math.abs(dx) + Math.abs(dy) > 1) continue;
        const x = h.x + dx, y = h.y + dy;
        if (x >= 0 && x < 11 && y >= 0 && y < 8)
          ctx.fillRect(bx + x * tile + 2, by + y * tile + 2, tile - 4, tile - 4);
      }
    }
    // target rings
    for (const t of targetsFor(unit, state.pendingAction)) {
      const c = tileCenter(t.x, t.y);
      ctx.strokeStyle = state.previewTarget === t && state.mode === "preview"
        ? "#ffd76a" : "#ff6a55";
      ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.arc(c.x, c.y, tile * 0.44, 0, 7); ctx.stroke();
    }
  }
  // cursor + hover
  ctx.strokeStyle = "rgba(255,240,190,.95)"; ctx.lineWidth = 2.6;
  ctx.strokeRect(bx + state.cursor.x * tile + 3, by + state.cursor.y * tile + 3, tile - 6, tile - 6);
  if (state.selected && !state.selected.dead) {
    const c = tileCenter(state.selected.x, state.selected.y);
    ctx.strokeStyle = "#ffd76a"; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(c.x, c.y, tile * 0.47, 0, 7); ctx.stroke();
  }
  // units
  const sorted = [...state.units].filter(u => !u.dead).sort((a, b) => a.y - b.y);
  for (const u of sorted) {
    u.flash = Math.max(0, u.flash - 0.045);
    const c = state.anim && state.anim.unit === u
      ? { x: state.anim.x, y: state.anim.y } : tileCenter(u.x, u.y);
    drawUnit(ctx, u, c.x, c.y, tile, now);
  }
  // enemy intent: a red ! means it can reach a hero next phase
  for (const e of state.units.filter(u => !u.dead && u.side === "enemy")) {
    const reach = CLASSES[e.cls].move + CLASSES[e.cls].range[1];
    const threatens = state.units.some(u => !u.dead && u.side === "player" && dist(e, u) <= reach);
    if (!threatens) continue;
    const c = tileCenter(e.x, e.y);
    ctx.fillStyle = "#d64533";
    ctx.beginPath(); ctx.arc(c.x + tile * 0.40, c.y - tile * 0.40, 11, 0, 7); ctx.fill();
    ctx.strokeStyle = "#fff8e6"; ctx.lineWidth = 2; ctx.stroke();
    ctx.font = "bold 16px Georgia, serif"; ctx.fillStyle = "#fff";
    ctx.textAlign = "center"; ctx.fillText("!", c.x + tile * 0.40, c.y - tile * 0.40 + 6);
  }
  fx.update(now);
  fx.draw(ctx, now);
  ctx.restore();

  drawTopBar(ctx, state);
  drawSidePanel(ctx, state);
  // bottom hint
  ctx.font = "15px Georgia, serif"; ctx.fillStyle = "#a8977a"; ctx.textAlign = "left";
  ctx.fillText(state.phase === "player"
    ? "Move on blue, strike in red. Flank, shove, set overwatch ◎ — terrain is cover, use it."
    : "Enemy phase — watch their plan unfold.",
    24, 700);
  if (state.banner && now < state.banner.until)
    drawBanner(ctx, state.banner.str, state.banner.sub, state.banner.color);
  drawOverlay(ctx, state);
  requestAnimationFrame(draw);
}

// ---------- demo states for screenshots ----------
function setupShot(kind) {
  loadMap(kind === "victory" ? 3 : 0);
  const P = Object.fromEntries(state.units.filter(u => u.side === "player").map(u => [u.cls, u]));
  const E = state.units.filter(u => u.side === "enemy");
  if (kind === "battle") {
    Object.assign(P.knight, { x: 6, y: 3, hp: 27 });
    Object.assign(P.archer, { x: 4, y: 2, hp: 22 });
    Object.assign(P.mage, { x: 3, y: 5 });
    Object.assign(P.cavalry, { x: 4, y: 6 });
    Object.assign(P.cleric, { x: 3, y: 3 });
    Object.assign(P.spearman, { x: 5, y: 4 });
    Object.assign(E[0], { x: 8, y: 3, hp: 24 });
    Object.assign(E[1], { x: 8, y: 2 });
    state.turn = 3;
    P.archer.acted = true; P.archer.overwatch = true; P.cleric.acted = true;
    state.log = ["Bram holds the bridge.", "Wren takes the hill — +1 bow range.",
                 "Hexer is watching Odile. Guard her!"];
    selectUnit(P.knight);
    state.hoverTile = { x: 7, y: 3 };
    state.cursor = { x: 6, y: 3 };
    const bc = tileCenter(8, 3);
    fx.text(bc.x, bc.y - 52, "-7", "#ffd76a", true);
    fx.burst(bc.x, bc.y - 10, "#ffd76a", 16);
  } else if (kind === "preview") {
    Object.assign(P.archer, { x: 3, y: 1 }); // hilltop aim
    Object.assign(P.knight, { x: 5, y: 3, hp: 27 });
    Object.assign(P.cleric, { x: 4, y: 3 });
    Object.assign(P.mage, { x: 2, y: 5 });
    Object.assign(P.cavalry, { x: 4, y: 6 });
    Object.assign(E[0], { x: 7, y: 3, hp: 24 });
    Object.assign(E[1], { x: 4, y: 2 }); // forest cover
    state.turn = 4;
    state.log = ["Wren lines up the shot from the hill."];
    state.selected = P.archer; state.focusUnit = P.archer;
    state.pendingAction = "attack";
    state.attackSet = new Set(attackTiles(state.map, P.archer).map(t => key(t.x, t.y)));
    state.preview = forecast(state.map, state.units, P.archer, E[1]);
    state.previewTarget = E[1];
    state.mode = "preview";
    state.hoverTile = { x: 4, y: 2 }; state.cursor = { x: 4, y: 2 };
  } else if (kind === "ability") {
    loadMap(3); // the Cinder Gate: ember vents, the fort, Warlord Vess
    const P2 = Object.fromEntries(state.units.filter(u => u.side === "player").map(u => [u.cls, u]));
    const E2 = state.units.filter(u => u.side === "enemy");
    Object.assign(P2.mage, { x: 5, y: 3 });
    Object.assign(P2.knight, { x: 4, y: 4, hp: 29 });
    Object.assign(P2.archer, { x: 3, y: 2 });
    Object.assign(P2.cleric, { x: 4, y: 5 });
    Object.assign(P2.cavalry, { x: 3, y: 6 });
    Object.assign(P2.spearman, { x: 6, y: 4 });
    Object.assign(E2[0], { x: 7, y: 3, hp: 41 }); // Vess
    Object.assign(E2[3], { x: 7, y: 4 });          // Ember Witch
    Object.assign(E2[4], { x: 8, y: 3 });          // Acolyte
    state.turn = 5;
    state.log = ["Odile gathers ember-light…", "Vess and his guard in the blast. Cast it!"];
    state.selected = P2.mage; state.focusUnit = P2.mage;
    state.pendingAction = "ability";
    state.attackSet = new Set(attackTiles(state.map, P2.mage).map(t => key(t.x, t.y)));
    state.mode = "target";
    state.hoverTile = { x: 7, y: 3 }; state.cursor = { x: 7, y: 3 };
    const c = tileCenter(7, 3);
    fx.burst(c.x, c.y - 20, "#f2762e", 30);
    fx.text(c.x, c.y - 62, "Fireball 3×3!", "#ffb26a", true);
  } else if (kind === "victory") {
    state.stats = { kills: 23, lost: 1, turns: 9 };
    state.turn = 9;
    for (const e of E) e.dead = true;
    Object.assign(P.knight, { x: 7, y: 2, hp: 18 });
    Object.assign(P.archer, { x: 5, y: 3 });
    Object.assign(P.cleric, { x: 6, y: 3 });
    endOverlay("victory");
  }
}

loadMap(0, false);
const shot = new URLSearchParams(location.search).get("shot");
if (shot) setupShot(shot); else showTitle();
attachInput(canvas, { onClick, onHover, onKey });
requestAnimationFrame(draw);
