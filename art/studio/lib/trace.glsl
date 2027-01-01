// The renderer. It follows light backwards from the eye: through glass, off
// metal, and from surface to surface. Scenes never need to change this file.

uniform vec2 size;
uniform uint frame;
uniform int mode;        // 0 picture, 1 where the object is
uniform float exposure;
layout(location = 0) out vec4 outColor;   // light, and its square for the noise estimate
layout(location = 1) out vec4 outAlbedo;  // surface colour, and how many samples have one
layout(location = 2) out vec4 outNormal;  // surface direction, and depth

// Settings a scene may define for itself.
// POOL: where the pool of light on the ground sits (x, y, z) and its reach.
// Past it the ground is exactly the page colour, so the picture has no box.
#ifndef POOL
#define POOL vec4(0, 0, 0, 4.)
#endif
// POOL_OVAL: for a picture that stands on a page with nothing round it. The
// ground then fades to the page colour as an oval instead of along the frame,
// so no straight edge can show: its middle (x, y from the bottom, in parts of
// the frame), how far it reaches to the sides, up and down (POOL_REACH), and
// how much of that way it is still whole (POOL_FULL).
// How bright the pool is, in the dark theme.
#ifndef POOL_GAIN
#define POOL_GAIN 1.
#endif
// Where the lamps stand on screen: (left, up, toward the viewer).
#ifndef KEY_FROM
#define KEY_FROM vec3(.80, .85, .42)
#endif
#ifndef RIM_FROM
#define RIM_FROM vec3(-1., .40, -.12)
#endif
// How soft the key light's shadows are.
#ifndef KEY_SOFT
#define KEY_SOFT .10
#endif

// More for a scene that wants it, all off unless it defines them:
// FLOOR_CUT: marks cut in the floor. Write `float floorCut(vec2 xz)`: 1 leaves
//   the floor alone, less is darker, more is brighter. The pool fades them out.
// SUN_WINDOW: the sun behind the wall comes through a flat window. Write
//   `vec3 sunThrough(vec2 xy)`, the light left at that point of the wall. Far
//   quicker than walking each ray through the tracery, and never broken up.
//   Then the wall is lit by the rim lamp, and in the light theme the room lies
//   in shade (ROOM_SHADE) so the colours show. With it, SUN_Z is the glass.
//   SUN_POOL (x, z, reach in x, reach in z) is where its light lies on the
//   floor: the room is only drawn round it and melts away toward the corner
//   between wall and floor, so no line of the room shows.
// BEAM_THROUGH: write `vec3 beamThrough(vec2 xy)`, the colour of the beams at
//   each point of the window, for fewer and softer beams than sunThrough gives.
// SURROUND: write `float surround(vec3 d)`: how much of the room's light comes
//   from that side, for polished surfaces only. Metal needs something dark.
// BEAM_DUST: write `float beamDust(vec3 p)`, how thick the dust is there.
// BEAM_MIN, BEAM_MAX: a box that holds the beams, so no ray is wasted.
// HAZE: write `vec3 haze(vec3 p)`, light that hangs in the air at each point,
//   placed by hand and stopped by nothing (a projector's cone, a lit panel).
//   HAZE_MIN, HAZE_MAX hold it. In the light theme it tints the air instead.
// FLOOR_GLOW: write `vec3 floorGlow(vec2 xz)`, coloured light on the floor.
// SOAK: a liquid inside the glass (honey). shapes() sets `soakD`, negative in
//   the liquid. SOAK is what it takes from light per unit, SOAK_SHADE the same
//   for shadows; write `vec3 soakGlow(vec3 p)`, the light it holds, and
//   `vec3 behind(vec3 d, vec3 p, int id)`, what is seen through it.
// GOLD_ON_FLOOR: the colour of light that came through the liquid (light theme).
// LAMP: a lamp that stands in the scene. Write `vec3 lampAt(vec3 p, vec2 r, out vec3 to)`:
//   the light that reaches p from the point `to` of the lamp (r picks the point),
//   and `vec3 lampOnFloor(vec3 light, vec3 p)`, what it does to the ground there.
//   Define it with nothing after it. `#define LAMP 4` is only the number of a
//   part that a scene happens to call so, and switches nothing on.
// HIT_GROW: how much looser a touch may be for each unit walked. A scene seen
//   from far off (a very long lens) with thin glass in it wants less, or the
//   ray stops above the glass and never gets in.
// BEND: write `vec3 bend(int id, vec3 p, vec3 n)`, the surface direction to
//   use: a crown, a wave, brush lines.
// ORTHO: the height of the picture in units; no perspective at all.
// NO_FLOOR: a ray that a metal or a glass turns downward finds no floor
//   there. For things seen from straight above.
// THROUGH: write `vec3 through(vec3 d)` and name it here: what is seen through
//   a clear thing that hangs free, such as a table of light under coloured glass.
// PANE_ONLY_SEEN: a lit pane does not light the things round it by luck, which
//   leaves specks. The scene lights them with a lamp of its own.
// MOVING, set by the studio, draws only the light that moves (AC-R12).
#ifndef HIT_GROW
#define HIT_GROW .00005
#endif
#ifdef LAMP
#if LAMP + 0 == 0
#define LAMP_STANDS
#endif
#endif
#ifndef BEAM_SOFT
#define BEAM_SOFT KEY_SOFT
#endif

// What the bright sheet behind the liquid stands in front of.
#ifndef SOAK_HIDES
#define SOAK_HIDES(id) false
#endif
#define FLOOR_ID -2
#define WALL_ID -3
#ifndef DEPTH
#define DEPTH 12
#endif
#ifndef BOUNCES
#define BOUNCES 3
#endif
// How deep the colour of glass is: thin sheets want 20 or more to show it.
#ifndef GLASS_DEPTH
#define GLASS_DEPTH 1.
#endif
// The most looks at the scene one ray may take, all bounces together.
#ifndef STEPS
#define STEPS 900
#endif

// The pool also dies away before the picture's border, so the outermost pixels
// are always the page colour. Set for each pixel in main().
float frameFade = 1., glowFade = 1.;
#ifdef SUN_WINDOW
// The lit part of the wall is a round of its own (WALL_POOL), so no edge shows.
float wallPoolAt(vec3 p) {
  vec3 d = p - WALL_POOL.xyz;
  float r = max(0., 1. - dot(d, d) / (WALL_POOL.w * WALL_POOL.w));
  return r * r * frameFade;
}
float roomMelt(vec3 p, bool wall) {
  if (wall) return smoothstep(.0, 1.05, p.y);
  float r = length((p.xz - SUN_POOL.xy) / SUN_POOL.zw);
  return smoothstep(1., .15, r) * smoothstep(0., .5, p.z);
}
#endif
#ifndef BEAM_THROUGH
#define beamThrough sunThrough
#endif
float poolAt(vec3 p) {
  vec3 d = p - POOL.xyz;
  float r = max(0., 1. - dot(d, d) / (POOL.w * POOL.w));
  return r * r * frameFade;
}
// The floor (and the wall): exactly the page colour, plus the pool of light,
// minus the light the object takes away.
vec3 groundAt(vec3 p, vec3 light, bool wall) {
  float k = poolAt(p);
  vec3 g = GROUND / exposure;
#ifdef SUN_WINDOW
  float melt = roomMelt(p, wall);
  if (wall) k = wallPoolAt(p) * melt;
#endif
#ifdef FLOOR_CUT
  if (!wall) {
    float cut = mix(1., floorCut(p.xz), min(1., 2.5 * k));
    g *= cut;
    light *= cut;
  }
#endif
#ifdef FLOOR_GLOW
  if (!wall) {
    vec3 glow = floorGlow(p.xz) * glowFade;
#ifdef LIGHT
    g *= exp(glow - maxOf(glow));
#else
    g += glow;
#endif
  }
#endif
#ifdef LIGHT
  // Paper cannot get brighter than the page, so light shows as its shadow.
#ifdef SUN_WINDOW
  // The room is in shade, so the coloured light has something to stand on.
  float s = smoothstep(0., .62, k), lit = maxOf(light);
  vec3 shade = 1. - s * (wall ? 1. : melt) * ROOM_SHADE;
  if (wall) return g * mix(1. - s * WALL_SHADOW, shade, lit);
  return g * mix(shade, light / max(lit, 1e-3), s * min(1., lit * SUN_ON_FLOOR));
#elif defined(WINDOW_LIGHT)
  float lit = maxOf(light);
  return g * (1. - .75 * k * lit * (1. - light / max(lit, 1e-3)));
#else
#ifdef GOLD_ON_FLOOR
  float gold = max(clamp((light.r - light.b) * 1.15, 0., 1.) * .8, goldFloor(p.xz)) * min(1., 1.4 * k);
  return mix(g * (1. - POOL_SHADE * min(1., 1.4 * k) * (1. - light)), GOLD_ON_FLOOR / exposure, gold * GOLD_AMOUNT);
#else
  return g * (1. - POOL_SHADE * min(1., 1.4 * k) * (1. - light));
#endif
#endif
#else
#ifdef SUN_WINDOW
  if (wall) return g + WALL_LIGHT * k * light;
#endif
  return g + POOL_LIGHT * POOL_GAIN * k * light;
#endif
}

// Where a ray enters and leaves the scene's box. Outside it nothing is asked.
vec2 span(vec3 ro, vec3 rd) {
  vec3 k = 1. / rd, a = (BOX_MIN - ro) * k, b = (BOX_MAX - ro) * k;
  vec3 lo = min(a, b), hi = max(a, b);
  return vec2(max(max(lo.x, max(lo.y, lo.z)), 0.), min(hi.x, min(hi.y, hi.z)));
}

// One ray, followed to its end. On Windows the browser copies every function
// into the place that calls it, and a long scene copied ten times never
// finishes building. So the whole journey is ONE loop that asks field() ONCE
// per turn, and `state` says what the answer is for. Keep it that way.
#define START 0    // a new stretch of the ray
#define MARCH 1    // walking to the next surface
#define NORMAL 2   // feeling which way the surface faces (four looks)
#define SHADE 3    // arrived
#define ASK 4      // walking to a lamp, to see if it reaches this point

// Why the ray is out there.
#define SEEKS_LIGHT 0
#define MIRRORED 1  // left the ground as a reflection
#define PROBES 2    // left the ground to see how open the sky is

vec3 radiance(vec3 ro, vec3 rd, inout vec4 albedo, inout vec4 normal) {
  vec3 sum = vec3(0), left = vec3(1), inGlass = vec3(0), held = vec3(0);
  bool direct = true;   // nothing but clear glass so far
  bool shiny = true;    // the last surface was polished: lamps can be seen
  bool noted = false;   // the grain cleaner's notes are taken
  bool asksRim = (frame & 3u) == 3u;  // every fourth sample asks the rim light
  float side = 1.;      // -1 inside glass
  float path = 0.;
  int bounces = 0, turns = 0, task = SEEKS_LIGHT;
  float soaked = 0.;

  int state = START, after = START, look_ = 0, id = -1, plane = -1;
  float t = 0., end = 0., tPlane = 1e5, askSide = 1.;
  vec3 p = ro, n = vec3(0), askFrom = ro, askDir = keyDir, light = vec3(1), askLight = vec3(0);
  bool askGround = false, ends = false, onLamp = false;
  float askFar = 1e5;
  vec3 floorLamp = vec3(0);

  for (int i = 0; i < STEPS; i++) {
    if (state == START) {
      tPlane = 1e5; plane = -1;
#if defined(THROUGH) || defined(NO_FLOOR)
      if (false) {
#elif defined(FLOATS)
      if (direct && side > 0. && rd.y < 0. && ro.y > 0.) {
#else
      if (side > 0. && rd.y < 0. && ro.y > 0.) {
#endif
        tPlane = -ro.y / rd.y; plane = FLOOR_ID; }
#ifdef WALL_Z
      if (side > 0. && rd.z < 0. && ro.z > WALL_Z) {
        float w = (WALL_Z - ro.z) / rd.z;
        if (w < tPlane && !wallHole((ro + rd * w).xy)) { tPlane = w; plane = WALL_ID; }
      }
#endif
      vec2 s = span(ro, rd);
      t = s.x;
      end = min(s.y, tPlane);
      state = MARCH;
    }

    // The one look at the scene.
    bool over = state != NORMAL && t >= end;
    vec3 e = 2. * vec3(((look_ + 3) >> 1) & 1, (look_ >> 1) & 1, look_ & 1) - 1.;
    vec3 q = state == MARCH ? ro + rd * t : state == NORMAL ? p + e * .0005 : askFrom + askDir * t;
    if (!over) field(q);
    float g = (state == ASK ? askSide : side) * glassD, d = min(solidD, g);

    if (state == MARCH) {
      if (over) {
        id = plane;
        t = plane == -1 ? 1e4 : tPlane;
        state = SHADE;
      } else if (d < .0004 + HIT_GROW * t) {
        id = solidD <= g ? solidId : glassId;
        n = vec3(0);
        look_ = 0;
        state = NORMAL;
      } else {
#ifdef SOAK
        if (side < 0.) {
          d = min(d, max(abs(soakD), .012));
          if (soakD < 0.) {
            d = min(d, .09);
            vec3 take = exp(-SOAK * d);
            sum += left * soakGlow(q) * d;
            left *= take;
            soaked += d;
          }
        }
#endif
        t += d;
      }
      if (state != MARCH) {
        if (mode == 1) return vec3(id >= 0 ? 1. : 0.);
        if (task != SEEKS_LIGHT && id < 0) break;
        if (task == PROBES) {
          sum -= held * (1. - smoothstep(0., 2.5, t));
          break;
        }
        p = ro + rd * t;
        path += t;
        if (side < 0.) left *= exp(-inGlass * min(t, 4.));
#ifdef HAZE
        if (turns == 0) {
          vec3 ka = (HAZE_MIN - ro) / rd, kb = (HAZE_MAX - ro) / rd, lo = min(ka, kb), hi = max(ka, kb);
          float from = max(max(lo.x, max(lo.y, lo.z)), 0.);
          float far = max(min(t, min(hi.x, min(hi.y, hi.z))) - from, 0.);
          vec3 air = far * haze(ro + rd * (from + rand2().x * far));
#if defined(LIGHT)
          left *= exp(air - maxOf(air));
#else
          sum += air;
#endif
        }
#endif
#ifdef BEAM
        if (turns == 0) {
          // Dust in the air shows the light: one point along the first stretch.
          vec2 r = rand2();
          float from = 0., far = min(t, 14.);
#ifdef BEAM_MIN
          // Only the stretch the light can cross: far less grain.
          vec3 ka = (BEAM_MIN - ro) / rd, kb = (BEAM_MAX - ro) / rd, lo = min(ka, kb), hi = max(ka, kb);
          from = max(max(lo.x, max(lo.y, lo.z)), 0.);
          far = max(min(far, min(hi.x, min(hi.y, hi.z))) - from, 0.);
#endif
          askFrom = ro + rd * (from + r.x * far);
          askDir = coneDir(keyDir, BEAM_SOFT, rand2());
          askLight = BEAM * far * KEY_COLOR * poolAt(askFrom);
#ifdef BEAM_DUST
          askLight *= beamDust(askFrom);
#endif
          askGround = false; askSide = 1.; ends = false;
          light = vec3(1);
          after = state;
          state = ASK;
          vec2 s = span(askFrom, askDir);
          t = max(s.x, .002); end = s.y;
#ifdef SUN_WINDOW
          light = beamThrough((askFrom + askDir * ((SUN_Z - askFrom.z) / askDir.z)).xy); end = 0.;
#if defined(LIGHT) && !defined(MOVING)
          // Paper cannot get brighter, so there the air takes the light's tint.
          left *= 1. - min(askLight, vec3(3.)) * (maxOf(light) - light);
          askLight = vec3(0);
#endif
#elif defined(WALL_Z)
          if (askDir.z < 0. && !wallHole((askFrom + askDir * ((WALL_Z - askFrom.z) / askDir.z)).xy)) { light = vec3(0); end = 0.; }
#endif
        }
#endif
      }
    } else if (state == NORMAL) {
      n += e * d;
      if (++look_ == 4) {
        n = dot(n, n) > 1e-16 ? normalize(n) : -rd;
#ifdef BEND
        n = normalize(bend(id, p, n));
        if (dot(n, rd) > -.02) n = normalize(n - rd * (dot(n, rd) + .02));
#endif
        state = SHADE;
      }
    } else {
      bool done = over;
      if (!over && solidD < .0006) {
        light = vec3(0);
        done = true;
      } else if (!over && g < .0006) {
        askSide = -askSide;
        if (askSide < 0.) {
          Mat m = material(glassId, q, askDir);
          light *= m.kind == KIND_PANE ? m.color * .45 + .55 * m.color * m.color : sqrt(m.color) * .9;
        }
        t += .006;
      } else {
#ifdef SOAK
        if (askSide < 0.) {
          d = min(d, max(abs(soakD), .02));
          if (soakD < 0.) { d = min(d, .12); light *= exp(-SOAK_SHADE * d); }
        }
#endif
        t += d;
      }
      if (done) {
#ifdef LAMP_STANDS
        sum += askLight * (askGround ? groundAt(p, onLamp ? vec3(0) : light * 4. / 3., id == WALL_ID) + (onLamp ? floorLamp * light : vec3(0)) : light);
#else
        sum += askLight * (askGround ? groundAt(p, light, id == WALL_ID) : light);
#endif
        if (ends) break;
        state = after;
      }
    }

    if (state != SHADE) continue;

#ifdef MOVING
    // Only the light that moves, on black: no surface, no bounce.
    if (!noted) albedo += vec4(1);
#ifdef SUN_WINDOW
    normal += vec4(0, 0, 1, 1);
    if (id == FLOOR_ID) {
      vec3 d = coneDir(keyDir, KEY_SOFT, rand2());
      sum += MOVING_FLOOR * poolAt(p) * sunThrough((p + d * ((SUN_Z - p.z) / d.z)).xy);
    }
#else
    normal += vec4(n, 1.);
    if (id >= 0) {
      Mat m = material(id, p, n);
      vec3 h = ggxHalf(-rd, n, .012, rand2());
      sum += gleam(reflect(rd, h)) * (m.kind == KIND_METAL ? m.color : m.kind == KIND_GLASS ? vec3(.3) : mix(vec3(1), m.color, .4));
    }
#endif
    break;
#endif

    // Arrived: what is here, what does it answer, and where to next.
    vec2 r1 = rand2(), r2 = rand2(), r3 = rand2();
    vec3 next = rd;
    float lens = 0.;
    ends = false; askGround = false;
    askLight = vec3(0); askDir = keyDir; askSide = side;
    onLamp = false; askFar = 1e5;

#ifdef SOAK
    if ((id < 0 || SOAK_HIDES(id)) && soaked > .04 && task == SEEKS_LIGHT) {
      sum += left * behind(rd, p, id);
      if (!noted) albedo += vec4(1);
      break;
    }
#endif
    if (id == -1) {
      if (direct) {
#ifdef THROUGH
        if (turns > 0) sum += left * THROUGH(rd); else
#endif
        sum += left * GROUND / exposure;
        if (!noted) albedo += vec4(1);
      } else {
        vec3 room = ambient(rd);
        if (shiny) room += lamps(rd);
#ifdef SURROUND
        if (shiny) room *= surround(rd);
#endif
        sum += left * room;
      }
      break;
    } else if (id <= FLOOR_ID) {
      n = id == FLOOR_ID ? vec3(0, 1, 0) : vec3(0, 0, 1);
      ro = p + n * .0015;
      askGround = true;
      askLight = left;
#ifdef SUN_WINDOW
      if (id == WALL_ID) askDir = rimDir;
#endif
      ends = !direct;
#ifdef SURROUND
      if (!direct && shiny) askLight *= surround(rd);
#endif
      if (direct) {
        lens = KEY_SOFT;
#ifdef SUN_WINDOW
        if (id == WALL_ID) lens = .22;
#endif
        if (!noted) { albedo += vec4(1); normal += vec4(n, path); noted = true; }
        // Half the rays look for the soft reflection, half for open sky.
        // Where either meets nothing, the ground stays as it is.
        float k = poolAt(p);
#ifdef SUN_WINDOW
        k *= roomMelt(p, id == WALL_ID);
#endif
        ends = k <= 0.;
        if (r1.x < .5) {
          vec3 h = ggxHalf(-rd, n, FLOOR_ROUGH * FLOOR_ROUGH, r2);
          next = reflect(rd, h);
          ends = ends || dot(next, n) <= 0.;
          left *= 2. * fresnel(dot(-rd, h), FLOOR_COAT) * min(1., 2. * k);
          held = left * GROUND / exposure;
          task = MIRRORED;
        } else {
          next = cosineDir(n, r2);
          held = left * GROUND / exposure * AO_SHADE * min(1., 1.6 * k) * 2.;
          task = PROBES;
        }
        direct = false; shiny = true;
      }
#ifdef LAMP_STANDS
      if ((frame & 3u) == 1u) {
        vec3 to, l = lampAt(ro, r3, to);
        askFar = length(to - ro);
        askDir = (to - ro) / askFar;
        askFar -= .07;
        lens = 0.;
        onLamp = true;
        floorLamp = lampOnFloor(l * max(askDir.y, 0.), p) * 4.;
      }
#endif
    } else {
      if (task == MIRRORED) { sum -= held; task = SEEKS_LIGHT; }
      Mat m = material(id, p, n);
      float c = clamp(dot(n, -rd), 0., 1.);
      if (m.kind == KIND_GLASS) {
        vec3 through = refract(rd, n, side > 0. ? 1. / 1.5 : 1.5);
        bool total = dot(through, through) < .1;
        float f = total ? 1. : fresnel(side > 0. ? c : clamp(-dot(through, n), 0., 1.), .04);
        float pick = total ? 1. : turns < 2 ? clamp(f, .2, .8) : f;
        if (r1.x < pick) {
          left *= f / pick;
          next = reflect(rd, n);
          ro = p + n * .0015;
          direct = false;
          shiny = bounces == 0;
        } else {
          left *= (1. - f) / (1. - pick);
          next = through;
          ro = p - n * .0025;
          side = -side;
          inGlass = -log(max(m.color, vec3(.004))) * GLASS_DEPTH;
          if (side < 0.) sum += left * m.glow;
        }
      } else {
#ifdef PANE_ONLY_SEEN
        if (m.kind != KIND_PANE || direct)
#endif
        sum += left * m.glow;
        if (!noted && direct) {
          albedo += vec4(max(m.color, vec3(.02)), 1);
          normal += vec4(n, path);
          noted = true;
        }
        if (m.kind == KIND_PANE) break;
        direct = false;
        ro = p + n * .0012;
        bool isMetal = m.kind == KIND_METAL;
        float alpha = max(m.rough * m.rough, .002);
        float f = isMetal ? 1. : bounces > 0 || m.coat <= 0. ? 0. : fresnel(c, m.coat) * (1. - .6 * m.rough);
        float pick = isMetal ? 1. : f <= 0. ? 0. : clamp(f / (f + luma(m.color) * (1. - f)), .12, .8);
        if (r1.x < pick) {
          vec3 h = ggxHalf(-rd, n, alpha, r2);
          left *= isMetal ? m.color + (1. - m.color) * pow(1. - clamp(dot(-rd, h), 0., 1.), 5.) : vec3(f / pick);
          next = reflect(rd, h);
          float away = dot(next, n);
          if (away <= 0.) break;
          left *= smithG1(away, alpha);
          shiny = bounces == 0;
        } else {
          left *= m.color * (1. - f) / (1. - pick);
          bool rim = asksRim && bounces == 0;
          askDir = rim ? rimDir : keyDir;
          lens = rim ? .35 : KEY_SOFT;
          askLight = left * (rim ? RIM_COLOR * 4. : KEY_COLOR * (bounces == 0 ? 4. / 3. : 1.));
#ifdef LAMP_STANDS
          if (bounces == 0 ? (frame & 3u) == 1u : (frame & 4u) == 4u) {
            vec3 to, l = lampAt(ro, r3, to);
            askFar = length(to - ro);
            askDir = (to - ro) / askFar;
            askFar -= .07;
            lens = 0.;
            askLight = left * l * (bounces == 0 ? 4. : 2.);
          } else if (!rim) askLight *= bounces == 0 ? 1.5 : 2.;
#endif
          bounces++;
          ends = bounces > BOUNCES;
          next = cosineDir(n, r2);
          shiny = false;
        }
      }
    }

    if (++turns >= DEPTH) ends = true;
    if (turns > 3 && !ends) {
      // Faint rays stop early; the ones that go on carry their share.
      float keep = clamp(maxOf(left), .05, 1.);
      ends = r1.y > keep;
      left /= keep;
    }
    rd = next;
    state = START;
    if (lens > 0.) askDir = coneDir(askDir, lens, r3);
    if (!askGround) askLight *= max(dot(n, askDir), 0.);
    if (maxOf(askLight) > 0.) {
      askFrom = p + n * .0015;
      light = vec3(1);
      vec2 s = span(askFrom, askDir);
      t = max(s.x, .002);
      end = min(s.y, askFar);
#ifdef SUN_WINDOW
      if (askDir.z < 0. && askFrom.z > SUN_Z) { light = sunThrough((askFrom + askDir * ((SUN_Z - askFrom.z) / askDir.z)).xy); end = 0.; }
#elif defined(WALL_Z)
      if (askDir.z < 0. && askFrom.z > WALL_Z && !wallHole((askFrom + askDir * ((WALL_Z - askFrom.z) / askDir.z)).xy)) { light = vec3(0); end = 0.; }
#endif
      after = START;
      state = ASK;
    } else if (ends) break;
  }
  return sum;
}

void main() {
  uvec2 px = uvec2(gl_FragCoord.xy);
  pixelSeed = mixBits(px.x + mixBits(px.y + 1u));
  sampleIndex = frame;
  sampleDim = 0u;
  camera();
  keyDir = onScreen(KEY_FROM);
  rimDir = onScreen(RIM_FROM);
  // A slightly soft pixel edge (a tent), so thin lines do not look cut out.
  vec2 r = rand2() * 2. - 1.;
  r = sign(r) * (1. - sqrt(1. - abs(r))) * .75;
  vec2 uv = (gl_FragCoord.xy + r - .5 * size) / size.y;
  vec3 ro = camPos;
  vec3 rd = normalize(camForward * camLens + camRight * uv.x + camUp * uv.y);
#ifdef ORTHO
  ro = camPos + (camRight * uv.x + camUp * uv.y) * ORTHO;
  rd = normalize(camForward + camRight * 1e-5 + camUp * 1e-5);
#endif
  vec2 border = min(gl_FragCoord.xy, size - gl_FragCoord.xy) / size.y;
  frameFade = smoothstep(.012, .20, border.x) * smoothstep(.012, .15, border.y);
  glowFade = frameFade;
#ifdef POOL_OVAL
  vec2 off = gl_FragCoord.xy / size - POOL_OVAL;
  float outward = length(off / vec2(POOL_REACH.x, off.y > 0. ? POOL_REACH.y : POOL_REACH.z));
  frameFade = smoothstep(1., POOL_FULL, outward);
  glowFade = smoothstep(1., .58, outward);
#endif
  vec4 albedo = vec4(0), normal = vec4(0);
  vec3 c = radiance(ro, rd, albedo, normal);
  if (any(isnan(c)) || any(isinf(c))) c = vec3(0);
  // One lucky ray must not leave a bright dot.
  c *= min(1., 6. / max(maxOf(c), 1e-4));
  outColor = vec4(c, luma(c) * luma(c));
  if (any(isnan(albedo)) || any(isnan(normal)) || any(isinf(normal))) { albedo = vec4(.02, .02, .02, 1.); normal = vec4(0, 0, 1, 1); }
  outAlbedo = albedo;
  outNormal = normal;
}
