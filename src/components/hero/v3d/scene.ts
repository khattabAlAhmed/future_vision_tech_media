// The V hero's WebGL2 side (spec 0012): one small program, one buffer, four
// draws a frame. Loaded only at the full motion level, after load and idle,
// as its own chunk. All the motion math lives in moment.ts; this file owns
// the GPU, the frame loop and the listeners, and frees all of it on stop.

import { motionTokens } from "@/lib/motion/tokens";

import {
  edgeLine,
  parseColor,
  rimEdge,
  vColorVariables,
  vFacets,
  verticesPerFacet,
  vVertices,
  type VColor,
} from "./geometry";
import { damp, easingFrom, transformDirection } from "./math";
import {
  camera,
  drawOrder,
  facetPose,
  isSettled,
  pointerOffset,
  scrollProgress,
  type Camera,
} from "./moment";

const vertexSource = `#version 300 es
in vec2 aPosition;
uniform mat4 uModel;
uniform mat4 uViewProjection;
out vec2 vLocal;
out vec3 vWorld;
void main() {
  vec4 world = uModel * vec4(aPosition, 0.0, 1.0);
  vLocal = aPosition;
  vWorld = world.xyz;
  gl_Position = uViewProjection * world;
}`;

// Lit from the top left front: a soft diffuse term, a narrow highlight
// that slides as the V tilts, and the amber rim along one edge.
const fragmentSource = `#version 300 es
precision mediump float;
in vec2 vLocal;
in vec3 vWorld;
uniform vec3 uNormal;
uniform vec3 uTop;
uniform vec3 uBottom;
uniform vec3 uGlow;
uniform vec3 uRimColor;
uniform vec4 uRim;
uniform vec3 uEye;
uniform float uOpacity;
uniform float uFade;
out vec4 outColor;
void main() {
  vec3 light = normalize(vec3(-0.45, 0.55, 0.7));
  vec3 view = normalize(uEye - vWorld);
  vec3 normal = faceforward(normalize(uNormal), -view, normalize(uNormal));
  float diffuse = max(dot(normal, light), 0.0);
  float highlight = pow(max(dot(normal, normalize(light + view)), 0.0), 36.0);
  float along = clamp(0.5 - vLocal.y * 0.54, 0.0, 1.0);
  vec3 color = mix(uTop, uBottom, along) * (0.6 + 0.55 * diffuse);
  color += uGlow * highlight * 0.45;
  float rim = uRim.w * (1.0 - smoothstep(0.004, 0.022, abs(dot(vLocal, uRim.xy) - uRim.z)));
  color = mix(color, uRimColor, rim);
  float alpha = mix(uOpacity, 1.0, rim) * uFade;
  outColor = vec4(color * alpha, alpha);
}`;

export interface SceneCallbacks {
  /** The first frame is on screen (the flat V can hand over). */
  onReady: () => void;
  /** The GPU dropped the context; the static V should come back. */
  onLost: () => void;
}

type Rgb = [number, number, number];

/** The brand colors, resolved through CSS so hex values live in globals.css only. */
function readPalette(canvas: HTMLCanvasElement): Record<VColor, Rgb> | null {
  const palette: Partial<Record<VColor, Rgb>> = {};
  const previous = canvas.style.color;
  for (const [name, variable] of Object.entries(vColorVariables) as [
    VColor,
    string,
  ][]) {
    canvas.style.color = `var(${variable})`;
    const rgb = parseColor(getComputedStyle(canvas).color);
    if (!rgb) {
      canvas.style.color = previous;
      return null;
    }
    palette[name] = rgb;
  }
  canvas.style.color = previous;
  return palette as Record<VColor, Rgb>;
}

function compile(
  gl: WebGL2RenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
}

function link(gl: WebGL2RenderingContext): WebGLProgram | null {
  const vertex = compile(gl, gl.VERTEX_SHADER, vertexSource);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
  const program = vertex && fragment ? gl.createProgram() : null;
  if (program && vertex && fragment) {
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
  }
  if (vertex) gl.deleteShader(vertex);
  if (fragment) gl.deleteShader(fragment);
  if (program && gl.getProgramParameter(program, gl.LINK_STATUS)) {
    return program;
  }
  if (program) gl.deleteProgram(program);
  return null;
}

const finePointer = "(hover: hover) and (pointer: fine)";

/**
 * Starts the V moment on the canvas and returns a stop that frees every GPU
 * resource and listener. Returns null, having drawn nothing, when WebGL2 or
 * the program is not available: the static V simply stays.
 */
export function startScene(
  canvas: HTMLCanvasElement,
  callbacks: SceneCallbacks,
): (() => void) | null {
  const palette = readPalette(canvas);
  if (!palette) return null;

  let gl: WebGL2RenderingContext | null = null;
  try {
    gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      preserveDrawingBuffer: false,
    });
  } catch {
    gl = null;
  }
  if (!gl) return null;
  const context = gl;

  const program = link(context);
  const buffer = context.createBuffer();
  const vao = context.createVertexArray();
  if (!program || !buffer || !vao) {
    if (program) context.deleteProgram(program);
    if (buffer) context.deleteBuffer(buffer);
    if (vao) context.deleteVertexArray(vao);
    return null;
  }

  context.bindVertexArray(vao);
  context.bindBuffer(context.ARRAY_BUFFER, buffer);
  context.bufferData(context.ARRAY_BUFFER, vVertices(), context.STATIC_DRAW);
  const position = context.getAttribLocation(program, "aPosition");
  context.enableVertexAttribArray(position);
  context.vertexAttribPointer(position, 2, context.FLOAT, false, 0, 0);

  const uniform = (name: string) => context.getUniformLocation(program, name);
  const u = {
    model: uniform("uModel"),
    viewProjection: uniform("uViewProjection"),
    normal: uniform("uNormal"),
    top: uniform("uTop"),
    bottom: uniform("uBottom"),
    glow: uniform("uGlow"),
    rimColor: uniform("uRimColor"),
    rim: uniform("uRim"),
    eye: uniform("uEye"),
    opacity: uniform("uOpacity"),
    fade: uniform("uFade"),
  };

  context.useProgram(program);
  context.disable(context.DEPTH_TEST);
  context.disable(context.CULL_FACE);
  context.enable(context.BLEND);
  context.blendFunc(context.ONE, context.ONE_MINUS_SRC_ALPHA);
  context.clearColor(0, 0, 0, 0);
  context.uniform3fv(u.glow, palette.turquoise);
  context.uniform3fv(u.rimColor, palette.amber);

  const rims = vFacets.map((facet) => {
    const edge = rimEdge(facet);
    return edge ? [...edgeLine(edge[0], edge[1]), 1] : [0, 0, 0, 0];
  });

  const ease = easingFrom(motionTokens.ease.out);
  const pointer = matchMedia(finePointer);

  let view: Camera = camera(1, 1);
  let elapsed = 0;
  let last: number | null = null;
  let frame = 0;
  let ready = false;
  let stopped = false;
  let inView = false;
  let visible = !document.hidden;
  let pointerAt: { x: number; y: number } | null = null;
  const tilt = { x: 0, y: 0 };

  const resize = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    context.viewport(0, 0, width, height);
    view = camera(width, height);
  };

  const draw = (now: number) => {
    frame = 0;
    if (stopped) return;
    const rect = canvas.getBoundingClientRect();
    // A jump down the page gets here before the observer below says so. A
    // frame nobody sees would still hold up the page's own (spec 0005, AC-11).
    if (rect.bottom <= 0 || rect.top >= window.innerHeight) {
      last = null;
      return;
    }
    const dt = last === null ? 0 : Math.min((now - last) / 1000, 0.05);
    last = now;
    elapsed += dt;

    const target =
      pointerAt && pointer.matches
        ? pointerOffset(pointerAt.x, pointerAt.y, rect)
        : { x: 0, y: 0 };
    tilt.x = damp(tilt.x, target.x, 5, dt);
    tilt.y = damp(tilt.y, target.y, 5, dt);
    const open = scrollProgress(rect.top, rect.height);

    const poses = vFacets.map((facet, index) =>
      facetPose(facet, index, { elapsed, open, tilt, ease }),
    );

    context.clear(context.COLOR_BUFFER_BIT);
    context.uniformMatrix4fv(u.viewProjection, false, view.viewProjection);
    context.uniform3fv(u.eye, [...view.eye]);
    for (const index of drawOrder(poses.map((pose) => pose.model))) {
      const facet = vFacets[index];
      const pose = poses[index];
      if (!facet || !pose || pose.fade <= 0) continue;
      context.uniformMatrix4fv(u.model, false, pose.model);
      context.uniform3fv(u.normal, [
        ...transformDirection(pose.model, [0, 0, 1]),
      ]);
      context.uniform3fv(u.top, palette[facet.top]);
      context.uniform3fv(u.bottom, palette[facet.bottom]);
      context.uniform4fv(u.rim, rims[index] ?? [0, 0, 0, 0]);
      context.uniform1f(u.opacity, facet.opacity);
      context.uniform1f(u.fade, pose.fade);
      context.drawArrays(
        context.TRIANGLES,
        index * verticesPerFacet,
        verticesPerFacet,
      );
    }

    if (!ready) {
      ready = true;
      callbacks.onReady();
    }
    if (!isSettled(elapsed, tilt, target)) schedule();
    else last = null;
  };

  function schedule() {
    if (frame || stopped || !inView || !visible) return;
    frame = requestAnimationFrame(draw);
  }

  const pause = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    // The clock only runs on screen: a moment never plays out unseen.
    last = null;
  };

  const resizeObserver = new ResizeObserver(() => {
    resize();
    schedule();
  });
  const intersection = new IntersectionObserver(([entry]) => {
    inView = entry?.isIntersecting ?? false;
    if (inView) schedule();
    else pause();
  });
  const onVisibility = () => {
    visible = !document.hidden;
    if (visible) schedule();
    else pause();
  };
  const onScroll = () => schedule();
  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
    pointerAt = { x: event.clientX, y: event.clientY };
    schedule();
  };
  const onPointerOut = (event: PointerEvent) => {
    if (event.relatedTarget) return;
    pointerAt = null;
    schedule();
  };
  const onLost = (event: Event) => {
    event.preventDefault();
    stop();
    callbacks.onLost();
  };

  resize();
  resizeObserver.observe(canvas);
  intersection.observe(canvas);
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  document.addEventListener("pointerout", onPointerOut);
  canvas.addEventListener("webglcontextlost", onLost);

  function stop() {
    if (stopped) return;
    stopped = true;
    pause();
    resizeObserver.disconnect();
    intersection.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("pointermove", onPointerMove);
    document.removeEventListener("pointerout", onPointerOut);
    canvas.removeEventListener("webglcontextlost", onLost);
    if (!context.isContextLost()) {
      context.deleteBuffer(buffer);
      context.deleteVertexArray(vao);
      context.deleteProgram(program);
      context.getExtension("WEBGL_lose_context")?.loseContext();
    }
  }

  return stop;
}
