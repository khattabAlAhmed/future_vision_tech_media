// agent: the eye as a ball of clear glass, held upright in a brass ring, with
// blank speech tiles standing round it. The ring ends in the tail of a speech
// tile, like the service's icon. The glass is real, so the tiles behind it
// show bent along its edge. Hero part: the ball with its amber pupil.

const vec3 BOX_MIN = vec3(-2.12, 0., -1.35);
const vec3 BOX_MAX = vec3(2.12, 2.50, 1.0);
#define POOL vec4(0, 0., .2, 4.8)
// Both lamps stand high, so the ball shows one soft highlight and not two hard
// patches cut off at the horizon.
#define KEY_FROM vec3(.85, 1.65, .55)
#define RIM_FROM vec3(-1., 1.7, -.12)

#define BALL 1
#define PUPIL 2
#define GLINT 3
#define RING 4
#define FOOT 5
#define TILE_A 6
#define TILE_B 7
#define TILE_C 8
#define TILE_D 9
#define LINE_L 10
#define LINE_D 11
#define DOTS 12
#define BROW 13
#define BOWL 14

const vec3 C = vec3(0, 1.20, 0);
const float BALL_R = .86;

float round2(vec2 p, vec2 h, float r) { return rect2(p, h - r) - r; }
// A blank speech tile: round corners and a tail at the foot. `s` is the tail's side.
float speech2(vec2 p, vec2 h, float s) {
  float tail = triangle2(p, vec2(s * (h.x - .10), -h.y + .05), vec2(s * (h.x - .46), -h.y + .05), vec2(s * (h.x - .10), -h.y - .20));
  return min(round2(p, h, .15), tail - .012);
}

// Into a tile's own space: stands at `pos`, turned by `yaw`, leaning back.
vec3 stand(vec3 p, vec3 pos, float yaw, float lean) {
  p -= pos;
  p.xz *= rot(yaw);
  p.yz *= rot(-lean);
  return p;
}

void shapes(vec3 p) {
  vec3 q = p - C;
  addGlass(length(q) - BALL_R, BALL);
  // The pupil sits inside the ball, turned a little toward the tile that is
  // being written, so it attends and does not stare.
  vec3 e = q - vec3(.05, .05, .16);
  float glint = length(e - vec3(.17, .17, .22)) - .13;
  float pupil = length(e) - .33;
  add(max(pupil, -glint), PUPIL);
  add(max(pupil + .004, glint + .006), GLINT);
#ifdef LIGHT
  // A teal bowl behind it, in the back of the ball. Without one the clear
  // glass turns white on a paper ground, and the pupil looks like a yolk.
  add(max(abs(length(q) - .70) - .018, q.z + .16) * .9, BOWL);
#endif
  // The arc over it, open below, as over the eye in the logo.
  vec2 k = e.xy * rot(-.12);
  float w = clamp(atan(k.y, k.x) < -PI * .5 ? PI : atan(k.y, k.x), .10, PI - .10);
  add(length(vec3(k - .465 * vec2(cos(w), sin(w)), e.z - .02)) - .040, BROW);
  // The ring, its stem and its base.
  add(extrude(abs(length(q.xy) - BALL_R - .085) - .055, q.z, .085, .022), RING);
  // Its foot: the ring ends in the tail of a speech tile, set in a block.
  vec2 t0 = -.94 * vec2(cos(1.02), sin(1.02)), t1 = -.94 * vec2(cos(.40), sin(.40));
  float tail = max(triangle2(q.xy, t1, vec2(-.90, -1.02), t0) - .03, BALL_R + .03 - length(q.xy));
  add(extrude(tail, q.z, .085, .022) * .9, RING);
  add(box(p - vec3(-.20, .09, 0), vec3(.94, .10, .34), .030), FOOT);
  add(box(p - vec3(-.20, .185, 0), vec3(.84, .016, .22), .008), RING);
  // Two pins hold the ball at its sides.
  add(cylinder(length(q.yz), abs(q.x) - BALL_R - .10, .035, .13, .01), RING);

  vec2 h = vec2(.86, .53);
  vec3 a = stand(p, vec3(-1.17, 1.46, -1.05), .20, .05);
  if (!skip(box(a, vec3(.90, .80, .12), 0.))) {
    add(extrude(speech2(a.xy, h, 1.), a.z, .055, .020), TILE_A);
    float row = clamp(round(a.y / .245), -1., 1.);
    float len = row > .5 ? .57 : row > -.5 ? .47 : .25;
    add(extrude(segment2(a.xy, vec2(-.59, row * .245), vec2(-.59 + 2. * len, row * .245)) - .047, a.z - .055, .022, .010), LINE_L);
  }
  vec3 b = stand(p, vec3(1.20, 1.80, -1.0), -.22, .05);
  if (!skip(box(b, vec3(.82, .74, .18), 0.))) {
    add(extrude(speech2(b.xy, vec2(.77, .48), -1.), b.z, .055, .020), TILE_B);
    vec2 k = b.xy; k.x -= .22; k.x -= clamp(round(k.x / .30), -1., 1.) * .30;
    add(length(vec3(k, (b.z - .05) * 1.4)) * .72 - .064, DOTS);
  }
  // Rods and round feet hold the tiles up.
  for (int i = 0; i < 4; i++) {
    vec3 f = i == 0 ? vec3(-1.25, .98, -1.05) : i == 1 ? vec3(1.30, 1.36, -1.0) : i == 2 ? vec3(1.34, .26, .55) : vec3(-1.38, .24, .62);
    float s = length(p.xz - f.xz);
    add(cylinder(s, p.y - .5 * f.y, .030, .5 * f.y, .004), RING);
    add(cylinder(s, p.y - .028, .17, .030, .012), RING);
  }
  vec3 c = stand(p, vec3(1.32, .52, .55), -.38, .16);
  if (!skip(box(c, vec3(.56, .52, .12), 0.))) {
    add(extrude(speech2(c.xy, vec2(.50, .30), -1.), c.z, .050, .020), TILE_C);
    add(extrude(segment2(c.xy, vec2(-.30, .08), vec2(.28, .08)) - .036, c.z - .05, .020, .009), LINE_D);
    add(extrude(segment2(c.xy, vec2(-.30, -.09), vec2(.06, -.09)) - .036, c.z - .05, .020, .009), LINE_D);
  }
  vec3 d = stand(p, vec3(-1.36, .46, .62), .42, .18);
  if (!skip(box(d, vec3(.50, .46, .12), 0.))) {
    add(extrude(speech2(d.xy, vec2(.44, .25), 1.), d.z, .050, .020), TILE_D);
    add(extrude(segment2(d.xy, vec2(-.24, .0), vec2(.22, .0)) - .040, d.z - .05, .020, .009), LINE_L);
  }
}

Mat material(int id, vec3 p, vec3 n) {
  if (id == BALL) {
#ifdef LIGHT
    return glass(vec3(.86, .97, .97));
#else
    return glass(vec3(.64, .91, .92));
#endif
  }
  if (id == PUPIL) {
    // A little more light of its own, or the glass turns it olive.
    Mat m = AMBER_ENAMEL;
    m.glow *= 2.2;
    return m;
  }
  if (id == BOWL) return solid(TEAL * 1.35, .5, .02);
  if (id == BROW) return TURQUOISE_ENAMEL;
  if (id == GLINT) return PAPER_ENAMEL;
  if (id == RING && abs(n.z) > .9) {
    // The ring's face is turned on a lathe, so the light sweeps round it.
    vec2 d = p.xy - C.xy;
    if (length(d) > BALL_R) n = normalize(n + vec3(normalize(d) * .30, 0));
  }
  if (id == RING) return warmBrass(hex(0xF1B360), .20, .16, p, n);
  if (id == FOOT) return INK_ENAMEL;
  if (id == TILE_A) return TEAL_ENAMEL;
#ifdef LIGHT
  // A white tile would vanish on a paper ground.
  if (id == TILE_B) return INK_ENAMEL;
  if (id == DOTS) return PAPER_ENAMEL;
#endif
  if (id == TILE_B) return PAPER_ENAMEL;
  if (id == TILE_C) return TURQUOISE_ENAMEL;
  if (id == TILE_D) return TEAL_ENAMEL;
  if (id == LINE_L) return PAPER_ENAMEL;
  if (id == DOTS) return TEAL_ENAMEL;
  return INK_ENAMEL;
}

void camera() { look(vec3(.55, 1.15, 6.2), vec3(0, 1.16, 0), 1.75); }
