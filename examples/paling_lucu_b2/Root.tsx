import React from "react";
import { Composition } from "remotion";
import { PalingLucuB2 } from "./PalingLucu";
import { FRAMES, FPS, WIDTH, HEIGHT } from "./layout";
export const Root: React.FC = () => (
  <Composition id="PalingLucuB2" component={PalingLucuB2} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
);
