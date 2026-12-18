import { BOARDS, FRAMES, SHOT_BOUNDS } from "./layout";
export const checks = () => {
  const out: string[] = [];
  if (FRAMES !== 510) out.push("FRAMES!=510");
  if (SHOT_BOUNDS[8] !== 510) out.push("shot bounds");
  for (const b of BOARDS) if (b.a >= b.b) out.push("board " + b.text);
  return out.length ? out : ["OK"];
};
