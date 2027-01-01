// writing, while it is made: a cut reed pen leaves one thick coral stroke on a
// plaster sheet. T from 0 to 5: the bare desk; the sheet slides into its bed;
// guide lines run across it; the ink pot comes; the pen comes and stands in the
// ink; it writes the stroke, which is a curve and not a letter, and rests.

vec3 boxHigh;   // round what is there now: empty air costs time
#define BOX_MIN vec3(-1.75, 0., -1.12)
#define BOX_MAX boxHigh
#define POOL vec4(0, 0., 0., 3.2)
// A quiet teal floor, so the page's own colour stays clean round the desk.
#undef POOL_LIGHT
#define POOL_LIGHT (hex(0x2A5C5C) * .40)
#define POOL_OVAL vec2(.485, .420)
#define POOL_REACH vec3(.430, .42, .365)
#define POOL_FULL .36
#define KEY_FROM vec3(.95, .62, .10)
#define KEY_SOFT .05
#define RIM_FROM vec3(-.35, .62, -.80)

#define TABLET 1
#define INK_ 2
#define REED 3
#define WELL 4
#define FILL 5
#define BAND 6
#define BOARD 7

const float TOP = .22;
const vec3 POT = vec3(-.86, TOP, -.47);
// The pen leans to the right and toward the writer, square to its own nib.
const vec3 AXIS = vec3(.6286, .7090, .3203);
const vec3 DIPPED = vec3(.4200, .8780, .2290);   // the same, standing in the ink
const float FAT = .195;

const vec2 NIB = vec2(.454, .891);  // the way the nib lies
const float WIDE = .26, FROM = -.98, TO = .56;
float wave(float x) { return .30 * sin(2.75 * x + .35) - .04; }

struct Way { vec3 at; float size, turn; };
Way flight(float x, vec3 from, float turn) {
  float s = soft(x);
  return Way(from * fall(x), mix(.18, 1., s), turn * (1. - s));
}
Way sheet, pot;
vec3 lines;                      // how far each guide line has run
vec3 tip, axis; float penSize;
float written;                   // how far the stroke has come
float inkedPen;

// The nib over the stroke when it has come as far as x.
vec3 nibAt(float x) { return vec3(x - .115, TOP + .085, -wave(x - .115)); }

void moments() {
  // 1. The sheet comes down a little to the right and slides home.
  float slide = 1. - soft(part(T, .56, .96));
  sheet = flight(part(T, 0., .66), vec3(-.10, 1.35, -.10), .8);
  sheet.at += vec3(.13, .022, .05) * slide;
  // 2. One line after the other, from the left.
  for (int i = 0; i < 3; i++) lines[i] = soft(part(T, 1.02 + .19 * float(i), 1.58 + .19 * float(i)));
  // 3.
  pot = flight(part(T, 2., 2.90), vec3(.35, 1.55, -.15), 1.2);
  // 4. The pen comes, stops over the pot and goes down into the ink.
  float come = part(T, 3., 3.62), dip = soft(part(T, 3.60, 3.90));
  vec3 v = normalize(cross(cross(DIPPED, vec3(0, 1, 0)), DIPPED));
  vec3 inPot = POT + vec3(v.x, 0, v.z) * .105 + vec3(0, .115, 0);
  tip = inPot + vec3(.08, .30, 0) * (1. - dip) + vec3(1.05, .85, -.10) * fall(come);
  axis = normalize(mix(vec3(.80, .45, .20), DIPPED, .55 * soft(come) + .45 * dip));
  penSize = mix(.18, .74, soft(come));
  // 5. Out of the pot, over to the left end, and the stroke in one go.
  written = FROM;
  if (T > 4.) {
    float up = soft(part(T, 4., 4.16)), over = soft(part(T, 4.10, 4.32)), go = part(T, 4.32, 4.94);
    go = mix(go, soft(go), .6);
    written = mix(FROM + .06, TO, go);
    if (T < 4.32) written = FROM;
    vec3 start = nibAt(mix(FROM + .06, TO, go));
    tip = mix(inPot, start, over) + vec3(0, .30 * up * (1. - over) + .16 * sin(PI * over), 0);
    axis = normalize(mix(DIPPED, AXIS, max(over, .7 * up)));
    penSize = mix(.74, 1., over);
  }
  inkedPen = T > 3.88 ? 1. : 0.;
  boxHigh = vec3(2.15, T <= 0. ? .20 : T < 1. ? 1.9 : T <= 2. ? .26 : T < 3. ? 2.4 : T == 3. ? .62 : 2.40, 1.12);
}

void shapes(vec3 p) {
  // A writing board with a shallow bed for the sheet, one corner cut.
  vec2 b = vec2(p.x, -p.z);
  float bed = max(cutRect2(b, vec2(1.35, .87) - .03, .43) - .03, .128 - p.y);
  add(max(extrude(cutRect2(b, vec2(1.46, .98) - .04, .46) - .04, p.y - .07, .07, .022), -bed) * .9, BOARD);

  if (T > 0.) {
    vec3 k = (p - vec3(0, .13, 0) - sheet.at) / sheet.size;
    k.xz *= rot(sheet.turn);
    float skin = (noise2(k.xz * 6.) - .5) * .010 + (noise2(k.xz * 23.) - .5) * .003;
    add((extrude(cutRect2(vec2(k.x, -k.z), vec2(1.33, .85) - .03, .43) - .03, k.y, .09, .025) + skin * .6) * sheet.size * .8, TABLET);
  }

  // The stroke: a broad nib held at one angle, so it runs thick going down
  // and thin going up, and both its ends are cut on the nib's own slant.
  if (written > FROM) {
    if (p.y < .5) {
      vec2 q = b;
      float s = 0.;
      for (int i = 0; i < 8; i++) s = (q.y - wave(q.x - s * NIB.x)) / NIB.y;
      float x = q.x - s * NIB.x;
      float miss = abs(q.y - s * NIB.y - wave(x));
      float m = min(WIDE - abs(s), min(x - FROM, written - x) * .9) - 3. * max(miss - .01, 0.);
      float round_ = 1. - clamp(m / .20, 0., 1.), wet = smoothstep(-.7, TO, x);
      // It starts dry, combed by the reed, and ends as a full wet bead.
      float comb = (1. - wet) * .22 * noise2(vec2(s * 34., x * 1.5));
      float h = .15 * (.60 + .55 * wet) * (1. - round_ * round_) * (1. - comb);
      add(max(-m * .8, (p.y - TOP - h) * .45), INK_);
    } else add(p.y - TOP - .19, INK_);
  }

  // The pen: a reed, cut to a flat nib.
  if (T > 3.) {
    vec3 r = (p - tip) / penSize;
    float t = dot(r, axis);
    vec3 u = normalize(cross(axis, vec3(0, 1, 0))), v = cross(u, axis);
    vec2 s = vec2(dot(r, u), dot(r, v));
    float node = .020 * exp(-pow((t - 1.12) / .045, 2.)) + .016 * exp(-pow((t - 1.74) / .045, 2.));
    float body = max(length(s) - FAT - node, max(-t, t - 1.95));
    // Cut from above to a flat blade, then hollow behind the cut.
    body = max(body, s.y + .125 - .50 * max(t - .10, 0.));
    body = max(body, -max(length(s) - .115, .34 - t));
    add(body * .75 * penSize, REED);
    add(cylinder(length(s), t - 1.46, FAT + .012, .055, .01) * penSize, BAND);
  }

  // A small glass well with the same colour in it.
  if (T > 2.) {
    vec3 k = (p - POT - pot.at) / pot.size;
    float c = length(k.xz);
    addGlass(max(extrude(c - .27, k.y - .17, .17, .05), -max(c - .19, .07 - k.y)) * pot.size, WELL);
    add(cylinder(c, k.y - .15, .188, .06, .004) * pot.size, FILL);
  }
}

Mat material(int id, vec3 p, vec3 n) {
  if (id == TABLET) {
    float worn = noise2(p.xz * 5.) * .05;
    vec3 c = hex(0xF4F0E8) * (1. - worn);
    // Three guide lines, ruled in thin teal.
    if (n.y > .8) for (int i = 0; i < 3; i++) {
      float z = -.44 + .40 * float(i), end = i == 0 ? -1.14 : -1.22;
      float along = part(p.x, end, 1.22);
      float line = 1. - smoothstep(.0085, .0125, abs(p.z + z + .02));
      if (p.x > end && along < lines[i]) c = mix(c, hex(0x2C8583), line * .85);
    }
    return solid(c, .8, .0);
  }
  if (id == INK_ || id == FILL) {
    // Dry where it began, wet and shining under the pen.
    float wet = smoothstep(-.8, .2, p.x);
    return Mat(KIND_SOLID, hex(0xEC4426), mix(.40, .11, wet), mix(.04, .20, wet), hex(0xFF4A2A) * .08);
  }
  if (id == BOARD) {
    // Its front is in shade: a little light from the floor keeps it in sight.
    Mat m = TEAL_ENAMEL;
    m.glow += hex(0x2A7C78) * .16 * smoothstep(.5, .95, n.z);
    return m;
  }
  if (id == WELL) return TURQUOISE_GLASS;
  if (id == BAND) return BRASS;
  vec3 r = (p - tip) / penSize;
  float t = dot(r, axis);
  float grain = noise2(vec2(t * 3., atan(r.x, r.z) * 22.));
  vec3 c = mix(hex(0xC98A45), hex(0xE2B070), grain);
  c = mix(c, hex(0x7A4520), smoothstep(.05, .0, abs(t - 1.12)) * .6);
  // The nib has been in the ink.
  c = mix(c, hex(0xF04A2C), inkedPen * smoothstep(.20, .10, t));
  return solid(c, .38, .04);
}

void camera() {
  moments();
  look(vec3(-1.5, 4.12, 5.2), vec3(.14, .54, .0), 2.08);
}
