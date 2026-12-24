// Draws one scene with WebGL2, no library: many passes of the path tracer in
// lib/trace.glsl, added up in float textures, then a grain cleaner that knows
// where the edges are, then the tone curve.

const vertex = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2. - 1., 0., 1.);
}`;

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

/**
 * Builds a program without holding the browser's graphics process: a long
 * scene takes many seconds, and asking for the result too early makes the
 * browser think the chip has hung and reset it.
 */
async function program(gl, fragment) {
  const waits = gl.getExtension("KHR_parallel_shader_compile");
  const made = gl.createProgram();
  const shaders = [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ].map(([type, source]) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(made, shader);
    return shader;
  });
  gl.linkProgram(made);
  while (
    waits &&
    !gl.isContextLost() &&
    !gl.getProgramParameter(made, waits.COMPLETION_STATUS_KHR)
  )
    await new Promise((resolve) => setTimeout(resolve, 100));
  alive(gl);
  if (!gl.getProgramParameter(made, gl.LINK_STATUS))
    throw new Error(
      [
        ...shaders.map((shader) => gl.getShaderInfoLog(shader)),
        gl.getProgramInfoLog(made),
      ]
        .filter(Boolean)
        .join("\n"),
    );
  return made;
}

function alive(gl) {
  if (gl.isContextLost())
    throw new Error(
      "The graphics chip was reset. Reload to try again; if it happens each time, the scene is too heavy (art/README.md, Pitfalls)",
    );
}

function target(gl, width, height, count) {
  const frame = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  const textures = Array.from({ length: count }, (_, i) => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, width, height);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0 + i,
      gl.TEXTURE_2D,
      texture,
      0,
    );
    return texture;
  });
  gl.drawBuffers(textures.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
    throw new Error("This graphics chip cannot draw into float textures");
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  return { frame, textures, width, height };
}

/** Lets the page and the rest of the screen breathe between tiles. */
const channel = new MessageChannel();
const breathe = () =>
  new Promise((resolve) => {
    channel.port1.onmessage = resolve;
    channel.port2.postMessage(0);
  });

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
  onProgress,
}) {
  canvas.width = width;
  canvas.height = height;
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    alpha: false,
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
  });
  if (!gl) throw new Error("This browser has no WebGL2");
  for (const name of ["EXT_color_buffer_float", "EXT_float_blend"])
    if (!gl.getExtension(name)) throw new Error(`Missing ${name}`);

  const draw = (made, to, uniforms, box) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.frame : null);
    gl.viewport(0, 0, to ? to.width : width, to ? to.height : height);
    if (box) gl.scissor(...box);
    else gl.scissor(0, 0, to ? to.width : width, to ? to.height : height);
    gl.useProgram(made);
    let unit = 0;
    for (const [name, [kind, ...value]] of Object.entries(uniforms)) {
      const at = gl.getUniformLocation(made, name);
      if (kind === "texture") {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, value[0]);
        gl.uniform1i(at, unit++);
      } else gl[`uniform${kind}`](at, ...value);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  gl.enable(gl.SCISSOR_TEST);
  const began = performance.now();
  const tracer = await program(gl, glsl);
  const buildSeconds = Math.round((performance.now() - began) / 1000);
  const preparer = await program(gl, prepare);
  const cleaner = await program(gl, clean);
  const developer = await program(gl, develop);
  const sums = target(gl, width, height, 3);
  const flat = [0, 1].map(() => target(gl, width, height, 1));
  const [summed, albedo, normal] = sums.textures;

  // How much of the board the object fills, on its longer side (AC-1).
  const small = target(gl, 480, Math.round((480 * height) / width), 3);
  const mask = new Float32Array(small.width * small.height * 4);
  for (let y = 0; y < small.height; y += 40) {
    draw(
      tracer,
      small,
      {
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
  const fill = Math.max(
    (right - left) / small.width,
    (high - low) / small.height,
  );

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
    draw(developer, null, {
      light: ["texture", flat[from].textures[0]],
      albedo: ["texture", albedo],
      exposure: ["1f", exposure],
      shoulder: ["1f", light ? 0.93 : 0.78],
      show: ["1i", show === "albedo" ? 1 : 0],
    });
  };

  // Small tiles, a short burst at a time, so the screen stays usable and no
  // tile runs long enough for the system to reset the chip (about 2 s). The
  // first pass uses tiny tiles and finds how large the next ones may be.
  let tile = 32;
  let slowest = 0;
  const started = performance.now();
  const seconds = () => Math.round((performance.now() - started) / 1000);
  const pixel = new Float32Array(4);
  let burst = started;
  for (let i = 0; i < samples; i++) {
    slowest = 0;
    const times = [];
    for (let y = 0; y < height; y += tile)
      for (let x = 0; x < width; x += tile) {
        const before = performance.now();
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);
        draw(
          tracer,
          sums,
          {
            size: ["2f", width, height],
            frame: ["1ui", i],
            mode: ["1i", 0],
            exposure: ["1f", exposure],
          },
          [x, y, tile, tile],
        );
        gl.disable(gl.BLEND);
        // Reading one pixel waits for the tile, so work never piles up.
        gl.readPixels(x, y, 1, 1, gl.RGBA, gl.FLOAT, pixel);
        // The very first tile also waits for the chip to load the scene.
        if (i + x + y > 0) {
          times.push(performance.now() - before);
          slowest = Math.max(slowest, times[times.length - 1]);
        }
        alive(gl);
        const wrong = gl.getError();
        if (wrong) throw new Error(`Graphics error ${wrong} in a tile`);
        if (performance.now() - burst > 60) {
          await breathe();
          burst = performance.now();
        }
      }
    if ((i + 1) % 8 === 0 || i === 0) present(i + 1, false);
    // A tile now and then waits for some other program, so the choice goes by
    // the slowest one in twenty, and by the very slowest only near the limit.
    const usual = times.sort((a, b) => a - b)[Math.floor(times.length * 0.95)];
    if ((usual > 300 || slowest > 1000) && tile > 16) tile /= 2;
    else if (usual < 40 && tile < 256) tile *= 2;
    onProgress(
      i + 1,
      samples,
      `${seconds()} s, tile ${tile}, slowest ${Math.round(slowest)} ms`,
    );
  }
  present(samples, true);
  return { samples, seconds: seconds(), buildSeconds, fill };
}
