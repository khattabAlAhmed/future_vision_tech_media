// Bench: a photographer's table for things that will be cut out. Everything is
// drawn free in the air, from exactly in front, under one light from the upper
// left. +100 on VARIANT draws the shapes black on white (how solid each pixel
// is); +200 also puts a white board behind them (the shadow they throw).

#define KIND (VARIANT % 100)
#if VARIANT > 100
#define BLACK
#endif
#if VARIANT > 200
#define BOARD
#endif

#ifdef BLACK
#define GROUND vec3(.6)
#else
#define GROUND INK_950
#endif
#define POOL_GAIN 0.
#define POOL_LIGHT vec3(0)
#define POOL_SHADE 1.
#define AO_SHADE 0.
#define FLOOR_COAT 0.
#define FLOOR_ROUGH .24
#define FLOATS
#define KEY_FROM vec3(.80, .92, .86)
#define RIM_FROM vec3(-1., .35, .30)
#define KEY_SOFT .13
#ifndef KEY_GAIN
#define KEY_GAIN 1.
#endif
#define KEY_COLOR (vec3(1., .955, .89) * 1.42 * KEY_GAIN)
#define RIM_COLOR (vec3(1., .80, .58) * .16)
#define HIT_GROW .00002

// The middle of every picture; z = 0 is the face it stands on.
const vec3 O = vec3(0., 40., 0.);

// Which room the last surface stands in: metal wants dark walls and strips of
// light, enamel a soft window, glass a small clear one.
#define ROOM_BRASS 0
#define ROOM_ENAMEL 1
#define ROOM_GLASS 2
int room = ROOM_ENAMEL;
float windowGain = .8;  // how bright the soft window in front is
float hazeGain = .62;   // how much of the bright side of the room a flat face holds
float paneGain = 0.;    // how bright two leaning panes in front are
float stripGain = 1.;   // how bright the strips over the metal are

vec3 ambient(vec3 d) {
  float y = d.y;
  if (room == ROOM_BRASS) {
    vec3 c = mix(vec3(.030, .030, .030), vec3(.150, .158, .150), smoothstep(-.1, 1., y));
    return c + vec3(.190, .140, .080) * smoothstep(-.05, -.95, y);
  }
  float up = .5 + .5 * y;
  return mix(vec3(.060, .072, .074), vec3(.340, .360, .355), up);
}
vec3 lamps(vec3 d) {
  vec3 c = vec3(0);
  if (room == ROOM_BRASS) {
    c += vec3(1., .96, .90) * 4.2 * lamp(d, onScreen(vec3(.95, .50, .62)), vec2(.42, .95), .30);
    c += vec3(1., .80, .54) * 2.0 * lamp(d, onScreen(vec3(-1., .22, .30)), vec2(.16, .95), .20);
    c += vec3(1., .97, .92) * 2.6 * stripGain * lamp(d, onScreen(vec3(-.10, 1., .10)), vec2(1.5, .16), .22);
    c += vec3(1., .97, .92) * 1.9 * stripGain * lamp(d, onScreen(vec3(-.10, 1.15, .75)), vec2(1.5, .20), .22);
    c += vec3(1., .90, .74) * .50 * lamp(d, onScreen(vec3(.25, -.62, .95)), vec2(1.0, .07), .14);
    c += vec3(1., .92, .78) * .55 * lamp(d, onScreen(vec3(.10, .06, 1.)), vec2(.16, .22), .22);
    return c;
  }
  if (room == ROOM_GLASS) {
    // A low dome of glass shows the window as a crescent along its rim.
    vec3 z = onScreen(vec3(0, 0, 1)), l = onScreen(vec3(1, 0, 0)), u = vec3(0, 1, 0);
    float a = degrees(acos(clamp(dot(d, z), -1., 1.))), t = degrees(atan(dot(d, l), dot(d, u)));
    float band = smoothstep(32.4, 32.9, a) * smoothstep(36.3, 35.9, a);
    c += vec3(1., .985, .96) * 9. * band * smoothstep(40., 14., abs(t - 42.));
    c += vec3(.85, .96, 1.) * 3. * smoothstep(33.4, 33.9, a) * smoothstep(36.3, 35.9, a) * smoothstep(30., 8., abs(t + 140.));
    return c;
  }
  // The window: tall, high on the left, and its paler twin far to the right.
  float k = 1.;
  // The rest of the room is brighter toward it, which gives a flat face depth.
  c += vec3(1., .985, .96) * hazeGain * pow(max(dot(d, onScreen(vec3(.62, .70, 1.))), 0.), 7.);
  // Two leaning panes of a tall window, for the large faces that only just turn.
  if (paneGain > 0.) {
    float z = max(dot(d, onScreen(vec3(0, 0, 1))), .2);
    vec2 w = vec2(dot(d, onScreen(vec3(1, 0, 0))), d.y) / z;
    float x = w.x + .34 * w.y - .25;
    float v = smoothstep(-.105, -.085, x) * smoothstep(.030, .012, x) + .55 * smoothstep(-.180, -.165, x) * smoothstep(-.118, -.132, x);
    c += vec3(1., .985, .955) * paneGain * v * smoothstep(-.42, .30, w.y);
  }
  c += vec3(1., .98, .95) * windowGain * k * lamp(d, onScreen(vec3(.52, .62, 1.)), vec2(.17, .24), .16);
  c += vec3(1., .97, .93) * 5.0 * k * lamp(d, onScreen(vec3(.95, .80, .30)), vec2(.40, .60), .20);
  c += vec3(.80, .95, 1.) * 1.6 * k * lamp(d, onScreen(vec3(-1., .30, .30)), vec2(.10, .90), .12);
  c += vec3(1., .97, .92) * 2.4 * k * lamp(d, onScreen(vec3(-.10, 1., .20)), vec2(1.4, .14), .16);
  return c;
}

// ------------------------------------------------------------------ shapes
float rrect(vec2 p, vec2 h, float r) { return rect2(p, h - r) - r; }
// Keep the overlap of two shapes, with a round edge where they meet.
float roundMax(float a, float b, float r) {
  vec2 w = vec2(a, b) + r;
  return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - r;
}
// A slotted screw on the plane h = 0, its slot turned by `a`.
float screw(vec2 p, float h, float r, float a) {
  float head = roundMax(length(p) - r, h - r * .34 + dot(p, p) / r * .10, r * .22);
  vec2 k = p * rot(a);
  return max(max(head, -h - r), -max(abs(k.y) - r * .16, r * .02 - h));
}
float wave(vec2 p) { return noise2(p) - .5; }

// -------------------------------------------------------------- materials
Mat black() { return solid(vec3(0), 1., 0.); }
Mat brass(float rough) {
  room = ROOM_BRASS;
  vec3 c = vec3(.90, .61, .235);
  Mat m = metal(c, rough);
  m.glow = c * vec3(.62, .44, .20) * .040;
  return m;
}
Mat enamel(vec3 color, float rough, float coat) { room = ROOM_ENAMEL; return solid(color, rough, coat); }
