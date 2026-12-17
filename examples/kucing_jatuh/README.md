# Kucing Jatuh Berdiri — Bagian 1 contoh (frasa 1–5, ±15,2 dtk)

Gerbang gaya untuk vonis Falken. Naskah: `~/workspace/prod-kucing-jatuh/NASKAH.md`.
JANGAN bangun Bagian 2–4 sebelum vonis.

- Karakter kucing kartu baru (oranye tabby, kalung merah + lonceng emas),
  mimik aktif (mata/pupil/alis/telinga/mulut O/senyum), wajah di tengah
  proporsional (konstanta `FACE` di `layout.ts`).
- Dunia rumah realistis: tekstur PBR foto CC0 (lantai kayu, dinding, oak
  lemari, karpet, linen sofa), cahaya jendela sinematik hangat-dingin,
  bayangan siluet shadow-map mengikuti model kucing, properti padat
  (lemari, sofa, karpet, jendela + tirai, tanaman, lampu lantai + gantung,
  rak buku, tiang garukan, bola benang, poster Gen).
- Gerakan: tidur di atas lemari → terguling terbalik slow-motion → memuntir
  (kepala tegak duluan, badan depan, badan belakang terakhir) → mendarat
  empat kaki badan tegak; 9 nyawa pop lalu dicoret; replay dari sofa;
  sisipan telinga dalam menyala; POV/roll mata dengan panah ATAS/BAWAH.
- Papan pop satu per satu hanya saat disebut: JATUH TERBALIK?! (f24–78),
  BUKAN 9 NYAWA (f106–170), REFLEKS MEMBALIK BADAN (f190–258). Tanpa subtitle.
- Kamera sinematik per frasa dari 24 teknik (orbit, crash zoom, tracking,
  pedestal, dolly, whip pan, rack focus, camera roll POV) — `SHOT_LIST`.

## Keluwesan gerak (revisi vonis Falken 17 Des 2026 "masih kaku")

Penyebab kaku: interpolasi smootherstep per segmen = kecepatan nol di setiap
keyframe (stop-start), kucing dan kamera sama. Perbaikan di `layout.ts` +
`KucingJatuh.tsx`:

- Interpolasi Catmull-Rom Hermite untuk pose kucing DAN kamera: kecepatan
  menyambung antar-key, overshoot alami, tidak ada rem mendadak di keyframe.
  Spline diputus di cut flash f176→178 (pose berganti di bawah flash).
- Antisipasi: sleep-stir wind-back sebelum terguling (f8), slip-stretch (f22),
  crouch sebelum duduk (f105), lean sebelum replay (f170), crouch+leap
  bridge ke frasa 5 (f358–371).
- Pegas mendarat: absorb dalam (squash 0,73 + roll overshoot negatif) →
  rebound bangga → settle dip, di ketiga pendaratan.
- Dinamika sekunder dari kecepatan pose nyata (`catDynamics`): ekor lag +
  gelombang berjalan, telinga/kumis trailing jatuh, lonceng pendulum,
  stretch saat jatuh (volume terjaga), kaki paddle bergantian saat airborne,
  napas dada+perut tertunda, weight-shift saat grounded, saccade pupil,
  kedip dobel organik, papan pop easeOutBack + wobble settle.
- Kamera: spline Hermite, target memimpin kecepatan kucing, handheld drift
  berlapis; kecepatan kamera tidak pernah nol (min 0,005 m/frame).

Pemeriksa keluwesan di `checks.ts`: no-freeze mid-fall, jerk < 0,02 di luar
flash, antisipasi, pegas mendarat, follow-through terukur, kamera tak berhenti.

## Preview render GitHub berikutnya (siap jalan)

Workflow terpasang merender `examples/kantor_story` "KantorStory" chunk
0–299 (5 job). Pintu itu sudah menunjuk KucingJatuh 456 frame; tinggal:

1. Dorong sumber terbaru (kit/, examples/, scripts/, public/, package*.json,
   tsconfig.json) ke repo Falken21/revisi-dikit-render branch b4.
2. Set `OFFSET = 0` di examples/kantor_story/Root.tsx, push, jalankan
   workflow -> frame 0–299.
3. Set `OFFSET = 300`, push, jalankan lagi -> frame 300–455 (156 frame
   chunk pertama).
4. Job assemble GitHub gagal (runner tanpa ffmpeg): unduh chunk, gabung
   lokal concat filter + re-encode CRF 18 (stream-copy mengacaukan timestamp).

```bash
npx esbuild examples/kucing_jatuh/checks.ts --bundle --platform=node --outfile=out/kucing-checks.cjs && node out/kucing-checks.cjs
npx remotion still examples/kucing_jatuh/index.ts KucingJatuh out/kucing-48.png --frame=48 --scale=0.5 --gl=swangle
```
