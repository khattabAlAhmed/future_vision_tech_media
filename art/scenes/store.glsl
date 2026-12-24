// store: a small shopfront. Three plain goods stand on brass shelves behind
// the glass, under a striped awning, and the light is on inside. The sign is
// a browser's bar, because this shop is open on a screen. Hero part: the lit
// middle shelf with the amber bag.

const vec3 BOX_MIN = vec3(-1.95, 0., -1.02);
const vec3 BOX_MAX = vec3(2.02, 2.72, 1.52);
#define POOL vec4(0, 0., .6, 4.8)
#define KEY_FROM vec3(.75, .80, .70)

#define WALL 1
#define INSIDE 2
#define TRIM 3
#define BRASS_ 4
#define GLASS 5
#define AWNING 6
#define BAG 7
#define VASE 8
#define PARCEL 9
#define RIBBON 10
#define SIGN 11
#define DOT 12
#define FIELD 13
#define STONE 14
#define DOOR 16
#define LAMP 17
#define TAPE 18

const vec3 SHOP = vec3(1.70, 1.18, .80);   // half size of the walls
const float SHOP_Y = 1.32;                 // their middle
const float FRONT = .80;
const vec2 WIN = vec2(-.48, 1.02), WIN_H = vec2(1.04, .56);
const vec2 DOOR_C = vec2(1.13, .87), DOOR_H = vec2(.37, .73);

void goods(vec3 p) {
  vec3 q = p - vec3(WIN.x, 0, .28);
  // Three shelves, the middle one higher.
  float side = clamp(round(q.x / .68), -1., 1.);
  float top = side == 0. ? .80 : .62;
  vec3 s = vec3(q.x - side * .68, q.y - top, q.z);
  add(box(s + vec3(0, .025, 0), vec3(.29, .022, .24), .010), BRASS_);
  add(cylinder(length(s.xz), q.y - .5 * top, .026, .5 * top, .004), BRASS_);
  // The amber bag with its two handles.
  vec3 b = q - vec3(0, .80, 0);
  float w = .215 + .02 * b.y;
  add(box(b - vec3(0, .21, 0), vec3(w, .21, .115), .014), BAG);
  vec2 h = b.xy - vec2(0, .42);
  float arc = h.y > .06 ? abs(length(h - vec2(0, .06)) - .085) : length(vec2(abs(h.x) - .085, max(-h.y - .03, 0.)));
  add(length(vec2(arc, abs(b.z) - .075)) - .013, BRASS_);
  // The lamp over it.
  vec3 l = q - vec3(0, 1.50, .02);
  add(max(abs(length(l * vec3(1, 1.25, 1)) - .13) - .012, -l.y) * .7, BRASS_);
  add(length(l - vec3(0, .015, 0)) - .062, LAMP);
  add(cylinder(length(l.xz), l.y - .20, .010, .12, .002), BRASS_);
  // A vase, turned on a lathe.
  vec3 v = q - vec3(-.68, .62, 0);
  float r = length(v.xz);
  float y = clamp(v.y / .52, 0., 1.);
  float profile = .085 + .105 * sin(PI * pow(y, .72) * .98) - .035 * y + .05 * smoothstep(.86, 1., y);
  add(max(r - profile, abs(v.y - .26) - .26) * .72 - .006, VASE);
  // A parcel tied with a ribbon.
  vec3 c = q - vec3(.68, .62, 0);
  c.xz *= rot(.32);
  add(box(c - vec3(0, .17, 0), vec3(.19, .17, .17), .012), PARCEL);
  add(box(c - vec3(0, .17, 0), vec3(.034, .176, .176), .006), RIBBON);
  add(box(c - vec3(0, .17, 0), vec3(.196, .176, .034), .006), RIBBON);
  float bow = min(torus((c - vec3(.065, .385, 0)).xyz, .045, .016), torus((c - vec3(-.065, .385, 0)).xyz, .045, .016));
  add(bow, RIBBON);
}

void shop(vec3 p) {
  vec3 q = p - vec3(0, SHOP_Y, 0);
  float shell = box(q, SHOP, .020);
  float room = box(q - vec3(0, 0, -.04), SHOP - vec3(.10, .10, .09), .0);
  float holes = min(rect2(p.xy - WIN, WIN_H), rect2(p.xy - DOOR_C, DOOR_H));
  float cut = min(room, max(holes, abs(p.z - FRONT) - .3));
  float walls = max(shell, -cut);
  add(walls, room < .004 && q.z < .60 ? INSIDE : WALL);
  // Window frame with a sill and one bar, door frame, glass.
  float fw = rect2(p.xy - WIN, WIN_H), fd = rect2(p.xy - DOOR_C, DOOR_H);
  add(extrude(abs(fw + .012) - .034, p.z - FRONT, .040, .010), TRIM);
  add(box(p - vec3(WIN.x, WIN.y - WIN_H.y - .045, FRONT + .07), vec3(WIN_H.x + .09, .036, .10), .012), BRASS_);
  add(extrude(abs(fd + .045) - .055, p.z - FRONT + .02, .034, .010), DOOR);
  add(box(p - vec3(DOOR_C.x, .27, FRONT - .02), vec3(DOOR_H.x, .10, .030), .008), DOOR);
  add(capsule(p, vec3(DOOR_C.x - .28, .72, FRONT + .07), vec3(DOOR_C.x - .28, 1.06, FRONT + .07), .020), BRASS_);
  add(box(p - vec3(DOOR_C.x + .03, 1.20, FRONT + .015), vec3(.13, .085, .014), .008), SIGN);
  add(box(p - vec3(DOOR_C.x + .03, 1.20, FRONT + .026), vec3(.075, .016, .010), .005), FIELD);
  addGlass(extrude(fw + .01, p.z - FRONT + .01, .010, .002), GLASS);
  addGlass(extrude(fd + .06, p.z - FRONT + .02, .010, .002), GLASS);
  // The sign: a browser's bar.
  vec3 s = p - vec3(0, 2.28, FRONT + .03);
  add(box(s, vec3(1.52, .150, .050), .022), SIGN);
  vec2 d = s.xy + vec2(1.30, 0);
  d.x -= clamp(round(d.x / .165), 0., 2.) * .165;
  add(length(vec3(d, s.z - .045)) - .050, DOT);
  add(extrude(segment2(s.xy, vec2(-.62, 0), vec2(1.30, 0)) - .070, s.z - .050, .018, .008), FIELD);
  // Cornice and plinth.
  add(box(p - vec3(0, 2.545, .02), vec3(1.80, .060, .90), .018), TRIM);
  add(box(p - vec3(0, .065, .06), vec3(1.84, .075, .95), .018), STONE);
  // Panels under the window.
  vec2 u = vec2(p.x - WIN.x, p.y - .27);
  u.x -= clamp(round(u.x / .70), -1., 1.) * .70;
  add(extrude(abs(rect2(u, vec2(.29, .055))) - .012, p.z - FRONT, .014, .005), TRIM);
  add(box(p - vec3(DOOR_C.x - .10, .045, 1.14), vec3(.36, .050, .16), .016), STONE);
}

// Cloth on a frame: ten stripes, each ending in a round flap.
void awning(vec3 p) {
  const float W = .346;
  float i = clamp(round((p.x - .5 * W) / W), -5., 4.);
  float x = p.x - (i + .5) * W;
  // Along the slope from the wall to the front rail.
  vec2 a = vec2(FRONT, 2.06), b = vec2(FRONT + .60, 1.74);
  float slope = segment2(p.zy, a, b) - .020;
  float round_ = p.y < b.y - .08 ? length(vec2(x, p.y - b.y + .08)) - .5 * W + .006 : abs(x) - .5 * W + .006;
  add(max(slope, abs(p.x) - 5. * W) * .8, AWNING);
  add(max(max(abs(p.z - b.x) - .017, p.y - b.y), round_) * .8, AWNING);
  add(capsule(p, vec3(-5. * W, b.y, b.x), vec3(5. * W, b.y, b.x), .030), BRASS_);
  // Closed cheeks at both ends.
  float cheek = triangle2(p.zy, a, b, vec2(FRONT, 1.74));
  add(extrude(cheek, abs(p.x) - 5. * W + .02, .012, .004), AWNING);
}

// Two orders packed and waiting at the door.
void orders(vec3 p) {
  vec3 a = p - vec3(1.66, .175, 1.22), b = p - vec3(1.69, .455, 1.20);
  a.xz *= rot(.20);
  b.xz *= rot(-.24);
  add(box(a, vec3(.27, .180, .20), .014), PARCEL);
  add(box(a, vec3(.045, .183, .203), .008), TAPE);
  add(box(b, vec3(.19, .115, .16), .014), PARCEL);
  add(box(b, vec3(.035, .118, .163), .008), TAPE);
}

void shapes(vec3 p) {
  shop(p);
  if (!skip(box(p - vec3(1.66, .29, 1.22), vec3(.36, .30, .30), 0.))) orders(p);
  if (!skip(box(p - vec3(WIN.x, .90, .28), vec3(1.02, .84, .28), 0.))) goods(p);
  if (!skip(box(p - vec3(0, 1.80, 1.12), vec3(1.76, .32, .36), 0.))) awning(p);
}

// The goods stand in the lamp's light.
Mat lit(vec3 color, vec3 p, vec3 n) {
  vec3 l = vec3(WIN.x, 1.52, .42) - p;
  float k = .30 + .9 * max(0., dot(n, normalize(l))) / (1. + dot(l, l)) + .35 * max(0., n.z);
#ifdef LIGHT
  k *= .62;
#endif
  return Mat(KIND_SOLID, color, .34, .04, color * vec3(1., .80, .56) * k);
}

Mat material(int id, vec3 p, vec3 n) {
  bool inside = p.z < .72 && p.y > .4;
  if (inside && id == BAG) return lit(hex(0xF29A2E), p, n);
  if (inside && id == VASE) return lit(TURQUOISE, p, n);
  if (inside && id == PARCEL) return lit(PAPER * .8, p, n);
  if (inside && id == RIBBON) return lit(TEAL * 1.6, p, n);
  if (id == LAMP) return glowing(vec3(1., .80, .52), 1.9);
  if (id == TAPE) return TURQUOISE_ENAMEL;
  if (id == INSIDE) {
    // Lit from a lamp over the middle shelf.
    float r = length((p.xy - vec2(WIN.x, 1.22)) * vec2(.85, 1.));
    float k = exp(-r * r * 1.6) + .26 * smoothstep(.55, .8, p.x);
#ifdef LIGHT
    return Mat(KIND_SOLID, hex(0xDDA864), .6, .02, mix(vec3(1., .58, .22), vec3(1., .86, .62), k) * (.10 + .62 * k));
#else
    return Mat(KIND_SOLID, hex(0xE0B070), .6, .02, mix(vec3(1., .44, .12), vec3(1., .82, .54), k) * (.10 + 1.15 * k));
#endif
  }
#ifdef LIGHT
  // Seen edge on, a polished wall mirrors the white room and washes out.
  if (abs(n.x) > .5 && (id == WALL || id == TRIM)) return solid(hex(0x1B3D3D) * (id == WALL ? .85 : 1.6), .6, 0.);
#endif
  if (id == WALL) return INK_ENAMEL;
  if (id == TRIM || id == DOOR) return TEAL_ENAMEL;
  if (id == STONE) return solid(hex(0x24403F) * 1.5, .5, .03);
  if (id == BRASS_) return warmBrass(hex(0xF1B360), .20, .14, p, n);
  if (id == GLASS) return glass(vec3(.90, .98, .98));
  if (id == AWNING) {
    bool even = mod(floor(p.x / .346), 2.) < .5;
    if (even) return TURQUOISE_ENAMEL;
    return PAPER_ENAMEL;
  }
  if (id == BAG) return AMBER_ENAMEL;
  if (id == VASE || id == DOT) return TURQUOISE_ENAMEL;
  if (id == PARCEL) return PAPER_ENAMEL;
  if (id == RIBBON) return TEAL_ENAMEL;
  if (id == SIGN) return TEAL_ENAMEL;
  if (id == FIELD) return PAPER_ENAMEL;
  return TEAL_ENAMEL;
}

void camera() { look(vec3(-2.3, 1.05, 9.6), vec3(0, 1.26, 0), 2.42); }
