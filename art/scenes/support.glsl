// support: a job on the bench, seen from straight above. An open wrench holds
// a big nut, and the small parts lie round it in the order they go back.
// Hero part: the nut, amber.

const vec3 BOX_MIN = vec3(-2.62, 0., -1.95);
const vec3 BOX_MAX = vec3(1.95, .62, 1.95);
#define POOL vec4(-.25, 0., 0, 3.3)
#define KEY_FROM vec3(.80, .74, -.62)
#define RIM_FROM vec3(-1., .46, .5)

#define WRENCH 1
#define NUT 2
#define THREAD 3
#define STEEL 4
#define BRASS_ 5
#define TURQ 6
#define TEAL_ 7
#define INK_ 8
#define PAPER_ 9
#define GROOVE 10

const float TURN = 3.72;      // which way the handle points, on the picture

float round2(vec2 p, vec2 h, float r) { return rect2(p, h - r) - r; }

void wrench(vec2 s, float y) {
  // Along the handle: u from the nut outwards.
  vec2 d = vec2(cos(TURN), sin(TURN));
  vec2 q = vec2(dot(s, d), dot(s, vec2(-d.y, d.x)));
  float head = length(q + vec2(.05, 0)) - 1.02;
  // The jaw is as wide as the nut, open away from the handle.
  float tip = min(max(abs(q.y) - .600, q.x), hexagon2(q, .600));
  head = max(head, -tip);
  float half_ = mix(.30, .235, smoothstep(.8, 1.5, q.x));
  float bar = max(abs(q.y) - half_, max(.70 - q.x, q.x - 2.42));
  bar = min(bar, length(q - vec2(2.36, 0)) - .30);
  float hole = length(q - vec2(2.36, 0)) - .135;
  float k = clamp(.5 + .5 * (bar - head) / .22, 0., 1.);
  float d2 = max(mix(bar, head, k) - .22 * k * (1. - k), -tip);
  d2 = max(d2, -hole);
  float body = extrude(d2, y - .17, .155, .060);
  float pocket = segment2(q, vec2(1.25, 0), vec2(1.88, 0)) - .105;
  add(max(body, -max(pocket, .275 - y)) * .9, WRENCH);
  add(extrude(pocket + .012, y - .25, .030, .004), GROOVE);
}

void nut(vec2 s, float y) {
  float a = TURN;
  vec2 q = vec2(cos(a) * s.x + sin(a) * s.y, -sin(a) * s.x + cos(a) * s.y);
  float r = length(q);
  float hex_ = hexagon2(q, .585);
  float body = extrude(hex_, y - .24, .235, .020);
  // The corners of a real nut are turned off in a cone.
  body = max(body, (r + (y - .475) * 1.6 - .600) * .53);
  float bore = r - .315;
  add(max(body, -bore), NUT);
  add(max(r - .31, y - .02), INK_);
  add(extrude(abs(r - .300) - .030, y - .22, .19, .006), THREAD);
  float ring = abs(fract(y / .058) - .5) * .058;
  add(max(length(vec2(r - .272, ring)) - .014, abs(y - .22) - .18) * .8, THREAD);
}

// The small parts. Each lies in its own square, up is away from the nut.
void part(int i, vec2 q, float y) {
  float r = length(q);
  if (i == 0) {
    add(extrude(abs(r - .115) - .050, y - .03, .032, .010), STEEL);
  } else if (i == 1) {
    add(max(extrude(hexagon2(q, .150), y - .06, .065, .012), .075 - r), BRASS_);
  } else if (i == 2) {
    float dome = max(length(vec3(q, y + .10)) - .27, r - .200);
    float cross_ = min(rect2(q, vec2(.115, .026)), rect2(q, vec2(.026, .115)));
    add(max(dome, -max(cross_, .09 - y)) * .9, TURQ);
  } else if (i == 3) {
    // A bolt on its side.
    vec3 k = vec3(q.x, y - .125, q.y);
    add(extrude(hexagon2(k.xy, .125), k.z + .19, .065, .014), STEEL);
    float turn = abs(fract(k.z / .042) - .5) * .042;
    add(cylinder(length(k.xy), k.z - .10, .068 + .35 * turn, .24, .010) * .8, STEEL);
  } else if (i == 4) {
    // A chip.
    vec2 k = abs(q);
    if (k.y > k.x) k = k.yx;
    k.y = abs(k.y - .5 * .088) - .0;
    k.y -= clamp(round((k.y) / .088), 0., 1.) * .088;
    add(extrude(rect2(k - vec2(.235, 0), vec2(.050, .018)), y - .035, .014, .004), BRASS_);
    add(extrude(round2(q, vec2(.205), .02), y - .06, .058, .014), INK_);
    add(cylinder(length(q - vec2(-.12, .12)), y - .118, .030, .006, .002), TURQ);
  } else if (i == 5) {
    float a = atan(q.y, q.x), teeth = .205 + .028 * clamp(cos(a * 12.) * 2.2, -1., 1.);
    add(max(extrude((r - teeth) * .7, y - .065, .065, .012), .070 - r), TEAL_);
    add(extrude(abs(r - .092) - .024, y - .10, .045, .008), BRASS_);
  } else if (i == 6) {
    // A spring.
    vec3 k = vec3(q.x, y - .125, q.y);
    float z = k.z - clamp(round(k.z / .078), -3., 3.) * .078;
    add(length(vec2(length(k.xy) - .098, z + k.x * .10)) * .9 - .024, STEEL);
  } else if (i == 7) {
    // A bearing.
    add(extrude(abs(r - .225) - .030, y - .07, .072, .012), STEEL);
    add(extrude(abs(r - .105) - .028, y - .07, .072, .012), STEEL);
    float w = 2. * PI / 9., a = atan(q.y, q.x);
    a -= round(a / w) * w;
    add(length(vec3(r * cos(a) - .165, r * sin(a), y - .075)) - .044, BRASS_);
  } else if (i == 8) {
    // A switch.
    add(extrude(segment2(q, vec2(0, -.12), vec2(0, .12)) - .150, y - .05, .052, .016), TURQ);
    add(cylinder(length(q - vec2(0, .12)), y - .11, .108, .045, .018), PAPER_);
  } else {
    // A plug.
    add(extrude(round2(q - vec2(0, -.04), vec2(.165, .150), .035), y - .085, .085, .022), PAPER_);
    add(extrude(rect2(q - vec2(0, -.235), vec2(.060, .060)), y - .075, .050, .014), INK_);
    add(box(vec3(abs(q.x) - .080, y - .085, q.y - .175), vec3(.026, .020, .100), .008), BRASS_);
  }
}

void shapes(vec3 p) {
  vec2 s = vec2(p.x, -p.z);
  if (!skip(box(p - vec3(-.75, .17, .45), vec3(1.85, .18, 1.62), 0.))) wrench(s, p.y);
  if (!skip(length(vec3(s, p.y - .2)) - .76)) nut(s, p.y);
  for (int i = 0; i < 10; i++) {
    float a = TURN + .62 + float(i) * .5580;
    vec2 u = vec2(cos(a), sin(a)), k = s - 1.60 * u;
    if (skip(length(vec3(k, p.y - .1)) - .38)) continue;
    part(i, vec2(dot(k, vec2(u.y, -u.x)), dot(k, u)), p.y);
  }
}

Mat material(int id, vec3 p, vec3 n) {
  if (id == WRENCH) return metal(hex(0x9FC4C4), .30);
  if (id == GROOVE) return TEAL_ENAMEL;
  if (id == NUT) return AMBER_ENAMEL;
  if (id == THREAD || id == BRASS_) return warmBrass(hex(0xF1B360), .22, .18, p, n);
  if (id == STEEL) return metal(hex(0xBFD0D0), .24);
  if (id == TURQ) return TURQUOISE_ENAMEL;
  if (id == TEAL_) return TEAL_ENAMEL;
  if (id == PAPER_) return PAPER_ENAMEL;
  return INK_ENAMEL;
}

void camera() { look(vec3(-.30, 11., .02), vec3(-.30, 0., 0.), 2.45); }
