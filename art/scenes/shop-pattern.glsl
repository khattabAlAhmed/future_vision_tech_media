// The shop's pattern: an almond is where two circles overlap.
float vesica(vec2 p, float l, float w) { float R = (l * l + w * w) / (2. * w), o = R - w; return max(length(p - vec2(0, o)), length(p + vec2(0, o))) - R; }
vec3 pattern(vec2 p, vec3 ground, vec3 a, vec3 b, vec3 c) {
  vec2 q = fract(p) - .5; float t = atan(q.y, q.x) - PI / 8., s = floor(t / (PI / 4.) + .5);
  vec2 f = turn(q, -(s * PI / 4. + PI / 8.));
  float d = vesica(f - vec2(.58 * .36, 0.), .42 * .36, .165 * .36);
  vec3 k = mix(mod(s, 2.) == 0. ? a : b, ground, smoothstep(-.004, .004, d));
  vec2 g = fract(p + .5) - .5; g = abs(g); if (g.y > g.x) g = g.yx;
  float e = vesica(g - vec2(.126, 0.), .09, .033);
  return mix(c, k, smoothstep(-.004, .004, e));
}
