// seen-process: the half moon window of the Seen emblem being made, in six
// stages of one object, small enough to read at 160 pixels: a plaster arch on
// its own sill. The camera, the scale and the lamp never change, so the
// pictures stand in a row as one thing growing. VARIANT is the stage:
//   1 the bare plaster, with the pattern scored on it
//   2 the openings cut through, no glass
//   3 the V set in
//   4 its eye, and the petals round it
//   5 the rest of the glass, still unlit
//   6 the sun comes through, and the colours fall on the floor
// VARIANT 7 is the picture for a page that is not there (`not-found`): the
// same window from higher up, with its glass lying on the floor before it.

#if VARIANT == 7
#define FALLEN
const vec3 BOX_MIN = vec3(-1.95, 0., -.46);
const vec3 BOX_MAX = vec3(1.95, 2.56, 2.25);
#define POOL vec4(.05, .2, .45, 2.5)
#else
const vec3 BOX_MIN = vec3(-1.62, 0., -.46);
const vec3 BOX_MAX = vec3(1.62, 2.56, .46);
#define POOL vec4(0., .1, -.15, 2.05)
#endif
#define KEY_FROM vec3(.95, .80, .55)
#define KEY_SOFT .06
#define POOL_GAIN .7

#define SLAB 0
#define FRAME 1
#define SILL 2
#define FACET 10   // + facet
#define PUPIL 15
#define PANE 20    // + tone
#define PIECE 30   // + tone, a piece on the floor

const float STILT = .80;               // how far the arch's feet run down
const vec2 CENTRE = vec2(0., 1.03);    // the arch's centre, and the eye's
const float S = .74;                   // the V's size
const vec2 V_AT = -EYE_RING * S;       // puts the eye at the arch's centre
const float CW = PI / 9.;              // the petals' step

float reach2(vec2 q) { return q.y < 0. ? abs(q.x) : length(q); }
float along2(vec2 q, float r) { return q.y >= 0. ? atan(q.y, q.x) * r : q.x > 0. ? q.y : PI * r - q.y; }
float outline2(vec2 v) {
  return min(min(vFacet2(v, 0, 0.), vFacet2(v, 1, 0.)), min(vFacet2(v, 2, 0.), vFacet2(v, 3, 0.)));
}
// One petal, x running outward: a small pointed arch.
float petal2(vec2 l) {
  float y = abs(l.y);
  return max(max(y * .985 - l.x * .1736 + .024, .555 - l.x), (l.x + y * .62 - .990) * .85);
}

// The openings in the plaster: negative inside one. `tone` is its glass, and
// `group` says when that glass goes in: 0 the V, 1 the eye, 2 the rest.
float openings2(vec2 q, out int tone, out int group) {
  float d = 9., e;
  tone = 0; group = 0;
#define T(x, c, g) e = x; if (e < d) { d = e; tone = c; group = g; }
  vec2 v = (q - V_AT) / S;
  float whole = outline2(v) * S, above = aboveV2(v) * S, r = length(q);
  int half_ = v.x < V_POINT.x ? 0 : 2;
  T(whole + .012, half_ == 0 ? 2 : 3, 0)
  float behind = .034 - whole;
  // The eye: a pale ring, and the iris round the pupil.
  T(max(max(abs(r - .478) - .030, above + .02), behind), 4, 1)
  T(max(max(r - .405, above + .02), behind), 1, 1)
  // The petals, all the way round: pointed above, and below the V cut
  // straight where the plaster ends.
  float a = atan(q.y, q.x), k = floor(a / CW), m = (k + .5) * CW;
  vec2 l = vec2(q.x * cos(m) + q.y * sin(m), -q.x * sin(m) + q.y * cos(m));
  bool over = above < 0.;
  float leaf = q.y > 0. ? petal2(l) : max(max(abs(l.y) * .985 - l.x * .1736 + .024, .555 - l.x), max(abs(q.x) - .975, -q.y - STILT + .05));
  int c = int(abs(k - 4.)) % 3;
  T(max(leaf, behind), over ? (c == 0 ? 0 : c == 1 ? 1 : 4) : (c == 0 ? 1 : c == 1 ? 0 : 4), over ? 1 : 2)
  // A row of small panes under the frame.
  float s = along2(q, 1.09), w = (PI * 1.09 + 2. * STILT - .05) / 23., n = floor((s + STILT - .025) / w);
  float bit = max(abs(reach2(q) - 1.092) - .056, abs(s + STILT - .025 - (n + .5) * w) - w * .5 + .024);
  T(max(bit, -q.y - STILT + .05), int(n + 40.) % 2 == 0 ? 2 : int(n + 40.) % 4 == 1 ? 0 : 1, 2)
#undef T
  return d;
}

// The pattern as one line down the middle of each bar, and the V's edges.
float scored2(vec2 q) {
  int tone, group;
  return min(abs(openings2(q, tone, group) - .024) - .006, abs(outline2((q - V_AT) / S)) * S);
}

// The sun, in the last stage: from behind and above, a little from the right.
const vec2 SUN = vec2(-.16, .70);  // how far a point's light lands, for its height
vec2 backUp(vec3 p) {
  // Where on the window the light at p came through, from the arch's centre.
  float up = (p.z - .02) / SUN.y;
  return vec2(p.x - SUN.x * up, p.y + up) - CENTRE;
}

#ifdef FALLEN
// The glass on the floor, seen from above: y runs away from the viewer.
// Every piece is turned, none is turned over.
// With `asked` it also adds up the light they all give off at that point, so
// one glow runs into the next without a line between them.
float fallen2(vec2 f, out int tone, bool asked, out vec3 glow) {
  float d = 9., e;
  tone = 0;
  glow = vec3(0);
#define T(x, c) e = x; if (asked) glow += pow(glassTone(c), vec3(1.2)) * exp(-max(e, 0.) * 9.); if (e < d) { d = e; tone = c; }
  const float s = S;
  // The V, come apart along its fold.
  vec2 v = rot(-.13) * (f - vec2(-.30, -1.26)) / s;
  T(vFacet2(v, 0, .012) * s, 2)
  T(vFacet2(v, 1, .012) * s, 3)
  v = rot(.09) * (f - vec2(-.15, -1.24)) / s;
  T(vFacet2(v, 2, .012) * s, 2)
  T(vFacet2(v, 3, .012) * s, 3)
  glow *= .5;  // two facets lie side by side
  // The eye, rolled a little way off.
  v = rot(.5) * (f - vec2(.86, -1.50)) / s;
  T(eyePupil2(v + EYE_PUPIL) * s, 5)
  for (int i = 0; i < 6; i++) {
    vec3 at = i == 0 ? vec3(-1.42, -.82, 2.1) : i == 1 ? vec3(-1.30, -1.66, .5) : i == 2 ? vec3(.62, -.72, 1.2)
            : i == 3 ? vec3(1.52, -.86, 2.7) : i == 4 ? vec3(1.42, -1.74, .9) : vec3(.36, -2.02, -.25);
    vec2 l = f - at.xy;
    l = vec2(l.x * cos(at.z) + l.y * sin(at.z), -l.x * sin(at.z) + l.y * cos(at.z)) + vec2(.79, 0);
    T(petal2(l), i % 3 == 0 ? 0 : i % 3 == 1 ? 1 : 4)
  }
  for (int i = 0; i < 4; i++) {
    vec3 at = i == 0 ? vec3(-.86, -.62, .3) : i == 1 ? vec3(-.72, -2.06, .8) : i == 2 ? vec3(1.10, -.60, .2) : vec3(.96, -2.06, .5);
    T(rect2(rot(at.z) * (f - at.xy), vec2(.072, .056)), i % 2 == 0 ? 2 : 0)
  }
#undef T
  return d;
}
#endif

#if VARIANT >= 6
#define FLOOR_GLOW
vec3 floorGlow(vec2 xz) {
  if (xz.y < .02) return vec3(0);
  int tone, group;
  float far = (xz.y - .02) / SUN.y;
  float d = openings2(backUp(vec3(xz.x, 0., xz.y)), tone, group), soft = .010 + .016 * far;
  float open = smoothstep(soft, -soft, d) * smoothstep(3.0, 1.2, far) * step(-STILT, far - CENTRE.y);
#ifdef FALLEN
  // Plain sun through the empty window, and each piece lights the floor round it.
  vec3 glow;
  fallen2(vec2(xz.x, -xz.y), tone, true, glow);
#ifdef LIGHT
  return hex(0xFFC87A) * open * .42 + glow * .72;
#else
  return hex(0xFFD9A0) * open * .16 + glow * .34;
#endif
#else
  vec3 c = pow(glassTone(tone), vec3(1.2));
#ifdef LIGHT
  return c * open * 1.25;
#else
  return c * open * .95;
#endif
#endif
}
#endif

#if VARIANT == 6
// The air in front of the glass holds a little of each colour.
#define HAZE
#define HAZE_MIN vec3(-1.6, 0., .16)
#define HAZE_MAX vec3(1.5, 2.3, 1.5)
vec3 haze(vec3 p) {
  vec2 q = backUp(p);
  vec3 c = vec3(0);
#define SHAFT(x, y, r, tone) { vec2 l = q - vec2(x, y); c += tone * exp(-dot(l, l) / (r * r)); }
  SHAFT(-.70, .45, .26, hex(0xFF4F2E))
  SHAFT(.02, .72, .24, hex(0xF79A22))
  SHAFT(.62, .30, .26, hex(0x35C4D6))
  SHAFT(-.45, -.35, .24, hex(0x35C4D6))
  SHAFT(.62, -.50, .24, hex(0xFF4F2E))
#undef SHAFT
  return c * .075 * smoothstep(1.5, .2, p.z) * (.5 + noise2(q * vec2(7., 2.) + 4.));
}
#endif

void shapes(vec3 p) {
  vec2 q = p.xy - CENTRE;
  float reach = reach2(q), foot = -q.y - STILT - .12;
  float skin = (noise2(p.xy * 8. + p.z) - .5) * .010;
  float slab = max(reach - 1.20, foot);
  int tone, group;
  float open = openings2(q, tone, group);
  float z = abs(p.z);
  float body = max(slab, z - .085 - skin);
#if VARIANT == 1
  // The pattern, scored with a point.
  body = max(body, -max(scored2(q) - .010, .085 - .016 - p.z)) * .8;
#else
  body = max(body, -(open + max(.02 - z * .3, 0.))) * .8;
#endif
  add(body, SLAB);

#if VARIANT > 2 && VARIANT < 7
  int facet;
  add(foldedV(vec3((q - V_AT) / S, (p.z - .05) / S), .62, .14, .012, .02, facet) * S, FACET + facet);
#endif
#if VARIANT > 3 && VARIANT < 7
  add(extrude(eyePupil2((q - V_AT) / S) * S, p.z - .03, .085, .025), PUPIL);
#if VARIANT == 4
  if (group == 1)
#else
  if (group > 0)
#endif
    addGlass(extrude(open - .012, p.z - .01, .028, .0) * .85, PANE + tone);
#endif
#ifdef FALLEN
  // Two petals held on.
  float petal = floor(atan(q.y, q.x) / CW);
  if (group == 1 && length(q) > .52 && (petal == 3. || petal == 6.))
    addGlass(extrude(open - .012, p.z - .01, .028, .0) * .85, PANE + tone);
  {
    int t;
    vec3 none;
    float g = fallen2(vec2(p.x, -p.z), t, false, none);
    addGlass(extrude(g, p.y - .040, .038, .014), PIECE + t);
  }
#endif

  // The frame round the arch: a raised band with cut triangles, and a bead.
  float band = reach - 1.305, s = along2(q, 1.305), w = (PI * 1.305 + 2. * STILT) / 34.;
  float n = floor((s + STILT) / w), up = mod(n, 2.) < .5 ? 1. : -1.;
  vec2 u = vec2(s + STILT - (n + .5) * w, band * up);
  float teeth = triangle2(u, vec2(-.066, -.050), vec2(.066, -.050), vec2(0, .062));
  float rim = max(extrude(abs(band) - .115, p.z, .155, .025), foot) + skin * .5;
  add(max(rim, -max(teeth, .125 - p.z)) * .8, FRAME);
  add(max(length(vec2(band + .125, p.z - .13)) - .034, foot) * .9, FRAME);

  // The sill it stands on.
  add(box(p - vec3(0, .075, 0), vec3(1.56, .080, .38), .025) + skin * .5, SILL);
  add(box(p - vec3(0, .180, 0), vec3(1.48, .040, .28), .018) + skin * .5, SILL);
}

// Glass: deeper toward its edge, brighter away from the lamp, with the lamp
// itself on its skin. `shine` is how much light comes through it.
Mat stained(vec3 c, float shine, float edge, vec2 at, vec3 p, vec3 n) {
  vec3 v = normalize(p - camPos);
  vec3 body = pow(c, vec3(mix(1.8, 1.0, edge)));
  vec3 skin = normalize(n + .08 * vec3(noise2(at * 7.) - .5, noise2(at * 7. + 3.) - .5, 0));
  float thick = .80 + .40 * noise2(at * vec2(5., 3.) + 2.);
  return Mat(KIND_PANE, c, .1, .04, body * shine * thick * mix(.70, 1., edge) + lamps(reflect(v, skin)) * fresnel(-dot(v, skin), .045));
}
Mat material(int id, vec3 p, vec3 n) {
  vec2 q = p.xy - CENTRE;
#if VARIANT >= 6
  // The sun is behind it.
#ifdef LIGHT
  float k = 1.08;
#else
  float k = 1.45;
#endif
#else
#ifdef LIGHT
  float k = .74;
#else
  float k = .56;
#endif
#endif
  int tone, group;
#ifdef FALLEN
  if (id >= PIECE) {
    vec3 none;
    float g = fallen2(vec2(p.x, -p.z), tone, false, none);
#ifdef LIGHT
    k = 1.0;
#else
    k = 1.15;
#endif
    return stained(glassTone(id - PIECE), k, smoothstep(0., .07, -g), p.xz, p, n);
  }
#endif
  if (id >= PANE) return stained(glassTone(id - PANE), k, smoothstep(-.01, .05, -openings2(q, tone, group)), q, p, n);
  if (id == PUPIL) return stained(hex(0xE8561A), k * .95, 1., q, p, n);
  if (id >= FACET) {
    vec2 v = (q - V_AT) / S;
    int f = id - FACET;
    float edge = clamp(-vFacet2(v, f, 0.) / .11, 0., 1.);
    return stained(f == 0 || f == 2 ? glassTone(2) : glassTone(3), k * (1.12 + .5 * n.x), edge, q, p, n);
  }
  vec3 c = hex(0xF4F0E8) * (1. - .06 * noise2(p.xy * 13.) - .05 * noise2(p.xy * 3.));
#if VARIANT == 1
  if (id == SLAB && p.z > 0.) c = mix(c, hex(0x2C7F7C), smoothstep(.016, .009, scored2(q)) * .9);
#endif
#ifdef LIGHT
  // White on white: the sides of each cut are a deeper plaster, so the
  // openings still show when the picture is small.
  if (id == SLAB) c = mix(hex(0xB79F82), c, smoothstep(.25, .75, abs(n.z)));
#endif
  return solid(c, .8, 0.);
}

#ifdef FALLEN
void camera() { look(vec3(1.7, 6.3, 7.9), vec3(.05, .84, .62), 2.20); }
#else
void camera() { look(vec3(1.95, 1.85, 6.9), vec3(.0, 1.10, .15), 2.22); }
#endif
