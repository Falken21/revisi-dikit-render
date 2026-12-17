import { BOARDS, CAMERA_SHOTS, FRAMES, cinemaCam } from "./layout";
import { FRIENDS, friendOpacity3, friendPose3, rakaPose3 } from "./acting";
let fail = 0;
const ok = (n: string, c: boolean, e = "") => { console.log(c ? "PASS" : "FAIL", n, e); if (!c) fail++; };
ok("frames 480 = 16s", FRAMES === 480);
ok("boards pulang+sendiri", !!BOARDS.pulang && !!BOARDS.sendiri);
let minS = 1e9, maxS = 0, maxY = 0, prev = cinemaCam(0).pos;
for (let f = 1; f < FRAMES; f++) { const p = cinemaCam(f).pos;
  const v = Math.hypot(p[0]-prev[0], p[1]-prev[1], p[2]-prev[2]);
  if (f > 3 && f < FRAMES - 3) minS = Math.min(minS, v); maxS = Math.max(maxS, v); maxY = Math.max(maxY, p[1]); prev = p; }
ok("camera never stops", minS > 0.0005, `min=${minS.toFixed(4)} max=${maxS.toFixed(4)}`);
ok("camera varied >=8", CAMERA_SHOTS.length >= 8, CAMERA_SHOTS.map(s=>s.technique).join(" | "));
ok("drone aerial height", maxY > 3.2, `maxY=${maxY.toFixed(2)}`);
ok("drone techniques named", CAMERA_SHOTS.filter(s=>s.technique.includes("drone")).length >= 3);
for (const f of [30, 150]) {
  const pose = rakaPose3(f);
  ok(`raka seated cafe f${f}`, pose.hips[1] > 0.68 && pose.hips[1] < 0.86, pose.hips[1].toFixed(2));
  ok(`raka feet floor f${f}`, pose.footR.p[1] < 0.16, pose.footR.p[1].toFixed(2));
}
const standing = rakaPose3(285);
ok("raka stands before transition", standing.hips[1] > 1.0, standing.hips[1].toFixed(2));
const enter = rakaPose3(300), midWalk = rakaPose3(340), nearSofa = rakaPose3(376);
ok("raka enters from door", enter.hips[0] > 3.5 && enter.hips[2] > 3.5,
  `${enter.hips[0].toFixed(2)},${enter.hips[2].toFixed(2)}`);
ok("raka walks toward sofa", midWalk.hips[0] < enter.hips[0] && midWalk.hips[2] < enter.hips[2]
  && nearSofa.hips[0] < midWalk.hips[0] && nearSofa.hips[2] < midWalk.hips[2],
  `${enter.hips[0].toFixed(1)},${enter.hips[2].toFixed(1)} -> ${midWalk.hips[0].toFixed(1)},${midWalk.hips[2].toFixed(1)} -> ${nearSofa.hips[0].toFixed(1)},${nearSofa.hips[2].toFixed(1)}`);
ok("raka walking hips height", midWalk.hips[1] > 0.95 && midWalk.hips[1] < 1.15, midWalk.hips[1].toFixed(2));
for (const f of [420, 460]) {
  const pose = rakaPose3(f);
  ok(`raka seated SOFA f${f}`, pose.hips[1] > 0.74 && pose.hips[1] < 0.86 && Math.abs(pose.hips[0]) < 0.2 && pose.hips[2] > 1.7 && pose.hips[2] < 2.1,
    `hips ${pose.hips.map(v=>v.toFixed(2)).join(",")}`);
  ok(`raka sofa feet floor f${f}`, pose.footR.p[1] < 0.16 && pose.footL.p[1] < 0.16,
    `${pose.footR.p[1].toFixed(2)} ${pose.footL.p[1].toFixed(2)}`);
}
for (const c of FRIENDS) {
  const seated = friendPose3(120, c), waving = friendPose3(265, c);
  ok(`${c.cast.id} stays seated waving, no weird walk-out`, seated.hips[1] < 0.86 && waving.hips[1] < 0.86
    && Math.abs(waving.hips[0] - seated.hips[0]) < 0.3,
    `${seated.hips[0].toFixed(2)}->${waving.hips[0].toFixed(2)} hipsY ${waving.hips[1].toFixed(2)}`);
}
ok("friends gone at darkest transition point", friendOpacity3(291) === 1 && friendOpacity3(293) === 0,
  `${friendOpacity3(291)} ${friendOpacity3(293)}`);
let motion = 0, ph = rakaPose3(0).hips;
for (let f = 1; f < FRAMES; f++) { const h = rakaPose3(f).hips; motion += Math.hypot(h[0]-ph[0], h[1]-ph[1], h[2]-ph[2]); ph = h; }
ok("raka alive + travels home", motion > 6, motion.toFixed(2));
console.log(fail ? `${fail} FAIL` : "ALL PASS"); process.exit(fail ? 1 : 0);
