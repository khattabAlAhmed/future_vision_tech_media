// The drawn part of a V facet cut: border and fill, clipped on the inline
// end corner. Sits behind its parent's content; the parent carries `facet`
// and sets --facet-fill and --facet-border (globals.css, @layer components).
export function FacetLayer() {
  return <span aria-hidden="true" className="facet-layer" />;
}
