// Shapes. Each returns the distance from p to a surface: negative inside,
// positive outside. y is up. Combine two with min (join), max (keep the
// overlap) or max(a, -b) (cut b out of a).

mat2 rot(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }

// Flat outlines (2D). `h` is always a half size.
float rect2(vec2 p, vec2 h) {
  vec2 q = abs(p) - h;
  return length(max(q, 0.)) + min(max(q.x, q.y), 0.);
}
float ring2(vec2 p, float r, float w) { return abs(length(p) - r) - w; }
float segment2(vec2 p, vec2 a, vec2 b) {
  vec2 d = b - a;
  return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.));
}
float hexagon2(vec2 p, float r) {
  const vec3 k = vec3(-.8660254, .5, .5773503);
  p = abs(p);
  p -= 2. * min(dot(k.xy, p), 0.) * k.xy;
  p -= vec2(clamp(p.x, -k.z * r, k.z * r), r);
  return length(p) * sign(p.y);
}
float triangle2(vec2 p, vec2 a, vec2 b, vec2 c) {
  vec2 e0 = b - a, e1 = c - b, e2 = a - c, v0 = p - a, v1 = p - b, v2 = p - c;
  vec2 q0 = v0 - e0 * clamp(dot(v0, e0) / dot(e0, e0), 0., 1.);
  vec2 q1 = v1 - e1 * clamp(dot(v1, e1) / dot(e1, e1), 0., 1.);
  vec2 q2 = v2 - e2 * clamp(dot(v2, e2) / dot(e2, e2), 0., 1.);
  float s = sign(e0.x * e2.y - e0.y * e2.x);
  vec2 d = min(min(vec2(dot(q0, q0), s * (v0.x * e0.y - v0.y * e0.x)),
                   vec2(dot(q1, q1), s * (v1.x * e1.y - v1.y * e1.x))),
               vec2(dot(q2, q2), s * (v2.x * e2.y - v2.y * e2.x)));
  return -sqrt(d.x) * sign(d.y);
}
// The brand's cut corner: a rectangle with its top left corner taken off at
// the V's angle. `c` is how far along the top the cut starts.
float cutRect2(vec2 p, vec2 h, float c) {
  return max(rect2(p, h), dot(p - vec2(-h.x + c, h.y), vec2(-.5835, .8121)));
}

// Solids. `r` rounds the edges, which is what makes them catch the light:
// never leave it at 0 on a main shape.
float box(vec3 p, vec3 h, float r) {
  vec3 q = abs(p) - h + r;
  return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r;
}
// A flat outline given thickness: `d` from a 2D shape, `z` along its depth,
// `h` half the thickness.
float extrude(float d, float z, float h, float r) {
  vec2 w = vec2(d, abs(z) - h) + r;
  return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - r;
}
float cylinder(float radial, float along, float radius, float h, float r) {
  return extrude(radial - radius, along, h, r);
}
float capsule(vec3 p, vec3 a, vec3 b, float r) {
  vec3 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.)) - r;
}
float torus(vec3 p, float r, float w) { return length(vec2(length(p.xy) - r, p.z)) - w; }
// Keep the overlap of a and b, with a flat 45 degree edge of width `c`. True
// only where a and b meet at about a right angle; otherwise scale it down.
float chamferMax(float a, float b, float c) { return max(max(a, b), (a + b + c) * .7071068); }

// ---------------------------------------------------------------------------
// The logo's V, from src/components/hero/v3d/geometry.ts (a test compares the
// numbers). 2 wide, 1.625 tall, centred on the origin. NEVER mirror it.

const vec2 V_LEFT_TIP = vec2(-1., .3586);
const vec2 V_LEFT_BASE = vec2(-.6917, -.3877);
const vec2 V_POINT = vec2(-.1485, -.8125);
const vec2 V_VALLEY = vec2(-.1485, -.3445);
const vec2 V_RIGHT_TIP = vec2(1., .7232);
const vec2 V_RIGHT_BASE = vec2(.4398, -.3896);
const vec2 EYE_RING = vec2(-.1335, .1452);
const float EYE_RING_R = .6429;
const float EYE_RING_W = .0489;
const vec2 EYE_PUPIL = vec2(-.141, .1292);
const float EYE_PUPIL_R = .1917;
const vec2 EYE_LIGHT = vec2(.0113, .2815);
const float EYE_LIGHT_R = .1259;

// The four facets as flat outlines, pulled in by `gap` to leave a fine seam.
// 0 left outer (turquoise), 1 left inner (teal), 2 right inner (turquoise),
// 3 right outer (teal).
float vFacet2(vec2 p, int i, float gap) {
  float d = i == 0 ? triangle2(p, V_LEFT_TIP, V_LEFT_BASE, V_POINT)
          : i == 1 ? triangle2(p, V_LEFT_TIP, V_POINT, V_VALLEY)
          : i == 2 ? triangle2(p, V_VALLEY, V_POINT, V_RIGHT_TIP)
                   : triangle2(p, V_POINT, V_RIGHT_BASE, V_RIGHT_TIP);
  return d + gap;
}
// Negative above the V's two top edges: the eye's ring only shows there.
float aboveV2(vec2 p) {
  vec2 l = normalize(V_VALLEY - V_LEFT_TIP), r = normalize(V_RIGHT_TIP - V_VALLEY);
  vec2 a = p - V_VALLEY;
  return max(l.y * a.x - l.x * a.y, r.y * a.x - r.x * a.y);
}
float eyeRing2(vec2 p) { return max(ring2(p - EYE_RING, EYE_RING_R, .5 * EYE_RING_W), aboveV2(p)); }
float eyePupil2(vec2 p) {
  return max(length(p - EYE_PUPIL) - EYE_PUPIL_R, EYE_LIGHT_R - length(p - EYE_LIGHT));
}

// The V folded like cut metal: every corner has its own height, so each facet
// is a sloped plane that meets the light its own way. `z` runs out of the
// board, `lift` scales the heights, `base` is how far the body goes back.
// Returns the distance, and the facet number for the material.
float vPlane(vec3 p, vec3 a, vec3 b, vec3 c) {
  vec3 n = normalize(cross(b - a, c - a));
  if (n.z < 0.) n = -n;
  return dot(p - a, n);
}
float foldedV(vec3 p, float lift, float base, float gap, float bevel, out int facet) {
  vec3 k = vec3(1, 1, lift);
  vec3 lt = vec3(V_LEFT_TIP, .15) * k, lb = vec3(V_LEFT_BASE, .13) * k;
  vec3 pt = vec3(V_POINT, .30) * k, va = vec3(V_VALLEY, .11) * k;
  vec3 rt = vec3(V_RIGHT_TIP, .28) * k, rb = vec3(V_RIGHT_BASE, .16) * k;
  float best = 1e5;
  facet = 0;
  for (int i = 0; i < 4; i++) {
    float top = i == 0 ? vPlane(p, lt, lb, pt) : i == 1 ? vPlane(p, lt, pt, va)
              : i == 2 ? vPlane(p, va, pt, rt) : vPlane(p, pt, rb, rt);
    float d = max(chamferMax(vFacet2(p.xy, i, gap), top, bevel), -p.z - base);
    if (d < best) { best = d; facet = i; }
  }
  // The slopes make the bevels report too much room; a shorter step is safe.
  return best * .7;
}
