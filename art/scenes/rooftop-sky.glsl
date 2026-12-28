// The sky over old Sana'a a little after sunset. y is up, the camera of the
// stage looks along -z, and the sun went down behind the city, to the left.
#ifndef WEST
#define WEST normalize(vec2(-.50, -1.))
#endif
vec3 skyAt(vec3 d) {
  float up = max(d.y, 0.), flat_ = length(d.xz) + 1e-4;
  float west = dot(d.xz / flat_, WEST);           // 1 toward the sunset, -1 away
  float near = pow(.5 + .5 * west, 3.);
  vec3 c = mix(vec3(.044, .112, .262), vec3(.009, .025, .076), smoothstep(.0, .55, up));
  c = mix(c, vec3(.040, .056, .118), (1. - smoothstep(0., .35, up)) * (1. - near) * .85);
  // The last light: a rose veil, and under it a narrow warm band.
  c = mix(c, vec3(.44, .215, .165), .56 * near * exp(-pow(up / .074, 1.4)));
  c = mix(c, vec3(1.15, .46, .125), .95 * pow(near, 1.6) * exp(-pow(up / .056, 1.3)));
  return c;
}
