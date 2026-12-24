// HUD: quest tracker, compass, minimap, the full vale map, toasts and title/end cards.
import { WORLD, LANDMARKS, ROUTE, BRANCH, RIVER, KEYS_HELP } from './config.js';
import { objectiveText, currentTarget, runSummary } from './quests.js';

const INK = '#fff7e8', PANEL = 'rgba(24,28,38,0.72)', GOLD = '#ffca7a';
function panel(ctx, x, y, w, h, r = 14) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = PANEL; ctx.fill();
  ctx.strokeStyle = 'rgba(255,202,122,0.45)'; ctx.lineWidth = 1.5; ctx.stroke();
}
function text(ctx, s, x, y, size, color = INK, align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 1;
  ctx.fillStyle = color; ctx.fillText(s, x, y);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
}
export function drawQuestTracker(ctx, w, run, px, pz) {
  const t = currentTarget(run);
  panel(ctx, 18, 18, 392, t ? 104 : 76);
  text(ctx, '◆  THE LANTERN ROAD', 36, 42, 17, GOLD);
  const obj = objectiveText(run);
  ctx.font = '600 19px Georgia, serif';
  wrap(ctx, obj, 36, 70, 360, 23, INK);
  if (t) {
    const d = Math.round(Math.hypot(px - t.x, pz - t.z));
    text(ctx, `◆ ${d} m   ·   parcel ${run.stage + 1} of 5   ·   ✦ ${run.shardCount} shards`, 36, 106, 16, '#cfe3ff');
  }
}
function wrap(ctx, s, x, y, maxW, lh, color) {
  const words = s.split(' '); let line = '', yy = y;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = color;
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 4;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) { ctx.fillText(line, x, yy); line = ''; yy += lh; }
    line += word + ' ';
  }
  ctx.fillText(line.trim(), x, yy); ctx.shadowBlur = 0;
  return yy;
}
export function drawCompass(ctx, w, heading, run, px, pz) {
  const cx = w / 2, y = 34, half = 196;
  panel(ctx, cx - half - 14, 14, (half + 14) * 2, 42, 21);
  // heading 0 = south(+z)? forward=(sin h, cos h): h=0 south, h=pi north, h=pi/2 east.
  const bearing = Math.atan2(Math.sin(heading), -Math.cos(heading)); // 0=N, +E
  const dirs = [[0, 'N'], [Math.PI / 4, 'NE'], [Math.PI / 2, 'E'], [3 * Math.PI / 4, 'SE'], [Math.PI, 'S'], [-3 * Math.PI / 4, 'SW'], [-Math.PI / 2, 'W'], [-Math.PI / 4, 'NW']];
  for (const [a, label] of dirs) {
    let rel = a - bearing;
    while (rel > Math.PI) rel -= Math.PI * 2; while (rel < -Math.PI) rel += Math.PI * 2;
    if (Math.abs(rel) < 1.05) text(ctx, label, cx + rel * (half / 1.05), y, label.length === 1 ? 20 : 15, label === 'N' ? '#ff9d7a' : INK, 'center', 700);
  }
  const t = currentTarget(run);
  if (t) {
    const ta = Math.atan2(t.x - px, -(t.z - pz));
    let rel = ta - bearing;
    while (rel > Math.PI) rel -= Math.PI * 2; while (rel < -Math.PI) rel += Math.PI * 2;
    const mx = cx + Math.max(-half, Math.min(half, rel * (half / 1.05)));
    ctx.fillStyle = GOLD; ctx.beginPath();
    ctx.moveTo(mx, y - 11); ctx.lineTo(mx + 8, y); ctx.lineTo(mx, y + 11); ctx.lineTo(mx - 8, y); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#fff'; ctx.fillRect(cx - 1, 16, 2, 10);
}
function mapPoint(x, z, cx, cy, scale) { return [cx + x * scale, cy + z * scale]; }
function drawMapBase(ctx, cx, cy, scale, run, px, pz, heading, full) {
  // parchment land
  const R = WORLD.half * scale;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
  const grad = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R);
  grad.addColorStop(0, '#a8c686'); grad.addColorStop(0.62, '#8fb573'); grad.addColorStop(0.86, '#c9bd8f'); grad.addColorStop(1, '#8d8578');
  ctx.fillStyle = grad; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
  // river
  ctx.strokeStyle = '#5fb3c9'; ctx.lineWidth = Math.max(3, 46 * scale); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  RIVER.forEach(([x, z], i) => { const [mx, my] = mapPoint(x, z, cx, cy, scale); i ? ctx.lineTo(mx, my) : ctx.moveTo(mx, my); });
  ctx.stroke();
  // the golden route
  for (const line of [BRANCH, ROUTE]) {
    ctx.strokeStyle = 'rgba(122,74,43,0.85)'; ctx.lineWidth = Math.max(2.5, 17 * scale);
    ctx.beginPath();
    line.forEach(([x, z], i) => { const [mx, my] = mapPoint(x, z, cx, cy, scale); i ? ctx.lineTo(mx, my) : ctx.moveTo(mx, my); });
    ctx.stroke();
    ctx.strokeStyle = '#f0d9a0'; ctx.lineWidth = Math.max(1.5, 10 * scale); ctx.stroke();
  }
  // shards
  for (const s of run.shards) if (!s.taken) {
    const [mx, my] = mapPoint(s.x, s.z, cx, cy, scale);
    ctx.fillStyle = '#ff9d3c'; ctx.beginPath();
    ctx.moveTo(mx, my - 5); ctx.lineTo(mx + 3.6, my); ctx.lineTo(mx, my + 5); ctx.lineTo(mx - 3.6, my); ctx.closePath(); ctx.fill();
  }
  // landmarks
  for (const lm of LANDMARKS) {
    const [mx, my] = mapPoint(lm.x, lm.z, cx, cy, scale);
    const known = run.discovered.has(lm.id) || full;
    ctx.fillStyle = lm.color; ctx.strokeStyle = '#fff7e8'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(mx, my, full ? 8 : 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (full && known) text(ctx, lm.name, lm.x < -650 ? mx + 16 : mx, my - 20, 16.5, '#2c2418', lm.x < -650 ? 'left' : 'center', 700);
    else if (full) text(ctx, '?', mx, my, 13, '#2c2418', 'center', 700);
  }
  // objective
  const t = currentTarget(run);
  if (t) {
    const [mx, my] = mapPoint(t.x, t.z, cx, cy, scale);
    const pulse = 13 + Math.sin(performance.now() / 280) * 3.5;
    ctx.strokeStyle = '#ffca7a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(mx, my, pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffca7a'; ctx.beginPath();
    ctx.moveTo(mx, my - 9); ctx.lineTo(mx + 6.5, my); ctx.lineTo(mx, my + 9); ctx.lineTo(mx - 6.5, my); ctx.closePath(); ctx.fill();
  }
  // player arrow
  const [mx, my] = mapPoint(px, pz, cx, cy, scale);
  ctx.save(); ctx.translate(mx, my); ctx.rotate(Math.atan2(Math.sin(heading), -Math.cos(heading)));
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#2c2418'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(7, 8); ctx.lineTo(0, 4); ctx.lineTo(-7, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,202,122,0.8)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
}
export function drawMinimap(ctx, w, run, px, pz, heading) {
  const R = 104, cx = w - R - 22, cy = R + 22;
  ctx.beginPath(); ctx.arc(cx, cy, R + 7, 0, Math.PI * 2); ctx.fillStyle = PANEL; ctx.fill();
  drawMapBase(ctx, cx, cy, R / WORLD.half, run, px, pz, heading, false);
  text(ctx, 'N', cx, cy - R + 13, 15, '#ff9d7a', 'center', 700);
  text(ctx, 'M — vale map', cx, cy + R + 22, 14.5, INK, 'center');
}
export function drawFullMap(ctx, w, h, run, px, pz, heading) {
  ctx.fillStyle = 'rgba(16,20,28,0.78)'; ctx.fillRect(0, 0, w, h);
  const R = Math.min(w, h) * 0.395, cx = w / 2, cy = h / 2 + 30;
  text(ctx, 'EMBER VALE', cx, 40, 38, GOLD, 'center', 700);
  text(ctx, 'The Lantern Road crosses the whole vale — on foot, or by buggy.  ◆ marks your parcel.', cx, 72, 17.5, INK, 'center');
  ctx.beginPath(); ctx.arc(cx, cy, R + 10, 0, Math.PI * 2); ctx.fillStyle = '#e9dcbc'; ctx.fill();
  drawMapBase(ctx, cx, cy, R / WORLD.half, run, px, pz, heading, true);
  text(ctx, 'N ↑', cx + R - 6, cy - R + 4, 19, '#2c2418', 'center', 700);
  text(ctx, 'M or Esc — back to the road', cx, h - 18, 17, INK, 'center');
}
export function drawBottomBar(ctx, w, h, state) {
  // stamina / speed + context prompt
  const bw = 300, x = w / 2 - bw / 2, y = h - 52;
  panel(ctx, x - 16, y - 16, bw + 32, 54, 16);
  if (state.driving) {
    text(ctx, `»  ${Math.abs(Math.round(state.speed * 1.35))} km/h`, w / 2, y + 2, 21, INK, 'center', 700);
    text(ctx, 'E — step out   ·   Space — handbrake', w / 2, y + 26, 14.5, '#cfe3ff', 'center');
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.roundRect(x, y - 6, bw, 11, 6); ctx.fill();
    ctx.fillStyle = state.stamina > 0.25 ? '#8fd97a' : '#ff9d7a';
    ctx.beginPath(); ctx.roundRect(x, y - 6, bw * Math.max(0, Math.min(1, state.stamina)), 11, 6); ctx.fill();
    text(ctx, state.prompt || 'WASD move · drag mouse to look · Shift sprint', w / 2, y + 24, 15.5, INK, 'center');
  }
}
export function drawToast(ctx, w, toast) {
  if (!toast) return;
  const a = Math.min(1, toast.ttl / 0.6, (toast.total - toast.ttl) / 0.4 + 0.001);
  ctx.globalAlpha = Math.max(0, Math.min(1, a));
  panel(ctx, w / 2 - 300, 128, 600, toast.body ? 92 : 62, 16);
  text(ctx, toast.title, w / 2, toast.body ? 156 : 159, 25, GOLD, 'center', 700);
  if (toast.body) { ctx.font = '600 16.5px Georgia, serif'; wrapCenter(ctx, toast.body, w / 2, 190, 560, 21); }
  ctx.globalAlpha = 1;
}
function wrapCenter(ctx, s, cx, y, maxW, lh) {
  const words = s.split(' '); let line = '', yy = y;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = INK;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) { ctx.fillText(line.trim(), cx, yy); line = ''; yy += lh; }
    line += word + ' ';
  }
  ctx.fillText(line.trim(), cx, yy);
}
export function drawTitle(ctx, w, h) {
  const grad = ctx.createLinearGradient(0, h * 0.42, 0, h);
  grad.addColorStop(0, 'rgba(18,22,34,0)'); grad.addColorStop(1, 'rgba(18,22,34,0.82)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  text(ctx, 'EMBER VALE', w / 2, h * 0.60, 84, '#fff3d6', 'center', 700);
  text(ctx, 'Courier of the Lantern Road', w / 2, h * 0.60 + 58, 30, GOLD, 'center');
  text(ctx, 'Cross a living vale on foot or by buggy. Deliver five parcels, gather ember shards,', w / 2, h * 0.60 + 104, 19.5, INK, 'center');
  text(ctx, 'discover seven landmarks — and light the Great Lantern before dusk.', w / 2, h * 0.60 + 130, 19.5, INK, 'center');
  const bw = 340;
  panel(ctx, w / 2 - bw / 2, h * 0.60 + 158, bw, 56, 28);
  text(ctx, '▶   BEGIN THE RUN', w / 2, h * 0.60 + 187, 24, GOLD, 'center', 700);
  text(ctx, 'WASD move · mouse drag look · E interact / buggy · M map', w / 2, h - 36, 16, '#cfe3ff', 'center');
}
export function drawEndCard(ctx, w, h, run, elapsed) {
  ctx.fillStyle = 'rgba(18,20,34,0.55)'; ctx.fillRect(0, 0, w, h);
  panel(ctx, w / 2 - 330, h / 2 - 215, 660, 430, 22);
  text(ctx, '✦  THE GREAT LANTERN IS LIT', w / 2, h / 2 - 158, 36, GOLD, 'center', 700);
  text(ctx, 'Every lantern on the road answers the Tower tonight.', w / 2, h / 2 - 116, 19, INK, 'center');
  runSummary(run, elapsed).forEach((line, i) => text(ctx, line, w / 2, h / 2 - 58 + i * 40, 21.5, INK, 'center'));
  text(ctx, 'Enter — keep exploring the vale      R — a new run', w / 2, h / 2 + 140, 18, '#cfe3ff', 'center');
}
export function drawHelp(ctx, w, h) {
  ctx.fillStyle = 'rgba(16,20,28,0.72)'; ctx.fillRect(0, 0, w, h);
  panel(ctx, w / 2 - 280, h / 2 - 250, 560, 500, 22);
  text(ctx, 'PAUSED — THE COURIER’S HANDBOOK', w / 2, h / 2 - 205, 24, GOLD, 'center', 700);
  KEYS_HELP.forEach(([k, v], i) => {
    text(ctx, k, w / 2 - 40, h / 2 - 158 + i * 33, 18, GOLD, 'right', 700);
    text(ctx, v, w / 2 - 16, h / 2 - 158 + i * 33, 18, INK, 'left');
  });
  text(ctx, 'P or Esc — back to the road', w / 2, h / 2 + 218, 16.5, '#cfe3ff', 'center');
}
export function drawObjectiveMarker(ctx, proj, dist, name) {
  if (!proj) return;
  const { x, y } = proj;
  ctx.fillStyle = GOLD; ctx.strokeStyle = 'rgba(44,36,24,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y - 16); ctx.lineTo(x + 11, y); ctx.lineTo(x, y + 16); ctx.lineTo(x - 11, y); ctx.closePath();
  ctx.fill(); ctx.stroke();
  text(ctx, `${name} · ${Math.round(dist)} m`, x, y - 34, 17, '#fff3d6', 'center', 700);
}
