// The corner of a plaster room late in the day: the back wall is z = 0, the side
// wall x = RX, with the coloured window in it. Every size is in room-layout.mjs.
// BASE: the room without the sun, in colour. Without BASE: the sun alone, one
// channel for each group of glass (a, b, c, milk), all grey. trace-room.glsl
// draws it.

// How far each point of the window is from the nearest pane of each group.
uniform highp sampler2D panes;

#define LEDGE 1
#define SIGN 2
#define SWEETS 3
#define NECK 4
#define CARD 5
#define BLOCK 6
#define BRASS_ID 7
#define NUT 8
#define GYPSUM 9
#define GLASS_ID 10
#define BACKWALL 11
#define SIDEWALL 12

const vec3 TO_SUN = vec3(SUN_A, SUN_B, 1.) / sqrt(SUN_A * SUN_A + SUN_B * SUN_B + 1.);
#define SUN_SOFT .0046
#define SUN 5.0
// The same light after its first bounce: a trace of its colour on the ledge,
// the bowl and the side wall.
#define SUN_AGAIN 1.8
#define HAZE .062
#define GLOW 5.6
// The things to print on are glossless white and take less of the sun, so that
// a print is never drowned in one colour. The door's light keeps cream cream.
#define FACE_SUN .25
#define FACE_DOOR (2.25 * vec3(.97, 1.06, 1.28))
const vec3[NUTS] nutAt = NUT_AT;
const vec3[NUTS] nutTo = NUT_TO;

// ------------------------------------------------------------------ shapes
float fbm(vec2 p) { return noise2(p) * .55 + noise2(p * 2.13 + 7.7) * .29 + noise2(p * 4.41 + 3.1) * .16; }
vec3 into(vec3 p, vec3 c, vec3 u, vec3 v, vec3 w) { p -= c; return vec3(dot(p, u), dot(p, v), dot(p, w)); }
float nut(vec3 p, int i) {
  vec3 q = p - nutAt[i], a = nutTo[i];
  float t = dot(q, a);
  vec3 s = normalize(cross(a, vec3(.12, 1., .05))), up = cross(s, a);
  // Round at one end, pointed at the other, flat like a real one.
  float l = .19, w = .098 * (1. - t * .9), k = (l * l + w * w) / (2. * w);
  float r = length(vec2(dot(q, s), dot(q, up) * 1.5));
  float d = t * t > l * l && r < .02 ? abs(t) - l : length(vec2(t, r + k - w)) - k;
  return max(d, abs(t) - l) * .62 - .004;
}
float best; int what; int nutId;
void put(float d, int id) { if (d < best) { best = d; what = id; } }
void things(vec3 p) {
  best = 1e4; what = LEDGE;
  // The shelf: hand made, its front edge worn round.
  float k = smoothstep(1.35, 2.05, p.z);
  float y0 = p.y - .5 * (LT + LB), z0 = p.z - .5 * (LZ - 1.);
  float d = rect2(vec2(z0, y0), vec2(.5 * (LZ + 1.), .5 * (LT - LB)) - .17) - .17;
  if (d < .3) d += k * (.075 * (fbm(p.xy * vec2(.55, .6) + 4.) - .5) + .035 * (noise2(vec2(p.x * 2.1, p.y * 1.7 + p.z)) - .5));
  put(d * .85, LEDGE);
  // The sign, on its two brass pins.
  vec3 q = into(p, SIGN_C, SIGN_U, SIGN_V, SIGN_W);
  float b = box(q, SIGN_H + vec3(0, .2, .25), 0.);
  if (b > .15) put(b, SIGN);
  else {
    put(box(q, SIGN_H, .028), SIGN);
    vec3 h = vec3(abs(q.x) - SIGN_H.x * .74, q.y - SIGN_H.y - .085, q.z);
    float pin = capsule(h, vec3(0, 0, -.4), vec3(0, 0, .02), .034);
    pin = min(pin, (length(h * vec3(1, 1, 1.35) - vec3(0, 0, .055)) - .078) / 1.35);
    float tab = extrude(rect2(h.xy + vec2(0, .08), vec2(.075, .15) - .07) - .07, h.z + .045, .014, .006);
    put(min(pin, tab), BRASS_ID);
  }
  // The box of sweets: a lid over a neck, with a slim gap.
  q = into(p, BOX_C, BOX_U, BOX_V, BOX_W);
  b = box(q, BOX_H, .02);
  if (b > .15) put(b, SWEETS);
  else {
    float cut = BOX_H.y * .40, gap = .013;
    float lid = .5 * (BOX_H.y - cut - gap), low = .5 * (BOX_H.y + cut - gap);
    put(box(q - vec3(0, BOX_H.y - lid, 0), vec3(BOX_H.x, lid, BOX_H.z), .018), SWEETS);
    put(box(q + vec3(0, BOX_H.y - low, 0), vec3(BOX_H.x, low, BOX_H.z), .018), SWEETS);
    put(box(q, BOX_H - .04, .01), NECK);
  }
  // The card and its block of wood.
  q = into(p, CARD_C, CARD_U, CARD_V, CARD_W);
  put(box(q, CARD_H, .009), CARD);
  q = into(p, BLOCK_C, BLOCK_U, BLOCK_V, BLOCK_W);
  put(box(q, BLOCK_H, .022), BLOCK);
  q = into(p, REST_C, REST_U, REST_V, REST_W);
  put(box(q, REST_H, .022), BLOCK);
  // The bowl of almonds.
  q = p - BOWL;
  b = length(q - vec3(0, .32, 0)) - .78;
  if (b > .2) put(b, BRASS_ID);
  else {
    float r = length(q.xz);
    const float RIM_Y = .47;
    // A deep bowl: straight sides that lean out, a round belly, a foot.
    vec2 a = vec2(r - q.y * .10, q.y - .57);
    float belly = rect2(a, vec2(.57, .48) - .44) - .44;
    float shell = abs(belly) - .014;
    shell = max(shell, q.y - RIM_Y) * .97;
    shell = min(shell, length(vec2(r - .625, q.y - RIM_Y)) - .026);
    shell = min(shell, extrude(abs(r - .27 + q.y * .35) - .02, q.y - .055, .055, .012));
    put(shell, BRASS_ID);
    put(max(belly + .005, q.y - .34), NUT);
    if (length(q - vec3(0, .5, 0)) < .75) for (int i = 0; i < HEAP; i++) { float d = nut(q, i); if (d < best) nutId = i; put(d, NUT); }
  }
  b = box(q - vec3(0, .08, .55), vec3(1.25, .13, .45), 0.);
  if (b > .1) put(b, NUT);
  else for (int i = HEAP; i < NUTS; i++) { float d = nut(q, i); if (d < best) nutId = i; put(d, NUT); }
}

// The window. h is how far a point stands in front of the side wall.
vec2 paneUv(vec2 q) { return (q - vec2(MAP_X0, MAP_Y0)) / vec2(MAP_X1 - MAP_X0, MAP_Y1 - MAP_Y0); }
vec2 onWindow(vec3 p) { return vec2(WZ - p.z, p.y - WY) / WR; }
float roundMax(float a, float b, float r) { vec2 w = vec2(a, b) + r; return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - r; }
void windowParts(vec3 p) {
  best = 1e4; what = GYPSUM;
  float h = RX - p.x;
  vec2 q = onWindow(p);
  float r = length(q) * WR, y = q.y * WR;
  float moon = max(r - WR * 1.005, -y - .02);
  put(roundMax(h, -moon, .05), GYPSUM);
  float deep = h + REC + TH;
  vec4 g = textureLod(panes, paneUv(q), 0.);
  float cut = min(min(g.x, g.y), min(g.z, g.w)) * WR - .05 * deep;
  float front = h + REC;
  // The face between the panes: a raised lip round each one.
  float lip = (cut - .055) / .024;
  front -= .016 * exp(-lip * lip);
  // Cut lines that follow the arch, inside and outside the rim of small panes.
  float ring = min(abs(r - WR * .955), abs(r - WR * .852));
  front += .022 * smoothstep(.026, .0, ring) * smoothstep(.0, .05, cut);
  put(roundMax(front, -cut, .025) * .8, GYPSUM);
  put(deep, GLASS_ID);
  // The arch round it, in two steps, and the sill.
  float up = -y - .02;
  put(max(extrude(abs(r - WR * 1.075) - .115, h, .075, .035), up), GYPSUM);
  put(max(length(vec2(r - WR * 1.147, h)) - .05, up), GYPSUM);
  put(box(vec3(h, y + .11, p.z - WZ), vec3(.17, .09, WR * 1.19), .035), GYPSUM);
}

// ------------------------------------------------------------------- light
// The sun through the window: which glass it came through, and how much is left
// of it. Old hand made glass is never even.
float handmade(vec2 q) {
  float s = noise2(q * vec2(9., 4.) + 3.), f = noise2(q * vec2(21., 17.));
  float ridge = 1. - abs(2. * noise2(q * vec2(13., 7.) + 20.) - 1.);
  return .80 + .22 * s + .10 * f + .20 * ridge * ridge * ridge;
}
vec4 glassAt(vec2 q) {
  if (abs(q.x) > 1.1 || q.y < -.05 || q.y > 1.1) return vec4(0);
  vec4 g = textureLod(panes, paneUv(q), 0.);
  return vec4(lessThan(g, vec4(0)));
}
vec4 sunAt(vec3 p, vec3 d) {
  if (d.x <= 0.) return vec4(0);
  vec2 q = onWindow(p + d * ((RX + REC + TH - p.x) / d.x));
  vec4 g = glassAt(q);
  return dot(g, g) > 0. ? g * handmade(q) : g;
}

#ifdef BASE
// Evening light through a door behind us, on the left; its frame keeps it off
// the left of the wall and the top. And a breath of cool sky.
const vec3 DOOR = vec3(4.4, 7.2, 17.);
const vec2 DOOR_H = vec2(2.2, 2.4);
#define DOOR_LIGHT (vec3(1., .765, .55) * .205)
float frameOpen(vec3 p, vec3 q, int id) {
  vec3 m = mix(p, q, (8.5 - p.z) / (q.z - p.z));
  float wall = step(5.45, m.x) * step(m.y, 7.35) * step(4., m.y);
  if (id == GYPSUM || id == SIDEWALL) return mix(wall, .60 * smoothstep(10., 7., p.z), smoothstep(0., .5, p.z)); // no step where wall meets wall
  return wall;
}
// The door as polished brass sees it, tall and bright, and a strip of the sky.
float lamp3(vec3 d) {
  vec3 a = normalize(DOOR - vec3(11.5, 2., 1.)), s = normalize(cross(a, vec3(0, 1, 0))), u = cross(s, a);
  float z = max(dot(d, a), 1e-3);
  vec2 q = abs(vec2(dot(d, s), dot(d, u)) / z) - vec2(.16, .42);
  return dot(d, a) > 0. ? smoothstep(.10, 0., max(q.x, q.y)) : 0.;
}
vec4 sky(vec3 d) {
  float up = clamp(.5 + .6 * d.y, 0., 1.), front = clamp(.35 + .65 * d.z, 0., 1.);
  return vec4(mix(vec3(.0040, .0052, .0060), vec3(.0066, .0128, .0165), up) * front, 0.);
}
#else
vec4 sky(vec3 d) { return vec4(0); }
#endif

// --------------------------------------------------------------- materials
struct Skin { vec3 color; float rough; bool shiny; };
float trowel(vec2 p) {
  vec2 w = vec2(noise2(p * .5), noise2(p * .5 + 9.)) * 2.2;
  float edge = (1. - abs(2. * noise2((p + w * .22) * vec2(1.3, 3.4) + 50.) - 1.)) * smoothstep(.40, .72, noise2(p * vec2(1.1, 1.7) + 70.)); // where the trowel lifted
  return .075 * edge * edge * edge + .55 * noise2(p * vec2(.9, 1.5) + w) + .28 * noise2(p * vec2(2.6, 3.4) + w * 1.7) + .08 * noise2(p * 7.3) + .018 * noise2(p * 17.);
}
vec3 plaster(vec2 p) {
  // Lime plaster: clouds, the sweep of the trowel, pores.
  vec2 w = vec2(noise2(p * .6 + 3.), noise2(p * .6 + 17.)) * 1.6;
  float m = fbm(p * .8 + 11.), sweep = noise2((p + w) * vec2(1.1, 4.2)), f = noise2(p * 13.), grit = noise2(p * 41.);
  float pore = smoothstep(.80, .93, noise2(p * 24. + 5.)) * smoothstep(.35, .7, noise2(p * 1.7 + 40.));
  return vec3(.80, .762, .695) * (.865 + .14 * m + .07 * sweep + .03 * f + .035 * grit) * (1. - .16 * pore);
}
Skin skin(inout int id, vec3 p, inout vec3 n) {
  Skin s = Skin(vec3(.86, .84, .80), .9, false);
  if (id == GYPSUM && n.x < -.98 && RX - p.x < .006) { // the plain wall round the window
    vec2 q = onWindow(p);
    if (length(q) > 1.12 || q.y < 0.) id = SIDEWALL;
  }
  if (id == BACKWALL || id == SIDEWALL) {
    vec2 q = id == BACKWALL ? p.xy : p.zy * vec2(.30, 1.) + 31.;
    s.color = plaster(q);
    const float e = .03;
    float h = trowel(q);
    vec2 g = (vec2(trowel(q + vec2(e, 0)), trowel(q + vec2(0, e))) - h) / e * (id == BACKWALL ? mix(.12, .19, smoothstep(5., 8., p.x)) : .14);
    n = normalize(n - (id == BACKWALL ? vec3(g, 0) : vec3(0, g.yx)));
    // The two walls meet in a soft hand made corner.
    float corner = id == BACKWALL ? RX - p.x : p.z;
    float round_ = .26 + .10 * noise2(vec2(p.y * 1.3, 3.));
    if (corner < round_) {
      n = normalize(mix(normalize(vec3(-1, 0, 1)), n, smoothstep(0., round_, corner)));
      s.color = mix(vec3(.80, .762, .695) * (.94 + .06 * noise2(vec2(p.y * 1.1, 90.))), s.color, smoothstep(0., round_, corner));
    }
  } else if (id == LEDGE) {
    vec2 q = p.y > LT - .06 ? p.xz : p.xy + 5.;
    float rub = smoothstep(.16, .02, abs(LZ - p.z)) * smoothstep(.22, .04, abs(LT - p.y));
    s.color = plaster(q + 60.) * (1.03 + .10 * rub);
    vec2 g = vec2(trowel(q * 1.6 + 3.), trowel(q * 1.6 + 8.)) - .5;
    n = normalize(n + vec3(g.x, 0, g.y) * .10);
  } else if (id == GYPSUM) s.color = vec3(.86, .83, .775) * (.94 + .1 * noise2(p.zy * 5.));
  else if (id == SIGN) s.color = vec3(.90, .89, .87);
  else if (id == SWEETS) s.color = vec3(.89, .88, .86);
  else if (id == NECK) s.color = vec3(.55, .50, .44);
  else if (id == CARD) s.color = vec3(.91, .90, .88);
  else if (id == BLOCK) {
    vec3 q = into(p, BLOCK_C, BLOCK_U, BLOCK_V, BLOCK_W);
    float g = noise2(vec2(q.x * 3. + 2.5 * noise2(q.xy * vec2(1.2, 2.)), q.y * 22. + q.z * 9.));
    s.color = mix(vec3(.30, .155, .075), vec3(.50, .29, .15), g);
  } else if (id == BRASS_ID) {
    s = Skin(vec3(.90, .635, .275), .15, true);
    vec3 q = p - BOWL;
    if (p.y > LT + 1.) return Skin(vec3(.80, .57, .26), .6, false); // the pins: old, brushed brass that shows its own colour
    if (length(q) < 1.) { // beaten by hand
      vec2 a = vec2(atan(q.z, q.x) * 5., q.y * 10.);
      n = normalize(n + .05 * (vec3(noise2(a), noise2(a + 5.), noise2(a + 11.)) - .5));
    }
  } else if (id == NUT) {
    vec3 q = p - BOWL - nutAt[nutId], a = nutTo[nutId], u = normalize(cross(a, vec3(.12, 1., .05)));
    float round_ = atan(dot(q, u), dot(q, cross(u, a)) * 1.5), g = noise2(p.xz * 31. + p.y * 19.), l = noise2(vec2(round_ * 6. + float(nutId) * 7., dot(q, a) * 7.));
    s.color = mix(vec3(.36, .165, .065), vec3(.62, .35, .165), .35 * g + .65 * l);
    n = normalize(n + .10 * (vec3(l, g, noise2(p.zx * 37.)) - .5));
  }
  return s;
}
