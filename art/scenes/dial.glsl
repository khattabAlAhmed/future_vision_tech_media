// dial: a large round instrument for the six stages of the work. VARIANT 1 is
// the dial with its glass, 2 the needle by itself, pointing straight up.

#define ORTHO PIC_H
#define GOLD 0
#define FACE 1
#define GLASS_ 2
#define INK_ 3
#define TIP 4
#define SHEET 5
#define RUBBER 6

#if KIND == 1
const vec3 BOX_MIN = O + vec3(-2.96, -2.96, -.9);
const vec3 BOX_MAX = O + vec3(2.96, 2.96, .80);
#else
const vec3 BOX_MIN = O + vec3(-.42, -.80, -.02);
const vec3 BOX_MAX = O + vec3(.42, 1.74, .42);
#endif

const float STUD_R = 1.86;

void shapes(vec3 p) {
  vec3 q = p - O;
  float r = length(q.xy);
#if KIND == 1
  // The bezel: a milled ring, a deep groove, a polished slope down to the face.
  float t = atan(q.x, q.y);
  float mill = .5 + .5 * cos(t * 132.);
  float outer = roundMax(r - 2.93 + .024 * mill, length(vec2(r - 2.78, (q.z + .10) * .55)) - .21, .10);
  outer = max(outer, 2.66 - r);
  add(outer * .8, GOLD);
  add(max(length(vec2(r - 2.60, q.z - .30)) - .135, -q.z - .5), GOLD);
  add(max(roundMax(max(r - 2.68, 2.50 - r), q.z - .30, .02), -q.z - .5), GOLD);
  // A ring of ink enamel falls from it to the face.
  float slope = (q.z - .30 + .95 * max(2.52 - r, 0.)) * .72;
  add(max(max(slope, max(r - 2.54, 2.26 - r)), -q.z - .5), INK_);
  add(length(vec2(r - 2.265, q.z - .055)) - .030, GOLD);
  // The face, a shallow bowl of cream enamel with a step round its middle.
  float up = .035 * smoothstep(1.16, 1.12, r) + .05 * smoothstep(1.75, 2.28, r);
  add(max((q.z + .02 - up) * .92, r - 2.45), FACE);
  add(length(vec2(r - 1.14, q.z - .02)) - .022, GOLD);
  // Six raised studs over 200 degrees, the last one larger, on a fine line.
  float k = clamp(round((degrees(t) + 100.) / 40.), 0., 5.);
  float at = radians(-100. + 40. * k);
  vec2 s = q.xy - STUD_R * vec2(sin(at), cos(at));
  float big_ = k > 4.5 ? 1.55 : 1., d = length(s);
  add(roundMax(d - .150 * big_, q.z - .06, .03), GOLD);
  add(length(vec3(s, (q.z - .05) * 1.05)) - .112 * big_, GOLD);
  float arc = max(abs(r - STUD_R) - .012, (abs(t) - radians(100.)) * r);
  add(max(arc, abs(q.z) - .045), GOLD);
  // The seat of the needle.
  add(roundMax(r - .27, q.z - .10, .035), GOLD);
  add(roundMax(r - .205, q.z - .125, .02), INK_);
  // The glass: a low dome.
  float dome = max(length(q - vec3(0, 0, -7.02)) - 7.80, .33 - q.z);
#ifdef BLACK
  add(max(dome, r - 2.50), INK_);
#else
  addGlass(max(dome, r - 2.50), GLASS_);
#endif
#else
  // The needle: two facets that meet on a ridge, and a broad coral arrow whose
  // point ends at the inner edge of the studs.
  float y = q.y, x = abs(q.x), u = clamp(y / 1.2, 0., 1.);
  float w = mix(.095, .062, u);
  float blade = roundMax(max(x - w, max(y - 1.26, -y)), (q.z - .20 + .75 * x) * .8, .008);
  add(max(blade, -q.z + .08), INK_);
  float head = max(dot(vec2(x, y - 1.70), vec2(.9285, .3714)), (1.18 - .42 * x - y) * .92);
  add(max(roundMax(head, (q.z - .27 + .62 * x) * .85, .014), -q.z + .06), TIP);
  float tail = max(abs(q.x) - mix(.050, .070, clamp(-y / .5, 0., 1.)), max(y, -y - .46));
  tail = min(tail, length(q.xy - vec2(0, -.52)) - .125);
  add(max(roundMax(tail, (q.z - .20 + .4 * min(abs(q.x), .06)) * .9, .012), -q.z + .10), INK_);
  add(roundMax(r - .200, q.z - .27, .045), GOLD);
  add(length(vec3(q.xy, (q.z - .20) * 1.0)) - .135, GOLD);
#endif
#ifdef BOARD
  add(q.z, SHEET);
#endif
}

Mat material(int id, vec3 p, vec3 n) {
#ifdef BOARD
  if (id == SHEET) return solid(vec3(.6), 1., 0.);
#endif
#ifdef BLACK
  return black();
#endif
  if (id == GOLD) return brass(.13);
  if (id == INK_) return enamel(hex(0x10292B), .10, .055);
  if (id == TIP) { Mat m = enamel(CORAL * .95, .14, .045); m.glow = CORAL * .06; return m; }
  if (id == GLASS_) { room = ROOM_GLASS; return glass(vec3(.985, 1., .995)); }
  Mat m = enamel(hex(0xF7F2E8) * .94, .22, .045);
  m.glow = vec3(.10, .092, .08);
  return m;
}

#define BEND
vec3 bend(int id, vec3 p, vec3 n) {
  vec2 a = p.xy - O.xy;
  float r = length(a), t = atan(a.x, a.y);
#if KIND == 1
  // The middle of the face is engraved with fine rays under the enamel.
  if (id == FACE && r < 1.12) {
    float amp = .13 * smoothstep(.30, .55, r) * smoothstep(1.11, 1.0, r);
    n.xy += vec2(a.y, -a.x) / r * amp * sin(t * 44. + 1.3 * sin(r * 11.));
  }
#endif
  return n;
}

void camera() { look(O + vec3(PIC_AT, 20.), O + vec3(PIC_AT, 0.), 20. / PIC_H); }
