import React from "react";
import { Composition, Sequence } from "remotion";
import { KeramikTerangkat } from "../keramik_terangkat/KeramikTerangkat";
const OFFSET = 300;
const Entry: React.FC = () => (<Sequence from={-OFFSET}><KeramikTerangkat /></Sequence>);
export const Root: React.FC = () => (
  <Composition id="KantorStory" component={Entry} durationInFrames={510} fps={30} width={1080} height={1920} />
);
