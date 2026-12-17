import React from "react";
import { Composition } from "remotion";
import { KantorStory } from "./KantorStory";
import { FRAMES, FPS, WIDTH, HEIGHT } from "./layout";

export const Root: React.FC = () => (
  <Composition id="KantorStory" component={KantorStory} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
);
