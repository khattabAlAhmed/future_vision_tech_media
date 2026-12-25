/** Four brass bolts, one in each corner of a sheet or a plate (why.css). */
export function Bolts() {
  return ["a", "b", "c", "d"].map((corner) => (
    <span key={corner} className="ww-bolt" aria-hidden="true" />
  ));
}
