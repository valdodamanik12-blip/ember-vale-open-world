// The seven landmarks of Ember Vale, each built from renderer shapes, plus houses and props.
import { hex } from './render3d.js';
import { terrainHeight, addCollider } from './world.js';

const C = {
  wall: hex('#f2e3c6'), wall2: hex('#e8d3ae'), timber: hex('#7a4a2b'), roof: hex('#b5502f'),
  roof2: hex('#8c4a63'), stone: hex('#9a958c'), stoneD: hex('#76716a'), wood: hex('#8a5a34'),
  cream: hex('#f6ead2'), red: hex('#c0392b'), teal: hex('#2e7d7b'), gold: hex('#e5b84c'),
  purple: hex('#7d5ba6'), blue: hex('#3f6fb5'), leaf: hex('#4e8f4a'), dark: hex('#3a3230'),
};
export function registerColliders(landmarks) {
  for (const lm of landmarks) {
    const y = terrainHeight(lm.x, lm.z);
    lm.y = y;
    const r = { village: 16, market: 14, windmill: 13, shrine: 12, harbor: 15, tower: 17, observatory: 16 }[lm.kind];
    addCollider(lm.x, lm.z, r);
  }
}
function house(r, x, z, yaw, s = 1, roof = C.roof) {
  const y = terrainHeight(x, z);
  r.box(x, y - 1, z, 22 * s, 13 * s, 18 * s, C.wall, yaw);
  r.prismRoof(x, y + 12 * s, z, 26 * s, 9 * s, 21 * s, roof, yaw);
  // door + glowing windows on the front face
  const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  const front = (off, up, w, h, col) => {
    const cx = x + fx * 9.3 * s + rx * off * s, cz = z + fz * 9.3 * s + rz * off * s;
    r.box(cx, y + up * s, cz, w * s, h * s, 0.8, col, -yaw);
  };
  front(0, 0, 4.5, 8, C.timber);
  front(-6.5, 5, 3.6, 3.6, hex('#ffd98a')); front(6.5, 5, 3.6, 3.6, hex('#ffd98a'));
  r.box(x + rx * 6 * s, y + 16 * s, z + rz * 6 * s, 3 * s, 8 * s, 3 * s, C.stoneD, -yaw);
}
function stall(r, x, z, yaw, awning) {
  const y = terrainHeight(x, z);
  r.box(x, y, z, 14, 5, 8, C.wood, -yaw);
  for (const [ox, oz] of [[-6, -3.4], [6, -3.4], [-6, 3.4], [6, 3.4]]) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    r.box(x + ox * c + oz * s, y, z - ox * s + oz * c, 0.9, 11, 0.9, C.timber, 0);
  }
  r.prismRoof(x, y + 11, z, 16, 4.5, 10, awning, -yaw);
  for (let i = 0; i < 5; i++) r.sphere(x - 5 + i * 2.6, y + 6.2, z + 1.5, 1.25, [C.gold, C.red, C.leaf, hex('#e8873a'), C.purple][i], 7, 5);
}
function boat(r, x, y, z, yaw, hull) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const P = (lx, ly, lz) => [x + lx * c - lz * s, y + ly, z + lx * s + lz * c];
  r.poly([P(-4, 0, -11), P(4, 0, -11), P(2.6, 3.4, 9), P(0, 4.4, 14), P(-2.6, 3.4, 9)], hull);
  r.poly([P(-4, 0, -11), P(-2.6, 3.4, 9), P(-3.4, 3.4, -11)], hull);
  r.poly([P(4, 0, -11), P(3.4, 3.4, -11), P(2.6, 3.4, 9)], hull);
  r.box(x, y + 3, z - 2, 1, 17, 1, C.timber, 0);
  r.poly([P(0.4, 5, -2), P(0.4, 19, -2), P(0.4, 6, 8.5)], C.cream);
  r.poly([P(-0.4, 5, -2), P(-0.4, 6, 8.5), P(-0.4, 19, -2)], hex('#e8dcc0'));
}

export function drawLandmark(r, lm, t, dusk) {
  const { x, z } = lm, y = lm.y;
  if (lm.kind === 'village') {
    house(r, x - 34, z - 10, 0.5, 1.15); house(r, x + 30, z - 26, -0.4, 1, C.roof2);
    house(r, x - 8, z + 38, 3.0, 0.95); house(r, x + 44, z + 22, 2.4, 0.9, C.teal);
    // bunting strung between the rooftops for market day
    for (let i = 0; i < 9; i++) {
      const t0 = i / 9, bx = x - 30 + t0 * 62, bz = z - 14 + t0 * 30;
      const by = y + 24 - Math.sin(t0 * Math.PI) * 4.5;
      r.poly([[bx, by, bz], [bx + 4.6, by - 0.6, bz + 2.2], [bx + 2.3, by - 4.6, bz + 1.1]],
        [C.red, C.gold, C.teal, C.purple][i % 4], { flat: true });
    }
    r.cylinder(x, y, z, 7, 4, C.stone, 10); r.cylinder(x, y + 3.4, z, 5.6, 1, hex('#5fb3c9'), 10);
    r.box(x, y + 4, z, 1.2, 12, 1.2, C.timber, 0); r.cone(x, y + 15, z, 9, 6, C.roof, 8);
    signpost(r, x + 18, z + 44, 'HAVENBROOK');
  } else if (lm.kind === 'market') {
    const cols = [C.red, C.teal, C.gold, C.purple, hex('#e8873a'), C.blue];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      stall(r, x + Math.cos(a) * 34, z + Math.sin(a) * 34, -a + Math.PI / 2, cols[i]);
    }
    r.cylinder(x, y, z, 3.2, 26, C.timber, 8);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.sin(t * 0.7 + i) * 0.05;
      r.poly([[x, y + 25, z], [x + Math.cos(a) * 30, y + 17 + Math.sin(t * 2 + i) * 0.8, z + Math.sin(a) * 30],
              [x + Math.cos(a + 0.35) * 30, y + 17, z + Math.sin(a + 0.35) * 30]], cols[i % 6], { flat: true });
    }
    house(r, x - 58, z + 30, 0.9, 1); house(r, x + 56, z - 34, -2.2, 1.05, C.roof2);
  } else if (lm.kind === 'windmill') {
    r.cylinder(x, y - 2, z, 13, 34, C.cream, 12);
    r.cylinder(x, y + 18, z, 13.6, 3, C.red, 12);
    r.cone(x, y + 32, z, 15.5, 13, hex('#a0522d'), 12);
    r.box(x, y, z + 12.6, 5, 9, 1.4, C.timber, 0);
    r.box(x - 8, y + 22, z + 10, 3.4, 3.4, 1.2, hex('#ffd98a'), 0.6);
    const hubY = y + 38, hubZ = z + 14;
    r.sphere(x, hubY, hubZ, 2.4, C.timber, 8, 6);
    for (let i = 0; i < 4; i++) {
      const a = t * 0.55 + i * Math.PI / 2;
      const ex = x + Math.cos(a) * 27, ey = hubY + Math.sin(a) * 27;
      const px = -Math.sin(a) * 3.4, py = Math.cos(a) * 3.4;
      r.poly([[x, hubY, hubZ], [ex, ey, hubZ], [ex + px, ey + py, hubZ], [x + px * 0.25, hubY + py * 0.25, hubZ]], C.cream);
      r.poly([[x, hubY, hubZ - 0.4], [ex + px, ey + py, hubZ - 0.4], [ex, ey, hubZ - 0.4]], hex('#e3d3ae'));
    }
    house(r, x + 42, z + 26, -0.7, 0.9); stall(r, x - 40, z + 30, 0.4, C.gold);
  } else if (lm.kind === 'shrine') {
    for (const s of [-1, 1]) r.cylinder(x + s * 13, y, z, 2.6, 30, C.red, 8);
    r.box(x, y + 29, z, 38, 3.4, 4.4, C.red, 0); r.box(x, y + 22, z, 30, 2.6, 3.6, C.red, 0);
    r.box(x, y, z - 26, 30, 12, 20, C.wall2, 0); r.prismRoof(x, y + 12, z - 26, 35, 9, 24, C.purple, 0);
    r.sphere(x, y + 15, z - 13, 4.6, C.gold, 10, 7);
    for (let i = -2; i <= 2; i++) {
      r.cylinder(x + i * 11, y, z + 22 - Math.abs(i) * 3, 1.8, 8, C.stone, 7);
      r.box(x + i * 11, y + 8, z + 22 - Math.abs(i) * 3, 3.6, 3.6, 3.6, dusk > 0.35 ? hex('#ffca7a') : C.stoneD, 0.4);
      r.cone(x + i * 11, y + 11.6, z + 22 - Math.abs(i) * 3, 3.4, 2.6, C.stoneD, 4, 0.4);
    }
  } else if (lm.kind === 'harbor') {
    house(r, x - 46, z + 18, 1.2, 1, C.blue); house(r, x - 20, z + 48, 0.2, 0.9, C.teal);
    house(r, x + 34, z + 44, -0.5, 1.05);
    // pier into the water (east)
    for (let i = 0; i < 7; i++) r.box(x + 26 + i * 13, 4.6, z - 6, 13, 1.4, 11, C.wood, 0);
    for (let i = 0; i < 7; i++) for (const s of [-4.4, 4.4]) r.cylinder(x + 26 + i * 13, -2, z - 6 + s, 1.1, 7, C.timber, 6);
    boat(r, x + 66, 1.2 + Math.sin(t * 0.9) * 0.5, z + 26, 0.7, C.teal);
    boat(r, x + 96, 1.2 + Math.sin(t * 0.8 + 2) * 0.5, z - 34, -0.4, C.red);
    boat(r, x + 44, 1.2 + Math.sin(t * 1.1 + 4) * 0.4, z - 52, 2.6, C.blue);
    // little striped lighthouse on the point
    for (let i = 0; i < 5; i++) r.cylinder(x + 8, y + i * 7, z - 58, 6.4 - i * 0.55, 7, i % 2 ? C.cream : C.red, 10);
    r.cylinder(x + 8, y + 35, z - 58, 3.6, 5, hex('#ffe9a8'), 8); r.cone(x + 8, y + 40, z - 58, 5, 5, C.dark, 8);
    for (let i = 0; i < 6; i++) r.box(x - 30 + i * 9, y + 1.6, z - 18 + (i % 2) * 6, 5, 3.2, 5, C.wood, i * 0.4);
  } else if (lm.kind === 'tower') {
    for (let i = 0; i < 6; i++) r.cylinder(x, y - 2 + i * 13, z, 16 - i * 1.15, 13.4, i % 2 ? C.stone : C.stoneD, 12);
    r.cylinder(x, y + 76, z, 12.5, 4, C.timber, 12);
    const glow = dusk > 0.25;
    r.cylinder(x, y + 80, z, 8.6, 13, glow ? hex('#ffc46b') : hex('#ffe2ae'), 10);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; r.box(x + Math.cos(a) * 9, y + 79, z + Math.sin(a) * 9, 1.4, 15, 1.4, C.dark, 0); }
    r.cone(x, y + 93, z, 13.5, 15, C.roof, 12);
    r.sphere(x, y + 110, z, 2.6, C.gold, 8, 6);
    r.box(x, y, z + 15.4, 6, 11, 1.6, C.timber, 0);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.5; r.box(x + Math.cos(a) * 13.4, y + 34 + i * 9, z + Math.sin(a) * 13.4, 3, 4.4, 1.2, hex('#ffd98a'), -a); }
    house(r, x - 52, z + 30, 0.8, 0.95); stall(r, x + 48, z + 34, -0.6, C.red);
  } else if (lm.kind === 'observatory') {
    r.cylinder(x, y - 2, z, 17, 22, C.wall2, 12);
    r.sphere(x, y + 22, z, 16.5, C.blue, 14, 8);
    r.box(x + 9, y + 30, z + 9, 4, 20, 4, C.gold, 0.78);
    r.box(x, y, z + 16.4, 5.5, 10, 1.5, C.timber, 0);
    for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.4; r.box(x + Math.cos(a) * 16.6, y + 12, z + Math.sin(a) * 16.6, 3.2, 4.6, 1.2, hex('#bcd6ff'), -a); }
    house(r, x + 48, z + 24, -0.9, 0.9, C.purple);
    for (let i = 0; i < 7; i++) r.octa(x - 44 + i * 13, y + 7 + Math.sin(t * 1.4 + i) * 1.6, z + 52, 1.7, hex('#9fc2ff'), t + i);
  }
}
function signpost(r, x, z, _label) {
  const y = terrainHeight(x, z);
  r.box(x, y, z, 1.1, 11, 1.1, C.timber, 0);
  r.box(x + 3.4, y + 8.6, z, 8.5, 2.2, 0.7, C.wood, 0.3);
  r.box(x - 3.2, y + 6.2, z, 7.5, 2.2, 0.7, C.wood, -0.25);
}
export { house, stall, boat, signpost };
