import React from "react";
import { Composition } from "remotion";
import { KantorRealistis } from "./KantorRealistis";
import { FRAMES, FPS, WIDTH, HEIGHT } from "./layout";

export const Root: React.FC = () => (
  <Composition id="KantorRealistis" component={KantorRealistis} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
);
