import { atY, edge, meet } from "@/components/brand/art/geometry";
import {
  leader,
  line,
  plate,
  plateCorners,
  type ArtPoint,
  type ArtShape,
} from "@/components/brand/art/kit";

import { peak, SceneArt, type SceneLabel, type SceneProps } from "./parts";

// The online store scene (spec 0020.2, AC-S3): a product box on a shelf
// plate, a cart facet beside it, and a tag that carries no number (no
// prices anywhere). The product box is the main plate.

const shelf = { center: [320, 300] as ArtPoint, width: 340 };
const product = { center: [300, 262] as ArtPoint, width: 150 };

/** The tag: a box with one corner cut on the V's 63.3 degree edge. */
function tag(): ArtPoint[] {
  const top = 150;
  const bottom = 196;
  const left = 186;
  const right = 238;
  const cut = atY([left, top + 20], edge.c, top);
  return [
    [left, top + 20],
    cut,
    [right, top],
    [right, bottom],
    [left, bottom],
    [left, top + 20],
  ];
}

export function shapes(): ArtShape[] {
  const box = plateCorners(product.center, product.width);
  const cartBase: ArtPoint = [402, 318];
  return [
    plate(shelf.center, shelf.width, 14, {
      solid: false,
      part: "shelf",
      order: 0,
    }),
    plate(product.center, product.width, 64, {
      part: "product",
      order: 1,
      main: true,
    }),
    peak(cartBase, 64, "light", { part: "cart", order: 2 }),
    line(tag(), { part: "tag", order: 3 }),
    leader([[238, 173], meet([238, 173], 0, box.left, edge.c), box.left], {
      order: 4,
    }),
    leader([box.left, [196, box.left[1]]], { order: 5 }),
    leader(
      [
        [cartBase[0] + 64, 318],
        [520, 318],
      ],
      { order: 5 },
    ),
    leader([plateCorners(shelf.center, shelf.width).bottom, [320, 450]], {
      order: 5,
    }),
  ];
}

function labels(words: SceneProps["words"]): SceneLabel[] {
  const w = words.scenes.store;
  const box = plateCorners(product.center, product.width);
  return [
    { x: 190, y: box.left[1] + 4, text: w.product, side: "west" },
    { x: 526, y: 322, text: w.cart, side: "east" },
    { x: 330, y: 462, text: w.shelf, side: "east" },
  ];
}

export function StoreScene({
  words,
  rendering = "drawn",
  ...rest
}: SceneProps) {
  return (
    <SceneArt
      name="store"
      shapes={shapes()}
      labels={labels(words)}
      rendering={rendering}
      {...rest}
    />
  );
}
