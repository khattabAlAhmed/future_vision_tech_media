// The light of the frame in GLSL (spec 0023.7, AC-V3 and AC-V4). Every lamp of
// the scene was drawn alone. Here they are added up as light, coloured, and
// brought to the screen by one curve. The steam is drawn live over the tea.

export const vertexShader = `
attribute vec2 corner;
varying vec2 uv;

void main() {
  uv = vec2(corner.x + 1., 1. - corner.y) / 2.;
  gl_Position = vec4(corner, 0, 1);
}`;

/** How high the steam rises, in widths of the glass. */
const steamHeight = "2.7";

/*
 * Smoke that rises: the space is bent by noise, more and more with height, and
 * thin folds are read from it. `p` is 0 in the middle of the tea, y goes up,
 * and both are measured in widths of the glass.
 */
const steam = `
float hash(vec2 p) {
  p = fract(p * vec2(127.34, 311.21));
  p += dot(p, p + 34.45);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 cell = floor(p);
  vec2 f = fract(p);
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(
    mix(hash(cell), hash(cell + vec2(1, 0)), f.x),
    mix(hash(cell + vec2(0, 1)), hash(cell + vec2(1, 1)), f.x),
    f.y
  );
}

float cloud(vec2 p) {
  float sum = 0.;
  float part = .5;
  for (int i = 0; i < 4; i++) {
    sum += part * noise(p);
    p = mat2(1.62, 1.18, -1.18, 1.62) * p + 3.1;
    part *= .5;
  }
  return sum / .9375;
}

float fold(vec2 p, float t, float kind) {
  float high = p.y / ${steamHeight};
  vec2 q = vec2(p.x * 1.15, p.y * .8 - t * .42);
  vec2 bend = vec2(
    cloud(q * 1.1 + kind),
    cloud(q * 1.1 + vec2(4.7, kind + 1.3))
  ) - .5;
  vec2 s = p + bend * vec2(1.9, .9) * (.12 + .88 * smoothstep(0., .75, high));
  s.x += .16 * sin(p.y * 1.7 - t * .6 + kind) * high;
  float ridge = 1. - abs(2. * cloud(vec2(s.x * 2.1 + kind, s.y * .62 - t * .5)) - 1.);
  float body = smoothstep(.62, 1., ridge);
  body = body * body * .85 + .15 * smoothstep(.35, .95, ridge);
  float spread = .34 + .42 * high;
  return body
    * exp(-pow(abs(s.x) / spread, 2.) * 1.6)
    * smoothstep(-.02, .16, p.y)
    * pow(max(0., 1. - high), 1.25);
}

float steam(vec2 p, float t) {
  if (p.y < -.05 || p.y > ${steamHeight} || abs(p.x) > 1.7) return 0.;
  return fold(p, t, 0.) * .75
    + fold(vec2(-p.x * 1.15 + .06, p.y * .92), t * .8 + 9., 7.3) * .55;
}`;

/** The whole frame. `A` is the lens it leaves and `B` the one it goes to. */
export const frameShader = `
precision highp float;
varying vec2 uv;
/* The dusk, then lamp places 0 to 4 and 5 to 8, one under the other. */
uniform sampler2D duskA, lowA, highA, duskB, lowB, highB;
/* What brings the stored numbers back: the dusk's and the lamp's. */
uniform vec2 gainA, gainB;
uniform vec4 view;
/* The share of each look: natural, gold, cold, mono. */
uniform vec4 looks;
/* Where the steam rises, the width of the tea, and how much of it shows. */
uniform vec4 smoke;
uniform vec3 lamp;
/* The first lamp place, and the share of the next. */
uniform vec2 stops;
uniform vec2 heart, shift;
uniform float turn, time, seed, wide;
${steam}

vec3 toLight(vec3 color) {
  return pow(color, vec3(2.2));
}

float brightness(vec3 c) {
  return dot(c, vec3(.2126, .7152, .0722));
}

vec3 lampAt(sampler2D low, sampler2D high, vec2 p, float stop) {
  p.y = clamp(p.y, .0012, .9988);
  return toLight(
    stop < 4.5
      ? texture2D(low, vec2(p.x, (p.y + stop) / 5.)).rgb
      : texture2D(high, vec2(p.x, (p.y + stop - 5.) / 4.)).rgb
  );
}

vec3 roof(sampler2D dusk, sampler2D low, sampler2D high, vec2 p, vec2 gain) {
  vec3 lit = mix(
    lampAt(low, high, p, stops.x),
    lampAt(low, high, p, min(8., stops.x + 1.)),
    stops.y
  );
  return toLight(texture2D(dusk, p).rgb) * gain.x + lamp * gain.y * lit;
}

/* The glass keeps its place and size, and the city behind it swells or shrinks. */
vec2 dolly(vec2 p, float amount) {
  vec2 away = p - heart;
  float edge = smoothstep(.08, .55, length(away * vec2(wide, 1.)));
  return heart + away / (1. + amount * edge);
}

vec3 contrast(vec3 c, float power) {
  return .16 * pow(max(c, 0.) / .16, vec3(power));
}

void main() {
  vec2 p = view.xy + uv * view.zw;
  vec3 c = turn < .999 ? roof(duskA, lowA, highA, dolly(p, shift.x), gainA) : vec3(0);
  if (turn > .001) c = mix(c, roof(duskB, lowB, highB, dolly(p, shift.y), gainB), turn);

  if (smoke.w > .002) {
    vec2 q = (p - smoke.xy) / smoke.z * vec2(1., -1. / wide);
    float thick = steam(q, time);
    c = c * (1. - thick * .22 * smoke.w) + lamp * thick * smoke.w * .62;
  }
  c *= 1.25;

  float light = brightness(c);
  float shade = 1. - smoothstep(.02, .5, light);
  vec3 gold = contrast(c * mix(vec3(1.16, 1., .74), vec3(.9, 1.06, .8), shade), 1.1);
  vec3 cold = mix(vec3(light), c, .55) * mix(vec3(.88, 1., 1.13), vec3(.76, .98, 1.3), shade);
  vec3 mono = contrast(vec3(dot(c, vec3(.56, .36, .08))), 1.28) * 1.06;
  c = c * looks.x + gold * looks.y + cold * looks.z + mono * looks.w;

  /* Very bright light loses its colour, then one curve brings it to the screen. */
  c = mix(c, vec3(brightness(c)), smoothstep(1.2, 5., brightness(c)) * .4);
  c = c * (c * 2.2 + .05) / (c * (c * 2.1 + .62) + .115);
  c = pow(clamp(c, 0., 1.), vec3(1. / 2.2));

  float grain = hash(gl_FragCoord.xy + seed * 17.) + hash(gl_FragCoord.yx * 1.7 + seed * 31.) - 1.;
  c += grain * (.018 * (1. - abs(2. * brightness(c) - .9)) + .004);
  gl_FragColor = vec4(c, 1);
}`;

/** Only the steam, over a finished picture. */
export const steamShader = `
precision highp float;
varying vec2 uv;
uniform vec4 smoke;
uniform vec3 lamp;
uniform float time, wide;
${steam}

void main() {
  vec2 q = (uv - smoke.xy) / smoke.z * vec2(1., -1. / wide);
  float thick = min(1., steam(q, time) * smoke.w);
  gl_FragColor = vec4(pow(lamp, vec3(1. / 2.2)) * thick, thick * .8);
}`;
