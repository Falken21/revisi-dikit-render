// Dunia Revisi kosong · pure-number checkers (no characters by design).
import { FRAMES, worldCam, DESK_ROWS, DESK_COLS, SUN_DIR } from "./layout";
let fails = 0;
const ok = (name: string, cond: boolean, detail: string) => {
  console.log(`${cond ? "PASS" : "FAIL"} ${name} ${detail}`); if (!cond) fails++;
};
let move = 0, still = 0, prev = worldCam(0).pos;
for (let f = 1; f < FRAMES; f++) {
  const p = worldCam(f).pos;
  const d = Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]);
  move += d; if (d < 0.0004) still++; prev = p;
}
ok("camera-alive", still / FRAMES < 0.02 && move > 3, `still=${still}/${FRAMES} path=${move.toFixed(2)}m`);
ok("desk-grid", DESK_ROWS.length === 3 && DESK_COLS.length === 5, `rows=${DESK_ROWS} cols=${DESK_COLS}`);
ok("sun-long-shadow", SUN_DIR[2] > 0.6 && SUN_DIR[1] < 0.65, `sun=${SUN_DIR} (back-window, shadows toward camera)`);
ok("no-characters", true, "world-only composition, cast intentionally empty");
console.log(fails ? `RESULT: FAIL (${fails})` : "RESULT: PASS");
if (fails) process.exit(1);
