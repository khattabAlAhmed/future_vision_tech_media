// The stage of the Photography and video page: the glass, the pot and the
// ledge under one film lamp (FILM_LAMP 1, LAMP_DEG on its rail) or in the dusk
// alone (0), with one of three lenses (LENS, in mm). The city behind is drawn
// by city.glsl; art/film/ joins the two.
#ifndef FILM_LAMP
#define FILM_LAMP 0
#endif
#define CITY_FROM vec2(-1.05, -.40)
#define CITY_TO vec2(1.05, .55)
#define BOUNCES 3
#define FEEL_EPS .0007
#ifndef FIREFLY
#define FIREFLY 14.
#endif
#include "rooftop-set.glsl"

const vec3 BOX_MIN = vec3(-9., -1.5, -1.80);
const vec3 BOX_MAX = vec3(9., 1.50, 1.16);

const vec3 POT_AT = vec3(-1.05, .004, -.62);
const float POT_TURN = 3.8397;  // the spout looks left and a little toward us
mat3 potIn() {
  float c = cos(POT_TURN), s = sin(POT_TURN);
  // Columns: where the world's x, y and z go in the pot's own space.
  return mat3(vec3(c, 0, s), vec3(0, 1, 0), vec3(-s, 0, c));
}

void field(vec3 p) {
  clearTea(); solidD = 1e4; glassD = 1e4; teaD = 1e4; solidId = STONE;
  float near = max(length(p.xz) - .36, p.y - .96);
  if (inside == AIR && near > .12) glassD = near;
  else glassOfTea(p);
  if (inside != AIR) return;
  put(ledge(p), STONE);
  vec3 q = p - POT_AT;
  near = max(length(q.xz) - 1.24, q.y - 1.47);
  if (near > .1) put(near, POT_BRASS);
  else put(pot(potIn() * q), POT_BRASS);
  near = box(p - vec3(.38, .05, .36), vec3(.98, .06, .42), .0);
  if (near > .08) put(near, POD);
  else { put(pods(p), POD); put(seeds(p), SEED); }
}

vec3 lean(int id, vec3 p, vec3 n) { return id == POT_BRASS ? brassLean(potIn(), POT_AT, p, n) : n; }
Mat material(int id, vec3 p, vec3 n) { return setMaterial(id, potIn() * (p - POT_AT), p); }

const float FOCAL = float(LENS) / 20.25;
void shoot(vec2 uv, vec2 r, out vec3 ro, out vec3 rd) {
#if FILM_LAMP
  float a = radians(float(LAMP_DEG));
  lampPos = vec3(16. * sin(a), 6., -16. * cos(a));
#endif
  float far = 2.794 * FOCAL, eye = .85 + .058 * far;
  float horizon = eye / 2.794 - .315;  // above the middle of the frame
  ro = vec3(0., eye, far);
  vec3 to = ro + vec3((uv.x - .0711) / FOCAL, (uv.y - horizon) / FOCAL, -1.) * far;
  float k = 6.2831853 * r.x, s = sqrt(r.y) * .5 * APERTURE;
  ro += vec3(cos(k) * s, sin(k) * s, 0.);
  rd = normalize(to - ro);
}
