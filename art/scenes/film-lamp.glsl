// A barn door spotlight seen from straight above, facing down in the picture, in
// the same units as light-plan.glsl. Its light is even from above, because the
// page turns it.
#define NO_FLOOR
const vec3 BOX_MIN = O + vec3(-1.10, -1.10, .0);
const vec3 BOX_MAX = O + vec3(1.10, 1.10, 1.66);
#undef KEY_FROM
#define KEY_FROM vec3(.30, .42, 1.25)
#undef KEY_SOFT
#define KEY_SOFT .22

#define GOLD 1
#define SHELL 2
#define DARK_ 3
#define GLOW 4
#define LEAF 5
#define RUBBER 6
#define VENT 7

const vec2 PIVOT = vec2(0., .20);
const float MID = .86;           // how high the lamp's axis is
const float FRONT = -.36;        // y of the front ring

float cone_(vec3 p, vec3 a, vec3 b, float ra, float rb) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
  return (length(pa - ba * h) - mix(ra, rb, h)) * .95;
}
// A door: a plate hinged on the front ring. x across, y away from the hinge, z its thickness.
float leaf_(vec3 k, float w0, float w1, float len) {
  float w = mix(w0, w1, clamp(k.y / len, 0., 1.));
  float d = max((abs(k.x) - w) * .97, abs(k.y - .5 * len) - .5 * len);
  return extrude(d + .04, k.z, .016, .012) - .0;
}

void shapes(vec3 p) {
  vec3 q = p - O;
  vec3 k = vec3(q.x, q.y, q.z - MID);
  float r = length(k.xz), m = abs(q.x);
  // The housing: a barrel with a domed back and ring fins.
  // It widens toward the front ring in one line.
  float wide = .385 + .085 * smoothstep(-.02, -.26, k.y);
  float barrel = roundMax(r - wide, max(k.y - .62, FRONT + .03 - k.y), .10) * .92;
  add(barrel, SHELL);
  float y = clamp(round((k.y - .37) / .085), -2., 2.) * .085 + .37;
  add(roundMax(r - .435, abs(k.y - y) - .016, .012), SHELL);
  add(roundMax(r - .402, abs(k.y - .105) - .020, .010), GOLD);
  // A row of vents on the top, with the light leaking out.
  float s = clamp(round(q.x / .088), -1., 1.) * .088;
  add(max(box(vec3(q.x - s, k.y + .045, k.z - .385), vec3(.020, .070, .05), .012), r - .392), VENT);
  // Front ring and lens.
  add(roundMax(r - .492, abs(k.y - FRONT) - .062, .024), SHELL);
  add(length(vec2(r - .488, k.y - FRONT + .040)) - .024, GOLD);
  add(length(vec2(r - .488, k.y - FRONT - .062)) - .014, GOLD);
  add(max(length(vec3(k.x, k.y - FRONT - .30, k.z)) - .545, k.y - FRONT - .02), GLOW);
  // Doors: the two at the sides stand open, the lower one lies forward, the upper one stands up.
  {
    vec3 a = vec3(m - .47, FRONT - .06 - k.y, k.z);
    a.xy *= rot(-radians(40.));
    add(leaf_(vec3(a.z, a.y, a.x), .40, .54, .54), LEAF);
    vec3 b = vec3(q.x, FRONT - .06 - k.y, k.z + .47);
    b.yz *= rot(radians(20.));
    add(leaf_(b, .43, .66, .58), LEAF);
    vec3 c = vec3(q.x, k.z - .47, k.y - FRONT + .05);
    c.yz *= rot(radians(14.));
    add(leaf_(c, .43, .54, .30), LEAF);
    // Hinges.
    add(capsule(vec3(m, k.yz), vec3(.478, FRONT - .06, -.26), vec3(.478, FRONT - .06, .26), .026), GOLD);
    add(capsule(vec3(m, k.yz), vec3(0., FRONT - .06, .478), vec3(.26, FRONT - .06, .478), .026), GOLD);
  }
  // The yoke and its two knobs, over the pivot.
  vec3 t = vec3(m - .485, q.y - PIVOT.y, k.z);
  float arm = max(abs(t.x) - .022, max(abs(t.y) - .075, abs(t.z + .28) - .42));
  add(arm - .012, GOLD);
  float kr = length(t.yz), ka = atan(t.y, t.z);
  add(roundMax(kr - .150 - .008 * cos(ka * 16.), abs(t.x - .105) - .060, .022) * .85, RUBBER);
  add(roundMax(kr - .085, abs(t.x - .165) - .030, .016), GOLD);
  // The carriage that rides on the rail.
  add(box(vec3(q.x, q.y - PIVOT.y, q.z - .20), vec3(.80, .20, .10), .06), RUBBER);
  add(box(vec3(m - .70, q.y - PIVOT.y, q.z - .27), vec3(.055, .215, .055), .03), GOLD);
  add(cylinder(length(vec2(q.x, q.y - PIVOT.y)), q.z - .32, .30, .12, .04), RUBBER);
  // A focus knob and the cable at the back.
  add(roundMax(r - .115, abs(k.y - .665) - .050, .020), GOLD);
  add(cone_(k, vec3(0, .70, 0), vec3(0, .80, 0), .060, .045), RUBBER);
}

Mat material(int id, vec3 p, vec3 n) {
#ifdef BLACK
  return black();
#endif
  vec3 q = p - O;
  windowGain = .8; hazeGain = .62;
  if (id == GOLD) return brass(.15);
  if (id == GLOW) {
    // The lens is cut in rings, hottest in its middle.
    vec2 g = vec2(q.x, q.z - MID);
    float d = length(g), ring = .5 + .5 * cos(d * 118.);
    float hot = exp(-d * d / .055);
    return Mat(KIND_SOLID, vec3(.02), .2, .05, mix(vec3(1., .70, .36), vec3(1., .93, .78), hot) * (.62 + 1.7 * hot) * (.72 + .34 * ring));
  }
  if (id == VENT) return Mat(KIND_SOLID, vec3(.02), .3, .0, vec3(1., .50, .14) * (.50 + .55 * smoothstep(.10, -.02, q.y - .0 + .045)));
  if (id == RUBBER) return enamel(hex(0x0E1819), .32, .045);
  if (id == LEAF) {
    // Black outside, bare metal on the side that faces the lens.
    bool inner = q.z < MID - .3 ? n.z > .5 : q.z > MID + .47 ? n.y < -.5 : n.y < -.1 && q.x * n.x < 0.;
    if (inner) return enamel(vec3(.20, .175, .145), .40, .05);
    return enamel(hex(0x263A3C), .30, .05);
  }
  return enamel(hex(0x1A4243), .17, .060);
}

// The light of its own glass on its doors.
#define LAMP
vec3 lampAt(vec3 p, vec2 r, out vec3 to) {
  float a = 2. * PI * r.x, s = .40 * sqrt(r.y);
  to = O + vec3(cos(a) * s, FRONT - .28, MID + sin(a) * s);
  vec3 d = to - p;
  float l = dot(d, d);
  float c = max(d.y / sqrt(l), 0.);
  return vec3(1., .66, .27) * 11. * (.16 + c) * .16 / (l * l * 1.6 + l * .35 + .035);
}
vec3 lampOnFloor(vec3 light, vec3 p) { return vec3(0); }

void camera() { look(O + vec3(0., 0., 42.), O, 42. / 2.2); }
