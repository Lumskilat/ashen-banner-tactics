// The five hero classes (and their enemy mirrors): stats, abilities, silhouettes.
export const CLASSES = {
  knight: {
    name: "Knight", icon: "♞", hp: 34, atk: 11, def: 6, move: 4, range: [1, 1],
    ability: "Guard", abilityNote: "Adjacent allies take 3 less damage.",
    blurb: "A wall with a banner. Holds bridges and doors.",
    color: "#d8dde6", accent: "#3b6ea5",
  },
  archer: {
    name: "Archer", icon: "➶", hp: 22, atk: 10, def: 3, move: 5, range: [2, 3],
    ability: "Volley", abilityNote: "Hit target and neighbours for half.",
    blurb: "Deadly from a hill, helpless up close.",
    color: "#7fae5a", accent: "#2e5230",
  },
  mage: {
    name: "Mage", icon: "✦", hp: 19, atk: 13, def: 2, move: 4, range: [1, 2],
    ability: "Fireball", abilityNote: "Blast a 3x3 area; edges take half.",
    blurb: "Glass cannon. Ends arguments in one cast.",
    color: "#8e5bb5", accent: "#f2a541",
  },
  cavalry: {
    name: "Cavalry", icon: "♘", hp: 27, atk: 11, def: 4, move: 7, range: [1, 1],
    ability: "Charge", abilityNote: "+4 damage after moving 3+ tiles.",
    blurb: "First to the fight, hardest when it arrives.",
    color: "#c98a4b", accent: "#7a3b2e",
  },
  cleric: {
    name: "Cleric", icon: "✚", hp: 21, atk: 6, def: 3, move: 5, range: [1, 2],
    ability: "Heal", abilityNote: "Restore 12 HP to an ally in range.",
    blurb: "Keeps the banner standing. Protect her.",
    color: "#f2ead8", accent: "#c9a227",
  },
};

export function makeUnit(cls, side, name, x, y, scale = 1) {
  const c = CLASSES[cls];
  return {
    cls, side, name, x, y,
    maxHp: Math.round(c.hp * scale), hp: Math.round(c.hp * scale),
    atk: c.atk + (scale > 1 ? 1 : 0), def: c.def,
    acted: false, movedTiles: 0, dead: false, flash: 0, bobSeed: Math.random() * 9,
  };
}

// Draw one unit centred at (cx, cy) inside a tile of `size` px.
export function drawUnit(ctx, unit, cx, cy, size, time) {
  const c = CLASSES[unit.cls];
  const u = size / 72;
  const team = unit.side === "player" ? "#2f6fb2" : "#b23a2f";
  const bob = Math.sin(time / 480 + unit.bobSeed) * 1.6 * u;
  ctx.save();
  ctx.translate(cx, cy + bob);
  if (unit.acted && unit.side === "player") ctx.globalAlpha = 0.55;
  // shadow + team ring
  ctx.fillStyle = "rgba(0,0,0,.3)";
  ctx.beginPath(); ctx.ellipse(0, 26 * u, 20 * u, 6 * u, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = team; ctx.lineWidth = 3.4 * u;
  ctx.beginPath(); ctx.ellipse(0, 25 * u, 21 * u, 7 * u, 0, 0, 7); ctx.stroke();

  const skin = "#e8b98a";
  if (unit.cls === "cavalry") {
    // horse body, neck, head, legs, tail
    ctx.fillStyle = "#6e4a2f";
    ctx.beginPath(); ctx.ellipse(-2 * u, 8 * u, 24 * u, 11 * u, 0, 0, 7); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(14 * u, 2 * u); ctx.lineTo(28 * u, -16 * u); ctx.lineTo(36 * u, -10 * u);
    ctx.lineTo(24 * u, 8 * u); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#54381f";
    for (const lx of [-18, -8, 10, 18]) ctx.fillRect(lx * u, 14 * u, 5 * u, 14 * u);
    ctx.beginPath();
    ctx.moveTo(-24 * u, 0); ctx.quadraticCurveTo(-34 * u, 12 * u, -28 * u, 24 * u);
    ctx.lineTo(-20 * u, 10 * u); ctx.closePath(); ctx.fill();
    ctx.fillStyle = team; // saddle blanket
    ctx.fillRect(-12 * u, 2 * u, 20 * u, 12 * u);
    // rider with lance
    ctx.fillStyle = c.color; ctx.fillRect(-6 * u, -22 * u, 13 * u, 20 * u);
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(0, -28 * u, 7.5 * u, 0, 7); ctx.fill();
    ctx.fillStyle = c.accent;
    ctx.beginPath(); ctx.arc(0, -30 * u, 8 * u, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = "#d8c9a3"; ctx.lineWidth = 3 * u;
    ctx.beginPath(); ctx.moveTo(4 * u, -14 * u); ctx.lineTo(34 * u, -26 * u); ctx.stroke();
    ctx.fillStyle = "#e8e2d2";
    ctx.beginPath();
    ctx.moveTo(34 * u, -26 * u); ctx.lineTo(27 * u, -27 * u); ctx.lineTo(31 * u, -21 * u);
    ctx.closePath(); ctx.fill();
  } else {
    // robe / armour body
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.moveTo(-13 * u, 26 * u); ctx.lineTo(-9 * u, -8 * u);
    ctx.lineTo(9 * u, -8 * u); ctx.lineTo(13 * u, 26 * u);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = team; // sash
    ctx.fillRect(-10 * u, 8 * u, 20 * u, 6 * u);
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(0, -17 * u, 8.5 * u, 0, 7); ctx.fill();
    if (unit.cls === "knight") {
      ctx.fillStyle = "#aeb8c6"; // helm + plume
      ctx.beginPath(); ctx.arc(0, -19 * u, 9.5 * u, Math.PI, 0); ctx.fill();
      ctx.fillRect(-9.5 * u, -19 * u, 19 * u, 4 * u);
      ctx.fillStyle = team;
      ctx.beginPath();
      ctx.moveTo(0, -30 * u); ctx.quadraticCurveTo(14 * u, -28 * u, 12 * u, -18 * u);
      ctx.quadraticCurveTo(6 * u, -24 * u, 0, -24 * u); ctx.closePath(); ctx.fill();
      // big shield
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.moveTo(8 * u, -8 * u); ctx.lineTo(26 * u, -8 * u); ctx.lineTo(26 * u, 10 * u);
      ctx.quadraticCurveTo(26 * u, 24 * u, 17 * u, 28 * u);
      ctx.quadraticCurveTo(8 * u, 24 * u, 8 * u, 10 * u);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#e8dcc4"; ctx.lineWidth = 2.4 * u; ctx.stroke();
      ctx.fillStyle = "#e8dcc4"; ctx.fillRect(15 * u, -4 * u, 4 * u, 22 * u);
      // sword
      ctx.strokeStyle = "#dfe6ee"; ctx.lineWidth = 3.4 * u;
      ctx.beginPath(); ctx.moveTo(-12 * u, 2 * u); ctx.lineTo(-24 * u, -18 * u); ctx.stroke();
    } else if (unit.cls === "archer") {
      ctx.fillStyle = c.accent; // hood
      ctx.beginPath();
      ctx.moveTo(-10 * u, -12 * u); ctx.quadraticCurveTo(0, -34 * u, 11 * u, -13 * u);
      ctx.quadraticCurveTo(0, -19 * u, -10 * u, -12 * u); ctx.fill();
      ctx.strokeStyle = "#6e4a2f"; ctx.lineWidth = 3.6 * u; // bow
      ctx.beginPath(); ctx.arc(16 * u, -2 * u, 19 * u, -1.25, 1.25); ctx.stroke();
      ctx.strokeStyle = "rgba(240,235,220,.85)"; ctx.lineWidth = 1.4 * u;
      const bx = 16 * u + Math.cos(1.25) * 19 * u, by = Math.sin(1.25) * 19 * u;
      ctx.beginPath(); ctx.moveTo(bx, -by); ctx.lineTo(8 * u, -2 * u); ctx.lineTo(bx, by); ctx.stroke();
      ctx.fillStyle = "#8a6a44"; // quiver
      ctx.save(); ctx.rotate(0.5); ctx.fillRect(-16 * u, -6 * u, 6 * u, 18 * u); ctx.restore();
    } else if (unit.cls === "mage") {
      ctx.fillStyle = "#5b3a7a"; // tall hat
      ctx.beginPath();
      ctx.moveTo(-13 * u, -20 * u); ctx.lineTo(3 * u, -46 * u); ctx.lineTo(12 * u, -20 * u);
      ctx.closePath(); ctx.fill();
      ctx.fillRect(-15 * u, -22 * u, 29 * u, 5 * u);
      ctx.fillStyle = c.accent;
      ctx.beginPath(); ctx.arc(3 * u, -46 * u, 3.4 * u, 0, 7); ctx.fill();
      ctx.strokeStyle = "#6e4a2f"; ctx.lineWidth = 3.4 * u; // staff
      ctx.beginPath(); ctx.moveTo(15 * u, 24 * u); ctx.lineTo(19 * u, -24 * u); ctx.stroke();
      const glow = 0.65 + 0.35 * Math.sin(time / 260 + unit.bobSeed);
      ctx.fillStyle = `rgba(242,165,65,${glow})`;
      ctx.beginPath(); ctx.arc(19 * u, -28 * u, 6.5 * u, 0, 7); ctx.fill();
      ctx.fillStyle = "#ffe3ae";
      ctx.beginPath(); ctx.arc(19 * u, -28 * u, 3 * u, 0, 7); ctx.fill();
    } else if (unit.cls === "cleric") {
      ctx.fillStyle = "#ffffff"; // veil
      ctx.beginPath();
      ctx.moveTo(-11 * u, -14 * u); ctx.quadraticCurveTo(0, -32 * u, 11 * u, -14 * u);
      ctx.lineTo(13 * u, 6 * u); ctx.lineTo(7 * u, 2 * u); ctx.lineTo(7 * u, -14 * u);
      ctx.lineTo(-7 * u, -14 * u); ctx.lineTo(-7 * u, 2 * u); ctx.lineTo(-13 * u, 6 * u);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#8a6a44"; ctx.lineWidth = 3.2 * u; // cross staff
      ctx.beginPath(); ctx.moveTo(16 * u, 24 * u); ctx.lineTo(16 * u, -26 * u); ctx.stroke();
      ctx.strokeStyle = c.accent; ctx.lineWidth = 4 * u;
      ctx.beginPath();
      ctx.moveTo(16 * u, -34 * u); ctx.lineTo(16 * u, -18 * u);
      ctx.moveTo(8 * u, -28 * u); ctx.lineTo(24 * u, -28 * u);
      ctx.stroke();
    }
  }
  if (unit.flash > 0) {
    ctx.globalAlpha = Math.min(0.75, unit.flash);
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(0, -4 * u, 26 * u, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  // HP bar
  const w = size * 0.78, h = Math.max(5, size * 0.085);
  const bx = cx - w / 2, by = cy + size * 0.40;
  ctx.fillStyle = "rgba(10,8,6,.72)";
  ctx.fillRect(bx - 1, by - 1, w + 2, h + 2);
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = frac > 0.5 ? "#69b455" : frac > 0.25 ? "#e0a83c" : "#d64533";
  ctx.fillRect(bx, by, w * frac, h);
}
