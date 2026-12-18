# jalan_beton — arsitektur Heimaey di Gen3D
- timing.ts: timing per kata (cue frame global).
- layout.ts: SLOTS (slot shot set WORLD/CUT + kamera + glow), stageAt() world(stage), nightAt(), BOARDS per kata.
- JalanBeton.tsx: buildWorld() satu dunia persisten + set CUT; applyStage(stage) mengubah dunia per frame.
- acting.ts: tokoh melakukan kata kerja (jongkok menyentuh celah, menunjuk matahari/bulan, tangan membuka ruang napas, kaget terangkat, melambai motor).
- checks.ts: slot menutup 0..FRAMES, cue urut, stage 0..1.
