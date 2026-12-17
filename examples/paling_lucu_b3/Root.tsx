import React from "react";
import { Composition } from "remotion";
import { PalingLucuB3 } from "./PalingLucu";
import { FRAMES, FPS, WIDTH, HEIGHT } from "./layout";
export const Root: React.FC = () => (
  <Composition id="PalingLucuB3" component={PalingLucuB3} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
);
