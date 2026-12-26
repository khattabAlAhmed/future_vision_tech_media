// Shared by desk, board and pendant: the room they stand in, the lathe's and the
// screwdriver's marks, and what things are made of. Not a scene by itself.

// ---------------------------------------------------------------- the room
// What was just hit, set by material(): each stuff sees the lamps that suit it.
#define SEES_BRASS 0
#define SEES_ENAMEL 1
#define SEES_GLASS 2
#define SEES_BELL 4    // a brass dome: one crisp arc of window, a dark ring outside it
#define SEES_KNOB 6    // the push button on it: paler, so that it stands off
#define SEES_PLATE 3   // enamel or glass that lies almost flat to the eye
int sees = SEES_BRASS;

vec3 deskRoom(vec3 d) {
  float up = d.z, corner = dot(d, normalize(vec3(-.7, .78, .6)));
  if (sees == SEES_BELL) {
    float side_ = dot(d.xy, vec2(-.668, .744));
    vec3 c = vec3(.74, .61, .44) * smoothstep(-.22, .80, up) * (1. + .80 * side_);
    return c + vec3(.016, .015, .013) + vec3(.10, .065, .03) * smoothstep(-.35, -.85, up);
  }
  if (sees == SEES_KNOB) return vec3(1.06, .96, .78) * smoothstep(.30, .96, up) * (1. + 1.1 * dot(d.xy, vec2(-.668, .744))) + .02;
  if (sees == SEES_BRASS) {
    // Metal wants a dark room with a broad soft light high in it.
    vec3 c = mix(vec3(.020, .022, .022), vec3(.092, .086, .074), smoothstep(.05, 1., up));
    c += vec3(.230, .200, .155) * smoothstep(.35, 1., corner);
    return c + vec3(.170, .110, .050) * smoothstep(.2, -.8, up);
  }
  vec3 c = mix(vec3(.035, .050, .052), vec3(.175, .195, .190), .5 + .5 * up) + vec3(.09, .09, .08) * corner;
  return sees == SEES_PLATE ? c * vec3(.45, .95, 1.) : c;
}
vec3 deskLamps(vec3 d) {
  vec3 key = onScreen(vec3(.70, .78, .92)), c;
  if (sees == SEES_ENAMEL) {
    // A window in the wall, low as windows are: four panes.
    key = onScreen(vec3(.70, .78, .34));
    mat3 m = basis(key);
    float z = dot(d, key);
    vec2 w = vec2(dot(d, m[0]), dot(d, m[1])) / max(z, .001);
    float bars = smoothstep(.010, .055, abs(w.x)) * smoothstep(.010, .055, abs(w.y));
    c = vec3(.95, .98, 1.) * 8. * lamp(d, key, vec2(.36, .36), .08) * (z > 0. ? bars : 0.);
    c += vec3(1., .80, .55) * 1.3 * lamp(d, onScreen(vec3(-.9, -.62, .02)), vec2(.09, .85), .16);
    c += vec3(.75, .95, 1.) * 1.2 * lamp(d, onScreen(vec3(.2, 1., .12)), vec2(1.2, .10), .14);
    return c;
  }
  if (sees == SEES_GLASS) {
    // The same window, seen small in the glass.
    key = onScreen(vec3(.60, .66, 1.10));
    mat3 m = basis(key);
    vec2 w = vec2(dot(d, m[0]), dot(d, m[1])) / max(dot(d, key), .001);
    float bars = smoothstep(.004, .024, abs(w.x)) * smoothstep(.004, .024, abs(w.y));
    c = vec3(.97, .98, 1.) * 13. * lamp(d, key, vec2(.17, .17), .035) * bars;
    return c + vec3(1., .85, .62) * 3. * lamp(d, onScreen(vec3(-.70, -.62, .70)), vec2(.10, .42), .14);
  }
  if (sees == SEES_BELL || sees == SEES_KNOB) {
    // How far round from the window, and how high: that draws arcs, not spots.
    float az = acos(clamp(dot(normalize(d.xy + 1e-5), vec2(-.668, .744)), -1., 1.));
    if (sees == SEES_KNOB) return vec3(1., .97, .92) * 6. * smoothstep(1.05, .95, az) * smoothstep(.745, .765, d.z) * smoothstep(.90, .88, d.z);
    float wide = .185 * sqrt(max(1. - az * az / 1.25, 0.));
    c = vec3(1., .97, .92) * 6.5 * smoothstep(wide, wide - .035, abs(d.z - .47)) * step(.02, wide);
    az = 3.14159 - az;
    wide = .085 * sqrt(max(1. - az * az / .70, 0.));
    return c + vec3(1., .82, .56) * 1.1 * smoothstep(wide, wide - .05, abs(d.z - .12)) * step(.02, wide);
  }
  if (sees == SEES_PLATE) {
    // Hardly bent at all, so it shows a window that stands almost overhead.
    vec3 far = onScreen(vec3(.082, .070, 1.));
    mat3 m = basis(far);
    vec2 w = vec2(dot(d, m[0]), dot(d, m[1])) / max(dot(d, far), .001);
    float bars = smoothstep(.0005, .0060, abs(w.x)) * smoothstep(.0005, .0060, abs(w.y));
    c = vec3(.90, .98, 1.) * 1.25 * lamp(d, far, vec2(.046, .040), .020) * mix(.25, 1., bars);
    c += vec3(.90, .97, 1.) * 5. * lamp(d, onScreen(vec3(.70, .78, .60)), vec2(.40, .40), .20);
    return c + vec3(1., .80, .55) * 1.4 * lamp(d, onScreen(vec3(-.7, -.7, .45)), vec2(.30, .50), .20);
  }
  c = vec3(1., .96, .90) * 4.8 * lamp(d, key, vec2(.62, .27), .30);
  c += vec3(1., .78, .50) * 2.0 * lamp(d, onScreen(vec3(-.55, -.90, .30)), vec2(1.1, .10), .14);
  c += vec3(1., .97, .92) * 2.4 * lamp(d, onScreen(vec3(.25, 1., .10)), vec2(1.3, .14), .16);
  c += vec3(1., .92, .78) * .55 * lamp(d, onScreen(vec3(-.30, -.16, 1.)), vec2(.10, .34), .20);
  return c;
}
#undef KEY_COLOR
#undef RIM_COLOR
#define KEY_COLOR (vec3(1., .950, .875) * 1.55)
#define RIM_COLOR (vec3(1., .78, .52) * .34)
#define ambient deskRoom
#define lamps deskLamps

// ---------------------------------------------------------------- shared parts
#define GOLD 1
#define INK_ 2
#define SHADE 3
#define STEEL 4
#define GLASS_ 5
#define BULB 6
#define SOCKET 7
#define DARK_ 8
#define BUTTON 9
#define SHEET 10
#define UNDER 11
#define WAX 12
#define TWINE 13
#define PLATE 14
#define SCREEN 15
#define WOOD 16
#define ROLL 17
#define RUBBER 18

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.) / k;
  return min(a, b) - h * h * k * .25;
}
float smax(float a, float b, float k) { return -smin(-a, -b, k); }
float cone_(vec3 p, vec3 a, vec3 b, float ra, float rb) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
  return (length(pa - ba * h) - mix(ra, rb, h)) * .96;
}
float disc(vec3 q, float low, float high, float radius, float bevel) {
  return cylinder(length(q.xy), q.z - .5 * (low + high), radius, .5 * (high - low), bevel);
}
// Fine grooves a lathe leaves: they draw the light out into two opposite fans.
float turned(float r) { return .00032 * sin(r * 2. * PI / .0064); }
float ringAt(vec3 q, float z, float r, float w) { return torus(q - vec3(0, 0, z), r, w); }
// A slotted screw with a low domed head; its foot stands at q.z = 0.
float screw(vec3 q, float r, float a) {
  float rr = length(q.xy);
  float d = smax(rr - r, length(q - vec3(0, 0, r * .62 - r * 1.9)) - r * 1.9, r * .22);
  d = max(d, -q.z - .02);
  vec2 s = rot(a) * q.xy;
  return smax(d, -max(abs(s.x) - r * .13, r * .24 - q.z), .008);
}

Mat gold(vec3 p, vec3 n) { sees = SEES_BRASS; return warmBrass(vec3(.89, .645, .265), .11, .026, p, n); }
Mat enamel(vec3 color) { sees = SEES_ENAMEL; return solid(color, .10, .050); }
// Paper: no shine, a little cloud in it and fine fibres.
Mat paper(vec3 color, vec2 at, float grain) {
  sees = SEES_ENAMEL;
  float f = noise2(at * vec2(150., 40.)) + noise2(rot(1.1) * at * vec2(170., 46.)) - 1.;
  float cloud = noise2(at * 5.) - .5;
  // The light comes from the upper left and thins out over the sheet.
  float near = smoothstep(-2.1, 1.5, dot(at, vec2(-.62, .78)));
  return solid(color * mix(.62, .87, near) * (1. + grain * f + grain * .9 * cloud), .7, 0.);
}
