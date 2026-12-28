// The tracer for the shop's pictures (scenes/shop.glsl): a table, a wall, soft
// lamps of real size, glass and liquid that bend light, metal, and a lens with
// an opening. One loop that asks field() in one place, like trace.glsl.
// The scene gives shapes(p), material(id, p, n), camera(), LAMPS and
// Lamp lampNo(i), vec3 room(d) (what stands round the table), BOX_MIN, BOX_MAX.
// It may define FLOOR_Y, WALL_Z (flat, endless), BEND (vec3 bend(id, p, n)),
// SYRUP (what the liquid drinks per unit), GOBO (vec3 gobo(i, p, d)).

uniform vec2 size;
uniform uint frame;
uniform int mode;
uniform float exposure;
layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outAlbedo;
layout(location = 2) out vec4 outNormal;

#ifndef STEPS
#define STEPS 900
#endif
#ifndef BOUNCES
#define BOUNCES 3
#endif
#ifndef FEEL_EPS
#define FEEL_EPS .0006
#endif
#ifndef HIT_GROW
#define HIT_GROW .00006
#endif
#ifndef FIREFLY
#define FIREFLY 9.
#endif
#ifndef SYRUP
#define SYRUP vec3(.3, 1.6, 7.)
#endif
#ifndef LIQ_IOR
#define LIQ_IOR 1.42
#endif
#define AIR 0
#define INGLASS 1
#define INLIQ 2

void field(vec3 p) {
  solidD = 1e4; glassD = 1e4; liqD = 1e4; solidId = 0; glassId = 0;
  shapes(p);
}
vec2 span(vec3 ro, vec3 rd) {
  vec3 k = 1. / rd, a = (BOX_MIN - ro) * k, b = (BOX_MAX - ro) * k;
  vec3 lo = min(a, b), hi = max(a, b);
  return vec2(max(max(lo.x, max(lo.y, lo.z)), 0.), min(hi.x, min(hi.y, hi.z)));
}
float ior(int m) { return m == INGLASS ? 1.5 : m == INLIQ ? LIQ_IOR : 1.; }

// The panels a polished ray runs into before `far`.
vec3 panelsSeen(vec3 ro, vec3 rd, float far) {
  vec3 c = vec3(0);
  for (int i = 0; i < LAMPS; i++) {
    Lamp l = lampNo(i);
    if (l.ball > 0.) continue;
    vec3 n = normalize(cross(l.v, l.u));
    float f = dot(rd, n);
    if (abs(f) < 1e-3) continue;
    float t = dot(l.at - ro, n) / f;
    if (t <= 0. || t > far) continue;
    vec3 q = ro + rd * t - l.at;
    vec2 s = abs(vec2(dot(q, l.u) / dot(l.u, l.u), dot(q, l.v) / dot(l.v, l.v)));
    vec2 e = smoothstep(vec2(1.), vec2(.86), s);
    vec3 k = l.color * e.x * e.y;
#ifdef PANEL_FACE
    k *= panelFace(i, vec2(dot(q, l.u) / dot(l.u, l.u), dot(q, l.v) / dot(l.v, l.v)));
#endif
    c += k;
  }
  return c;
}

#define START 0
#define MARCH 1
#define FEEL 2
#define SHADE 3
#define ASK 4

vec3 radiance(vec3 ro, vec3 rd, inout vec4 albedo, inout vec4 normal) {
  vec3 sum = vec3(0), left = vec3(1);
  int medium = AIR, beyond = AIR, askIn = AIR;
  bool direct = true, shiny = false, noted = false, ends = false;
  int bounces = 0, turns = 0, state = START, look_ = 0, id = -1, plane = -1;
  float path = 0., t = 0., end = 0., tPlane = 1e5;
  vec3 p = ro, n = vec3(0), askFrom = ro, askDir = vec3(0, 1, 0), askLight = vec3(0), pass = vec3(1);

  for (int i = 0; i < STEPS; i++) {
    if (state == START) {
      tPlane = 1e5; plane = -1;
      if (medium == AIR) {
#ifdef FLOOR_Y
        if (rd.y < 0. && ro.y > FLOOR_Y) { tPlane = (FLOOR_Y - ro.y) / rd.y; plane = FLOOR_ID; }
#endif
#ifdef WALL_Z
        if (rd.z < 0. && ro.z > WALL_Z) { float w = (WALL_Z - ro.z) / rd.z; if (w < tPlane) { tPlane = w; plane = WALL_ID; } }
#endif
      }
      vec2 s = medium == AIR ? span(ro, rd) : vec2(0., 20.);
      t = s.x; end = min(s.y, tPlane); state = MARCH;
    }
    bool over = state != FEEL && t >= end;
    vec3 e = 2. * vec3(((look_ + 3) >> 1) & 1, (look_ >> 1) & 1, look_ & 1) - 1.;
    vec3 q = state == MARCH ? ro + rd * t : state == FEEL ? (look_ < 4 ? p + e * FEEL_EPS : p + rd * .005) : askFrom + askDir * t;
    if (!over) field(q);
    int m = state == ASK ? askIn : medium;
    float clear_ = m == AIR ? min(glassD, liqD) : m == INGLASS ? -glassD : -liqD;
    float d = min(solidD, clear_);

    if (state == MARCH) {
      if (over) { id = plane; t = plane == -1 ? 1e4 : tPlane; p = ro + rd * t; n = plane == FLOOR_ID ? vec3(0, 1, 0) : vec3(0, 0, 1); state = SHADE; }
      else if (d < .0004 + HIT_GROW * t) {
        id = solidD <= clear_ ? solidId : -2;
        p = q; n = vec3(0); look_ = 0; state = FEEL;
      } else t += d;
      if (state == SHADE || state == FEEL) {
        if (mode == 1) return vec3(id >= 0 ? 1. : 0.);
        if (medium == INLIQ) left *= exp(-SYRUP * min(t, 8.));
        path += min(t, 1e3);
      }
    } else if (state == FEEL) {
      if (look_ < 4) n += e * d;
      if (++look_ == 4) {
        n = dot(n, n) > 1e-16 ? normalize(n) : -rd;
        if (id >= 0) state = SHADE;
      } else if (look_ == 5) {
        beyond = liqD < 0. ? INLIQ : glassD < 0. ? INGLASS : AIR;
        state = SHADE;
      }
    } else {
      bool done = over;
      if (!over && solidD < .0004) { pass = vec3(0); done = true; }
      else if (!over && clear_ < .0006) {
        if (askIn == INGLASS || glassD < .0008) pass *= sqrt(material(glassId, q, askDir).color) * .95;
        askIn = liqD < .0008 && askIn != INLIQ ? INLIQ : glassD < .0008 && askIn != INGLASS ? INGLASS : AIR;
        t += .006;
      } else {
        if (askIn == INLIQ) pass *= exp(-SYRUP * d * .55);
        t += d;
        if (maxOf(pass) < .003) { pass = vec3(0); done = true; }
      }
      if (done) {
        sum += askLight * pass;
        if (ends) break;
        state = START;
      }
    }
    if (state != SHADE) continue;

    vec2 r1 = rand2(), r2 = rand2(), r3 = rand2(), r4 = rand2();
    vec3 next = rd;
    ends = false; askLight = vec3(0); askIn = medium;
    if (shiny) sum += left * panelsSeen(ro, rd, t);

    if (id == -1) {
      sum += left * (direct ? backdrop(rd) : room(rd));
      if (!noted) { albedo += vec4(1); normal += vec4(0, 0, 1, 40.); }
      break;
    }
    if (id == -2) {
      if (beyond == medium) {
        ro = p + rd * .005; if (++turns > 40) break;
        state = START; continue;
      }
      vec3 tint = vec3(1);
      if (medium == INGLASS || beyond == INGLASS) tint = sqrt(material(glassId, p, n).color);
      float ea = ior(medium), eb = ior(beyond), c = clamp(dot(n, -rd), 0., 1.);
      vec3 through = refract(rd, n, ea / eb);
      bool total = dot(through, through) < .1;
      float ct = total ? 0. : abs(dot(through, n));
      float rs = (ea * c - eb * ct) / (ea * c + eb * ct), rp = (ea * ct - eb * c) / (ea * ct + eb * c);
      float f = total ? 1. : .5 * (rs * rs + rp * rp);
      float pick = total ? 1. : turns < 2 && f > .002 ? clamp(f, .22, .8) : f;
      if (r1.x < pick) {
        left *= f / max(pick, 1e-4);
        next = reflect(rd, n); ro = p + n * .0016;
        if (medium == AIR) { direct = false; }
      } else {
        left *= (1. - f) / (1. - pick) * tint;
        next = through; ro = p - n * .0028; medium = beyond; if (medium == INLIQ) wet = true;
      }
      shiny = direct || bounces < 1;
#ifndef CAMERA_SEES_PANELS
      if (direct && medium == AIR) shiny = false;
#endif
    } else {
#ifdef BEND
      n = normalize(bend(id, p, n));
      if (dot(n, rd) > -.02) n = normalize(n - rd * (dot(n, rd) + .02));
#endif
      firstLook = direct;
      Mat a = material(id, p, n);
      if (direct || shiny) sum += left * a.glow;
      if (!noted && direct) { albedo += vec4(max(a.color, vec3(.02)), 1); normal += vec4(n, path); noted = true; }
      direct = false;
      ro = p + n * .0020;
      float alpha = max(a.rough * a.rough, .002);
      if (a.kind == KIND_METAL) {
        vec3 h = ggxHalf(-rd, n, alpha, r2);
        left *= a.color + (1. - a.color) * pow(1. - clamp(dot(-rd, h), 0., 1.), 5.);
        next = reflect(rd, h);
        float away = dot(next, n);
        if (away <= 0.) break;
        left *= smithG1(away, alpha);
        shiny = bounces < 1;
      } else {
        float c = clamp(dot(n, -rd), 0., 1.);
        float f = bounces > 0 || a.coat <= 0. ? 0. : fresnel(c, a.coat) * (1. - .6 * a.rough) * smoothstep(0., .02, a.coat);
        float pick = f <= 0. ? 0. : clamp(f / (f + luma(a.color) * (1. - f)), .14, .75);
        if (r1.x < pick) {
          vec3 h = ggxHalf(-rd, n, alpha, r2);
          left *= f / pick;
          next = reflect(rd, h);
          float away = dot(next, n);
          if (away <= 0.) break;
          left *= smithG1(away, alpha);
          shiny = true;
        } else {
          left *= a.color * (1. - f) / (1. - pick);
          bounces++;
          ends = bounces > BOUNCES;
          next = cosineDir(n, r2);
          shiny = false;
          // One point of one lamp.
          int k = min(int(r4.x * float(LAMPS)), LAMPS - 1);
          Lamp l = lampNo(k);
          vec3 to, face; float area;
          vec2 s = r3 * 2. - 1.;
          if (l.ball > 0.) {
            float a2 = PI * s.x; vec3 w = vec3(sqrt(1. - s.y * s.y) * vec2(cos(a2), sin(a2)), s.y);
            face = dot(w, ro - l.at) < 0. ? -w : w; to = l.at + face * l.ball; area = 2. * PI * l.ball * l.ball;
          } else {
            to = l.at + l.u * s.x + l.v * s.y; face = normalize(cross(l.v, l.u)); area = 4. * length(l.u) * length(l.v);
            if (dot(face, ro - l.at) < 0.) face = -face;
#ifdef PANEL_FACE
            l.color *= panelFace(k, s);
#endif
          }
          vec3 way = to - ro; float far2 = dot(way, way), far = sqrt(far2);
          askDir = way / far;
          float cosA = dot(n, askDir), cosB = dot(face, -askDir);
          if (cosA > 0. && cosB > 0.) {
            askLight = left * l.color * (float(LAMPS) * area * cosA * cosB / (PI * max(far2, .02)));
#ifdef GOBO
            askLight *= gobo(k, ro, askDir);
#endif
            if (maxOf(askLight) > 1e-5) {
              askFrom = ro; pass = vec3(1);
              vec2 sp = medium == AIR ? span(askFrom, askDir) : vec2(0., 20.);
              t = medium == AIR ? max(sp.x, .001) : .001; end = min(sp.y, l.ball > 0. ? far - l.ball * .2 : far - .002);
            }
          }
        }
      }
    }
    if (++turns >= 24) ends = true;
    if (turns > 4 && !ends) {
      float keep = clamp(maxOf(left) * 1.3, .05, 1.);
      ends = r1.y > keep; left /= keep;
    }
    rd = next;
    state = START;
    if (maxOf(askLight) > 1e-5) state = ASK;
    else if (ends) break;
  }
  return sum;
}

void main() {
  uvec2 px = uvec2(gl_FragCoord.xy);
  pixelSeed = mixBits(px.x + mixBits(px.y + 1u));
  sampleIndex = frame;
  sampleDim = 0u;
  camera();
  vec2 r = rand2() * 2. - 1.;
  r = sign(r) * (1. - sqrt(1. - abs(r))) * .75;
  vec2 uv = (gl_FragCoord.xy + r - .5 * size) / size.y + camShift;
  vec3 far = (camF + (camR * uv.x + camU * uv.y) / camLens) * camFocus;
  vec2 l = rand2(); float k = 6.2831853 * l.x, s = sqrt(l.y) * camOpen;
  vec3 off = camR * cos(k) * s + camU * sin(k) * s;
  vec4 albedo = vec4(0), normal = vec4(0);
  vec3 c = radiance(camPos + off, normalize(far - off), albedo, normal);
  if (any(isnan(c)) || any(isinf(c))) c = vec3(0);
  c *= min(1., FIREFLY / max(maxOf(c), 1e-4));
  outColor = vec4(c, luma(c) * luma(c));
  if (any(isnan(albedo)) || any(isnan(normal)) || any(isinf(normal))) { albedo = vec4(.02, .02, .02, 1.); normal = vec4(0, 0, 1, 1); }
  if (albedo.w == 0.) { albedo = vec4(1); normal = vec4(0, 0, .3, 1.); }
  outAlbedo = albedo;
  outNormal = normal;
}
