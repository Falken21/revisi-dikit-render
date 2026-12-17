import { FRAMES, SHOT_BOUNDS, busX, cinemaCam, shotAt } from "./layout";
import { ojolPose, pakKopiPose, sopirPose } from "./acting";
let fail = 0;
const ok = (name: string, cond: boolean, extra = "") => { console.log(cond ? "OK " : "FAIL ", name, extra); if (!cond) fail++; };
ok("frames 583", FRAMES === 583);
ok("shot bounds", SHOT_BOUNDS.join(",") === "0,88,251,395,486,583");
ok("bus masuk shot3", busX(395) > 0 && busX(251) < -3, `${busX(251).toFixed(2)}->${busX(395).toFixed(2)}`);
ok("ojol bangku hips menempel", Math.abs(ojolPose(150).hips[1] - 0.95) < 0.05, ojolPose(150).hips[1].toFixed(2));
ok("ojol motor hips menempel jok", Math.abs(ojolPose(540).hips[1] - 1.26) < 0.05, ojolPose(540).hips[1].toFixed(2));
ok("pak kopi berdiri trotoar", Math.abs(pakKopiPose(40).footR.p[1] - 0.274) < 0.02, pakKopiPose(40).footR.p[1].toFixed(3));
ok("sopir mengikuti bus", Math.abs(sopirPose(440).hips[0] / 2 - (busX(440) + 1.62)) < 0.01);
for (let s = 1; s <= 5; s++) {
  const a = cinemaCam(SHOT_BOUNDS[s - 1] + 4), b = cinemaCam(SHOT_BOUNDS[s] - 5);
  const moved = Math.hypot(b.pos[0] - a.pos[0], b.pos[1] - a.pos[1], b.pos[2] - a.pos[2]);
  ok(`kamera shot${s} bergerak`, moved > 0.35, moved.toFixed(2));
  ok(`shotAt ${s}`, shotAt(SHOT_BOUNDS[s - 1] + 2) === s);
}
if (fail) process.exit(1);
console.log("ALL CHECKS PASS");
