import { V_SLOPE } from "./v-edge";

/** The mark's board: CSS px beside a rule, half that beside an eyebrow. */
export const MARK = { width: 34, height: 16 } as const;
/** Where its lit face ends: climbing at the V's own 35.7 degree edge. */
export const MARK_PEAK = Math.round((MARK.height / V_SLOPE) * 100) / 100;
const FOLD = 15;

/**
 * A small solid facet (spec 0021.2, AC-I9): one face in light, one in shade,
 * in the colour of the text around it. Decoration. The caller mirrors it in
 * RTL, so it climbs along the reading direction.
 */
export function FacetMark({ className }: { className?: string }) {
  const { width, height } = MARK;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      className={className}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d={`M0 ${height}L${MARK_PEAK} 0L${FOLD} ${height}Z`} />
      <path
        d={`M${MARK_PEAK} 0L${width} ${height}H${FOLD}Z`}
        fillOpacity={0.45}
      />
    </svg>
  );
}
