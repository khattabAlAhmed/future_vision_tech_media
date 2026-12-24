// mobile: a thick phone lying on its back, its glass lifted off on four brass
// posts. The app's screens climb out of it along two bent rails, flat at first
// and standing up to face you at the top. Hero part: the top screen, amber.

const vec3 BOX_MIN = vec3(-1.20, 0., -2.10);
const vec3 BOX_MAX = vec3(1.20, 2.75, 2.10);
#define POOL vec4(0, 0., 0, 5.)

#define BODY 1
#define SCREEN 2
#define APP 3
#define POST 4
#define GLASS 5
#define RAIL 6
#define DOCK 7
#define PORT 8
#define SIGN 9
#define TILE 10      // to 13, from the lowest to the top one
#define MARK_LIGHT 20
#define MARK_DARK 21
#define MARK_TURQ 22

const vec2 PHONE = vec2(1.0, 2.0);
const float CORNER = .30;
const float R = 1.60;              // how wide the rails bend
const vec2 BEND = vec2(.58, 1.02);  // where they start: height, and along the phone

float round2(vec2 p, vec2 h, float r) { return rect2(p, h - r) - r; }

void phone(vec3 p) {
  float outline = round2(p.xz, PHONE, CORNER);
  // The body is a tray with a rim round the screen.
  float tray = extrude(outline, p.y - .15, .16, .055);
  tray = max(tray, -max(outline + .075, .23 - p.y));
  add(tray, BODY);
  add(extrude(outline + .06, p.y - .21, .03, .004), SCREEN);
  // The socket and the speaker at the foot.
  float slot = segment2(p.xy, vec2(-.15, .15), vec2(.15, .15)) - .036;
  vec2 s = vec2(abs(p.x) - .52, p.y - .15);
  s.x -= clamp(round(s.x / .10), -1., 1.) * .10;
  add(extrude(min(slot, length(s) - .026), p.z - PHONE.y, .004, .002), PORT);
  // Keys on the long sides.
  vec3 k = vec3(p.x - PHONE.x, p.y - .15, p.z);
  add(box(k - vec3(0, 0, -.62), vec3(.030, .034, .24), .016), POST);
  k.x = p.x + PHONE.x;
  add(box(k - vec3(0, 0, -.90), vec3(.030, .034, .15), .016), POST);
  add(box(k - vec3(0, 0, -.50), vec3(.030, .034, .15), .016), POST);
  // The apps, four in a row, and the dock at the foot.
  vec2 c = vec2(clamp(round(p.x / .44 + .5) - .5, -1.5, 1.5) * .44,
                clamp(round((p.z - .10) / .46), -3., 2.) * .46 + .10);
  if (p.z > 1.29) c.y = 1.50;
  float lift = p.z > 1.29 ? .295 : .255;
  add(extrude(round2(p.xz - c, vec2(.150), .055), p.y - lift, .034, .014), APP);
  // A sign on each app.
  vec2 e = p.xz - c;
  float kind = floor(hash21(c * 3.1 + 5.) * 4.);
  float sign_ = kind < 1. ? abs(length(e) - .055) - .016 : kind < 2. ? length(e) - .062
              : kind < 3. ? rect2(e, vec2(.075, .018)) : min(rect2(e, vec2(.066, .016)), rect2(e, vec2(.016, .066)));
  add(extrude(sign_, p.y - lift - .034, .014, .005), SIGN);
  add(extrude(round2(p.xz - vec2(0, 1.50), vec2(.86, .235), .12), p.y - .24, .024, .010), DOCK);
  add(extrude(segment2(p.xz, vec2(-.13, -1.70), vec2(.13, -1.70)) - .055, p.y - .24, .012, .005), BODY);
  // The glass, held above it by four posts.
  addGlass(extrude(outline + .02, p.y - .56, .026, .014), GLASS);
  vec2 q = abs(p.xz) - (PHONE - .17);
  float r = length(q);
  add(cylinder(r, p.y - .41, .026, .20, .008), POST);
  add(cylinder(r, p.y - .605, .058, .020, .008), POST);
}

// The marks on each screen: blocks and lines, never letters.
void marks(vec2 q, float z, int i) {
  if (i == 0) {
    vec2 k = vec2(q.x - clamp(round(q.x / .36), -1., 1.) * .36, q.y);
    add(extrude(round2(k, vec2(.125, .125), .04), z, .022, .008), MARK_LIGHT);
  } else if (i == 1) {
    add(extrude(round2(q - vec2(-.38, 0), vec2(.23, .17), .04), z, .022, .008), MARK_DARK);
    float hill = min(triangle2(q, vec2(-.57, -.12), vec2(-.42, .06), vec2(-.27, -.12)), triangle2(q, vec2(-.40, -.12), vec2(-.30, .0), vec2(-.19, -.12)));
    add(extrude(min(hill, length(q - vec2(-.25, .08)) - .035), z - .022, .010, .004), MARK_LIGHT);
    add(extrude(segment2(q, vec2(-.02, .09), vec2(.52, .09)) - .036, z, .020, .008), MARK_LIGHT);
    add(extrude(segment2(q, vec2(-.02, -.07), vec2(.32, -.07)) - .026, z, .018, .008), MARK_LIGHT);
  } else if (i == 2) {
    add(extrude(length(q - vec2(-.50, 0)) - .155, z, .022, .008), MARK_TURQ);
    add(extrude(segment2(q, vec2(-.20, .085), vec2(.58, .085)) - .036, z, .020, .008), MARK_DARK);
    add(extrude(segment2(q, vec2(-.20, -.075), vec2(.30, -.075)) - .026, z, .018, .008), MARK_DARK);
  } else {
    vec2 k = q - vec2(-.56, 0);
    add(extrude(length(k) - .20, z, .024, .010), MARK_LIGHT);
    float tick = min(segment2(k, vec2(-.085, .005), vec2(-.025, -.065)), segment2(k, vec2(-.025, -.065), vec2(.095, .070)));
    add(extrude(tick - .026, z - .02, .024, .008), MARK_DARK);
    add(extrude(segment2(q, vec2(-.20, .095), vec2(.66, .095)) - .042, z, .022, .010), MARK_LIGHT);
    add(extrude(segment2(q, vec2(-.20, -.085), vec2(.38, -.085)) - .030, z, .020, .010), MARK_LIGHT);
  }
}

void screens(vec3 p) {
  vec2 c = vec2(BEND.x + R, BEND.y);
  vec2 d = p.yz - c;
  // Two rails behind the screens, bent to one circle.
  float r = length(d), a = atan(-d.y, -d.x);
  float over = max(a - 1.50, -a) * R;
  vec2 cross_ = vec2(abs(p.x) - .46, r - R - .075);
  add(length(vec2(length(cross_), max(over, 0.))) - .030, RAIL);
  for (int i = 0; i < 4; i++) {
    float t = .10 + .445 * float(i);
    vec2 at = c - R * vec2(cos(t), sin(t));
    vec2 k = p.yz - at;
    vec3 q = vec3(p.x, dot(k, vec2(sin(t), -cos(t))), dot(k, vec2(cos(t), sin(t))));
    vec2 h = i == 3 ? vec2(.98, .36) : vec2(.70 + .07 * float(i), .29);
    if (skip(box(q, vec3(h, .10), 0.))) continue;
    add(extrude(round2(q.xy, h, .10), q.z, .045, .018), TILE + i);
    marks(q.xy, q.z - .05, i);
  }
}

void shapes(vec3 p) {
  if (!skip(box(p - vec3(0, .32, 0), vec3(1.05, .33, 2.02), 0.))) phone(p + vec3(0, .018, 0));
  screens(p);
}

// The body keeps some light of its own, or its near end is lost in the dark.
Mat bodyMetal() {
  Mat m = TEAL_METAL;
#ifndef LIGHT
  m.glow = TEAL * .16;
#endif
  return m;
}

Mat material(int id, vec3 p, vec3 n) {
  if (id == BODY) return bodyMetal();
  if (id == SCREEN) return INK_ENAMEL;
  if (id == DOCK) return TEAL_ENAMEL;
  if (id == PORT) return solid(INK_950 * .6, .5, .02);
  if (id == APP || id == SIGN) {
    float k = hash21(vec2(floor(p.x / .44) + 7., round((p.z - .10) / .46) + 3.));
    if (id == SIGN) { if (k < .62) return INK_ENAMEL; return PAPER_ENAMEL; }
    if (k < .34) return TURQUOISE_ENAMEL;
    if (k < .62) return PAPER_ENAMEL;
    return solid(TEAL * 1.9, .3, .045);
  }
  if (id == POST || id == RAIL) return BRASS;
  if (id == GLASS) {
    if (abs(n.y) < .5) return solid(mix(TURQUOISE, PAPER, .15) * .9, .45, .03);
    return CLEAR_GLASS;
  }
  if (id == TILE) return TEAL_ENAMEL;
  if (id == TILE + 1) return TURQUOISE_ENAMEL;
  if (id == TILE + 2) return PAPER_ENAMEL;
  if (id == TILE + 3) return AMBER_ENAMEL;
  if (id == MARK_LIGHT) return PAPER_ENAMEL;
  if (id == MARK_TURQ) return TURQUOISE_ENAMEL;
  return INK_ENAMEL;
}

void camera() { look(vec3(5.7, 6.0, 6.5), vec3(.05, .80, .0), 2.25); }
