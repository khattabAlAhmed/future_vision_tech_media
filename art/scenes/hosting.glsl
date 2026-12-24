// hosting: a tower of server slabs built like a Sana'a tower house, with
// white bands and small arched windows, its lights on for the night. One slab
// is drawn out like a drawer, so you see what the storeys are. Two lower
// stacks stand by it. Hero part: the lit windows.

const vec3 BOX_MIN = vec3(-2.10, 0., -1.10);
const vec3 BOX_MAX = vec3(2.15, 3.50, 1.26);
#define POOL vec4(0, 0., .4, 5.)

#define SLAB 1
#define ALT 2
#define TRIM 3
#define LIGHT_ 4
#define LED 5
#define VENT 6
#define SPACER 7
#define BASE 8
#define FAN 9
#define PULL 10

// A round topped opening: half width w, height h from its foot at y 0.
float arch2(vec2 p, float w, float h) {
  p.y -= h - w;
  return p.y > 0. ? length(p) - w : max(abs(p.x) - w, -p.y - h + w);
}

// One face of a slab: windows in a row over a strip with lamps and vents.
void face(vec2 u, float z, float w, float h, float count, bool front) {
  float pitch = 2. * (w - .14) / count;
  float i = clamp(round(u.x / pitch + .5 * (count - 1.)), 0., count - 1.) - .5 * (count - 1.);
  vec2 k = vec2(u.x - i * pitch, u.y + h - .165);
  float ww = min(.115, pitch * .30), wh = 2. * h - .295;
  float a = arch2(k, ww, wh);
  add(extrude(abs(a - .022) - .020, z, .024, .008), TRIM);
  add(extrude(a, z, .006, .001), k.y > .54 * wh ? FAN : LIGHT_);
  add(extrude(rect2(k - vec2(0, .54 * wh), vec2(ww, .008)), z, .014, .003), TRIM);
  add(extrude(rect2(k - vec2(0, .27 * wh), vec2(.008, .27 * wh)), z, .014, .003), TRIM);
  // The strip under them.
  vec2 s = vec2(u.x + w - .13, u.y + h - .075);
  s.x -= clamp(round(s.x / .075), 0., 2.) * .075;
  add(length(vec3(s, z)) - .021, LED);
  // A brass pull at each end, as on a server in its rack.
  vec2 g = vec2(abs(u.x) - w + .045, u.y + .02);
  if (front) add(box(vec3(g, z - .015), vec3(.013, .085, .026), .010), PULL);
  vec2 v = vec2(u.x - w + .13, u.y + h - .075);
  v.x -= clamp(round(v.x / .055), -5., 0.) * .055;
  add(extrude(rect2(v, vec2(.012, .024)), z, .004, .001), VENT);
}

void slab(vec3 p, vec3 c, vec3 h, float nx, float nz, int id) {
  vec3 q = p - c;
  if (skip(box(q, h + .04, 0.))) return;
  add(box(q, h, .022), id);
  if (abs(q.x) - h.x < q.z - h.z) face(q.xy, q.z - h.z, h.x, h.y, nx, true);
  else face(vec2(-q.z, q.y), abs(q.x) - h.x, h.z, h.y, nz, false);
}

void stack(vec3 p, vec3 at, int floors, vec2 h0, float shrink, float nx, float nz, float outAt) {
  vec3 q = p - at;
  float topY = .10 + float(floors) * .60;
  if (skip(box(q - vec3(0, .5 * topY + .10, .12), vec3(h0.x + .05, .5 * topY + .14, h0.y + .32), 0.))) return;
  for (int i = 0; i < floors; i++) {
    float s = float(i) * shrink;
    vec3 h = vec3(h0.x - s, .262, h0.y - s);
    slab(q, vec3(0, .10 + .30 + float(i) * .60, float(i) == outAt ? .30 : 0.), h, nx, nz, i % 2 == 0 ? SLAB : ALT);
  }
  if (outAt < 8.) {
    // The rails the open slab runs on.
    float y = .10 + .30 + outAt * .60;
    add(box(vec3(abs(q.x) - h0.x + .15, q.y - y + .30, q.z - h0.y - .10), vec3(.045, .030, .20), .010), SPACER);
  }
  // Brass spacers hold the slabs apart.
  float e = shrink * float(floors);
  vec2 k = abs(q.xz) - (h0 - e - .12);
  add(max(length(k) - .040, abs(q.y - .5 * topY) - .5 * topY + .05), SPACER);
  // The roof: a low wall with a raised step at each corner.
  vec3 r = vec3(q.x, q.y - topY - .02, q.z);
  vec2 hr = h0 - e;
  float wall = extrude(abs(rect2(r.xz, hr - .04)) - .035, r.y - .02, .055, .010);
  vec2 cr = abs(r.xz) - hr + .085;
  wall = min(wall, box(vec3(cr.x, r.y - .07, cr.y), vec3(.080, .105, .080), .012));
  add(wall, TRIM);
}

void shapes(vec3 p) {
  add(box(p - vec3(0, .055, .02), vec3(2.0, .060, 1.02), .020), BASE);
  stack(p, vec3(-.12, 0, 0), 5, vec2(.94, .80), .035, 3., 3., 2.);
  stack(p, vec3(1.42, 0, .16), 3, vec2(.50, .56), .030, 2., 2., 9.);
  stack(p, vec3(-1.56, 0, .26), 2, vec2(.40, .52), .030, 1., 2., 9.);
}

Mat material(int id, vec3 p, vec3 n) {
  if (id == LIGHT_) {
#ifdef LIGHT
    return glowing(vec3(1., .52, .13), .80);
#else
    return glowing(vec3(1., .50, .12), .95);
#endif
  }
  // The half moon over each window is coloured glass, as in the old houses.
  if (id == FAN) return glowing(vec3(1., .26, .05), .80);
  if (id == TRIM) return PAPER_ENAMEL;
  if (id == LED) return TURQUOISE_ENAMEL;
  if (id == VENT) return solid(INK_950 * .7, .5, .02);
  if (id == SPACER || id == PULL) return warmBrass(hex(0xF1B360), .22, .20, p, n);
  if (id == BASE) return INK_ENAMEL;
  if (id == SLAB || id == ALT) {
    float u = abs(n.z) > .7 ? p.x : p.z, y = mod(.662 - p.y, .60);
    // White bands painted under each roof line, in the old zigzag.
    if (abs(n.y) < .5) {
      float zig = abs(fract(u / .11) - .5) * .055;
      if (abs(y - .062 - zig) < .010 || abs(y - .030) < .0065 || abs(y - .118) < .0065) return PAPER_ENAMEL;
    }
    if (id == SLAB) return TEAL_ENAMEL;
  }
  return INK_ENAMEL;
}

void camera() { look(vec3(3.3, .50, 6.4), vec3(.02, 1.66, 0), 1.62); }
