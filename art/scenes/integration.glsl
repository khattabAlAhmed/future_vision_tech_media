// integration: two unlike systems becoming one. A square block of machined
// metal and a round ended block of glass, with its own wiring inside, stand a
// finger apart on one bed. A key cut like a bow tie is dropping into the
// socket they share. Hero part: the lit gap and the amber key over it.

const vec3 BOX_MIN = vec3(-1.95, 0., -1.12);
const vec3 BOX_MAX = vec3(1.95, 1.75, 1.16);
#define POOL vec4(0, 0., 0, 3.7)

#define METAL_ 1
#define BED 2
#define KEY_ 3
#define INLAY 4
#define GLASS 5
#define NODE 6
#define WIRE 7
#define CORE 8
#define PORT 9
#define LAMP 10
#define STUD 11

const float GAP = .085;     // half the space between the blocks
const float LOW = .16, TOP = 1.16;

// The socket, seen from above: wide at both ends and narrow at the joint.
float bow2(vec2 p) {
  p = abs(p);
  return max(p.x - .66, (p.y - .17 - .46 * p.x) * .908);
}
float square2(vec2 p) {
  return rect2(p - vec2(-.96 - GAP * .5, 0), vec2(.87 - GAP * .5, .94) - .05) - .05;
}
float round2(vec2 p) {
  return max(length(vec2(max(p.x - .86, 0.), p.y)) - .94, GAP - p.x);
}

void shapes(vec3 p) {
  float y = p.y - .5 * (LOW + TOP), h = .5 * (TOP - LOW);
  float bow = bow2(p.xz);
  float socket = max(bow - .012, TOP - .52 - p.y);

  // The metal block, with cooling fins cut in its far end.
  float a = square2(p.xz);
  float block = extrude(a, y, h, .035);
  float fin = p.x + 1.42 - clamp(round((p.x + 1.42) / .13), -2., 2.) * .13;
  float slots = max(max(abs(fin) - .034, abs(p.z) - .66), TOP - .30 - p.y);
  add(max(max(block, -socket), -slots), METAL_);
  // A line of brass let into its top, round the socket.
  add(max(extrude(abs(bow - .075) - .016, p.y - TOP, .010, .004), p.x + GAP + .03), INLAY);
  // Ports and signal lamps on its front.
  vec2 f = vec2(p.x + 1.12, p.y - .60);
  f.x -= clamp(round(f.x / .46), 0., 1.) * .46;
  float r = length(f);
  add(extrude(abs(r - .125) - .035, p.z - .94, .034, .010), INLAY);
  add(cylinder(r, p.z - .94, .10, .008, .002), PORT);
  vec2 l = p.xy - vec2(-1.58, .60);
  l.y -= clamp(round(l.y / .15), -1., 1.) * .15;
  add(length(vec3(l, p.z - .925)) - .042, LAMP);

  // The glass block and what runs inside it.
  float b = round2(p.xz);
  addGlass(max(extrude(b, y, h, .035), -max(bow - .02, TOP - .54 - p.y)), GLASS);
  if (!skip(box(p - vec3(1.0, .62, 0), vec3(.80, .40, .82), 0.))) {
    vec3 n0 = vec3(.62, .40, .62), n1 = vec3(1.22, .40, .52), n2 = vec3(1.52, .72, .0);
    vec3 n3 = vec3(1.18, .86, -.50), n4 = vec3(.62, .52, -.64), n5 = vec3(1.02, .40, .0);
    float w = min(capsule(p, n0, n1, .026), capsule(p, n1, n2, .026));
    w = min(w, min(capsule(p, n2, n3, .026), capsule(p, n3, n4, .026)));
    w = min(w, min(capsule(p, n5, n1, .026), min(capsule(p, n5, n3, .026), capsule(p, n5, n4, .026))));
    add(w, WIRE);
    float d = min(min(length(p - n0), length(p - n1)), min(length(p - n2), length(p - n3)));
    add(min(d, min(length(p - n4), length(p - n5))) - .092, NODE);
  }

  // The bed under both, the light in the gap, two pins that guide them home.
  float bed = min(rect2(p.xz - vec2(-.45, 0), vec2(1.38, 1.0) - .06) - .06, length(vec2(max(p.x - .86, 0.), p.z)) - 1.02);
  add(extrude(max(bed, -p.x - 1.84), p.y - .07, .085, .025), BED);
  add(box(p - vec3(0, .60, 0), vec3(.022, .50, .80), .01), CORE);
  vec3 g = vec3(p.x, p.y - .50, abs(p.z) - .74);
  add(cylinder(length(g.yz), g.x, .060, .26, .012), STUD);

  // The key, half way in.
  add(extrude(bow + .012, p.y - 1.13, .27, .030), KEY_);
  add(extrude(abs(bow + .10) - .014, p.y - 1.40, .010, .004), INLAY);
}

Mat material(int id, vec3 p, vec3 n) {
  if (id == GLASS) {
    // The face at the joint is ground, so it holds the light of the gap.
    if (n.x < -.9 && p.x < GAP + .02) return glowing(vec3(1., .46, .12), .60);
    return glass(vec3(.72, .94, .95));
  }
  if (id == CORE) return glowing(vec3(1., .56, .18), 2.4);
  if (id == KEY_) return AMBER_ENAMEL;
  if (id == INLAY || id == NODE || id == STUD) return warmBrass(hex(0xF1B360), .20, .16, p, n);
  if (id == WIRE || id == LAMP) return TURQUOISE_ENAMEL;
  if (id == PORT) return solid(INK_950, .5, .02);
  if (id == BED) return INK_ENAMEL;
  Mat m = TEAL_ENAMEL;
  // The joint's light on the metal beside it.
  if (n.x > .8 && p.x > -.3) {
    m.color *= .35;
    m.glow = vec3(1., .40, .08) * .75 * smoothstep(1.25, .35, p.y);
  }
  return m;
}

void camera() { look(vec3(4.3, 6.3, 5.0), vec3(.0, .56, .0), 2.28); }
