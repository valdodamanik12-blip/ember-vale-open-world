// A small software 3D renderer: painter-sorted polygons, lambert light, distance fog.
// No library — every landmark, tree and character in Ember Vale is drawn from these shapes.
export class Renderer {
  constructor(ctx) { this.ctx = ctx; this.polys = []; this.cam = { x: 0, y: 60, z: 0, yaw: 0, pitch: 0.35 }; this.sun = [0.5, 0.8, 0.3]; this.fog = [168, 205, 232]; this.ambient = 0.42; }
  begin(w, h, cam, sun, fog, ambient) {
    this.w = w; this.h = h; this.cam = cam; this.sun = sun; this.fog = fog; this.ambient = ambient;
    this.polys.length = 0;
    this.f = h * 1.05;
    this.cy = Math.cos(cam.yaw); this.sy = Math.sin(cam.yaw);
    this.cp = Math.cos(cam.pitch); this.sp = Math.sin(cam.pitch);
  }
  // World -> camera space. Camera looks along -Z after yaw/pitch.
  toCam(x, y, z) {
    let dx = x - this.cam.x, dy = y - this.cam.y, dz = z - this.cam.z;
    const x1 = dx * this.cy - dz * this.sy;
    const z1 = dx * this.sy + dz * this.cy;
    const y2 = dy * this.cp - z1 * this.sp;
    const z2 = dy * this.sp + z1 * this.cp;
    return [x1, y2, z2];
  }
  project(x, y, z) {
    const [cx, cy, cz] = this.toCam(x, y, z);
    if (cz > -2) return null;
    return { x: this.w / 2 + (cx / -cz) * this.f, y: this.h / 2 - (cy / -cz) * this.f, depth: -cz, scale: this.f / -cz };
  }
  shade(color, nx, ny, nz) {
    const l = Math.hypot(nx, ny, nz) || 1;
    const d = Math.max(0, (nx * this.sun[0] + ny * this.sun[1] + nz * this.sun[2]) / l);
    const k = this.ambient + (1 - this.ambient) * d;
    return [color[0] * k, color[1] * k, color[2] * k];
  }
  poly(points, color, opts = {}) {
    // Clip against the near plane in camera space, then queue for painter sort.
    let pts = points.map(p => this.toCam(p[0], p[1], p[2]));
    const clipped = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const ain = a[2] < -2.5, bin = b[2] < -2.5;
      if (ain) clipped.push(a);
      if (ain !== bin) {
        const t = (-2.5 - a[2]) / (b[2] - a[2]);
        clipped.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, -2.5]);
      }
    }
    if (clipped.length < 3) return;
    let depth = 0; for (const p of clipped) depth -= p[2];
    depth /= clipped.length;
    if (depth > 2600) return;
    let rgb = color;
    if (!opts.flat && points.length >= 3) {
      const [a, b, c] = points;
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      rgb = this.shade(color, uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
    }
    const fogK = Math.min(0.82, Math.max(0, (depth - 420) / 1500));
    if (fogK > 0) rgb = [rgb[0] + (this.fog[0] - rgb[0]) * fogK, rgb[1] + (this.fog[1] - rgb[1]) * fogK, rgb[2] + (this.fog[2] - rgb[2]) * fogK];
    const screen = clipped.map(p => [this.w / 2 + (p[0] / -p[2]) * this.f, this.h / 2 - (p[1] / -p[2]) * this.f]);
    // Frustum cull by bounding box.
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (const s of screen) { minX = Math.min(minX, s[0]); maxX = Math.max(maxX, s[0]); minY = Math.min(minY, s[1]); maxY = Math.max(maxY, s[1]); }
    if (maxX < -40 || minX > this.w + 40 || maxY < -40 || minY > this.h + 40) return;
    this.polys.push({ screen, depth, rgb, alpha: opts.alpha ?? 1, glow: !!opts.glow });
  }
  flush() {
    this.polys.sort((a, b) => b.depth - a.depth);
    const ctx = this.ctx;
    for (const p of this.polys) {
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = `rgb(${p.rgb[0] | 0},${p.rgb[1] | 0},${p.rgb[2] | 0})`;
      ctx.beginPath();
      ctx.moveTo(p.screen[0][0], p.screen[0][1]);
      for (let i = 1; i < p.screen.length; i++) ctx.lineTo(p.screen[i][0], p.screen[i][1]);
      ctx.closePath(); ctx.fill();
      // Stroke in the same colour to seal hairline gaps between neighbouring polygons.
      ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 1; ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  // ---- shape helpers (all take a centre/base point + yaw) ----
  box(x, y, z, w, h, d, color, yaw = 0, topColor = null) {
    const c = Math.cos(yaw), s = Math.sin(yaw), hw = w / 2, hd = d / 2;
    const corner = (lx, ly, lz) => [x + lx * c - lz * s, y + ly, z + lx * s + lz * c];
    const b = [corner(-hw, 0, -hd), corner(hw, 0, -hd), corner(hw, 0, hd), corner(-hw, 0, hd)];
    const t = b.map(p => [p[0], p[1] + h, p[2]]);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.poly([b[i], b[j], t[j], t[i]], color); }
    this.poly([t[3], t[2], t[1], t[0]], topColor || color);
    return t;
  }
  prismRoof(x, y, z, w, h, d, color, yaw = 0) {
    const c = Math.cos(yaw), s = Math.sin(yaw), hw = w / 2, hd = d / 2;
    const P = (lx, ly, lz) => [x + lx * c - lz * s, y + ly, z + lx * s + lz * c];
    const a = P(-hw, 0, -hd), b = P(hw, 0, -hd), cc = P(hw, 0, hd), dd = P(-hw, 0, hd);
    const r1 = P(0, h, -hd), r2 = P(0, h, hd);
    this.poly([a, b, r1], color); this.poly([cc, dd, r2], color);
    this.poly([b, cc, r2, r1], color); this.poly([dd, a, r1, r2], color);
  }
  cone(x, y, z, r, h, color, seg = 8, yaw = 0) {
    const apex = [x, y + h, z];
    for (let i = 0; i < seg; i++) {
      const a1 = yaw + (i / seg) * Math.PI * 2, a2 = yaw + ((i + 1) / seg) * Math.PI * 2;
      this.poly([[x + Math.cos(a1) * r, y, z + Math.sin(a1) * r], [x + Math.cos(a2) * r, y, z + Math.sin(a2) * r], apex], color);
    }
  }
  cylinder(x, y, z, r, h, color, seg = 10, topColor = null) {
    for (let i = 0; i < seg; i++) {
      const a1 = (i / seg) * Math.PI * 2, a2 = ((i + 1) / seg) * Math.PI * 2;
      this.poly([
        [x + Math.cos(a1) * r, y, z + Math.sin(a1) * r], [x + Math.cos(a2) * r, y, z + Math.sin(a2) * r],
        [x + Math.cos(a2) * r, y + h, z + Math.sin(a2) * r], [x + Math.cos(a1) * r, y + h, z + Math.sin(a1) * r]], color);
    }
    const top = [];
    for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2; top.push([x + Math.cos(a) * r, y + h, z + Math.sin(a) * r]); }
    this.poly(top.reverse(), topColor || color);
  }
  sphere(x, y, z, r, color, seg = 10, rings = 6) {
    for (let j = 0; j < rings; j++) {
      const p1 = (j / rings) * Math.PI, p2 = ((j + 1) / rings) * Math.PI;
      for (let i = 0; i < seg; i++) {
        const a1 = (i / seg) * Math.PI * 2, a2 = ((i + 1) / seg) * Math.PI * 2;
        const P = (p, a) => [x + r * Math.sin(p) * Math.cos(a), y + r * Math.cos(p), z + r * Math.sin(p) * Math.sin(a)];
        this.poly([P(p1, a1), P(p1, a2), P(p2, a2), P(p2, a1)], color);
      }
    }
  }
  octa(x, y, z, r, color, yaw = 0) {
    const top = [x, y + r * 1.5, z], bot = [x, y - r * 1.5, z], ring = [];
    for (let i = 0; i < 4; i++) { const a = yaw + i * Math.PI / 2; ring.push([x + Math.cos(a) * r, y, z + Math.sin(a) * r]); }
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.poly([ring[i], ring[j], top], color, { flat: true }); this.poly([ring[j], ring[i], bot], color, { flat: true }); }
  }
}
export const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
