// People, the courier's buggy, deer and birds — articulated from renderer shapes.
// heading: forward = (sin h, cos h). Box yaw is -h (see render3d corner mapping).
import { hex } from './render3d.js';

const skin = hex('#e8b08a'), coat = hex('#2e7d7b'), coatD = hex('#256664'), pants = hex('#5b4a68');
const hat = hex('#e5b84c'), pack = hex('#b5502f'), scarf = hex('#e4572e'), boot = hex('#4a3428');

function limb(r, x, y, z, len, w, color, swing, heading, side) {
  // A leg/arm hanging from (x,y,z), swinging fore-aft around the hip/shoulder.
  const fx = Math.sin(heading), fz = Math.cos(heading);
  const rx = Math.cos(heading), rz = -Math.sin(heading);
  const ex = x + fx * Math.sin(swing) * len + rx * side, ez = z + fz * Math.sin(swing) * len + rz * side;
  const ey = y - Math.cos(swing) * len;
  const mx = (x + ex) / 2 + rx * side * 0, mz = (z + ez) / 2;
  r.box(mx + rx * side, (y + ey) / 2 - 0.1, mz + rz * side, w, len, w, color, -heading);
  return [ex + rx * side, ey, ez + rz * side];
}
export function drawCourier(r, p, t) {
  const h = p.heading, run = Math.min(1, p.speed / 26);
  const swing = Math.sin(p.stride) * 0.75 * run;
  const bob = Math.abs(Math.sin(p.stride)) * 0.55 * run + Math.sin(t * 2) * 0.06;
  const y = p.y + bob, fx = Math.sin(h), fz = Math.cos(h), rx = Math.cos(h), rz = -Math.sin(h);
  // legs + boots
  const f1 = limb(r, p.x, y + 4.6, p.z, 4.6, 1.55, pants, swing, h, 1.05);
  const f2 = limb(r, p.x, y + 4.6, p.z, 4.6, 1.55, pants, -swing, h, -1.05);
  r.box(f1[0] + fx * 0.5, Math.max(p.y, f1[1] - 0.4), f1[2] + fz * 0.5, 1.6, 0.9, 2.7, boot, -h);
  r.box(f2[0] + fx * 0.5, Math.max(p.y, f2[1] - 0.4), f2[2] + fz * 0.5, 1.6, 0.9, 2.7, boot, -h);
  // coat torso leaning into the run
  const lean = run * 1.1;
  r.box(p.x + fx * lean * 0.4, y + 4.4, p.z + fz * lean * 0.4, 3.9, 4.6, 2.5, coat, -h);
  r.box(p.x + fx * lean * 0.4, y + 4.4, p.z + fz * lean * 0.4, 4.15, 1.1, 2.75, coatD, -h);
  // parcel backpack — the whole job, worn on the back
  r.box(p.x - fx * 2.1, y + 5.1, p.z - fz * 2.1, 3.4, 4.3, 1.9, pack, -h);
  r.box(p.x - fx * 2.15, y + 8.6, p.z - fz * 2.15, 2.6, 1.1, 1.6, hex('#f2e3c6'), -h);
  r.octa(p.x - fx * 3.3, y + 7.4 + Math.sin(t * 3.4) * 0.3, p.z - fz * 3.3, 0.85, hex('#ffca7a'), t * 2);
  // arms; right hand carries the lantern
  const a1 = limb(r, p.x + fx * lean * 0.6, y + 8.6, p.z + fz * lean * 0.6, 4.1, 1.3, coat, -swing * 0.9, h, 2.45);
  const a2 = limb(r, p.x + fx * lean * 0.6, y + 8.6, p.z + fz * lean * 0.6, 4.1, 1.3, coat, swing * 0.55, h, -2.45);
  r.sphere(a1[0], a1[1] - 0.2, a1[2], 0.75, skin, 7, 5);
  const lx = a2[0] + fx * 0.7, lz = a2[2] + fz * 0.7, ly = a2[1] - 2.3 + Math.sin(t * 3.1) * 0.22;
  r.box(lx, ly + 1.7, lz, 0.35, 1.6, 0.35, boot, 0);
  r.box(lx, ly, lz, 1.7, 2.1, 1.7, hex('#ffca7a'), t * 0.4);
  r.cone(lx, ly + 2.05, lz, 1.5, 1.1, boot, 4, 0.78);
  // scarf streaming behind
  for (let i = 0; i < 3; i++) {
    const d = 1.6 + i * 1.5;
    r.box(p.x - fx * d + rx * Math.sin(t * 6 - i) * 0.35, y + 8.9 - i * 0.45 + Math.sin(t * 7 - i * 1.4) * 0.3,
      p.z - fz * d + rz * Math.sin(t * 6 - i) * 0.35, 1.7 - i * 0.25, 0.55, 1.5, scarf, -h);
  }
  // head + wide hat
  const hx = p.x + fx * lean * 0.75, hz = p.z + fz * lean * 0.75;
  r.sphere(hx, y + 10.6, hz, 1.72, skin, 10, 7);
  r.cylinder(hx, y + 11.55, hz, 3.05, 0.42, hat, 12);
  r.cylinder(hx, y + 11.9, hz, 1.85, 1.55, hat, 10);
  r.cylinder(hx, y + 11.9, hz, 1.92, 0.55, scarf, 10);
}
export function drawVillager(r, v, t) {
  const h = v.heading, swing = Math.sin(v.stride) * 0.5;
  const y = v.y + Math.abs(Math.sin(v.stride)) * 0.3;
  limb(r, v.x, y + 4.3, v.z, 4.3, 1.4, hex('#6b5b4a'), swing, h, 0.95);
  limb(r, v.x, y + 4.3, v.z, 4.3, 1.4, hex('#6b5b4a'), -swing, h, -0.95);
  r.box(v.x, y + 4.1, v.z, 3.6, 4.4, 2.3, v.color, -h);
  limb(r, v.x, y + 8.2, v.z, 3.9, 1.2, v.color, -swing, h, 2.25);
  limb(r, v.x, y + 8.2, v.z, 3.9, 1.2, v.color, swing, h, -2.25);
  r.sphere(v.x, y + 10.1, v.z, 1.6, skin, 9, 6);
  r.cone(v.x, y + 11.2, v.z, 2.5, 2.4, v.hatColor, 9);
}
export function drawBuggy(r, v, t, driver) {
  const h = v.heading, fx = Math.sin(h), fz = Math.cos(h), rx = Math.cos(h), rz = -Math.sin(h);
  const y = v.y + Math.abs(Math.sin(t * 17)) * Math.min(0.35, Math.abs(v.speed) * 0.004);
  const body = hex('#c95d2e'), bodyD = hex('#a84a22'), cream = hex('#f2e3c6');
  r.box(v.x, y + 2.2, v.z, 8.6, 2.6, 15.5, body, -h);
  r.box(v.x + fx * 5.4, y + 4.4, v.z + fz * 5.4, 7.6, 1.7, 4.6, bodyD, -h);           // bonnet
  r.box(v.x - fx * 1.2, y + 4.6, v.z - fz * 1.2, 7.8, 2.2, 6.4, cream, -h);            // cab tub
  r.box(v.x - fx * 6.2, y + 4.6, v.z - fz * 6.2, 8.2, 3.4, 3.4, pack, -h);             // parcel crate
  r.box(v.x - fx * 6.2, y + 7.9, v.z - fz * 6.2, 6.8, 0.8, 2.8, hex('#f2e3c6'), -h);
  for (const s of [-1, 1]) { // headlamps + mudguards
    r.sphere(v.x + fx * 8 + rx * s * 3.1, y + 5.2, v.z + fz * 8 + rz * s * 3.1, 1.05, hex('#ffe9a8'), 8, 6);
    r.box(v.x + rx * s * 4.5 + fx * 5.2, y + 4.9, v.z + rz * s * 4.5 + fz * 5.2, 1.7, 0.7, 6.4, bodyD, -h);
    r.box(v.x + rx * s * 4.5 - fx * 5.2, y + 4.9, v.z + rz * s * 4.5 - fz * 5.2, 1.7, 0.7, 6.4, bodyD, -h);
  }
  // canopy on four posts
  for (const [ox, oz] of [[-3.6, 2.6], [3.6, 2.6], [-3.6, -4.4], [3.6, -4.4]])
    r.box(v.x + rx * ox + fx * oz, y + 6.4, v.z + rz * ox + fz * oz, 0.55, 5.4, 0.55, boot, 0);
  r.box(v.x - fx * 0.9, y + 11.7, v.z - fz * 0.9, 9.2, 0.75, 9.6, hex('#e5b84c'), -h);
  // wheels with spokes, spinning with speed
  for (const [ox, oz, steer] of [[-4.5, 5.2, 1], [4.5, 5.2, 1], [-4.5, -5.2, 0], [4.5, -5.2, 0]]) {
    const wx = v.x + rx * ox + fx * oz, wz = v.z + rz * ox + fz * oz;
    const wh = h + (steer ? v.steer * 0.42 : 0);
    const wfx = Math.sin(wh), wfz = Math.cos(wh);
    const seg = 10;
    for (let i = 0; i < seg; i++) {
      const a1 = v.wheelSpin + (i / seg) * Math.PI * 2, a2 = v.wheelSpin + ((i + 1) / seg) * Math.PI * 2;
      const P = (a, side) => [wx + wfx * Math.cos(a) * 2.55 + Math.cos(wh) * side, y + 2.55 + Math.sin(a) * 2.55, wz + wfz * Math.cos(a) * 2.55 - Math.sin(wh) * side];
      r.poly([P(a1, -0.85), P(a2, -0.85), P(a2, 0.85), P(a1, 0.85)], hex('#33302e'));
    }
    r.sphere(wx, y + 2.55, wz, 0.95, cream, 8, 6);
  }
  if (driver) { // courier seated, hands to the wheel
    const dx = v.x - fx * 0.6, dz = v.z - fz * 0.6;
    r.box(dx, y + 6.2, dz, 3.9, 4.4, 2.5, coat, -h);
    r.box(dx - fx * 2.1, y + 6.9, dz - fz * 2.1, 3.4, 4.1, 1.9, pack, -h);
    r.sphere(dx + fx * 0.4, y + 12.1, dz + fz * 0.4, 1.72, skin, 10, 7);
    r.cylinder(dx + fx * 0.4, y + 13.05, dz + fz * 0.4, 3.05, 0.42, hat, 12);
    r.cylinder(dx + fx * 0.4, y + 13.4, dz + fz * 0.4, 1.85, 1.55, hat, 10);
    for (const s of [-1, 1])
      r.box(dx + fx * 2.6 + rx * s * 1.9, y + 8.4, dz + fz * 2.6 + rz * s * 1.9, 1.25, 1.25, 4.6, coat, -h);
    r.cylinder(v.x + fx * 3.4, y + 7.6, v.z + fz * 3.4, 1.9, 0.5, boot, 10);
  }
}
export function drawDeer(r, d, t) {
  const h = d.heading, fx = Math.sin(h), fz = Math.cos(h), rx = Math.cos(h), rz = -Math.sin(h);
  const bound = d.speed > 2 ? Math.abs(Math.sin(d.stride)) * 1.6 : 0, y = d.y + bound;
  const body = hex('#a9744f'), pale = hex('#e8d3ae');
  r.box(d.x, y + 4.6, d.z, 3.4, 3.6, 8.6, body, -h);
  r.box(d.x + fx * 5.2, y + 6.8, d.z + fz * 5.2, 2.2, 4.6, 2.6, body, -h);
  r.box(d.x + fx * 6.6, y + 9.6, d.z + fz * 6.6, 2.3, 2.5, 3.6, body, -h);
  r.box(d.x + fx * 8.6, y + 9.3, d.z + fz * 8.6, 1.5, 1.4, 1.8, pale, -h);
  for (const s of [-1, 1]) { // antlers
    const ax = d.x + fx * 6.2 + rx * s * 1.1, az = d.z + fz * 6.2 + rz * s * 1.1;
    r.box(ax + rx * s * 0.8, y + 11.6, az + rz * s * 0.8, 0.4, 3.6, 0.4, pale, 0);
    r.box(ax + rx * s * 1.7, y + 13.2, az + rz * s * 1.7, 0.35, 2.4, 0.35, pale, 0);
  }
  for (const [ox, oz, ph] of [[-1.2, 3.4, 0], [1.2, 3.4, 0.4], [-1.2, -3.4, 3.1], [1.2, -3.4, 3.5]]) {
    const sw = Math.sin(d.stride + ph) * (d.speed > 2 ? 2.2 : 0.1);
    r.box(d.x + rx * ox + fx * (oz + sw * 0.5), y, d.z + rz * ox + fz * (oz + sw * 0.5), 1.05, 4.8, 1.05, body, -h);
  }
  r.cone(d.x - fx * 4.8, y + 6.4, d.z - fz * 4.8, 1.1, 2.6, pale, 6);
}
export function drawBird(r, b, t) {
  const flap = Math.sin(t * 9 + b.phase) * 2.6, h = b.heading;
  const fx = Math.sin(h), fz = Math.cos(h), rx = Math.cos(h), rz = -Math.sin(h);
  const col = hex('#f4f1de');
  r.poly([[b.x + fx * 2.6, b.y, b.z + fz * 2.6], [b.x - fx * 2.2, b.y + 0.4, b.z - fz * 2.2],
          [b.x + rx * 6.4, b.y + flap, b.z + rz * 6.4]], col, { flat: true });
  r.poly([[b.x + fx * 2.6, b.y, b.z + fz * 2.6], [b.x - rx * 6.4, b.y + flap, b.z - rz * 6.4],
          [b.x - fx * 2.2, b.y + 0.4, b.z - fz * 2.2]], hex('#e3ddca'), { flat: true });
}
