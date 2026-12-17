import { BOARDS, CAMERA_SHOTS, FRAMES, cinemaCam, popScale } from "./layout";
import { FRIENDS, friendPose, rakaPose } from "./acting";
let fail = 0;
const ok = (name: string, cond: boolean, extra = "") => { console.log(cond ? "PASS" : "FAIL", name, extra); if (!cond) fail++; };
ok("frames 360 = 12s", FRAMES === 360);
ok("board capek span 8-86", BOARDS.capek.span[0] === 8 && BOARDS.capek.span[1] === 86);
ok("board pop overshoot", Math.max(...Array.from({length:90},(_,f)=>popScale(f,BOARDS.capek.span))) > 1.05);
let minSpeed = 1e9, maxSpeed = 0, prev = cinemaCam(0).pos;
for (let f = 1; f < FRAMES; f++) { const p = cinemaCam(f).pos;
  const v = Math.hypot(p[0]-prev[0], p[1]-prev[1], p[2]-prev[2]);
  if (f > 3 && f < FRAMES - 3) minSpeed = Math.min(minSpeed, v);
  maxSpeed = Math.max(maxSpeed, v); prev = p; }
ok("camera never stops", minSpeed > 0.0005, `min=${minSpeed.toFixed(4)} max=${maxSpeed.toFixed(4)}`);
ok("camera shots >=6 techniques", new Set(CAMERA_SHOTS.map(s=>s.technique)).size >= 6);
let motion = 0, prevH = rakaPose(0).hips;
for (let f = 1; f < FRAMES; f++) { const h = rakaPose(f).hips;
  motion += Math.hypot(h[0]-prevH[0], h[1]-prevH[1]); prevH = h; }
ok("raka hips travel (alive)", motion > 1.5, motion.toFixed(2));
for (const c of FRIENDS) { let m = 0, ph = friendPose(0, c).hips;
  for (let f = 1; f < FRAMES; f += 3) { const h = friendPose(f, c).hips;
    m += Math.hypot(h[0]-ph[0], h[1]-ph[1]); ph = h; }
  ok(`friend ${c.cast.id} alive`, m > 0.4, m.toFixed(2)); }
console.log(fail ? `${fail} FAIL` : "ALL PASS");
process.exit(fail ? 1 : 0);
