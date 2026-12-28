import type { PictureFile } from "../shared/pictures";
import { lightOf, type Paint } from "./color";
import { glassColors, groups, type Group, type Identity } from "./glass";
import { roomMix, roomViews, type WindowName } from "./pictures";
import {
  faceNames,
  flatten,
  mirrored,
  places,
  printKey,
  ratiosOf,
  sheet,
  sizeOf,
  type FaceName,
} from "./room-faces";
import { drawFace, type PrintWords } from "./room-prints";
import { faceUniforms, fragmentShader, vertexShader } from "./room-shader";

// The live picture of the room (spec 0023.6, AC-B2, AC-B3): the light of every
// glass is added up in the browser, and the prints on the sign, the card and
// the box are lit by it. No React and nothing of the site in here: the script
// that draws the still pictures runs this same file, so the live picture
// starts exactly where the still one ends.

/** `full` moves, `light` changes in a short moment, `still` at once. */
export type RoomLevel = "full" | "light" | "still";

export interface RoomOptions {
  canvas: HTMLCanvasElement;
  view: keyof typeof roomViews;
  identity: Identity;
  words: PrintWords;
  level: () => RoomLevel;
  /** The canvas's own pixels: its width and height. */
  size: () => readonly [number, number];
  /** The browser took the graphics away, or gave them back. */
  onLost: () => void;
  onRestored: () => void;
  signal: AbortSignal;
}

export interface Room {
  show: (identity: Identity) => void;
  /** Lets one colour stand out, or none. */
  light: (group: Group | null) => void;
  /** Moves the light a little, from -1 to 1 both ways. */
  lean: (x: number, y: number) => void;
  /** Lets the light of the first view come in, one colour after another. */
  rise: () => void;
  /** Asks for a window's light before it is chosen. */
  prepare: (shape: WindowName) => void;
  resize: () => void;
  /** Nothing runs while nobody looks. */
  setAwake: (isAwake: boolean) => void;
  close: () => void;
}

const kinds = [...groups, "milk"] as const;
type Kind = (typeof kinds)[number];
type Amounts = Record<Kind, readonly [number, number, number]>;

const milkColor: Paint = 0xfff1da;

/**
 * The light a glass throws: its own colour, a dark glass lifted so that its
 * light still shows, and washed with a little white as the sun does.
 */
function sunThrough(paint: Paint) {
  const light = lightOf(paint);
  const lift = Math.max(...light) ** -roomMix.lift;
  const wash = (value: number) =>
    value * lift + (1 - value * lift) * roomMix.white;
  return [wash(light[0]), wash(light[1]), wash(light[2])] as const;
}

const amountsOf = ({ a, b, c }: Identity): Amounts => ({
  a: sunThrough(glassColors[a]),
  b: sunThrough(glassColors[b]),
  c: sunThrough(glassColors[c]),
  milk: lightOf(milkColor),
});

const mix = (from: Amounts, to: Amounts, share: number): Amounts => {
  const at = (kind: Kind, i: 0 | 1 | 2) =>
    from[kind][i] + (to[kind][i] - from[kind][i]) * share;
  const of = (kind: Kind) => [at(kind, 0), at(kind, 1), at(kind, 2)] as const;
  return { a: of("a"), b: of("b"), c: of("c"), milk: of("milk") };
};

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (share: number) => {
  const x = clamp(share);
  return x * x * (3 - 2 * x);
};

/** How long a change takes, in seconds. */
const lasting = { full: 0.5, light: 0.2, still: 0 } as const;
/** The first light: how long one colour takes, and how long all of them. */
const sunrise = { one: 0.6, between: 0.2, all: 1.2 } as const;
/** Prints are drawn for no longer than this in one frame, in milliseconds. */
const drawingTime = 5;

async function pictureOf(
  { src }: PictureFile,
  signal: AbortSignal,
): Promise<ImageBitmap> {
  const response = await fetch(src, { signal });
  if (!response.ok) throw new Error(`${src}: ${response.status}`);
  // The numbers as they are in the file, whatever the screen's colours are.
  return createImageBitmap(await response.blob(), {
    colorSpaceConversion: "none",
    premultiplyAlpha: "none",
  });
}

const contextOptions: WebGLContextAttributes = {
  alpha: false,
  antialias: false,
  powerPreference: "low-power",
};

const nextFrame = () =>
  new Promise((done) => {
    setTimeout(done, 16);
  });

/** Builds the program beside the page, where the browser can do that. */
async function buildProgram(
  gl: WebGLRenderingContext,
): Promise<WebGLProgram | null> {
  const program = gl.createProgram();
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, vertexShader],
    [gl.FRAGMENT_SHADER, fragmentShader],
  ] as const) {
    const shader = gl.createShader(kind);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  // Asking whether it is built waits for it, so ask only when it is.
  const beside = gl.getExtension("KHR_parallel_shader_compile");
  for (let waited = 0; beside && waited < 300; waited++) {
    if (gl.isContextLost()) return null;
    if (gl.getProgramParameter(program, beside.COMPLETION_STATUS_KHR)) break;
    await nextFrame();
  }
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  if (!gl.isContextLost()) console.error(gl.getProgramInfoLog(program));
  return null;
}

/** The two sheets of prints: the one that was shown, and the one that is. */
interface Sheet {
  texture: WebGLTexture;
  /** What each face on it was drawn for. */
  drawn: Partial<Record<FaceName, string>>;
}

/** Opens the live picture. Null when this browser cannot show it. */
export async function openRoom({
  canvas,
  view: viewName,
  identity,
  words,
  level,
  size,
  onLost,
  onRestored,
  signal,
}: RoomOptions): Promise<Room | null> {
  const gl =
    canvas.getContext("webgl2", contextOptions) ??
    canvas.getContext("webgl", contextOptions);
  if (!gl) return null;
  const view = roomViews[viewName];
  const lightsFor = (shape: WindowName) =>
    pictureOf(view.lights[shape], signal);

  const [base, tint, firstLights, program] = await Promise.all([
    pictureOf(view.base, signal),
    pictureOf(view.tint, signal),
    lightsFor(identity.shape),
    buildProgram(gl),
    document.fonts.load(`500 40px ${words.font}`, words.trade),
  ]);
  if (!program || signal.aborted) return null;

  /* ------------------------------------------- what the program is given */

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const corner = gl.getAttribLocation(program, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

  const found = new Map<string, WebGLUniformLocation | null>();
  const at = (name: string) => {
    const known = found.get(name);
    if (known !== undefined) return known;
    const place = gl.getUniformLocation(program, name);
    found.set(name, place);
    return place;
  };

  const units = {
    base: 0,
    tint: 1,
    lights: 2,
    printsBefore: 3,
    printsNow: 4,
  } as const;
  const bind = (unit: keyof typeof units, texture: WebGLTexture) => {
    gl.activeTexture(gl.TEXTURE0 + units[unit]);
    gl.bindTexture(gl.TEXTURE_2D, texture);
  };
  for (const [name, unit] of Object.entries(units))
    gl.uniform1i(at(name), unit);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

  const setSmooth = (smaller: number) => {
    for (const [name, value] of [
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_MIN_FILTER, smaller],
    ] as const)
      gl.texParameteri(gl.TEXTURE_2D, name, value);
  };
  /** Hands a picture over to the graphics chip, and lets go of ours. */
  const upload = (
    unit: "base" | "tint" | "lights",
    texture: WebGLTexture,
    picture: ImageBitmap,
  ) => {
    bind(unit, texture);
    const format = unit === "lights" ? gl.LUMINANCE : gl.RGB;
    gl.texImage2D(gl.TEXTURE_2D, 0, format, format, gl.UNSIGNED_BYTE, picture);
    setSmooth(gl.LINEAR);
    picture.close();
  };

  upload("base", gl.createTexture(), base);
  upload("tint", gl.createTexture(), tint);
  const lights: Partial<Record<WindowName, WebGLTexture>> = {};
  const keepLights = (shape: WindowName, picture: ImageBitmap) => {
    const texture = gl.createTexture();
    upload("lights", texture, picture);
    lights[shape] = texture;
  };
  keepLights(identity.shape, firstLights);

  /* ------------------------------------------------------------- prints */

  const ratios = ratiosOf(view);
  // A phone shows the prints at half of the size.
  const fine = viewName === "phone" ? 0.5 : 1;
  const sharp = gl.getExtension("EXT_texture_filter_anisotropic");

  const newSheet = (unit: "printsBefore" | "printsNow"): Sheet => {
    const texture = gl.createTexture();
    bind(unit, texture);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      sheet.width * fine,
      sheet.height * fine,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      null,
    );
    setSmooth(gl.LINEAR_MIPMAP_LINEAR);
    if (sharp)
      gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return { texture, drawn: {} };
  };
  let before = newSheet("printsBefore");
  let now = newSheet("printsNow");

  const pens = new Map<FaceName, CanvasRenderingContext2D>();
  const penFor = (face: FaceName) => {
    const known = pens.get(face);
    if (known) return known;
    const own = document.createElement("canvas");
    own.width = places[face].width * fine;
    own.height = places[face].height * fine;
    const pen = own.getContext("2d", { alpha: false });
    if (pen) pens.set(face, pen);
    return pen;
  };

  /**
   * Draws the faces that changed since this sheet was last used, as many as
   * fit in the time of one frame. True when all of them are there.
   */
  const drawPrints = (time = drawingTime): boolean => {
    const end = performance.now() + time;
    const missing = faceNames.filter(
      (face) => now.drawn[face] !== printKey(face, shown),
    );
    if (missing.length === 0) return true;
    bind("printsNow", now.texture);
    for (const [i, face] of missing.entries()) {
      const pen = penFor(face);
      if (pen) {
        drawFace(face, pen, shown, words, ratios);
        gl.texSubImage2D(
          gl.TEXTURE_2D,
          0,
          places[face].x * fine,
          places[face].y * fine,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          pen.canvas,
        );
      }
      now.drawn[face] = printKey(face, shown);
      const isLast = i === missing.length - 1;
      if (isLast) gl.generateMipmap(gl.TEXTURE_2D);
      else if (performance.now() > end) return false;
    }
    return true;
  };
  /** The prints on show become the old ones, and new ones come over them. */
  const changePrints = () => {
    // If the change before this one is not drawn yet, its sheet is used again.
    if (arePrintsReady) [before, now] = [now, before];
    bind("printsBefore", before.texture);
    bind("printsNow", now.texture);
    crossed = 0;
    arePrintsReady = false;
  };

  /* -------------------------------------------------------------- state */

  const isTurned = words.language === "ar";
  /** What the visitor chose, and what the prints and the window show yet. */
  let wanted = identity;
  let shown = identity;
  let arePrintsReady = false;
  let crossed = 1;
  let colors = amountsOf(identity);
  let change = { from: colors, to: colors, share: 1 };
  /** The strength of all the light: it goes out while the window changes. */
  let strength = 1;
  const strengthOf: Record<Kind, number> = { a: 1, b: 1, c: 1, milk: 1 };
  let standsOut: Group | null = null;
  let risen: number | null = null;
  const leaning = { x: 0, y: 0, toX: 0, toY: 0 };

  let frame = 0;
  let last = 0;
  let isAwake = true;
  let isLost = false;
  let isClosed = false;

  const placeFaces = () => {
    const { width, height } = canvas;
    const cornersOf: Record<FaceName, (typeof view)["sign"]> = view;
    for (const [i, face] of faceNames.entries()) {
      const names = faceUniforms[i];
      if (!names) continue;
      const corners = isTurned ? mirrored(cornersOf[face]) : cornersOf[face];
      const place = places[face];
      const seen = sizeOf(corners, { width, height });
      gl.uniformMatrix3fv(at(names.flat), false, flatten(corners));
      gl.uniform4f(
        at(names.place),
        place.x / sheet.width,
        place.y / sheet.height,
        place.width / sheet.width,
        place.height / sheet.height,
      );
      gl.uniform2f(
        at(names.pixel),
        1 / Math.max(1, seen.width),
        1 / Math.max(1, seen.height),
      );
    }
  };

  const draw = () => {
    if (isLost || isClosed) return;
    const { width, height } = canvas;
    gl.viewport(0, 0, width, height);
    gl.uniform2f(at("size"), width, height);
    gl.uniform1f(at("turned"), isTurned ? 1 : 0);
    gl.uniform1f(at("baseGain"), view.gain.base);
    gl.uniform2f(at("lean"), leaning.x, leaning.y);
    gl.uniform1f(at("crossed"), smooth(crossed));
    for (const [i, kind] of kinds.entries()) {
      const up =
        risen === null
          ? 1
          : smooth((risen - i * sunrise.between) / sunrise.one);
      const gain = kind === "milk" ? view.gain.milk : view.gain.light;
      const amount = gain * strength * strengthOf[kind] * up;
      const [r, g, b] = colors[kind];
      const name = kind === "milk" ? "colorMilk" : `color${kind.toUpperCase()}`;
      gl.uniform3f(at(name), r * amount, g * amount, b * amount);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  /* ----------------------------------------------------------- movement */

  /** Each part of the picture takes one step. True while it still moves. */
  const steps: readonly ((seconds: number, lasts: number) => boolean)[] = [
    function mixColors(seconds, lasts) {
      if (change.share === 1) return false;
      change.share = lasts ? Math.min(1, change.share + seconds / lasts) : 1;
      colors = mix(change.from, change.to, smooth(change.share));
      return change.share < 1;
    },
    function changeWindow(seconds, lasts) {
      if (shown.shape === wanted.shape) {
        if (strength === 1) return false;
        strength = lasts ? Math.min(1, strength + seconds / lasts) : 1;
        return strength < 1;
      }
      const texture = lights[wanted.shape];
      // Its light is on the way. `prepare` wakes the picture when it is here.
      if (!texture) return false;
      strength = lasts ? Math.max(0, strength - seconds / (lasts * 0.7)) : 0;
      if (strength === 0) {
        shown = wanted;
        bind("lights", texture);
        changePrints();
        if (!lasts) strength = 1;
      }
      return true;
    },
    function crossPrints(seconds, lasts) {
      if (arePrintsReady && crossed === 1) return false;
      if (!arePrintsReady) {
        arePrintsReady = drawPrints(lasts ? drawingTime : Infinity);
        if (lasts) return true;
      }
      crossed = lasts ? Math.min(1, crossed + seconds / lasts) : 1;
      return crossed < 1;
    },
    function standOut(seconds, lasts) {
      let isMoving = false;
      const pull = lasts ? 1 - Math.exp(-seconds * 11) : 1;
      for (const kind of kinds) {
        const goal = standsOut === null ? 1 : kind === standsOut ? 1.25 : 0.42;
        const left = goal - strengthOf[kind];
        strengthOf[kind] =
          Math.abs(left) < 0.002 ? goal : strengthOf[kind] + left * pull;
        isMoving ||= strengthOf[kind] !== goal;
      }
      return isMoving;
    },
    function comeIn(seconds) {
      if (risen === null) return false;
      risen += seconds;
      if (risen >= sunrise.all) risen = null;
      return true;
    },
    function leanOver(seconds) {
      const pull = 1 - Math.exp(-seconds * 6);
      const near = (from: number, to: number) =>
        Math.abs(to - from) < 0.00004 ? to : from + (to - from) * pull;
      leaning.x = near(leaning.x, leaning.toX);
      leaning.y = near(leaning.y, leaning.toY);
      return leaning.x !== leaning.toX || leaning.y !== leaning.toY;
    },
  ];

  const step = (time: number) => {
    const seconds = last ? Math.min(0.05, (time - last) / 1000) : 0.016;
    last = time;
    const lasts = lasting[level()];
    const isMoving = steps
      .map((take) => take(seconds, lasts))
      .some((moves) => moves);
    draw();
    frame = isMoving ? requestAnimationFrame(step) : 0;
    if (!isMoving) last = 0;
  };
  const wake = () => {
    if (frame || !isAwake || isLost || isClosed) return;
    frame = requestAnimationFrame(step);
  };
  const rest = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
  };

  const asked = new Set<WindowName>([identity.shape]);
  const prepare = (shape: WindowName) => {
    if (asked.has(shape)) return;
    asked.add(shape);
    lightsFor(shape).then(
      (picture) => {
        if (isLost || isClosed) return picture.close();
        keepLights(shape, picture);
        const current = lights[shown.shape];
        if (current) bind("lights", current);
        wake();
      },
      () => {
        // The line may be back at the next try.
        asked.delete(shape);
      },
    );
  };

  /* --------------------------------------------------------- first frame */

  [canvas.width, canvas.height] = size();
  bind("printsBefore", before.texture);
  arePrintsReady = drawPrints(Infinity);
  placeFaces();
  draw();

  const lose = (event: Event) => {
    event.preventDefault();
    isLost = true;
    rest();
    onLost();
  };
  canvas.addEventListener("webglcontextlost", lose);
  canvas.addEventListener("webglcontextrestored", onRestored);

  return {
    show(next) {
      const isNewColor = groups.some((group) => next[group] !== wanted[group]);
      const isNewShape = next.shape !== wanted.shape;
      if (!isNewColor && !isNewShape) return;
      wanted = next;
      if (isNewColor) change = { from: colors, to: amountsOf(next), share: 0 };
      if (next.shape !== shown.shape) prepare(next.shape);
      else {
        // Colours only, or back to the window that is still there.
        shown = next;
        changePrints();
      }
      wake();
    },
    light(group) {
      if (group === standsOut) return;
      standsOut = group;
      wake();
    },
    lean(x, y) {
      leaning.toX = x * 0.0045;
      leaning.toY = y * 0.003;
      wake();
    },
    rise() {
      risen = 0;
      draw();
      wake();
    },
    prepare,
    resize() {
      const [width, height] = size();
      if (!width || (canvas.width === width && canvas.height === height))
        return;
      canvas.width = width;
      canvas.height = height;
      placeFaces();
      draw();
    },
    setAwake(next) {
      isAwake = next;
      if (isAwake) wake();
      else rest();
    },
    close() {
      isClosed = true;
      rest();
      canvas.removeEventListener("webglcontextlost", lose);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
