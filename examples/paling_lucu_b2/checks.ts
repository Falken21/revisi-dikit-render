import { BOARDS, CAMERA_SHOTS, FRAMES, SPEECH, cinemaCam } from "./layout";
import { FRIENDS, friendPose2, rakaPose2 } from "./acting";
let fail = 0;
const ok = (n: string, c: boolean, e = "") => { console.log(c ? "PASS" : "FAIL", n, e); if (!c) fail++; };
ok("frames 510 = 17s", FRAMES === 510);
ok("board tagihan only, tumben = balon kata", !!BOARDS.tagihan && !("tumben" in BOARDS) && SPEECH.lines[0] === "Tumben");
ok("raka menengok ke tio", rakaPose2(455).head.turn < 2.6 && rakaPose2(360).head.turn > 2.8, `${rakaPose2(360).head.turn.toFixed(2)}->${rakaPose2(455).head.turn.toFixed(2)}`);
let minS = 1e9, maxS = 0, prev = cinemaCam(0).pos;
for (let f = 1; f < FRAMES; f++) { const p = cinemaCam(f).pos;
  const v = Math.hypot(p[0]-prev[0], p[1]-prev[1], p[2]-prev[2]);
  if (f > 3 && f < FRAMES - 3) minS = Math.min(minS, v); maxS = Math.max(maxS, v); prev = p; }
ok("camera never stops", minS > 0.0005, `min=${minS.toFixed(4)} max=${maxS.toFixed(4)}`);
const tech = new Set(CAMERA_SHOTS.map(s => s.technique.split(" ")[0]));
ok("camera varied >=8", CAMERA_SHOTS.length >= 8, [...tech].join(","));
for (const [name, pose] of [["raka", rakaPose2(200)], ...FRIENDS.map(c => [c.cast.id, friendPose2(200, c)] as const)] as const) {
  ok(`${name} seated hips on chair seat`, pose.hips[1] > 0.68 && pose.hips[1] < 0.86, pose.hips[1].toFixed(2));
  ok(`${name} feet forward floor`, pose.footR.p[1] < 0.16 && Math.hypot(pose.footR.p[0]-pose.hips[0], pose.footR.p[2]-pose.hips[2]) > 0.55,
    `ankleY=${pose.footR.p[1].toFixed(2)} dz=${(pose.footR.p[2]-pose.hips[2]).toFixed(2)}`);
}
let motion = 0, ph = rakaPose2(0).hips;
for (let f = 1; f < FRAMES; f++) { const h = rakaPose2(f).hips; motion += Math.hypot(h[0]-ph[0], h[1]-ph[1]); ph = h; }
ok("raka alive seated", motion > 1.0, motion.toFixed(2));
console.log(fail ? `${fail} FAIL` : "ALL PASS"); process.exit(fail ? 1 : 0);
