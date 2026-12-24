// motion: a turning drum of glass frames. Each pane holds the V one step
// further through its swing, and the lamp in the middle throws a circle of
// colour. Hero part: the front pane, where the V stands true.

const vec3 BOX_MIN = vec3(-1.62, 0., -1.62);
const vec3 BOX_MAX = vec3(1.62, 1.60, 1.62);
#define POOL vec4(0, 0., 0., 3.6)
#define GLASS_DEPTH 9.
#define KEY_FROM vec3(.75, 1.05, .50)

#define PLINTH 1
#define TOP 2
#define TRIM 3
#define LAMP 4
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

#define FLOOR_GLOW
vec3 floorGlow(vec2 q) {
  float r = length(q), a = turnOf(q), k = round(a / ANGLE);
  float across = abs(a - k * ANGLE) * R;
  float e = smoothstep(.42, .34, across) * smoothstep(1.45, 1.7, r) * smoothstep(2.55, 1.75, r);
  vec3 c = tint(int(k + 2. * N) % int(N));
#ifdef LIGHT
  return c * e * .75;
#else
  return c * e * .16;
#endif
}

void shapes(vec3 p) {
  float r = length(p.xz);
  add(cylinder(r, p.y - .15, 1.56, .15, .03), PLINTH);
  add(cylinder(r, p.y - .315, 1.44, .025, .012), TOP);
  add(length(vec2(r - 1.56, p.y - .235)) - .022, TRIM);
  // The play button on its front.
  vec3 b = p - vec3(0, .15, 1.56);
  add(cylinder(length(b.xy), b.z, .098, .022, .010), BUTTON);
  add(extrude(triangle2(b.xy, vec2(-.026, .046), vec2(-.026, -.046), vec2(.052, 0)) - .007, b.z - .022, .014, .006), PLAY);
  // The spindle and its lamp.
  add(cylinder(r, p.y - .52, .045, .22, .008), TRIM);
  add(cylinder(r, p.y - .36, .16, .035, .014), TRIM);
  add(length(p - vec3(0, .84, 0)) - .155, LAMP);

  float a = turnOf(p.xz), k = round(a / ANGLE);
  int i = int(k + 2. * N) % int(N);
  vec3 q = p;
  q.xz = vec2(p.x * cos(k * ANGLE) - p.z * sin(k * ANGLE), p.x * sin(k * ANGLE) + p.z * cos(k * ANGLE));
  q -= vec3(0, MID, R);
  // Never step past the edge of this slice of the drum.
  solidD = min(solidD, (tan(.5 * ANGLE) * (q.z + R) - abs(q.x)) * cos(.5 * ANGLE) + .012);
  addGlass(extrude(rect2(q.xy, vec2(.405, .54) - .04) - .04, q.z, .022, .008), SHEET + i);
  add(box(q + vec3(0, .59, 0), vec3(.33, .055, .055), .014), TRIM);
  // On the far side the V faces inward, so the viewer always reads it true.
  if (i > 2 && i < 6) q.xz = -q.xz;
  vec2 v = q.xy * rot(.80 * sin(float(i) * ANGLE)) / S;
  int facet;
  float d = foldedV(vec3(v + vec2(0, .04), (q.z - .02) / S), .55, .02, .012, .02, facet) * S;
  add(d, FACET + facet);
  add(extrude(eyePupil2(v + vec2(0, .04)) * S, q.z - .035, .025, .01), PUPIL);
}

Mat material(int id, vec3 p, vec3 n) {
  if (id >= SHEET) {
    vec3 c = tint(id - SHEET);
    Mat m = glass(max(c, vec3(.10)));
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
  if (id == LAMP) return Mat(KIND_SOLID, hex(0xFFD08A), .5, .0, hex(0xFFB95A) * 2.2);
  if (id == TOP) {
    float a = turnOf(p.xz), k = round(a / ANGLE), r = length(p.xz);
    float e = smoothstep(.42, .36, abs(a - k * ANGLE) * R) * smoothstep(R - .05, R + .05, r);
    vec3 c = mix(hex(0xF2EEE6), tint(int(k + 2. * N) % int(N)), e * .8);
    return Mat(KIND_SOLID, c, .7, .0, vec3(0));
  }
  return BRASS;
}

void camera() { look(vec3(1.3, 4.2, 8.2), vec3(0., .70, .1), 2.75); }
