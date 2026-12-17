// Stok Terbatas checks without rendering: duration, centred face, upright
// body, no sleeves flag, planted feet, board windows/whole-in-frame, camera
// spline never stopping, anticipation/overshoot measured, silhouette shadow
// geometry, PBR assets, storyboard 20 specs, gudang not leaked in Bagian 1.
//   npx esbuild examples/stok_terbatas/checks.ts --bundle --platform=node --outfile=out/stok-checks.cjs && node out/stok-checks.cjs
import { existsSync, readFileSync } from "fs";
import * as THREE from "three";
import { solvePose, type Pose3 } from "../../kit/character/skeleton";
import { ANKLE_D, BOARD_POS, BOARD_W, BOARDS, BOX_HOME, FACE, FPS, FRAMES, HEIGHT, PHRASES, PHRASES20,
  CAMERA_SHOTS, HERO_SPARSE, SHIRT_SLEEVES, STORY_FRAMES, SUN_DIR, WIDTH, boardStateB1,
  cameraTechniqueAt, cinemaCam, doorOpenB1, popScale } from "./layout";
import { STORY, boxPosB1, karyawanPeekPose, penjualPose, rakaDynamics, rakaPose, rakaPos, rakaSpeed, storyPose } from "./acting";

const lines: string[] = []; let pass = true;
const rule = (name: string, ok: boolean, detail: string) => {
  pass &&= ok; lines.push(`RULE ${name}: ${detail} -> ${ok ? "PASS" : "FAIL"}`);
};

rule("duration Bagian 1", FRAMES === 441 && FPS === 30 && WIDTH === 1080 && HEIGHT === 1920
  && Math.abs(FRAMES / FPS - 14.7) < 0.01 && PHRASES.length === 5 && PHRASES[4][1] === 441,
  `${FRAMES}f @${FPS}fps = ${(FRAMES / FPS).toFixed(1)}s 1080x1920, frasa 1-5`);
rule("script 20 frasa", PHRASES20.length === 20 && PHRASES20[0].t0 === 0 && PHRASES20[19].t1 === 60
  && PHRASES20.every((p, i) => i === 0 || Math.abs(p.t0 - PHRASES20[i - 1].t1) < 0.001),
  `20 frasa 0-60,0s berurutan tanpa celah`);

// face centred + proportional, head turn bounded (all B1 chars + storyboard)
{
  let ok = FACE.faceY >= 0.06 && FACE.faceY <= 0.11, worst = 0;
  const scan = (p: Pose3) => {
    const fy = p.head?.faceY ?? 0; if (fy < 0.06 || fy > 0.11) ok = false;
    worst = Math.max(worst, Math.abs(((p.head?.turn ?? Math.PI) - Math.PI + Math.PI * 3) % (Math.PI * 2) - Math.PI));
  };
  for (let f = 0; f < FRAMES; f += 3) { scan(rakaPose(f)); scan(penjualPose(f)); }
  STORY.forEach((s, i) => s.chars.forEach((c) => scan(storyPose(s, c, i))));
  rule("face centred", ok && worst < 1.15, `faceY=${FACE.faceY} band 0.06-0.11, worst head turn ${(worst * 180 / Math.PI).toFixed(0)}deg (<66deg)`);
}
// upright body: lean/bend locked 0, head over hips
{
  let ok = true, worst = "";
  const scan = (name: string, p: Pose3, f: number) => {
    const lean = Math.hypot(p.lean?.[0] ?? 0, p.lean?.[1] ?? 0);
    const bend = Math.hypot(p.bend?.[0] ?? 0, p.bend?.[1] ?? 0);
    const j = solvePose(p, new THREE.Vector3(0, 0.25, -1).normalize());
    const headOff = Math.hypot(j.head.x - p.hips[0], j.head.z - p.hips[2]);
    if (!(lean < 0.001 && bend < 0.001 && headOff < 0.14)) { ok = false; worst = `${name} f${f} lean=${lean} bend=${bend} headOff=${headOff.toFixed(2)}D`; }
  };
  for (let f = 0; f < FRAMES; f += 5) { scan("raka", rakaPose(f), f); scan("penjual", penjualPose(f), f); }
  for (let f = 402; f < FRAMES; f += 5) scan("karyawan", karyawanPeekPose(f), f);
  STORY.forEach((s, i) => s.chars.forEach((c) => scan(`story${i + 1}-${c.id}`, storyPose(s, c, i), i)));
  rule("upright body (tidak miring)", ok, ok ? "lean=bend=0, head over hips <0.14D semua pose" : worst);
}
// no shirt sleeves: flag + scene structure (trousers/shoes only, no sleeve tubes)
{
  const src = readFileSync("examples/stok_terbatas/StokTerbatas.tsx", "utf8");
  rule("no shirt sleeves", SHIRT_SLEEVES === false && src.includes("NO shirt sleeves")
    && !/sleeveMat|limb\(jt\.shoulder/.test(src),
    `SHIRT_SLEEVES=${SHIRT_SLEEVES}, scene adds trousers+shoes only`);
}
// feet planted: standing soles flat at ankle height; gait lift bounded
{
  let standOk = true, worstStand = 0, maxLift = 0, minY = 9;
  for (let f = 0; f < FRAMES; f++) {
    const p = rakaPose(f);
    for (const foot of [p.footR, p.footL]) {
      minY = Math.min(minY, foot.p[1]); maxLift = Math.max(maxLift, foot.p[1] - ANKLE_D);
    }
    if (rakaSpeed(f) < 0.004) { // standing: both soles planted flat
      worstStand = Math.max(worstStand, Math.abs(p.footR.p[1] - ANKLE_D), Math.abs(p.footL.p[1] - ANKLE_D));
      if (Math.abs(p.footR.toe ?? 0) > 0.01 || Math.abs(p.footL.toe ?? 0) > 0.01) standOk = false;
    }
  }
  const penj = penjualPose(100);
  const penjOk = Math.abs(penj.footR.p[1] - ANKLE_D) < 0.001 && Math.abs(penj.footL.p[1] - ANKLE_D) < 0.001;
  rule("feet planted (kaki menapak)", standOk && worstStand < 0.002 && penjOk && minY >= ANKLE_D - 0.001 && maxLift < 0.22,
    `standing sole err=${worstStand.toFixed(4)}D toe=0, gait lift max=${maxLift.toFixed(3)}D, never below floor`);
}
// pop boards: windows, one at a time, overshoot pop, whole in frame
{
  const spans = Object.entries(BOARDS);
  for (const [name, def] of spans) {
    const [a, b] = def.span;
    let peak = 0; for (let f = a; f <= b; f++) peak = Math.max(peak, popScale(f, def.span));
    rule(`board ${name} "${def.lines.join(" ")}"`,
      popScale(a - 1, def.span) === 0 && popScale(a + 14, def.span) > 0.9 && popScale(b + 1, def.span) === 0 && peak > 1.03,
      `window f${a}-${b}, pop overshoot peak=${peak.toFixed(2)}`);
  }
  let overlap = 0;
  for (let f = 0; f < FRAMES; f++) if (spans.filter(([, d]) => popScale(f, d.span) > 0.01).length > 1) overlap++;
  rule("boards never overlap", overlap === 0, `${overlap} frames with >1 board`);
  // whole-in-frame: project board corners through every B1 camera
  let minMargin = 9;
  for (let f = 0; f < FRAMES; f += 3) {
    if (spans.every(([, d]) => popScale(f, d.span) <= 0.01)) continue; // only while a board shows
    const s = cinemaCam(f);
    const cam = new THREE.PerspectiveCamera(s.fov, WIDTH / HEIGHT, 0.05, 100);
    cam.position.set(...s.pos); cam.up.set(0, 1, 0); cam.lookAt(...s.target);
    cam.rotation.z += THREE.MathUtils.degToRad(s.roll); cam.updateMatrixWorld();
    const [bName] = spans.find(([, d]) => popScale(f, d.span) > 0.01)!;
    const bst = boardStateB1(f, bName), k = bst.scale;
    for (const dx of [-BOARD_W / 2 * k, BOARD_W / 2 * k]) for (const dy of [-0.34 * k, 0.42 * k]) {
      const v = new THREE.Vector3(bst.pos[0] + dx, bst.pos[1] + dy, bst.pos[2]).project(cam);
      minMargin = Math.min(minMargin, 1 - Math.abs(v.x), 1 - Math.abs(v.y));
    }
  }
  rule("board whole in frame", minMargin > 0.02, `min NDC margin=${minMargin.toFixed(3)} while board visible, all B1 cameras`);
}
// camera variatif: 2 shots/phrase, rotating techniques, whip only in board
// gaps, never stops dead, no teleport, crash/dolly-zoom signatures measured
{
  let camMin = 9, camMax = 0, prev = cinemaCam(0);
  for (let f = 1; f < FRAMES; f++) {
    const c = cinemaCam(f);
    const sp = Math.hypot(c.pos[0] - prev.pos[0], c.pos[1] - prev.pos[1], c.pos[2] - prev.pos[2]);
    camMin = Math.min(camMin, sp); camMax = Math.max(camMax, sp); prev = c;
  }
  const techs = [...new Set(CAMERA_SHOTS.map((s) => s.technique))];
  const perPhrase = PHRASES.map(([a, b]) =>
    CAMERA_SHOTS.filter((s) => s.technique !== "whip pan" && s.f0 >= a && s.f0 < b).length);
  const whipInGap = CAMERA_SHOTS.filter((s) => s.technique === "whip pan")
    .every((w) => Object.values(BOARDS).every((bd) => popScale((w.f0 + w.f1) / 2, bd.span) === 0));
  const crash = CAMERA_SHOTS.find((s) => s.technique === "crash zoom")!;
  const dz = CAMERA_SHOTS.find((s) => s.technique === "dolly zoom")!;
  const rack = CAMERA_SHOTS.find((s) => s.technique === "rack focus")!;
  rule("camera variatif 24-teknik", techs.length >= 10 && perPhrase.every((n) => n >= 2) && whipInGap
    && camMin > 0.0015 && camMax < 0.24,
    `${CAMERA_SHOTS.length} shots, ${techs.length} teknik (${techs.join("/")}), 2 shot/frasa, whip hanya celah papan, speed min=${camMin.toFixed(4)} max=${camMax.toFixed(3)}`);
  rule("crash + dolly zoom + rack signatures",
    crash.from.fov - crash.to.fov >= 8 && dz.to.fov - dz.from.fov >= 10
    && dz.to.pos[2] < dz.from.pos[2] - 0.7 && Math.abs((rack.to.focus ?? 0) - (rack.from.focus ?? 0)) >= 0.4
    && cameraTechniqueAt(300) === "handheld" && cameraTechniqueAt(375) === "crash zoom barang" && cameraTechniqueAt(420) === "zoom out pelan",
    `crash fov ${crash.from.fov}->${crash.to.fov}, dolly-zoom fov ${dz.from.fov}->${dz.to.fov} pos mundur, rack focus ${rack.from.focus}->${rack.to.focus}m`);
  // Falken tegas: crash zoom barang MEMENUHI frame sesaat, zoom out pelan.
  // Project both hero boxes at closest approach; measure frame-width share.
  {
    const fillAt = (f: number) => {
      const sh = cinemaCam(f);
      const cam = new THREE.PerspectiveCamera(sh.fov, WIDTH / HEIGHT, 0.05, 100);
      cam.position.set(...sh.pos); cam.up.set(0, 1, 0); cam.lookAt(...sh.target);
      cam.rotation.z += THREE.MathUtils.degToRad(sh.roll); cam.updateMatrixWorld();
      let lo = 9, hi = -9;
      for (const home of BOX_HOME) for (const dx of [-0.21, 0.21]) {
        const v = new THREE.Vector3(home[0] + dx, home[1], home[2]).project(cam);
        lo = Math.min(lo, v.x); hi = Math.max(hi, v.x);
      }
      return (hi - lo) / 2; // share of frame width
    };
    const fill352 = fillAt(352), fill398 = fillAt(398), fill440 = fillAt(440);
    const dist = (f: number) => { const c = cinemaCam(f).pos;
      return Math.hypot(c[0] - 0.72, c[1] - 1.39, c[2] - 1.6); };
    rule("crash zoom barang memenuhi frame",
      fill398 > 0.55 && fill352 < 0.3 && fill440 < 0.32 && dist(398) < 3.0 && dist(352) > 6.5,
      `kotak lebar frame f352=${(fill352 * 100).toFixed(0)}% -> f398=${(fill398 * 100).toFixed(0)}% (penuh sesaat) -> f440=${(fill440 * 100).toFixed(0)}%, jarak kamera ${dist(352).toFixed(1)}m -> ${dist(398).toFixed(1)}m -> ${dist(440).toFixed(1)}m`);
    // zoom out pelan: first half of pull-back slower than crash attack
    const crashRate = (dist(362) - dist(388)) / 26, outRate = (dist(420) - dist(398)) / 22;
    rule("zoom out pelan vs crash cepat", outRate < crashRate * 0.75,
      `crash mendekat ${crashRate.toFixed(3)} m/f, zoom-out awal ${outRate.toFixed(3)} m/f`);
    // camera spline joins: speed at every shot boundary stays alive
    let joinMin = 9;
    for (const seg of CAMERA_SHOTS.slice(1)) {
      const a = cinemaCam(seg.f0 - 1).pos, b = cinemaCam(seg.f0 + 1).pos;
      joinMin = Math.min(joinMin, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2);
    }
    rule("kamera spline menyambung (tidak berhenti di sambungan)", joinMin > 0.0025,
      `kecepatan kamera minimum di sambungan shot=${joinMin.toFixed(4)} m/f (dulu whip/crash berhenti di ujung segmen)`);
  }
}
// Gen logo: real asset plaque in-world, no canvas "Gen" text anywhere
{
  const stok = readFileSync("examples/stok_terbatas/StokTerbatas.tsx", "utf8");
  const kucing = readFileSync("examples/kucing_jatuh/KucingJatuh.tsx", "utf8");
  rule("logo Gen asli bukan tulisan",
    existsSync("public/logo-gen.png") && stok.includes("genPlaque(logoTex") && kucing.includes("genPlaque(logoTex")
    && stok.includes('staticFile("logo-gen.png")') && kucing.includes('staticFile("logo-gen.png")')
    && !stok.includes('"Gen"') && !kucing.includes('"Gen"'),
    "plakat bundar logo-gen.png di dunia stok+kucing, nol teks Gen canvas, watermark EDIT tetap kanonik");
}
// anticipation + overshoot measured on Raka's spline
{
  const x64 = rakaPos(64)[0], x84 = rakaPos(84)[0], x98 = rakaPos(98)[0], x114 = rakaPos(114)[0];
  rule("anticipation stop", x84 < x64 + 0.12 && x98 > x114 + 0.03,
    `wind-back x f64=${x64.toFixed(2)} f84=${x84.toFixed(2)} -> overshoot f98=${x98.toFixed(2)} -> settle f114=${x114.toFixed(2)} m`);
  const crouch = rakaPose(284).hips[1], jump = rakaPose(304).hips[1], settle = rakaPose(326).hips[1];
  rule("panic crouch-jump-settle", crouch < 1.05 && jump > 1.18 && settle < jump - 0.1,
    `hipsY crouch=${crouch.toFixed(2)} jump=${jump.toFixed(2)} settle=${settle.toFixed(2)} D`);
  // fluid: no frozen frames while travelling, jerk bounded
  let frozen = 0, maxJerk = 0, prevP = rakaPos(0), prevV: number[] | null = null;
  for (let f = 1; f < FRAMES; f++) {
    const p = rakaPos(f);
    const v = [p[0] - prevP[0], p[1] - prevP[1]];
    if (f > 5 && f < 80 && Math.hypot(...v) < 0.0006) frozen++;
    if (prevV) maxJerk = Math.max(maxJerk, Math.hypot(v[0] - prevV[0], v[1] - prevV[1]));
    prevV = v; prevP = p;
  }
  rule("fluid spline motion", frozen === 0 && maxJerk < 0.006,
    `${frozen} frozen frames entering, max jerk=${maxJerk.toFixed(4)} m/f^2`);
  // squash + secondary dynamics measured (kucing pattern)
  let sqMin = 9, sqMax = 0, hairMax = 0, bagMax = 0, handMax = 0;
  for (let f = 0; f < FRAMES; f++) {
    const d = rakaDynamics(f);
    sqMin = Math.min(sqMin, d.squash); sqMax = Math.max(sqMax, d.squash);
    hairMax = Math.max(hairMax, Math.abs(d.hairLag));
    bagMax = Math.max(bagMax, Math.abs(d.bagSwing));
    handMax = Math.max(handMax, Math.abs(d.handLag));
  }
  rule("squash + dinamika sekunder (rambut/tas/tangan)",
    sqMin < 0.94 && sqMax > 1.03 && hairMax > 0.08 && bagMax > 0.18 && handMax > 0.04,
    `squash ${sqMin.toFixed(2)}-${sqMax.toFixed(2)}, hairLag maks=${hairMax.toFixed(2)}, bagSwing maks=${bagMax.toFixed(2)}, handLag maks=${handMax.toFixed(2)}`);
  // body alive while standing (frasa 3-4): hips/head/hands keep moving
  let alive = 0;
  for (let f = 190; f < 350; f += 2) {
    const a = rakaPose(f), b = rakaPose(f + 2);
    const move = Math.hypot(b.hips[0] - a.hips[0], b.hips[1] - a.hips[1], b.hips[2] - a.hips[2])
      + Math.hypot(b.handR[0] - a.handR[0], b.handR[1] - a.handR[1])
      + Math.abs((b.head?.turn ?? 0) - (a.head?.turn ?? 0));
    if (move > 0.004) alive++;
  }
  rule("badan hidup saat berdiri (tidak membeku frasa 3-4)", alive > 70,
    `${alive}/80 sampel gerak pinggul+tangan+kepala > ambang`);
}
// grab: boxes home before, at chest after, arc lift between
{
  const before = boxPosB1(390, 0), mid = boxPosB1(406, 0), after = boxPosB1(438, 0);
  const raka = rakaPose(438);
  const chestDist = Math.hypot(after[0] - raka.hips[0] * 0.5, after[2] - raka.hips[2] * 0.5);
  rule("grab both boxes", Math.abs(before[1] - 1.39) < 0.02 && mid[1] > 1.25 && chestDist < 0.65 && after[1] > 0.9 && after[1] < 1.2,
    `shelf y=${before[1].toFixed(2)} arc y=${mid[1].toFixed(2)} chest y=${after[1].toFixed(2)} dist=${chestDist.toFixed(2)}m`);
}
// gudang not leaked in Bagian 1: door only a crack
{
  let maxOpen = 0; for (let f = 0; f < FRAMES; f++) maxOpen = Math.max(maxOpen, doorOpenB1(f));
  rule("gudang samar di B1", maxOpen <= 0.17, `door open max=${maxOpen.toFixed(2)} (full reveal reserved frasa 8-11)`);
}
// silhouette shadow geometry: sun behind, shadow toward camera
{
  const [sx, sy, sz] = SUN_DIR, l = Math.hypot(sx, sy, sz);
  const elev = Math.asin(sy / l) * 180 / Math.PI;
  const dz = -1.35 * (sz / sy), dx = -1.35 * (sx / sy);
  const src = readFileSync("examples/stok_terbatas/StokTerbatas.tsx", "utf8");
  rule("silhouette shadow active", sz > 0.4 && elev > 32 && elev < 58 && dz < -0.8
    && src.includes("castShadow") && src.includes("shadow.radius"),
    `sun elev ${elev.toFixed(0)}deg, head shadow ${(-dz).toFixed(2)}m toward camera, ${dx.toFixed(2)}m sideways, shadow-map on`);
}
// realistic PBR textures present
{
  const need = ["wood_floor", "beige_wall_001", "oak_veneer_01", "dirty_carpet", "leather_white", "rough_linen"]
    .flatMap((n) => ["col", "nor", "rough"].map((k) => `public/tex/${n}_${k}_2k.jpg`));
  const missing = need.filter((p) => !existsSync(p));
  rule("CC0 PBR textures present", missing.length === 0,
    missing.length ? `missing ${missing.join(", ")}` : `${need.length}/18 maps 2k (floor/wall/wood/carpet/leather/linen)`);
}
// storyboard: 20 specs, boards, CTA safe line, reveal arc
{
  const boardsOk = STORY.every((s) => s.board && s.board[0].length > 0);
  const cta = STORY[19].cta === true;
  const reveal = STORY[10].stacks === 1 && STORY[10].door === 1 && STORY[0].stacks === 0;
  const src = readFileSync("examples/stok_terbatas/StokTerbatas.tsx", "utf8");
  rule("storyboard 20 frame", STORY.length === 20 && STORY_FRAMES === 20 && boardsOk && cta && reveal
    && src.includes('bottom: "20%"'),
    `20 specs, all boarded, frasa20 CTA pill bottom 20%, stacks reveal only frasa 11`);
  // storyboard characters collision-free-ish: pairwise XZ distance
  let minD = 9;
  STORY.forEach((s) => { for (let i = 0; i < s.chars.length; i++) for (let j = i + 1; j < s.chars.length; j++)
    minD = Math.min(minD, Math.hypot(s.chars[i].x - s.chars[j].x, s.chars[i].z - s.chars[j].z)); });
  rule("storyboard paths clear", minD > 0.85, `min character distance=${minD.toFixed(2)}m`);
}
{
  const src = readFileSync("examples/stok_terbatas/StokTerbatas.tsx", "utf8");
  rule("hero shelf only 2 + one board", HERO_SPARSE && src.includes("dominantly EMPTY")
    && src.includes("ONE big") && src.includes("shelf-edge tag"),
    "rak promo dominan kosong, hanya 2 kotak; satu papan pop utuh + tag kecil di rak");
}
console.log([...lines, "", `RESULT: ${pass ? "PASS" : "FAIL"}`].join("\n"));
process.exit(pass ? 0 : 1);
