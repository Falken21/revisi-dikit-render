// Kucing Jatuh Bagian 1 · checks without rendering: landing upright + paws
// planted, reflex order (head -> front -> rear), pop-board windows, hearts,
// ear inset, camera moves incl. phrase-5 POV roll, face symmetry, PBR assets.
//   npx esbuild examples/kucing_jatuh/checks.ts --bundle --platform=node --outfile=out/kucing-checks.cjs && node out/kucing-checks.cjs
import { existsSync } from "fs";
import { FRAMES, FPS, FACE, SUN_DIR, PHRASES, BOARDS, catPose, pawY, popScale,
  heartState, earInset, eyeArrows, cinemaCam, SHOT_LIST } from "./layout";

const lines: string[] = []; let pass = true;
const rule = (name: string, ok: boolean, detail: string) => {
  pass &&= ok; lines.push(`RULE ${name}: ${detail} -> ${ok ? "PASS" : "FAIL"}`);
};
rule("duration", FRAMES === 456 && Math.abs(FRAMES / FPS - 15.2) < 0.01 && PHRASES.length === 5,
  `${FRAMES}f @${FPS}fps = ${(FRAMES / FPS).toFixed(1)}s, frasa 1-5 saja`);
// landing: body NOT tilted weird, paws planted on carpet
for (const [name, f] of [["hook land f80", 80], ["proud stand f90", 90], ["replay land f240", 240], ["final stand f455", 455]] as const) {
  const p = catPose(f);
  rule(name, Math.abs(p.rollF) <= 6 && Math.abs(p.rollR) <= 10 && Math.abs(p.rollH) <= 2 && pawY(f) > -0.12 && pawY(f) < 0.1,
    `rollF=${p.rollF.toFixed(0)} rollR=${p.rollR.toFixed(0)} rollH=${p.rollH.toFixed(0)}deg, pawY=${pawY(f).toFixed(3)}m`);
}
// inverted at fall start, reflex order head rights before front before rear
for (const f of [28, 182, 378]) {
  const p = catPose(f);
  rule(`inverted f${f}`, Math.abs(p.rollF) > 140 && Math.abs(p.rollR) > 150,
    `rollF=${p.rollF.toFixed(0)} rollR=${p.rollR.toFixed(0)}deg (terbalik)`);
}
for (const f of [48, 220, 408]) {
  const p = catPose(f);
  rule(`reflex order f${f}`, Math.abs(p.rollH) < Math.abs(p.rollF) && Math.abs(p.rollF) < Math.abs(p.rollR),
    `head=${p.rollH.toFixed(0)} < front=${p.rollF.toFixed(0)} < rear=${p.rollR.toFixed(0)}deg (kepala duluan, belakang terakhir)`);
}
// pop boards: one at a time, only inside window
const spans = Object.entries(BOARDS);
for (const [name, span] of spans)
  rule(`board ${name}`, popScale(span[0] - 1, span) === 0 && popScale(span[0] + 14, span) > 0.9 && popScale(span[1] + 1, span) === 0,
    `window f${span[0]}-${span[1]}`);
let overlap = 0;
for (let f = 0; f < FRAMES; f++) if (spans.filter(([, s]) => popScale(f, s) > 0.01).length > 1) overlap++;
rule("boards never overlap", overlap === 0, `${overlap} frames with >1 board`);
// hearts: 9 pop, all crossed, then gone before phrase 3
rule("9 hearts", heartState(150, 8).pop > 0.95 && heartState(168, 8).cross > 0.9 && heartState(176, 0).gone > 0.9,
  `pop8=${heartState(150, 8).pop.toFixed(2)} cross8=${heartState(168, 8).cross.toFixed(2)} gone0=${heartState(176, 0).gone.toFixed(2)}`);
rule("ear inset window", earInset(270) === 0 && earInset(315) > 0.95 && earInset(370) === 0,
  `f270=${earInset(270).toFixed(2)} f315=${earInset(315).toFixed(2)} f370=${earInset(370).toFixed(2)}`);
rule("eye arrows window", eyeArrows(385) === 0 && eyeArrows(420) > 0.95 && eyeArrows(455) < 0.2,
  `f385=${eyeArrows(385).toFixed(2)} f420=${eyeArrows(420).toFixed(2)}`);
// face centred + proportional
rule("face centred", FACE.eyeX > 0 && FACE.eyeX < FACE.headR * 0.55 && Math.abs(FACE.noseY) < FACE.headR * 0.35
  && FACE.mouthY < FACE.noseY && FACE.earX > FACE.eyeX,
  `eyeX=+-${FACE.eyeX} noseY=${FACE.noseY} mouthY=${FACE.mouthY} headR=${FACE.headR} (simetris, di tengah)`);
// camera: distinct moves, phrase-5 roll recovers to upright, fov sane
const moves = new Set(SHOT_LIST.map((k) => k.move));
let maxStep = 0, prev = cinemaCam(0);
for (let f = 1; f < FRAMES; f++) { const c = cinemaCam(f);
  maxStep = Math.max(maxStep, Math.hypot(c.pos[0] - prev.pos[0], c.pos[1] - prev.pos[1], c.pos[2] - prev.pos[2])); prev = c; }
rule("cinematic camera", moves.size >= 8 && SHOT_LIST[0].f === 0 && SHOT_LIST[SHOT_LIST.length - 1].f === FRAMES - 1 && maxStep < 0.35,
  `${moves.size} moves, max step ${maxStep.toFixed(3)}m/frame (no teleport)`);
rule("POV roll phrase 5", Math.abs(cinemaCam(382).roll) > 90 && Math.abs(cinemaCam(455).roll) < 3,
  `roll f382=${cinemaCam(382).roll.toFixed(0)}deg -> f455=${cinemaCam(455).roll.toFixed(1)}deg`);
// silhouette shadow geometry: sun behind cat, shadow toward camera
{
  const [sx, sy, sz] = SUN_DIR, l = Math.hypot(sx, sy, sz);
  const elev = Math.asin(sy / l) * 180 / Math.PI, dz = -1.1 * (sz / sy);
  rule("silhouette shadow", sz > 0.4 && elev > 32 && elev < 58 && dz < -0.8,
    `sun elev ${elev.toFixed(0)}deg, head shadow ${(-dz).toFixed(2)}m toward camera`);
}
const need = ["wood_floor", "beige_wall_001", "oak_veneer_01", "dirty_carpet", "leather_white", "rough_linen"]
  .flatMap((n) => ["col", "nor", "rough"].map((k) => `public/tex/${n}_${k}_2k.jpg`));
const missing = need.filter((p) => !existsSync(p));
rule("CC0 PBR textures present", missing.length === 0,
  missing.length ? `missing ${missing.join(", ")}` : `${need.length}/18 maps 2k`);
console.log([...lines, "", `RESULT: ${pass ? "PASS" : "FAIL"}`].join("\n"));
process.exit(pass ? 0 : 1);
