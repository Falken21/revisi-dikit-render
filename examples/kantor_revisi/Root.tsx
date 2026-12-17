import React from "react";
import { Composition } from "remotion";
import { KantorRevisi } from "./KantorRevisi";
import { FRAMES, FPS, WIDTH, HEIGHT } from "./layout";
export const Root: React.FC = () => (
  <Composition id="KantorRevisi" component={KantorRevisi} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
);
