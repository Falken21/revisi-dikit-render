// Kantor Ep.4 B1 · checks without rendering: camera path, planted feet,
// seated contact, board/speech windows, clock beat.
//   npx esbuild examples/kantor4_b1/checks.ts --bundle --platform=node --outfile=out/k4-checks.cjs && node out/k4-checks.cjs
import { BEATS, D_SCALE, FRAMES, clockMinutes, popScale, cinemaCam, CAMERA_SHOTS } from "./layout";
import { rakaPose, bosPose, sintaPose } from "./acting";

let fail = 0;
const ok = (name: string, cond: boolean, extra = "") => {
  console.log(`${cond ? "OK  " : "FAIL"} ${name} ${extra}`);
  if (!cond) fail++;
};
// kamera tidak pernah berhenti (kecepatan > ambang di semua frame)
let minSpeed = Infinity;
for (let f = 1; f < FRAMES; f++) {
  const a = cinemaCam(f - 1).pos, b = cinemaCam(f).pos;
  const v = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  minSpeed = Math.min(minSpeed, v);
}
ok("kamera selalu bergerak", minSpeed > 0.0004, `minSpeed=${minSpeed.toFixed(5)} m/frame`);
ok("shot list menutup 0..510", CAMERA_SHOTS[0].f0 === 0 && CAMERA_SHOTS[CAMERA_SHOTS.length - 1].f1 === FRAMES);
// kaki menapak: ankle tidak di bawah lantai, kaki duduk tetap di lantai
const ankleM = (p: { p: [number, number, number] }) => p.p[1] * D_SCALE;
let minAnkle = Infinity;
for (let f = 0; f < FRAMES; f += 3) {
  for (const pose of [rakaPose(f), bosPose(f), sintaPose(f)])
    minAnkle = Math.min(minAnkle, ankleM(pose.footR), ankleM(pose.footL));
}
ok("kaki tidak tenggelam", minAnkle > -0.01, `minAnkle=${minAnkle.toFixed(3)} m`);
// bos & sinta tetap duduk (pinggul di tinggi kursi) sepanjang bagian
let seatedOk = true;
for (let f = 0; f < FRAMES; f += 5)
  if (Math.abs(bosPose(f).hips[1] - 0.94) > 0.03 || Math.abs(sintaPose(f).hips[1] - 0.94) > 0.03) seatedOk = false;
ok("bos+sinta duduk menempel kursi", seatedOk);
// Raka: duduk -> berdiri -> membeku di depan meja
ok("raka duduk di awal", Math.abs(rakaPose(60).hips[1] - 0.94) < 0.03);
ok("raka berdiri sesudah f252", rakaPose(280).hips[1] > 1.05);
const end = rakaPose(FRAMES - 1);
ok("raka membeku di depan meja", Math.abs(end.hips[0] * D_SCALE + 0.79) < 0.05 && Math.abs(end.hips[2] * D_SCALE - 0.06) < 0.05,
  `x=${(end.hips[0] * D_SCALE).toFixed(2)} z=${(end.hips[2] * D_SCALE).toFixed(2)}`);
// jam tepat 17:00 di beat-nya, papan & balon tampil penuh di jendelanya
ok("jam 17.00 tepat", Math.abs(clockMinutes(BEATS.clock1700) - 1020) < 0.01);
ok("papan pop penuh", popScale(260, BEATS.board) > 0.95);
ok("balon kata penuh", popScale(400, BEATS.speech) > 0.95);
ok("papan hilang sebelum balon", popScale(BEATS.speech[0], BEATS.board) === 0);
console.log(fail ? `\n${fail} FAIL` : "\nSEMUA OK");
process.exit(fail ? 1 : 0);
