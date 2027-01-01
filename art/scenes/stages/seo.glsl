// seo, while it is made: a field of cards, and the light that finds one of them.
// T from 0 to 5: the empty tray with its slots; the cards stand up out of it, in
// disorder; they turn and slide into rows; a magnifying glass rises on its post
// and swings in over them; one card turns amber and stands up a little; the
// light comes down through the glass and falls on it. Every card is one size:
// the scene shows being seen, never a rank.

vec3 boxHigh;   // round what is there now: empty air costs time
#define BOX_MIN vec3(-1.85, 0., -2.20)
#define BOX_MAX boxHigh
#define POOL vec4(0, 0., 0, 3.6)
#define POOL_OVAL vec2(.490, .405)
#define POOL_REACH vec3(.450, .80, .358)
float beamOn;
#ifdef LIGHT
#define POOL_FULL .80
#define BEAM (.62 * beamOn)
#else
#define POOL_FULL .30
#define BEAM (.40 * beamOn)
#endif
#define BEAM_DUST
#define BEAM_MIN vec3(-.75, .15, -1.25)
#define BEAM_MAX vec3(1.0, 1.80, 1.0)

#define PLATE 1
#define CARD 2
#define LINE 3
#define LIT 4
#define LIT_LINE 5
#define RING 6
#define LENS 7
#define GRIP 8

const float TOP = .17;
const vec2 PITCH = vec2(.69, .84);
const vec3 L = vec3(.02, 1.62, -.60);      // the middle of the lens
const vec3 SPOT = vec3(.69, .34, .06);     // the card it lights
const float R = .66;

vec3 axis() { return normalize(SPOT - L); }
vec3 gripDir() {
  vec3 t = vec3(1.5, 1.20, -1.60) - L, a = axis();
  return normalize(t - a * dot(t, a));
}
// How far out p is from the cone of light, 1 at its edge.
float coneAt(vec3 p) {
  vec3 q = p - L, a = axis();
  float s = dot(q, a), len = length(SPOT - L);
  float w = mix(R * .90, .30, clamp(s / len, 0., 1.));
  return s < 0. ? 9. : length(q - a * s) / w;
}

// ---------------------------------------------------------------------------
// Where everything is at T, worked out once for each ray (camera()).

vec3 cardAt[15]; vec2 cardTurn[15];   // yaw, and how far it leans back
float glassSize, glassTurn, glassUp;  // the magnifier on its post
vec3 post;
float amber, raised, reach, landed;   // the one card, and how far the light is down

void moments() {
  for (int i = 0; i < 15; i++) {
    vec2 c = vec2(i % 5, i / 5);
    vec3 r = fract(sin(vec3(i) * vec3(12.989, 78.233, 37.719) + vec3(1., 2.4, 4.1)) * 43758.5);
    // 1. Up out of the tray, each at its own time.
    float t = .50 * fract(float(i) * .618 + .13);
    float up = spring(part(T, .03 + t, .44 + t));
    // 2. Into line, the front row first.
    float s = 1.02 + .10 * c.x + .13 * (2. - c.y);
    float line = soft(part(T, s, s + .32));
    vec3 home = vec3((c.x - 2.) * PITCH.x, 0., (c.y - 1.) * PITCH.y + .04);
    vec3 off = vec3((r.x - .5) * .22, 0., (r.y - .5) * .30);
    float yaw = (r.z - .5) * 2.2 + (i % 4 == 1 ? 2.4 : 0.);
    cardAt[i] = home + off * (1. - line) + vec3(0, TOP + .25 - .62 * (1. - up) + .05 * sin(PI * line), 0);
    cardTurn[i] = vec2(yaw * (1. - line) + .5 * (1. - up), mix(.15 + .5 * r.x, .42, line));
  }
  // 3. The post grows, the glass opens and swings in over the cards.
  post = L + gripDir() * (R + .22);
  glassUp = spring(part(T, 2.02, 2.62));
  glassSize = mix(.20, 1., soft(part(T, 2.06, 2.70)));
  float swing = part(T, 2.30, 3.);
  glassTurn = -1.75 * (1. - soft(swing)) + .05 * sin(PI * part(T, 2.90, 3.));
  // 4.
  amber = part(T, 3.10, 3.62);
  raised = .075 * spring(part(T, 3.50, 3.96));
  // 5. The light comes down from the lens, then the card answers.
  reach = part(T, 4.10, 4.56);
  landed = soft(part(T, 4.46, 4.90));
  beamOn = T > 4.10 ? 1. : 0.;
  boxHigh = vec3(2.10, T <= 0. ? .22 : T <= 2. ? .84 : 2.40, 1.50);
}

float beamDust(vec3 p) {
  if (p.y < TOP) return 0.;
  float s = dot(p - L, axis()) / length(SPOT - L);
  return (1. - smoothstep(.70, 1., coneAt(p))) * smoothstep(reach * 1.5, reach * 1.5 - .30, s);
}

void oneCard(vec3 p, int i) {
  bool lit = i == 8;
  vec3 q = p - cardAt[i];
  if (lit) q.y -= raised;
  if (T < 2.) q.xz *= rot(cardTurn[i].x);
  q.yz *= rot(-cardTurn[i].y);
  // The one that rises has a longer foot, so it never leaves the tray.
  float foot = lit ? .5 * raised : 0.;
  float card = extrude(rect2(q.xy + vec2(0, foot), vec2(.300, .262 + foot) - .045) - .045, q.z, .030, .012);
  add(card, lit ? LIT : CARD);
  float marks = min(rect2(q.xy - vec2(-.02, .115), vec2(.180, .015)) - .016, rect2(q.xy - vec2(-.02, .0), vec2(.180, .005)) - .015);
  marks = min(marks, rect2(q.xy - vec2(-.075, -.105), vec2(.125, .005)) - .015);
  add(extrude(marks, q.z - .030, .012, .004), lit ? LIT_LINE : LINE);
}

void cards(vec3 p) {
  if (T < 2.) {
    for (int i = 0; i < 15; i++) if (!skip(length(p - cardAt[i]) - .42)) oneCard(p, i);
    return;
  }
  vec2 c = vec2(clamp(round(p.x / PITCH.x), -2., 2.), clamp(round((p.z - .04) / PITCH.y), -1., 1.));
  // The next place must not be overstepped.
  float gap = min(.5 * PITCH.x - abs(p.x - c.x * PITCH.x), .5 * PITCH.y - abs(p.z - .04 - c.y * PITCH.y)) + .05;
  solidD = min(solidD, max(gap, .02));
  oneCard(p, int(c.x + 2. + (c.y + 1.) * 5.));
}

void magnifier(vec3 p) {
  // The post, and the glass turned round it.
  float d = length(p.xz - post.xz), top = mix(TOP, post.y, glassUp);
  add(cylinder(d, p.y - TOP - .02, .15 * smoothstep(0., .25, glassUp), .035, .014), RING);
  add(cylinder(d, p.y - .5 * (TOP + top), .034, .5 * (top - TOP), .004), RING);
  vec3 g = p - vec3(post.x, top, post.z);
  add(length(g) - .085 * glassSize, RING);
  if (glassTurn != 0.) g.xz *= rot(glassTurn);
  g /= glassSize;

  vec3 a = axis(), h = gripDir(), s = cross(a, h), q = g + post - L;
  vec3 k = vec3(dot(q, h), dot(q, s), dot(q, a));
  float r = length(k.xy), size_ = glassSize;
  add(extrude(abs(r - R) - .055, k.z, .070, .022) * size_, RING);
  // The lens, a slice of two balls.
  float bow = 2.6;
  addGlass(max(max(length(vec3(k.xy, k.z + bow)), length(vec3(k.xy, k.z - bow))) - bow - .075, r - R + .04) * size_, LENS);
  // Neck and grip.
  add(cylinder(length(k.yz), k.x - R - .16, .050, .14, .008) * size_, RING);
  add(cylinder(length(k.yz), k.x - R - .72, .095, .44, .035) * size_, GRIP);
  add(cylinder(length(k.yz), abs(k.x - R - .72) - .40, .105, .035, .012) * size_, RING);
}

void shapes(vec3 p) {
  float tray = extrude(rect2(p.xz, vec2(1.78, 1.36) - .10) - .10, p.y - .08, .09, .025);
  // A slot for each card.
  vec2 c = vec2(clamp(round(p.x / PITCH.x), -2., 2.), clamp(round((p.z + .068) / PITCH.y), -1., 1.));
  vec2 slot = p.xz - vec2(c.x * PITCH.x, c.y * PITCH.y - .068);
  tray = max(tray, -max(rect2(slot, vec2(.290, .020)) - .012, TOP - .05 - p.y));
  add(tray, PLATE);
  if (T > 0. && !skip(box(p - vec3(0, .43, 0), vec3(1.78, .40, 1.32), 0.))) cards(p);
  if (T > 2.) {
    if (glassTurn != 0. || p.y > .55 || length(p.xz - vec2(.8, -1.2)) < .9) magnifier(p);
    else solidD = min(solidD, max(.6 - p.y, .04));
  }
}

Mat material(int id, vec3 p, vec3 n) {
  float k = landed * (1. - smoothstep(.55, 1.25, coneAt(p)));
  if (id == PLATE) {
    Mat m = INK_ENAMEL;
    m.color *= .75;
    if (n.y > .8) m.glow = vec3(1., .66, .32) * .50 * k;
    return m;
  }
  // The colour runs over the card from its lower left corner.
  float over = smoothstep(0., .22, amber * 1.35 - .5 * ((p.x - .39) / .60 + (p.y - .10) / .60));
  if (id == LIT) {
    Mat m = AMBER_ENAMEL, before = solid(TEAL * .95, .34, .04);
    m.glow *= mix(1., 4., landed);
    return Mat(KIND_SOLID, mix(before.color, m.color, over), mix(before.rough, m.rough, over), mix(before.coat, m.coat, over), m.glow * over);
  }
  if (id == LIT_LINE) return glowing(mix(mix(TEAL * 1.6, TURQUOISE, .35), PAPER * .9, over), .25 * landed);
  if (id == CARD) return solid(TEAL * .95, .34, .04);
  if (id == LINE) return solid(mix(TEAL * 1.6, TURQUOISE, .35), .4, .03);
  if (id == LENS) return glass(vec3(.80, .96, .96));
  if (id == GRIP) return TURQUOISE_ENAMEL;
  return warmBrass(hex(0xF1B360), .20, .18, p, n);
}

void camera() {
  moments();
  look(vec3(-2.9, 6.0, 6.6), vec3(.04, .62, -.02), 2.02);
}
