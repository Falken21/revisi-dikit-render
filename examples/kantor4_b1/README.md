# Kantor Ep.4 B1 — "Pulang Tepat Waktu Dibilang Tidak Loyal" (Gen3D)

Bagian 1 saja: 17 dtk, 510 frame, 1080×1920, 30 fps.
Jelajah dunia kantor fresh luas: aerial luar gedung → parkir → lobi →
lift/koridor (pantry kanan, ruang bos kiri) → ruang kerja jam 17.00.
Raka menutup laptop, berdiri ambil tas, jalan keluar lewat celah meja,
bos menyindir lewat balon kata, Raka membeku senyum kaku.

- `layout.ts` — beats, papan/balon, kamera spline 9 shot (aerial drone,
  FPV parkir, tracking lobi, whip pan koridor, crash zoom jam, orbit,
  truck, orbit dua-shot, dolly push wajah), satu gerakan utama per shot.
- `acting.ts` — gerak spline luwes (antisipasi/overshoot/squash/hair lag),
  duduk menempel kursi, kaki menapak saat jalan, jalur bebas tabrakan.
- `Kantor4B1.tsx` — dunia realistis basis `kantor_realistis` (PBR foto
  CC0, jendela asli, bayangan siluet model) + zona luar/lobi/lift/
  koridor/pantry/ruang bos. Monitor/laptop menghadap karakter lurus.
  Plakat logo Gen asli (`../gen_logo.ts`) di fasad + ruang kerja.

Render: GitHub Actions repo `Falken21/revisi-dikit-render` branch `b4`,
entry-swap `examples/kantor_story/Root.tsx` (composition `KantorStory`),
OFFSET 0 lalu 300, rakit lokal ffmpeg. Tanpa watermark/CTA (film utuh).

Revisi 18 Des 2026 (Falken): balon kata tepat di atas kepala bos (pusat
balon x=1.6 sama dengan bos, ekor tengah bawah menunjuk lurus ke kepala);
bayangan fisik — dinding/plafon/fasad menghalangi matahari (hanya masuk
lewat jendela, terhalang mullion/blind), lampu gantung + lampu plafon
lobi/koridor castShadow ke bawah, patch lantai palsu dibuang, contact AO
disamarkan. Aturan ini berlaku semua bagian Kantor Ep.4.
