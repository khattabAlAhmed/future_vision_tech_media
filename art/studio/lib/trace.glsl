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

#define FLOOR_ID -2
#define WALL_ID -3
#ifndef DEPTH
#define DEPTH 12
#endif
#ifndef BOUNCES
#define BOUNCES 3
#endif
// The most looks at the scene one ray may take, all bounces together.
#ifndef STEPS
#define STEPS 900
#endif

// The pool also dies away before the picture's border, so the outermost pixels
// are always the page colour. Set for each pixel in main().
float frameFade = 1.;
float poolAt(vec3 p) {
  vec3 d = p - POOL.xyz;
  float r = max(0., 1. - dot(d, d) / (POOL.w * POOL.w));
  return r * r * frameFade;
}
// The floor (and the wall): exactly the page colour, plus the pool of light,
// minus the light the object takes away.
vec3 groundAt(vec3 p, vec3 light) {
  float k = poolAt(p);
  vec3 g = GROUND / exposure;
#ifdef LIGHT
  // Paper cannot get brighter than the page, so light shows as its shadow.
#ifdef WINDOW_LIGHT
  float lit = maxOf(light);
  return g * (1. - .75 * k * lit * (1. - light / max(lit, 1e-3)));
#else
  return g * (1. - POOL_SHADE * min(1., 1.4 * k) * (1. - light));
#endif
#else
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

  int state = START, after = START, look_ = 0, id = -1, plane = -1;
  float t = 0., end = 0., tPlane = 1e5, askSide = 1.;
  vec3 p = ro, n = vec3(0), askFrom = ro, askDir = keyDir, light = vec3(1), askLight = vec3(0);
  bool askGround = false, ends = false;

  for (int i = 0; i < STEPS; i++) {
    if (state == START) {
      tPlane = 1e5; plane = -1;
      if (side > 0. && rd.y < 0. && ro.y > 0.) { tPlane = -ro.y / rd.y; plane = FLOOR_ID; }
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
      } else if (d < .0004 + .00005 * t) {
        id = solidD <= g ? solidId : glassId;
        n = vec3(0);
        look_ = 0;
        state = NORMAL;
      } else t += d;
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
#ifdef BEAM
        if (turns == 0) {
          // Dust in the air shows the light: one point along the first stretch.
          vec2 r = rand2();
          float far = min(t, 14.);
          askFrom = ro + rd * r.x * far;
          askDir = coneDir(keyDir, KEY_SOFT, rand2());
          askLight = BEAM * far * KEY_COLOR * poolAt(askFrom);
          askGround = false; askSide = 1.; ends = false;
          light = vec3(1);
          after = state;
          state = ASK;
          vec2 s = span(askFrom, askDir);
          t = max(s.x, .002); end = s.y;
#ifdef WALL_Z
          if (askDir.z < 0. && !wallHole((askFrom + askDir * ((WALL_Z - askFrom.z) / askDir.z)).xy)) { light = vec3(0); end = 0.; }
#endif
        }
#endif
      }
    } else if (state == NORMAL) {
      n += e * d;
      if (++look_ == 4) { n = normalize(n); state = SHADE; }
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
      } else t += d;
      if (done) {
        sum += askLight * (askGround ? groundAt(p, light) : light);
        if (ends) break;
        state = after;
      }
    }

    if (state != SHADE) continue;

    // Arrived: what is here, what does it answer, and where to next.
    vec2 r1 = rand2(), r2 = rand2(), r3 = rand2();
    vec3 next = rd;
    float lens = 0.;
    ends = false; askGround = false;
    askLight = vec3(0); askDir = keyDir; askSide = side;

    if (id == -1) {
      if (direct) {
        sum += left * GROUND / exposure;
        if (!noted) albedo += vec4(1);
      } else sum += left * (ambient(rd) + (shiny ? lamps(rd) : vec3(0)));
      break;
    } else if (id <= FLOOR_ID) {
      n = id == FLOOR_ID ? vec3(0, 1, 0) : vec3(0, 0, 1);
      ro = p + n * .0015;
      askGround = true;
      askLight = left;
      ends = !direct;
      if (direct) {
        lens = KEY_SOFT;
        if (!noted) { albedo += vec4(1); normal += vec4(n, path); noted = true; }
        // Half the rays look for the soft reflection, half for open sky.
        // Where either meets nothing, the ground stays as it is.
        float k = poolAt(p);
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
          inGlass = -log(max(m.color, vec3(.004)));
        }
      } else {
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
      end = s.y;
#ifdef WALL_Z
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
  vec3 rd = normalize(camForward * camLens + camRight * uv.x + camUp * uv.y);
  vec2 border = min(gl_FragCoord.xy, size - gl_FragCoord.xy) / size.y;
  frameFade = smoothstep(.012, .20, border.x) * smoothstep(.012, .15, border.y);
  vec4 albedo = vec4(0), normal = vec4(0);
  vec3 c = radiance(camPos, rd, albedo, normal);
  if (any(isnan(c)) || any(isinf(c))) c = vec3(0);
  // One lucky ray must not leave a bright dot.
  c *= min(1., 6. / max(maxOf(c), 1e-4));
  outColor = vec4(c, luma(c) * luma(c));
  outAlbedo = albedo;
  outNormal = normal;
}
