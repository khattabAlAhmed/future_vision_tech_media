// motion: a turning drum of glass frames. Each pane holds the V one step
// further through its swing, and the lamp in the middle throws a circle of
// colour. Hero part: the front pane, where the V stands true.
//
// Its film, T from 0 to 5: the bare plinth, the brass feet and the spindle,
// the panes, their colour with the V in each, the swing, the lamp. Then RUN
// moves every pose on by one pane a frame, as a strobe lamp shows the drum.

vec3 boxHigh;   // no higher than what stands there: empty air costs time
#define BOX_MIN vec3(-1.62, 0., -1.62)
#define BOX_MAX boxHigh
#define POOL vec4(0, 0., 0., 3.6)
#define POOL_OVAL vec2(.504, .390)
#define POOL_REACH vec3(.455, .42, .346)
#define POOL_FULL .55
#define GLASS_DEPTH 9.
#define KEY_FROM vec3(.75, 1.05, .50)

#define PLINTH 1
#define TOP 2
#define TRIM 3
#define GLOBE 4
#define PLAY 5
#define BUTTON 6
#define FACET 10   // + facet
#define PUPIL 14
#define SHEET 20   // + pane number

const float N = 8.;
const float ANGLE = 2. * PI / N;
const float R = 1.16;
const float MID = .98;       // height of the panes' centre
const float S = .355;         // the V's size

vec3 tint(int k) {
  return k == 0 ? hex(0xFF5A36) : k == 1 || k == 7 ? hex(0xF7803A) : k == 2 || k == 6 ? hex(0xF7A93A)
       : k == 3 || k == 5 ? hex(0x4CCBD8) : hex(0x2AA79C);
}
float turnOf(vec2 q) { return atan(q.x, q.y); }

// The film. One pane after the other, round the drum from the front.
float footUp(int i) { return spring(part(T, .20 + .072 * float(i), .48 + .072 * float(i))); }
float paneUp(int i) { return sin(.5 * PI * part(T, 1. + .070 * float(i), 1.48 + .070 * float(i))); }
// How high the colour stands in a pane, from its centre.
float level(int i) {
  if (T <= 2.) return -9.;
  float x = part(T, 2. + .055 * float(i), 2.57 + .055 * float(i));
  return mix(-.56, .60, mix(x, soft(x), .6));
}
// All swing together, and each one stops at its own moment of the swing.
float pose(int i) {
  float own = float(i == 0 ? 8 : i), now = 8. * part(T, 3.04, 3.98);
  return .80 * sin((T < 4. ? min(own, now) : own + RUN) * ANGLE);
}
float lit() { return soft(part(T, 4., 4.34)); }
// The lamp's light runs outward from the middle.
float reached(float r) {
  float x = part(T, 4.05, 5.);
  return smoothstep(.0, .45, .80 + 2.25 * x * mix(.5, 1., x) - r);
}

// The ground: deep teal and quiet, a little warm close to the plinth, so the
// lamp has something to change.
vec3 stageLight(vec3 p) {
  float near = smoothstep(2.3, 1.5, length(p.xz));
  vec3 dim = mix(hex(0x1F5557) * .60, hex(0x6E5B48) * .60, .40 * near);
  return mix(dim, hex(0x5F7D79) * .46, .75 * lit());
}
#undef POOL_LIGHT
#ifdef LIGHT
#define POOL_LIGHT vec3(0)
#else
#define POOL_LIGHT stageLight(p)
#endif

#define FLOOR_GLOW
vec3 floorGlow(vec2 q) {
  float r = length(q), a = turnOf(q), k = round(a / ANGLE);
  float across = abs(a - k * ANGLE) * R;
  float e = smoothstep(.42, .34, across) * smoothstep(1.45, 1.7, r) * smoothstep(2.65, 1.70, r) * reached(r);
  vec3 c = tint(int(k + 2. * N) % int(N));
#ifdef LIGHT
  return c * e * .75;
#else
  return c * e * .27;
#endif
}

void shapes(vec3 p) {
  float r = length(p.xz);
  float plinth = cylinder(r, p.y - .15, 1.56, .15, .03), top = cylinder(r, p.y - .315, 1.44, .025, .012);
  if (T < 1. && r < 1.5 && p.y < .6) {
    // The empty base: a hole for the lamp, and a shallow bed for each foot.
    float hole = max(r - .163, .06 - p.y), k = round(turnOf(p.xz) / ANGLE) * ANGLE;
    vec2 q = vec2(p.x * cos(k) - p.z * sin(k), p.x * sin(k) + p.z * cos(k) - R);
    plinth = max(plinth, -hole);
    top = max(max(top, -hole), -max(rect2(q, vec2(.331, .056)), .318 - p.y));
  }
  add(plinth, PLINTH);
  add(top, TOP);
  add(length(vec2(r - 1.56, p.y - .235)) - .022, TRIM);
  // The play button on its front.
  vec3 b = p - vec3(0, .15, 1.56 - .02 * sin(PI * part(T, 4., 4.3)));
  add(cylinder(length(b.xy), b.z, .098, .022, .010), BUTTON);
  add(extrude(triangle2(b.xy, vec2(-.026, .046), vec2(-.026, -.046), vec2(.052, 0)) - .007, b.z - .022, .014, .006), PLAY);
  if (T <= 0.) return;
  // The spindle and its lamp.
  p.y += .72 * (1. - soft(part(T, -.04, .38)));
  add(cylinder(r, p.y - .52, .045, .22, .008), TRIM);
  add(cylinder(r, p.y - .36, .16, .035, .014), TRIM);
  add(length(p - vec3(0, .84, 0)) - .155, GLOBE);

  p.y -= .72 * (1. - soft(part(T, -.04, .38)));
  float a = turnOf(p.xz), k = round(a / ANGLE);
  int i = int(k + 2. * N) % int(N);
  vec3 q = p;
  q.xz = vec2(p.x * cos(k * ANGLE) - p.z * sin(k * ANGLE), p.x * sin(k * ANGLE) + p.z * cos(k * ANGLE));
  q -= vec3(0, MID, R);
  // Never step past the edge of this slice of the drum.
  solidD = min(solidD, (tan(.5 * ANGLE) * (q.z + R) - abs(q.x)) * cos(.5 * ANGLE) + .012);
  add(box(q + vec3(0, .59 + .15 * (1. - footUp(i)), 0), vec3(.33, .055, .055), .014), TRIM);
  if (T <= 1.) return;
  addGlass(extrude(rect2(q.xy + vec2(0, 1.12 * (1. - paneUp(i))), vec2(.405, .54) - .04) - .04, q.z, .022, .008), SHEET + i);
  if (T <= 2.) return;
  float over = q.y - level(i);   // the V is poured with the colour
  // On the far side the V faces inward, so the viewer always reads it true.
  if (i > 2 && i < 6) q.xz = -q.xz;
  vec2 v = q.xy * rot(pose(i)) / S;
  int facet;
  float d = foldedV(vec3(v + vec2(0, .04), (q.z - .02) / S), .55, .02, .012, .02, facet) * S;
  add(max(d, over), FACET + facet);
  add(max(extrude(eyePupil2(v + vec2(0, .04)) * S, q.z - .035, .025, .01), over), PUPIL);
}

Mat material(int id, vec3 p, vec3 n) {
  if (id >= SHEET) {
    vec3 c = tint(id - SHEET);
    float full = smoothstep(.012, -.012, p.y - MID - level(id - SHEET));
    Mat m = glass(mix(vec3(.80, .93, .92), max(c, vec3(.10)), full));
    c = mix(vec3(.10, .16, .16), c * mix(.35, 1., lit()), full);
#ifdef LIGHT
    m.glow = c * .10;
#else
    m.glow = c * .22;
#endif
    return m;
  }
  if (id == PUPIL) return AMBER_ENAMEL;
  if (id >= FACET) {
    if (id == FACET || id == FACET + 2) return TURQUOISE_ENAMEL;
    return TEAL_ENAMEL;
  }
  if (id == PLINTH) return TEAL_ENAMEL;
  if (id == BUTTON) return CORAL_ENAMEL;
  if (id == PLAY) return PLASTER_SMOOTH;
  if (id == GLOBE) return Mat(KIND_SOLID, mix(hex(0x8FA5A0), hex(0xFFD08A), lit()), .5, .0, hex(0xFFB95A) * 2.2 * lit());
  if (id == TOP) {
    float a = turnOf(p.xz), k = round(a / ANGLE), r = length(p.xz);
    float e = smoothstep(.42, .36, abs(a - k * ANGLE) * R) * smoothstep(R - .05, R + .05, r) * reached(r);
    // Brighter once the lamp is on.
    vec3 c = mix(mix(hex(0xC4BDB0), hex(0xF2EEE6), lit()), tint(int(k + 2. * N) % int(N)), e * .8);
    return Mat(KIND_SOLID, c, .7, .0, vec3(0));
  }
  Mat m = BRASS;
#ifndef LIGHT
  // The room above it is dark: without this its top turns black.
  m.glow = m.color * vec3(.62, .44, .20) * .16;
#endif
  return m;
}

void camera() {
  boxHigh = vec3(1.62, T <= 0. ? .37 : T <= 1. ? 1.05 : 1.60, 1.62);
  look(vec3(1.3, 4.2, 8.2), vec3(0., .70, .1), 2.75);
}
