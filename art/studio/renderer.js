// Draws one scene with WebGL2, no library: many passes of the path tracer in
// lib/trace.glsl, added up in float textures, then a grain cleaner that knows
// where the edges are, then the tone curve. A piece with `floats` also gives
// back the light itself, before that curve.

import {
  alive,
  dataTextures,
  openCanvas,
  program,
  target,
  tracePasses,
} from "./webgl.js";

// Reads the summed light and turns it into light on a white surface (the
// colour of the surface is divided out and put back at the end), so cleaning
// the grain can never smear one colour into another. The fourth channel says
// how unsure each pixel still is.
const prepare = `#version 300 es
precision highp float;
uniform sampler2D light, albedo;
uniform float samples;
out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 c = texelFetch(light, p, 0) / samples;
  vec4 a = texelFetch(albedo, p, 0);
  vec3 body = a.w > 0. ? a.rgb / a.w : vec3(1);
  float k = dot(c.rgb, vec3(.2126, .7152, .0722));
  float spread = max(c.w - k * k, 0.) / samples;
  float b = dot(body, vec3(.2126, .7152, .0722));
  o = vec4(c.rgb / max(body, vec3(.02)), spread / max(b * b, .0004));
}`;

// One pass of an edge stopping filter (a trous wavelet, guided by surface
// direction, colour, depth, and how unsure the pixel is). Where a pixel is
// already sure, it stays as it is: shadows and reflections keep their edges.
const clean = `#version 300 es
precision highp float;
uniform sampler2D light, albedo, normal;
uniform int stride;
uniform float strength;
out vec4 o;
const float K[3] = float[3](.375, .25, .0625);
float luma(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy), size = textureSize(light, 0);
  vec4 c = texelFetch(light, p, 0);
  vec4 a = texelFetch(albedo, p, 0), n = texelFetch(normal, p, 0);
  vec3 a0 = a.rgb / max(a.w, 1.);
  vec4 n0 = n / max(a.w, 1.);
  float unsure = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    float w = (x == 0 ? .5 : .25) * (y == 0 ? .5 : .25);
    unsure += w * texelFetch(light, clamp(p + ivec2(x, y), ivec2(0), size - 1), 0).w;
  }
  float limit = strength * sqrt(unsure) + 1e-4, k0 = luma(c.rgb);
  vec3 sum = c.rgb * K[0] * K[0];
  float weight = K[0] * K[0], var = c.w * weight * weight;
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
    if (x == 0 && y == 0) continue;
    ivec2 q = p + ivec2(x, y) * stride;
    if (any(lessThan(q, ivec2(0))) || any(greaterThanEqual(q, size))) continue;
    vec4 d = texelFetch(light, q, 0);
    vec4 aq = texelFetch(albedo, q, 0), nq = texelFetch(normal, q, 0);
    vec3 da = aq.rgb / max(aq.w, 1.) - a0;
    vec4 dn = nq / max(aq.w, 1.) - n0;
    float w = K[abs(x)] * K[abs(y)]
      * exp(-abs(luma(d.rgb) - k0) / limit - dot(da, da) / .002 - dot(dn.xyz, dn.xyz) / .02
            - abs(dn.w) / (.02 * n0.w * float(stride) * .25 + .02) - abs(aq.w - a.w) / max(a.w, 1.) * 6.);
    sum += d.rgb * w;
    weight += w;
    var += d.w * w * w;
  }
  o = vec4(sum / weight, var / (weight * weight));
}`;

// Puts the surface colour back, then the tone curve. Everything below the
// shoulder is left exactly as it is, so the page colour stays exact.
const develop = `#version 300 es
precision highp float;
uniform sampler2D light, albedo;
uniform float exposure, shoulder;
uniform int show;
out vec4 o;
float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 a = texelFetch(albedo, p, 0);
  vec3 body = a.w > 0. ? a.rgb / a.w : vec3(1);
  vec3 c = texelFetch(light, p, 0).rgb * max(body, vec3(.02)) * exposure;
  if (show == 1) c = body;
  float peak = max(c.r, max(c.g, c.b));
  if (peak > shoulder) {
    float room = 1. - shoulder, to = 1. - room * room / (peak + room - shoulder);
    c *= to / peak;
    c = mix(vec3(to), c, 1. / (.12 * (peak - to) + 1.));
  }
  // Under one step of 8 bit colour of noise, so soft gradients never band.
  o = vec4(pow(max(c, vec3(0)), vec3(1. / 2.2)) + (grain(gl_FragCoord.xy) - .5) / 255., 1);
}`;

// The light itself, cleaned, with the colour of the surface back in it, and in
// the fourth channel the share of each pixel that is covered.
const join = `#version 300 es
precision highp float;
uniform sampler2D light, albedo;
uniform float samples;
out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 a = texelFetch(albedo, p, 0);
  vec3 body = a.w > 0. ? a.rgb / a.w : vec3(1);
  o = vec4(texelFetch(light, p, 0).rgb * max(body, vec3(.02)), a.w / samples);
}`;

/** How far a thing is made (`T`) and the step of its loop, as uniforms. */
const madeAt = ({ T = 5, RUN = 0 } = {}) => ({
  T: ["1f", T],
  RUN: ["1f", RUN],
});

/** How much of the board the object fills, on its longer side (AC-1). */
function measureFill({ gl, draw, tracer, width, height, exposure, made }) {
  const small = target(gl, 480, Math.round((480 * height) / width), 3);
  const mask = new Float32Array(small.width * small.height * 4);
  for (let y = 0; y < small.height; y += 40) {
    draw(
      tracer,
      small,
      {
        ...made,
        size: ["2f", small.width, small.height],
        frame: ["1ui", 0],
        mode: ["1i", 1],
        exposure: ["1f", exposure],
      },
      [0, y, small.width, 40],
    );
    gl.readPixels(0, y, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4));
  }
  alive(gl);
  gl.readPixels(0, 0, small.width, small.height, gl.RGBA, gl.FLOAT, mask);
  let [left, right, low, high] = [small.width, 0, small.height, 0];
  for (let y = 0; y < small.height; y++)
    for (let x = 0; x < small.width; x++)
      if (mask[(y * small.width + x) * 4] > 0) {
        left = Math.min(left, x);
        right = Math.max(right, x + 1);
        low = Math.min(low, y);
        high = Math.max(high, y + 1);
      }
  return Math.max((right - left) / small.width, (high - low) / small.height);
}

/**
 * `moments`: the frames of a film, each `{ name, T, RUN }`. The scene is built
 * once for all of them, and `onMoment` keeps the canvas after each one.
 * `whole`: the scene fills its frame, so there is no board to measure.
 * `floats`: "light" also returns the light as numbers, "all" adds the sums of
 * the surface colours and of the directions and depths, for drawing by hand.
 */
export async function render({
  canvas,
  glsl,
  width,
  height,
  samples,
  exposure,
  light,
  raw,
  show,
  textures = {},
  whole = false,
  floats,
  moments = [{}],
  onMoment,
  onProgress,
}) {
  const { gl, draw } = openCanvas(canvas, width, height);
  const given = dataTextures(gl, textures);
  const began = performance.now();
  const tracer = await program(gl, glsl);
  const buildSeconds = Math.round((performance.now() - began) / 1000);
  const preparer = await program(gl, prepare);
  const cleaner = await program(gl, clean);
  const developer = await program(gl, develop);
  const sums = target(gl, width, height, 3);
  const flat = [0, 1].map(() => target(gl, width, height, 1));
  const [summed, albedo, normal] = sums.textures;

  const fill = whole
    ? 1
    : measureFill({
        gl,
        draw,
        tracer,
        width,
        height,
        exposure,
        made: madeAt(moments.at(-1)),
      });

  let cleaned = 0;
  const present = (done, final) => {
    draw(preparer, flat[0], {
      light: ["texture", summed],
      albedo: ["texture", albedo],
      samples: ["1f", done],
    });
    let from = 0;
    if (final && !raw)
      for (const [stride, strength] of [
        [1, 4],
        [2, 3.5],
        [4, 3],
        [8, 2.5],
        [16, 2],
      ]) {
        draw(cleaner, flat[1 - from], {
          light: ["texture", flat[from].textures[0]],
          albedo: ["texture", albedo],
          normal: ["texture", normal],
          stride: ["1i", stride],
          strength: ["1f", strength],
        });
        from = 1 - from;
      }
    cleaned = from;
    draw(developer, null, {
      light: ["texture", flat[from].textures[0]],
      albedo: ["texture", albedo],
      exposure: ["1f", exposure],
      shoulder: ["1f", light ? 0.93 : 0.78],
      show: ["1i", show === "albedo" ? 1 : 0],
    });
  };

  const read = (from, at = 0) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, from.frame);
    gl.readBuffer(gl.COLOR_ATTACHMENT0 + at);
    const data = new Float32Array(width * height * 4);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.FLOAT, data);
    return data;
  };
  const readNumbers = async () => {
    const joined = target(gl, width, height, 1);
    draw(await program(gl, join), joined, {
      light: ["texture", flat[cleaned].textures[0]],
      albedo: ["texture", albedo],
      samples: ["1f", samples],
    });
    const light = read(joined);
    return floats === "all"
      ? { light, color: read(sums, 1), normal: read(sums, 2) }
      : { light };
  };

  let seconds = 0;
  for (const [at, moment] of moments.entries()) {
    // Every frame starts from nothing with the same rays, so the grain and the
    // ground stay the same from one to the next.
    gl.bindFramebuffer(gl.FRAMEBUFFER, sums.frame);
    gl.scissor(0, 0, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const took = await tracePasses({
      gl,
      draw,
      tracer,
      sums,
      samples,
      uniforms: {
        ...given,
        ...madeAt(moment),
        mode: ["1i", 0],
        exposure: ["1f", exposure],
      },
      tile: at ? 64 : 32,
      onPass: (done) => {
        if (done % 8 === 0 || done === 1) present(done, false);
      },
      onProgress: (done, total, note) =>
        onProgress(done, total, moment.name ? `${moment.name}, ${note}` : note),
    });
    present(samples, true);
    seconds += took;
    await onMoment?.(moment, took);
  }
  return {
    samples,
    seconds,
    buildSeconds,
    fill,
    numbers: floats ? await readNumbers() : {},
  };
}
