// Terrain: what each tile does, and how it is drawn.
export const TERRAIN = {
  ".": { name: "Plains", moveCost: 1, defense: 0, avoid: 0, passable: true,
         note: "Open ground. No cover." },
  "F": { name: "Forest", moveCost: 2, defense: 1, avoid: 20, passable: true,
         note: "+1 defense, attackers -20% hit (cover)." },
  "H": { name: "Hill", moveCost: 2, defense: 1, avoid: 10, passable: true,
         note: "+1 defense, +10% hit and +1 range for bows from here." },
  "~": { name: "River", moveCost: 99, defense: 0, avoid: 0, passable: false,
         note: "Too deep to cross. Use a bridge." },
  "=": { name: "Bridge", moveCost: 1, defense: 0, avoid: 0, passable: true,
         note: "A narrow crossing. Hold it or lose it." },
  "#": { name: "Fort", moveCost: 1, defense: 2, avoid: 15, passable: true,
         note: "+2 defense, -15% to be hit, heals 6 HP each turn." },
  "M": { name: "Crags", moveCost: 99, defense: 0, avoid: 0, passable: false,
         note: "Broken rock. Impassable." },
  "E": { name: "Ember Vent", moveCost: 1, defense: 0, avoid: 0, passable: true,
         note: "Burns for 4 HP at phase start. Shove enemies onto it!" },
  "R": { name: "Road", moveCost: 1, defense: 0, avoid: 0, passable: true,
         note: "Fast, open, exposed." },
};

export function terrainAt(map, x, y) {
  if (y < 0 || y >= map.rows.length || x < 0 || x >= map.rows[0].length) return null;
  return TERRAIN[map.rows[y][x]];
}

const TILE_COLORS = {
  ".": ["#8fb45e", "#82a854"], "F": ["#527a3c", "#486e34"],
  "H": ["#b59a63", "#a98e59"], "~": ["#2f7fa8", "#2a7399"],
  "=": ["#9c7648", "#8d6a3e"], "#": ["#9a9284", "#8b8375"],
  "M": ["#7d6f61", "#706355"], "E": ["#6e4a3a", "#5f3f31"], "R": ["#c2ab77", "#b59f6c"],
};

export function drawTile(ctx, ch, px, py, size, x, y, time) {
  const [a, b] = TILE_COLORS[ch];
  const grad = ctx.createLinearGradient(px, py, px, py + size);
  grad.addColorStop(0, (x + y) % 2 ? a : b);
  grad.addColorStop(1, (x + y) % 2 ? b : a);
  ctx.fillStyle = grad;
  ctx.fillRect(px, py, size, size);
  // deterministic speckle so no two tiles look stamped out
  let seed = (x * 37 + y * 91 + ch.charCodeAt(0) * 13) % 997;
  const rnd = () => (seed = (seed * 73 + 41) % 997) / 997;
  ctx.fillStyle = "rgba(255,250,230,.10)";
  for (let i = 0; i < 7; i++)
    ctx.fillRect(px + rnd() * (size - 5), py + rnd() * (size - 4), 4, 2.4);
  ctx.fillStyle = "rgba(20,14,8,.12)";
  for (let i = 0; i < 6; i++)
    ctx.fillRect(px + rnd() * (size - 5), py + rnd() * (size - 4), 4, 2.4);
  ctx.save();
  ctx.beginPath(); ctx.rect(px, py, size, size); ctx.clip(); // art never spills off its tile
  ctx.translate(px, py);
  const u = size / 72;
  if (ch === "F") { // three pines, kept inside the tile
    for (const [tx, ty, s] of [[18, 52, 0.85], [38, 44, 1.05], [55, 56, 0.8]]) {
      ctx.fillStyle = "#5a4230";
      ctx.fillRect((tx - 2) * u, ty * u, 4 * u, 10 * u);
      ctx.fillStyle = "#2e5230";
      ctx.beginPath();
      ctx.moveTo(tx * u, (ty - 30 * s) * u);
      ctx.lineTo((tx - 13 * s) * u, ty * u);
      ctx.lineTo((tx + 13 * s) * u, ty * u);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#38663c";
      ctx.beginPath();
      ctx.moveTo(tx * u, (ty - 38 * s) * u);
      ctx.lineTo((tx - 9 * s) * u, (ty - 14 * s) * u);
      ctx.lineTo((tx + 9 * s) * u, (ty - 14 * s) * u);
      ctx.closePath(); ctx.fill();
    }
  } else if (ch === "H") {
    ctx.fillStyle = "#7d6c46";
    ctx.beginPath();
    ctx.moveTo(6 * u, 58 * u); ctx.lineTo(36 * u, 16 * u); ctx.lineTo(66 * u, 58 * u);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#c9b98a";
    ctx.beginPath();
    ctx.moveTo(27 * u, 30 * u); ctx.lineTo(36 * u, 16 * u); ctx.lineTo(45 * u, 30 * u);
    ctx.lineTo(39 * u, 26 * u); ctx.lineTo(33 * u, 31 * u);
    ctx.closePath(); ctx.fill();
  } else if (ch === "~") {
    ctx.strokeStyle = "rgba(190,225,245,.55)"; ctx.lineWidth = 2.4 * u;
    for (let i = 0; i < 3; i++) {
      const wy = (16 + i * 20) * u, off = Math.sin(time / 700 + x + i) * 4 * u;
      ctx.beginPath();
      ctx.moveTo((8 + off) * u, wy);
      ctx.quadraticCurveTo(24 * u, wy - 5 * u, 40 * u, wy);
      ctx.quadraticCurveTo(54 * u, wy + 5 * u, (66 + off) * u, wy);
      ctx.stroke();
    }
  } else if (ch === "=") {
    ctx.fillStyle = "#6e5233";
    for (let i = 0; i < 5; i++) ctx.fillRect(2 * u, (6 + i * 14) * u, 68 * u, 9 * u);
    ctx.fillStyle = "#543d24";
    ctx.fillRect(6 * u, 0, 6 * u, 72 * u); ctx.fillRect(60 * u, 0, 6 * u, 72 * u);
  } else if (ch === "#") {
    ctx.fillStyle = "#9a9284";
    ctx.fillRect(10 * u, 22 * u, 52 * u, 42 * u);
    ctx.fillStyle = "#7f776b";
    for (let i = 0; i < 4; i++) ctx.fillRect((10 + i * 14) * u, 12 * u, 9 * u, 14 * u);
    ctx.fillStyle = "#4a4238";
    ctx.fillRect(30 * u, 42 * u, 12 * u, 22 * u);
    ctx.fillStyle = "#c33b2e"; // banner
    ctx.beginPath();
    ctx.moveTo(36 * u, 2 * u); ctx.lineTo(54 * u, 7 * u); ctx.lineTo(36 * u, 13 * u);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#3a332a"; ctx.lineWidth = 2 * u;
    ctx.beginPath(); ctx.moveTo(36 * u, 2 * u); ctx.lineTo(36 * u, 24 * u); ctx.stroke();
  } else if (ch === "M") {
    ctx.fillStyle = "#574d43";
    ctx.beginPath();
    ctx.moveTo(2 * u, 64 * u); ctx.lineTo(24 * u, 14 * u); ctx.lineTo(42 * u, 44 * u);
    ctx.lineTo(54 * u, 22 * u); ctx.lineTo(70 * u, 64 * u);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#d8d2c4";
    ctx.beginPath();
    ctx.moveTo(18 * u, 26 * u); ctx.lineTo(24 * u, 14 * u); ctx.lineTo(30 * u, 26 * u);
    ctx.closePath(); ctx.fill();
  } else if (ch === "E") { // cracked earth, glowing ember seams
    ctx.fillStyle = "rgba(0,0,0,.30)";
    ctx.beginPath(); ctx.ellipse(36 * u, 40 * u, 26 * u, 17 * u, 0, 0, 7); ctx.fill();
    const pulse = 0.65 + 0.35 * Math.sin(time / 380 + x * 2 + y);
    ctx.strokeStyle = `rgba(255,${Math.round(120 + 60 * pulse)},40,${0.75 * pulse + 0.25})`;
    ctx.lineWidth = 3.4 * u; ctx.lineCap = "round";
    for (const pts of [[[12,52],[28,42],[36,48],[54,36]],[[20,24],[34,34],[48,28],[60,40]],[[36,48],[40,60]]]) {
      ctx.beginPath();
      pts.forEach(([cx,cy],i)=> i?ctx.lineTo(cx*u,cy*u):ctx.moveTo(cx*u,cy*u));
      ctx.stroke();
    }
    ctx.fillStyle = `rgba(255,190,80,${pulse})`;
    for (const [cx,cy] of [[28,42],[48,28],[36,48]]) {
      ctx.beginPath(); ctx.arc(cx*u, cy*u, 3.4*u, 0, 7); ctx.fill();
    }
  } else if (ch === "R") {
    ctx.fillStyle = "rgba(90,74,48,.5)";
    for (const [rx, ry] of [[14, 18], [44, 30], [24, 52], [56, 58]])
      ctx.fillRect(rx * u, ry * u, 7 * u, 4 * u);
  } else { // plains grass tufts
    ctx.strokeStyle = "rgba(46,74,34,.6)"; ctx.lineWidth = 2 * u;
    for (const [gx, gy] of [[16, 52], [50, 24], [34, 62]]) {
      ctx.beginPath();
      ctx.moveTo(gx * u, gy * u); ctx.lineTo((gx - 4) * u, (gy - 9) * u);
      ctx.moveTo(gx * u, gy * u); ctx.lineTo((gx + 4) * u, (gy - 10) * u);
      ctx.stroke();
    }
  }
  ctx.restore();
  ctx.strokeStyle = "rgba(30,24,16,.35)"; ctx.lineWidth = 1;
  ctx.strokeRect(px + .5, py + .5, size - 1, size - 1);
  // bevel: lit top edge, shaded bottom — the board gains depth
  ctx.fillStyle = "rgba(255,248,220,.16)"; ctx.fillRect(px, py, size, 3);
  ctx.fillStyle = "rgba(255,248,220,.07)"; ctx.fillRect(px, py, 3, size);
  ctx.fillStyle = "rgba(20,12,6,.20)"; ctx.fillRect(px, py + size - 3, size, 3);
  ctx.fillStyle = "rgba(20,12,6,.10)"; ctx.fillRect(px + size - 3, py, 3, size);
}
