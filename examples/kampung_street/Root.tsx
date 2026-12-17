import React from "react";
import { Composition } from "remotion";
import { KampungStreet } from "./KampungStreet";
import { FRAMES, FPS, WIDTH, HEIGHT } from "../pirate_ship/layout";

export const Root: React.FC = () => (
  <Composition id="KampungStreet" component={KampungStreet} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
);
