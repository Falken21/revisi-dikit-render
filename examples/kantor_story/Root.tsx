import React from "react";
import { Composition, Sequence } from "remotion";
import { PalingLucuB4 } from "../paling_lucu_b4/PalingLucu";
const OFFSET = 300;
const Entry: React.FC = () => (<Sequence from={-OFFSET}><PalingLucuB4 /></Sequence>);
export const Root: React.FC = () => (
  <Composition id="KantorStory" component={Entry} durationInFrames={360} fps={30} width={1080} height={1920} />
);
