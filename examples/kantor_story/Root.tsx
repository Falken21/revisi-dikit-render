import React from "react";
import { Composition, Sequence } from "remotion";
import { PalingLucuB3 } from "../paling_lucu_b3/PalingLucu";
const OFFSET = 300;
const Entry: React.FC = () => (<Sequence from={-OFFSET}><PalingLucuB3 /></Sequence>);
export const Root: React.FC = () => (
  <Composition id="KantorStory" component={Entry} durationInFrames={480} fps={30} width={1080} height={1920} />
);
