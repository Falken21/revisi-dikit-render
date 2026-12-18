import React from "react";
import { Composition } from "remotion";
import { JalanBeton } from "./JalanBeton";
export const Root: React.FC = () => (
  <Composition id="JalanBeton" component={JalanBeton} durationInFrames={540} fps={30} width={1080} height={1920} />
);
