import React from "react";
import { Composition } from "remotion";
import { BanjirTrotoarB1 } from "./BanjirTrotoar";
import { FRAMES, FPS, WIDTH, HEIGHT } from "./layout";
export const Root: React.FC = () => (
  <Composition id="BanjirTrotoarB1" component={BanjirTrotoarB1} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
);
