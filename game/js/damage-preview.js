// Damage preview: one honest calculation shared by UI, AI and resolution.
import { terrainAt } from "./board-terrain.js";
import { CLASSES } from "./unit-classes.js";
import { inRange, dist } from "./move-ranges.js";

export function guardBonus(units, defender) {
  // A friendly knight standing adjacent shields the defender.
  const guarded = units.some(u => !u.dead && u !== defender &&
    u.side === defender.side && u.cls === "knight" && dist(u, defender) === 1);
  return guarded ? 3 : 0;
}

export function forecast(map, units, attacker, defender, opts = {}) {
  const aTile = map.rows[attacker.y][attacker.x];
  const dTile = map.rows[defender.y][defender.x];
  const dTerr = terrainAt(map, defender.x, defender.y);
  const reasons = [];
  // Flanking: an ally of the attacker already beside the defender pins it,
  // so positioning a second unit next to a target is worth real numbers.
  const flanked = units.some(u => !u.dead && u !== attacker &&
    u.side === attacker.side && dist(u, defender) === 1);
  let hit = 88;
  if (flanked) { hit += 10; reasons.push("flanked by your ally +10% hit, +2 dmg"); }
  if (aTile === "H") { hit += 10; reasons.push("hilltop aim +10%"); }
  if (dTerr.avoid) {
    hit -= dTerr.avoid;
    reasons.push(`${dTerr.name.toLowerCase()} cover -${dTerr.avoid}%`);
  }
  hit = Math.max(35, Math.min(98, hit));

  let dmg = attacker.atk - defender.def - dTerr.defense + (flanked ? 2 : 0);
  if (dTerr.defense) reasons.push(`${dTerr.name.toLowerCase()} +${dTerr.defense} def`);
  const guard = guardBonus(units, defender);
  if (guard) { dmg -= guard; reasons.push("knight's guard -3"); }
  if (opts.charge) { dmg += 4; reasons.push("charge +4"); }
  dmg = Math.max(1, dmg);

  let counter = null;
  if (defender.hp > dmg && inRange(map, defender, attacker)) {
    const aTerr = terrainAt(map, attacker.x, attacker.y);
    let cHit = 88 - aTerr.avoid + (dTile === "H" ? 10 : 0);
    cHit = Math.max(35, Math.min(98, cHit));
    const cGuard = guardBonus(units, attacker);
    const cDmg = Math.max(1, defender.atk - attacker.def - aTerr.defense - cGuard);
    counter = { hit: cHit, dmg: cDmg };
  }
  return {
    hit, dmg, counter, reasons,
    lethal: dmg >= defender.hp,
    attackerName: attacker.name, defenderName: defender.name,
    attackerCls: CLASSES[attacker.cls].name, defenderCls: CLASSES[defender.cls].name,
    defenderHp: defender.hp, defenderMaxHp: defender.maxHp,
    defenderHpAfter: Math.max(0, defender.hp - dmg),
    attackerHp: attacker.hp, attackerMaxHp: attacker.maxHp,
    attackerHpAfter: Math.max(0, attacker.hp - (counter ? counter.dmg : 0)),
  };
}

export function missReason(map, defender) {
  const ch = map.rows[defender.y][defender.x];
  if (ch === "F") return "Missed — forest cover!";
  if (ch === "#") return "Missed — fort walls!";
  if (ch === "H") return "Missed — high ground!";
  return "Missed!";
}
