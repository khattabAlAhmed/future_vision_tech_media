// design: a brass bow compass standing on a drawing board, at the end of its
// circle. The circle carries a rose of six petals, the first thing anyone
// draws with a compass, laid in turquoise, white and teal.
// Hero part: the pencil point and the amber line behind it.
//
// Its film, T from 0 to 5: the bare board; the ruler crosses it and leaves the
// grid behind; the compass comes and turns round its needle; the rose is drawn
// and its beds are cut, while the compass lies down at the side; the pieces
// drop in; the last petal goes home and the compass stands up again.

vec3 boxLow, boxHigh;   // round what is there now: empty air costs time
#define BOX_MIN boxLow
#define BOX_MAX boxHigh
#define POOL vec4(0, 0., 0, 5.)
#define POOL_OVAL vec2(.485, .385)
#define POOL_REACH vec3(.440, .50, .340)
#ifdef LIGHT
#define POOL_FULL .80   // only shadows there
#else
#define POOL_FULL .30
#endif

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
const float TURN = -.30;        // where the pencil stands at the end
const float W = PI / 3.;        // from one petal to the next
const float H = 1.96;           // the compass: from its feet to its hinge
const float LEG = 2.0291;       // and along a leg
const float OPEN = .26172;      // half the angle between the legs, standing

vec2 at(float a) { return R * vec2(cos(a), sin(a)); }

// ---------------------------------------------------------------------------
// Where everything is at T, worked out once for each ray (camera()).

vec3 rulerAt; vec2 rulerTurn; float rulerSize;   // yaw and pitch
float inked;                    // the grid is there right of this x
mat3 stand; vec3 needle, needleIn; float compassSize, opened, heading;
float drawn;                    // how far round the line has come
float arcs, cut;                // the rose drawn, and how far out it is cut
float ringFall, ringSize, ringTurn;

// Petals go in round the circle from the right; the front one (1) comes last.
float petalTime(int k) {
  float turn = float(k == 0 ? 0 : 6 - k);   // 1 is the sixth
  return part(T, 3.16 + .115 * turn, k == 1 ? 4. : 3.42 + .115 * turn);
}

// Yaw, then lean back about the line between the two feet.
mat3 pose(float yaw, float lean) {
  vec3 side = vec3(-sin(yaw), 0, cos(yaw));
  float c = cos(lean), s = sin(lean);
  return mat3(vec3(cos(yaw), 0, sin(yaw)), vec3(0, c, 0) + side * s, vec3(0, -s, 0) + side * c);
}

void moments() {
  // 1. The ruler lands on the right, crosses the board and comes back a little.
  float down = part(T, 0., .34), over = soft(part(T, .30, .86)), back = soft(part(T, .84, 1.));
  float x = mix(mix(1.60, -1.58, over), -1.40, back);
  rulerSize = mix(.25, 1., soft(down));
  rulerAt = vec3(x, TOP + .014, -.02) + fall(down) * vec3(-.55, 1.35, -.25);
  rulerTurn = vec2(1.5 * (1. - soft(down)) + .035 * sin(PI * over), .5 * fall(down));
  inked = T >= 1. ? -9. : x + .5 * (1. - over) * (1. - over) - 1. * back;

  // 2. The compass comes down on its needle, then turns once round it.
  float come = part(T, 1., 1.27), round_ = part(T, 1.24, 2.);
  round_ = mix(round_, soft(round_), .4);
  drawn = 2. * PI * round_;
  // 3. It lies down at the side, and 5. stands up again.
  float rest = T < 3.5 ? soft(part(T, 2., 2.52)) : 1. - soft(part(T, 4.16, 4.90));
  heading = mix(TURN - 1.3 * (1. - soft(come)), .06, rest);
  if (T < 2.) heading += drawn;
  float lean = mix(.10 * sin(PI * round_) + .5 * (1. - soft(come)), -PI * .5 + .058, rest);
  opened = mix(mix(.08, OPEN, soft(part(T, 1.05, 1.27))), .080, rest);
  compassSize = mix(.25, 1., soft(come));
  stand = pose(heading, lean);
  needleIn = vec3(-LEG * sin(opened), H - LEG * cos(opened), 0);
  needle = mix(vec3(0, TOP, 0), vec3(1.33, TOP + .035, 1.14), rest);
  needle += fall(come) * vec3(.25, 1.55, -.5) + vec3(0, .34 * sin(PI * rest) * rest, 0);

  // 3. Six thin arcs, then the beds, opening from the middle.
  arcs = part(T, 2.08, 2.60);
  cut = (R + .20) * soft(part(T, 2.46, 2.97));
  // 4. The teal pieces come down together, as a small rose.
  float ring = part(T, 3., 3.30);
  ringFall = 1.9 * fall(ring);
  ringSize = mix(.22, 1., soft(ring));
  ringTurn = 1.3 * (1. - soft(ring));

  boxLow = vec3(-1.78, 0., -1.38);
  boxHigh = vec3(1.98, T <= 1. ? .36 : 2.90, 1.50);
  if (T > 0. && T < .34) boxHigh.y = 2.5;
  if (T > 0. && T < 1.) boxLow.x = -1.80;
  if (rest > 0.) { boxLow.z = rest < 1. ? -2.7 : -1.62; boxHigh.x = 2.05; }
  if (rest >= 1.) boxHigh.y = T > 3. && T < 4. ? 2.6 : .72;
}

// ---------------------------------------------------------------------------

// One petal: where two circles of the same size cross.
float petal2(vec2 p, float a) {
  return max(length(p - at(a + W)), length(p - at(a - W))) - R;
}
float slab(float outline, float y, float h, float r) { return extrude(outline, y, h, r) * .8; }

void board(vec3 p) {
  float outline = rect2(p.xz - vec2(.10, 0), vec2(1.80, 1.30)) - .04;
  float z = p.y - .13;
  float body = extrude(outline, z, .13, .022);
  float a = atan(p.z, p.x);
  float r = length(p.xz);
  if (cut > 0.) {
    float k = round(a / W), m = k * W;
    float petal = petal2(p.xz, m);
    // Between two petals, up to the circle.
    float fill = max(r - R + .05, -min(petal, min(petal2(p.xz, m + W), petal2(p.xz, m - W))) + .040);
    // Sunk beds for the pieces, a hair wider than the pieces.
    float bed = min(petal + .006, fill - .010);
    float deep = .055 * smoothstep(0., .20, cut - r);
    body = max(body, -max(bed, TOP - deep - p.y)) * .9;
    int i = int(mod(k + 6., 6.));
    if (petalTime(i) >= 1. && (i != 1 || T >= 4.4)) add(slab(petal + .018, p.y - TOP + .02, .040, .012), PETAL + 20 * i);
    if (T >= 3.30) add(slab(fill, p.y - TOP + .03, .036, .008), FILL);
  }
  add(body, BOARD);
  if (drawn > 0.) {
    // The line it draws.
    float back = mod(heading - a + 8. * PI, 2. * PI);
    float line = abs(r - R) - .024;
    if (T < 2. && back > drawn) line = min(length(p.xz - at(heading)), length(p.xz - at(heading - drawn))) - .024;
    add(extrude(line, p.y - TOP, .016, .008), ARC);
  }
  if (inked < 2.) add(max(extrude(abs(outline + .09) - .010, p.y - TOP, .008, .003), inked - p.x), EDGE);
}

// A petal anywhere: its middle, the way it points, how far it tips up, and
// how far it still turns its face to the viewer.
void petalAt(vec3 p, vec3 mid, float yaw, float tip, float face, float size, int id) {
  vec3 q = (p - mid) / size;
  q.yz *= rot(face);
  vec2 u = vec2(cos(yaw), sin(yaw));
  q = vec3(dot(q.xz, u), q.y, dot(q.xz, vec2(-u.y, u.x)));
  q.xy *= rot(tip);
  add(slab(petal2(q.xz + vec2(.5 * R, 0), 0.) + .018, q.y, .040, .012) * size, id);
}

void loosePieces(vec3 p) {
  if (T <= 3.) return;
  if (T < 3.30) {
    // The teal pieces, still one small rose in the air.
    vec3 q = p - vec3(0, TOP - .03 + ringFall, 0);
    q.xz *= rot(ringTurn);
    q /= ringSize;
    float r = length(q.xz), m = round(atan(q.z, q.x) / W) * W;
    float fill = max(r - R + .05, -min(petal2(q.xz, m), min(petal2(q.xz, m + W), petal2(q.xz, m - W))) + .040);
    add(slab(fill, q.y, .036, .008) * ringSize, FILL);
  }
  for (int k = 0; k < 6; k++) {
    if (k == 1) continue;
    float t = petalTime(k), m = float(k) * W;
    if (t <= 0. || t >= 1.) continue;
    float up = fall(t), turn = 1. - soft(t);
    petalAt(p, vec3(.5 * at(m), 0).xzy + vec3(0, TOP - .02 + 1.9 * up, -.45 * up), m + 1.5 * turn, .3 * turn, -1.0 * turn, mix(.34, 1., soft(t)), PETAL + 20 * k);
  }
  // Two spare ones are laid at the side at the end.
  if (T > 4.5) for (int i = 0; i < 2; i++) {
    float t = i == 0 ? part(T, 4.50, 4.80) : part(T, 4.64, 4.97), up = fall(t), turn = 1. - soft(t);
    if (t > 0.) petalAt(p, (i == 0 ? vec3(1.43, TOP + .036, .42) : vec3(1.60, TOP + .112, .30)) + vec3(.05, 1.5, -.3) * up,
      (i == 0 ? 1.7816 : 1.3616) + 1.2 * turn, .3 * turn, -1.0 * turn, mix(.34, 1., soft(t)), i == 0 ? PETAL + 60 : FILL);
  }
  // The last one waits with one end up, then goes home.
  if (T > 3.735 && T < 4.4) {
    float t = part(T, 3.735, 4.), home = part(T, 4., 4.36), s = soft(home), up = fall(t), turn = 1. - soft(t);
    float yaw = W + .20 * (1. - s) + 1.6 * turn;
    vec2 u = vec2(cos(W + .20 * (1. - s)), sin(W + .20 * (1. - s)));
    vec2 mid = u * (.5 * R + .34 * (1. - s));
    float tip = mix(-.075, 0., soft(part(home, .55, 1.))) - .16 * sin(PI * home) + .3 * turn;
    float y = mix(TOP + .032 + .039, TOP - .02, soft(part(home, .5, 1.))) + .10 * sin(PI * home);
    petalAt(p, vec3(mid.x + .55 * up, y + 1.8 * up, mid.y - .3 * up), yaw, tip, -1.0 * turn, mix(.34, 1., soft(t)), PETAL + 20);
  }
}

// A white ruler lying along the board's edge.
void ruler(vec3 p) {
  if (T <= 0.) return;
  vec3 q = (p - rulerAt) / rulerSize;
  q.xz *= rot(rulerTurn.x);
  q.yz *= rot(rulerTurn.y);
  add(box(q, vec3(.120, .020, 1.12), .006) * rulerSize, RULER);
}
vec3 onRuler(vec3 p) {
  vec3 q = (p - rulerAt) / rulerSize;
  q.xz *= rot(rulerTurn.x);
  q.yz *= rot(rulerTurn.y);
  return q;
}

float taper(vec3 p, vec3 a, vec3 b, float ra, float rb) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
  return (length(pa - ba * h) - mix(ra, rb, h)) * .95;
}

void brass(float d, int id) { add(d * compassSize, id); }
void compass(vec3 p) {
  // Its own plane: x from the needle to the pencil, y up to the handle.
  vec3 q = needleIn + (p - needle) * stand / compassSize;
  vec3 hinge = vec3(0, H, 0);
  // Each leg is drawn as it stands when open, and turned round the hinge.
  vec2 v = vec2(abs(q.x), q.y - H);
  float turn = OPEN - opened;
  vec3 s = vec3(v.x * cos(turn) - v.y * sin(turn), v.y * cos(turn) + v.x * sin(turn) + H, q.z);
  // Legs, flat and tapered.
  vec3 knee = vec3(.5 * R - .115, .46, 0);
  vec3 d = s; d.z *= 1.35;
  brass(taper(d, vec3(.05, H - .05, 0), knee, .096, .064) * .74, BRASS_);
  brass(cylinder(length(q.xy - hinge.xy), q.z, .185, .100, .016), BRASS_);
  brass(cylinder(length(q.xy - hinge.xy), q.z, .080, .135, .012), STEEL);
  // The knurled handle.
  brass(cylinder(length(q.xz), q.y - H - .20, .040, .10, .006), BRASS_);
  brass(cylinder(length(q.xz), q.y - H - .43, .090, .17, .016), KNURL);
  // The screw between the legs, with its wheel.
  float y = 1.04;
  brass(cylinder(length(q.yz - vec2(y, 0)), q.x, .020, .44, .004), STEEL);
  brass(cylinder(length(q.yz - vec2(y, 0)), q.x, .125, .032, .010), KNURL);
  brass(cylinder(length(q.yz - vec2(y, 0)), abs(q.x) - .295 - .92 * (tan(opened) - tan(OPEN)), .060, .055, .010), BRASS_);
  vec3 foot = vec3(.5 * R, 0, 0), k = knee;
  if (q.x < 0.) {
    // Needle side.
    brass(taper(s, k + vec3(0, .06, 0), mix(foot, k, .42), .080, .068), BRASS_);
    brass(taper(s, mix(foot, k, .45), foot, .026, .006), STEEL);
  } else {
    foot.y = .02;
    vec3 dir = normalize(k - foot);
    brass(taper(s, k + dir * .06, foot + dir * .22, .082, .082), BRASS_);
    brass(taper(s, foot + dir * .72, foot + dir * .17, .060, .060), PENCIL);
    brass(taper(s, foot + dir * .17, foot, .058, .012), LEAD);
  }
}

void shapes(vec3 p) {
  if (!skip(box(p - vec3(0, .15, 0), vec3(2.0, .17, 1.38), 0.))) board(p);
  ruler(p);
  if (p.y > .2) loosePieces(p);
  else add(max(.02, .22 - p.y), PETAL);
  if (T > 1.) compass(p);
}

Mat material(int id, vec3 p, vec3 n) {
  if (id >= PETAL && (id - PETAL) % 20 == 0) {
    int k = (id - PETAL) / 20;
    if (k == 3 || k == 5) return PAPER_ENAMEL;
    return TURQUOISE_ENAMEL;
  }
  if (id == BOARD) {
    float r = length(p.xz);
    // Thin strips of brass part the pieces.
    if (r < min(R - .035, cut - .06) && n.y > .9 && p.y > TOP - .01) return warmBrass(hex(0xF5BD6C), .30, .24, p, n);
    if (n.y > .9 && p.y > TOP - .01) {
      // The drawing grid, as far as the ruler has come.
      vec2 g = abs(fract(p.xz / .20 + .5) - .5) * .20;
      float line = (1. - smoothstep(.0022, .0045, min(g.x, g.y))) * step(inked, p.x);
      vec3 c = mix(hex(0x1B3D3D), TEAL * 1.5, line * .8);
      // The six arcs the rose is built from, each through the middle.
      if (arcs > 0. && r < R) for (int i = 0; i < 6; i++) {
        float m = float(i) * W;
        vec2 q = p.xz - at(m);
        float round_ = atan(-q.x * sin(m) + q.y * cos(m), -dot(q, vec2(cos(m), sin(m))));
        if (round_ < W * (2. * arcs - 1.)) c = mix(c, hex(0xF2A541), 1. - smoothstep(.0055, .0090, abs(length(q) - R)));
      }
      return solid(c, .36, .04);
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
    vec3 q = onRuler(p);
    float s = abs(fract((q.z - .02) * 20. + .5) - .5) / 20.;
    float len = abs(fract((q.z - .02) * 4. + .5) - .5) < .06 ? .105 : .060;
    if (q.y > .017 && s < .0042 && q.x > .110 - len && abs(q.z) < 1.07) return INK_ENAMEL;
    return PAPER_ENAMEL;
  }
  if (id == KNURL) {
    // Fine grooves for the fingers.
    float a = atan(p.x, p.z) * 14.;
    return warmBrass(hex(0xF5BD6C) * (.45 + .55 * smoothstep(-.6, .3, cos(a))), .30, .24, p, n);
  }
  return warmBrass(hex(0xF5BD6C), .30, .24, p, n);
}

void camera() {
  moments();
  look(vec3(2.5, 6.1, 6.7), vec3(.14, .86, .0), 1.985);
}
