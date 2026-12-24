// ads: a great lit panel on two brass legs at dusk, pouring coral light on the
// ground, with a small step ladder to show how big it is. Seen from low down.
// Hero part: the panel.

const vec3 BOX_MIN = vec3(-1.75, 0., -.45);
const vec3 BOX_MAX = vec3(1.75, 2.75, .95);
#define POOL vec4(0, 0., .3, 4.8)
#define KEY_FROM vec3(.90, .95, .30)
#define POOL_GAIN .7

#define CASE 1
#define FACE 2
#define LEG 3
#define LADDER 4
#define SHADE_ 5
#define BULB 6
#define SUN 7
#define BOTTLE 8
#define BAR 9
#define CAP 10
#define BUTTON 11
#define DUNE 12

const vec3 C = vec3(0, 1.72, 0);
const vec2 H = vec2(1.52, .80);

#define HAZE
#define HAZE_MIN vec3(-2.2, 0., .1)
#define HAZE_MAX vec3(2.2, 2.7, 1.9)
vec3 haze(vec3 p) {
  // Light falls from the face, outward and down.
  float out_ = p.z / 1.9;
  float across = smoothstep(1.95 - .6 * out_, 1.1 - .5 * out_, abs(p.x));
  float down = smoothstep(2.6 - 1.2 * out_, 1.5 - 1.2 * out_, p.y);
  return hex(0xFF6A48) * .10 * across * down * pow(1. - out_, 2.) * (.6 + .8 * noise2(p.xy * 2. + p.z));
}
#define FLOOR_GLOW
vec3 floorGlow(vec2 q) {
  float e = smoothstep(2.1, .9, abs(q.x)) * smoothstep(-.25, .35, q.y) * exp(-max(q.y - .3, 0.) * 1.1);
#ifdef LIGHT
  return hex(0xFF6A48) * 1.25 * e;
#else
  return hex(0xFF5A36) * .72 * e;
#endif
}

void shapes(vec3 p) {
  vec3 q = p - C;
  float outline = rect2(q.xy, H - .05) - .05;
  add(extrude(max(outline, -max(rect2(q.xy, H - .10), -q.z)), q.z, .12, .025), CASE);
  add(extrude(rect2(q.xy, H - .09), q.z - .03, .03, .0), FACE);
  // The picture on it, in relief: a sun, a bottle, and room for words.
  if (!skip(box(q - vec3(0, 0, .09), vec3(1.4, .7, .10), 0.))) {
    add(extrude(length(q.xy - vec2(-.72, .02)) - .56, q.z - .07, .025, .01), SUN);
    float dune = max(rect2(q.xy, H - .10), q.y + .56 - .10 * sin(q.x * 1.9 + 2.6));
    add(extrude(dune * .9, q.z - .085, .035, .012), DUNE);
    vec2 b = q.xy - vec2(-.72, -.10);
    float body = rect2(b, vec2(.17, .30) - .08) - .08;
    body = min(body, rect2(b - vec2(0, .36), vec2(.065, .12)));
    add(extrude(body, q.z - .11, .055, .035), BOTTLE);
    add(extrude(rect2(b - vec2(0, .50), vec2(.085, .055) - .015) - .015, q.z - .11, .06, .015), CAP);
    add(extrude(rect2(q.xy - vec2(.62, .36), vec2(.60, .045)) - .035, q.z - .07, .03, .012), BAR);
    add(extrude(rect2(q.xy - vec2(.44, .14), vec2(.42, .045)) - .035, q.z - .07, .03, .012), BAR);
    add(extrude(cutRect2(q.xy - vec2(.36, -.28), vec2(.38, .15), .13), q.z - .07, .035, .012), BUTTON);
  }
  // Two legs, a rail behind, plates on the ground.
  float x = abs(p.x) - .95;
  add(cylinder(length(vec2(x, p.z + .06)), p.y - .48, .062, .48, .004), LEG);
  add(cylinder(length(vec2(x, p.z + .06)), p.y - .03, .20, .035, .012), LEG);
  add(capsule(vec3(x, p.y, p.z), vec3(0, .86, -.08), vec3(-.42, .55, -.08), .024), LEG);
  add(cylinder(length(p.yz - vec2(.55, -.08)), p.x, .024, .95, .004), LEG);
  // Three lamps lean over the top edge.
  float k = clamp(round(p.x / .95), -1., 1.);
  vec3 l = vec3(p.x - k * .95, p.yz - vec2(2.52, 0));
  add(capsule(l, vec3(0, -.05, 0), vec3(0, .10, .20), .018), LEG);
  add(capsule(l, vec3(0, .10, .20), vec3(0, .09, .34), .018), LEG);
  vec3 m = l - vec3(0, .06, .40); m.yz *= rot(.5);
  add(max(cylinder(length(m.xz), m.y, .10 - m.y * .5, .06, .01), -cylinder(length(m.xz), m.y + .04, .08 - m.y * .5, .06, .0)) * .8, SHADE_);
  add(length(m + vec3(0, .02, 0)) - .045, BULB);

  // The step ladder.
  vec3 s = p - vec3(-1.18, 0, .62);
  s.xz *= rot(.35);
  if (!skip(box(s - vec3(0, .37, 0), vec3(.20, .40, .26), 0.))) {
    float side = abs(s.x) - (.15 - .05 * s.y);
    add(capsule(vec3(side, s.yz), vec3(0, .0, .20), vec3(0, .72, .02), .016), LADDER);
    add(capsule(vec3(side, s.yz), vec3(0, .0, -.20), vec3(0, .72, -.02), .013), LADDER);
    float r = clamp(round(s.y / .15), 1., 4.) * .15;
    add(box(s - vec3(0, r, .20 - r * .25), vec3(.15 - .05 * r, .010, .035), .005), LADDER);
    add(box(s - vec3(0, .725, 0), vec3(.125, .014, .06), .006), LADDER);
  }
}

Mat material(int id, vec3 p, vec3 n) {
#ifdef LIGHT
  float k = .95;
#else
  float k = 1.35;
#endif
  if (id == FACE) {
    vec2 q = (p - C).xy;
    vec3 c = mix(hex(0xFF7A59), hex(0xF04A28), smoothstep(.2, 1.7, length(q - vec2(-.72, 0))));
    return Mat(KIND_PANE, c, .4, 0., c * k);
  }
  if (id == SUN) return Mat(KIND_PANE, AMBER, .4, 0., hex(0xFFB84A) * k * 1.1);
  if (id == BAR) return Mat(KIND_PANE, PAPER, .4, 0., PAPER * (n.z > .8 ? 1.06 : .7));
  if (id == DUNE) return Mat(KIND_PANE, CORAL, .4, 0., hex(0xC8321E) * k * (n.z > .8 ? 1. : 1.5));
  if (id == BUTTON) return Mat(KIND_SOLID, TEAL, .35, .04, TEAL * .25);
  if (id == BOTTLE) return Mat(KIND_SOLID, hex(0x2FA9B6), .14, .06, hex(0x2FA9B6) * .10);
  if (id == CAP) return TEAL_ENAMEL;
  if (id == BULB) return glowing(hex(0xFFE2B0), 3.);
  if (id == CASE) return solid(INK_900, .32, .05);
  if (id == SHADE_) return TEAL_ENAMEL;
  if (id == LADDER) return TURQUOISE_ENAMEL;
  return BRASS;
}

void camera() { look(vec3(2.15, .62, 5.4), vec3(.03, 1.32, .15), 1.62); }
