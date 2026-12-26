// phone: a phone seen from the front with a very long lens, cut out of nothing.
// The page lays its live screen over the dark glass. VARIANT 101 is the black
// twin for the cut out edge.
#if VARIANT > 100
#define BLACK
#endif
const vec3 C = vec3(0., 7., 0.);
const vec3 BOX_MIN = C + vec3(-1.06, -2.14, -.20);
const vec3 BOX_MAX = C + vec3(1.06, 2.14, .20);
#define POOL_GAIN 0.
#define FLOATS

const vec2 HALF = vec2(1., 2.08);
const float CORNER = .30;
const float RIM_W = .054;      // the metal seen from the front
const float LINE_W = .013;     // the brass line
const float EDGE_W = .034;     // the black border round the screen

#define BODY 1
#define LINE 2
#define GLASS_ 3
#define KEY_ 4

// Two lamps close to the phone: a cool one by its upper left, a warm one by its
// lower right. material() says how near the point just hit is to each.
float nearCool = 0., nearWarm = 0.;
bool onBrass = false;   // brass sees a warm room, or the teal turns it olive
vec3 closeLamps(vec3 d) {
  float tilt = acos(clamp(d.z, -1., 1.));
  vec2 w = normalize(d.xy + 1e-5);
  float ul = smoothstep(.10, .80, dot(w, vec2(-.7071, .7071))), lr = smoothstep(.10, .80, dot(w, vec2(.7071, -.7071)));
  // A crisp line high on the shoulder, and a wide soft sheen below it.
  float line = smoothstep(.20, .06, abs(tilt - 1.52));
  float sheen = smoothstep(.10, .75, tilt) * smoothstep(1.45, .85, tilt);
  vec3 c = (vec3(.80, 1., 1.) * 3.4 * line + vec3(.10, .30, .31) * sheen) * ul * nearCool;
  c += (vec3(1., .56, .24) * 3.0 * line + vec3(.34, .19, .085) * sheen) * lr * nearWarm;
  if (onBrass) return vec3(1., .97, .88) * luma(c) * .9;
  // The outer edge keeps a thin cool line all round, or the phone melts into the dark.
  c += vec3(.24, .56, .58) * .38 * smoothstep(.40, .12, abs(tilt - 2.35));
  return c;
}
#define lamps closeLamps
// The dark room is teal: that is where the metal has its colour from.
vec3 darkRoom(vec3 d) {
  float tilt = acos(clamp(d.z, -1., 1.));
  if (onBrass) return vec3(.47, .47, .42) * (.75 + .35 * dot(d.xy, vec2(-.7, .7)));
  return mix(vec3(.022, .080, .082), vec3(.050, .175, .178), smoothstep(.3, 1.5, tilt)) * (.8 + .3 * d.y);
}
#define ambient darkRoom
#undef KEY_COLOR
#define KEY_COLOR (vec3(1., .96, .90) * .6)

float round2(vec2 p, vec2 h, float r) { return rect2(p, h - r) - r; }

void shapes(vec3 p) {
  vec3 q = p - C;
  float o = round2(q.xy, HALF, CORNER);
  // The frame: a band of metal with a round shoulder toward the viewer.
  add(extrude(o, q.z, .125, .058), BODY);
  add(extrude(abs(o + RIM_W + .5 * LINE_W) - .5 * LINE_W, q.z - .115, .016, .0055), LINE);
  add(extrude(o + RIM_W + LINE_W, q.z - .115, .012, .009), GLASS_);
  // One long key on the right, two short ones on the left.
  vec3 k = q - vec3(HALF.x + .006, .62, 0.);
  add(box(k, vec3(.024, .215, .050), .016), KEY_);
  k = q - vec3(-HALF.x - .006, .80, 0.);
  k.y = abs(k.y) - .165;
  add(box(k, vec3(.024, .125, .050), .016), KEY_);
}
Mat material(int id, vec3 p, vec3 n) {
#ifdef BLACK
  return solid(vec3(0), 1., 0.);
#endif
  vec3 q = p - C;
  // Along the edges the light falls off with the way from its lamp.
  float a = length((q.xy - vec2(-1., 1.75)) * vec2(1.05, .62)), b = length((q.xy - vec2(1., -1.75)) * vec2(1.05, .62));
  nearCool = exp(-a * a * .75);
  nearWarm = exp(-b * b * .75);
  onBrass = id == LINE || id == KEY_;
  if (onBrass) return metal(hex(0xF1B360) * (id == LINE ? 1.1 : 1.), .16);
  if (id == GLASS_) { return solid(vec3(.0022, .0032, .0035), .5, 0.); }
  // Two thin seams, as the frames of phones have.
  float seam = min(abs(abs(q.y) - 1.60), abs(abs(q.x) - .62) + step(abs(q.y), 2.));
  if (seam < .008) return solid(vec3(.012, .028, .030), .5, .02);
  return metal(vec3(.60, .70, .70), .19);
}
void camera() { look(C + vec3(0., 0., 60.), C, 60. / 4.44); }
