// number: a block of cast glass to stand behind a shared number. Quiet on
// purpose: the number over it is the subject. Its edge runs at the logo's own
// 35.7 degrees. VARIANT is the block:
//   1 built: teal, square, its top left corner cut
//   2 seen: amber and coral, with the round head of a window
//   3 neutral: warm sand, one side leaning at 112.4 degrees

const vec3 BOX_MIN = vec3(-1.32, 0., -.50);
const vec3 BOX_MAX = vec3(1.32, 1.90, .50);
#define POOL vec4(0, 0., 0, 3.2)
#define KEY_FROM vec3(.80, 1.1, .50)
#define RIM_FROM vec3(-1., .7, -.10)

#define BLOCK 1
#define HEART 2

const vec2 HALF = vec2(1.24, .90);
const vec2 V_SIDE = vec2(.9245, .3811);   // square to the V's right hand edge
const vec2 V_CUT = vec2(-.5835, .8121);   // square to the V's top edge

float outline2(vec2 p) {
#if VARIANT == 1
  return max(rect2(p, HALF - .05) - .05, dot(p - vec2(-.42, HALF.y), V_CUT));
#elif VARIANT == 2
  float head = p.y > -.14 ? length(p + vec2(0, .14)) - 1.04 : abs(p.x) - 1.04;
  return max(max(head, -HALF.y - p.y), dot(p - vec2(-.42, .82), V_CUT));
#else
  return max(rect2(p, HALF - .05) - .05, dot(p - vec2(HALF.x, -HALF.y), V_SIDE));
#endif
}

void shapes(vec3 p) {
  vec2 q = p.xy - vec2(0, HALF.y - .01);
  float d = outline2(q);
  addGlass(extrude(d, p.z, .36, .05), BLOCK);
  // The colour fills the block to just under its skin, so the clear rim
  // bends the bright sides of the heart into view and never a grey floor.
  add(extrude(d + .055, p.z, .30, .012), HEART);
}

Mat material(int id, vec3 p, vec3 n) {
  float up = smoothstep(.0, 1.7, p.y + .25 * p.x);
  if (id == HEART) {
    bool face = n.z > .7;
    float lit = smoothstep(.42, .72, n.y);
    // A soft band of light in the glass, square to the V's edge.
    float across = dot(p.xy - vec2(.35, .9), vec2(V_CUT.y, -V_CUT.x));
    float band = smoothstep(.0, .10, across) * smoothstep(.62, .40, across);
#ifdef LIGHT
#if VARIANT == 1
#define GLOW .38
#define BODY .58
    vec3 c = mix(hex(0x55BCC6), hex(0x7FD2D9), up), edge = hex(0xC6F1F3);
#elif VARIANT == 2
#define GLOW .46
#define BODY .80
    vec3 c = mix(hex(0xFF8358), hex(0xFFAE55), up), edge = hex(0xFFDFC0);
#else
#define GLOW .46
#define BODY .80
    vec3 c = mix(hex(0xE0B05E), hex(0xEBC784), up), edge = hex(0xFBEBCB);
#endif
    c *= 1. + .10 * band;
    return glowing(face ? c * BODY : edge, face ? GLOW : .8);
#else
#if VARIANT == 1
    vec3 c = mix(hex(0x1A4E4D), hex(0x2F7F81), up), edge = hex(0x5EC6D0);
#elif VARIANT == 2
    vec3 c = mix(hex(0x8A3222), hex(0xA55A1B), up), edge = hex(0xFF9A5C);
#else
    vec3 c = mix(hex(0x614716), hex(0x8C6A2C), up), edge = hex(0xF0CB86);
#endif
    if (face) return glowing(c * (.44 + .10 * band), .4);
    // Lit only over the digits' heads, so no bright edge runs behind them.
    lit *= smoothstep(1.36, 1.52, p.y);
    return glowing(mix(c * .42, edge, lit), mix(.4, .9, lit));
#endif
  }
  return glass(vec3(.97));
}

void camera() { look(vec3(2.0, 2.1, 6.2), vec3(.0, .86, 0.), 2.66); }

// Dim lamps for the polish: no glint may be bright enough to fight the number.
#define SURROUND
#ifdef LIGHT
float surround(vec3 d) { return 1.1; }
#else
float surround(vec3 d) { return .06; }
#endif
