// The courier's run: five deliveries along the Lantern Road, shards and discoveries.
import { LANDMARKS, DELIVERIES, SHARD_SPOTS } from './config.js';
import { terrainHeight } from './world.js';

export function newRun() {
  return {
    stage: 0,               // index into DELIVERIES; == length means the run is complete
    carrying: true,
    shards: SHARD_SPOTS.map(([x, z]) => ({ x, z, y: terrainHeight(x, z), taken: false })),
    shardCount: 0,
    discovered: new Set(['haven']),
    startedAt: 0, finishedAt: 0, distance: 0,
    toast: null, banner: null,
  };
}
export const landmarkById = (id) => LANDMARKS.find(l => l.id === id);
export function currentTarget(run) {
  if (run.stage >= DELIVERIES.length) return null;
  const d = DELIVERIES[run.stage];
  const lm = landmarkById(d.to);
  return { ...d, lm, x: lm.x, z: lm.z };
}
export function objectiveText(run) {
  const t = currentTarget(run);
  if (!t) return 'The Great Lantern is lit. The vale is yours — keep exploring!';
  return `Deliver ${t.parcel} to ${t.lm.name}`;
}
export function tryDeliver(run, px, pz) {
  const t = currentTarget(run);
  if (!t) return null;
  if (Math.hypot(px - t.x, pz - t.z) > 46) return null;
  run.stage++; run.carrying = run.stage < DELIVERIES.length;
  const next = currentTarget(run);
  return {
    title: `Delivered to ${t.lm.name}!`,
    body: next
      ? `Reward: ${t.reward}. Next parcel: ${next.parcel}, bound for ${next.lm.name}. Follow the golden route.`
      : `Reward: ${t.reward}. Every lantern on the road answers the Tower tonight.`,
    done: !next,
  };
}
export function updateDiscoveries(run, px, pz) {
  for (const lm of LANDMARKS) {
    if (!run.discovered.has(lm.id) && Math.hypot(px - lm.x, pz - lm.z) < 150) {
      run.discovered.add(lm.id);
      return lm;
    }
  }
  return null;
}
export function collectShards(run, px, pz, py) {
  let got = 0;
  for (const s of run.shards) {
    if (!s.taken && Math.hypot(px - s.x, pz - s.z) < 15 && Math.abs(py - s.y) < 26) {
      s.taken = true; run.shardCount++; got++;
    }
  }
  return got;
}
export const runProgress = (run) => Math.min(1, run.stage / DELIVERIES.length);
export function runSummary(run, elapsedSec) {
  const mins = Math.floor(elapsedSec / 60), secs = Math.floor(elapsedSec % 60);
  return [
    `${DELIVERIES.length} parcels delivered along the Lantern Road`,
    `${run.shardCount} of ${SHARD_SPOTS.length} ember shards gathered`,
    `${run.discovered.size} of ${LANDMARKS.length} landmarks discovered`,
    `${(run.distance / 1000).toFixed(1)} km travelled in ${mins}m ${String(secs).padStart(2, '0')}s`,
  ];
}
