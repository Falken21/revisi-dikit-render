# Kantor Realistis (10 detik, 300 frame, 1080×1920)

Karakter kartu kit yang disukai Falken (aktif, mimik realistis, wajah tengah
proporsional, kumis bos rapi tidak menutupi mulut) di dunia kantor realistis
seperti Revisi dikit — bukan dunia painted polos lagi.

## Dunia
- Tekstur PBR foto CC0 (Poly Haven, via `scripts/fetch_assets.mjs`):
  `wood_floor` lantai, `painted_plaster_wall` dinding, `wood_table_worn` meja —
  masing-masing col+nor+rough 1k.
- Cahaya sinematik hangat-dingin: matahari hangat miring masuk jendela belakang
  (bayangan panjang lembut ke arah kamera), fill dingin dari kiri kamera,
  lampu gantung hangat berayun halus, berkas cahaya + debu beterbangan,
  grade film hangat di atas / dingin di bawah + vignette.
- Properti padat fg/mg/bg: 5 meja (baris belakang untuk kedalaman), monitor
  spreadsheet, keyboard bertekstur tombol, mouse, mug, kertas, cup pena,
  laci berhandle, kursi mesh + armrest + roda, rak binder/buku, lemari arsip,
  papan tulis grafik, papan gabus catatan, poster Gen, jam dinding berdetik,
  jendela pemandangan kota + blind, pintu KELUAR, dispenser, gantungan jas,
  tanaman berdaun banyak, partisi kaca foreground, balok langit-langit.
- Tanpa ink outline di dunia (karakter tetap kartu bergaris tinta).

## Kamera (dari 24 teknik, satu gerakan utama per beat, speed-ramp)
1. f0–55 orbit + dolly-in (establishing, bos masuk)
2. f55–82 crash zoom + tracking (folder ditimpahkan, papan TUGAS TAMBAHAN)
3. f82–118 orbit out + pedestal down (Raka lemas, Dimas main game)
4. f118–168 truck + tilt up (jam berlari ke 17.00)
5. f168–215 tracking + orbit (Sinta pulang, papan 17.00 PULANG)
6. f215–299 crane up + dolly out (penutup, Raka tertinggal)
Plus handheld micro-drift, roll halus, flash putih tipis di transisi besar.

## Cek & still
```
npx esbuild examples/kantor_realistis/checks.ts --bundle --platform=node --outfile=out/kr-checks.cjs && node out/kr-checks.cjs
npx tsc --noEmit
npx remotion still examples/kantor_realistis/index.ts KantorRealistis out/kr-90.png --frame=90 --scale=0.5 --gl=swangle --timeout=120000
```

## Render GitHub (5 job sejajar)
`github-workflow-kantor-realistis.yml` → salin jadi `.github/workflows/render.yml`
di repo render branch b4 (token tidak punya workflow scope, ganti lewat web),
dorong `kit/ examples/ scripts/ public/ package.json package-lock.json tsconfig.json`,
lalu `gh workflow run render.yml --ref b4`. Assemble memasang ffmpeg dulu
(runner tidak punya). Jangan render video penuh di VM.

## v2 graphics upgrade (17 Dec 2026, Falken: "masih kurang grafiknya")
2k CC0 PBR (wood floor clearcoat, beige_wall_001, oak_veneer_01 desks, dirty_carpet normal, leather_white chairs, rough_linen), real window openings in back wall (sun throws pane patches + blind stripes), gradient shafts + dust in shafts, pendant spot pools + halos, contact AO, oak slat accent panel, hi-res city window view + glass streaks, stronger warm-cool grade. Stills: out/kr2-90.png, out/kr2-245.png. fetch_assets.mjs pulls the 2k sets on GitHub.

## v5 (17 Des 2026): bayangan siluet model + dunia lebih realistis
- Bayangan panjang BUKAN kolam elips lagi: elips buatan dihapus, yang jatuh
  di karpet adalah proyeksi shadow-map asli bentuk karakter (kepala, badan,
  lengan, kaki mengikuti pose) dari matahari jendela belakang
  (`SUN_DIR` di layout.ts, elevasi ~39°, jatuh diagonal ke arah kamera).
  Arsitektur dinding belakang tidak melempar bayangan (rig cahaya jendela
  film: kalau dinding fisik melempar, karakter di depan dinding tengah
  masuk bayangan dinding dan siluetnya tidak pernah terbentuk).
  Cahaya pengisi + lampu gantung diturunkan supaya siluet terbaca gelap;
  hanya kontak gelap kecil di bawah sol yang dipertahankan.
- Dunia: normal PBR dilembutkan, lantai oak netral lebih mengkilap, karpet
  teal-abu kusam aus, pemandangan jendela berkabut berlapis, layar/papan/
  jam jadi material berlit (bukan basic datar), panel slat ber-backing
  gelap, tanaman pot keramik + tanah + daun lebih banyak/gelap, properti
  hidup: tempat sampah, ransel, botol minum, tumpukan buku, kotak tisu,
  kabel lantai + stopkontak, kardus foreground.
- Bukti still: out/kr5-170.png, out/kr5-90.png, out/kr5-245.png.
