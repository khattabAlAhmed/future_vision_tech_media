import { frameShader, steamShader, vertexShader } from "./film-shaders.ts";
import { coverView, wide, type View } from "./frame-view.ts";
import { betweenStops, steamAt, type Rgb } from "./light.ts";
import { lenses, type LensName } from "./pictures.ts";

// Draws the frame of film (spec 0023.7, AC-V3): the dusk and the lamp added up
// as light in one small WebGL program. It draws when it is told to and keeps
// no time of its own. Free of React and of `@/`, because
// scripts/art/film-stills.mjs draws the still pictures with this same file.

type Gl = WebGLRenderingContext | WebGL2RenderingContext;

/** How much of each look the frame has, in the order of `lookNames`. */
export type LookMix = readonly [number, number, number, number];

/** Everything one frame is drawn from. */
export interface FrameState {
  deg: number;
  light: Rgb;
  /** The lens it leaves, the one it goes to, and how far it is, 0 to 1. */
  from: LensName;
  lens: LensName;
  turn: number;
  looks: LookMix;
  /** The clock of the steam, in seconds. */
  time: number;
  /** Another number, another grain. */
  seed: number;
}

export interface Film {
  load: (lens: LensName) => Promise<void>;
  has: (lens: LensName) => boolean;
  /** Fills the canvas. */
  draw: (frame: FrameState, view: View) => void;
  /** Draws a small one into another canvas. Draw the frame again after it. */
  print: (
    target: HTMLCanvasElement,
    frame: FrameState,
    view?: View,
    looks?: LookMix,
  ) => void;
  free: () => void;
}

export interface Steam {
  draw: (
    place: readonly [number, number, number],
    light: Rgb,
    time: number,
    amount: number,
  ) => void;
  free: () => void;
}

/** The canvas's one context, or null in a browser that has none to give. */
export function graphicsOf(
  canvas: HTMLCanvasElement,
  hasAlpha = false,
): Gl | null {
  const options: WebGLContextAttributes = {
    alpha: hasAlpha,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "low-power",
  };
  return (
    canvas.getContext("webgl2", options) ?? canvas.getContext("webgl", options)
  );
}

/** One program over the whole canvas, with its uniforms by name. */
function createPainter(gl: Gl, fragment: string) {
  const program = gl.createProgram();
  const shaders = [
    [gl.VERTEX_SHADER, vertexShader] as const,
    [gl.FRAGMENT_SHADER, fragment] as const,
  ].map(([kind, source]) => {
    const shader = gl.createShader(kind);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    return shader;
  });
  gl.linkProgram(program);
  for (const shader of shaders) gl.deleteShader(shader);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);

  // One triangle that covers it all.
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const corner = gl.getAttribLocation(program, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

  const places = new Map<string, WebGLUniformLocation | null>();
  const placeOf = (name: string) => {
    const known = places.get(name);
    if (known !== undefined) return known;
    const place = gl.getUniformLocation(program, name);
    places.set(name, place);
    return place;
  };
  return {
    set(name: string, ...values: readonly number[]): void {
      const place = placeOf(name);
      if (values.length === 1) gl.uniform1fv(place, values);
      else if (values.length === 2) gl.uniform2fv(place, values);
      else if (values.length === 3) gl.uniform3fv(place, values);
      else gl.uniform4fv(place, values);
    },
    setTexture(name: string, unit: number): void {
      gl.uniform1i(placeOf(name), unit);
    },
    paint(left: number, bottom: number, width: number, height: number): void {
      gl.viewport(left, bottom, width, height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    free(): void {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}

const layerNames = ["duskA", "lowA", "highA", "duskB", "lowB", "highB"];
/** Not one of the units the program reads from. */
const loadingUnit = 7;

const shapeOf = ({ width, height }: HTMLCanvasElement) => width / height;

/** Null when the canvas has no graphics, or the program does not build. */
export function createFilm(
  canvas: HTMLCanvasElement,
  { isSmall }: { isSmall: boolean },
): Film | null {
  const gl = graphicsOf(canvas);
  if (!gl || gl.isContextLost()) return null;
  const painter = createPainter(gl, frameShader);
  if (!painter) return null;
  layerNames.forEach((name, unit) => painter.setTexture(name, unit));

  const loaded = new Map<LensName, readonly WebGLTexture[]>();
  const loading = new Map<LensName, Promise<void>>();
  let isFreed = false;

  async function read(src: string): Promise<ImageBitmap> {
    const response = await fetch(src);
    if (!response.ok) throw new Error(`${src} did not load`);
    // The numbers as they are in the file: they are light, not a picture.
    return createImageBitmap(await response.blob(), {
      colorSpaceConversion: "none",
      premultiplyAlpha: "none",
    });
  }
  function upload(gl: Gl, picture: ImageBitmap): WebGLTexture {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + loadingUnit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, picture);
    return texture;
  }
  async function fetchLens(gl: Gl, lens: LensName): Promise<void> {
    const { base, lamps } = lenses[lens][isSmall ? "phone" : "wide"];
    const pictures = await Promise.all(
      [base, ...lamps].map(({ src }) => read(src)),
    );
    if (!isFreed && !gl.isContextLost())
      loaded.set(
        lens,
        pictures.map((picture) => upload(gl, picture)),
      );
    for (const picture of pictures) picture.close();
    if (!loaded.has(lens)) throw new Error("The graphics went away");
  }

  function paint(
    gl: Gl,
    { deg, light, from, lens, turn, looks, time, seed }: FrameState,
    [width, height]: readonly [number, number],
    view: View,
  ): boolean {
    const next = loaded.get(lens);
    if (!next || !painter || isFreed) return false;
    const last = loaded.get(from) ?? next;
    [...last, ...next].forEach((texture, unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
    });
    const a = lenses[from];
    const b = lenses[lens];
    const share = last === next ? 1 : turn;
    const between = (x: number, y: number) => x + (y - x) * turn;
    // A longer lens brings the city nearer.
    const zoom = Math.log2(lens / from) * 0.16;
    const [left, top, right, bottom] = b.glass;
    painter.set("view", ...view);
    painter.set("looks", ...looks);
    painter.set("lamp", ...light);
    painter.set("stops", ...betweenStops(deg));
    painter.set("turn", share);
    painter.set("shift", zoom * turn, -zoom * (1 - turn));
    painter.set("gainA", a.gain.base, a.gain.lamp);
    painter.set("gainB", b.gain.base, b.gain.lamp);
    painter.set("heart", (left + right) / 2, (top + bottom) / 2);
    painter.set("wide", wide);
    painter.set(
      "smoke",
      between(a.steam[0], b.steam[0]),
      between(a.steam[1], b.steam[1]),
      between(a.steam[2], b.steam[2]),
      steamAt(deg),
    );
    painter.set("time", time);
    painter.set("seed", seed % 61);
    painter.paint(0, 0, width, height);
    return true;
  }

  return {
    load(lens) {
      const known = loading.get(lens);
      if (known) return known;
      const job = fetchLens(gl, lens).catch((error: unknown) => {
        // The next press may try again.
        loading.delete(lens);
        throw error;
      });
      loading.set(lens, job);
      return job;
    },
    has: (lens) => loaded.has(lens),
    draw(frame, view) {
      paint(gl, frame, [canvas.width, canvas.height], view);
    },
    print(target, frame, view = coverView(shapeOf(target)), looks) {
      const { width, height } = target;
      const isDrawn = paint(
        gl,
        looks ? { ...frame, looks } : frame,
        [width, height],
        view,
      );
      if (!isDrawn) return;
      // It lies in the lower left corner of the canvas.
      const top = canvas.height - height;
      target
        .getContext("2d")
        ?.drawImage(canvas, 0, top, width, height, 0, 0, width, height);
    },
    free() {
      isFreed = true;
      for (const textures of loaded.values())
        for (const texture of textures) gl.deleteTexture(texture);
      loaded.clear();
      painter.free();
    },
  };
}

/** Steam alone, on a see through canvas over a finished picture. */
export function createSteam(canvas: HTMLCanvasElement): Steam | null {
  const gl = graphicsOf(canvas, true);
  if (!gl || gl.isContextLost()) return null;
  const painter = createPainter(gl, steamShader);
  if (!painter) return null;
  return {
    draw(place, light, time, amount) {
      if (gl.isContextLost()) return;
      painter.set("smoke", ...place, amount);
      painter.set("lamp", ...light);
      painter.set("time", time);
      painter.set("wide", shapeOf(canvas));
      painter.paint(0, 0, canvas.width, canvas.height);
    },
    free: painter.free,
  };
}
