// design: a brass bow compass standing on a drawing board, part way round its
// circle. The circle carries a rose of six petals, the first thing anyone
// draws with a compass: some are inlaid, one is going in, one is still empty.
// Hero part: the pencil point and the amber line behind it.

const vec3 BOX_MIN = vec3(-1.78, 0., -1.38);
const vec3 BOX_MAX = vec3(1.98, 2.90, 1.50);
#define POOL vec4(0, 0., 0, 5.)

#define BOARD 1
#define EDGE 2
#define PETAL 3
#define FILL 4
#define ARC 5
#define BRASS_ 6
#define STEEL 7
#define PENCIL 8
#define LEAD 9
#define KNURL 10
#define RULER 11

const float TOP = .26;          // the board's face
const float R = 1.05;           // the circle
const float TURN = -.30;        // where the pencil is now
const float DRAWN = 4.3;        // how far round it has come

vec2 at(float a) { return R * vec2(cos(a), sin(a)); }

// One petal: where two circles of the same size cross.
float petal2(vec2 p, float a) {
  return max(length(p - at(a + PI / 3.)), length(p - at(a - PI / 3.))) - R;
}

void board(vec3 p) {
  float outline = rect2(p.xz - vec2(.10, 0), vec2(1.80, 1.30)) - .04;
  float z = p.y - .13;
  float body = extrude(outline, z, .13, .022);
  float a = atan(p.z, p.x), w = PI / 3.;
  float k = round(a / w), m = k * w;
  float petal = petal2(p.xz, m);
  float r = length(p.xz);
  // Between two petals, up to the circle.
  float fill = max(r - R + .05, -min(petal, min(petal2(p.xz, m + w), petal2(p.xz, m - w))) + .040);
  // Sunk beds for the pieces, a hair wider than the pieces.
  float bed = min(petal + .006, fill - .010);
  add(max(body, -max(bed, TOP - .055 - p.y)) * .9, BOARD);
  k = mod(k + 6., 6.);
  if (k != 1.) add(extrude(petal + .018, p.y - TOP + .02, .040, .012) * .8, PETAL + 20 * int(k));
  add(extrude(fill, p.y - TOP + .03, .036, .008) * .8, FILL);
  // The line it draws.
  float back = mod(TURN - a + 6. * PI, 2. * PI);
  float line = abs(r - R - .0) - .024;
  if (back > DRAWN) line = min(length(p.xz - at(TURN)), length(p.xz - at(TURN - DRAWN))) - .024;
  add(extrude(line, p.y - TOP, .016, .008), ARC);
  add(extrude(abs(outline + .09) - .010, p.y - TOP, .008, .003), EDGE);
}

// The petal being set: one end in its bed, the other still up.
void loosePetal(vec3 p) {
  float a = PI / 3. + .20;
  vec2 u = vec2(cos(a), sin(a));
  vec3 q = vec3(dot(p.xz, u) - .34, p.y - TOP - .012, dot(p.xz, vec2(-u.y, u.x)));
  q.xy *= rot(-.075);
  add(extrude(petal2(vec2(q.x, q.z), 0.) + .018, q.y - .02, .040, .012) * .8, PETAL);
  // Two spare ones wait at the side.
  for (int i = 0; i < 2; i++) {
    vec2 s = p.xz - (i == 0 ? vec2(1.43, .42) : vec2(1.60, .30));
    s *= rot(i == 0 ? 1.36 : 1.78);
    add(extrude(petal2(s + vec2(.5 * R, 0), 0.) + .018, p.y - TOP - (i == 0 ? .036 : .112), .040, .012) * .8, i == 0 ? PETAL + 60 : FILL);
  }
}

// A brass ruler lying along the board's edge.
void ruler(vec3 p) {
  add(box(p - vec3(-1.40, TOP + .014, -.02), vec3(.120, .020, 1.12), .006), RULER);
}

float taper(vec3 p, vec3 a, vec3 b, float ra, float rb) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
  return (length(pa - ba * h) - mix(ra, rb, h)) * .95;
}

void compass(vec3 p) {
  // Its own upright plane: x from the needle to the pencil.
  vec2 u = vec2(cos(TURN), sin(TURN));
  vec3 q = vec3(dot(p.xz, u) - .5 * R, p.y - TOP, dot(p.xz, vec2(-u.y, u.x)));
  float H = 1.96;
  vec3 hinge = vec3(0, H, 0), s = vec3(abs(q.x), q.yz);
  // Legs, flat and tapered.
  vec3 knee = vec3(.5 * R - .115, .46, 0);
  vec3 d = s; d.z *= 1.35;
  add(taper(d, vec3(.05, H - .05, 0), knee, .096, .064) * .74, BRASS_);
  add(cylinder(length(q.xy - hinge.xy), q.z, .185, .100, .016), BRASS_);
  add(cylinder(length(q.xy - hinge.xy), q.z, .080, .135, .012), STEEL);
  // The knurled handle.
  add(cylinder(length(q.xz), q.y - H - .20, .040, .10, .006), BRASS_);
  add(cylinder(length(q.xz), q.y - H - .43, .090, .17, .016), KNURL);
  // The screw between the legs, with its wheel.
  float y = 1.04;
  add(cylinder(length(q.yz - vec2(y, 0)), q.x, .020, .44, .004), STEEL);
  add(cylinder(length(q.yz - vec2(y, 0)), q.x, .125, .032, .010), KNURL);
  add(cylinder(length(q.yz - vec2(y, 0)), abs(q.x) - .295, .060, .055, .010), BRASS_);
  if (q.x < 0.) {
    // Needle side.
    vec3 foot = vec3(-.5 * R, 0, 0);
    add(taper(q, vec3(-knee.x, knee.y + .06, 0), mix(foot, vec3(-knee.x, knee.y, 0), .42), .080, .068), BRASS_);
    add(taper(q, mix(foot, vec3(-knee.x, knee.y, 0), .45), foot, .026, .006), STEEL);
  } else {
    vec3 foot = vec3(.5 * R, .02, 0), k = vec3(knee.x, knee.y, 0);
    vec3 dir = normalize(k - foot);
    add(taper(q, k + dir * .06, foot + dir * .22, .082, .082), BRASS_);
    add(taper(q, foot + dir * .72, foot + dir * .17, .060, .060), PENCIL);
    add(taper(q, foot + dir * .17, foot, .058, .012), LEAD);
  }
}

void shapes(vec3 p) {
  if (!skip(box(p - vec3(0, .15, 0), vec3(2.0, .17, 1.38), 0.))) board(p);
  ruler(p);
  if (p.y > .2) loosePetal(p);
  else add(max(.02, .22 - p.y), PETAL);
  compass(p);
}

Mat material(int id, vec3 p, vec3 n) {
  if (id >= PETAL && (id - PETAL) % 20 == 0) {
    int k = (id - PETAL) / 20;
    if (k == 3 || k == 5) return PAPER_ENAMEL;
    return TURQUOISE_ENAMEL;
  }
  if (id == BOARD) {
    // Thin strips of brass part the pieces.
    if (length(p.xz) < R - .035 && n.y > .9 && p.y > TOP - .01) return warmBrass(hex(0xF5BD6C), .30, .24, p, n);
    if (n.y > .9 && p.y > TOP - .01) {
      // Drawing grid, and the faint circles the rose was built from.
      vec2 g = abs(fract(p.xz / .20 + .5) - .5) * .20;
      float line = 1. - smoothstep(.0022, .0045, min(g.x, g.y));
      return solid(mix(hex(0x1B3D3D), TEAL * 1.5, line * .8), .36, .04);
    }
    return INK_ENAMEL;
  }
  if (id == EDGE) return TEAL_METAL;
  if (id == FILL) return TEAL_ENAMEL;
  if (id == ARC || id == LEAD) return AMBER_ENAMEL;
  if (id == STEEL) return metal(hex(0xBFD0D0), .22);
  if (id == PENCIL) return TURQUOISE_ENAMEL;
  if (id == RULER) {
    // Its marks, every fifth one longer.
    float s = abs(fract(p.z * 20. + .5) - .5) / 20.;
    float len = abs(fract(p.z * 4. + .5) - .5) < .06 ? .105 : .060;
    if (n.y > .9 && s < .0042 && p.x > -1.290 - len && abs(p.z + .02) < 1.07) return INK_ENAMEL;
    return PAPER_ENAMEL;
  }
  if (id == KNURL) {
    // Fine grooves for the fingers.
    float a = atan(p.x, p.z) * 14.;
    return warmBrass(hex(0xF5BD6C) * (.45 + .55 * smoothstep(-.6, .3, cos(a))), .30, .24, p, n);
  }
  return warmBrass(hex(0xF5BD6C), .30, .24, p, n);
}

void camera() { look(vec3(2.5, 6.1, 6.7), vec3(.14, .86, .0), 1.985); }
