import React from "react";
import { Composition, Sequence } from "remotion";
import { PalingLucuB2 } from "../paling_lucu_b2/PalingLucu";
const OFFSET = 300;
const Entry: React.FC = () => (<Sequence from={-OFFSET}><PalingLucuB2 /></Sequence>);
export const Root: React.FC = () => (
  <Composition id="KantorStory" component={Entry} durationInFrames={600} fps={30} width={1080} height={1920} />
);
