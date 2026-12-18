import React from "react";
import { Composition, Sequence } from "remotion";
import { JalanBeton } from "../jalan_beton/JalanBeton";
const OFFSET = 300;
const Entry: React.FC = () => (<Sequence from={-OFFSET}><JalanBeton /></Sequence>);
export const Root: React.FC = () => (
  <Composition id="KantorStory" component={Entry} durationInFrames={540} fps={30} width={1080} height={1920} />
);
