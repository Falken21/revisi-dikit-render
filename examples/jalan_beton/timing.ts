// TIMING PER KATA (pola Heimaey timing.json): setiap kata narasi -> frame
// global. Batas frasa DIUKUR dari take Kore asli (silencedetect -38dB:
// jeda 2,79/5,31/6,73/8,59/12,14/14,46 dtk), kata di dalam frasa
// diinterpolasi menurut panjang kata. Offset narasi 0,30 dtk.
// Kamera, papan, glow, dan stage mendarat pada frame kata, bukan menebak.
export const WORDS: { w: string; f: number }[] = [
  { w: "kenapa", f: 10 },
  { w: "jalan", f: 21 },
  { w: "beton", f: 30 },
  { w: "sengaja", f: 39 },
  { w: "dipotong", f: 52 },
  { w: "jadi", f: 66 },
  { w: "kotak-kotak", f: 73 },
  { w: "karena", f: 110 },
  { w: "siang", f: 124 },
  { w: "hari", f: 135 },
  { w: "beton2", f: 144 },
  { w: "memuai", f: 155 },
  { w: "malam", f: 175 },
  { w: "hari2", f: 183 },
  { w: "menyusut", f: 190 },
  { w: "lagi", f: 204 },
  { w: "celah", f: 224 },
  { w: "itu", f: 234 },
  { w: "ruang", f: 241 },
  { w: "napasnya", f: 251 },
  { w: "tanpa", f: 278 },
  { w: "celah2", f: 287 },
  { w: "beton3", f: 296 },
  { w: "saling", f: 305 },
  { w: "mendorong", f: 316 },
  { w: "sampai", f: 332 },
  { w: "retak", f: 343 },
  { w: "dan", f: 352 },
  { w: "terangkat", f: 357 },
  { w: "jadi2", f: 390 },
  { w: "garis", f: 398 },
  { w: "hitam", f: 408 },
  { w: "itu2", f: 418 },
  { w: "bukan", f: 423 },
  { w: "rusak", f: 433 },
  { w: "itu3", f: 454 },
  { w: "penyelamat", f: 459 },
  { w: "jalannya", f: 476 },
];
export const cue = (w: string): number => {
  const hit = WORDS.find((x) => x.w === w);
  if (!hit) throw new Error(`cue tidak ada: ${w}`);
  return hit.f;
};
