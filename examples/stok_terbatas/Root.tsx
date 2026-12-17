import React from "react";
import { Composition } from "remotion";
import { StokTerbatasB1, StokTerbatasStory } from "./StokTerbatas";
import { FRAMES, FPS, WIDTH, HEIGHT, STORY_FRAMES } from "./layout";

export const Root: React.FC = () => (
  <>
    <Composition id="StokTerbatasB1" component={StokTerbatasB1} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="StokTerbatasStory" component={StokTerbatasStory} durationInFrames={STORY_FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} />
  </>
);
