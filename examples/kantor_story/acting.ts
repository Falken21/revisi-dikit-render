// Kantor story · acting: every pose is a pure function of the frame.
// Story beats: Bos walks in with folders → dumps them on Raka's desk (pop board) →
// Raka sags, Dimas keeps gaming → clock races to 17:00 → Sinta leaves fast, Raka stays.
import { local, type Pose3, type V3, type Face } from "../../kit/character/skeleton";
import { stepWalk, blinkAt, faceChange, ramp, mix, mix3, type StepPlan } from "../../kit/character/motion";
import { stance } from "../pirate_ship/acting";
import { RAKA, RAKA_TIRED, BOS, DIMAS, SINTA, SINTA_FREE } from "./cast";
import { BEATS, RAKA_AT, BOS_AT, DIMAS_AT, SINTA_FROM, SINTA_EXIT, FOLDER_LAND, m2D } from "./layout";

const D2 = (p: [number, number]): [number, number] => [m2D(p[0]), m2D(p[1])];
const FACE_CAM = Math.PI; // camera at negative z
const dl = (turn: number, right: number, up: number, front: number): V3 => local([0, 0, 0], turn, right, up, front);

const mixPose = (a: Pose3, b: Pose3, t: number): Pose3 => ({
  hips: mix3(a.hips, b.hips, t), turn: mix(a.turn, b.turn, t),
  lean: [mix(a.lean?.[0] ?? 0, b.lean?.[0] ?? 0, t), mix(a.lean?.[1] ?? 0, b.lean?.[1] ?? 0, t)],
  head: { turn: mix(a.head?.turn ?? a.turn, b.head?.turn ?? b.turn, t), tilt: mix(a.head?.tilt ?? 0, b.head?.tilt ?? 0, t),
    dy: mix(a.head?.dy ?? 0, b.head?.dy ?? 0, t), faceY: mix(a.head?.faceY ?? 0.08, b.head?.faceY ?? 0.08, t) },
  footR: { p: mix3(a.footR.p, b.footR.p, t), heading: mix(a.footR.heading, b.footR.heading, t), toe: mix(a.footR.toe ?? 0, b.footR.toe ?? 0, t) },
  footL: { p: mix3(a.footL.p, b.footL.p, t), heading: mix(a.footL.heading, b.footL.heading, t), toe: mix(a.footL.toe ?? 0, b.footL.toe ?? 0, t) },
  handR: mix3(a.handR, b.handR, t), handL: mix3(a.handL, b.handL, t),
  elbowPoleR: dl(mix(a.turn, b.turn, t), 1, -0.3, -0.4), elbowPoleL: dl(mix(a.turn, b.turn, t), -1, -0.3, -0.4),
  kneePoleR: dl(mix(a.turn, b.turn, t), 0.2, 0, 1), kneePoleL: dl(mix(a.turn, b.turn, t), -0.2, 0, 1),
  face: t < 0.5 ? a.face : b.face,
});

/** Seated on an office chair: hips at seat height, feet planted forward on the floor. */
function seated(at: [number, number], turn: number, handR: V3, handL: V3, face: Face, faceY: number, headTurn = FACE_CAM): Pose3 {
  const hips: V3 = [at[0], 0.94, at[1]];
  return { hips, turn, lean: [0, -0.06],
    head: { turn: headTurn, tilt: 0.03, faceY },
    footR: { p: local([at[0], 0.034, at[1]], turn, 0.3, 0, 0.82), heading: turn - 0.25 },
    footL: { p: local([at[0], 0.034, at[1]], turn, -0.3, 0, 0.82), heading: turn + 0.25 },
    handR: local(hips, turn, ...handR), handL: local(hips, turn, ...handL),
    elbowPoleR: dl(turn, 1, -0.3, -0.4), elbowPoleL: dl(turn, -1, -0.3, -0.4),
    kneePoleR: dl(turn, 0.2, 0.35, 1), kneePoleL: dl(turn, -0.2, 0.35, 1), face };
}

// ---------- RAKA: typing happily → catches the pile → sags, stays late ----------
export function rakaPose(f: number): Pose3 {
  const at = D2(RAKA_AT), turn = FACE_CAM + 0.18;
  const dump = ramp(f, BEATS.dump[0], BEATS.dump[1]);
  const sag = ramp(f, BEATS.rakaSags[0], BEATS.rakaSags[1]);
  const type = 1 - ramp(f, BEATS.dump[0] - 6, BEATS.dump[0] + 8);
  const tap = Math.sin(f * 0.85) * 0.045 * type;
  // hands: typing → raised to catch → drooping at his sides
  let handR: V3 = [0.34, 0.28 + tap, 0.58], handL: V3 = [-0.34, 0.28 - tap, 0.58];
  handR = mix3(handR, [0.52, 0.95, 0.5], dump); handL = mix3(handL, [-0.52, 0.95, 0.5], dump);
  handR = mix3(handR, [0.55, -0.25, 0.18], sag); handL = mix3(handL, [-0.55, -0.25, 0.18], sag);
  const face = faceChange({ ...RAKA.face, blink: blinkAt(f, [36, 128, 240]) },
    { ...RAKA_TIRED, blink: blinkAt(f, [170, 262]) }, ramp(f, 105, 125));
  return stance({ at, turn, weight: 1, open: 0.08,
    lean: [0.05 * sag, -0.1 * sag], bend: [0, -0.12 * sag],
    head: { turn: FACE_CAM + mix(0.1, 0.42, dump) - 0.25 * sag, tilt: 0.14 * sag, dy: -0.09 * sag, faceY: 0.08 },
    handR, handL, elbowR: dl(turn, 1, -0.25, -0.35), elbowL: dl(turn, -1, -0.25, -0.35), face });
}

// ---------- BOS: walks in carrying folders → dumps them → smug point ----------
const BOS_FROM: [number, number] = [-1.62, 0.3];
const bosWalk: StepPlan = { f0: 0, origin: D2(BOS_FROM),
  heading: Math.atan2(BOS_AT[0] - BOS_FROM[0], BOS_AT[1] - BOS_FROM[1]),
  L: 0.68, width: 0.17, steps: 4, height: 1.21, drop: 0.1 };
export function bosPose(f: number): Pose3 {
  const at = D2(BOS_AT), turn = FACE_CAM - 0.22;
  const dump = ramp(f, BEATS.dump[0], BEATS.dump[1]);
  const smug = ramp(f, 118, 140);
  // hands: carrying the stack in front → shoving it over → pointing at Raka, thumb up
  let handR: V3 = [0.3, 0.42, 0.62], handL: V3 = [-0.3, 0.42, 0.62];
  handR = mix3(handR, [0.72, 0.78, 0.55], dump); handL = mix3(handL, [0.28, 0.72, 0.6], dump);
  handR = mix3(handR, [0.95, 0.72, 0.4], smug); handL = mix3(handL, [-0.5, 0.15, 0.25], smug);
  const face: Face = { ...BOS.face, blink: blinkAt(f, [58, 150, 252]),
    mouth: smug > 0.5 ? "smirk" : BOS.face.mouth };
  const standing = stance({ at, turn, weight: -1, open: 0.12, lean: [-0.04 * dump, -0.05],
    head: { turn: FACE_CAM - mix(0.05, 0.4, dump), tilt: -0.04 - 0.08 * smug, dy: 0.02 * Math.sin(f * 0.5) * smug, faceY: 0.07 },
    handR, handL, elbowR: dl(turn, 1, -0.25, -0.35), elbowL: dl(turn, -1, -0.25, -0.35), face });
  if (f >= 58) return standing;
  const w = stepWalk(bosWalk, f);
  const walking: Pose3 = { hips: w.hips, turn: mix(bosWalk.heading, turn, ramp(f, 34, 52)),
    lean: [0, 0.04 * w.env], head: { turn: FACE_CAM - 0.15, faceY: 0.07 },
    footR: w.footR, footL: w.footL,
    handR: local(w.hips, turn, 0.3, 0.42, 0.62), handL: local(w.hips, turn, -0.3, 0.42, 0.62),
    elbowPoleR: dl(turn, 1, -0.3, -0.4), elbowPoleL: dl(turn, -1, -0.3, -0.4),
    kneePoleR: dl(turn, 0.2, 0, 1), kneePoleL: dl(turn, -0.2, 0, 1), face };
  return mixPose(walking, standing, ramp(f, 42, 58));
}

// ---------- DIMAS: seated the whole time, gaming on his phone, oblivious ----------
export function dimasPose(f: number): Pose3 {
  const at = D2(DIMAS_AT), turn = FACE_CAM - 0.12;
  const bounce = Math.abs(Math.sin(f * 0.32)) * 0.05;         // excited little hops in the chair
  const thumb = Math.sin(f * 1.7) * 0.035;
  // hands wide apart gripping the phone ends, held up over the desk so the glowing
  // screen reads at phone size: hand y = (0.94 + 0.92) * 0.5 = 0.93 m, phone centre
  // ~0.96 m (bottom ~0.84 m, clear of the 0.80 m desk top); centre offset -0.35 D
  // toward frame centre, nothing between camera and phone (Raka's monitor moved away)
  const pose = seated(at, turn,
    [0.01, 0.92 + thumb, 1.22], [-0.71, 0.92 - thumb, 1.22],
    { ...DIMAS.face, blink: blinkAt(f, [84, 196, 276]) }, 0.09, FACE_CAM - 0.18);
  pose.hips = [pose.hips[0], pose.hips[1] + bounce, pose.hips[2]];
  pose.head = { ...pose.head, tilt: 0.1 * Math.sin(f * 0.32), dy: bounce * 0.7 };
  return pose;
}

// ---------- SINTA: seated → 17:00! stands and walks out fast, bag in hand ----------
const sintaWalk: StepPlan = { f0: 212, origin: D2(SINTA_FROM),
  heading: Math.atan2(SINTA_EXIT[0] - SINTA_FROM[0], SINTA_EXIT[1] - SINTA_FROM[1]),
  L: 0.7, width: 0.16, steps: 7, height: 1.21, drop: 0.12 };
export function sintaPose(f: number): Pose3 {
  const at = D2(SINTA_FROM), turn = FACE_CAM + 0.14;
  const free = ramp(f, 198, 214);
  const face = faceChange({ ...SINTA.face, blink: blinkAt(f, [64, 150]) },
    { ...SINTA_FREE, blink: blinkAt(f, [246]) }, free);
  const sitting = seated(at, turn, [0.36, 0.26, 0.56], [-0.36, 0.26, 0.56], face, 0.09, FACE_CAM + 0.2);
  if (f < 196) return sitting;
  const w = stepWalk(sintaWalk, f);
  const wTurn = mix(turn, sintaWalk.heading, ramp(f, 204, 222));
  const sw = 0.3 * w.forwardR;
  const walking: Pose3 = { hips: w.hips, turn: wTurn, lean: [0, 0.05 * w.env],
    head: { turn: FACE_CAM + 0.28, tilt: -0.05, dy: 0.02 * Math.sin(f * 0.6), faceY: 0.09, swing: 0.35 * w.forwardR },
    footR: w.footR, footL: w.footL,
    handR: local(w.hips, wTurn, 0.52, 0.05, 0.15 - sw),       // bag hand, low
    handL: local(w.hips, wTurn, -0.5, 0.35, 0.2 + sw),        // waving goodbye-ish swing
    elbowPoleR: dl(wTurn, 1, -0.3, -0.4), elbowPoleL: dl(wTurn, -1, -0.3, -0.4),
    kneePoleR: dl(wTurn, 0.2, 0, 1), kneePoleL: dl(wTurn, -0.2, 0, 1), face };
  return mixPose(sitting, walking, ramp(f, 196, 214));
}

export const POSES = [
  { id: "dimas", pose: dimasPose, style: DIMAS.style },
  { id: "sinta", pose: sintaPose, style: SINTA.style },
  { id: "raka", pose: rakaPose, style: RAKA.style },
  { id: "bos", pose: bosPose, style: BOS.style },
];

// ---------- prop anchors (metres) shared by the scene ----------
/** Folder stack: in the boss's hands → arcs onto Raka's desk → stays as a growing pile. */
export function folderStack(f: number): { pos: [number, number, number]; tilt: number; landed: number } {
  const carry: [number, number, number] = [BOS_AT[0] + 0.2, 0.9, BOS_AT[1] - 0.34];
  const t = ramp(f, BEATS.dump[0] + 6, BEATS.dump[1]);
  const arc = Math.sin(t * Math.PI) * 0.42;
  return {
    pos: [mix(carry[0], FOLDER_LAND[0], t), mix(carry[1], FOLDER_LAND[1] + 0.16, t) + arc,
      mix(carry[2], FOLDER_LAND[2], t)],
    tilt: Math.sin(t * Math.PI) * -0.5,
    landed: t,
  };
}
/** Sinta's handbag hangs from her low right hand. */
export function sintaBag(f: number): [number, number, number] {
  const p = sintaPose(f);
  return [p.handR[0] * 0.5, p.handR[1] * 0.5 - 0.24, p.handR[2] * 0.5];
}
/** Dimas's phone between his thumbs. */
export function dimasPhone(f: number): [number, number, number] {
  const p = dimasPose(f);
  return [(p.handR[0] + p.handL[0]) * 0.25, (p.handR[1] + p.handL[1]) * 0.25 + 0.03, (p.handR[2] + p.handL[2]) * 0.25];
}
