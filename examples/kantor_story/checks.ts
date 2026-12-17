// Kantor story · checks without rendering: camera path, planted feet, body clearance,
// pop-board windows and face-centring rules (Falken's notes as measurable tests).
//   npx esbuild examples/kantor_story/checks.ts --bundle --platform=node --outfile=out/kantor-checks.cjs && node out/kantor-checks.cjs
import { checkCamera } from "../../checkers/camera_check";
import { checkContacts, capsuleAir, type P3 } from "../../checkers/contacts";
import * as THREE from "three";
import { solvePose, type Pose3 } from "../../kit/character/skeleton";
import { BEATS, D_SCALE, FRAMES, HEIGHT, officeCam, popScale } from "./layout";
import { rakaPose, bosPose, dimasPose, sintaPose, folderStack } from "./acting";

const m = (p: [number, number, number]): P3 => [p[0] * D_SCALE, p[1] * D_SCALE, p[2] * D_SCALE];
const ANKLE = 0.034 * D_SCALE;
const body = (pose: Pose3) => ({ x: pose.hips[0] * D_SCALE, z: pose.hips[2] * D_SCALE,
  y0: 0, y1: (pose.hips[1] + 2.1) * D_SCALE, r: 0.3 });
const air = (a: Pose3, b: Pose3) => capsuleAir(body(a), body(b));
/** free leg rests on its toe: measure the toe tip, not the lifted ankle */
const toe = (pose: Pose3, side: "toeR" | "toeL"): P3 => {
  const j = solvePose(pose, new THREE.Vector3(0, 0.25, -1).normalize())[side];
  return [j.x * D_SCALE, j.y * D_SCALE, j.z * D_SCALE];
};

const cam = checkCamera({ frames: FRAMES, height: HEIGHT, shot: officeCam, cuts: [], limits: { maxCuts: 0 } });
const con = checkContacts({ frames: FRAMES,
  feet: [
    { name: "raka right foot", foot: (F) => m(rakaPose(F).footR.p), ground: ANKLE },
    { name: "raka left toe (free leg)", foot: (F) => toe(rakaPose(F), "toeL"), ground: ANKLE, minOnGround: 0.9 },
    { name: "bos right toe (free leg)", from: 60, foot: (F) => toe(bosPose(F), "toeR"), ground: ANKLE, minOnGround: 0.9 },
    { name: "bos left foot", from: 60, foot: (F) => m(bosPose(F).footL.p), ground: ANKLE, minOnGround: 0.9 },
    { name: "dimas seated feet R", foot: (F) => m(dimasPose(F).footR.p), ground: ANKLE },
    { name: "dimas seated feet L", foot: (F) => m(dimasPose(F).footL.p), ground: ANKLE },
    { name: "sinta seated feet R", to: 195, foot: (F) => m(sintaPose(F).footR.p), ground: ANKLE },
    { name: "sinta walking R", from: 214, minOnGround: 0.45, foot: (F) => m(sintaPose(F).footR.p), ground: ANKLE },
    { name: "sinta walking L", from: 214, minOnGround: 0.45, foot: (F) => m(sintaPose(F).footL.p), ground: ANKLE },
  ],
  clear: [
    { name: "raka ↔ bos", air: (F) => air(rakaPose(F), bosPose(F)), minAir: 0.05 },
    { name: "raka ↔ dimas", air: (F) => air(rakaPose(F), dimasPose(F)) },
    { name: "bos ↔ sinta", air: (F) => air(bosPose(F), sintaPose(F)) },
    { name: "dimas ↔ sinta", air: (F) => air(dimasPose(F), sintaPose(F)) },
  ] });

// Falken's notes as rules
const lines: string[] = []; let rulesPass = true;
const rule = (name: string, ok: boolean, detail: string) => { rulesPass &&= ok; lines.push(`RULE ${name}: ${detail} → ${ok ? "PASS" : "FAIL"}`); };
// 1) faces centred/proportional: faceY in the repaired band, head never turned >40° from camera
for (const [name, pose] of [["raka", rakaPose], ["bos", bosPose], ["dimas", dimasPose], ["sinta", sintaPose]] as const) {
  let worstTurn = 0, faceYok = true;
  for (let F = 0; F < FRAMES; F += 3) { const p = pose(F);
    worstTurn = Math.max(worstTurn, Math.abs(((p.head?.turn ?? Math.PI) - Math.PI + Math.PI * 3) % (Math.PI * 2) - Math.PI));
    const fy = p.head?.faceY ?? 0; if (fy < 0.06 || fy > 0.11) faceYok = false; }
  rule(`${name} face centred`, faceYok && worstTurn < 0.7,
    `faceY in 0.06-0.11 band=${faceYok}, worst head turn from camera ${(worstTurn * 180 / Math.PI).toFixed(0)}° (<40°)`);
}
// 2) pop boards appear only inside their windows and fully disappear after
const boardOk = (span: [number, number]) =>
  popScale(span[0] - 1, span) === 0 && popScale(span[0] + 12, span) > 0.9 && popScale(span[1] + 1, span) === 0;
rule("board TUGAS TAMBAHAN pop in/out", boardOk(BEATS.boardTask), `window f${BEATS.boardTask[0]}-${BEATS.boardTask[1]}`);
rule("board 17.00 PULANG pop in/out", boardOk(BEATS.boardHome), `window f${BEATS.boardHome[0]}-${BEATS.boardHome[1]}`);
// 3) folders end on Raka's desk, not floating
const end = folderStack(FRAMES - 1);
rule("folder pile landed on desk", end.landed === 1 && Math.abs(end.pos[1] - 0.94) < 0.05,
  `final pos y=${end.pos[1].toFixed(2)} m over desk top 0.78 m`);
// 4) Sinta actually leaves (moves >1.5 m), Raka stays put
const s0 = sintaPose(190).hips, s1 = sintaPose(FRAMES - 1).hips;
const moved = Math.hypot(s1[0] - s0[0], s1[2] - s0[2]) * D_SCALE;
const r0 = rakaPose(0).hips, r1 = rakaPose(FRAMES - 1).hips;
rule("sinta leaves, raka stays", moved > 1.5 && Math.hypot(r1[0] - r0[0], r1[2] - r0[2]) < 0.05,
  `sinta moved ${moved.toFixed(2)} m, raka moved ${(Math.hypot(r1[0] - r0[0], r1[2] - r0[2]) * D_SCALE).toFixed(2)} m`);

console.log(["CAMERA", ...cam.lines, "", "CONTACTS", ...con.lines, "", "RULES", ...lines, "",
  `RESULT: ${cam.pass && con.pass && rulesPass ? "PASS" : "FAIL"}`].join("\n"));
process.exit(cam.pass && con.pass && rulesPass ? 0 : 1);
