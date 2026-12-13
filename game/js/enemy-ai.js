// Enemy AI: focus the weak, use cover, healers mend, the hurt fall back.
import { moveRange, inRange, dist, key } from "./move-ranges.js";
import { forecast } from "./damage-preview.js";
import { terrainAt } from "./board-terrain.js";

// Plan one enemy unit's action: { moveTo:{x,y}, target:unit|null, heal:unit|null }
export function planEnemyAction(map, units, unit) {
  const range = moveRange(map, units, unit);
  const foes = units.filter(u => !u.dead && u.side === "player");
  const allies = units.filter(u => !u.dead && u.side === "enemy");

  if (unit.cls === "cleric") {
    const hurt = allies.filter(a => a.hp < a.maxHp * 0.75)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (hurt) {
      let best = null;
      for (const tile of range.values()) {
        const d = Math.abs(hurt.x - tile.x) + Math.abs(hurt.y - tile.y);
        if (d >= 1 && d <= 2 && (!best || tile.cost < best.cost)) best = tile;
      }
      if (best) return { moveTo: best, target: null, heal: hurt };
    }
  }

  // Best attack: expected damage + kill bonus - counter risk + cover bonus.
  let best = null;
  for (const tile of range.values()) {
    const ghost = { ...unit, x: tile.x, y: tile.y };
    for (const foe of foes) {
      if (!inRange(map, ghost, foe, tile.x, tile.y)) continue;
      const moved = tile.cost;
      const f = forecast(map, units, ghost, foe,
        { charge: unit.cls === "cavalry" && moved >= 3 });
      let score = f.dmg * f.hit / 100;
      if (f.lethal) score += 30;
      if (foe.cls === "cleric" || foe.cls === "mage") score += 5; // focus fragile
      if (f.counter) score -= f.counter.dmg * f.counter.hit / 160;
      const t = terrainAt(map, tile.x, tile.y);
      score += t.defense * 1.5 + t.avoid / 25;
      if (!best || score > best.score) best = { score, moveTo: tile, target: foe, heal: null };
    }
  }
  if (best && best.score > 1.5) return best;

  // Hurt and no good shot: fall back toward a fort / away from foes.
  const hurtBad = unit.hp < unit.maxHp * 0.32;
  let bestTile = { x: unit.x, y: unit.y, cost: 0 }, bestScore = -1e9;
  for (const tile of range.values()) {
    const nearest = Math.min(...foes.map(f => Math.abs(f.x - tile.x) + Math.abs(f.y - tile.y)));
    const t = terrainAt(map, tile.x, tile.y);
    let score = hurtBad
      ? nearest * 2 + (map.rows[tile.y][tile.x] === "#" ? 25 : 0) + t.defense * 2
      : -nearest * 2 + t.defense * 1.5 + t.avoid / 20;
    if (score > bestScore) { bestScore = score; bestTile = tile; }
  }
  return { moveTo: bestTile, target: null, heal: null };
}

export function describeThreat(map, units) {
  const alive = units.filter(u => !u.dead && u.side === "enemy").length;
  return alive === 1 ? "One enemy remains." : `${alive} enemies remain.`;
}
