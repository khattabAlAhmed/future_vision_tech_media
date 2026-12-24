// Built: a dark workshop floor (a clean paper studio in the light theme).
// Teal and ink metal, clear glass, brass, and one amber part.

#ifdef LIGHT
#define GROUND PAPER
#define KEY_COLOR (vec3(1., .965, .91) * 1.05)
#define RIM_COLOR (vec3(1., .80, .58) * .35)
#define POOL_LIGHT vec3(0)
#define POOL_SHADE .62
#define AO_SHADE .50
#define FLOOR_COAT .05
#else
#define GROUND INK_950
#define KEY_COLOR (vec3(1., .955, .89) * 2.35)
#define RIM_COLOR (vec3(1., .72, .44) * 1.1)
#define POOL_LIGHT (hex(0x2A5C5C) * .42)
#define POOL_SHADE 1.
#define AO_SHADE .85
#define FLOOR_COAT .10
#endif
#define FLOOR_ROUGH .24

// Light with no lamp in it, used where a rough surface gathers light.
vec3 ambient(vec3 d) {
  float up = .5 + .5 * d.y;
#ifdef LIGHT
  return mix(vec3(.50, .50, .485), vec3(.92, .93, .93), up);
#else
  return mix(vec3(.024, .040, .043), vec3(.125, .208, .216), up);
#endif
}
// The lamps themselves, seen only in metal, glass and polish.
vec3 lamps(vec3 d) {
#ifdef LIGHT
  float k = .62;
  vec3 warm = vec3(1., .82, .62) * 1.5;
#else
  float k = 1.;
  vec3 warm = vec3(1., .66, .36) * 3.;
#endif
  vec3 c = vec3(1., .97, .93) * 4.6 * lamp(d, keyDir, vec2(.55, .42), .35);
  c += warm * lamp(d, rimDir, vec2(.30, .55), .30);
  // A long cool strip overhead and one low at the left draw the edges.
  c += vec3(.62, .95, 1.) * 1.5 * lamp(d, onScreen(vec3(-.25, 1., -.35)), vec2(1.6, .10), .12);
  c += vec3(.62, .95, 1.) * .9 * lamp(d, onScreen(vec3(1., .12, -.25)), vec2(.10, 1.1), .10);
  return c * k;
}

// Ready made materials.
#define INK_ENAMEL solid(hex(0x1B3D3D), .34, .045)
#define TEAL_ENAMEL solid(TEAL * 1.25, .30, .045)
#define TURQUOISE_ENAMEL solid(TURQUOISE * .92, .26, .045)
#define PAPER_ENAMEL solid(PAPER * .90, .42, .035)
// Amber keeps a little warmth of its own, or it turns olive in the shade.
#define AMBER_ENAMEL Mat(KIND_SOLID, hex(0xF29A2E), .16, .05, hex(0xF27A1E) * .10)
#define INK_METAL metal(hex(0x5E8684), .30)
#define TEAL_METAL metal(hex(0x4FA3A0), .26)
#define BRASS metal(hex(0xF1B360), .20)
#define CLEAR_GLASS glass(vec3(.52, .88, .88))

// Brass for a large part, in a room set for it. In the dark theme an upright
// face mirrors the dark side of the room and turns olive, so it keeps a little
// `warmth` of its own (about .14 to .24). In the light theme the room is white
// all round and metal looks like orange plastic, so black cards stand at its
// sides and along the horizon, as in a photographer's tent. Pass `p` and `n`.
Mat warmBrass(vec3 color, float rough, float warmth, vec3 p, vec3 n) {
#ifdef LIGHT
  vec3 r = reflect(normalize(p - camPos), n);
  float side = dot(r, camRight);
  float card = .80 * smoothstep(.42, .86, abs(side + .10));
  card = max(card, .62 * smoothstep(.16, .30, side) * smoothstep(.56, .40, side));
  card = max(card, .74 * smoothstep(-.50, -.32, r.y) * smoothstep(.10, -.10, r.y));
  return metal(mix(color, color * vec3(.26, .17, .10), card), rough);
#else
  Mat m = metal(color, rough);
  m.glow = color * vec3(.62, .44, .20) * warmth;
  return m;
#endif
}
