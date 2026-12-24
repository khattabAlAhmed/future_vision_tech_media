import { edge } from "@/components/brand/art/geometry";
import { vFacets, type Facet } from "@/components/hero/v3d/geometry";
import type { Dictionary } from "@/lib/i18n/dictionary";

import { DoorEmblem } from "./door-emblem";

const degrees = (value: number) => `${value.toFixed(1)}°`;

/** Each facet's three corner angles, in degrees, in corner order. */
export function facetAngles(facet: Facet): [number, number, number] {
  const [a, b, c] = facet.corners;
  const at = (
    p: readonly [number, number],
    q: readonly [number, number],
    r: readonly [number, number],
  ) => {
    const u = [q[0] - p[0], q[1] - p[1]] as const;
    const v = [r[0] - p[0], r[1] - p[1]] as const;
    const cos =
      (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v));
    return (Math.acos(Math.min(1, Math.max(-1, cos))) * 180) / Math.PI;
  };
  return [at(a, b, c), at(b, c, a), at(c, a, b)];
}

/** The V's three edge angles, from the horizontal. */
const edgeAngles = [edge.a, edge.b, 180 - edge.e] as const;

/**
 * The V's angles as real text under the picture (spec 0020.2, AC-S1), read
 * from the logo's own geometry.
 */
function Caption({ words }: { words: Dictionary["art"]["emblem"] }) {
  return (
    <div className="mt-4 text-caption text-ink-muted">
      <p className="font-semibold text-ink">{words.caption}</p>
      <ul className="label-mono mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2">
        {vFacets.map((facet) => (
          <li key={facet.name}>
            {`${words.facets[facet.name]}: `}
            <bdi dir="ltr">{facetAngles(facet).map(degrees).join(", ")}</bdi>
          </li>
        ))}
        <li>
          {`${words.edges}: `}
          <bdi dir="ltr">{edgeAngles.map(degrees).join(", ")}</bdi>
        </li>
      </ul>
    </div>
  );
}

/**
 * The Built emblem (spec 0021.1): the logo's V as a tall machined monument in
 * a brass measuring frame, on a grid cut in the floor. The scene is
 * `art/scenes/built-emblem.glsl`. With `words` it lists the V's angles below.
 */
export function BuiltEmblem({
  words,
  small = false,
  sizes,
  className,
}: {
  /** `dictionary.art`; with it, the angles are listed under the picture. */
  words?: Dictionary["art"];
  /** In a panel, where a lighter file is enough. */
  small?: boolean;
  /** An `<img sizes>` value, where it shows at another width. */
  sizes?: string;
  className?: string;
}) {
  return (
    <>
      <DoorEmblem
        piece="built-emblem"
        small={small}
        sizes={sizes}
        className={className}
      />
      {words && !small ? <Caption words={words.emblem} /> : null}
    </>
  );
}
