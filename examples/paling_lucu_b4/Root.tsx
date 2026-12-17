import React from "react";
import { Composition } from "remotion";
import { PalingLucuB4 } from "./PalingLucu";
import { FRAMES, FPS, WIDTH, HEIGHT } from "./layout";
export const Root: React.FC = () => (
  <Composition id="PalingLucuB4" component={PalingLucuB4} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
);
