import React from "react";
import { Composition, Sequence } from "remotion";
import { Kantor4B1 } from "../kantor4_b1/Kantor4B1";
const OFFSET = 300;
const Entry: React.FC = () => (<Sequence from={-OFFSET}><Kantor4B1 /></Sequence>);
export const Root: React.FC = () => (
  <Composition id="KantorStory" component={Entry} durationInFrames={300} fps={30} width={1080} height={1920} />
);
