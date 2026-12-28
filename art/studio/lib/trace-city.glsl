// The tracer for the city: it walks from plot to plot, and only the house of
// the plot it stands on is asked. Light is the dusk itself, one bounce, the
// lit windows, a warm breath from the streets, and haze.
uniform vec2 size;
uniform uint frame;
uniform int mode;
uniform float exposure;
layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outAlbedo;
layout(location = 2) out vec4 outNormal;

#ifndef HAZE_FAR
#define HAZE_FAR 520.
#endif

#ifndef RIDGE
#define RIDGE 1.
#endif
float ridge(float a, float k) {
  float f = 0., g = .5;
  for (int i = 0; i < 5; i++) { f += g * noise2(vec2(a, k)); a = a * 2.07 + 3.1; g *= .5; }
  return f;
}
vec3 hazeAt(vec3 d) {
  float near = pow(.5 + .5 * dot(normalize(d.xz), WEST), 3.);
  return mix(vec3(.026, .050, .108), vec3(.235, .125, .095), near * .52);
}
// Sky, thin clouds lit from below, and the mountains, for the eye only.
vec3 farAway(vec3 d) {
  float flat_ = length(d.xz), up = d.y / flat_, az = atan(d.x, -d.z) + 3.;
  vec3 c = skyAt(d);
  float near = pow(.5 + .5 * dot(d.xz / flat_, WEST), 3.);
  if (up > 0.) {
    float n = 0., g = .5; vec2 q = vec2(az * 3.2 + up * 5., up * 34. + 1.5 * noise2(vec2(az * 4., up * 9.)));
    for (int i = 0; i < 5; i++) { n += g * noise2(q); q = q * 2.03 + 7.7; g *= .5; }
    float cloud = smoothstep(.50, .78, n) * smoothstep(.015, .07, up) * smoothstep(.62, .12, up);
    vec3 lit = mix(vec3(.060, .092, .170), vec3(1.0, .40, .20), near * exp(-pow(up / .17, 1.3)));
    c = mix(c, lit, cloud * .30);
  }
  vec3 hz = hazeAt(d);
  for (int i = 0; i < 3; i++) {
    float k = float(i), h = mix(.078, .018, k / 2.) + mix(.075, .035, k / 2.) * (ridge(az * (3.4 + 2.2 * k) + 5.3 * k, 1.7 + k * 9.) - .5);
    h *= RIDGE;
    float in_ = smoothstep(.0012, -.0012, up - h);
    vec3 rock = mix(vec3(.036, .046, .078), vec3(.030, .032, .046), k / 2.);
    float veil = mix(.62, .40, k / 2.) + .35 * smoothstep(h, h - .05, up);
    c = mix(c, mix(rock, hz, clamp(veil, 0., .92)), in_);
  }
  return c;
}

#define GLOW_COS .92
House plot; vec2 plotAt; bool empty;
void stand(vec2 c) { plotAt = c; plot = houseOf(c); empty = NO_HOUSE(c) || hash21(c + 5.5) < .07; }

vec3 softSky(vec3 n) {
  float side = max(dot(n, normalize(vec3(WEST.x, .12, WEST.y))), 0.);
  return vec3(.034, .056, .108) * (.55 + .45 * n.y) + vec3(.21, .095, .050) * side;
}

vec3 radiance(vec3 ro, vec3 rd, inout vec4 albedo, inout vec4 normal) {
  vec3 sum = vec3(0), left = vec3(1), p = ro, n = vec3(0);
  float t = 0., haze = 0., eyeFar = 0.;
  int state = 0, look_ = 0, turn = 0;
  vec3 first = rd;
  bool fine = true;
  // Straight to the first plots.
  stand(floor(ro.xz / G));
  for (int i = 0; i < 620; i++) {
    vec3 e = 2. * vec3(((look_ + 3) >> 1) & 1, (look_ >> 1) & 1, look_ & 1) - 1.;
    float eps = .004 + .00022 * (t + eyeFar);
    vec3 q = state == 0 ? ro + rd * t : p + e * eps * 1.6;
    if (state == 0) {
      vec2 c = floor(q.xz / G);
      if (c != plotAt) stand(c);
      if ((rd.y > 0. && q.y > 14.) || t > 1500.) {
        if (turn == 0) { sum += farAway(rd); }
        else sum += left * (skyAt(rd) + GLOW * smoothstep(GLOW_COS, GLOW_COS + .05, dot(rd, GLOW_DIR)));
        break;
      }
    }
    float d = q.y - STREET;
    if (!empty) d = min(d, houseD(q, plot, fine));
    if (state == 0) {
      vec2 out_ = ((plotAt + step(vec2(0.), rd.xz)) * G - q.xz) / rd.xz;
      if (d < eps) { p = q; n = vec3(0); look_ = 0; state = 1; continue; }
      t += min(d, min(out_.x, out_.y) + .012);
      if (turn == 0) fine = t < 330.;
      continue;
    }
    n += e * d;
    if (++look_ < 4) continue;
    n = normalize(n + 1e-9);
    if (dot(n, rd) > 0.) n = normalize(n - rd * (dot(n, rd) + .02));
    Skin s;
    float up = p.y - STREET;
    float street = noise2(p.xz * .21 + 3.) * noise2(p.xz * .06 + 9.);
    vec3 breath = vec3(1., .44, .15) * .95 * street * exp(-up / 3.6);
    if (up < .6) { s.color = vec3(.12, .095, .075); s.glow = vec3(1., .5, .2) * .10 * street; }
    else s = skinOf(p, n, plot, turn == 0 ? t : 60.);
    if (turn == 0) {
      eyeFar = t;
      albedo += vec4(max(s.color, vec3(.02)), 1.); normal += vec4(n, t);
      float thick = t / HAZE_FAR * (1. + .6 * exp(-up / 7.));
      haze = exp(-thick);
      sum += (1. - haze) * hazeAt(rd);
      left *= haze;
      sum += left * (s.glow + s.color * breath);
      left *= s.color;
      ro = p + n * (.01 + eps);
      // Some looks go to the sky's bright end, for they matter most.
      vec2 r = rand2(), pickOne = rand2(); float share = .34;
      if (pickOne.x < share) {
        float z = 1. - r.x * (1. - GLOW_COS), s2 = sqrt(max(1. - z * z, 0.));
        rd = basis(GLOW_DIR) * vec3(s2 * cos(6.2831853 * r.y), s2 * sin(6.2831853 * r.y), z);
      } else rd = cosineDir(n, r);
      float c = dot(rd, n);
      if (c <= 0.) break;
      float into = dot(rd, GLOW_DIR) > GLOW_COS ? 1. / (6.2831853 * (1. - GLOW_COS)) : 0.;
      left *= (c / PI) / ((1. - share) * c / PI + share * into);
      t = 0.; state = 0; turn = 1; fine = eyeFar < 120.;
      stand(floor(ro.xz / G));
    } else {
      sum += left * (min(s.glow, vec3(1.4)) + s.color * (softSky(n) * .75 + breath));
      break;
    }
  }
  return sum;
}

void main() {
  uvec2 px = uvec2(gl_FragCoord.xy);
  pixelSeed = mixBits(px.x + mixBits(px.y + 1u));
  sampleIndex = frame & 255u; sampleDim = 0u;
  vec2 r = rand2() * 2. - 1.;
  r = sign(r) * (1. - sqrt(1. - abs(r))) * .75;
  vec2 at = gl_FragCoord.xy + r;
  vec3 ro, rd;
  shoot(at / size, (at - .5 * size) / size.y, ro, rd);
  vec4 albedo = vec4(0), normal = vec4(0);
  vec3 c = radiance(ro, rd, albedo, normal);
  if (any(isnan(c)) || any(isinf(c))) c = vec3(0);
  outColor = vec4(c, luma(c) * luma(c));
  if (any(isnan(albedo)) || any(isnan(normal)) || any(isinf(normal))) { albedo = vec4(.02, .02, .02, 1.); normal = vec4(0, 0, 1, 1); }
  outAlbedo = albedo; outNormal = normal;
}
