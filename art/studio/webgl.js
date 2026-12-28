// The WebGL2 work that every way of drawing shares: programs, float textures,
// and the many passes of a tracer. No library.

const vertex = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2. - 1., 0., 1.);
}`;

/**
 * Builds a program without holding the browser's graphics process: a long
 * scene takes many seconds, and asking for the result too early makes the
 * browser think the chip has hung and reset it.
 */
export async function program(gl, fragment) {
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

export function alive(gl) {
  if (gl.isContextLost())
    throw new Error(
      "The graphics chip was reset. Reload to try again; if it happens each time, the scene is too heavy (art/README.md, Pitfalls)",
    );
}

export function target(gl, width, height, count) {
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

/** A canvas that can add light up in float textures, and `draw` to run a program on it. */
export function openCanvas(canvas, width, height) {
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
  return { gl, draw };
}

/**
 * The pictures of numbers a scene reads (`textures` in pieces.mjs), as
 * uniforms. Each is `{ width, height, repeat, data }`, bottom row first.
 */
export function dataTextures(gl, textures) {
  return Object.fromEntries(
    Object.entries(textures).map(([name, { width, height, repeat, data }]) => {
      const texture = gl.createTexture();
      const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA16F,
        width,
        height,
        0,
        gl.RGBA,
        gl.FLOAT,
        data,
      );
      gl.generateMipmap(gl.TEXTURE_2D);
      for (const [setting, value] of [
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR],
        [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
        [gl.TEXTURE_WRAP_S, wrap],
        [gl.TEXTURE_WRAP_T, wrap],
      ])
        gl.texParameteri(gl.TEXTURE_2D, setting, value);
      return [name, ["texture", texture]];
    }),
  );
}

/** Adds up `samples` passes of the tracer in `sums`. Returns the seconds it took. */
export async function tracePasses({
  gl,
  draw,
  tracer,
  sums,
  samples,
  uniforms,
  onPass,
  onProgress,
}) {
  const { width, height } = sums;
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
          { ...uniforms, size: ["2f", width, height], frame: ["1ui", i] },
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
    onPass?.(i + 1);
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
  return seconds();
}
