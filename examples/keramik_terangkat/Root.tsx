import React from "react";
import { Composition } from "remotion";
import { KeramikTerangkat } from "./KeramikTerangkat";
export const Root: React.FC = () => (
  <Composition id="KeramikTerangkat" component={KeramikTerangkat} durationInFrames={510} fps={30} width={1080} height={1920} />
);
