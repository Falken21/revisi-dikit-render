// Stok Terbatas, Padahal Gudang Penuh · Bagian 1 (frasa 1-5, 14,7 dtk)
// + storyboard still 20 frasa. Pure numbers; scene + checks read the same.
// Style locked from Kenapa Kucing B1 (fluid spline + realistic world) and
// kantor_realistis (upright card human, no shirt sleeves, silhouette shadow).
// World metres: x right, y up, z away from camera. Camera at negative z.
export const FPS = 30, WIDTH = 1080, HEIGHT = 1920, FRAMES = 441; // 14.7 s
export const STORY_FRAMES = 20; // storyboard comp: 1 frame = 1 phrase still
export const D_SCALE = 0.5; // 1 D (head width) = 0.5 m

/** 20 phrases, exact script + timings (seconds). Bagian 1 = phrases 1-5. */
export const PHRASES20: { t0: number; t1: number; text: string }[] = [
  { t0: 0.0, t1: 3.0, text: "“Sisa dua lagi!” kata toko itu, padahal gudangnya penuh!" },
  { t0: 3.0, t1: 5.7, text: "Tulisan kecil itu membuat Raka langsung berhenti melangkah." },
  { t0: 5.7, t1: 8.7, text: "Di rak hanya ada dua kotak, seolah besok sudah habis." },
  { t0: 8.7, t1: 11.7, text: "Raka panik, takut barang incaran itu diambil orang lain." },
  { t0: 11.7, t1: 14.7, text: "Tanpa pikir panjang, ia langsung mengambil dua-duanya." },
  { t0: 14.7, t1: 17.7, text: "Padahal kemarin, Raka belum tentu benar-benar membutuhkannya." },
  { t0: 17.7, t1: 20.7, text: "Di kasir, penjual tersenyum sambil menghitung uang Raka." },
  { t0: 20.7, t1: 23.7, text: "Begitu Raka keluar, pintu gudang belakang perlahan terbuka." },
  { t0: 23.7, t1: 26.7, text: "Satu karyawan membawa kotak baru dan mengisi rak yang kosong." },
  { t0: 26.7, t1: 29.7, text: "Ternyata dua kotak itu memang sengaja selalu dipajang." },
  { t0: 29.7, t1: 32.7, text: "Di belakang, tumpukan barangnya menjulang sampai ke langit-langit." },
  { t0: 32.7, t1: 35.7, text: "Tulisan sisa dua ternyata tidak pernah benar-benar berkurang." },
  { t0: 35.7, t1: 38.7, text: "Ini namanya kelangkaan buatan, trik lama penjual cerdik." },
  { t0: 38.7, t1: 41.7, text: "Otak kita takut kehilangan, jadi keputusan terasa mendesak." },
  { t0: 41.7, t1: 44.7, text: "Padahal stok asli bisa cukup untuk berminggu-minggu." },
  { t0: 44.7, t1: 47.7, text: "Besoknya, pembeli lain membaca papan yang sama persis." },
  { t0: 47.7, t1: 50.7, text: "Ia juga panik, lalu membeli lebih banyak dari kebutuhan." },
  { t0: 50.7, t1: 53.7, text: "Jadi, sebelum membeli, tanyakan dulu: aku butuh atau takut?" },
  { t0: 53.7, t1: 56.7, text: "Cek harga tempat lain, lalu beri waktu semalam berpikir." },
  { t0: 56.7, t1: 60.0, text: "Kamu pernah kena tulisan sisa dua yang tidak habis-habis?" },
];
/** Bagian 1 phrase frame spans (30 fps). */
export const PHRASES: [number, number][] = [[0, 90], [90, 171], [171, 261], [261, 351], [351, 441]];

/** Sun TO direction: behind the characters at the back window, up-left, so
 *  the REAL shadow-map silhouette falls toward camera across the rug. */
export const SUN_DIR: [number, number, number] = [-0.42, 0.6, 0.68];
/** face geometry (D units): centred, proportional (kantor_realistis band) */
export const FACE = { faceY: 0.08, headTurnMax: 0.65 };
/** Falken 17 Dec: shirt sleeves removed — upper arms stay plain ink/skin. */
export const SHIRT_SLEEVES = false;
export const ANKLE_D = 0.034; // ankle height when sole is planted (D)

/** Hero shelf + the two product boxes (metres). Shelf centre-back-right. */
export const SHELF = { x: 0.72, z: 1.72, w: 1.9, heroY: 1.18 };
export const BOX_HOME: [number, number, number][] = [
  [SHELF.x - 0.24, SHELF.heroY + 0.21, SHELF.z - 0.12],
  [SHELF.x + 0.24, SHELF.heroY + 0.21, SHELF.z - 0.12],
];
export const GRAB_F = 398; // hands close on the boxes; after this they travel

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const clampRange = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
export const ease = (x: number) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };
export const seg = (F: number, a: number, b: number) => ease((F - a) / Math.max(1, b - a));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Catmull-Rom Hermite spline through key values (kucing_jatuh pattern):
 *  velocity continuous through every key, natural overshoot, no stop-start. */
export const hermite = (p0: number, p1: number, m0: number, m1: number, u: number) => {
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * m1;
};
export function splineAt(keysF: number[], vals: number[], F: number, tension = 0.88): number {
  const n = keysF.length;
  const f = clampRange(F, keysF[0], keysF[n - 1]);
  let i = 0; while (i < n - 2 && f >= keysF[i + 1]) i++;
  const dt = Math.max(1, keysF[i + 1] - keysF[i]);
  const u = (f - keysF[i]) / dt;
  const tan = (k: number) => k <= 0 ? (vals[1] - vals[0]) / Math.max(1, keysF[1] - keysF[0])
    : k >= n - 1 ? (vals[n - 1] - vals[n - 2]) / Math.max(1, keysF[n - 1] - keysF[n - 2])
    : (vals[k + 1] - vals[k - 1]) / Math.max(1, keysF[k + 1] - keysF[k - 1]);
  return hermite(vals[i], vals[i + 1], tan(i) * dt * tension, tan(i + 1) * dt * tension, u);
}

/** Pop boards Bagian 1: one at a time, only when named, then gone. */
export const BOARDS = {
  sisa:   { span: [10, 84] as [number, number], lines: ["SISA 2", "LAGI!"] as [string, string], bg: "#d63a2e" },
  rak:    { span: [180, 253] as [number, number], lines: ["CUMA 2", "DI RAK"] as [string, string], bg: "#e07b1e" },
  takut:  { span: [270, 343] as [number, number], lines: ["TAKUT", "KEHABISAN!"] as [string, string], bg: "#8f2c5f" },
  ambil:  { span: [360, 434] as [number, number], lines: ["LANGSUNG", "AMBIL 2!"] as [string, string], bg: "#0e7a6e" },
};
export const easeOutBack = (x: number) => {
  const t = clamp01(x), c = 1.9;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};
export const popScale = (F: number, span: [number, number]) => {
  if (F < span[0] || F > span[1]) return 0;
  if (F > span[1] - 8) return ease((span[1] - F) / 8); // shrink away
  return easeOutBack((F - span[0]) / 11); // pop past 1, settle (overshoot)
};
/** Board placement (metres): whole in frame, above heads, never covering faces. */
export const BOARD_POS: [number, number, number] = [0.05, 2.62, 0.55];
export const BOARD_W = 1.95;

export type Shot = { pos: [number, number, number]; target: [number, number, number]; fov: number; roll: number };
type CamKey = { f: number; move: string } & Shot;
/** One main camera move per phrase (Falken's 24 techniques), spline-joined. */
export const SHOT_LIST: CamKey[] = [
  { f: 0,   pos: [1.3, 2.25, -6.6], target: [-0.05, 1.45, 0.7], fov: 57, roll: 1.6,  move: "orbit + dolly-in (establish toko, papan SISA 2)" },
  { f: 90,  pos: [0.35, 1.85, -5.8], target: [-0.15, 1.4, 0.5],  fov: 52, roll: 0.4,  move: "tracking + crash zoom (Raka berhenti)" },
  { f: 171, pos: [-1.25, 1.7, -5.3], target: [0.3, 1.35, 0.9], fov: 50, roll: -0.8, move: "truck + orbit (rak cuma 2 kotak)" },
  { f: 261, pos: [-0.55, 1.45, -4.7], target: [-0.25, 1.3, 0.35], fov: 47, roll: 1.1, move: "crash zoom + pedestal down (panik)" },
  { f: 351, pos: [0.95, 1.8, -5.2],  target: [0.25, 1.35, 0.8], fov: 51, roll: -0.6, move: "tracking + orbit (ambil dua-duanya)" },
  { f: 440, pos: [0.25, 2.15, -6.0], target: [0.1, 1.35, 0.55], fov: 54, roll: 0.2,  move: "pedestal up + dolly-out (hook gudang samar)" },
];
export const cinemaCam = (F: number): Shot => {
  const f = clampRange(F, 0, FRAMES - 1);
  const kf = SHOT_LIST.map((s) => s.f);
  const pos = [0, 1, 2].map((a) => splineAt(kf, SHOT_LIST.map((s) => s.pos[a]), f, 0.88)) as [number, number, number];
  const target = [0, 1, 2].map((a) => splineAt(kf, SHOT_LIST.map((s) => s.target[a]), f, 0.88)) as [number, number, number];
  // living handheld: layered drifts, camera never brakes to a dead stop
  pos[0] += 0.02 * Math.sin(f * 0.11) + 0.008 * Math.sin(f * 0.043 + 1.3);
  pos[1] += 0.015 * Math.sin(f * 0.083 + 1.7) + 0.006 * Math.sin(f * 0.031);
  target[0] += 0.012 * Math.sin(f * 0.07 + 0.6); target[1] += 0.01 * Math.sin(f * 0.09 + 0.4);
  return { pos, target,
    fov: clampRange(splineAt(kf, SHOT_LIST.map((s) => s.fov), f, 0.8), 42, 60),
    roll: splineAt(kf, SHOT_LIST.map((s) => s.roll), f, 0.82) + 0.3 * Math.sin(f * 0.05) };
};

/** Hero promo shelf: dominantly empty, only the 2 boxes (QA parent). */
export const HERO_SPARSE = true;
/** Gudang door (Bagian 1): only a crack of light — full warehouse is NOT
 *  revealed before phrases 8-11. Storyboard opens it per phrase spec. */
export const doorOpenB1 = (F: number) => 0.06 + 0.1 * seg(F, 400, 440);
export const flashOpacity = (_F: number) => 0; // no flash cuts in Bagian 1
