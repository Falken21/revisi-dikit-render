import React from "react";
import { Composition, Sequence } from "remotion";
// Render-route swap (17 Dec 2026): installed GitHub workflow renders
// examples/kantor_story/index.ts "KantorStory" chunks 0-299 and token cannot
// edit workflows. Entry points at Stok Terbatas Bagian 1 (441 frames).
// OFFSET shifts frames: run1 OFFSET=0 -> frames 0-299,
// run2 OFFSET=300 -> frames 300-440 (first 141 chunk frames).
import { StokTerbatasB1 } from "../stok_terbatas/StokTerbatas";
const OFFSET = 300; // preview logo+kamera variatif: run1 OFFSET=0 (0-299), lalu OFFSET=300 (300-440)
const Entry: React.FC = () => (
  <Sequence from={-OFFSET}><StokTerbatasB1 /></Sequence>
);
export const Root: React.FC = () => (
  <Composition id="KantorStory" component={Entry} durationInFrames={441} fps={30} width={1080} height={1920} />
);
