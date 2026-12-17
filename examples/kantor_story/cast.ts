// Kantor story · cast (data only). Distinct hair + clothing per character (Falken's rule).
// Faces are centred/proportional via head.faceY in acting.ts; the boss's mustache uses the
// kit's fixed handlebar (level, clear of the mouth) from the pirate-ship repair rounds.
import type { Style3 } from "../../kit/character/build";
import type { Face } from "../../kit/character/skeleton";

const BASE = { stripeA: "#E54826", stripeB: "#F9F0E7", bandana: "#E13525", dots: "#FBEDE6",
  skin: "#FFF3E3", skinShade: [0.82, 0.78, 0.94] as [number, number, number] };

export interface CastMember { id: string; style: Style3; face: Face }

/** RAKA — the diligent one: teal shirt, neat black hair. */
export const RAKA: CastMember = {
  id: "raka",
  style: { ...BASE, hat: null, hair: { color: "#26221f", theta: 0.72 },
    clothes: [{ t: "plain", color: "#0e9a8b" }, { t: "band", s0: 0.3, s1: 0.44, color: "#0b6e63" },
      { t: "panel", s0: 0.52, s1: 1.02, a: 0.34, color: "#f4f1e6" }] },
  face: { eyes: "O", mouth: "smile", eyesY: 0.02 },
};
export const RAKA_TIRED: Face = { eyes: "moon", lid: 0.35, mouth: "wavy", brows: { ang: -0.2, height: -0.02 }, eyesY: 0.03 };

/** BOS — navy suit, white shirt, red tie, grey hair, neat handlebar mustache. */
export const BOS: CastMember = {
  id: "bos",
  style: { ...BASE, width: 1.13, hat: null, hair: { color: "#b9bcc4", theta: 0.92 },
    mark: { t: "mustache" },
    clothes: [{ t: "plain", color: "#26355e" }, { t: "open", s0: 0.42, s1: 1.28, a0: 0.1, a1: 0.3, inner: "#f7f3e8" },
      { t: "tail", ang: 0, s0: 0.5, s1: 1.18, width: 0.13, color: "#d63a2e" },
      { t: "buttons", ang: 0.52, s0: 0.6, s1: 0.92, n: 2, r: 0.038, color: "#f2b92e" }] },
  face: { eyes: "moon", lid: 0.45, mouth: "teeth", mouthScale: 1.0, brows: { ang: -0.12, height: 0 }, eyesY: 0.03 },
};

/** DIMAS — orange hoodie, spiky brown hair, gaming grin. */
export const DIMAS: CastMember = {
  id: "dimas",
  style: { ...BASE, hat: null, hair: { color: "#5a3a22", theta: 0.66, spikes: 7, tufts: 3 },
    clothes: [{ t: "plain", color: "#f07d1e" }, { t: "band", s0: 0.26, s1: 0.42, color: "#c95f10" },
      { t: "panel", s0: 0.34, s1: 0.62, a: 0.42, color: "#ffb35c" }] },
  face: { eyes: "arc", mouth: "laugh", mouthOpen: 0.75, brows: { ang: 0.14, height: 0.04 }, eyesY: 0.02 },
};

/** SINTA — magenta blouse, long dark hair + ponytail, gold earring. */
export const SINTA: CastMember = {
  id: "sinta",
  style: { ...BASE, hat: null, hair: { color: "#33241c", theta: 0.8, fall: { phi: 0.7, width: 0.34, length: 0.5 } },
    ponytail: { color: "#33241c", band: "#f2b92e", az: -2.5, length: 0.52 },
    earring: { side: 1, color: "#f2b92e" },
    clothes: [{ t: "plain", color: "#c2337b" }, { t: "band", s0: 0.3, s1: 0.44, color: "#8f1f57" },
      { t: "panel", s0: 0.56, s1: 1.04, a: 0.3, color: "#ffd9ec" }] },
  face: { eyes: "O", mouth: "smile", eyesY: 0.02 },
};
export const SINTA_FREE: Face = { eyes: "arc", mouth: "laugh", mouthOpen: 0.8, brows: { ang: 0.16, height: 0.05 }, eyesY: 0.02 };
