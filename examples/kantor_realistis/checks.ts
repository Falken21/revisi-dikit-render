// Kantor realistis · checks without rendering: cinematic camera path, planted
// feet, body clearance, pop-board windows, face-centring, PBR assets present.
//   npx esbuild examples/kantor_realistis/checks.ts --bundle --platform=node --outfile=out/kr-checks.cjs && node out/kr-checks.cjs
import { existsSync } from "fs";
import { checkCamera } from "../../checkers/camera_check";
import { checkContacts, capsuleAir, type P3 } from "../../checkers/contacts";
import * as THREE from "three";
import { solvePose, type Pose3 } from "../../kit/character/skeleton";
import { BEATS, D_SCALE, FRAMES, HEIGHT, popScale, cinemaCam, SHOT_LIST, SUN_DIR } from "./layout";
import { rakaPoseG as rakaPose, bosPoseG as bosPose, dimasPoseG as dimasPose, sintaPoseG as sintaPose, folderStack } from "./acting";

const m = (p: [number, number, number]): P3 => [p[0] * D_SCALE, p[1] * D_SCALE, p[2] * D_SCALE];
const ANKLE = 0.034 * D_SCALE;
const body = (pose: Pose3) => ({ x: pose.hips[0] * D_SCALE, z: pose.hips[2] * D_SCALE,
  y0: 0, y1: (pose.hips[1] + 2.1) * D_SCALE, r: 0.3 });
const air = (a: Pose3, b: Pose3) => capsuleAir(body(a), body(b));
const toe = (pose: Pose3, side: "toeR" | "toeL"): P3 => {
  const j = solvePose(pose, new THREE.Vector3(0, 0.25, -1).normalize())[side];
  return [j.x * D_SCALE, j.y * D_SCALE, j.z * D_SCALE];
};

const cam = checkCamera({ frames: FRAMES, height: HEIGHT, shot: cinemaCam, cuts: [],
  limits: { maxCuts: 0, maxRoll: 4, maxFov: 62 } });
const con = checkContacts({ frames: FRAMES,
  feet: [
    { name: "raka right foot", foot: (F) => m(rakaPose(F).footR.p), ground: ANKLE },
    { name: "raka left foot (flat sole)", foot: (F) => m(rakaPose(F).footL.p), ground: ANKLE },
    { name: "bos right foot (flat sole)", from: 60, foot: (F) => m(bosPose(F).footR.p), ground: ANKLE },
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

const lines: string[] = []; let rulesPass = true;
const rule = (name: string, ok: boolean, detail: string) => { rulesPass &&= ok; lines.push(`RULE ${name}: ${detail} → ${ok ? "PASS" : "FAIL"}`); };
for (const [name, pose] of [["raka", rakaPose], ["bos", bosPose], ["dimas", dimasPose], ["sinta", sintaPose]] as const) {
  let worstTurn = 0, faceYok = true;
  for (let F = 0; F < FRAMES; F += 3) { const p = pose(F);
    worstTurn = Math.max(worstTurn, Math.abs(((p.head?.turn ?? Math.PI) - Math.PI + Math.PI * 3) % (Math.PI * 2) - Math.PI));
    const fy = p.head?.faceY ?? 0; if (fy < 0.06 || fy > 0.11) faceYok = false; }
  rule(`${name} face centred`, faceYok && worstTurn < 0.7,
    `faceY in 0.06-0.11 band=${faceYok}, worst head turn ${(worstTurn * 180 / Math.PI).toFixed(0)}° (<40°)`);
}
const boardOk = (span: [number, number]) =>
  popScale(span[0] - 1, span) === 0 && popScale(span[0] + 12, span) > 0.9 && popScale(span[1] + 1, span) === 0;
rule("board TUGAS TAMBAHAN pop in/out", boardOk(BEATS.boardTask), `window f${BEATS.boardTask[0]}-${BEATS.boardTask[1]}`);
rule("board 17.00 PULANG pop in/out", boardOk(BEATS.boardHome), `window f${BEATS.boardHome[0]}-${BEATS.boardHome[1]}`);
const end = folderStack(FRAMES - 1);
rule("folder pile landed on desk", end.landed === 1 && Math.abs(end.pos[1] - 0.94) < 0.05,
  `final pos y=${end.pos[1].toFixed(2)} m over desk top 0.78 m`);
const s0 = sintaPose(190).hips, s1 = sintaPose(FRAMES - 1).hips;
const moved = Math.hypot(s1[0] - s0[0], s1[2] - s0[2]) * D_SCALE;
rule("sinta leaves", moved > 1.5, `sinta moved ${moved.toFixed(2)} m`);
// cinematic shot list: >=5 distinct moves, keyframes cover the whole film
const moves = new Set(SHOT_LIST.map((k) => k.move));
rule("cinematic shot list", moves.size >= 5 && SHOT_LIST[0].f === 0 && SHOT_LIST[SHOT_LIST.length - 1].f === FRAMES - 1,
  `${moves.size} moves: ${[...moves].join(" | ")}`);
// photo PBR CC0 assets on disk (fetch_assets.mjs reproduces them on GitHub)
const need = ["wood_floor", "beige_wall_001", "oak_veneer_01", "dirty_carpet", "leather_white", "rough_linen"]
  .flatMap((n) => ["col", "nor", "rough"].map((k) => `public/tex/${n}_${k}_2k.jpg`));
const missing = need.filter((p) => !existsSync(p));
rule("CC0 PBR textures present", missing.length === 0,
  missing.length ? `missing ${missing.join(", ")}` : `${need.length}/18 maps 2k (floor/wall/desk/carpet/leather/linen)`);

// silhouette shadow geometry: sun behind the characters (back windows),
// elevated enough that the projected head/torso shadow lands on the rug
// toward the camera as a readable model-shaped silhouette, not a pool
{
  const [sx, sy, sz] = SUN_DIR, l = Math.hypot(sx, sy, sz);
  const elev = Math.asin(sy / l) * 180 / Math.PI;
  const headH = 1.35; // m, top of head
  const dx = -headH * (sx / sy), dz = -headH * (sz / sy); // head shadow offset from feet
  rule("silhouette shadow (sun behind, shadow toward camera)",
    sz > 0.4 && elev > 32 && elev < 58 && dz < -0.8 && Math.abs(dx) < 1.4,
    `sun elev ${elev.toFixed(0)}deg, head shadow lands ${(-dz).toFixed(2)}m toward camera, ${dx.toFixed(2)}m sideways`);
}

console.log(["CAMERA", ...cam.lines, "", "CONTACTS", ...con.lines, "", "RULES", ...lines, "",
  `RESULT: ${cam.pass && con.pass && rulesPass ? "PASS" : "FAIL"}`].join("\n"));

// grounded stance: hips lowered, soles flat, feet under hips, knees bent
{
  let ok = true, worst = "";
  for (const [name, pose, from] of [["raka", rakaPose, 0], ["bos", bosPose, 62]] as const) {
    for (let F = from; F < FRAMES; F += 5) {
      const p = pose(F);
      const spread = Math.hypot(p.footR.p[0] - p.footL.p[0], p.footR.p[2] - p.footL.p[2]);
      const flat = Math.abs(p.footR.toe ?? 0) < 0.01 && Math.abs(p.footL.toe ?? 0) < 0.01;
      const j = solvePose(p, new THREE.Vector3(0, 0.25, -1).normalize());
      const kneeBend = (k: THREE.Vector3, h: THREE.Vector3, a: THREE.Vector3) =>
        Math.acos(Math.min(1, Math.max(-1, h.clone().sub(k).normalize().dot(a.clone().sub(k).normalize())))) * 180 / Math.PI;
      const bendR = 180 - kneeBend(j.kneeR, j.hipR, j.ankleR), bendL = 180 - kneeBend(j.kneeL, j.hipL, j.ankleL);
      if (!(p.hips[1] < 1.16 && flat && spread < 0.62 && bendR > 8 && bendL > 8)) {
        ok = false; worst = `${name} f${F} hipsY=${p.hips[1].toFixed(2)} spread=${spread.toFixed(2)} flat=${flat} kneeBend=${bendR.toFixed(0)}/${bendL.toFixed(0)}deg`;
      }
    }
  }
  rule("grounded stance (hips low, soles flat, knees bent)", ok, ok ? "raka+bos hipsY~1.10D, spread<0.62D, toe pitch 0, knee bend >8deg" : worst);
  console.log(`RULE grounded stance detail -> ${ok ? "PASS" : "FAIL"}`);
  if (!ok) process.exit(1);
}

// upright body (Falken 17 Dec: "tidak miring"): no lean/bend, hips centred
// over the feet midpoint, head above hips — vertical axis for every pose
{
  let ok = true, worst = "";
  for (const [name, pose] of [["raka", rakaPose], ["bos", bosPose], ["dimas", dimasPose], ["sinta", sintaPose]] as const) {
    for (let F = 0; F < FRAMES; F += 5) {
      const p = pose(F);
      const lean = Math.hypot(p.lean?.[0] ?? 0, p.lean?.[1] ?? 0);
      const bend = Math.hypot(p.bend?.[0] ?? 0, p.bend?.[1] ?? 0);
      const j = solvePose(p, new THREE.Vector3(0, 0.25, -1).normalize());
      const headOff = Math.hypot(j.head.x - p.hips[0], j.head.z - p.hips[2]);
      if (!(lean < 0.001 && bend < 0.001 && headOff < 0.12)) {
        ok = false; worst = `${name} f${F} lean=${lean.toFixed(3)} bend=${bend.toFixed(3)} headOff=${headOff.toFixed(2)}D`;
      }
    }
  }
  console.log(`RULE upright body (no lean, head over hips) -> ${ok ? "PASS" : "FAIL " + worst}`);
  if (!ok) process.exit(1);
}
process.exit(cam.pass && con.pass && rulesPass ? 0 : 1);
