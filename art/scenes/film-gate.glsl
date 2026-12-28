// The gate of a film projector, seen from the front. A heavy plate in
// ink enamel edged with brass, an opening for one frame, and above and below it
// a sprocket wheel in an opening of its own, where the film shows.
// The film (scripts/art/film-strip.mjs) runs behind it, at z < 0.
#define ORTHO 5.6
const vec3 BOX_MIN = O + vec3(-2.10, -2.80, -.02);
const vec3 BOX_MAX = O + vec3(2.10, 2.80, 1.45);
#undef KEY_FROM
#define KEY_FROM vec3(.80, .92, .95)

#define PLATE 0
#define GOLD 1
#define SCREW 2
#define WHEEL 3
#define DARK_ 4
#define BEZEL 5
#define DRUM 6

const float CX = -.20;
const vec2 BODY = vec2(1.80, 2.64);
const vec2 WIN = vec2(.97, .705);
const float WHEEL_Y = 1.772;
const vec2 SLOT = vec2(1.50, .54);
const float FACE = .52;

float bodyAt(vec2 k) {
  // Shoulders: the plate is a little narrower round the wheels.
  float a = rrect(k, BODY, .30);
  return a;
}

void shapes(vec3 p) {
  vec3 q = p - O;
  vec2 k = vec2(q.x - CX, q.y);
  float out2 = bodyAt(k);
  float win = rrect(k, WIN, .09);
  float slot = rrect(vec2(k.x, abs(k.y) - WHEEL_Y), SLOT, .16);
  // The plate, its openings cut with a slope.
  float plate = roundMax(out2 + .035, q.z - FACE, .075);
  plate = max(plate, -q.z);
  float open_ = min(slot - .07 * smoothstep(FACE - .14, FACE, q.z), win - .20);
  plate = max(plate, -open_);
  add(plate * .9, PLATE);
  // Brass round its edge, a fine line inlaid in the face, a bead round each slot.
  add(roundMax(max(out2, -out2 - .075), q.z - .34, .035), GOLD);
  add(length(vec2(out2 + .150, q.z - FACE + .004)) - .016, GOLD);
  add(length(vec2(slot - .075, q.z - FACE - .004)) - .030, GOLD);
  // The bezel of the opening: a thick frame that falls inward in two steps.
  float fr = win - .235;
  float top_ = FACE + .115;
  float bezel = roundMax(fr, q.z - top_, .040);
  // A narrow land at the film, a slope, and a small step under the lip.
  bezel = max(bezel, -(win - max(0., q.z - .06) * .30));
  bezel = max(bezel, -max(win - .185, top_ - .075 - q.z));
  add(max(bezel, -q.z) * .85, BEZEL);
  add(length(vec2(win - .175, q.z - top_ + .006)) - .014, DARK_);
  // Two slotted screws beside it.
  vec2 s = vec2(abs(k.x) - 1.430, k.y);
  add(roundMax(length(s) - .160, q.z - FACE - .012, .012), GOLD);
  add(screw(s, q.z - FACE - .085, .125, k.x < 0. ? .62 : -.35), SCREW);

  // The sprocket wheels: a brass drum on a shaft, two toothed rims.
  vec3 w = vec3(k.x, abs(q.y) - WHEEL_Y, q.z - .43);
  if (!skip(max(abs(w.x) - 1.62, length(w.yz) - .50))) {
    float r = length(w.yz), m = abs(w.x);
    add(cylinder(r, w.x, .150, 1.42, .03), WHEEL);
    add(roundMax(r - .240, m - .90, .03), DRUM);
    add(roundMax(r - .285, abs(m - .55) - .030, .02), WHEEL);
    add(roundMax(r - .330, abs(m - 1.1675) - .125, .030), WHEEL);
    add(roundMax(r - .300, abs(m - .965) - .030, .018), WHEEL);
    // Six teeth on each rim, one of them in the film.
    float a = atan(w.y, -w.z), g = PI / 3., b = a - g * floor(a / g + .5);
    vec2 t = r * vec2(cos(b), sin(b));
    float tooth = max(abs(t.y) - mix(.078, .030, clamp((t.x - .32) / .11, 0., 1.)), t.x - .435);
    tooth = max(tooth, abs(m - 1.1675) - .060);
    add((max(tooth, .2 - t.x) - .012) * .8, WHEEL);
    add(cylinder(r, m - 1.50, .150, .12, .03), DARK_);
  }

  // The latch: a brass lever on the right with a round grip.
  vec3 h = vec3(q.x - 1.60, q.y - .0, q.z);
  add(roundMax(length(vec2(h.x + .02, h.y + .95)) - .165, abs(h.z - .60) - .10, .03), GOLD);
  add(roundMax(length(vec2(h.x + .02, h.y + .95)) - .085, abs(h.z - .72) - .05, .025), GOLD);
  vec3 a0 = vec3(-.02, -.95, .62), a1 = vec3(.20, -.50, .70), a2 = vec3(.23, -.02, .76);
  float arm = min(capsule(h, a0, a1, .062), capsule(h, a1, a2, .062));
  {
    vec3 A = h - a0, B = h - a1; float ka = .10 * 0.; arm = min(arm, length(h - a1) - .066) + ka; }
  add(arm, GOLD);
  add(length((h - vec3(.235, .10, .78)) * vec3(1., .82, 1.)) - .165, GOLD);
  add(length(vec2(length(h.xz - vec2(.235, .78)) - .085, h.y + .075)) - .030, GOLD);
}

Mat material(int id, vec3 p, vec3 n) {
#ifdef BLACK
  return black();
#endif
  vec3 q = p - O;
  vec2 k = vec2(q.x - CX, q.y);
  paneGain = 0.; hazeGain = .62; windowGain = .8;
  if (id == GOLD || id == WHEEL) return brass(id == GOLD ? .13 : .17);
  if (id == SCREW) return brass(.18);
  if (id == BEZEL) {
    Mat m = brass(.14);
    // The film's warm light on the inner slope.
    float in_ = smoothstep(.16, .02, rrect(k, WIN, .09)) * smoothstep(FACE + .11, .1, q.z);
    m.glow += vec3(1., .46, .10) * .30 * in_;
    return m;
  }
  if (id == DRUM) { hazeGain = .5; return enamel(hex(0x1F3E40), .16, .06); }
  if (id == DARK_) return enamel(hex(0x0B1719), .30, .045);
  float far = dot(k, vec2(.55, -.83)) / 2.8;
  hazeGain = n.z < .8 ? .7 : .34;
  paneGain = n.z < .8 ? 0. : .60;
  return enamel(hex(0x1A3537) * (1. - .25 * far), .10, .060);
}

#define BEND
vec3 bend(int id, vec3 p, vec3 n) {
  vec3 q = p - O;
  if (id == PLATE && n.z > .85) {
    n.xy += vec2(q.x - CX, q.y) / vec2(16., 16.);
    n.xy += .006 * vec2(wave(q.xy * 1.4), wave(q.xy * 1.4 + 17.)) + .0025 * vec2(wave(q.xy * 9.), wave(q.xy * 9. + 9.));
  }
  return n;
}
void camera() { look(O + vec3(0., 0., 20.), O, 20. / 5.6); }
