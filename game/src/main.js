// Ember Vale — Courier of the Lantern Road. An open-world delivery adventure:
// cross the vale on foot or by buggy, follow the golden route, light the Great Lantern.
import { WORLD, LANDMARKS, ROUTE, BRANCH, RIVER } from './config.js';
import { terrainHeight, groundY, biomeColor, buildScenery, registerCollidersSafe, collide, distToRoad, distToRiver, hash2 } from './world.js';
import { Renderer, hex, mix } from './render3d.js';
import { drawLandmark, registerColliders } from './landmarks.js';
import { drawCourier, drawVillager, drawBuggy, drawDeer, drawBird } from './actors.js';
import { newRun, currentTarget, tryDeliver, updateDiscoveries, collectShards } from './quests.js';
import { SoundBank } from './audio.js';
import * as HUD from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
let W = 1280, H = 720;
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize); resize();

const scenery = buildScenery();
registerColliders(LANDMARKS);
for (const t of scenery.trees) if (t.s > 1.05) registerCollidersSafe(t.x, t.z, 2.1);
const renderer = new Renderer(ctx);
const sound = new SoundBank();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const S = {
  mode: 'title', // title | play | map | help | end
  t: 0, dayT: 0.30, elapsed: 0,
  run: newRun(),
  player: { x: -800, z: 716, y: 0, vy: 0, heading: 2.35, speed: 0, stride: 0, stamina: 1, grounded: true },
  buggy: { x: -772, z: 700, y: 0, heading: 2.35, speed: 0, steer: 0, wheelSpin: 0 },
  driving: false,
  cam: { yaw: 0, pitch: 0.34, dist: 74, x: 0, y: 80, z: 0 },
  keys: new Set(), toast: null, prompt: '', particles: [],
  villagers: [], deer: [], birds: [], clouds: [],
  stepAcc: 0, interactCooldown: 0,
};
S.player.y = groundY(S.player.x, S.player.z);
S.buggy.y = groundY(S.buggy.x, S.buggy.z);
S.cam.yaw = S.player.heading + Math.PI;

const villagerLooks = [
  [hex('#b5502f'), hex('#e5b84c')], [hex('#3f6fb5'), hex('#f2e3c6')], [hex('#7d5ba6'), hex('#e4572e')],
  [hex('#4e8f4a'), hex('#b5502f')], [hex('#d96f4e'), hex('#2e7d7b')], [hex('#8c4a63'), hex('#e5b84c')],
];
const villagerLines = [
  '“Mind the bridge planks, courier — they sing when the river is high.”',
  '“Five parcels? The Tower keeper will owe you a feast.”',
  '“Ember shards hum near the road. Follow the sound, not just the map.”',
  '“Your buggy? She climbs better than she looks. Mostly.”',
  '“Dusk is when the vale is prettiest. And when the lanterns earn their keep.”',
  '“If you reach the Observatory, tell them the comet owes me money.”',
];
LANDMARKS.forEach((lm, i) => {
  for (let k = 0; k < 2; k++) {
    const a = hash2(i * 7 + k, k * 13) * Math.PI * 2;
    S.villagers.push({
      x: lm.x + Math.cos(a) * 44, z: lm.z + Math.sin(a) * 44, y: 0, heading: a, stride: k * 2,
      home: lm, phase: hash2(i, k) * 9, color: villagerLooks[(i + k) % 6][0], hatColor: villagerLooks[(i + k) % 6][1],
      line: villagerLines[(i + k) % villagerLines.length],
    });
  }
});
for (let i = 0; i < 9; i++) {
  const x = -600 + hash2(i, 3) * 1300, z = -500 + hash2(i, 8) * 1100;
  S.deer.push({ x, z, y: groundY(x, z), heading: hash2(i, 5) * 6.28, speed: 0, stride: i, timer: i * 1.7 });
}
for (let i = 0; i < 14; i++) S.birds.push({ cx: -500 + hash2(i, 21) * 1200, cz: -600 + hash2(i, 22) * 1200, r: 90 + hash2(i, 23) * 160, h: 120 + hash2(i, 24) * 90, phase: i * 1.3, speed: 0.05 + hash2(i, 25) * 0.05 });
for (let i = 0; i < 26; i++) S.clouds.push({ x: (hash2(i, 31) * 2 - 1) * 1500, z: (hash2(i, 32) * 2 - 1) * 1500, y: 300 + hash2(i, 33) * 130, s: 60 + hash2(i, 34) * 110 });

function toast(title, body = '', secs = 4.2) { S.toast = { title, body, ttl: secs, total: secs }; }
function burst(x, y, z, color, n = 16, spread = 9) {
  for (let i = 0; i < n; i++) S.particles.push({
    x, y, z, vx: (Math.random() - 0.5) * spread, vy: Math.random() * 13 + 4, vz: (Math.random() - 0.5) * spread,
    life: 0.9 + Math.random() * 0.7, color,
  });
}

// ---------- input ----------
window.addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  sound.ensure();
  if (e.repeat) return;
  S.keys.add(e.code);
  if (S.mode === 'title' && (e.code === 'Enter' || e.code === 'Space')) startRun();
  else if (e.code === 'KeyM') S.mode = S.mode === 'map' ? 'play' : (S.mode === 'play' ? 'map' : S.mode);
  else if (e.code === 'KeyP') S.mode = S.mode === 'help' ? 'play' : (S.mode === 'play' ? 'help' : S.mode);
  else if (e.code === 'Escape') { if (S.mode === 'map' || S.mode === 'help') S.mode = 'play'; }
  else if (e.code === 'KeyN') toast(sound.toggle() ? 'Sound on' : 'Sound off', '', 1.6);
  else if (e.code === 'KeyH' && S.driving) { sound.horn(); for (const d of S.deer) if (Math.hypot(d.x - S.buggy.x, d.z - S.buggy.z) < 160) d.timer = 0; }
  else if (e.code === 'KeyR' && S.mode !== 'title') resetRun();
  else if (e.code === 'Enter' && S.mode === 'end') { S.mode = 'play'; }
  else if (e.code === 'KeyE' && S.mode === 'play') interact();
});
window.addEventListener('keyup', (e) => S.keys.delete(e.code));
let dragging = false, lastMX = 0, lastMY = 0, downAt = 0, downX = 0, downY = 0;
canvas.addEventListener('pointerdown', (e) => {
  sound.ensure(); dragging = true; lastMX = downX = e.clientX; lastMY = downY = e.clientY; downAt = performance.now();
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  S.cam.yaw -= (e.clientX - lastMX) * 0.0052;
  S.cam.pitch = Math.max(0.06, Math.min(1.15, S.cam.pitch + (e.clientY - lastMY) * 0.004));
  lastMX = e.clientX; lastMY = e.clientY;
});
canvas.addEventListener('pointerup', (e) => {
  dragging = false;
  const quick = performance.now() - downAt < 350 && Math.hypot(e.clientX - downX, e.clientY - downY) < 8;
  if (quick && S.mode === 'title') startRun();
  else if (quick && S.mode === 'play') interact();
});
canvas.addEventListener('wheel', (e) => { S.cam.dist = Math.max(34, Math.min(150, S.cam.dist + Math.sign(e.deltaY) * 9)); }, { passive: true });

function startRun() {
  if (S.mode !== 'title') return;
  S.mode = 'play'; S.elapsed = 0;
  toast('◆  First parcel: moon-peaches for Copperleaf Market', 'Follow the golden route on your map — or take the buggy parked beside you (E).', 5.5);
  status.textContent = 'Run started. Deliver moon-peaches to Copperleaf Market.';
}
function resetRun() {
  S.run = newRun(); S.elapsed = 0; S.driving = false; S.mode = 'play'; S.dayT = 0.30;
  Object.assign(S.player, { x: -800, z: 716, vy: 0, heading: 2.35, speed: 0, stamina: 1 });
  Object.assign(S.buggy, { x: -772, z: 700, heading: 2.35, speed: 0 });
  S.player.y = groundY(S.player.x, S.player.z); S.buggy.y = groundY(S.buggy.x, S.buggy.z);
  S.cam.yaw = S.player.heading + Math.PI;
  toast('A new run begins', 'Five parcels, one vale, dusk coming.', 3.5);
}
function focusPos() { return S.driving ? S.buggy : S.player; }
function interact() {
  if (S.interactCooldown > 0) return;
  S.interactCooldown = 0.35;
  const p = S.player;
  if (S.driving) {
    S.driving = false; sound.engineOff();
    p.x = S.buggy.x + Math.cos(S.buggy.heading) * 11; p.z = S.buggy.z - Math.sin(S.buggy.heading) * 11;
    p.y = groundY(p.x, p.z); p.heading = S.buggy.heading;
    toast('You hop out', 'The buggy waits where you leave it.', 2.2);
    return;
  }
  const delivered = tryDeliver(S.run, p.x, p.z);
  if (delivered) {
    sound.deliver(); if (p.x > 300 && p.z < -300) sound.bell();
    burst(p.x, p.y + 16, p.z, '#ffca7a', 42, 16);
    toast(delivered.title, delivered.body, 6);
    status.textContent = delivered.title;
    if (delivered.done) { S.mode = 'end'; }
    return;
  }
  if (Math.hypot(p.x - S.buggy.x, p.z - S.buggy.z) < 24) {
    S.driving = true; S.cam.dist = Math.max(S.cam.dist, 92);
    toast('»  The courier buggy', 'W/S drive · A/D steer · Space handbrake · E step out', 3.2);
    return;
  }
  const shrine = LANDMARKS.find(l => l.id === 'shrine');
  if (Math.hypot(p.x - shrine.x, p.z - shrine.z) < 52) { sound.bell(); toast('♪  The ninth bell rings', 'Birdsong answers from every hillside, exactly as promised.', 4); return; }
  const v = S.villagers.find(v => Math.hypot(p.x - v.x, p.z - v.z) < 26);
  if (v) { toast(`A ${v.home.name} local says…`, v.line, 4.5); return; }
  const t = currentTarget(S.run);
  if (t) toast('Nothing to hand over here', `${t.parcel} goes to ${t.lm.name}, ${Math.round(Math.hypot(p.x - t.x, p.z - t.z))} m away.`, 3);
}

// ---------- update ----------
const key = (...codes) => codes.some(c => S.keys.has(c));
function update(dt) {
  S.t += dt;
  if (S.toast) { S.toast.ttl -= dt; if (S.toast.ttl <= 0) S.toast = null; }
  S.interactCooldown = Math.max(0, S.interactCooldown - dt);
  // villagers stroll around their landmark; deer graze and bound; birds circle
  for (const v of S.villagers) {
    const a = S.t * 0.07 + v.phase;
    const tx = v.home.x + Math.cos(a) * 46, tz = v.home.z + Math.sin(a) * 46;
    v.heading = Math.atan2(tx - v.x, tz - v.z);
    v.x += (tx - v.x) * dt * 0.55; v.z += (tz - v.z) * dt * 0.55;
    v.y = groundY(v.x, v.z); v.stride += dt * 6;
  }
  const fp = focusPos();
  for (const d of S.deer) {
    d.timer -= dt;
    const near = Math.hypot(fp.x - d.x, fp.z - d.z) < 85;
    if (near && d.speed < 30) { d.heading = Math.atan2(d.x - fp.x, d.z - fp.z); d.speed = 34; d.timer = 2.4; }
    else if (d.timer <= 0) { d.heading += (hash2(d.x | 0, S.t | 0) - 0.5) * 2.4; d.speed = hash2(d.z | 0, S.t | 0) < 0.45 ? 0 : 9; d.timer = 2 + hash2(d.x | 0, 7) * 3; }
    d.x += Math.sin(d.heading) * d.speed * dt; d.z += Math.cos(d.heading) * d.speed * dt;
    d.x = Math.max(-1150, Math.min(1150, d.x)); d.z = Math.max(-1150, Math.min(1150, d.z));
    d.y = groundY(d.x, d.z); d.stride += dt * (2 + d.speed * 0.32);
    if (d.speed > 20) d.speed = Math.max(10, d.speed - dt * 9);
  }
  for (const c of S.clouds) { c.x += dt * 7; if (c.x > 1650) c.x = -1650; }
  for (let i = S.particles.length - 1; i >= 0; i--) {
    const pt = S.particles[i];
    pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.z += pt.vz * dt; pt.vy -= 15 * dt;
    if (pt.life <= 0) S.particles.splice(i, 1);
  }
  if (S.mode !== 'play' && S.mode !== 'end') { updateCamera(dt, true); return; }
  S.elapsed += dt;
  S.dayT = (S.dayT + dt / 540) % 1; // a full day in nine minutes
  const p = S.player, b = S.buggy;
  const camFwd = [-Math.sin(S.cam.yaw), -Math.cos(S.cam.yaw)];
  const camRight = [Math.cos(S.cam.yaw), -Math.sin(S.cam.yaw)];
  if (S.driving) {
    const throttle = (key('KeyW', 'ArrowUp') ? 1 : 0) - (key('KeyS', 'ArrowDown') ? 1 : 0);
    const steerIn = (key('KeyA', 'ArrowLeft') ? 1 : 0) - (key('KeyD', 'ArrowRight') ? 1 : 0);
    b.steer += (steerIn - b.steer) * Math.min(1, dt * 7);
    const offroad = distToRoad(b.x, b.z) > 20;
    const topSpeed = offroad ? 62 : 96;
    if (throttle) b.speed += throttle * (throttle > 0 ? 46 : 60) * dt;
    b.speed -= b.speed * (key('Space') ? 2.6 : 0.32) * dt;
    b.speed = Math.max(-34, Math.min(topSpeed, b.speed));
    if (Math.abs(b.speed) > 0.4) b.heading += b.steer * dt * 1.05 * Math.sign(b.speed) * Math.min(1, Math.abs(b.speed) / 42);
    const ox = b.x, oz = b.z;
    b.x += Math.sin(b.heading) * b.speed * dt; b.z += Math.cos(b.heading) * b.speed * dt;
    collide(b, 7.5);
    b.y = groundY(b.x, b.z);
    b.wheelSpin += (b.speed * dt) / 2.55;
    S.run.distance += Math.hypot(b.x - ox, b.z - oz);
    p.x = b.x; p.z = b.z; p.y = b.y; p.heading = b.heading;
    if (Math.abs(b.speed) > 26 && Math.random() < 0.55)
      S.particles.push({ x: b.x - Math.sin(b.heading) * 8, y: b.y + 2, z: b.z - Math.cos(b.heading) * 8, vx: (Math.random() - 0.5) * 6, vy: 4 + Math.random() * 5, vz: (Math.random() - 0.5) * 6, life: 0.8, color: offroad ? '#c9a86a' : '#d8cdb4' });
    sound.engine(b.speed / 96);
    S.prompt = '';
  } else {
    let mx = 0, mz = 0;
    if (key('KeyW', 'ArrowUp')) { mx += camFwd[0]; mz += camFwd[1]; }
    if (key('KeyS', 'ArrowDown')) { mx -= camFwd[0]; mz -= camFwd[1]; }
    if (key('KeyD', 'ArrowRight')) { mx += camRight[0]; mz += camRight[1]; }
    if (key('KeyA', 'ArrowLeft')) { mx -= camRight[0]; mz -= camRight[1]; }
    const len = Math.hypot(mx, mz);
    const inWater = p.y < WORLD.waterY + 0.4;
    const sprint = key('ShiftLeft', 'ShiftRight') && p.stamina > 0.02 && len > 0;
    const targetSpeed = len ? (inWater ? 13 : sprint ? 47 : 27) : 0;
    p.speed += (targetSpeed - p.speed) * Math.min(1, dt * 8);
    if (sprint) p.stamina = Math.max(0, p.stamina - dt * 0.24);
    else p.stamina = Math.min(1, p.stamina + dt * 0.16);
    if (len) {
      const want = Math.atan2(mx / len, mz / len);
      let diff = want - p.heading;
      while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
      p.heading += diff * Math.min(1, dt * 11);
      const ox = p.x, oz = p.z;
      p.x += (mx / len) * p.speed * dt; p.z += (mz / len) * p.speed * dt;
      collide(p, 2.6);
      S.run.distance += Math.hypot(p.x - ox, p.z - oz);
      p.stride += dt * (3 + p.speed * 0.34);
      S.stepAcc += p.speed * dt;
      if (S.stepAcc > 13 && p.grounded) { S.stepAcc = 0; sound.footstep(sprint); }
      if (sprint && Math.random() < 0.3)
        S.particles.push({ x: p.x, y: p.y + 1, z: p.z, vx: (Math.random() - 0.5) * 4, vy: 2.5, vz: (Math.random() - 0.5) * 4, life: 0.55, color: '#d8cdb4' });
    }
    const ground = groundY(p.x, p.z);
    if (key('Space') && p.grounded) { p.vy = 30; p.grounded = false; sound.jump(); }
    if (!p.grounded || p.y > ground) {
      p.vy -= 78 * dt; p.y += p.vy * dt;
      if (p.y <= ground) { p.y = ground; p.vy = 0; if (!p.grounded) sound.land(); p.grounded = true; }
    } else p.y = ground;
    // context prompt
    const t = currentTarget(S.run);
    if (t && Math.hypot(p.x - t.x, p.z - t.z) < 46) S.prompt = `E — deliver to ${t.lm.name}`;
    else if (Math.hypot(p.x - b.x, p.z - b.z) < 24) S.prompt = 'E — drive the courier buggy';
    else if (S.villagers.some(v => Math.hypot(p.x - v.x, p.z - v.z) < 26)) S.prompt = 'E — chat with a local';
    else S.prompt = '';
  }
  // world reactions
  const found = updateDiscoveries(S.run, fp.x, fp.z);
  if (found) { sound.discover(); toast(`✦  Discovered: ${found.name}`, found.blurb, 4.6); }
  const got = collectShards(S.run, fp.x, fp.z, fp.y);
  if (got) { sound.shard(); burst(fp.x, fp.y + 12, fp.z, '#ff9d3c', 22, 11); toast(`✦  Ember shard ${S.run.shardCount} of ${S.run.shards.length}`, '', 2.4); }
  sound.updateMusic(S.driving);
  updateCamera(dt, false);
}
function updateCamera(dt, scenic) {
  const fp = focusPos();
  if (scenic && S.mode === 'title' && !shot) {
    const a = S.t * 0.045 + 2.2;
    S.cam.x = fp.x + Math.cos(a) * 190; S.cam.z = fp.z + Math.sin(a) * 190;
    S.cam.y = fp.y + 86;
    S.cam.yaw = Math.atan2(-(fp.x - S.cam.x), -(fp.z - S.cam.z)) + Math.PI;
    // look toward the player: forward = (-sin yaw, -cos yaw) must equal dir to player
    S.cam.yaw = Math.atan2(-(fp.x - S.cam.x), -(fp.z - S.cam.z));
    S.cam.pitch = 0.30;
    return;
  }
  const dist = S.cam.dist;
  const back = [-Math.sin(S.cam.yaw), -Math.cos(S.cam.yaw)]; // camera forward
  const tx = fp.x - back[0] * Math.cos(S.cam.pitch) * dist;
  const tz = fp.z - back[1] * Math.cos(S.cam.pitch) * dist;
  const ty = fp.y + 13 + Math.sin(S.cam.pitch) * dist;
  const k = scenic ? 1 : Math.min(1, dt * 7);
  S.cam.x += (tx - S.cam.x) * k; S.cam.z += (tz - S.cam.z) * k; S.cam.y += (ty - S.cam.y) * k;
  S.cam.y = Math.max(S.cam.y, groundY(S.cam.x, S.cam.z) + 7);
}

// ---------- sky & scene ----------
function skyPalette() {
  const sunA = (S.dayT - 0.25) * Math.PI * 2; // sunrise .25, noon .5, sunset .75
  const elev = Math.sin(sunA);
  const day = Math.max(0, Math.min(1, elev * 1.6 + 0.25));
  const dusk = Math.max(0, 1 - Math.abs(elev) * 3.2);
  const top = mix(mix(hex('#1c2440'), hex('#3f7fc4'), day), hex('#5a4a8a'), dusk * 0.55);
  const horizon = mix(mix(hex('#2c3454'), hex('#bfe0f2'), day), hex('#ffb37a'), dusk * 0.8);
  const fog = mix(horizon, hex('#ffffff'), 0.12);
  const sunDir = [Math.cos(sunA) * 0.75, Math.max(0.12, elev), 0.45];
  const ambient = 0.30 + day * 0.22;
  return { top, horizon, fog, sunDir, ambient, dusk, day, elev, sunA };
}
function drawSky(pal) {
  renderer.begin(W, H, S.cam, pal.sunDir, pal.fog, pal.ambient);
  const grad = ctx.createLinearGradient(0, 0, 0, H * 0.78);
  grad.addColorStop(0, `rgb(${pal.top[0] | 0},${pal.top[1] | 0},${pal.top[2] | 0})`);
  grad.addColorStop(1, `rgb(${pal.horizon[0] | 0},${pal.horizon[1] | 0},${pal.horizon[2] | 0})`);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  // sun disc + glow, projected from its direction
  const sunPos = [S.cam.x + pal.sunDir[0] * 3000, S.cam.y + pal.sunDir[1] * 3000, S.cam.z + pal.sunDir[2] * 3000];
  const sp = renderer.project(sunPos[0], sunPos[1], sunPos[2]);
  if (sp && pal.elev > -0.12) {
    const g = ctx.createRadialGradient(sp.x, sp.y, 4, sp.x, sp.y, 190);
    g.addColorStop(0, 'rgba(255,240,200,0.95)'); g.addColorStop(0.18, 'rgba(255,214,140,0.55)'); g.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = g; ctx.fillRect(sp.x - 200, sp.y - 200, 400, 400);
    ctx.fillStyle = '#fff6da'; ctx.beginPath(); ctx.arc(sp.x, sp.y, 30, 0, Math.PI * 2); ctx.fill();
  }
  if (pal.day < 0.45) { // stars come out
    ctx.fillStyle = `rgba(255,255,255,${(0.45 - pal.day) * 1.6})`;
    for (let i = 0; i < 130; i++) {
      const x = hash2(i, 41) * W, y = hash2(i, 42) * H * 0.5;
      ctx.fillRect(x, y, hash2(i, 43) > 0.85 ? 2.4 : 1.4, 1.4);
    }
  }
}
function ribbon(line, width, yFn, color, alpha = 1) {
  for (const [x, z] of line) {
    const y = yFn(x, z), disc = [];
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; disc.push([x + Math.cos(a) * width / 2, y, z + Math.sin(a) * width / 2]); }
    renderer.poly(disc, typeof color === 'function' ? color(x, z) : color, { alpha, flat: true });
  }
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i], [bx, bz] = line[i + 1];
    const len = Math.hypot(bx - ax, bz - az), steps = Math.max(1, Math.ceil(len / 30));
    for (let s = 0; s < steps; s++) {
      const t0 = s / steps, t1 = (s + 1) / steps;
      const x0 = ax + (bx - ax) * t0, z0 = az + (bz - az) * t0;
      const x1 = ax + (bx - ax) * t1, z1 = az + (bz - az) * t1;
      const px = -(bz - az) / len, pz = (bx - ax) / len, hw = width / 2;
      const y0 = yFn(x0, z0), y1 = yFn(x1, z1);
      renderer.poly([
        [x0 + px * hw, y0, z0 + pz * hw], [x0 - px * hw, y0, z0 - pz * hw],
        [x1 - px * hw, y1, z1 - pz * hw], [x1 + px * hw, y1, z1 + pz * hw],
      ], typeof color === 'function' ? color(x0, z0) : color, { alpha, flat: true });
    }
  }
}
function drawScene(pal) {
  renderer.begin(W, H, S.cam, pal.sunDir, pal.fog, pal.ambient);
  const cam = S.cam;
  // terrain
  const step = 40, R = 1450;
  const x0 = Math.max(-WORLD.half, Math.floor((cam.x - R) / step) * step);
  const x1 = Math.min(WORLD.half, cam.x + R);
  const z0 = Math.max(-WORLD.half, Math.floor((cam.z - R) / step) * step);
  const z1 = Math.min(WORLD.half, cam.z + R);
  for (let x = x0; x < x1; x += step) for (let z = z0; z < z1; z += step) {
    const cx = x + step / 2, cz = z + step / 2;
    if (Math.hypot(cx - cam.x, cz - cam.z) > R) continue;
    const h00 = terrainHeight(x, z), h10 = terrainHeight(x + step, z), h11 = terrainHeight(x + step, z + step), h01 = terrainHeight(x, z + step);
    const slope = Math.max(Math.abs(h10 - h00), Math.abs(h01 - h00)) / step;
    const col = biomeColor(cx, cz, (h00 + h11) / 2, slope);
    renderer.poly([[x, h00, z], [x, h01, z + step], [x + step, h11, z + step], [x + step, h10, z]], col);
  }
  // water: river ribbon + eastern sea
  const waterCol = mix(hex('#2e7fa8'), hex('#7fc4de'), pal.day * 0.5);
  ribbon(RIVER, 74, () => WORLD.waterY, waterCol, 0.86);
  renderer.poly([[905, WORLD.waterY, -760], [1300, WORLD.waterY, -760], [1300, WORLD.waterY, 420], [905, WORLD.waterY, 420]], waterCol, { alpha: 0.88 });
  // roads: dark edge, pale centre, wooden deck where they bridge the river
  for (const line of [ROUTE, BRANCH]) {
    ribbon(line, 19, (x, z) => terrainHeight(x, z) + 0.32, hex('#8a6a48'));
    ribbon(line, 14.5, (x, z) => terrainHeight(x, z) + 0.5,
      (x, z) => distToRiver(x, z) < 58 ? hex('#9c7248') : hex('#d9bd8a'));
  }
  // bridge rails
  for (const line of [ROUTE, BRANCH]) {
    for (let i = 0; i < line.length - 1; i++) {
      const [ax, az] = line[i], [bx, bz] = line[i + 1];
      const len = Math.hypot(bx - ax, bz - az);
      for (let d = 0; d < len; d += 17) {
        const x = ax + (bx - ax) * (d / len), z = az + (bz - az) * (d / len);
        if (distToRiver(x, z) > 62) continue;
        const px = -(bz - az) / len, pz = (bx - ax) / len, y = terrainHeight(x, z);
        for (const s of [-8.6, 8.6]) renderer.box(x + px * s, y, z + pz * s, 1, 6.5, 1, hex('#7a4a2b'), 0);
      }
    }
  }
  // scenery, culled by distance
  const near = (x, z, d) => Math.hypot(x - cam.x, z - cam.z) < d;
  for (const t of scenery.trees) {
    if (!near(t.x, t.z, 980)) continue;
    const s = t.s;
    renderer.box(t.x, t.h - 1, t.z, 1.7 * s, 8 * s, 1.7 * s, hex('#6b4530'), t.rot);
    if (t.pine) {
      const green = hex('#2f6b46');
      renderer.cone(t.x, t.h + 5 * s, t.z, 8.5 * s, 15 * s, green, 7, t.rot);
      renderer.cone(t.x, t.h + 13 * s, t.z, 6.2 * s, 13 * s, hex('#357a4f'), 7, t.rot + 0.4);
      renderer.cone(t.x, t.h + 21 * s, t.z, 3.8 * s, 10 * s, hex('#3f8a5a'), 7, t.rot + 0.8);
    } else {
      const leaf = t.autumn ? hex('#c47a34') : hex('#4e8f4a');
      const leaf2 = t.autumn ? hex('#d99a44') : hex('#5da354');
      renderer.sphere(t.x, t.h + 13 * s, t.z, 8.6 * s, leaf, 8, 6);
      renderer.sphere(t.x + 4.5 * s, t.h + 10 * s, t.z + 2 * s, 5.8 * s, leaf2, 7, 5);
      renderer.sphere(t.x - 4 * s, t.h + 16.5 * s, t.z - 2 * s, 5.2 * s, leaf2, 7, 5);
    }
  }
  for (const rk of scenery.rocks) if (near(rk.x, rk.z, 800))
    renderer.sphere(rk.x, rk.h + rk.s * 0.4, rk.z, rk.s * 1.9, hex('#8d8880'), 7, 5);
  for (const f of scenery.flowers) if (near(f.x, f.z, 330))
    renderer.octa(f.x, f.h + 0.9, f.z, 0.55, hex(f.c), S.t);
  for (const l of scenery.lamps) {
    if (!near(l.x, l.z, 900)) continue;
    renderer.box(l.x, l.h, l.z, 0.8, 11, 0.8, hex('#4a3428'), 0);
    renderer.box(l.x, l.h + 11, l.z, 2.1, 2.6, 2.1, pal.dusk > 0.2 || pal.day < 0.5 ? hex('#ffca7a') : hex('#e8dcc0'), 0.4);
    renderer.cone(l.x, l.h + 13.6, l.z, 2.2, 1.8, hex('#4a3428'), 4, 0.78);
  }
  for (const lm of LANDMARKS) if (near(lm.x, lm.z, 1750)) drawLandmark(renderer, lm, S.t, pal.dusk);
  // shards: floating ember crystals with a light pillar
  for (const s of S.run.shards) {
    if (s.taken || !near(s.x, s.z, 1100)) continue;
    const bobY = s.y + 9 + Math.sin(S.t * 2.2 + s.x) * 1.6;
    renderer.octa(s.x, bobY, s.z, 2.6, hex('#ff9d3c'), S.t * 1.6);
    renderer.poly([[s.x - 1.1, s.y, s.z], [s.x + 1.1, s.y, s.z], [s.x + 1.1, bobY + 26, s.z], [s.x - 1.1, bobY + 26, s.z]],
      hex('#ffb35c'), { alpha: 0.20, flat: true });
  }
  // objective beacon pillar at the delivery landmark
  const target = currentTarget(S.run);
  if (target && S.mode !== 'title') {
    const lm = target.lm, base = lm.y;
    for (let i = 0; i < 3; i++) {
      const a = S.t * 0.9 + i * Math.PI * 2 / 3;
      renderer.poly([
        [lm.x + Math.cos(a) * 15, base, lm.z + Math.sin(a) * 15],
        [lm.x + Math.cos(a + 0.5) * 15, base, lm.z + Math.sin(a + 0.5) * 15],
        [lm.x + Math.cos(a + 0.5) * 15, base + 150, lm.z + Math.sin(a + 0.5) * 15],
        [lm.x + Math.cos(a) * 15, base + 150, lm.z + Math.sin(a) * 15],
      ], hex('#ffca7a'), { alpha: 0.13, flat: true });
    }
    renderer.octa(lm.x, base + 34 + Math.sin(S.t * 2.4) * 3, lm.z, 4.2, hex('#ffca7a'), S.t * 2);
  }
  for (const v of S.villagers) if (near(v.x, v.z, 700)) drawVillager(renderer, v, S.t);
  for (const d of S.deer) if (near(d.x, d.z, 800)) drawDeer(renderer, d, S.t);
  for (const b of S.birds) {
    const a = S.t * b.speed * Math.PI * 2 + b.phase;
    drawBird(renderer, { x: b.cx + Math.cos(a) * b.r, y: b.h + Math.sin(S.t * 0.7 + b.phase) * 7, z: b.cz + Math.sin(a) * b.r, heading: Math.atan2(-Math.sin(a), Math.cos(a)) + Math.PI / 2, phase: b.phase }, S.t);
  }
  for (const c of S.clouds) {
    if (!near(c.x, c.z, 2400)) continue;
    const col = mix(hex('#ffffff'), hex('#ffb37a'), pal.dusk * 0.6);
    renderer.sphere(c.x, c.y, c.z, c.s * 0.42, col, 8, 5);
    renderer.sphere(c.x + c.s * 0.5, c.y - 4, c.z + 8, c.s * 0.32, col, 8, 5);
    renderer.sphere(c.x - c.s * 0.5, c.y - 5, c.z - 6, c.s * 0.30, col, 8, 5);
  }
  drawBuggy(renderer, S.buggy, S.t, S.driving);
  if (!S.driving) drawCourier(renderer, S.player, S.t);
  for (const pt of S.particles) renderer.octa(pt.x, pt.y, pt.z, 0.55, hex(pt.color), S.t * 4);
  renderer.flush();
  // soft contact shadows
  ctx.fillStyle = 'rgba(20,30,20,0.30)';
  for (const [x, y, z, r] of [[S.player.x, S.player.y, S.player.z, 4.4], [S.buggy.x, S.buggy.y, S.buggy.z, 10]]) {
    const pr = renderer.project(x, groundY(x, z) + 0.4, z);
    if (pr) { ctx.beginPath(); ctx.ellipse(pr.x, pr.y, r * pr.scale * 0.62, r * pr.scale * 0.24, 0, 0, Math.PI * 2); ctx.fill(); }
  }
}

// ---------- frame ----------
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (S.mode !== 'map' && S.mode !== 'help') update(dt);
  else { S.t += dt; if (S.toast) S.toast.ttl -= dt; }
  const pal = skyPalette();
  drawSky(pal);
  drawScene(pal);
  const fp = focusPos();
  if (S.mode === 'title') HUD.drawTitle(ctx, W, H);
  else if (S.mode === 'map' || S.mode === 'help') { /* overlay only */ }
  else {
    HUD.drawQuestTracker(ctx, W, S.run, fp.x, fp.z);
    HUD.drawCompass(ctx, W, S.driving ? S.buggy.heading : S.player.heading, S.run, fp.x, fp.z);
    HUD.drawMinimap(ctx, W, S.run, fp.x, fp.z, S.driving ? S.buggy.heading : S.player.heading);
    HUD.drawBottomBar(ctx, W, H, { driving: S.driving, speed: S.buggy.speed, stamina: S.player.stamina, prompt: S.prompt });
    const t = currentTarget(S.run);
    if (t && S.mode === 'play') {
      const proj = renderer.project(t.x, t.lm.y + 52, t.z);
      if (proj && proj.x > 60 && proj.x < W - 60 && proj.y > 70 && proj.y < H - 60)
        HUD.drawObjectiveMarker(ctx, proj, Math.hypot(fp.x - t.x, fp.z - t.z), t.lm.name);
    }
  }
  HUD.drawToast(ctx, W, S.toast);
  if (S.mode === 'map') HUD.drawFullMap(ctx, W, H, S.run, fp.x, fp.z, S.driving ? S.buggy.heading : S.player.heading);
  if (S.mode === 'help') HUD.drawHelp(ctx, W, H);
  if (S.mode === 'end') HUD.drawEndCard(ctx, W, H, S.run, S.elapsed);
}

// Screenshot poses (?shot=…): real game states, staged for the entry's screenshots.
function stageShot() {
  if (!shot) return;
  const p = S.player, b = S.buggy;
  if (shot === 'title') {
    S.mode = 'title'; S.dayT = 0.685; // golden hour over Havenbrook
    Object.assign(p, { x: -712, z: 664, heading: 2.35 }); p.y = groundY(p.x, p.z);
    Object.assign(b, { x: -678, z: 636, heading: 2.35 }); b.y = groundY(b.x, b.z);
    S.cam.x = -892; S.cam.z = 862; S.cam.y = p.y + 112;
    S.cam.yaw = Math.atan2(-(-540 - S.cam.x), -(500 - S.cam.z)); S.cam.pitch = 0.33;
  } else if (shot === 'road') {
    S.mode = 'play'; S.dayT = 0.44; S.run.stage = 1; S.run.shardCount = 3;
    S.run.discovered = new Set(['haven', 'market', 'windmill']);
    Object.assign(p, { x: -38, z: 44, heading: 2.62, speed: 24, stride: 2.2 }); p.y = groundY(p.x, p.z);
    Object.assign(b, { x: -54, z: 16, heading: 2.62 }); b.y = groundY(b.x, b.z);
    S.cam.yaw = p.heading + Math.PI - 0.42; S.cam.pitch = 0.28; S.cam.dist = 76;
    S.cam.x = p.x + 60; S.cam.z = p.z + 60; S.cam.y = p.y + 40;
    toast('✦  Discovered: Saffron Windmill', 'Its sails turn even on windless days. Nobody asks why anymore.', 30);
    S.toast.ttl = 28.6; // already faded in for the screenshot
  } else if (shot === 'vehicle') {
    S.mode = 'play'; S.dayT = 0.70; S.run.stage = 3; S.run.shardCount = 7;
    S.run.discovered = new Set(['haven', 'market', 'windmill', 'shrine']);
    S.driving = true;
    Object.assign(b, { x: 688, z: -286, heading: 1.18, speed: 74, steer: 0.25 }); b.y = groundY(b.x, b.z);
    Object.assign(p, { x: b.x, z: b.z, heading: b.heading }); p.y = b.y;
    S.cam.yaw = b.heading + Math.PI - 0.55; S.cam.pitch = 0.27; S.cam.dist = 96;
    S.cam.x = b.x - 70; S.cam.z = b.z + 40; S.cam.y = b.y + 42;
  } else if (shot === 'map') {
    S.mode = 'map'; S.dayT = 0.5; S.run.stage = 2; S.run.shardCount = 5;
    S.run.discovered = new Set(['haven', 'market', 'windmill']);
    Object.assign(p, { x: 60, z: -40, heading: 2.4 }); p.y = groundY(p.x, p.z);
    S.cam.yaw = p.heading + Math.PI; S.cam.pitch = 0.4; S.cam.dist = 90;
    S.cam.x = p.x; S.cam.z = p.z + 80; S.cam.y = p.y + 50;
  }
  updateCamera(1, shot === 'title');
}
stageShot();
window.__ember = S;
requestAnimationFrame(frame);
