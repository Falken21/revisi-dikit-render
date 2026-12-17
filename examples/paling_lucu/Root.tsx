import React from "react";
import { Composition } from "remotion";
import { PalingLucuB1 } from "./PalingLucu";
import { FRAMES, FPS, WIDTH, HEIGHT } from "./layout";
export const Root: React.FC = () => (
  <Composition id="PalingLucuB1" component={PalingLucuB1} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
);
