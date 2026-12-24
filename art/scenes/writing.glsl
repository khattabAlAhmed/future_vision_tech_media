// writing: a cut reed pen (qalam) leaves one thick coral stroke, raised and
// still wet, on a plaster tablet. The stroke is a curve and not a letter.
// Very close. Hero part: the wet end, where the pen leaves the page.

const vec3 BOX_MIN = vec3(-1.75, 0., -1.12);
const vec3 BOX_MAX = vec3(2.15, 2.35, 1.12);
#define POOL vec4(0, 0., 0., 3.2)
#define POOL_GAIN .8
#define KEY_FROM vec3(.95, .62, .10)
#define KEY_SOFT .05
#define RIM_FROM vec3(-.35, .62, -.80)

#define TABLET 1
#define INK_ 2
#define REED 3
#define WELL 4
#define FILL 5
#define BAND 6
#define BOARD 7

const float TOP = .22;
// The pen leans to the right and toward the writer, square to its own nib.
const vec3 TIP = vec3(.445, TOP + .085, -.245);
const vec3 AXIS = vec3(.6286, .7090, .3203);
const float FAT = .195;

const vec2 NIB = vec2(.454, .891);  // the way the nib lies
const float WIDE = .26, FROM = -.98, TO = .56;
float wave(float x) { return .30 * sin(2.75 * x + .35) - .04; }
float slope(float x) { return .825 * cos(2.75 * x + .35); }

void shapes(vec3 p) {
  vec2 q = vec2(p.x, -p.z);
  float skin = (noise2(p.xz * 6.) - .5) * .010 + (noise2(p.xz * 23.) - .5) * .003;
  // A writing board, and the plaster tablet set in it, one corner cut.
  add(extrude(cutRect2(q, vec2(1.46, .98) - .04, .46) - .04, p.y - .07, .07, .022), BOARD);
  add(extrude(cutRect2(q, vec2(1.33, .85) - .03, .43) - .03, p.y - .13, .09, .025) + skin * .6, TABLET);

  // The stroke: a broad nib held at one angle, so it runs thick going down
  // and thin going up, and both its ends are cut on the nib's own slant.
  if (p.y < .5) {
    float s = 0.;
    for (int i = 0; i < 8; i++) s = (q.y - wave(q.x - s * NIB.x)) / NIB.y;
    float x = q.x - s * NIB.x;
    float miss = abs(q.y - s * NIB.y - wave(x));
    float m = min(WIDE - abs(s), min(x - FROM, TO - x) * .9) - 3. * max(miss - .01, 0.);
    float round_ = 1. - clamp(m / .20, 0., 1.), wet = smoothstep(-.7, TO, x);
    // It starts dry, combed by the reed, and ends as a full wet bead.
    float comb = (1. - wet) * .22 * noise2(vec2(s * 34., x * 1.5));
    float h = .15 * (.60 + .55 * wet) * (1. - round_ * round_) * (1. - comb);
    add(max(-m * .8, (p.y - TOP - h) * .45), INK_);
  } else add(p.y - TOP - .19, INK_);

  // The pen: a reed, cut to a flat nib.
  vec3 r = p - TIP;
  float t = dot(r, AXIS);
  vec3 u = normalize(cross(AXIS, vec3(0, 1, 0))), v = cross(u, AXIS);
  vec2 s = vec2(dot(r, u), dot(r, v));
  float node = .020 * exp(-pow((t - 1.12) / .045, 2.)) + .016 * exp(-pow((t - 1.74) / .045, 2.));
  float body = max(length(s) - FAT - node, max(-t, t - 1.95));
  // Cut from above to a flat blade, then hollow behind the cut.
  body = max(body, s.y + .125 - .50 * max(t - .10, 0.));
  body = max(body, -max(length(s) - .115, .34 - t));
  add(body * .75, REED);
  add(cylinder(length(s), t - 1.46, FAT + .012, .055, .01), BAND);

  // A small glass well with the same colour in it.
  vec3 k = p - vec3(-.86, TOP, -.47);
  float c = length(k.xz);
  addGlass(max(extrude(c - .27, k.y - .17, .17, .05), -max(c - .19, .07 - k.y)), WELL);
  add(cylinder(c, k.y - .15, .188, .06, .004), FILL);
}

Mat material(int id, vec3 p, vec3 n) {
  if (id == TABLET) {
    float worn = noise2(p.xz * 5.) * .05;
    return solid(hex(0xF4F0E8) * (1. - worn), .8, .0);
  }
  if (id == INK_ || id == FILL) {
    // Dry where it began, wet and shining under the pen.
    float wet = smoothstep(-.8, .2, p.x);
#ifdef LIGHT
    return Mat(KIND_SOLID, hex(0xE83E20), mix(.40, .14, wet), mix(.03, .09, wet), vec3(0));
#else
    return Mat(KIND_SOLID, hex(0xEC4426), mix(.40, .11, wet), mix(.04, .20, wet), hex(0xFF4A2A) * .08);
#endif
  }
  if (id == BOARD) return TEAL_ENAMEL;
  if (id == WELL) return TURQUOISE_GLASS;
  if (id == BAND) return BRASS;
  vec3 r = p - TIP;
  float t = dot(r, AXIS);
  float grain = noise2(vec2(t * 3., atan(r.x, r.z) * 22.));
  vec3 c = mix(hex(0xC98A45), hex(0xE2B070), grain);
  c = mix(c, hex(0x7A4520), smoothstep(.05, .0, abs(t - 1.12)) * .6);
  // The nib has been in the ink.
  c = mix(hex(0xF04A2C), c, smoothstep(.10, .20, t));
  return solid(c, .38, .04);
}

void camera() { look(vec3(-1.5, 4.2, 5.2), vec3(.14, .62, .0), 2.08); }
