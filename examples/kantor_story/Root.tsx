import React from "react";
import { Composition } from "remotion";
// Render-route swap (17 Dec 2026): the installed GitHub workflow renders
// examples/kantor_story/index.ts composition "KantorStory" and the token
// cannot edit workflows, so this entry points at the realistic-world
// version. Original painted Root backed up in
// ~/workspace/proactivity/kantor-realistis-render/Root-kantor-story-asli.tsx
import { KantorRealistis } from "../kantor_realistis/KantorRealistis";
import { FRAMES, FPS, WIDTH, HEIGHT } from "./layout";

export const Root: React.FC = () => (
  <Composition id="KantorStory" component={KantorRealistis} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
);
