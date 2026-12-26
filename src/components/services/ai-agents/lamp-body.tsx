import type { PointerEvent } from "react";

import { PictureFiles } from "../shared/picture-files";
import type { Picture } from "../shared/pictures";
import { imageSet } from "./parts";
import { lampPictures } from "./pictures";

// The reading lamp as pictures (spec 0023.4, AC-A5). lamp-engine.ts gives each
// part its size and moves it. Nothing here is for a screen reader.

/** An arm: both ends keep their shape, only the middle is made longer. */
const Arm = ({
  className,
  picture,
}: {
  className: string;
  picture: Picture;
}) => (
  <i
    className={`aa-arm ${className}`}
    style={{ borderImageSource: imageSet(picture) }}
  />
);

/** The pool of light, the dark around it, and the shadows under the lamp. */
export function LampLight() {
  const { base, arm, forearm, head } = lampPictures;
  return (
    <div className="aa-light" aria-hidden="true">
      <i className="aa-warm" />
      <div className="aa-shade">
        <div className="aa-cast-base">
          <PictureFiles picture={base.shadow} alt="" when="now" />
        </div>
        <Arm className="aa-cast-arm" picture={arm.shadow} />
        <Arm className="aa-cast-forearm" picture={forearm.shadow} />
        <div className="aa-cast-head">
          <PictureFiles picture={head.shadow} alt="" when="now" />
        </div>
      </div>
      <canvas className="aa-dim" width="256" height="256" />
      <i className="aa-night" />
    </div>
  );
}

export function LampBody({
  onGrab,
}: {
  onGrab: (event: PointerEvent) => void;
}) {
  const { base, arm, forearm, head } = lampPictures;
  return (
    <div className="aa-lamp" aria-hidden="true">
      <div className="aa-lamp-base">
        <PictureFiles picture={base} alt="" when="now" />
      </div>
      <Arm className="aa-lamp-arm" picture={arm} />
      <Arm className="aa-lamp-forearm" picture={forearm} />
      <div className="aa-lamp-head" onPointerDown={onGrab}>
        <i className="aa-halo" />
        <PictureFiles picture={head.off} alt="" when="now" />
        <div className="aa-glow">
          <PictureFiles picture={head} alt="" when="now" />
        </div>
      </div>
    </div>
  );
}
