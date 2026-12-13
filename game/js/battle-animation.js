// Battle feedback: floating text, projectiles, bursts, screen shake.
export class Effects {
  constructor() {
    this.floaters = [];
    this.projectiles = [];
    this.bursts = [];
    this.shake = 0;
  }
  text(x, y, str, color = "#fff", big = false) {
    this.floaters.push({ x, y, str, color, big, born: performance.now() });
  }
  projectile(from, to, kind, onArrive) {
    this.projectiles.push({ from, to, kind, onArrive, born: performance.now(), dur: kind === "fire" ? 520 : 380 });
  }
  burst(x, y, color, n = 16) {
    const parts = [];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 130;
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, r: 2 + Math.random() * 4 });
    }
    this.bursts.push({ parts, color, born: performance.now() });
  }
  update(now) {
    this.floaters = this.floaters.filter(f => now - f.born < 1500);
    this.bursts = this.bursts.filter(b => now - b.born < 700);
    const arrived = this.projectiles.filter(p => now - p.born >= p.dur);
    this.projectiles = this.projectiles.filter(p => now - p.born < p.dur);
    for (const p of arrived) p.onArrive && p.onArrive();
    this.shake = Math.max(0, this.shake - 0.6);
  }
  get busy() { return this.projectiles.length > 0; }
  draw(ctx, now) {
    for (const b of this.bursts) {
      const t = (now - b.born) / 1000;
      ctx.fillStyle = b.color;
      for (const p of b.parts) {
        ctx.globalAlpha = Math.max(0, 1 - t / 0.7);
        ctx.beginPath();
        ctx.arc(p.x + p.vx * t, p.y + p.vy * t + 190 * t * t, p.r, 0, 7);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    for (const p of this.projectiles) {
      const t = (now - p.born) / p.dur;
      const x = p.from.x + (p.to.x - p.from.x) * t;
      const y = p.from.y + (p.to.y - p.from.y) * t - Math.sin(t * Math.PI) * 46;
      if (p.kind === "arrow") {
        const ang = Math.atan2(p.to.y - p.from.y - Math.cos(t * Math.PI) * 46, p.to.x - p.from.x);
        ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
        ctx.strokeStyle = "#e8dcc4"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(12, 0); ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(8, -4); ctx.lineTo(8, 4); ctx.closePath(); ctx.fill();
        ctx.restore();
      } else if (p.kind === "fire") {
        const g = ctx.createRadialGradient(x, y, 2, x, y, 20);
        g.addColorStop(0, "#ffe3ae"); g.addColorStop(0.5, "#f2762e"); g.addColorStop(1, "rgba(200,60,20,0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, 20, 0, 7); ctx.fill();
      } else { // heal sparkle / magic bolt
        ctx.fillStyle = p.kind === "heal" ? "#9fe8a8" : "#c9a2ff";
        ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.85)";
        ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill();
      }
    }
    ctx.textAlign = "center";
    for (const f of this.floaters) {
      const t = (now - f.born) / 1500;
      ctx.globalAlpha = t < 0.75 ? 1 : 1 - (t - 0.75) / 0.25;
      ctx.font = `bold ${f.big ? 34 : 24}px Georgia, serif`;
      ctx.lineWidth = 5; ctx.strokeStyle = "rgba(16,12,8,.85)";
      const y = f.y - t * 54;
      ctx.strokeText(f.str, f.x, y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.str, f.x, y);
      ctx.globalAlpha = 1;
    }
  }
}
