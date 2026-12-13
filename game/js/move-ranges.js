// Movement ranges (Dijkstra over terrain costs) and attack-range tiles.
import { terrainAt } from "./board-terrain.js";
import { CLASSES } from "./unit-classes.js";

export const key = (x, y) => x + "," + y;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function unitAt(units, x, y) {
  return units.find(u => !u.dead && u.x === x && u.y === y) || null;
}

// Tiles `unit` can end its move on, with cheapest cost + path parent.
export function moveRange(map, units, unit) {
  const budget = CLASSES[unit.cls].move;
  const best = new Map([[key(unit.x, unit.y), { x: unit.x, y: unit.y, cost: 0, from: null }]]);
  const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    if (cur.cost > best.get(key(cur.x, cur.y)).cost) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      const t = terrainAt(map, nx, ny);
      if (!t || !t.passable) continue;
      const occ = unitAt(units, nx, ny);
      if (occ && occ.side !== unit.side) continue; // cannot pass enemies
      const cost = cur.cost + t.moveCost;
      if (cost > budget) continue;
      const k = key(nx, ny);
      if (!best.has(k) || cost < best.get(k).cost) {
        best.set(k, { x: nx, y: ny, cost, from: key(cur.x, cur.y) });
        queue.push({ x: nx, y: ny, cost });
      }
    }
  }
  // Cannot end on an occupied tile (except own start).
  for (const [k, tile] of best) {
    const occ = unitAt(units, tile.x, tile.y);
    if (occ && occ !== unit) best.delete(k);
  }
  return best;
}

export function pathTo(range, x, y) {
  const path = [];
  let k = key(x, y);
  while (k && range.has(k)) {
    const t = range.get(k);
    path.unshift({ x: t.x, y: t.y });
    k = t.from;
  }
  return path;
}

// Attack range from a tile, hill extends bows by 1.
export function rangeBand(unit, map, fromX = unit.x, fromY = unit.y) {
  let [lo, hi] = CLASSES[unit.cls].range;
  const t = terrainAt(map, fromX, fromY);
  if (unit.cls === "archer" && t && map.rows[fromY][fromX] === "H") hi += 1;
  return [lo, hi];
}

export function attackTiles(map, unit, fromX = unit.x, fromY = unit.y) {
  const [lo, hi] = rangeBand(unit, map, fromX, fromY);
  const tiles = [];
  for (let y = 0; y < map.rows.length; y++)
    for (let x = 0; x < map.rows[0].length; x++) {
      const d = Math.abs(x - fromX) + Math.abs(y - fromY);
      if (d >= lo && d <= hi) tiles.push({ x, y });
    }
  return tiles;
}

export function inRange(map, attacker, defender, fromX = attacker.x, fromY = attacker.y) {
  const [lo, hi] = rangeBand(attacker, map, fromX, fromY);
  const d = Math.abs(defender.x - fromX) + Math.abs(defender.y - fromY);
  return d >= lo && d <= hi;
}
