import { CAMERA_SHOTS, FRAMES, cinemaCam } from "./layout";
import { NOTIF_F, phoneState4, rakaPose4 } from "./acting";
let fail = 0;
const ok = (n: string, c: boolean, e = "") => { console.log(c ? "PASS" : "FAIL", n, e); if (!c) fail++; };
ok("frames 360 = 12s", FRAMES === 360);
let minS = 1e9, maxS = 0, prev = cinemaCam(0).pos;
for (let f = 1; f < FRAMES; f++) { const p = cinemaCam(f).pos;
  const v = Math.hypot(p[0]-prev[0], p[1]-prev[1], p[2]-prev[2]);
  if (f > 3 && f < FRAMES - 3) minS = Math.min(minS, v); maxS = Math.max(maxS, v); prev = p; }
ok("camera never stops", minS > 0.0005, `min=${minS.toFixed(4)} max=${maxS.toFixed(4)}`);
ok("camera varied >=7", CAMERA_SHOTS.length >= 7, CAMERA_SHOTS.map(s=>s.technique).join(" | "));
const front = cinemaCam(30).pos, side = cinemaCam(150).pos, pov = cinemaCam(225).pos, close = cinemaCam(355).pos;
ok("camera front first", front[2] < -2.5 && Math.abs(front[0]) < 1.2, front.map(v=>v.toFixed(2)).join(","));
ok("camera orbits to side", side[0] > 2.2, side.map(v=>v.toFixed(2)).join(","));
ok("camera POV above sofa back near phone", pov[2] > 1.1 && pov[0] > 0.3 && pov[0] < 1.3 && pov[1] > 1.3, pov.map(v=>v.toFixed(2)).join(","));
ok("camera returns front close-up face", close[2] < -0.3 && close[2] > -1.4 && Math.abs(close[0]) < 0.6, close.map(v=>v.toFixed(2)).join(","));
for (const f of [10, 90, 180, 300, 355]) {
  const pose = rakaPose4(f);
  ok(`raka seated SOFA f${f}`, pose.hips[1] > 0.74 && pose.hips[1] < 0.86 && Math.abs(pose.hips[0]) < 0.25 && pose.hips[2] > 1.7 && pose.hips[2] < 2.1,
    `hips ${pose.hips.map(v=>v.toFixed(2)).join(",")}`);
  ok(`raka sofa feet floor f${f}`, pose.footR.p[1] < 0.16 && pose.footL.p[1] < 0.16,
    `${pose.footR.p[1].toFixed(2)} ${pose.footL.p[1].toFixed(2)}`);
}
ok("phone dark face-down before notif", phoneState4(NOTIF_F - 5).screen === 0 && phoneState4(NOTIF_F - 5).glow === 0);
ok("phone glows at notif, screen still hidden", phoneState4(NOTIF_F + 10).glow > 0.5 && phoneState4(NOTIF_F + 10).screen === 0);
ok("screen appears only when camera highlights HP", phoneState4(90).screen < 0.05 && phoneState4(180).screen > 0.95 && phoneState4(225).screen > 0.95);
const held = phoneState4(180).pos, lap = phoneState4(320).pos;
ok("phone held reading then lap", held[1] > 0.72 && lap[1] < 0.62, `${held[1].toFixed(2)} -> ${lap[1].toFixed(2)}`);
let motion = 0, ph = rakaPose4(0).handR;
for (let f = 1; f < FRAMES; f++) { const h = rakaPose4(f).handR; motion += Math.hypot(h[0]-ph[0], h[1]-ph[1], h[2]-ph[2]); ph = h; }
ok("raka alive hand travels", motion > 2.5, motion.toFixed(2));
console.log(fail ? `${fail} FAIL` : "ALL PASS"); process.exit(fail ? 1 : 0);
