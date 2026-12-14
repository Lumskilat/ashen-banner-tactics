// Turn flow: phases, fort healing, victory and defeat checks.
export function startPhase(units, side) {
  for (const u of units) if (u.side === side) { u.acted = false; u.movedTiles = 0; }
}

export function fortHealing(map, units, side) {
  const healed = [];
  for (const u of units) {
    if (u.dead || u.side !== side) continue;
    if (map.rows[u.y][u.x] === "#" && u.hp < u.maxHp) {
      const amount = Math.min(6, u.maxHp - u.hp);
      u.hp += amount;
      healed.push({ unit: u, amount });
    }
  }
  return healed;
}

export function checkEnd(map, units) {
  const players = units.filter(u => !u.dead && u.side === "player");
  const enemies = units.filter(u => !u.dead && u.side === "enemy");
  if (!players.length) return "defeat";
  if (!enemies.length) return "victory";
  if (map.kind === "seize" && players.some(u => map.rows[u.y][u.x] === "#"))
    return "victory";
  if (map.kind === "boss") {
    const boss = units.find(u => map.bossName && u.name.includes(map.bossName));
    if (boss && boss.dead) return "victory";
  }
  return null;
}

export function phaseLabel(state) {
  if (state.phase === "player") return `Player Phase — Turn ${state.turn}`;
  if (state.phase === "enemy") return `Enemy Phase — Turn ${state.turn}`;
  return state.phase;
}

// Ember vents burn whoever is standing on one when their phase begins.
export function ventDamage(map, units, side) {
  const burned = [];
  for (const u of units) {
    if (u.dead || u.side !== side) continue;
    if (map.rows[u.y][u.x] === "E") {
      u.hp -= 4; u.flash = 1;
      burned.push({ unit: u, amount: 4 });
    }
  }
  return burned;
}
