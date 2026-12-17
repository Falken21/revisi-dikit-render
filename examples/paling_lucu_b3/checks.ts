import { BOARDS, CAMERA_SHOTS, FRAMES, cinemaCam } from "./layout";
import { FRIENDS, friendOpacity3, friendPose3, rakaPose3 } from "./acting";
let fail = 0;
const ok = (n: string, c: boolean, e = "") => { console.log(c ? "PASS" : "FAIL", n, e); if (!c) fail++; };
ok("frames 480 = 16s", FRAMES === 480);
ok("boards pulang+sendiri", !!BOARDS.pulang && !!BOARDS.sendiri);
let minS = 1e9, maxS = 0, prev = cinemaCam(0).pos;
for (let f = 1; f < FRAMES; f++) { const p = cinemaCam(f).pos;
  const v = Math.hypot(p[0]-prev[0], p[1]-prev[1], p[2]-prev[2]);
  if (f > 3 && f < FRAMES - 3) minS = Math.min(minS, v); maxS = Math.max(maxS, v); prev = p; }
ok("camera never stops", minS > 0.0005, `min=${minS.toFixed(4)} max=${maxS.toFixed(4)}`);
ok("camera varied >=7", CAMERA_SHOTS.length >= 7, CAMERA_SHOTS.map(s=>s.technique).join(" | "));
for (const f of [30, 150, 350, 460]) {
  const pose = rakaPose3(f);
  ok(`raka seated f${f}`, pose.hips[1] > 0.68 && pose.hips[1] < 0.86, pose.hips[1].toFixed(2));
  ok(`raka feet floor f${f}`, pose.footR.p[1] < 0.16, pose.footR.p[1].toFixed(2));
}
for (const c of FRIENDS) {
  const seated = friendPose3(120, c), waving = friendPose3(265, c);
  ok(`${c.cast.id} stays seated waving, no weird walk-out`, seated.hips[1] < 0.86 && waving.hips[1] < 0.86
    && Math.abs(waving.hips[0] - seated.hips[0]) < 0.3,
    `${seated.hips[0].toFixed(2)}->${waving.hips[0].toFixed(2)} hipsY ${waving.hips[1].toFixed(2)}`);
}
ok("friends fade in transition", friendOpacity3(240) > 0.95 && friendOpacity3(265) < 0.6 && friendOpacity3(279) < 0.05,
  `${friendOpacity3(240).toFixed(2)} ${friendOpacity3(265).toFixed(2)} ${friendOpacity3(279).toFixed(2)}`);
ok("raka settles room chair", rakaPose3(350).hips[2] > rakaPose3(200).hips[2],
  `${rakaPose3(200).hips[2].toFixed(2)}->${rakaPose3(350).hips[2].toFixed(2)}`);
let motion = 0, ph = rakaPose3(0).hips;
for (let f = 1; f < FRAMES; f++) { const h = rakaPose3(f).hips; motion += Math.hypot(h[0]-ph[0], h[1]-ph[1]); ph = h; }
ok("raka alive", motion > 0.5, motion.toFixed(2));
console.log(fail ? `${fail} FAIL` : "ALL PASS"); process.exit(fail ? 1 : 0);
