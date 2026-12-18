import React from "react";
import { Composition } from "remotion";
import { BakauOmbak } from "./BakauOmbak";
import { FRAMES, FPS, WIDTH, HEIGHT } from "./layout";
export const Root: React.FC = () => (
  <Composition id="BakauOmbak" component={BakauOmbak} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
);
