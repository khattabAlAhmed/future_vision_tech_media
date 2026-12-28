// Old Sana'a: tower houses of baked brick, white gypsum round every opening,
// zigzag bands between the floors, half moon windows with coloured panes.
// One unit is a metre, the eye is the origin, the street is far below.
// VARIANT 1: the wide picture behind the stage, sharp, for every lens.
// VARIANT 2, 3: the first shot of the advert, a third and most windows lit.
// The plots stand at an angle to the view, so two sides of each house show.
#define TURNED -.42
// From the camera's directions to the city's own.
#define CITYWARD(x, z) vec2((x) * cos(TURNED) - (z) * sin(TURNED), (x) * sin(TURNED) + (z) * cos(TURNED))
#if VARIANT == 1
#define WEST normalize(CITYWARD(-.50, -1.))
#define GLOW vec3(.72, .30, .11)
#define RIDGE .42
#else
// The first shot looks more to the north: the last light rakes over the fronts.
#define WEST normalize(CITYWARD(-.86, -.62))
#define GLOW vec3(9.60, 5.00, 2.45)
#define HAZE_FAR 760.
#endif
#define GLOW_DIR normalize(vec3(CITYWARD(-1., .12), .17).xzy)
#include "rooftop-sky.glsl"

#ifndef LIT
#define LIT .34
#endif
#define G 11.5
#define STREET -17.
#define FLOOR_H 3.05
#define CITY_FROM vec2(-1.05, -.40)
#define CITY_TO vec2(1.05, .55)

// Our own roof and the open yard in front of it: no house stands there.
#ifndef NO_HOUSE
#define NO_HOUSE(c) (dot((c + .5) * G, FRONT) < NEAREST)
#endif
#ifndef NEAREST
#define NEAREST 27.
#endif
#define FRONT vec2(sin(TURNED), -cos(TURNED))

struct House { vec2 at; vec2 h; float turn; float floors; float top; float seed; vec2 upAt; vec2 upH; float base; float tone; };

vec4 hash4(vec2 c) {
  vec4 q = fract(vec4(c.xyxy) * vec4(.1031, .1030, .0973, .1099));
  q += dot(q, q.wzxy + 33.33);
  return fract((q.xxyz + q.yzzw) * q.zywx);
}
House houseOf(vec2 c) {
  vec4 a = hash4(c + 17.), b = hash4(c + 71.3), e = hash4(c + 191.7);
  House o;
  o.h = vec2(3.3, 3.3) + vec2(1.3, 1.2) * a.xy;
  o.at = (c + .5) * G + (a.zw - .5) * 2. * (5.35 - o.h);
  o.turn = (b.x - .5) * .24;
  o.base = STREET + 1.6 * (noise2(c * .37) - .5);
  bool room = e.x < .55;
#if VARIANT == 1
  // A skyline composed for the lenses: low roofs in front, three towers that
  // stand against the last band of light, and open sky between them.
  vec2 w = (c + .5) * G;
  float deep = dot(w, FRONT), sx = dot(w, vec2(cos(TURNED), sin(TURNED))) / max(deep, 1.);
  o.floors = 4. + floor(b.y * 3.2 + e.y * .9);
  vec3 k = (vec3(sx) - vec3(-.265, .105, .275)) / vec3(.060, .055, .050);
  float tower = deep > 46. && deep < 92. && max(k.x * k.x, 0.) < 1. ? 1. : deep > 46. && deep < 92. && min(k.y * k.y, k.z * k.z) < 1. ? .8 : 0.;
  float reach = deep < 46. ? -.006 : deep < 92. ? .008 : .016;
  reach += .026 * (b.w - .5) + .066 * tower + .13 * smoothstep(.42, .54, abs(sx)) * step(40., deep);
  if (tower > 0.) { room = true; o.floors = 9.; }
  float high = reach * deep - o.base;
  if (room && high < 5. * FLOOR_H) room = false;
  o.floors = clamp(min(o.floors, floor(room ? (high - .45) / FLOOR_H - 1. : (high - .85) / FLOOR_H)), 3., 9.);
#else
  o.floors = 3. + floor(5.4 * pow(b.y, 1.5) + 1.1 * e.y);
  if (hash21(c + 23.7) < .13) o.floors = 8. + floor(1.6 * e.y);
#endif
  o.top = o.base + o.floors * FLOOR_H + .85;
  o.seed = b.z;
  o.upH = room ? o.h * vec2(.46, .52) : vec2(0.);
  o.upAt = (o.h - o.upH - .05) * vec2(e.z < .5 ? -1. : 1., e.w < .6 ? -1. : 1.);
  o.tone = b.w;
  return o;
}

// ----------------------------------------------------------- one face of it
// u along the wall from its middle, v above the street, h half its width.
struct Bay { float x, y, floor_, i, win, moon, rect, line; };
Bay bayOf(float u, float v, float h, House o) {
  Bay b;
  float n = max(2., floor((2. * h - .6) / 1.95)), w = (2. * h - .6) / n, cu = u + h - .3;
  b.i = clamp(floor(cu / w), 0., n - 1.);
  b.x = cu - (b.i + .5) * w;
  b.floor_ = floor(v / FLOOR_H);
  b.y = v - b.floor_ * FLOOR_H;
  float kind = hash21(vec2(b.floor_, floor(o.seed * 91.)));
  if (b.floor_ < 1.5) {
    // Stores and stables below: slits high in a stone wall.
    b.rect = rect2(vec2(b.x, b.y - 1.9), vec2(.15, .34));
    b.moon = 9.;
  } else {
    bool wide = b.floor_ >= o.floors - 1.5;
    vec2 r = wide ? vec2(.52, .66) : kind < .35 ? vec2(.34, .60) : vec2(.42, .62);
    float R = wide ? .56 : r.x + .06;
    b.rect = rect2(vec2(b.x, b.y - 1.02), r);
    vec2 m = vec2(b.x, b.y - (1.02 + r.y + .20));
    b.moon = max(length(m) - R, -m.y);
  }
  b.win = min(b.rect, b.moon);
  b.line = b.floor_ < 1.5 ? 9. : 0.;
  return b;
}

float wallsD(vec3 q, vec2 h, float bottom, float top, House o, bool fine) {
  // q.y is above the street here. Walls lean in a little as they rise.
  float lean_ = .010 * (q.y - bottom);
  h -= lean_;
  vec2 a = abs(q.xz) - h;
  float w = max(a.x, a.y);
  float far = length(max(a, 0.)) + min(w, 0.);
  float d = max(far, q.y - top);
  if (d > .9 || !fine) return max(d, bottom - q.y);
  bool onX = a.x > a.y;
  float u = onX ? q.z : q.x, hh = onX ? h.y : h.x;
  Bay b = bayOf(u, q.y, hh, o);
  float in_ = max(w, min(-b.win, w + .22));
  in_ = min(in_, max(abs(b.win - .075) - .055, w - .040));                      // gypsum frame
  if (b.floor_ > 1.5) {
    float m = length(vec2(b.x, b.y - 1.84)) - .78;
    in_ = min(in_, max(max(abs(m) - .030, 1.90 - b.y), w - .030));              // a second arch over the moon
    in_ = min(in_, max(rect2(vec2(b.x, b.y - .30), vec2(.56, .035)), w - .09)); // the sill
  }
  float band = b.y > 1.5 ? b.y - FLOOR_H : b.y;
  if (q.y > 1.5 * FLOOR_H) in_ = min(in_, max(abs(band) - .21, w - .055));       // the bands between floors
  // The edge of the roof: raised in steps at the corners.
  float corner = hh - abs(u);
  float crest = top - .30 * step(.95, corner) - .28 * step(.48, corner);
  d = max(max(in_, far - .10), q.y - crest);
  // Hollow behind the parapet.
  d = max(d, -max(w + .28, top - .95 - q.y));
  return max(d, bottom - q.y) * .8;
}

House at_;
vec3 toHouse(vec3 p, House o) {
  vec3 q = p - vec3(o.at.x, o.base, o.at.y);
  q.xz = rot(o.turn) * q.xz;
  return q;
}
float houseD(vec3 p, House o, bool fine) {
  vec3 q = toHouse(p, o);
  float d = wallsD(q, o.h, -1., o.top - o.base, o, fine);
  if (o.upH.x > 0.) {
    vec3 k = q - vec3(o.upAt.x, 0., o.upAt.y);
    float roof = o.top - o.base - .95;
    // The upper room counts its floors on from the house.
    d = min(d, wallsD(k, o.upH, roof - .1, (o.floors + 1.) * FLOOR_H + .45, o, fine));
  }
  return d;
}

// --------------------------------------------------------- what it is made of
struct Skin { vec3 color; vec3 glow; };

vec3 paneTone(float h) {
  return h < .46 ? vec3(1., .60, .24) : h < .60 ? vec3(1., .80, .50) : h < .72 ? vec3(.95, .15, .06)
       : h < .84 ? vec3(.10, .40, .62) : h < .93 ? vec3(.12, .55, .24) : vec3(1., .36, .05);
}

Skin skinOf(vec3 p, vec3 n, House o, float far) {
  vec3 q = toHouse(p, o);
  Skin s; s.glow = vec3(0);
  if (p.y < o.base - .5) { s.color = vec3(.10, .08, .065); return s; }
  vec2 h = o.h, c = vec2(0);
  float top = o.top - o.base;
  vec3 k = q - vec3(o.upAt.x, 0., o.upAt.y);
  bool upper = o.upH.x > 0. && q.y > top - .5 && max(abs(k.x) - o.upH.x, abs(k.z) - o.upH.y) < .15 && q.y > top - .94;
  if (upper) { q = k; h = o.upH; top = (o.floors + 1.) * FLOOR_H + .45; }
  h -= .010 * q.y * (upper ? 0. : 1.);
  if (upper) h -= .010 * (q.y - (o.top - o.base - 1.05));
  vec2 a = abs(q.xz) - h;
  bool onX = a.x > a.y;
  float w = max(a.x, a.y), u = onX ? q.z : q.x, hh = onX ? h.y : h.x;
  float sideId = onX ? (q.x > 0. ? 1. : 2.) : (q.z > 0. ? 3. : 4.);
  float dirt = .5 * noise2(vec2(u * .9 + o.seed * 40., q.y * .5)) + .3 * noise2(vec2(u * 4., q.y * 1.3)) + .2 * noise2(vec2(u * 17., q.y * 9.));
  if (abs(n.y) > .75 && w < -.05) { s.color = vec3(.27, .225, .18) * (.7 + .5 * dirt); return s; }

  Bay b = bayOf(u, q.y, hh, o);
  // Baked brick, course by course; dressed stone in the two floors below.
  float course = floor(q.y / .085);
  vec2 cell = vec2(floor(u / .27 + .5 * mod(course, 2.)), course);
  float each = hash21(cell + o.seed * 31.), fade = exp(-far / 90.);
  vec3 brick = mix(vec3(.300, .132, .058), vec3(.430, .225, .108), o.tone);
  brick *= mix(1., .72 + .56 * each, .75 * fade) * mix(1., smoothstep(.0, .22, fract(q.y / .085)) * .35 + .68, .8 * fade);
  if (q.y < 2. * FLOOR_H - .2) brick = vec3(.215, .180, .145) * (.75 + .5 * hash21(floor(vec2(u / .55 + .5 * mod(floor(q.y / .32), 2.), q.y / .32)) + o.seed));
  brick *= .70 + .55 * dirt;
  vec3 white = vec3(.90, .86, .78) * (.72 + .40 * dirt);

  float juss = 0.;
  if (b.floor_ > 1.5) {
    // Lines drawn in gypsum: the frame, the arches, the panel between.
    juss = max(juss, smoothstep(.02, -.01, abs(b.win - .085) - .078));
    vec2 m = vec2(b.x, b.y - 1.84);
    juss = max(juss, smoothstep(.02, -.01, max(abs(length(m) - .78) - .046, -m.y + .06)));
    juss = max(juss, smoothstep(.02, -.01, rect2(vec2(b.x, b.y - .30), vec2(.56, .045))));
    float between = max(abs(b.x) - .40, abs(b.y - 1.74) - .10);
    juss = max(juss, .85 * smoothstep(.02, -.01, between));
  } else juss = .7 * smoothstep(.02, -.01, abs(b.win - .06) - .04);
  float band = b.y > 1.5 ? b.y - FLOOR_H : b.y;
  float line = b.y > 1.5 ? b.floor_ + 1. : b.floor_;
  if (q.y > 1.5 * FLOOR_H && abs(band) < .30) {
    float style = hash21(vec2(line, floor(o.seed * 57.)));
    float z = abs(fract(u / .46) - .5) * 4. - 1., y = band / .15;
    float pat = style < .5 ? abs(y - z) - .36 : style < .8 ? abs(abs(y) + abs(z) - .85) - .26 : max(abs(z) + y * .9 - .55, -y - .8);
    float mark = smoothstep(.16, -.05, pat) * step(abs(band), .165);
    mark = max(mark, smoothstep(.015, -.01, abs(abs(band) - .195) - .026));
    juss = max(juss, mark);
  }
  // The roof's edge is always whitewashed, and the top floor carries a net of lines.
  juss = max(juss, smoothstep(.03, -.01, abs(q.y - top + .62) - .05));
  juss = max(juss, smoothstep(top - .50, top - .46, q.y));
  if (o.seed < .45 && b.floor_ >= o.floors - 1. && !upper) {
    float z = abs(fract(u / .62) - .5) * 4. - 1., y = (q.y - top + 1.0) / .22;
    juss = max(juss, smoothstep(.12, -.05, abs(abs(y) + abs(z) - .85) - .16) * step(abs(y), 1.));
  }
  s.color = mix(brick, white, clamp(juss, 0., 1.) * (.80 + .2 * dirt));

  if (b.win < .012 && w < -.10) {
    float id = hash21(vec2(b.i * 7. + b.floor_ * 13. + sideId * 29., floor(o.seed * 977.)));
    float id2 = hash21(vec2(id * 91., o.seed * 17.)), id3 = hash21(vec2(id2 * 57., 3.7));
    float lit = step(id, LIT);
    vec3 warm = mix(vec3(1., .46, .135), vec3(1., .66, .33), id2) * mix(1.5, 4.2, id3 * id3);
    if (b.moon < b.rect) {
      // The half moon: petals of coloured glass held in carved gypsum.
      vec2 m = vec2(b.x, b.y - (b.floor_ >= o.floors - 1.5 ? 1.88 : 1.84));
      float R = max(length(m) - b.moon, .3), r = length(m) / R, ang = atan(max(m.y, 0.), m.x) / PI;
      float petals = r > .46 ? 7. : 3., part = ang * petals;
      float net = min(abs(fract(part) - .5) * -2. + 1., 1.);
      float rib = max(smoothstep(.20, .08, net * r * 1.2), smoothstep(.09, .04, abs(r - .46)));
      rib = max(rib, smoothstep(.86, .93, r));
      float tone = hash21(vec2(floor(part) + (r > .46 ? 10. : 0.), floor(id2 * 23.)));
      vec3 glass_ = paneTone(tone);
      s.color = mix(vec3(.17, .16, .15), vec3(.42, .40, .36), rib);
      s.glow = lit * warm * mix(glass_, vec3(.10, .07, .05), rib * .92) * 1.15;
    } else {
      bool shut = id3 < .42;
      float bars = min(abs(b.x), abs(abs(b.y - 1.02) - .20));
      float wood = smoothstep(.035, .018, bars);
      wood = max(wood, smoothstep(-.075, -.050, b.rect));
      if (shut) {
        // Wooden shutters, closed; light leaks at the seam.
        float slat = smoothstep(.0, .3, abs(fract(b.y / .085) - .5) * 2. - .1);
        s.color = vec3(.120, .066, .034) * (.55 + .6 * slat);
        s.glow = lit * warm * .55 * smoothstep(.022, .006, abs(b.x));
      } else {
        float curtain = .55 + .45 * smoothstep(-.6, .5, b.y - 1.02) + .15 * sin(b.x * 34. + id * 30.);
        s.color = mix(vec3(.035, .04, .045), vec3(.13, .075, .04), wood);
        s.glow = lit * warm * curtain * mix(vec3(1.), vec3(.10, .06, .03), wood);
      }
    }
    // A dark window mirrors a little of the sky.
    s.glow += (1. - lit) * vec3(.0012, .0022, .0044);
    s.color *= mix(.26, 1., lit);
  }
  return s;
}

// -------------------------------------------------------------- the camera
void shoot(vec2 uv01, vec2 uv, out vec3 ro, out vec3 rd) {
#if VARIANT == 1
  ro = vec3(0.);
  rd = normalize(vec3(mix(CITY_FROM, CITY_TO, uv01), -1.));
#else
  ro = vec3(3., 9.5, 6.);
  vec3 f = normalize(vec3(-.10, -.105, -1.)), r = normalize(cross(f, vec3(0, 1, 0))), u = cross(r, f);
  rd = normalize(f * 1.62 + r * uv.x + u * uv.y);
#endif
  float c = cos(TURNED), s = sin(TURNED);
  mat2 m = mat2(c, s, -s, c);
  ro.xz = m * ro.xz; rd.xz = m * rd.xz;
}
