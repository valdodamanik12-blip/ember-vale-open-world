// Terrain height, biomes and deterministic scenery placement for Ember Vale.
import { WORLD, LANDMARKS, ROUTE, BRANCH, RIVER } from './config.js';

export function hash2(x, z) {
  let h = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return h - Math.floor(h);
}
export function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export function distToPolyline(x, z, line) {
  let best = 1e9;
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i], [bx, bz] = line[i + 1];
    const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1);
    const px = ax + dx * t - x, pz = az + dz * t - z;
    best = Math.min(best, Math.hypot(px, pz));
  }
  return best;
}
export const distToRoad = (x, z) => Math.min(distToPolyline(x, z, ROUTE), distToPolyline(x, z, BRANCH));
export const distToRiver = (x, z) => distToPolyline(x, z, RIVER);

function rawHeight(x, z) {
  let h = 14
    + Math.sin(x * 0.0042) * 13 + Math.cos(z * 0.0036) * 11
    + Math.sin((x + z) * 0.0016) * 16 + Math.sin(x * 0.013 + z * 0.009) * 3.2;
  // Mountain rim so the vale reads as a bowl with a horizon.
  const r = Math.hypot(x, z);
  h += smooth(880, 1250, r) * 120 + smooth(1050, 1250, r) * 90;
  // Observatory hill and tower hill.
  h += 34 * Math.exp(-(((x + 240) ** 2 + (z + 820) ** 2) / (2 * 210 ** 2)));
  h += 26 * Math.exp(-(((x - 760) ** 2 + (z - 620) ** 2) / (2 * 230 ** 2)));
  // The eastern sea basin beyond Lantern Harbor.
  if (x > 860 && z > -820 && z < 480) {
    const sea = smooth(900, 1080, x) * smooth(480, 300, z) * smooth(-820, -640, z);
    h = h * (1 - sea) + (-7) * sea;
  }
  // Carve the river valley, then flatten pads under landmarks and along the road.
  const dr = distToRiver(x, z);
  h = h * smooth(30, 190, dr) + (-4) * (1 - smooth(30, 190, dr));
  const droad = distToRoad(x, z);
  if (droad < 46) {
    // Road height follows a smoothed version of the land so driving feels graded.
    const base = 14 + Math.sin(x * 0.0042) * 13 + Math.cos(z * 0.0036) * 11 + Math.sin((x + z) * 0.0016) * 16;
    const riverLift = dr < 70 ? 7 : 0; // causeway / bridge deck over the river
    const target = Math.max(base, WORLD.waterY + 2.5) + riverLift;
    h = h * smooth(13, 46, droad) + target * (1 - smooth(13, 46, droad));
  }
  // Landmark pads win last: the harbor sits at sea level, the observatory on its hill,
  // and the road grades smoothly into each pad instead of cutting through it.
  for (const lm of LANDMARKS) {
    const d = Math.hypot(x - lm.x, z - lm.z);
    if (d < 190) {
      const pad = landmarkPad(lm);
      h = h * smooth(62, 190, d) + pad * (1 - smooth(62, 190, d));
    }
  }
  return h;
}
function landmarkPad(lm) {
  const base = 14 + Math.sin(lm.x * 0.0042) * 13 + Math.cos(lm.z * 0.0036) * 11 + Math.sin((lm.x + lm.z) * 0.0016) * 16;
  if (lm.id === 'harbor') return 5;
  if (lm.id === 'observatory') return base + 30;
  if (lm.id === 'tower') return base + 22;
  return Math.max(base, 7);
}
// Height is sampled thousands of times per frame, so the analytic height above is
// baked once into a grid and bilinearly interpolated from then on.
const GRID_STEP = 20, GRID_N = Math.ceil((WORLD.half * 2) / GRID_STEP) + 1;
let heightGrid = null;
function bakeHeights() {
  heightGrid = new Float32Array(GRID_N * GRID_N);
  for (let j = 0; j < GRID_N; j++) for (let i = 0; i < GRID_N; i++)
    heightGrid[j * GRID_N + i] = rawHeight(-WORLD.half + i * GRID_STEP, -WORLD.half + j * GRID_STEP);
}
export function terrainHeight(x, z) {
  if (!heightGrid) bakeHeights();
  const gx = clamp((x + WORLD.half) / GRID_STEP, 0, GRID_N - 1.001);
  const gz = clamp((z + WORLD.half) / GRID_STEP, 0, GRID_N - 1.001);
  const i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j;
  const a = heightGrid[j * GRID_N + i], b = heightGrid[j * GRID_N + i + 1];
  const c = heightGrid[(j + 1) * GRID_N + i], d = heightGrid[(j + 1) * GRID_N + i + 1];
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}
export const groundY = (x, z) => Math.max(terrainHeight(x, z), WORLD.waterY - 2.2);

export function biomeColor(x, z, h, slope) {
  const n = 0.5 + 0.28 * Math.sin(x * 0.011 + z * 0.004) + 0.22 * Math.cos(z * 0.009 - x * 0.003);
  const dr = distToRiver(x, z);
  if (h < WORLD.waterY + 0.7) return [196, 178, 128];               // sandy shore
  if (slope > 0.85 || h > 96) return [128, 124, 132];                 // rock
  if (h > 62) return [104, 128, 96];                                  // high meadow
  if (dr < 90) return [86, 150, 92];                                  // river green
  const autumn = smooth(0.15, 0.75, 0.5 + 0.5 * Math.sin(x * 0.0021 + 2.0) * Math.cos(z * 0.0017 - 1.0));
  const g = [92 + n * 26, 156 + n * 30, 78 + n * 18];
  const a = [196, 138, 62];
  return [g[0] + (a[0] - g[0]) * autumn * 0.55, g[1] + (a[1] - g[1]) * autumn * 0.55, g[2] + (a[2] - g[2]) * autumn * 0.55];
}

// Deterministic scenery: same vale every visit, placed off-road and out of the river.
export function buildScenery() {
  const rnd = mulberry(20261224);
  const trees = [], rocks = [], flowers = [], lamps = [], fences = [];
  for (let i = 0; i < 2600 && trees.length < 950; i++) {
    const x = (rnd() * 2 - 1) * 1180, z = (rnd() * 2 - 1) * 1180;
    if (distToRoad(x, z) < 34 || distToRiver(x, z) < 42) continue;
    if (LANDMARKS.some(lm => Math.hypot(x - lm.x, z - lm.z) < 78)) continue;
    const h = terrainHeight(x, z);
    if (h < 3 || h > 105) continue;
    const autumn = hash2(Math.floor(x / 300) + 9, Math.floor(z / 300) - 4) > 0.76;
    trees.push({ x, z, h, s: 0.8 + rnd() * 0.9, pine: rnd() < 0.45, autumn, rot: rnd() * 6.28 });
  }
  for (let i = 0; i < 500 && rocks.length < 220; i++) {
    const x = (rnd() * 2 - 1) * 1200, z = (rnd() * 2 - 1) * 1200;
    if (distToRoad(x, z) < 22) continue;
    rocks.push({ x, z, h: terrainHeight(x, z), s: 0.7 + rnd() * 2.6, rot: rnd() * 6.28 });
  }
  for (let i = 0; i < 900; i++) {
    const x = (rnd() * 2 - 1) * 1100, z = (rnd() * 2 - 1) * 1100;
    if (distToRoad(x, z) < 12 || distToRiver(x, z) < 30) continue;
    flowers.push({ x, z, h: terrainHeight(x, z), c: ['#ffd166', '#ef6f9c', '#f4f1de', '#b388eb'][i % 4] });
  }
  // Lantern posts along the whole route — the road literally glows at dusk.
  for (const line of [ROUTE, BRANCH]) {
    for (let i = 0; i < line.length - 1; i++) {
      const [ax, az] = line[i], [bx, bz] = line[i + 1];
      const len = Math.hypot(bx - ax, bz - az), steps = Math.floor(len / 95);
      for (let s = 0; s <= steps; s++) {
        const t = steps ? s / steps : 0, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
        const side = (s % 2 ? 1 : -1) * 13, px = -(bz - az) / (len || 1), pz = (bx - ax) / (len || 1);
        lamps.push({ x: x + px * side, z: z + pz * side });
      }
    }
  }
  for (const l of lamps) l.h = terrainHeight(l.x, l.z);
  return { trees, rocks, flowers, lamps, fences };
}

export const COLLIDERS = [];
export function addCollider(x, z, r) { COLLIDERS.push({ x, z, r }); }
export const registerCollidersSafe = addCollider;
export function collide(pos, radius) {
  for (const c of COLLIDERS) {
    const dx = pos.x - c.x, dz = pos.z - c.z, d = Math.hypot(dx, dz), min = c.r + radius;
    if (d > 0.001 && d < min) { pos.x = c.x + (dx / d) * min; pos.z = c.z + (dz / d) * min; }
  }
  pos.x = clamp(pos.x, -WORLD.half + 30, WORLD.half - 30);
  pos.z = clamp(pos.z, -WORLD.half + 30, WORLD.half - 30);
}
