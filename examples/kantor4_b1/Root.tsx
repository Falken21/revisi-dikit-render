import React from "react";
import { Composition } from "remotion";
import { Kantor4B1 } from "./Kantor4B1";
import { FRAMES, FPS, WIDTH, HEIGHT } from "./layout";
export const Root: React.FC = () => (
  <Composition id="Kantor4B1" component={Kantor4B1} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
);
