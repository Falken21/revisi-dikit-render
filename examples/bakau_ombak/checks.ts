import { BOARDS, FRAMES, SHOT_BOUNDS, cinemaCam, shotAt } from "./layout";
import { hammerPose, kidPose, planterPose } from "./acting";
let fail = 0;
const ok = (name: string, cond: boolean, extra = "") => { console.log(cond ? "OK " : "FAIL ", name, extra); if (!cond) fail++; };
ok("frames 510 = 17dtk", FRAMES === 510);
ok("8 shot rata-rata 2,1dtk", SHOT_BOUNDS.length === 9 && Math.abs(510 / 8 / 30 - 2.125) < 0.01);
ok("papan 7 klaim", BOARDS.length === 7);
for (let s = 1; s <= 8; s++) {
  const a = cinemaCam(SHOT_BOUNDS[s - 1] + 4), b = cinemaCam(SHOT_BOUNDS[s] - 5);
  const moved = Math.hypot(b.pos[0] - a.pos[0], b.pos[1] - a.pos[1], b.pos[2] - a.pos[2]);
  ok(`kamera shot${s} bergerak`, moved > 0.3, moved.toFixed(2));
  ok(`shotAt ${s}`, shotAt(SHOT_BOUNDS[s - 1] + 2) === s);
}
// kaki menapak lumpur saat menanam/memalu (footY D ~0,074)
ok("penanam kaki lumpur", Math.abs(planterPose(240).footR.p[1] - 0.074) < 0.02, planterPose(240).footR.p[1].toFixed(3));
ok("pemalu kaki lumpur", Math.abs(hammerPose(240).footR.p[1] - 0.074) < 0.02);
ok("anak kaki titian", kidPose(430, 0).footR.p[1] > 0.6, kidPose(430, 0).footR.p[1].toFixed(3));
// lompat: pinggul naik di tengah parabola
ok("lompat parabola", hammerPose(172).hips[1] > hammerPose(150).hips[1] + 0.4,
  `${hammerPose(150).hips[1].toFixed(2)}->${hammerPose(172).hips[1].toFixed(2)}`);
// terpeleset: pinggul turun overshoot
ok("terpeleset turun", planterPose(116).hips[1] < planterPose(100).hips[1] - 0.15,
  `${planterPose(100).hips[1].toFixed(2)}->${planterPose(116).hips[1].toFixed(2)}`);
if (fail) process.exit(1);
console.log("ALL CHECKS PASS");
