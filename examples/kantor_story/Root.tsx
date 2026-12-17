import React from "react";
import { Composition, Sequence } from "remotion";
import { PalingLucuB1 } from "../paling_lucu/PalingLucu";
const OFFSET = 300;
const Entry: React.FC = () => (<Sequence from={-OFFSET}><PalingLucuB1 /></Sequence>);
export const Root: React.FC = () => (
  <Composition id="KantorStory" component={Entry} durationInFrames={360} fps={30} width={1080} height={1920} />
);
