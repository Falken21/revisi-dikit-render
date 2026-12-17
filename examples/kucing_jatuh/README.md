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

```bash
npx esbuild examples/kucing_jatuh/checks.ts --bundle --platform=node --outfile=out/kucing-checks.cjs && node out/kucing-checks.cjs
npx remotion still examples/kucing_jatuh/index.ts KucingJatuh out/kucing-48.png --frame=48 --scale=0.5 --gl=swangle
```
