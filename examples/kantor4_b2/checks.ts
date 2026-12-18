// Kantor Ep.4 B2 · checks: kamera bergerak, kaki menapak, Raka duduk
// sepanjang bagian, jam 17.00->20.00, teks layar, malam.
import { BEATS, D_SCALE, FRAMES, clockMinutes, nightT, popScale, cinemaCam, CAMERA_SHOTS } from "./layout";
import { rakaPose, bapakPose, perempuanPose } from "./acting";
let fail = 0;
const ok = (name: string, cond: boolean, extra = "") => {
  console.log(`${cond ? "OK  " : "FAIL"} ${name} ${extra}`);
  if (!cond) fail++;
};
let minSpeed = Infinity;
for (let f = 1; f < FRAMES; f++) {
  const a = cinemaCam(f - 1).pos, b = cinemaCam(f).pos;
  minSpeed = Math.min(minSpeed, Math.hypot(b[0]-a[0], b[1]-a[1], b[2]-a[2]));
}
ok("kamera selalu bergerak", minSpeed > 0.0004, `minSpeed=${minSpeed.toFixed(5)}`);
ok("shot list menutup 0..510", CAMERA_SHOTS[0].f0 === 0 && CAMERA_SHOTS[CAMERA_SHOTS.length-1].f1 === FRAMES);
const ankleM = (p: { p: [number,number,number] }) => p.p[1] * D_SCALE;
let minAnkle = Infinity;
for (let f = 0; f < FRAMES; f += 3)
  for (const pose of [rakaPose(f), bapakPose(f), perempuanPose(f)])
    minAnkle = Math.min(minAnkle, ankleM(pose.footR), ankleM(pose.footL));
ok("kaki tidak tenggelam", minAnkle > -0.01, `minAnkle=${minAnkle.toFixed(3)}`);
let rakaSeated = true;
for (let f = 0; f < FRAMES; f += 5) if (Math.abs(rakaPose(f).hips[1] - 0.94) > 0.06) rakaSeated = false;
ok("raka duduk menempel kursi sepanjang bagian", rakaSeated);
ok("perempuan duduk di awal", Math.abs(perempuanPose(10).hips[1] - 0.94) < 0.03);
ok("perempuan sudah keluar bingkai akhir shot1", perempuanPose(120).hips[2] * D_SCALE < 0.2,
  `z=${(perempuanPose(120).hips[2]*D_SCALE).toFixed(2)}`);
ok("bapak duduk shot4", Math.abs(bapakPose(360).hips[1] - 0.94) < 0.03);
ok("bapak keluar sebelum akhir", bapakPose(505).hips[0] * D_SCALE < -2.4,
  `x=${(bapakPose(505).hips[0]*D_SCALE).toFixed(2)}`);
ok("jam 17.00 shot1-3", Math.abs(clockMinutes(200) - 1020) < 0.01);
ok("jam 20.00 akhir", Math.abs(clockMinutes(500) - 1200) < 1);
ok("teks1 penuh", popScale(45, BEATS.text1) > 0.95);
ok("teks2 penuh", popScale(470, BEATS.text2) > 0.95);
ok("malam penuh akhir", nightT(480) > 0.99);
console.log(fail ? `\n${fail} FAIL` : "\nSEMUA OK");
process.exit(fail ? 1 : 0);
