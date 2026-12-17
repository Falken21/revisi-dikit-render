import React from "react";
import { Composition, Sequence } from "remotion";
import { BanjirTrotoarB1 } from "../banjir_trotoar/BanjirTrotoar";
const OFFSET = 283;
const Entry: React.FC = () => (<Sequence from={-OFFSET}><BanjirTrotoarB1 /></Sequence>);
export const Root: React.FC = () => (
  <Composition id="KantorStory" component={Entry} durationInFrames={583} fps={30} width={1080} height={1920} />
);
