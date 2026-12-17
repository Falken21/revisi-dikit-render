// Kantor realistis · grounded acting layer (Falken, 17 Dec: "cara berdiri
// karakter tolong diperbaiki"). The kantor_story poses are reused for the
// story, but every STANDING character is re-grounded here:
//   - hips lowered 1.21 D → 1.10 D so thigh+shin are never near full
//     extension: knees keep a natural soft bend instead of straight sticks
//   - feet planted UNDER the hips (support ±0.20 D, free ∓0.27 D, free foot
//     a touch forward), BOTH soles flat on the floor (toe pitch 0 — the old
//     free foot rested on its toe hook and read as floating)
//   - toes turned slightly out, knee poles forward (never sideways-bowed)
//   - weight shifted over the support leg + a slow breathing sway of the
//     hips over the planted feet, so the stance reads weighted, not stiff
//   - drooping hands pulled in close to the thighs (natural hang)
// Walking keeps its planted-foot plan, only the hip height drops so the
// knees flex through the stride. Seated feet come back under the knees.
import { local, type Pose3, type V3 } from "../../kit/character/skeleton";
import { ramp, mix, mix3 } from "../../kit/character/motion";
import { POSES as STORY_POSES, rakaPose, bosPose, dimasPose, sintaPose } from "../kantor_story/acting";

export { folderStack, sintaBag, dimasPhone } from "../kantor_story/acting";

const ANKLE = 0.034;
const dl = (turn: number, right: number, up: number, front: number): V3 =>
  local([0, 0, 0], turn, right, up, front);

/** Re-ground a standing pose around its own mark. weight = support side. */
function grounded(p: Pose3, f: number, weight: 1 | -1, phase: number): Pose3 {
  const turn = p.turn;
  // mark = midpoint of the old feet, so the character stays on his spot
  const mx = (p.footR.p[0] + p.footL.p[0]) / 2, mz = (p.footR.p[2] + p.footL.p[2]) / 2;
  const floor: V3 = [mx, ANKLE, mz];
  const sway = Math.sin(f * 0.045 + phase);           // slow weight shift
  const breathe = Math.sin(f * 0.11 + phase * 2);     // breathing bob
  // UPRIGHT (Falken 17 Dec: "tidak miring"): hips centred exactly over the
  // midpoint of the feet, feet symmetric — head over hips over feet, the
  // body axis vertical. Only a whisper of breathing sway remains.
  const hips: V3 = [mx + dl(turn, 0.008 * sway, 0, 0)[0], 1.1 + 0.009 * breathe,
    mz + dl(turn, 0.008 * sway, 0, 0)[2]];
  const support = { p: local(floor, turn, 0.23 * weight, 0, 0), heading: turn - 0.12 * weight, toe: 0 };
  const free = { p: local(floor, turn, -0.23 * weight, 0, 0), heading: turn + 0.12 * weight, toe: 0 };
  // hands that hang below the hips come in close to the thighs; raised /
  // pointing / typing hands keep the story acting untouched
  const hang = (h: V3, side: 1 | -1): V3 => {
    const rel = h[1] - p.hips[1];
    if (rel > -0.05) return [h[0], h[1] - 0.11, h[2]];
    const target = local(hips, turn, 0.47 * side, -0.34 + 0.012 * breathe, 0.2);
    return mix3([h[0], h[1] - 0.11, h[2]], target, 0.75);
  };
  return {
    ...p, hips,
    lean: [0, 0], bend: [0, 0],
    head: { ...p.head, tilt: (p.head?.tilt ?? 0) * 0.25, dy: Math.max(p.head?.dy ?? 0, -0.02) },
    footR: weight > 0 ? support : free,
    footL: weight > 0 ? free : support,
    kneePoleR: dl(turn, 0.14, -0.05, 1), kneePoleL: dl(turn, -0.14, -0.05, 1),
    handR: hang(p.handR, 1), handL: hang(p.handL, -1),
    elbowPoleR: dl(turn, 0.85, -0.35, -0.45), elbowPoleL: dl(turn, -0.85, -0.35, -0.45),
  };
}

/** Blend two poses (feet included) for the walk→stand settle. */
const blend = (a: Pose3, b: Pose3, t: number): Pose3 => ({
  ...b, lean: [0, 0], bend: [0, 0],
  hips: mix3(a.hips, b.hips, t), turn: mix(a.turn, b.turn, t),
  footR: { p: mix3(a.footR.p, b.footR.p, t), heading: mix(a.footR.heading, b.footR.heading, t), toe: mix(a.footR.toe ?? 0, b.footR.toe ?? 0, t) },
  footL: { p: mix3(a.footL.p, b.footL.p, t), heading: mix(a.footL.heading, b.footL.heading, t), toe: mix(a.footL.toe ?? 0, b.footL.toe ?? 0, t) },
  handR: mix3(a.handR, b.handR, t), handL: mix3(a.handL, b.handL, t),
});

/** Seated: feet back under the knees, soles flat, toes slightly out. */
function seatedGrounded(p: Pose3): Pose3 {
  const turn = p.turn;
  const base: V3 = [p.hips[0], ANKLE, p.hips[2]];
  return { ...p, lean: [0, 0], bend: [0, 0],
    head: { ...p.head, tilt: (p.head?.tilt ?? 0) * 0.3 },
    footR: { p: local(base, turn, 0.25, 0, 0.66), heading: turn - 0.14, toe: 0 },
    footL: { p: local(base, turn, -0.25, 0, 0.66), heading: turn + 0.14, toe: 0 },
    kneePoleR: dl(turn, 0.16, 0.3, 1), kneePoleL: dl(turn, -0.16, 0.3, 1) };
}

export const rakaPoseG = (f: number): Pose3 => grounded(rakaPose(f), f, 1, 0);
export const bosPoseG = (f: number): Pose3 => {
  const p = bosPose(f);
  const walk = { ...p, lean: [0, 0] as [number, number], bend: [0, 0] as [number, number],
    head: { ...p.head, tilt: 0 }, hips: [p.hips[0], p.hips[1] - 0.08, p.hips[2]] as V3 };
  if (f < 42) return walk; // knees flex through the stride, torso vertical
  return blend(walk, grounded(p, f, -1, 2.1), ramp(f, 42, 60));
};
export const dimasPoseG = (f: number): Pose3 => seatedGrounded(dimasPose(f));
export const sintaPoseG = (f: number): Pose3 => {
  const p = sintaPose(f);
  if (f < 196) return seatedGrounded(p);
  return { ...p, lean: [0, 0], bend: [0, 0], head: { ...p.head, tilt: (p.head?.tilt ?? 0) * 0.3 },
    hips: [p.hips[0], p.hips[1] - 0.08, p.hips[2]] }; // walking: planted feet, flexed knees, torso vertical
};

const byId: Record<string, (f: number) => Pose3> = {
  raka: rakaPoseG, bos: bosPoseG, dimas: dimasPoseG, sinta: sintaPoseG,
};
export const POSES = STORY_POSES.map((c) => ({ ...c, pose: byId[c.id] ?? c.pose }));
