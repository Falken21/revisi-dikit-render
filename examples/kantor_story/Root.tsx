import React from "react";
import { Composition, Sequence } from "remotion";
// Render-route swap (17 Dec 2026): installed GitHub workflow renders
// examples/kantor_story/index.ts "KantorStory" chunks 0-299 and token cannot
// edit workflows. Entry points at KucingJatuh Bagian 1 (456 frames).
// OFFSET shifts cat frames: run1 OFFSET=0 -> frames 0-299,
// run2 OFFSET=300 -> frames 300-455 (first 156 chunk frames).
import { KucingJatuh } from "../kucing_jatuh/KucingJatuh";
const OFFSET = 300;
const Entry: React.FC = () => (
  <Sequence from={-OFFSET}><KucingJatuh /></Sequence>
);
export const Root: React.FC = () => (
  <Composition id="KantorStory" component={Entry} durationInFrames={456} fps={30} width={1080} height={1920} />
);
