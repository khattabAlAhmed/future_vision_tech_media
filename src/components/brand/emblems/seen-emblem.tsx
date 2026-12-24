import { DoorEmblem } from "./door-emblem";

/**
 * The Seen emblem (spec 0021.1): the qamariya, the half moon window of a
 * Sana'a house, with the logo's V and its eye in the glass, laying its colours
 * on the floor. The scene is `art/scenes/seen-emblem.glsl`.
 */
export function SeenEmblem(props: {
  /** In a panel or the iris, where a lighter file is enough. */
  small?: boolean;
  /** An `<img sizes>` value, where it shows at another width. */
  sizes?: string;
  className?: string;
}) {
  return <DoorEmblem piece="seen-emblem" {...props} />;
}
