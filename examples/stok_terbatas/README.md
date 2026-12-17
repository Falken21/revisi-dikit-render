# Stok Terbatas, Padahal Gudang Penuh — Bagian 1 + storyboard

Film UMKM 20 frasa (±60 dtk). **Bagian 1 = frasa 1–5 saja** (441 frame,
14,7 dtk, 1080×1920, 30 fps). Frasa 6–20 hanya **still storyboard**
representatif (komposisi `StokTerbatasStory`, 1 frame = 1 frasa) — bukan
animasi Bagian 2–4 final.

Gaya terkunci dari *Kenapa Kucing Selalu Jatuh Berdiri* B1 versi
luwes+realistis dan `kantor_realistis`: karakter kartu wajah tengah
proporsional, mimik aktif, badan tegak tidak miring (lean/bend = 0), tanpa
lengan baju, kaki menapak, bayangan siluet shadow-map mengikuti model.
Dunia toko realistis tekstur foto/PBR CC0, cahaya sinematik hangat–dingin,
bayangan lembut tidak menelan detail, properti padat. Gerak spline
Catmull–Rom/Hermite menyambung dengan antisipasi, overshoot, squash/settle,
dinamika sekunder (lag tangan, coat, bob kepala, settle kotak); kamera
variatif 2 shot/frasa dari kosakata 24 teknik (orbit, crash zoom, whip pan
di celah papan, truck, pedestal down, dolly-in, rack focus, handheld,
dolly zoom, tracking, crane up) — satu teknik utama per shot, papan utuh
terbaca (margin NDC terukur), kamera tidak menutupi informasi narasi.
Logo Gen di dunia = plakat bundar logo asli `public/logo-gen.png`
(byte-identik `assets/foto-gen-bundar.png`), bukan tulisan canvas;
watermark EDIT tetap overlay kanonik satu encode dari MASTER. Tanpa subtitle; papan pop satu
per satu hanya saat disebut lalu hilang, utuh terbaca (margin NDC terukur).
Gudang di Bagian 1 hanya celah cahaya samar — gudang penuh tidak dibocorkan
sebelum frasa 8–11.

## Berkas
- `layout.ts` — naskah 20 frasa persis, timing, papan pop, kamera spline, matahari.
- `acting.ts` — cast, pose spline Raka B1, penjual, karyawan mengintip, 20 spec storyboard.
- `StokTerbatas.tsx` — adegan toko realistis + mode storyboard + CTA aman frasa 20.
- `Root.tsx` / `index.ts` — komposisi `StokTerbatasB1` + `StokTerbatasStory`.
- `checks.ts` — verifikasi tanpa render (durasi, wajah, tegak, tanpa lengan
  baju, kaki, papan, kamera, antisipasi/overshoot, bayangan, PBR, storyboard).

## Perintah
```bash
npx tsc --noEmit -p tsconfig.json
npx esbuild examples/stok_terbatas/checks.ts --bundle --platform=node --outfile=out/stok-checks.cjs && node out/stok-checks.cjs
npx remotion still examples/stok_terbatas/index.ts StokTerbatasB1 out/s.png --frame=90 --scale=0.5 --gl=swangle
npx remotion still examples/stok_terbatas/index.ts StokTerbatasStory out/s.png --frame=10 --scale=0.5 --gl=swangle
```
Render video penuh TIDAK di VM (aturan produksi: laptop/GitHub Actions).
