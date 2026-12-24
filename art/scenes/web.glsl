// web: one page taken apart. Three upright sheets on brass pins: the page
// itself, a glass sheet that holds the words, and the structure behind it.
// The same layout runs through all three. Hero part: the V standing out.

const vec3 BOX_MIN = vec3(-1.62, 0., -1.86);
const vec3 BOX_MAX = vec3(1.62, 2.32, 1.92);
#define POOL vec4(.05, 0., .1, 4.6)
#define KEY_FROM vec3(.95, .80, .34)

#define PAGE 1
#define RIM 2
#define WELL 3
#define V_BODY 4
#define EYE 5
#define PIN 6
#define WORD 7
#define TURQ 8
#define CARD 9
#define FRAME 10
#define NODE 11
#define GLASS 12
#define LINES 13
#define GLASS_WORD 14

const vec2 SHEET = vec2(1.42, 1.06);
const float CUT = .50;
const float GAP = 1.27;               // from one sheet to the next
const vec2 PICTURE = vec2(.56, .155);  // centre of the picture
const vec2 PICTURE_H = vec2(.70, .505);
const float V_SIZE = .66;
int vFacet;

// The page's blocks, as centre and half size: 0 headline, 1 text, 2 button,
// 3 picture, 4 to 6 the cards. The structure sheet frames the same ones.
vec4 blockAt(int i) {
  return i == 0 ? vec4(-.76, .47, .48, .19) : i == 1 ? vec4(-.76, .07, .48, .13)
       : i == 2 ? vec4(-.98, -.22, .26, .085) : i == 3 ? vec4(PICTURE, PICTURE_H)
       : vec4(-.86 + float(i - 4) * .85, -.665, .385, .165);
}

void pageSheet(vec3 q) {
  float outline = cutRect2(q.xy, SHEET, CUT), z = q.z;
  vec2 w = abs(q.xy - PICTURE) - PICTURE_H;
  float hole = max(max(w.x, w.y), .012 - z);
  add(max(extrude(outline, z, .062, .018), -hole), PAGE);
  add(extrude(abs(outline + .040) - .013, z - .062, .016, .006), RIM);
  // The picture: a sunk well with the V standing out of it.
  add(extrude(max(w.x, w.y) + .002, z - .006, .012, .002), WELL);
  add(extrude(abs(max(w.x, w.y) - .012) - .012, z - .062, .014, .005), PIN);
  vec3 v = vec3((q.xy - PICTURE + vec2(.0, .025)) / V_SIZE, (z - .10) / V_SIZE);
  int f;
  float d = foldedV(v, 1., .03, .007, .014, f) * V_SIZE;
  if (d < solidD) vFacet = f;
  add(d, V_BODY);
  add(extrude(eyeRing2(v.xy) * V_SIZE, z - .05, .055, .006), PIN);
  // The pupil, with its highlight laid in as a piece of its own.
  float pupil = length(v.xy - EYE_PUPIL) - EYE_PUPIL_R, glint = length(v.xy - EYE_LIGHT) - EYE_LIGHT_R;
  add(extrude(max(pupil, -glint + .02) * V_SIZE, z - .06, .085, .014), EYE);
  add(extrude(max(pupil, glint) * V_SIZE, z - .06, .097, .010), WORD);
  // Top bar: three buttons, an address field, one line under it.
  vec2 b = q.xy - vec2(-.60, .895);
  b.x -= clamp(round(b.x / .115), -1., 1.) * .115;
  add(max(length(vec3(b, z - .050)) - .034, .06 - z), TURQ);
  add(extrude(segment2(q.xy, vec2(-.22, .895), vec2(.93, .895)) - .040, z - .062, .012, .006), CARD);
  add(extrude(segment2(q.xy, vec2(-.13, .895), vec2(.22, .895)) - .011, z - .074, .008, .004), LINES);
  add(box(vec3(q.xy - vec2(.045, .775), z - .062), vec3(1.285, .0055, .009), .003), RIM);
  // Headline, text, buttons.
  add(box(vec3(q.xy - vec2(-.78, .555), z - .062), vec3(.46, .064, .046), .014), WORD);
  add(box(vec3(q.xy - vec2(-.90, .375), z - .062), vec3(.34, .064, .046), .014), WORD);
  for (int i = 0; i < 3; i++) {
    float len = i == 0 ? .47 : i == 1 ? .43 : .27;
    add(box(vec3(q.xy - vec2(-1.24 + len, .185 - float(i) * .095), z - .062), vec3(len, .018, .022), .008), LINES);
  }
  add(extrude(cutRect2(q.xy - vec2(-1.0, -.215), vec2(.24, .080), .07), z - .062, .055, .014), TURQ);
  add(extrude(abs(rect2(q.xy - vec2(-.51, -.215), vec2(.205, .066))) - .010, z - .062, .018, .005), LINES);
  // Three cards, each with a sign and two lines.
  float col = clamp(round((q.x + .01) / .85), -1., 1.);
  vec2 k = q.xy - vec2(-.01 + col * .85, -.665);
  float card = extrude(cutRect2(k, vec2(.385, .165), .11), z - .062, .036, .011);
  // Keep clear of the card next door, so no step jumps into it.
  if (abs(k.x) < .425) card = min(card, .465 - abs(k.x));
  add(card, CARD);
  float sign_ = col < -.5 ? length(k + vec2(.235, -.01)) - .062
              : col < .5 ? rect2(k + vec2(.235, -.01), vec2(.054))
                         : triangle2(k + vec2(.235, -.01), vec2(-.07, -.055), vec2(.07, -.055), vec2(0, .07));
  add(extrude(abs(sign_) - .009, z - .098, .014, .004), PIN);
  add(box(vec3(k - vec2(.095, .045), z - .098), vec3(.20, .019, .014), .007), WORD);
  add(box(vec3(k - vec2(.045, -.045), z - .098), vec3(.15, .013, .011), .006), LINES);
}

// Words with no letters: every row is broken into pieces of its own lengths.
float words(vec2 p, float pitch, float height, float from, float to, float seed) {
  float d = 1e4;
  float cell = floor((p.x - from) / pitch);
  for (float i = -1.; i <= 1.; i++) {
    float c = clamp(cell + i, 0., floor((to - from) / pitch + .01) - 1.);
    float len = pitch * (.27 + .19 * hash21(vec2(c * 1.7 + 3., seed)));
    d = min(d, rect2(p - vec2(from + (c + .5) * pitch, 0), vec2(len, height)));
  }
  return d;
}

void glassSheet(vec3 q) {
  float outline = cutRect2(q.xy, SHEET, CUT), z = q.z;
  addGlass(extrude(outline, z, .040, .016), GLASS);
  // A fine etched frame, so the sheet reads even where it is clear.
  add(extrude(abs(outline + .085) - .0055, z - .040, .004, .002), LINES);
  add(extrude(rect2(q.xy - vec2(.66, .74), vec2(.50, .050)), z - .046, .024, .010), TURQ);
  add(extrude(rect2(q.xy - vec2(-.38, .74), vec2(.34, .050)), z - .046, .024, .010), GLASS_WORD);
  // Seven rows in two groups, uneven at the end like real text.
  float row = clamp(round((.52 - q.y) / .155), 0., 8.);
  if (row != 4.) {
    float to = row == 3. ? .46 : row == 8. ? .20 : 1.18 - .24 * step(.6, hash21(vec2(row, 4.)));
    // The last term keeps clear of the next row, so no step jumps over it.
    float y = .52 - row * .155;
    float r = words(q.xy - vec2(0, y), .24, .030, -1.22, to, row);
    if (abs(q.y - y) < .08) r = min(r, .125 - abs(q.y - y));
    add(extrude(r, z - .044, .018, .007), row == 6. ? TURQ : GLASS_WORD);
  } else {
    add(max(.12, abs(z) - .1), GLASS_WORD);
  }
}

void structureSheet(vec3 q) {
  float outline = cutRect2(q.xy, SHEET, CUT), z = q.z;
  add(extrude(abs(outline + .040) - .040, z, .040, .012), FRAME);
  // Full lines of the grid, held by the frame.
  float d = min(abs(q.y - .775), abs(q.y + .43));
  d = min(d, max(abs(q.x + .21), -.43 - q.y));
  d = min(d, max(min(abs(q.x + .435), abs(q.x - .415)), q.y + .43));
  add(extrude(max(d - .013, outline + .03), z, .020, .005), FRAME);
  // The same blocks as the page, as open frames with a brass ball at each corner.
  for (int i = 0; i < 7; i++) {
    vec4 b = blockAt(i);
    vec2 k = q.xy - b.xy;
    float r = rect2(k, b.zw);
    if (r > .35) { add(r - .04, FRAME); continue; }
    add(extrude(abs(r) - .010, z - .022, .012, .004), RIM);
    add(length(vec3(abs(k) - b.zw, z - .022)) - .026, NODE);
  }
  // The picture's cross, as a designer marks an empty picture.
  vec2 k = q.xy - PICTURE;
  vec2 n = normalize(vec2(PICTURE_H.y, PICTURE_H.x));
  add(extrude(max(abs(dot(abs(k), vec2(n.x, -n.y))) - .008, rect2(k, PICTURE_H)), z - .022, .010, .003), RIM);
}

void shapes(vec3 p) {
  vec3 q = p - vec3(0, SHEET.y - .012, 0);
  // Brass pins with a nut and a washer on each side of every sheet.
  vec2 c = abs(q.xy) - vec2(1.285, .935);
  if (!(q.x < 0. && q.y > 0.)) {
    float r = length(c);
    if (r > .30) add(r - .15, PIN);
    else {
      add(cylinder(r, q.z, .026, 1.70, .010), PIN);
      float s = clamp(round(q.z / GAP), -1., 1.), z = abs(q.z - s * GAP);
      add(cylinder(r, z - .078, .072, .010, .004), PIN);
      add(extrude(hexagon2(c, .052), z - .110, .024, .007), PIN);
      add(length(vec3(c, abs(q.z) - 1.70)) - .036, PIN);
    }
  }
  vec3 h = vec3(SHEET, 0);
  if (!skip(box(q - vec3(0, 0, GAP + .15), h + vec3(.02, .02, .27), 0.))) pageSheet(q - vec3(0, 0, GAP));
  if (!skip(box(q, h + vec3(.02, .02, .09), 0.))) glassSheet(q);
  if (!skip(box(q + vec3(0, 0, GAP), h + vec3(.02, .02, .07), 0.))) structureSheet(q + vec3(0, 0, GAP));
}

Mat material(int id, vec3 p, vec3 n) {
  vec2 q = p.xy - vec2(0, SHEET.y - .012);
  if (id == PAGE) {
    // Fine measuring marks cut along the lower edge.
    float tick = abs(fract(q.x * 20. + .5) - .5) / 20.;
    float len = abs(fract(q.x * 4. + .5) - .5) < .06 ? .040 : .022;
    bool cut = n.z > .9 && tick < .0028 && q.y < -.935 + len && q.y > -.935 && abs(q.x) < 1.13;
    if (cut) return solid(TURQUOISE * .55, .5, .02);
    return INK_ENAMEL;
  }
  if (id == WELL) {
    // A drawing grid cut into the floor of the well.
    vec2 g = abs(fract((q - PICTURE) / .1015 + .5) - .5) * .1015;
    float line = 1. - smoothstep(.0016, .0034, min(g.x, g.y));
    return solid(mix(hex(0x123638), TEAL * 1.6, line * .75), .38, .04);
  }
  if (id == V_BODY) {
    bool light = vFacet == 0 || vFacet == 2;
    return solid(light ? TURQUOISE : TEAL * 1.40, .34, .014);
  }
  if (id == EYE) return AMBER_ENAMEL;
  if (id == PIN || id == NODE) return BRASS;
  if (id == WORD) return PAPER_ENAMEL;
  if (id == TURQ) return TURQUOISE_ENAMEL;
  if (id == CARD) return TEAL_ENAMEL;
  if (id == RIM) return TEAL_METAL;
  if (id == LINES) return solid(mix(TURQUOISE, PAPER, .35) * .72, .40, .035);
  if (id == GLASS_WORD) {
#ifdef LIGHT
    return INK_ENAMEL;  // white words would vanish on a paper ground
#else
    return PAPER_ENAMEL;
#endif
  }
  if (id == GLASS) {
    // The cut edge of the sheet is ground, not polished, so it holds the light.
    if (abs(n.z) < .5) return solid(mix(TURQUOISE, PAPER, .15) * .9, .45, .03);
    return CLEAR_GLASS;
  }
  return solid(TEAL * 1.45, .30, .05);
}

void camera() { look(vec3(6.9, 2.45, 7.1), vec3(.03, .92, .02), 2.66); }
