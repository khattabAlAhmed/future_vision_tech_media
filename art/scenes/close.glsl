// One window of the tower house from very near, its two shutters, and a band
// of the plaster between two floors. Everything is seen from exactly in front.
// KIND 1 the window, 2 and 3 the left and the right leaf, 4 the band.
#define PLASTER_ 1
#define WOOD 2
#define GLASS_ 3
#define BRASS_ 4
#define BRICK 5
#define PAINT 6

int what;

float almond2(vec2 k, float l, float w) {
  float R = (l * l + w * w) / (2. * w);
  return length(vec2(abs(k.x) + R - w, k.y)) - R;
}
vec2 along(vec2 k, float a) { float s = sin(a), c = cos(a); return vec2(dot(k, vec2(s, -c)), dot(k, vec2(c, s))); }
float roundMax(float a, float b, float r) { vec2 w = vec2(a, b) + r; return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - r; }
float wave(vec2 p) { return noise2(p) - .5; }
float fbm(vec2 p) { return .5 * noise2(p) + .27 * noise2(p * 2.1 + 7.) + .15 * noise2(p * 4.3 + 3.) + .08 * noise2(p * 9.1); }
void add(float d, int id, inout float best) { if (d < best) { best = d; what = id; } }

#if KIND == 1
const float SPRING = .74;       // the foot of the half moon
const float RM = 1.10;          // its radius
const vec2 OPEN_MID = vec2(0., -.97), OPEN = vec2(.84, 1.05);
float arch2(vec2 q, float r) { return q.y > SPRING ? length(q - vec2(0., SPRING)) - r : abs(q.x) - r; }
// The openings of the half moon: long almonds, small ones between their tips,
// and half a flower in the middle. `id` says which pane.
float panes2(vec2 m, out float id) {
  float r = length(m), a = atan(max(m.y, 0.), m.x), d = 9., e;
  float w = PI / 9., i = clamp(floor(a / w), 0., 8.);
  d = almond2(along(m, (i + .5) * w) - vec2(0., .665), .255, .098); id = i;
  float j = clamp(floor(a / w + .5), 0., 9.);
  e = max(almond2(along(m, clamp(j * w, .055, PI - .055)) - vec2(0., .875), .085, .042), .020 - m.y);
  if (e < d) { d = e; id = 20. + j; }
  w = PI / 5.; i = clamp(floor(a / w), 0., 4.);
  e = almond2(along(m, (i + .5) * w) - vec2(0., .260), .130, .066);
  if (e < d) { d = e; id = 40. + i; }
  return max(d, .022 - m.y);
}

float field(vec3 p) {
  what = PLASTER_;
  if (p.z > .62) return p.z - .55;
  float best = 9., z = p.z;
  vec2 q = p.xy;
  q += .010 * vec2(sin(q.y * 2.1 + 1.), sin(q.x * 1.7 + 2.)); // laid by hand
  float r = length(q - vec2(0., SPRING)), a = atan(q.x, q.y - SPRING);
  float ar = arch2(q, 0.);                                     // 0 on the axis, grows outward
  // How far along the band: up the jamb, round the arch, down again.
  float run = q.y > SPRING ? abs(a) * 1.31 : 1.31 * PI * .5 + SPRING - q.y;
  float foot = -2.06 - q.y;
  float edge = ar - 1.555 + .010 * sin(q.x * 5. + q.y * 3.) + .005 * sin(q.y * 17. - q.x * 9.);
  float body = roundMax(max(edge, foot), z - .100 - .022 * (noise2(q * 2.3 + 4.) - .5) - .007 * (noise2(q * 8.) - .5), .035);
  // The half moon lies lower; the lintel and the opening below.
  float moonR = max(r - RM, SPRING - .02 - q.y);
  body = max(body, -max(moonR + .05 * smoothstep(.10, .02, z) , -.02 - z));
  float pid; vec2 m = (q - vec2(0., SPRING)) / RM;
  float cells = r < RM + .1 && q.y > SPRING - .1 ? panes2(m, pid) * RM : 9.;
  body = max(body, -(cells + min((z + .02) * .30, .0) + .0));
  body = max(body, -(cells - .012 - .5 * clamp(z + .055, 0., .035)));
  // A chain of almonds, cut into the band.
  {
    float s = .230, k = run - (floor(run / s) + .5) * s, u = ar - 1.325;
    float al = almond2(vec2(u, k).yx, .118, .060);
    al = almond2(vec2(k, u), .118, .062);
    float cut = max(al + (.10 - z) * .95, .046 - z);
    if (run < 1.31 * PI * .5 + SPRING + 1.96) body = max(body, -cut);
  }
  // A cord on each side of the chain.
  {
    float tw = .007 * sin(run * 95.);
    add(max(length(vec2(ar - 1.490 , z - .098)) - .030 - tw * .5, foot), PLASTER_, best);
    float inner = max(length(vec2(ar - 1.165, z - .098)) - .026 - tw * .4, foot);
    add(max(inner, .30 - q.y - (q.y < SPRING ? -9. : 0.)), PLASTER_, best);
  }
  // The bricks of the wall, seen a hand's breadth round the plaster.
  {
    float row = floor(p.y / .105);
    vec2 b = vec2(p.x / .29 + .5 * mod(row, 2.), p.y / .105), e = abs(fract(b) - .5);
    float up = .016 * (hash21(vec2(floor(b.x) + 40., row + 60.)) - .5) - .016 * max(smoothstep(.455, .5, e.x), smoothstep(.38, .5, e.y)) + .008 * (noise2(p.xy * 19.) - .5);
    add(max(max(z - up, -max(edge, foot) - .06), min(min(1.5 - abs(p.x), p.y + 2.3), -p.y)) * .8, BRICK, best);
  }
  // The opening: a deep reveal that widens toward us.
  vec2 o = q - OPEN_MID;
  float wide_ = clamp((z + .46) / .56, 0., 1.);
  float open_ = rect2(p.xy - OPEN_MID - vec2(0., .045 * wide_), OPEN + vec2(.180, .115) * wide_ + .008);
  body = max(body, -open_ * .95);
  // Diamonds on the lintel.
  {
    float s = .26, k = abs(fract(q.x / s) - .5) * 2., y = abs(q.y - .47) / .13;
    float dia = (k + y - .74) * .075;
    float raised = roundMax(max(dia, abs(q.x) - 1.06), z - .135, .012);
    if (abs(q.y - .47) < .16) add(max(raised, -max(dia + .040, .110 - z)), PLASTER_, best);
    add(max(length(vec2(abs(q.y - .47) - .165, z - .098)) - .018, abs(q.x) - 1.12), PLASTER_, best);
  }
  add(max(body, -z - .62) * .80, PLASTER_, best);
  // The wooden frame, deep in the wall; its inside is the clear opening.
  {
    float in_ = rect2(p.xy - OPEN_MID, OPEN);
    add(roundMax(max(in_ - .070, -in_), abs(z + .50) - .055, .010), WOOD, best);
  }
  // The glass, a little domed.
  add(max(cells - .03, abs(z + .150 - .03 * smoothstep(0., -.10, cells)) - .012), GLASS_, best);
  // The boss where the panes meet.
  add(max(length(vec3(q - vec2(0., SPRING - .01), (z + .01) * 1.2)) - .115, SPRING - .02 - q.y), PLASTER_, best);
  // The sill: a slab with a sloping top on a row of teeth.
  {
    vec2 k = vec2(abs(p.x) + .008 * sin(p.y * 9.), p.y);
    float top = (k.y + 2.02 + (z + .45) * .085) * .99;
    float slab = roundMax(roundMax(k.x - 1.72, max(top, -k.y - 2.245), .025), z - .42, .040);
    add(max(slab, -z - .6), PLASTER_, best);
    float t = .205, c = p.x - clamp(round(p.x / t), -8., 8.) * t;
    float corbel = roundMax(roundMax(k.x - 1.66, max(k.y + 2.22, -k.y - 2.41), .02), z - .22, .03);
    corbel = max(corbel, -max(almond2(vec2(c, k.y + 2.40), .120, .078) + (.22 - z) * .35, .10 - z));
    add(max(corbel, -z - .6) * .9, PLASTER_, best);
  }
  return best;
}

#elif KIND == 2 || KIND == 3
// A leaf fills its picture: .84 by 2.10. The left one hangs at its left edge.
const vec2 LEAF_H = vec2(.42, 1.05);
float lattice2(vec2 u) { // turned bars, crossing
  const float s = .1155;
  vec2 k = abs(u - round(u / s) * s);
  float bars = min(k.x, k.y) - .017;
  float bead = length(k) - .040;
  return min(bars, bead);
}
float field(vec3 p) {
  if (p.z > .22) { what = PAINT; return p.z - .18; }
  float best = 9.;
  vec2 q = vec2(KIND == 2 ? p.x : -p.x, p.y);              // now the hinge is at -x
  float z = p.z;
  float out_ = rect2(q, LEAF_H + .01);
  // Two openings in the frame: the lattice above, a carved panel below.
  float up = rect2(q - vec2(-.005, .46), vec2(.300, .455));
  float low = rect2(q - vec2(-.005, -.58), vec2(.300, .345));
  float slope = max(0., z - .005) * .55;
  float body = max(max(out_, z - .050), -min(up, low) + slope);
  body = max(body, -z - .050);
  add(body * .85, PAINT, best);
  // A bead round each opening.
  add(length(vec2(min(up, low) - .038, z - .050)) - .0125, PAINT, best);
  // The lattice.
  vec2 u = q - vec2(-.005, .46);
  float net = lattice2(u);
  add(max(roundMax(net, abs(z) - .017 - .014 * smoothstep(.0, -.03, net), .008), up - .01) * .9, PAINT, best);
  // The panel: a flower of eight almonds in a sunk field, small leaves in the corners.
  vec2 v = q - vec2(-.005, -.58);
  float board = max(low - .02, z + .012);
  float w = PI / 4., a = atan(v.y, v.x), i = (floor(a / w) + .5) * w;
  float pet = almond2(along(v, i) - vec2(0., .152), .112, .043);
  float c4 = almond2(along(abs(v) - vec2(.205, .245), .86), .095, .034);
  float cut = min(pet, c4);
  add(board, PAINT, best);
  add(max(cut + max(0., z - .004) * 1.1, z - .030) * .72, PAINT, best);
  add(length(vec3(v, (z + .005) * 1.3)) - .034, PAINT, best);
  add(max(abs(length(v) - .285) - .008, z - .004), PAINT, best);
  // Nails on the rails.
  vec2 nq = vec2(abs(q.x + .005) - .27, abs(q.y + .118) - .0);
  add(length(vec3(nq, (z - .050) * 1.4)) - .017, BRASS_, best);
  nq = vec2(abs(q.x + .005) - .27, abs(q.y) - .985);
  add(length(vec3(nq, (z - .050) * 1.4)) - .017, BRASS_, best);
  // The ring at the edge where the two leaves meet.
  vec2 rq = q - vec2(.345, -.118);
  add(extrude(length(rq) - .040, z - .055, .010, .005), BRASS_, best);
  add(length(vec3(rq, z - .075)) - .020, BRASS_, best);
  float g = length(rq + vec2(0., .058));
  add(length(vec2(g - .058, z - .085 + .3 * (rq.y + .02))) - .0098, BRASS_, best);
  return best;
}

#else
// The band repeats after FRAME.z, so every pattern has a whole number of units.
#define ZIGS 20.
#define BRICKS 26.
float zig(float x) { return abs(fract(x) - .5) * 4. - 1.; }
float field(vec3 p) {
  what = BRICK;
  if (p.z > .22) return p.z - .18;
  float best = 9., W = FRAME.z, z = p.z, y = p.y;
  float hand = .006 * sin(p.x / W * 2. * PI * 11. + 1.) + .004 * sin(p.x / W * 2. * PI * 29.);
  float row = floor(y / .062);
  vec2 b = vec2(p.x / W * BRICKS + .5 * mod(row, 2.), y / .062);
  vec2 e = abs(fract(b) - .5);
  float up = .010 * (hash21(vec2(mod(floor(b.x), BRICKS), row) + 3.) - .5) - .012 * max(smoothstep(.45, .5, e.x), smoothstep(.36, .5, e.y));
  add((z - up) * .8, BRICK, best);
  float yy = y + hand;
  add(extrude(abs(abs(yy) - .228) - .042, z, .062, .018), PLASTER_, best);
  float x = p.x / W * ZIGS, zz = zig(x) * .108;
  float line = (abs(yy - zz) * .70) - .0230;
  add(extrude(max(line, abs(yy) - .165), z, .046, .014), PLASTER_, best);
  // A diamond in every turn of the line.
  float cx = (fract(x + .0) - .5) * W / ZIGS, side = 1.;
  vec2 k1 = vec2((fract(x) - .5) * W / ZIGS, yy - .072), k2 = vec2((fract(x + .5) - .5) * W / ZIGS, yy + .072);
  float dia = min(abs(k1.x) + abs(k1.y), abs(k2.x) + abs(k2.y)) * .7071 - .028;
  add(max(extrude(dia, z, .040, .010), -max(dia + .017, .028 - z)), PLASTER_, best);
  return best;
}
#endif

vec3 chalkAt(vec2 p, float z) {
  float f = noise2(p * 7.) * .5 + noise2(p * 23.) * .3 + noise2(p * 71.) * .2, big = fbm(p * 1.4 + 3.);
  vec3 c = vec3(.86, .830, .765) * (.74 + .20 * f + .14 * big);
  c *= mix(vec3(.80, .74, .66), vec3(1.), smoothstep(-.02, .09, z));   // dust lies in the hollows
  float streak = fbm(vec2(p.x * 4.3 + .5 * noise2(p * 3.), p.y * .9) + 5.);
  c *= mix(vec3(1.), vec3(.84, .77, .68), smoothstep(.42, .85, streak) * .7);
  // Lime brushed on by hand: strokes, thin places, older yellower coats.
  float stroke = noise2(vec2(p.x * 3. + 2.2 * noise2(p * 1.7), p.y * 26. + 5. * noise2(p * 1.3))), thin = smoothstep(.50, .66, fbm(p * 2.1 + 13.));
  c *= .93 + .12 * stroke;
  c = mix(c, c * vec3(.90, .80, .64), thin * .75);
  float bare = smoothstep(.68, .76, fbm(p * 3.7 + 27.)) * step(.05, z);
  return mix(c, vec3(.43, .33, .235) * (.8 + .4 * f), bare * .5);
}
// Colour, and how polished it is: 0 dull.
vec3 colorOf(int id, vec3 p, vec3 n, out float shine) {
  shine = 0.;
#if KIND == 4
  float W = FRAME.z, t = p.x / W * 2. * PI; vec2 ring_ = vec2(cos(t), sin(t));
  float n1 = noise2(ring_ * 5. + p.y * 3.) * .5 + noise2(ring_ * 13. + vec2(p.y * 9., 4.)) * .5, fine = noise2(ring_ * 90. + p.y * 60.);
  if (id == PLASTER_) return vec3(.86, .815, .730) * (.70 + .22 * n1 + .14 * fine);
  float row = floor(p.y / .062); vec2 b = vec2(p.x / W * BRICKS + .5 * mod(row, 2.), p.y / .062), e = abs(fract(b) - .5);
  float each = hash21(vec2(mod(floor(b.x), BRICKS), row) + 9.);
  vec3 c = mix(vec3(.285, .118, .052), vec3(.420, .205, .098), n1) * (.70 + .55 * each) * (.85 + .3 * fine);
  return mix(c, vec3(.225, .150, .100), max(smoothstep(.44, .48, e.x), smoothstep(.32, .44, e.y)) * .7);
#else
  if (id == PLASTER_) return chalkAt(p.xy, p.z);
  if (id == BRICK) {
    float row = floor(p.y / .105); vec2 b = vec2(p.x / .29 + .5 * mod(row, 2.), p.y / .105), e = abs(fract(b) - .5);
    float each = hash21(vec2(floor(b.x) + 49., row + 60.)), n1 = fbm(p.xy * 3.), fine = noise2(p.xy * 40.);
    vec3 c = mix(vec3(.265, .108, .050), vec3(.400, .195, .095), n1) * (.62 + .65 * each) * (.80 + .4 * fine);
    c = mix(c, vec3(.225, .150, .100), max(smoothstep(.44, .48, e.x), smoothstep(.34, .44, e.y)) * .7);
    return mix(c, vec3(.60, .55, .47), smoothstep(.56, .66, fbm(p.xy * 5.2 + 8.)) * .55); // splashes of lime
  }
  if (id == WOOD) return vec3(.125, .066, .035) * (.6 + .8 * fbm(vec2(p.x * 9., p.y * 9.) * vec2(3., .7)));
  if (id == BRASS_) { shine = 1.; return vec3(.86, .57, .235); }
  if (id == PAINT) {
    vec2 q = p.xy;
    float grain_ = fbm(vec2(q.x * 46., q.y * 3.2)), big = fbm(q * 3. + 4.);
    vec3 paint = mix(hex(0x1A5460), hex(0x2A7180), .15 + .7 * big) * (.78 + .40 * grain_);
    // Worn where hands and sand have been: at the edges and on what stands proud.
    float edge = max(abs(n.x), abs(n.y));
    float worn = smoothstep(.45, .85, edge) * smoothstep(.30, .55, fbm(q * 11.)) + smoothstep(.63, .72, fbm(q * vec2(17., 6.) + 9.)) * .5;
    float at = min(LEAF_AT.x - abs(q.x), LEAF_AT.y - abs(q.y));
    worn = max(worn, .8 * smoothstep(.024, .0, at + .05 * (fbm(q * 13.) - .5)));
    vec3 wood = mix(vec3(.24, .155, .092), vec3(.36, .25, .16), grain_);
    return mix(paint, wood, clamp(worn, 0., .92)) * mix(.62, 1., smoothstep(-.03, .02, p.z));
  }
  return vec3(.03);
#endif
}
