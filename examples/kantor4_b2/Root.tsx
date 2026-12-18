import React from "react";
import { Composition } from "remotion";
import { Kantor4B2 } from "./Kantor4B2";
import { FRAMES, FPS, WIDTH, HEIGHT } from "./layout";
export const Root: React.FC = () => (
  <Composition id="Kantor4B2" component={Kantor4B2} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
);
