// social: a small wall of baked clay with nine niches trimmed in white
// plaster, each a lit post of its own. One has swung open like a shutter, and
// a heart comes out to meet you. Hero part: the open niche.

const vec3 BOX_MIN = vec3(-1.40, 0., -.42);
const vec3 BOX_MAX = vec3(2.05, 2.98, 1.05);
#define POOL vec4(.2, 0., .2, 4.6)
#define KEY_FROM vec3(1., 1.05, .42)

#define CLAY 1
#define TRIM 2
#define SIGN 3
#define HINGE 4
#define HEART 5
#define FOOT 6
#define PANE 10    // + cell

const float PITCH = .76;
const float MID = 1.36;
const float HOLE = .29;

float heart2(vec2 p) {
  p.x = abs(p.x);
  if (p.y + p.x > 1.) return length(p - vec2(.25, .75)) - .35355;
  vec2 a = p - vec2(0, 1), b = p - .5 * max(p.x + p.y, 0.);
  return sqrt(min(dot(a, a), dot(b, b))) * sign(p.x - p.y);
}
float round2(vec2 p, vec2 h, float r) { return rect2(p, h - r) - r; }
// What each post shows: plain signs, no platform's own.
float sign2(vec2 q, int i) {
  if (i == 0) return min(min(triangle2(q, vec2(-.23, -.17), vec2(.10, -.17), vec2(-.07, .09)), triangle2(q, vec2(-.02, -.17), vec2(.23, -.17), vec2(.11, .0))) - .012, length(q - vec2(.12, .13)) - .05);
  if (i == 1) return triangle2(q, vec2(-.09, .14), vec2(-.09, -.14), vec2(.15, 0)) - .018;
  if (i == 2) return ring2(q, .125, .030);
  if (i == 3) return min(round2(q - vec2(0, .03), vec2(.17, .115), .05), triangle2(q, vec2(-.10, -.05), vec2(-.02, -.05), vec2(-.11, -.17)));
  if (i == 4) return min(length(q - vec2(0, .075)) - .075, max(length(q - vec2(0, -.17)) - .15, -q.y - .16));
  if (i == 6) return min(min(length(q + vec2(.12, 0)), length(q)), length(q - vec2(.12, 0))) - .038;
  if (i == 7) { q = abs(q); return min(length(q - vec2(.07)) - .075, length(q) - .04); }
  return max(rect2(q, vec2(.095, .15)), -(q.y + .16 - .0 - .9 * (.10 - abs(q.x))) * .74);
}

#define FLOOR_GLOW
vec3 floorGlow(vec2 q) {
  vec2 d = (q - vec2(1.05, .75)) / vec2(.95, .75);
#ifdef LIGHT
  return hex(0xFF6A48) * .45 * exp(-dot(d, d) * 1.6);
#else
  return hex(0xFF6A48) * .14 * exp(-dot(d, d) * 1.6);
#endif
}

void shapes(vec3 p) {
  vec3 q = p - vec3(0, MID, 0);
  vec2 c = clamp(round(q.xy / PITCH), -1., 1.);
  int i = int((1. - c.y) * 3. + c.x + 1.);
  vec2 l = q.xy - c * PITCH;
  float hole = round2(l, vec2(HOLE), .03);
  float wall = extrude(round2(q.xy, vec2(1.17), .05), q.z + .10, .28, .03);
  add(max(wall, -max(hole - .02, -.10 - q.z)), CLAY);
  float frame = max(round2(l, vec2(HOLE + .055), .04), -hole);
  add(extrude(frame, q.z - .19, .045, .012), TRIM);
  addGlass(extrude(hole, q.z - .03, .015, .0), PANE + i);
  if (i != 5) add(extrude(sign2(l, i), q.z - .07, .045, .014), SIGN);
  add(box(p - vec3(0, .09, -.10), vec3(1.28, .10, .36), .03), FOOT);
  // The cornice: a plaster band cut in triangles, and stepped points above it,
  // as along the roof of a tower house.
  vec3 t = p - vec3(0, MID + 1.27, -.08);
  if (!skip(box(t - vec3(0, .10, 0), vec3(1.24, .24, .34), 0.))) {
    float w = .1535, n = clamp(floor(t.x / w), -8., 7.), up = mod(n, 2.) < .5 ? 1. : -1.;
    vec2 v = vec2(t.x - (n + .5) * w, t.y * up);
    float cut = triangle2(v, vec2(-.058, -.045), vec2(.058, -.045), vec2(0, .05));
    add(max(box(t, vec3(1.235, .105, .31), .025), -max(cut, .275 - t.z)) * .9, FOOT);
    float m = clamp(round(t.x / .53), -2., 2.) * .53;
    vec2 u = vec2(abs(t.x - m), t.y - .10);
    float step_ = min(rect2(u, vec2(.13, .07)), min(rect2(u, vec2(.085, .13)), rect2(u, vec2(.04, .19))));
    add(extrude(step_, t.z + .02, .10, .012), FOOT);
  }

  // The shutter, hung on the right side of its niche.
  vec3 s = p - vec3(PITCH + HOLE + .055, MID, .24);
  s.xz *= rot(-2.15);
  s.x += HOLE + .055;
  if (!skip(box(s, vec3(.36, .36, .08), 0.))) {
    float o = round2(s.xy, vec2(HOLE), .03);
    add(extrude(max(round2(s.xy, vec2(HOLE + .055), .04), -o), s.z, .04, .012), TRIM);
    addGlass(extrude(o, s.z, .014, .0), PANE + 9);
    float x = min(abs(s.x + s.y), abs(s.x - s.y)) * .7071 - .016;
    add(extrude(max(x, o), s.z, .025, .006), TRIM);
  }
  for (int k = 0; k < 2; k++)
    add(cylinder(length(p.xz - vec2(PITCH + HOLE + .055, .24)), p.y - MID - (k == 0 ? .19 : -.19), .026, .06, .006), HINGE);
  // The heart, on its way out.
  vec3 h = p - vec3(PITCH + .02, MID, .56);
  float d = heart2(h.xy / .45 + vec2(0, .56)) * .45;
  add((length(vec2(max(d + .13, 0.), h.z)) - .13) * .9, HEART);
}

vec3 cell(int i) {
  if (i == 5) return hex(0xFFE0A8);
  if (i == 9) return hex(0x4CCBD8);
  return i == 0 ? hex(0xF7A93A) : i == 1 ? hex(0x1E9890) : i == 2 ? hex(0xFF5A36) : i == 3 ? hex(0x4CCBD8)
       : i == 4 ? hex(0xF79A22) : i == 6 ? hex(0x1E9890) : i == 7 ? hex(0xFF7A59) : hex(0x4CCBD8);
}
Mat material(int id, vec3 p, vec3 n) {
  if (id >= PANE) {
    vec3 c = cell(id - PANE);
    vec2 l = p.xy - vec2(0, MID);
    l -= clamp(round(l / PITCH), -1., 1.) * PITCH;
    float k = id == PANE + 9 ? .9 : mix(1.45, .50, smoothstep(.0, .36, length(l + vec2(-.03, .05))));
    if (id == PANE + 5) k *= 1.35;
    return pane(c, k);
  }
  if (id == CLAY) {
    // Rows of baked brick, faint.
    float row = p.y / .066, lay = abs(fract(row) - .5), k = floor(row);
    float along = abs(fract((p.x + p.z) / .26 + .5 * mod(k, 2.)) - .5);
    float joint = max(smoothstep(.40, .47, lay), smoothstep(.465, .485, along));
    vec3 c = hex(0xC9583A) * (.86 + .28 * hash21(vec2(k, floor((p.x + p.z) / .26 + .5 * mod(k, 2.)))));
    return solid(mix(c, hex(0xE08A6A), joint * .55), .8, .0);
  }
  if (id == HEART) return Mat(KIND_SOLID, hex(0xFF5A40), .22, .05, hex(0xFF4A30) * .22);
  if (id == HINGE) return BRASS;
  if (id == SIGN) return PLASTER_SMOOTH;
#ifdef LIGHT
  // A little warmer than the page, so the roof line shows on it.
  return solid(hex(0xEBE3D3), .85, .0);
#else
  return PLASTER;
#endif
}

void camera() { look(vec3(2.2, 2.3, 8.6), vec3(.22, 1.42, .1), 2.52); }
