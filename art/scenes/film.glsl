// film: a projector throws its picture through three frames of film onto a
// plaster wall. Hero part: the bright picture.

const vec3 BOX_MIN = vec3(-2.05, 0., -.95);
const vec3 BOX_MAX = vec3(2.62, 2.12, .95);
#define POOL vec4(0, 0., 0., 4.8)
#define KEY_FROM vec3(.55, 1.1, .75)

#define GLASS_DEPTH 26.

#define BODY 1
#define TRIM 2
#define REEL 3
#define BARREL 4
#define LENS 5
#define WALL 6
#define SCREEN 7
#define FRAME_A 8
#define GLASS_A 12

const float Y = .98;            // the height of the beam
const float MOUTH = -.52;       // where the beam starts
const vec3 SCREEN_AT = vec3(1.98, Y, .08);
const float TURN = -.50;         // the wall turns a little to the viewer

float half2(float x) { return .13 + (x - MOUTH) * .215; }

#define HAZE
#define HAZE_MIN vec3(-.55, .2, -.9)
#define HAZE_MAX vec3(2.4, 1.75, .9)
vec3 wallSpace(vec3 p) {
  p -= SCREEN_AT;
  p.xz *= rot(-TURN);
  return p;
}
vec3 haze(vec3 p) {
  float h = half2(p.x);
  if (p.x < MOUTH || h < 0. || wallSpace(p).x > 0. || (p.x > 1.2 && abs(wallSpace(p).z) > .84)) return vec3(0);
  vec2 q = vec2(p.z / 1.33, p.y - Y) / h;
  float e = smoothstep(1.04, .80, max(abs(q.x), abs(q.y)));
  vec3 c = p.x < .02 ? hex(0xFFE9C8) : p.x < .50 ? hex(0xFFC27A) : p.x < 1. ? hex(0xFF9A6A) : hex(0xFF8A62);
  float streak = .55 + .9 * noise2(q * 4. + 7.);
#ifdef LIGHT
  // Paper shows light only as colour, so there the cone is deeper.
  return c * c * e * streak * .30 / (h * h + .10);
#else
  return c * e * streak * .15 / (h * h + .10);
#endif
}
#define FLOOR_GLOW
vec3 floorGlow(vec2 q) {
  vec2 d = (q - vec2(1.15, .25)) / vec2(1.2, 1.);
#ifdef LIGHT
  return hex(0xFF7A59) * .22 * exp(-dot(d, d) * 2.2);
#else
  return hex(0xFF6A48) * .10 * exp(-dot(d, d) * 2.2);
#endif
}

float reel(vec2 q, float r) {
  float d = abs(length(q) - r * .56) - r * .44 + .02;
  float a = atan(q.y, q.x), s = 2. * PI / 5.;
  a -= s * round(a / s);
  float hole = length(length(q) * vec2(cos(a), sin(a)) - vec2(r * .56, 0)) - r * .235;
  return max(length(q) - r, -hole);
}

void shapes(vec3 p) {
  // The projector: a body, a foot, two reels, a lens.
  add(box(p - vec3(-1.40, .86, 0), vec3(.42, .40, .27), .07), BODY);
  add(box(p - vec3(-1.40, .30, 0), vec3(.20, .22, .16), .03), TRIM);
  add(box(p - vec3(-1.40, .05, 0), vec3(.50, .06, .32), .025), BODY);
  // Its door, and the crank that turns it.
  add(extrude(abs(rect2(p.xy - vec2(-1.40, .87), vec2(.29, .27) - .05) - .05) - .008, p.z - .27, .012, .004), TRIM);
  add(cylinder(length(p.xy - vec2(-1.40, .87)), p.z - .29, .085, .05, .012), TRIM);
  add(capsule(p, vec3(-1.40, .87, .35), vec3(-1.25, .70, .35), .026), TRIM);
  add(cylinder(length(p.xy - vec2(-1.25, .70)), p.z - .42, .045, .08, .015), REEL);
  add(extrude(reel(p.xy - vec2(-1.66, 1.62), .40), p.z - .05, .06, .02), REEL);
  add(extrude(reel(p.xy - vec2(-.98, 1.50), .29), p.z - .05, .06, .02), REEL);
  add(cylinder(length(p.xy - vec2(-1.66, 1.62)), p.z - .05, .085, .10, .015), TRIM);
  add(cylinder(length(p.xy - vec2(-.98, 1.50)), p.z - .05, .065, .10, .015), TRIM);
  float s = length(p.yz - vec2(Y, 0));
  add(cylinder(s, p.x + .88, .20, .14, .02), BARREL);
  add(cylinder(s, p.x + .72, .245, .055, .015), TRIM);
  add(max(cylinder(s, p.x + .58, .225, .11, .02), -cylinder(s, p.x + .44, .185, .10, .01)), BARREL);
  add(length(vec3(p.x + .64, p.yz - vec2(Y, 0))) - .165, LENS);

  // Three frames of film, each larger, as the light opens.
  for (int i = 0; i < 3; i++) {
    float x = .0 + float(i) * .47, h = half2(x);
    vec2 q = vec2(p.z, p.y - Y);
    add(cylinder(length(vec2(p.x - x, p.z)), p.y - .5 * (Y - h * 1.4), .022, .5 * (Y - h * 1.4), .004), TRIM);
    add(cylinder(length(vec2(p.x - x, p.z)), p.y - .02, .11, .024, .008), TRIM);
    if (skip(box(p - vec3(x, Y, 0), vec3(.03, h * 1.5, h * 1.5), 0.))) continue;
    float edge = rect2(q, vec2(h * 1.40, h * 1.42) - .02) - .02;
    float gate = rect2(q, vec2(h * 1.20, h * 1.02) - .03) - .03;
    // Holes along the top and the bottom.
    float w = h * .40, k = clamp(round(q.x / w), -3., 3.);
    float hole = rect2(vec2(q.x - k * w, abs(q.y) - h * 1.23), vec2(h * .105, h * .085));
    add(extrude(max(edge, -min(gate, hole)), p.x - x, .024, .008), FRAME_A + i);
    addGlass(extrude(gate - .01, p.x - x, .010, .0), GLASS_A + i);
  }

  // The wall and its picture.
  vec3 w = wallSpace(p);
  add(box(w - vec3(.09, .02, 0), vec3(.075, 1., .84), .03), WALL);
  add(extrude(rect2(w.zy, vec2(.70, .56) - .03) - .03, w.x - .012, .012, .004), SCREEN);
}

// The picture: the sun setting behind tower houses, mountains low behind
// them. z runs across it, away from the viewer.
// One house: sides that lean in, a flat roof with raised corners, and one
// small room up on it, off to a side.
float house2(vec2 q, float w, float top) {
  float lean = w * (1. - .27 * (q.y + .62) / (top + .62)), x = abs(q.x);
  float body = max(x - lean, q.y - top) * .97;
  float corner = max(abs(x - lean + .014) - .014, abs(q.y - top) - .026);
  float side = fract(w * 77.) < .5 ? 1. : -1., u = q.x * side - w * .22;
  float room = max(abs(u) - w * .30, abs(q.y - top) - .062);
  float horn = max(abs(abs(u) - w * .30 + .008) - .008, abs(q.y - top) - .078);
  return min(min(body, corner), min(room, horn));
}
vec3 picture(vec2 q) {
  vec3 c = mix(hex(0xFFC46A), hex(0xFF5A36), smoothstep(-.35, .55, q.y));
  c = mix(c, hex(0xFFF3D6), smoothstep(.225, .217, length(q - vec2(.21, .17))));
  float hills = q.y + .20 - .10 * abs(sin(q.x * 3.1 + .6)) - .035 * abs(sin(q.x * 9.7 + 2.));
  c = mix(c, hex(0xF0603A), smoothstep(.004, -.004, hills));
  float back = min(house2(q - vec2(-.10, 0), .085, -.04), house2(q - vec2(.40, 0), .080, -.02));
  c = mix(c, hex(0xC93A26), smoothstep(.004, -.004, back));
  for (int i = 0; i < 4; i++) {
    float x = i == 0 ? -.33 : i == 1 ? .13 : i == 2 ? .57 : -.60;
    float w = i == 0 ? .125 : i == 1 ? .150 : i == 2 ? .120 : .10;
    float top = i == 0 ? .12 : i == 1 ? .02 : i == 2 ? .20 : -.10;
    vec2 h = q - vec2(x, 0);
    c = mix(c, hex(0x651F22), smoothstep(.004, -.004, house2(h, w, top)));
    // Pale bands between the floors, and a row of arched windows on each.
    float floor_ = (top - h.y) / .125, k = fract(floor_) - .5, n = floor(floor_);
    float lean = w * (1. - .27 * (h.y + .62) / (top + .62));
    if (n < 0. || h.y < -.53) continue;
    float col = lean * .60, u = h.x - clamp(round(h.x / col), -1., 1.) * col;
    vec2 g = vec2(u, -k * .125);
    float arch = min(rect2(g - vec2(0, -.012), vec2(.017, .022)), length(g - vec2(0, .010)) - .017);
    c = mix(c, hex(0xFFD48A), smoothstep(.004, -.003, arch));
    c = mix(c, hex(0xD98A5C), smoothstep(.007, .003, abs(k + .5) * .125) * step(abs(h.x), lean - .006) * step(.5, n));
  }
  return c;
}

Mat material(int id, vec3 p, vec3 n) {
  if (id == SCREEN) {
    vec2 q = wallSpace(p).zy;
    vec3 c = picture(q);
#ifdef LIGHT
    return Mat(KIND_PANE, c, .5, 0., c * 1.05);
#else
    return Mat(KIND_PANE, c, .5, 0., c * 1.5);
#endif
  }
  if (id >= GLASS_A) {
    vec3 c = id == GLASS_A ? vec3(.98, .66, .24) : id == GLASS_A + 1 ? vec3(.98, .46, .22) : vec3(.98, .30, .20);
    Mat m = glass(c);
#ifndef LIGHT
    m.glow = c * c * .16;
#endif
    return m;
  }
  if (id >= FRAME_A) return solid(INK_900, .35, .04);
  if (id == BODY) return TEAL_ENAMEL;
  if (id == BARREL) return solid(INK_900, .3, .05);
  if (id == REEL) return CORAL_ENAMEL;
  if (id == LENS) return glowing(hex(0xFFE9C8), 2.);
  if (id == WALL) {
#ifdef LIGHT
    // A little warmer than the page, so its edge shows on it.
    return solid(hex(0xEBE3D3), .85, .0);
#else
    return PLASTER;
#endif
  }
  return BRASS;
}

void camera() { look(vec3(-4.2, 2.9, 7.8), vec3(.22, .96, 0), 2.28); }
