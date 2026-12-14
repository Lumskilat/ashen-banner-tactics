// The six hero classes (and their enemy mirrors): stats, abilities, silhouettes.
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
  spearman: {
    name: "Spearman", icon: "†", hp: 29, atk: 10, def: 5, move: 5, range: [1, 1],
    ability: "Shove", abilityNote: "Strike and push the enemy 1 tile (crash +4 if blocked).",
    blurb: "Moves the fight itself. Shoves foes off forts and bridges.",
    color: "#b56545", accent: "#31556e",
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
    acted: false, movedTiles: 0, dead: false, flash: 0, overwatch: false, bobSeed: Math.random() * 9,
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
  ctx.translate(0, 26 * u); ctx.scale(1.16, 1.16); ctx.translate(0, -26 * u);
  if (unit.acted && unit.side === "player") ctx.globalAlpha = 0.55;
  // shadow + filled team base: blue heroes, red enemies, readable at a glance
  ctx.fillStyle = "rgba(0,0,0,.35)";
  ctx.beginPath(); ctx.ellipse(0, 28 * u, 24 * u, 7 * u, 0, 0, 7); ctx.fill();
  ctx.fillStyle = team;
  ctx.beginPath(); ctx.ellipse(0, 25 * u, 24 * u, 8 * u, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(255,248,230,.95)"; ctx.lineWidth = 2.2 * u;
  ctx.beginPath(); ctx.ellipse(0, 25 * u, 24 * u, 8 * u, 0, 0, 7); ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,.28)";
  ctx.beginPath(); ctx.ellipse(0, 23 * u, 17 * u, 4.5 * u, 0, 0, 7); ctx.fill();

  // team pennant on a pole behind the shoulder
  ctx.strokeStyle = "#3a2c1c"; ctx.lineWidth = 2.6 * u;
  ctx.beginPath(); ctx.moveTo(-17 * u, 22 * u); ctx.lineTo(-17 * u, -30 * u); ctx.stroke();
  ctx.fillStyle = team;
  ctx.beginPath();
  ctx.moveTo(-17 * u, -30 * u); ctx.lineTo(-2 * u, -25.5 * u); ctx.lineTo(-17 * u, -21 * u);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(255,248,230,.75)"; ctx.lineWidth = 1.3 * u; ctx.stroke();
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
    ctx.strokeStyle = "rgba(24,16,10,.85)"; ctx.lineWidth = 2.6 * u; ctx.stroke();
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
    } else if (unit.cls === "spearman") {
      ctx.fillStyle = "#31556e"; // crested cap
      ctx.beginPath(); ctx.arc(0, -19 * u, 9.5 * u, Math.PI, 0); ctx.fill();
      ctx.fillStyle = team;
      ctx.fillRect(-2.5 * u, -36 * u, 5 * u, 12 * u);
      // long spear held high, unmistakable silhouette
      ctx.strokeStyle = "#6e4a2f"; ctx.lineWidth = 3.6 * u;
      ctx.beginPath(); ctx.moveTo(20 * u, 26 * u); ctx.lineTo(24 * u, -38 * u); ctx.stroke();
      ctx.fillStyle = "#e8eef4";
      ctx.beginPath();
      ctx.moveTo(24 * u, -50 * u); ctx.lineTo(18 * u, -36 * u); ctx.lineTo(30 * u, -36 * u);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(24,16,10,.7)"; ctx.lineWidth = 1.6 * u; ctx.stroke();
      // round shield
      ctx.fillStyle = c.accent;
      ctx.beginPath(); ctx.arc(-14 * u, 4 * u, 13 * u, 0, 7); ctx.fill();
      ctx.strokeStyle = "#e8dcc4"; ctx.lineWidth = 2.6 * u; ctx.stroke();
      ctx.fillStyle = "#e8dcc4";
      ctx.beginPath(); ctx.arc(-14 * u, 4 * u, 4 * u, 0, 7); ctx.fill();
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
  // Name label above the head, team-coloured pill
  const label = unit.side === "player" ? unit.name : unit.name.split(" ").pop();
  ctx.font = `bold ${Math.max(11, size * 0.17)}px Georgia, serif`;
  const lw = ctx.measureText(label).width + 12;
  const lx = cx - lw / 2, ly = cy - size * 0.62;
  ctx.fillStyle = unit.side === "player" ? "rgba(28,66,110,.92)" : "rgba(110,32,26,.92)";
  ctx.beginPath(); ctx.roundRect(lx, ly, lw, size * 0.24, 6); ctx.fill();
  ctx.strokeStyle = "rgba(255,248,230,.8)"; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = "#fff8e6"; ctx.textAlign = "center";
  ctx.fillText(label, cx, ly + size * 0.175);
  // HP bar with the number on it
  const w = size * 0.82, h = Math.max(9, size * 0.15);
  const bx = cx - w / 2, by = cy + size * 0.40;
  ctx.fillStyle = "rgba(10,8,6,.8)";
  ctx.beginPath(); ctx.roundRect(bx - 1.5, by - 1.5, w + 3, h + 3, 4); ctx.fill();
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = frac > 0.5 ? "#69b455" : frac > 0.25 ? "#e0a83c" : "#d64533";
  if (frac > 0) { ctx.beginPath(); ctx.roundRect(bx, by, Math.max(6, w * frac), h, 3); ctx.fill(); }
  ctx.font = `bold ${Math.max(10, size * 0.145)}px Georgia, serif`;
  ctx.fillStyle = "#ffffff"; ctx.textAlign = "center";
  ctx.fillText(`${unit.hp}`, cx, by + h - 1.5);
  // Ready / done marker for heroes
  if (unit.side === "player") {
    ctx.font = `bold ${size * 0.2}px Georgia, serif`;
    ctx.fillStyle = unit.acted ? "rgba(200,190,170,.75)" : "#ffd76a";
    ctx.fillText(unit.acted ? "✓" : "●", cx + size * 0.42, cy - size * 0.42);
  }
  if (unit.overwatch && !unit.dead) {
    ctx.fillStyle = "#f0c75e";
    ctx.beginPath(); ctx.arc(cx - size * 0.42, cy - size * 0.42, size * 0.15, 0, 7); ctx.fill();
    ctx.strokeStyle = "#3a2c1c"; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.font = `bold ${size * 0.19}px Georgia, serif`;
    ctx.fillStyle = "#3a2c1c"; ctx.textAlign = "center";
    ctx.fillText("◎", cx - size * 0.42, cy - size * 0.42 + size * 0.07);
  }
}
