import { PictureFiles } from "../shared/picture-files";
import { frontPicture, shadowPicture } from "./pictures";

// The V from the front, as every place on the page shows it.

/** The one large picture of the first screen. */
export const FirstFront = ({ alt }: { alt: string }) => (
  <PictureFiles picture={frontPicture} alt={alt} when="first" />
);

/** The same file again, in a copy of the page: it says nothing new. */
export const FrontCopy = () => <PictureFiles picture={frontPicture} alt="" />;

export const Shadow = () => (
  <PictureFiles picture={shadowPicture} alt="" when="now" />
);
