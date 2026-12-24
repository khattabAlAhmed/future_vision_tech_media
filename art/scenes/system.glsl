// system: the parts of one company system, machined as blocks that dock on a
// single brass rail: files in drawers, people, the works, the store room. A
// fifth block is sliding in. Hero part: that block, amber.

const vec3 BOX_MIN = vec3(-2.75, 0., -.63);
const vec3 BOX_MAX = vec3(2.95, 2.34, .86);
#define POOL vec4(.1, 0., 0, 5.6)

#define TEAL_ 1
#define INK_ 2
#define BRASS_ 3
#define PAPER_ 4
#define TURQ 5
#define AMBER_ 6
#define STEEL 7
#define HOLLOW 8

const float BED = .34;     // where the blocks sit
const float W = .43;       // half a block
const float D = .46;

// A block's body: foot on the rail, soft edges.
float body(vec3 q, float h, float w) { return box(q - vec3(0, h, 0), vec3(w, h, D), .035); }

void drawers(vec3 q) {
  add(body(q, .80, W), TEAL_);
  float i = clamp(round((q.y - .80) / .49), -1., 1.);
  float y = q.y - .80 - i * .49;
  float out_ = i == 1. ? .30 : 0.;
  float front = box(vec3(q.x, y, q.z - D - out_ - .012), vec3(.36, .205, .034), .016);
  if (i == 1.) {
    // Pulled open: a tray with files standing in it.
    vec3 k = vec3(q.x, y + .02, q.z - D - .12);
    float tray = max(box(k, vec3(.33, .15, .20), .008), -box(k - vec3(0, .04, 0), vec3(.305, .15, .19), .0));
    add(tray, TEAL_);
    float n = clamp(round(k.z / .085), -1., 1.);
    add(box(k - vec3(0, .055 + .025 * n, n * .085), vec3(.28, .15, .014), .006), PAPER_);
  }
  add(front, i == 1. ? TURQ : INK_);
  add(box(vec3(q.x, y - .01, q.z - D - out_ - .055), vec3(.13, .026, .024), .012), BRASS_);
}

void people(vec3 q) {
  add(body(q, .42, W), INK_);
  // A desk plate, and three turned figures on the block.
  add(extrude(rect2(q.xy - vec2(0, .42), vec2(.30, .22)), q.z - D, .022, .010), TEAL_);
  add(extrude(segment2(q.xy, vec2(-.18, .50), vec2(.18, .50)) - .034, q.z - D - .02, .020, .008), PAPER_);
  add(extrude(segment2(q.xy, vec2(-.18, .36), vec2(.05, .36)) - .026, q.z - D - .02, .018, .008), TURQ);
  for (int i = 0; i < 3; i++) {
    vec3 c = i == 0 ? vec3(-.25, .835, .02) : i == 1 ? vec3(.25, .835, .02) : vec3(0, .835, .20);
    float s = i == 2 ? 1.12 : 1.;
    vec3 k = (q - c) / s;
    float r = length(k.xz);
    float torso = max(r - mix(.140, .060, smoothstep(0., .36, k.y)), abs(k.y - .17) - .17) * .8;
    add((min(torso, length(k - vec3(0, .42, 0)) - .112)) * s, i == 2 ? PAPER_ : TURQ);
  }
}

void works(vec3 q) {
  float b = body(q, .98, W);
  // A round window through the face, with two wheels that mesh.
  vec2 c = q.xy - vec2(0, 1.12);
  float hole = length(c) - .345;
  add(max(b, -max(hole, .16 - q.z)), TEAL_);
  add(extrude(abs(hole - .012) - .030, q.z - D, .030, .010), BRASS_);
  vec2 g = c - vec2(-.10, .06);
  float a = atan(g.y, g.x), r = length(g);
  float teeth = .195 + .022 * clamp(cos(a * 12.) * 2.4, -1., 1.);
  add(extrude(max(r - teeth, .055 - r) * .7, q.z - .30, .055, .012), BRASS_);
  g = c - vec2(.175, -.155);
  a = atan(g.y, g.x) + .2; r = length(g);
  teeth = .115 + .020 * clamp(cos(a * 8.) * 2.4, -1., 1.);
  add(extrude(max(r - teeth, .035 - r) * .7, q.z - .30, .055, .012), STEEL);
  add(box(q - vec3(0, .36, D), vec3(.28, .030, .020), .010), INK_);
  // Three signal lamps over it.
  vec2 l = q.xy - vec2(0, 1.72);
  l.x -= clamp(round(l.x / .20), -1., 1.) * .20;
  add(length(vec3(l, q.z - D + .015)) - .050, TURQ);
  add(box(q - vec3(0, .48, D), vec3(.28, .030, .020), .010), INK_);
}

void stock(vec3 q) {
  float b = body(q, .64, W);
  // Open shelves with boxes, one place free.
  vec2 k = vec2(abs(q.x) - .20, abs(q.y - .66) - .27);
  float hole = rect2(k, vec2(.165, .225));
  add(max(b, -max(hole, .06 - q.z)), INK_);
  bool right = q.x > 0., high = q.y > .66;
  vec3 c = vec3(q.x - (right ? .20 : -.20), q.y - (high ? .93 : .39) + .075, q.z - .28);
  // Two brass collars, where the next block plugs in.
  vec3 s = vec3(q.x - W - .02, abs(q.y - .66) - .36, q.z - .20);
  float mouth = rect2(s.yz, vec2(.085, .150));
  add(max(box(s, vec3(.075, .150, .215), .014), -max(mouth, -s.x - .01)), BRASS_);
  if (!(right && high)) add(box(c, vec3(.120, .150, .13), .012), right ? PAPER_ : high ? TURQ : TEAL_);
  else add(max(.05, hole), HOLLOW);
}

void incoming(vec3 q) {
  add(body(q, .74, W), AMBER_);
  // A list, its first jobs ticked.
  vec2 k = q.xy - vec2(0, .76);
  add(extrude(rect2(k, vec2(.30, .50)), q.z - D, .022, .010), PAPER_);
  add(extrude(abs(rect2(k, vec2(.32, .52))) - .016, q.z - D, .030, .010), BRASS_);
  float row = clamp(round(k.y / .30), -1., 1.);
  vec2 m = k - vec2(0, row * .30);
  add(extrude(segment2(m, vec2(.0, .0), vec2(.19, .0)) - .030, q.z - D - .022, .014, .006), TEAL_);
  vec2 t = m + vec2(.165, 0);
  if (row > -.5) add(extrude(min(segment2(t, vec2(-.058, .005), vec2(-.015, -.045)), segment2(t, vec2(-.015, -.045), vec2(.070, .055))) - .020, q.z - D - .022, .016, .006), TEAL_);
  else add(extrude(abs(rect2(t, vec2(.050))) - .010, q.z - D - .022, .012, .004), TEAL_);
  // Its plug, about to go home.
  vec3 s = vec3(q.x + W + .16, abs(q.y - .66) - .36, q.z - .20);
  add(box(s, vec3(.20, .072, .137), .020), BRASS_);
  add(box(s - vec3(.14, 0, 0), vec3(.030, .150, .215), .014), BRASS_);
}

void shapes(vec3 p) {
  // The rail on its feet.
  vec2 r = vec2(abs(p.z) - .27, p.y - .245);
  add(cylinder(length(r), p.x - .08, .062, 2.70, .012), BRASS_);
  // The bed it all stands on.
  add(box(p - vec3(.08, .03, 0), vec3(2.80, .045, .60), .018), INK_);
  float f = p.x - clamp(round(p.x / 2.45), -1., 1.) * 2.45;
  add(box(vec3(f, p.y - .12, p.z), vec3(.13, .095, .42), .020), INK_);
  vec3 q = p - vec3(0, BED, 0);
  if (!skip(box(q - vec3(-2.02, .82, .16), vec3(.46, .84, .72), 0.))) drawers(q - vec3(-2.02, 0, 0));
  if (!skip(box(q - vec3(-1.12, .75, 0), vec3(.46, .77, .52), 0.))) people(q - vec3(-1.12, 0, 0));
  if (!skip(box(q - vec3(-.22, .99, 0), vec3(.46, 1.0, .52), 0.))) works(q - vec3(-.22, 0, 0));
  if (!skip(box(q - vec3(.74, .65, 0), vec3(.52, .66, .50), 0.))) stock(q - vec3(.68, 0, 0));
  if (!skip(box(q - vec3(1.88, .75, 0), vec3(.72, .77, .50), 0.))) incoming(q - vec3(2.02, 0, 0));
}

Mat material(int id, vec3 p, vec3 n) {
  if (id == TEAL_) return TEAL_ENAMEL;
  if (id == INK_) return INK_ENAMEL;
  if (id == BRASS_) return warmBrass(hex(0xF1B360), .20, .20, p, n);
  if (id == PAPER_) return PAPER_ENAMEL;
  if (id == TURQ) return TURQUOISE_ENAMEL;
#ifdef LIGHT
  // Its shaded side, seen edge on, would mirror the white room and turn pink.
  if (id == AMBER_ && n.x > .6) return solid(hex(0xD87C1C), .6, 0.);
#endif
  if (id == AMBER_) return AMBER_ENAMEL;
  if (id == STEEL) return metal(hex(0xBFD0D0), .22);
  return INK_ENAMEL;
}

void camera() { look(vec3(4.2, 3.5, 9.6), vec3(.12, .96, 0), 2.20); }
