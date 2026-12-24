// Seen: a plaster room. White gypsum, coloured glass, coral, and light you
// can see (define BEAM in the scene to show it in the air).

#ifdef LIGHT
#define GROUND PAPER
#define KEY_COLOR (vec3(1., .955, .88) * 1.15)
#define RIM_COLOR (vec3(1., .72, .60) * .30)
#define POOL_LIGHT vec3(0)
#define POOL_SHADE .70
#define AO_SHADE .45
#define FLOOR_COAT .03
#else
#define GROUND INK_950
#define KEY_COLOR (vec3(1., .94, .85) * 2.6)
#define RIM_COLOR (vec3(1., .60, .46) * .8)
#define POOL_LIGHT (hex(0x7C8F89) * .55)
#define POOL_SHADE 1.
#define AO_SHADE .80
#define FLOOR_COAT .06
#endif
#define FLOOR_ROUGH .30

vec3 ambient(vec3 d) {
  float up = .5 + .5 * d.y;
#ifdef LIGHT
  return mix(vec3(.60, .585, .56), vec3(.96, .95, .93), up);
#else
  // A cool room with a warm breath from the lit side.
  return mix(vec3(.022, .040, .044), vec3(.100, .175, .185), up)
       + vec3(.20, .12, .07) * pow(max(dot(d, keyDir), 0.), 4.);
#endif
}
vec3 lamps(vec3 d) {
#ifdef LIGHT
  float k = .6;
#else
  float k = 1.;
#endif
  vec3 c = vec3(1., .95, .87) * 4.4 * lamp(d, keyDir, vec2(.6, .5), .4);
  c += vec3(1., .46, .32) * 2.4 * lamp(d, rimDir, vec2(.35, .6), .35);
  c += vec3(1., .93, .84) * 1.1 * lamp(d, onScreen(vec3(-.2, 1., -.3)), vec2(1.4, .14), .15);
  return c * k;
}

// Ready made materials. `glassTone` picks a window colour by number.
#define PLASTER solid(hex(0xF2EEE6), .85, .0)
#define PLASTER_SMOOTH solid(hex(0xF7F4EE), .55, .03)
#define CORAL_ENAMEL solid(CORAL * .95, .24, .05)
#define AMBER_ENAMEL Mat(KIND_SOLID, hex(0xF29A2E), .20, .05, hex(0xF27A1E) * .10)
#define TEAL_ENAMEL solid(TEAL * 1.25, .30, .045)
#define TURQUOISE_ENAMEL solid(TURQUOISE * .92, .26, .045)
#define BRASS metal(hex(0xF1B360), .22)
#define CLEAR_GLASS glass(vec3(.86, .94, .93))
#define CORAL_GLASS glass(vec3(.98, .30, .20))
#define AMBER_GLASS glass(vec3(.98, .62, .16))
#define TURQUOISE_GLASS glass(vec3(.22, .78, .86))
#define TEAL_GLASS glass(vec3(.08, .46, .44))

vec3 glassTone(int i) {
  if (i == 5) return hex(0xF0701C);  // a deeper amber, for the eye itself
  i = i % 5;
  return i == 0 ? hex(0xFF5A36) : i == 1 ? hex(0xF79A22) : i == 2 ? hex(0x4CCBD8)
       : i == 3 ? hex(0x1E9890) : hex(0xFFF0D2);
}
