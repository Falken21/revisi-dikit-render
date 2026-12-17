import React from "react";
import { Composition } from "remotion";
import { KucingJatuh } from "./KucingJatuh";
import { FRAMES, FPS, WIDTH, HEIGHT } from "./layout";

export const Root: React.FC = () => (
  <Composition id="KucingJatuh" component={KucingJatuh} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
);
