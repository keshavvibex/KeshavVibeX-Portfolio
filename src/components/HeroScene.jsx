import { useEffect, useRef } from "react";
import { mountHeroScene } from "./heroScene.js";

export default function HeroScene() {
  const stage = useRef(null);
  const read = useRef(null);
  useEffect(() => mountHeroScene(stage.current, read.current), []);
  return (
    <div className="scene rv in" style={{ "--i": 2 }}>
      <div ref={stage} />
      <p ref={read} />
    </div>
  );
}
