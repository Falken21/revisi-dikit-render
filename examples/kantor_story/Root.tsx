import React from "react";
import { Composition, Sequence } from "remotion";
import { Kantor4B2 } from "../kantor4_b2/Kantor4B2";
const OFFSET = 300;
const Entry: React.FC = () => (<Sequence from={-OFFSET}><Kantor4B2 /></Sequence>);
export const Root: React.FC = () => (
  <Composition id="KantorStory" component={Entry} durationInFrames={300} fps={30} width={1080} height={1920} />
);
