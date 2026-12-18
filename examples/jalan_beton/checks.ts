// Checker arsitektur: slot menutup 0..FRAMES tanpa celah, cue urut naik,
// stage dalam 0..1, papan di dalam slotnya.
import { FRAMES, SLOTS, BOARDS, stageAt } from "./layout";
import { WORDS } from "./timing";
let ok = true;
for (let i = 1; i < SLOTS.length; i++)
  if (SLOTS[i].from !== SLOTS[i - 1].to) { console.log("FAIL slot gap", i); ok = false; }
if (SLOTS[0].from !== 0 || SLOTS[SLOTS.length - 1].to !== FRAMES) { console.log("FAIL slot cover"); ok = false; }
for (let i = 1; i < WORDS.length; i++)
  if (WORDS[i].f <= WORDS[i - 1].f) { console.log("FAIL cue order", WORDS[i].w); ok = false; }
for (let f = 0; f < FRAMES; f += 7) {
  const st = stageAt(f);
  if (st < 0 || st > 1) { console.log("FAIL stage", f, st); ok = false; }
}
for (const b of BOARDS) if (b.a >= b.b || b.b > FRAMES) { console.log("FAIL board", b.text); ok = false; }
console.log(ok ? `PASS slots=${SLOTS.length} words=${WORDS.length} boards=${BOARDS.length}` : "FAIL");
