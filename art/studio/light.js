// Draws light layers (art/README.md, "Light layers"): pictures that hold light
// and not a finished image. The tracer adds up four channels of light, each is
// cleaned of grain by itself, and each part is saved as
// pow(light / gain, 1 / 2.2), with no tone curve, so a page can add them up.

import {
  dataTextures,
  openCanvas,
  program,
  target,
  tracePasses,
} from "./webgl.js";

const head = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D light, square, albedo, normal;
`;

// The light, and how unsure each channel still is.
const average = `${head}uniform float samples;
layout(location = 0) out vec4 o;
layout(location = 1) out vec4 v;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 c = texelFetch(light, p, 0) / samples;
  o = c;
  v = max(texelFetch(square, p, 0) / samples - c * c, 0.) / samples;
}`;

// The grain cleaner of renderer.js, for four channels that know nothing of
// each other: red light must not smooth away the edge of a blue one.
const clean = `${head}uniform int stride;
uniform float strength;
layout(location = 0) out vec4 o;
layout(location = 1) out vec4 v;
const float K[3] = float[3](.375, .25, .0625);
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy), size = textureSize(light, 0);
  vec4 c = texelFetch(light, p, 0);
  vec4 a = texelFetch(albedo, p, 0), n = texelFetch(normal, p, 0);
  vec3 a0 = a.rgb / max(a.w, 1.);
  vec4 n0 = n / max(a.w, 1.);
  vec4 unsure = vec4(0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    float w = (x == 0 ? .5 : .25) * (y == 0 ? .5 : .25);
    unsure += w * texelFetch(square, clamp(p + ivec2(x, y), ivec2(0), size - 1), 0);
  }
  vec4 limit = strength * sqrt(unsure) + 2e-5;
  vec4 sum = c * K[0] * K[0], weight = vec4(K[0] * K[0]);
  vec4 var = texelFetch(square, p, 0) * weight * weight;
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
    if (x == 0 && y == 0) continue;
    ivec2 q = p + ivec2(x, y) * stride;
    if (any(lessThan(q, ivec2(0))) || any(greaterThanEqual(q, size))) continue;
    vec4 d = texelFetch(light, q, 0);
    vec4 aq = texelFetch(albedo, q, 0), nq = texelFetch(normal, q, 0);
    vec3 da = aq.rgb / max(aq.w, 1.) - a0;
    vec4 dn = nq / max(aq.w, 1.) - n0;
    float g = K[abs(x)] * K[abs(y)]
      * exp(-dot(da, da) / .004 - dot(dn.xyz, dn.xyz) / .03 - abs(dn.w) / (.006 * float(stride) + .02));
    vec4 w = g * exp(-abs(d - c) / limit);
    sum += d * w;
    weight += w;
    var += texelFetch(square, q, 0) * w * w;
  }
  o = sum / weight;
  v = var / (weight * weight);
}`;

/** What a saved picture may hold (`light.parts` in pieces.mjs). */
const PARTS = ["colors", "milk", "base", "tint", "three", "fourth", "cover"];
const develop = `${head}uniform float gain;
uniform float samples;
uniform int part;
out vec4 o;
float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 a = texelFetch(albedo, p, 0), c = texelFetch(light, p, 0);
  vec3 body = a.w > 0. ? a.rgb / a.w : vec3(1);
  vec3 s = body;                       // tint: the colour of things, without light
  if (part == 0) s = c.rgb / gain;     // colors: the light of three groups of glass
  if (part == 1) s = c.aaa / gain;     // milk: the light of the fourth
  if (part == 2) s = c.rgb * body / gain; // base: light and colour together
  float grey = dot(body, vec3(.2126, .7152, .0722));
  if (part == 4) s = c.rgb * grey / gain; // three: white light of three groups of lamps
  if (part == 5) s = c.aaa * grey / gain; // fourth: the light of the fourth group
  if (part == 6) { o = vec4(vec3(a.w / samples), 1); return; } // cover: how solid it is
  // Under one step of 8 bit colour of noise, so soft gradients never band.
  o = vec4(pow(max(s, vec3(0)), vec3(1. / 2.2)) + (grain(gl_FragCoord.xy) - .5) / 255., 1);
}`;

/** `save(part)` is called for each of `parts`, with the picture on the canvas. */
export async function renderLight({
  canvas,
  glsl,
  width,
  height,
  samples,
  gain,
  parts,
  raw,
  textures,
  onProgress,
  save,
}) {
  const { gl, draw } = openCanvas(canvas, width, height);
  const given = dataTextures(gl, textures);
  const began = performance.now();
  const tracer = await program(gl, glsl);
  const buildSeconds = Math.round((performance.now() - began) / 1000);
  const averager = await program(gl, average);
  const cleaner = await program(gl, clean);
  const developer = await program(gl, develop);
  const sums = target(gl, width, height, 4);
  const flat = [0, 1].map(() => target(gl, width, height, 2));
  const [light, albedo, normal, square] = sums.textures;

  const seconds = await tracePasses({
    gl,
    draw,
    tracer,
    sums,
    samples,
    uniforms: given,
    onProgress,
  });

  draw(averager, flat[0], {
    light: ["texture", light],
    square: ["texture", square],
    samples: ["1f", samples],
  });
  let from = 0;
  if (!raw)
    for (const [stride, strength] of [
      [1, 3],
      [2, 2.6],
      [4, 2.2],
      [8, 1.8],
      [16, 1.5],
    ]) {
      draw(cleaner, flat[1 - from], {
        light: ["texture", flat[from].textures[0]],
        square: ["texture", flat[from].textures[1]],
        albedo: ["texture", albedo],
        normal: ["texture", normal],
        stride: ["1i", stride],
        strength: ["1f", strength],
      });
      from = 1 - from;
    }
  for (const part of parts) {
    draw(developer, null, {
      light: ["texture", flat[from].textures[0]],
      albedo: ["texture", albedo],
      gain: ["1f", gain],
      samples: ["1f", samples],
      part: ["1i", PARTS.indexOf(part)],
    });
    await save(part, { samples, seconds, fill: 1 });
  }
  return { samples, seconds, buildSeconds, fill: 1 };
}
