// The tracer for the ledge. Like trace.glsl it follows light backwards in one
// loop that asks field() in one place, but this scene fills its frame, the
// tea is a real cloud of milk that light wanders through, and the camera has a
// lens of real size. The scene gives:
//   void field(p)  fills glassD, teaD and solidD: how far each of them is
//   Mat material(id, p, n), and vec3 lean(id, p, n) for hammer marks
//   void shoot(...) the ray of one point of the picture and of the lens
//   BOX_MIN, BOX_MAX, and the lamp:
//   FILM_LAMP      1 draws only the film lamp's light, 0 only the dusk's
//   lampPos        where it hangs; it always faces LAMP_AT

uniform vec2 size;
uniform uint frame;
uniform int mode;
uniform float exposure;
layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outAlbedo;
layout(location = 2) out vec4 outNormal;

#ifndef STEPS
#define STEPS 1100
#endif
#ifndef TEA_DENSITY
#define TEA_DENSITY 11.
#endif
#ifndef TEA_BODY
// Milky tea: caramel where light falls on it, amber where light comes through.
#if FILM_LAMP
#define TEA_BODY mix(vec3(.822, .682, .545), vec3(.800, .545, .305), smoothstep(25., 100., abs(float(LAMP_DEG))))
#else
#define TEA_BODY vec3(.800, .545, .305)
#endif
#endif
#ifndef TEA_LOW
#define TEA_LOW vec3(.955, .90, .82)
#endif
#define FOAM_BODY vec3(.950, .848, .710)
#ifndef LAMP_R
#define LAMP_R 4.6
#endif
#ifndef LAMP_L
#define LAMP_L 46.
#endif
#ifndef PLATE_SHIFT
#define PLATE_SHIFT vec2(0.)
#endif
#ifndef LAMP_AT
#define LAMP_AT vec3(0., .5, 0.)
#endif
#ifndef CAUSTIC_AT
#define CAUSTIC_AT vec3(0., .48, 0.)
#endif
#ifndef DUSK
#define DUSK 0.
#endif

#define TEA_ID 100

// A soft round: bright in the middle, nothing at the rim.
float lampShape(float r2) { float k = max(1. - r2, 0.); return k * k; }
vec3 lampSeen(vec3 ro, vec3 rd) {
  vec3 n = normalize(LAMP_AT - lampPos);
  float f = dot(rd, n);
  if (f >= -.02) return vec3(0);
  float t = dot(lampPos - ro, n) / f;
  if (t <= 0.) return vec3(0);
  vec3 q = ro + rd * t - lampPos;
  return vec3(LAMP_L) * lampShape(dot(q, q) / (LAMP_R * LAMP_R));
}

// What a ray finds when it leaves the ledge.
vec3 around(vec3 d, float rough) {
#if FILM_LAMP
  return vec3(0);
#else
  vec3 c = skyAt(d);
  if (d.y < 0.) c = mix(skyAt(normalize(vec3(d.x, .02, d.z))) * .35, vec3(.022, .018, .017), smoothstep(0., -.35, d.y));
  // Behind the camera: the dark wall of the stair house on our own roof.
  float el = d.y / max(length(d.xz), .05);
  c = mix(c, vec3(.046, .029, .019) * (1. - .5 * smoothstep(.2, .9, el)), .88 * smoothstep(.10, .40, d.z) * smoothstep(1.05, .80, el) * step(0., d.y));
  // What brass mirrors from over our heads: the dark reed roof of the terrace.
  if (rough < 3.5) c = mix(c, vec3(.036, .024, .016), .80 * smoothstep(-.45, .10, d.z) * smoothstep(.1, .5, d.y));
  if (d.z < -.15) {
    vec2 s = d.xy / -d.z + PLATE_SHIFT, uv = (s - CITY_FROM) / (CITY_TO - CITY_FROM);
    vec2 in_ = smoothstep(vec2(0.), vec2(.08), uv) * smoothstep(vec2(1.), vec2(.90), uv);
    c = mix(c, textureLod(city, uv, rough).rgb, in_.x * in_.y);
  }
  return c;
#endif
}

vec2 span(vec3 ro, vec3 rd) {
  vec3 k = 1. / rd, a = (BOX_MIN - ro) * k, b = (BOX_MAX - ro) * k;
  vec3 lo = min(a, b), hi = max(a, b);
  return vec2(max(max(lo.x, max(lo.y, lo.z)), 0.), min(hi.x, min(hi.y, hi.z)));
}

float ior(int m) { return m == INGLASS ? 1.52 : m == INTEA ? 1.345 : 1.; }

#define START 0
#define MARCH 1
#define FEEL 2     // which way the surface faces (four looks), and what lies beyond (a fifth)
#define SHADE 3
#define ASK 4

vec3 radiance(vec3 ro, vec3 rd, inout vec4 albedo, inout vec4 normal, out float cover) {
  vec3 sum = vec3(0), left = vec3(1);
  int medium = AIR, beyond = AIR, askIn = AIR;
  bool direct = true, noted = false, seesLamp = false, fromTea = false, touched = false;
  int bounces = 0, turns = 0, wander = 0;
  float path = 0., rough = 0., free_ = 1e5;
  cover = 1.;

  int state = START, look_ = 0, id = -1;
  float t = 0., end = 0.;
  vec3 p = ro, n = vec3(0), askFrom = ro, askDir = vec3(0, 1, 0), askLight = vec3(0);
  float askFar = 0., pass = 1.;
  bool ends = false, askThrough = false;

  for (int i = 0; i < STEPS; i++) {
    if (state == START) {
      vec2 s = medium == AIR ? span(ro, rd) : vec2(0., 20.);
      t = s.x; end = s.y;
      if (medium == INTEA) free_ = -log(max(1. - rand2().x, 1e-5)) / TEA_DENSITY;
      state = MARCH;
    }
    bool over = state != FEEL && t >= end;
    vec3 e = 2. * vec3(((look_ + 3) >> 1) & 1, (look_ >> 1) & 1, look_ & 1) - 1.;
    vec3 q = state == MARCH ? ro + rd * t : state == FEEL ? (look_ < 4 ? p + e * FEEL_EPS : p + rd * .006) : askFrom + askDir * t;
    inside = state == ASK ? askIn : medium;
    if (!over) field(q);
    int m = inside;
    float d = m == AIR ? min(solidD, min(glassD, teaD)) : m == INGLASS ? -glassD : -teaD;

    if (state == MARCH) {
      if (over) { id = -1; state = SHADE; }
      else if (medium == INTEA && free_ <= max(min(d, teaStep), .0015) * teaThick) {
        // Met a drop of milk before the wall.
        free_ /= teaThick;
        p = q + rd * free_;
        t += free_;
        id = TEA_ID; state = SHADE;
      } else if (d < .0004 + .00006 * t) {
        id = m == AIR && solidD <= min(glassD, teaD) ? solidId : -2;
        p = q; n = vec3(0); look_ = 0; state = FEEL;
      } else { if (m == INTEA) d = min(d, teaStep); t += d; free_ -= d * teaThick; }
    } else if (state == FEEL) {
      if (look_ < 4) n += e * d;
      if (++look_ == 4) {
        n = dot(n, n) > 1e-16 ? normalize(n) : -rd;
        if (id >= 0) {
          n = normalize(lean(id, p, n));
          if (dot(n, rd) > -.02) n = normalize(n - rd * (dot(n, rd) + .02));
          state = SHADE;
        }
      } else if (look_ == 5) {
        beyond = teaD < 0. ? INTEA : glassD < 0. ? INGLASS : AIR;
        state = SHADE;
      }
    } else {
      bool done = over;
      if (!over && m == AIR && solidD < .0006) { pass = 0.; done = true; }
      else if (!over && (askIn == AIR ? min(glassD, teaD) : d) < .0007) {
        // At a wall of the glass. Only light on its way out of the tea may pass.
        if (!askThrough) { pass = 0.; done = true; }
        else {
          askIn = teaD < .0007 && askIn != INTEA ? INTEA : glassD < .0007 && askIn != INGLASS ? INGLASS : AIR;
          pass *= .97;
          t += .004;
        }
      } else {
        if (askIn == INTEA) { d = min(d, teaStep); pass *= exp(-TEA_DENSITY * d * teaThick); }
        t += d;
        if (pass < .003) { pass = 0.; done = true; }
      }
      if (done) {
        sum += askLight * pass;
        if (ends) break;
        state = START;
      }
    }
    if (state != SHADE) continue;

    path += t;
    vec2 r1 = rand2(), r2 = rand2(), r3 = rand2();
    vec3 next = rd;
    ends = false; askLight = vec3(0); askIn = medium; askThrough = false;
    bool wantsLamp = false;
    vec3 body = vec3(0), before = left;
    float gloss = 0., alpha = 1.;

    if (id == -1) {
      if (!touched) { cover = 0.; break; }
#if FILM_LAMP
      if (seesLamp) sum += left * lampSeen(ro, rd);
#else
      sum += left * around(rd, rough);
#endif
      break;
    }
    touched = true;
    if (id == TEA_ID) {
      left *= mix(TEA_BODY * mix(TEA_LOW, vec3(1), teaUp), FOAM_BODY, foam);
      wander++;
      fromTea = true; seesLamp = false; direct = false;
      float z = 1. - 2. * r1.x, s = sqrt(max(1. - z * z, 0.));
      next = vec3(s * cos(6.2831853 * r1.y), s * sin(6.2831853 * r1.y), z);
      ro = p;
      wantsLamp = true; askThrough = true;
      rough = 5.;
      if (wander > 60) ends = true;
    } else if (id == -2) {
      // A wall of the glass, or the tea's own surface.
      if (beyond == medium) {
        // Only grazed it: go on.
        ro = p + rd * .006; turns++;
        if (turns > 60) break;
        state = START; continue;
      }
      float ea = ior(medium), eb = ior(beyond), c = clamp(dot(n, -rd), 0., 1.);
      vec3 through = refract(rd, n, ea / eb);
      bool total = dot(through, through) < .1;
      float ct = total ? 0. : abs(dot(through, n));
      float rs = (ea * c - eb * ct) / (ea * c + eb * ct), rp = (ea * ct - eb * c) / (ea * ct + eb * c);
      float f = total ? 1. : .5 * (rs * rs + rp * rp);
      float pick = total ? 1. : turns < 2 && f > .002 ? clamp(f, .22, .8) : f;
      if (!noted && direct && beyond == INTEA) {
        albedo += vec4(.50, .27, .13, 1); normal += vec4(n, path); noted = true;
      }
      if (r1.x < pick) {
        left *= f / max(pick, 1e-4);
        next = reflect(rd, n); ro = p + n * .0016; direct = false;
      } else {
        left *= (1. - f) / (1. - pick);
        next = through; ro = p - n * .0030; medium = beyond;
      }
      if (!fromTea) seesLamp = true;
      if (medium != INTEA && turns > 0) left *= vec3(.985, .995, .990);
    } else {
      Mat a = material(id, p, n);
      bool first = bounces == 0;
      if (!noted && direct) {
        albedo += vec4(max(a.color, vec3(.02)), 1); normal += vec4(n, path); noted = true;
      }
      sum += left * a.glow;
      direct = false; fromTea = false;
      ro = p + n * .0016;
      alpha = max(a.rough * a.rough, .002);
      if (a.kind == KIND_METAL) {
        vec3 h = ggxHalf(-rd, n, alpha, r2);
        left *= a.color + (1. - a.color) * pow(1. - clamp(dot(-rd, h), 0., 1.), 5.);
        next = reflect(rd, h);
        float away = dot(next, n);
        if (away <= 0.) break;
        left *= smithG1(away, alpha);
        seesLamp = true;
        rough = max(rough, a.rough * 9.);
      } else {
        float f = a.coat <= 0. ? 0. : fresnel(clamp(dot(n, -rd), 0., 1.), a.coat) * (1. - .75 * a.rough);
        body = a.color * (1. - f);
        gloss = a.coat;
        wantsLamp = true;
        if (++bounces > BOUNCES) ends = true;
        rough = 6.;
#if !FILM_LAMP
        // The sky's sheen on the stone: some rays leave as a rough reflection.
        if (first && f > .004) {
          float pick = clamp(f * 2., .12, .5);
          if (r1.x < pick) {
            vec3 h = ggxHalf(-rd, n, alpha, r2);
            next = reflect(rd, h);
            if (dot(next, n) <= 0.) break;
            left *= f / pick;
            rough = 4.;
            rd = next; state = START; turns++; continue;
          }
          left /= 1. - pick;
        }
#endif
        next = cosineDir(n, r2);
        float weight = 1.;
#if FILM_LAMP
        // Light that comes through the glass is found by looking at the glass.
        vec3 to = CAUSTIC_AT - ro;
        float far = length(to), k = .64 / far;
        if (first && far < 5. && far > .5) {
          float cosMax = k < .98 ? sqrt(1. - k * k) : .2, share = .55;
          vec3 axis = to / far;
          if (r1.x < share) {
            float z = 1. - r2.x * (1. - cosMax), s = sqrt(max(1. - z * z, 0.));
            next = basis(axis) * vec3(s * cos(6.2831853 * r2.y), s * sin(6.2831853 * r2.y), z);
          }
          float c = dot(next, n);
          if (c <= 0.) weight = 0.;
          else {
            float into = dot(next, axis) > cosMax ? 1. / (6.2831853 * (1. - cosMax)) : 0.;
            weight = (c / PI) / ((1. - share) * c / PI + share * into);
          }
        }
#endif
        left *= body * weight;
        body *= before;
        seesLamp = false;
        if (maxOf(left) <= 0.) ends = true;
      }
    }

#if FILM_LAMP
    if (wantsLamp) {
      // One point of the lamp, and is it in sight?
      vec3 ln = normalize(LAMP_AT - lampPos);
      float a = 6.2831853 * r3.x, s = sqrt(r3.y) * LAMP_R;
      vec3 to = lampPos + basis(ln) * vec3(cos(a) * s, sin(a) * s, 0.) - ro;
      float d2 = dot(to, to), far = sqrt(d2);
      askDir = to / far;
      float light = LAMP_L * lampShape(r3.y) * PI * LAMP_R * LAMP_R * max(dot(-askDir, ln), 0.) / d2;
      if (id == TEA_ID) askLight = left * light / (4. * PI);
      else {
        float c = dot(n, askDir);
        if (c > 0.) {
          askLight = body / PI * light * c;
          if (gloss > 0. && bounces == 1) {
            vec3 h = normalize(askDir - rd);
            float nh = max(dot(n, h), 0.), a2 = alpha * alpha, b = nh * nh * (a2 - 1.) + 1.;
            float cv = max(dot(n, -rd), .02);
            float g = smithG1(c, alpha) * smithG1(cv, alpha);
            askLight += min(a2 / (PI * b * b) * g * fresnel(max(dot(h, askDir), 0.), gloss) / (4. * cv * c), 40.) * light * c * before;
          }
        }
      }
    }
#endif

    if (++turns >= 80) ends = true;
    if (turns > 5 && !ends) {
      float keep = clamp(maxOf(left) * 1.4, .04, 1.);
      ends = r1.y > keep && id != TEA_ID || (id == TEA_ID && fract(r1.x * 977.13 + r1.y * 331.7) > keep);
      left /= keep;
    }
    rd = next;
    state = START;
    if (maxOf(askLight) > 1e-5) {
      askFrom = ro; pass = 1.;
      vec2 s = span(askFrom, askDir);
      t = askIn == AIR ? max(s.x, .001) : 0.; end = s.y;
      state = ASK;
    } else if (ends) break;
  }
  return sum;
}

void main() {
  uvec2 px = uvec2(gl_FragCoord.xy);
  pixelSeed = mixBits(px.x + mixBits(px.y + 1u + (frame >> 8u) * 7919u));
  sampleIndex = frame & 255u;
  sampleDim = 0u;
  vec2 r = rand2() * 2. - 1.;
  r = sign(r) * (1. - sqrt(1. - abs(r))) * .75;
  vec2 uv = (gl_FragCoord.xy + r - .5 * size) / size.y;
  vec3 ro, rd;
  shoot(uv, rand2(), ro, rd);
  vec4 albedo = vec4(0), normal = vec4(0);
  float cover;
  vec3 c = radiance(ro, rd, albedo, normal, cover);
  if (any(isnan(c)) || any(isinf(c))) c = vec3(0);
  c *= min(1., FIREFLY / max(maxOf(c), 1e-4));
  outColor = vec4(c, luma(c) * luma(c));
  if (any(isnan(albedo)) || any(isnan(normal)) || any(isinf(normal))) { albedo = vec4(.02, .02, .02, 1.); normal = vec4(0, 0, 1, 1); }
  // Glass has no colour of its own, yet it covers the pixel.
  if (albedo.w == 0. && cover > 0.) { albedo = vec4(1, 1, 1, 1); normal = vec4(0, 0, .3, 1.); }
  outAlbedo = albedo;
  outNormal = normal;
}
