// The landmark hero's WebGL2 side (spec 0022): it owns the graphics memory,
// the state of the world and one `draw`. When to draw, and the visitor's
// pointer, are live.ts's work. scripts/art/hero-stills.mjs draws the still
// pictures with this same file.

import {
  cameraFor,
  project,
  restPose,
  seenBoxes,
  type Camera,
  type Pose,
  type View,
} from "./camera";
import {
  ease,
  lookAt,
  multiply,
  normalize,
  orthographic,
  type Vec2,
  type Vec3,
} from "./math";
import { boxMesh, boxParts, vMesh, vStride } from "./mesh";
import { pick, type Pick } from "./pick";
import {
  reaction,
  reactionSeconds,
  type Place,
  type WorldName,
} from "./pieces";
import { paints, programSources, type ProgramName } from "./shaders";
import { buildWorld, groupAt, placesOf, stride, vPlace } from "./world";

type Program = {
  program: WebGLProgram;
  at: Partial<Record<string, WebGLUniformLocation>>;
};

/** A wave of light over the ground. It waits while its age is under zero. */
interface Ring {
  x: number;
  z: number;
  age: number;
  strength: number;
}

/** What the visitor's pointer asks for; the world eases toward it. */
export interface Wish {
  day: number;
  /** The pointer across the picture, -1 to 1, y up. */
  look: Vec2;
  orbit: number;
  dive: number;
  /** Whether the pointer lights the ground, and where. */
  lamp: 0 | 1;
  ground: Vec3;
  /** The place under the pointer, or -1. */
  hover: number;
  isOverV: boolean;
}

export type SceneStatus = "building" | "ready" | "failed";

export interface Scene {
  gl: WebGL2RenderingContext;
  places: readonly Place[];
  wish: Wish;
  status: () => SceneStatus;
  /** The canvas's own size, in pixels, and what it shows. */
  setView: (view: View, width: number, height: number) => void;
  /** Moves the world on by some seconds. */
  step: (dt: number) => void;
  draw: () => void;
  /** What is under a point of the canvas, 0 to 1 from its top left. */
  pick: (x: number, y: number) => Pick;
  /** Where a place's label goes: just over its top. */
  labelAt: (index: number) => Vec2;
  /** Starts a place's own reaction. */
  wake: (index: number) => void;
  /** The wings open and close once, with one wave of light. */
  openWings: () => void;
  wave: (x: number, z: number) => void;
  /** Whether something a visitor started, or a fade, is still going on. */
  isBusy: () => boolean;
  /** On the way to another theme or angle, which a pause must not cut short. */
  isTurning: () => boolean;
  free: () => void;
}

/** The moment the still pictures show, in seconds of the world's clock. */
export const stillTime = 6;

/** The glow was tuned on a picture this many pixels tall. */
const glowRows = 810;

/** Seconds until a wave of light is too weak to see. */
const ringSeconds = 5;
const wingSeconds = 2;
const blinkSeconds = 0.42;
const shadowSize = 2048;
/** Longer ago than anything lasts. */
const longAgo = 99;

const sun: Vec3 = normalize([-0.22, 0.42, -0.62]);
const sunView = multiply(
  orthographic(12, 1, 50),
  lookAt([sun[0] * 24, sun[1] * 24, sun[2] * 24 - 2], [0, 0, -2]),
);

function startProgram(
  gl: WebGL2RenderingContext,
  [vertex, fragment]: readonly [string, string],
): WebGLProgram {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) continue;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    // Goes with its program.
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  return program;
}

function locate(gl: WebGL2RenderingContext, program: WebGLProgram): Program {
  const count: number = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  const names = Array.from({ length: count }, (_, i) =>
    gl.getActiveUniform(program, i)?.name.replace("[0]", ""),
  );
  return {
    program,
    at: Object.fromEntries(
      names.flatMap((name) => {
        const place = name && gl.getUniformLocation(program, name);
        return place ? [[name, place]] : [];
      }),
    ),
  };
}

interface Targets {
  textures: WebGLTexture[];
  buffers: WebGLFramebuffer[];
  samples: WebGLRenderbuffer[];
}

export function createScene(
  canvas: HTMLCanvasElement,
  {
    world,
    day,
    view: firstView,
    keep = false,
    antialias = 4,
  }: {
    world: WorldName;
    day: 0 | 1;
    view: View;
    /** Keeps the drawing readable after the frame, for the still pictures. */
    keep?: boolean;
    antialias?: number;
  },
): Scene | null {
  const context = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: "high-performance",
    // A browser drawing without a graphics chip keeps the still picture.
    failIfMajorPerformanceCaveat: true,
    preserveDrawingBuffer: keep,
  });
  if (!context) return null;
  const gl = context;
  const places = placesOf(world);
  const boxes = buildWorld(world);

  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const started = Object.entries(programSources).map(
    ([name, source]) =>
      [name as ProgramName, startProgram(gl, source)] as const,
  );
  const programs: Partial<Record<ProgramName, Program>> = {};
  let status: SceneStatus = "building";

  // ---------------------------------------------------------- what is drawn

  const buffer = (data: Float32Array | null) => {
    const made = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, made);
    if (data) gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return made;
  };
  /** Points the shader's inputs at a buffer: input, how many, from where. */
  const attributes = (
    layout: readonly (readonly [number, number, number])[],
    size: number,
    offset = 0,
    perBox = false,
  ) => {
    for (const [input, count, from] of layout) {
      gl.enableVertexAttribArray(input);
      gl.vertexAttribPointer(
        input,
        count,
        gl.FLOAT,
        false,
        size * 4,
        (offset + from) * 4,
      );
      if (perBox) gl.vertexAttribDivisor(input, 1);
    }
  };

  const boxBuffer = buffer(boxMesh());
  const pieces = buffer(null);
  const wings = vMesh();
  const wingBuffer = buffer(wings);
  const boardBuffer = buffer(
    new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]),
  );
  const [placeShape, groundShape, wingShape, boardShape, noShape] = [
    gl.createVertexArray(),
    gl.createVertexArray(),
    gl.createVertexArray(),
    gl.createVertexArray(),
    gl.createVertexArray(),
  ];
  gl.bindVertexArray(wingShape);
  gl.bindBuffer(gl.ARRAY_BUFFER, wingBuffer);
  attributes(
    [
      [0, 3, 0],
      [1, 3, 3],
      [2, 2, 6],
    ],
    vStride,
  );
  gl.bindVertexArray(boardShape);
  gl.bindBuffer(gl.ARRAY_BUFFER, boardBuffer);
  attributes([[0, 2, 0]], 2);

  let placeCount = 0;
  let groundCount = 0;
  /** Loads the boxes this view can show: the places first, front to back. */
  const loadBoxes = ({ shape, shift }: View) => {
    const seen = seenBoxes(boxes, shape, shift);
    const all = Array.from({ length: seen.length / stride }, (_, i) =>
      seen.subarray(i * stride, (i + 1) * stride),
    );
    const nearFirst = (a: Float32Array, b: Float32Array) =>
      (b[2] ?? 0) - (a[2] ?? 0);
    const ofPlaces = all.filter((box) => box[groupAt]).toSorted(nearFirst);
    const ofGround = all.filter((box) => !box[groupAt]).toSorted(nearFirst);
    placeCount = ofPlaces.length;
    groundCount = ofGround.length;
    const data = new Float32Array(seen.length);
    [...ofPlaces, ...ofGround].forEach((box, i) => data.set(box, i * stride));
    gl.bindBuffer(gl.ARRAY_BUFFER, pieces);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    for (const [shapeOf, from] of [
      [placeShape, 0],
      [groundShape, placeCount],
    ] as const) {
      gl.bindVertexArray(shapeOf);
      gl.bindBuffer(gl.ARRAY_BUFFER, boxBuffer);
      attributes(
        [
          [0, 3, 0],
          [1, 3, 3],
        ],
        6,
      );
      gl.bindBuffer(gl.ARRAY_BUFFER, pieces);
      attributes(
        [
          [2, 3, 0],
          [3, 3, 3],
          [4, 3, 6],
          [5, 4, 9],
        ],
        stride,
        from * stride,
        true,
      );
    }
    gl.bindVertexArray(null);
  };

  // --------------------------------------------------------- where it lands

  const texture = (width: number, height: number, inside: number) => {
    const made = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, made);
    gl.texStorage2D(gl.TEXTURE_2D, 1, inside, width, height);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return made;
  };
  const target = (made: WebGLTexture, attachment: number) => {
    const frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, attachment, gl.TEXTURE_2D, made, 0);
    return frame;
  };

  const shadowMap = texture(shadowSize, shadowSize, gl.DEPTH_COMPONENT24);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_COMPARE_MODE,
    gl.COMPARE_REF_TO_TEXTURE,
  );
  const shadowFrame = target(shadowMap, gl.DEPTH_ATTACHMENT);
  gl.drawBuffers([gl.NONE]);

  let width = 0;
  let height = 0;
  let targets: Targets | null = null;
  const freeTargets = () => {
    targets?.textures.forEach((made) => gl.deleteTexture(made));
    targets?.buffers.forEach((made) => gl.deleteFramebuffer(made));
    targets?.samples.forEach((made) => gl.deleteRenderbuffer(made));
    targets = null;
  };
  /** The glow is blurred at a quarter and at a sixteenth of the size. */
  const part = (side: number, shrink: number) => Math.max(1, side >> shrink);
  const makeTargets = () => {
    freeTargets();
    const many = Math.min(antialias, gl.getParameter(gl.MAX_SAMPLES) as number);
    const store = (format: number) => {
      const made = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, made);
      gl.renderbufferStorageMultisample(
        gl.RENDERBUFFER,
        many,
        format,
        width,
        height,
      );
      return made;
    };
    const samples = [store(gl.RGBA8), store(gl.DEPTH_COMPONENT24)] as const;
    const main = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, main);
    gl.framebufferRenderbuffer(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.RENDERBUFFER,
      samples[0],
    );
    gl.framebufferRenderbuffer(
      gl.FRAMEBUFFER,
      gl.DEPTH_ATTACHMENT,
      gl.RENDERBUFFER,
      samples[1],
    );
    const textures = [0, 2, 2, 4, 4].map((shrink) =>
      texture(part(width, shrink), part(height, shrink), gl.RGBA8),
    );
    targets = {
      textures,
      samples: [...samples],
      buffers: [
        main,
        ...textures.map((made) => target(made, gl.COLOR_ATTACHMENT0)),
      ],
    };
  };

  // -------------------------------------------------------- the world's state

  const wish: Wish = {
    day,
    look: [0, 0],
    orbit: 0,
    dive: 0,
    lamp: 0,
    ground: [0, 0, 0],
    hover: -1,
    isOverV: false,
  };
  let time = stillTime;
  let now = {
    day: day as number,
    look: [0, 0] as Vec2,
    drift: [0, 0] as Vec2,
    orbit: 0,
    overV: 0,
    ground: [0, 0, 0] as Vec3,
  };
  let lamp = 0;
  let sinceWings = longAgo;
  let groups = places.map(() => ({ since: longAgo, hover: 0 }));
  let waves: readonly Ring[] = [];
  let view = firstView;
  let camera: Camera = cameraFor(view, restPose);

  const addWave = (x: number, z: number, strength: number, age = 0) => {
    // The shader knows four.
    waves = [...waves.slice(-3), { x, z, age, strength }];
  };
  const isRolling = (ring: Ring) => ring.age >= 0 && ring.age < ringSeconds;
  /** The same wave as `rings` in the shader, at one point. */
  const waveAt = (x: number, z: number) =>
    waves
      .filter(isRolling)
      .reduce(
        (sum, ring) =>
          sum +
          ring.strength *
            Math.exp(
              -((Math.hypot(x - ring.x, z - ring.z) - ring.age * 6.5) ** 2) *
                2.6 -
                ring.age * 1.1,
            ),
        0,
      );
  const clock = (since: number) =>
    since < reactionSeconds ? since / reactionSeconds : 0;
  const wingsOpen = () =>
    sinceWings < wingSeconds
      ? Math.sin((sinceWings / wingSeconds) ** 0.7 * Math.PI)
      : 0;
  const pose = (): Pose => ({
    orbit: now.orbit,
    drift: now.drift,
    dive: wish.dive,
  });

  const step = (dt: number) => {
    time += dt;
    sinceWings += dt;
    waves = waves
      .map((ring) => ({ ...ring, age: ring.age + dt }))
      .filter((ring) => ring.age < ringSeconds);
    groups = groups.map((group, i) => ({
      since: group.since + dt,
      hover: ease(group.hover, wish.hover === i ? 1 : 0, 7, dt),
    }));
    // The lamp goes out completely, so its work in the shader stops too.
    lamp = ease(lamp, wish.lamp, 4, dt);
    if (!wish.lamp && lamp < 0.004) lamp = 0;
    const toward = (from: Vec2, to: Vec2, rate: number): Vec2 => [
      ease(from[0], to[0], rate, dt),
      ease(from[1], to[1], rate, dt),
    ];
    const gone = Math.abs(now.day - wish.day) < 0.003;
    now = {
      day: gone ? wish.day : ease(now.day, wish.day, 2.2, dt),
      look: toward(now.look, wish.look, 7),
      drift: toward(now.drift, wish.look, 3),
      orbit: ease(now.orbit, wish.orbit, 5, dt),
      overV: ease(now.overV, wish.isOverV ? 1 : 0, 6, dt),
      ground: [
        ease(now.ground[0], wish.ground[0], 9, dt),
        ease(now.ground[1], wish.ground[1], 9, dt),
        ease(now.ground[2], wish.ground[2], 9, dt),
      ],
    };
  };

  // --------------------------------------------------------------- drawing

  const setProgram = (name: ProgramName): Program["at"] => {
    const program = programs[name];
    if (!program) return {};
    gl.useProgram(program.program);
    return program.at;
  };
  const number = (at: WebGLUniformLocation | undefined, value: number) =>
    gl.uniform1f(at ?? null, value);

  /** Everything the world's shaders read, for one of them. */
  const setWorld = (name: ProgramName) => {
    const at = setProgram(name);
    gl.uniformMatrix4fv(at.uVP ?? null, false, camera.viewProjection);
    gl.uniformMatrix4fv(at.uSunVP ?? null, false, sunView);
    if (at.uInv) gl.uniformMatrix4fv(at.uInv, false, camera.inverse);
    gl.uniform3fv(at.uEyePos ?? null, camera.eye);
    gl.uniform3fv(at.uSun ?? null, sun);
    gl.uniform3fv(at.uPointer3 ?? null, now.ground);
    number(at.uTime, time);
    number(at.uDay, now.day);
    number(at.uLamp, lamp);
    number(at.uOpen, wingsOpen());
    number(at.uVHover, now.overV);
    number(
      at.uBlink,
      sinceWings < blinkSeconds
        ? Math.sin((sinceWings / blinkSeconds) * Math.PI)
        : 0,
    );
    gl.uniform2fv(at.uLook ?? null, now.look);
    if (at.uBody || at.uSunC)
      for (const [paint, value] of Object.entries(paints(now.day)))
        gl.uniform3fv(at[paint] ?? null, value);
    if (at.uGroups) {
      const four = places.flatMap((place, i) => {
        const { since = longAgo, hover = 0 } = groups[i] ?? {};
        return [waveAt(place.x, place.z), clock(since), hover, place.react];
      });
      gl.uniform4fv(at.uGroups, [0, 0, 0, 0, ...four, 0, 0, 0, 0]);
    }
    if (at.uCenters) {
      const middles = places.flatMap(({ x, base, z }) => [x, base, z]);
      gl.uniform3fv(at.uCenters, [0, 0, 0, ...middles, 0, 0, 0]);
    }
    if (at.uRings) {
      const rolling = waves.filter(isRolling);
      const four = [0, 1, 2, 3].flatMap((i) => {
        const ring = rolling[i];
        return ring ? [ring.x, ring.z, ring.age, ring.strength] : [0, 0, 0, 0];
      });
      gl.uniform4fv(at.uRings, four);
      gl.uniform1i(at.uRinging ?? null, rolling.length ? 1 : 0);
    }
    gl.uniform1i(at.uShadowMap ?? null, 0);
  };

  const drawBoxes = (ground: { first: number; count: number }) => {
    gl.enable(gl.CULL_FACE);
    const { first, count } = boxParts.all;
    gl.bindVertexArray(placeShape);
    gl.drawArraysInstanced(gl.TRIANGLES, first, count, placeCount);
    gl.bindVertexArray(groundShape);
    gl.drawArraysInstanced(
      gl.TRIANGLES,
      ground.first,
      ground.count,
      groundCount,
    );
    gl.disable(gl.CULL_FACE);
  };
  const drawWings = () => {
    gl.bindVertexArray(wingShape);
    gl.drawArrays(gl.TRIANGLES, 0, wings.length / vStride);
  };

  let frame = 0;
  let shadowOf = "";
  /** The sun's view, again only when something that throws a shadow moved. */
  const drawShadows = () => {
    frame += 1;
    const moved = [
      wingsOpen(),
      lamp,
      ...(lamp > 0 ? now.ground : []),
      ...groups.flatMap(({ since, hover }) => [clock(since), hover]),
      ...waves.filter(isRolling).map((ring) => ring.age),
    ]
      .map((value) => value.toFixed(2))
      .join();
    if (moved === shadowOf || (shadowOf && frame % 2)) return;
    shadowOf = moved;
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFrame);
    gl.viewport(0, 0, shadowSize, shadowSize);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    setWorld("boxShadow");
    drawBoxes(boxParts.toSun);
    setWorld("vShadow");
    drawWings();
  };

  const blur = (made: Targets) => {
    const at = setProgram("blur");
    gl.bindVertexArray(noShape);
    gl.uniform1i(at.t ?? null, 0);
    // As wide on the picture, however many pixels that is.
    const unit = view.frame / view.height / glowRows;
    const across = (unit * height) / width;
    const passes = [
      [0, 1, 2, across * 2.16, 0],
      [1, 2, 2, 0, unit * 3.24],
      [2, 3, 4, across * 10, 0],
      [3, 4, 4, 0, unit * 10],
    ] as const;
    for (const [from, to, shrink, dx, dy] of passes) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, made.buffers[to + 1] ?? null);
      gl.viewport(0, 0, part(width, shrink), part(height, shrink));
      gl.bindTexture(gl.TEXTURE_2D, made.textures[from] ?? null);
      gl.uniform2f(at.d ?? null, dx, dy);
      gl.uniform1i(at.pick ?? null, from === 0 ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };

  const draw = () => {
    if (status !== "ready" || !width || !height) return;
    if (!targets) makeTargets();
    const made = targets as Targets | null;
    if (!made) return;
    camera = cameraFor(view, pose());

    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.activeTexture(gl.TEXTURE0);
    drawShadows();

    gl.bindFramebuffer(gl.FRAMEBUFFER, made.buffers[0] ?? null);
    gl.viewport(0, 0, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.bindTexture(gl.TEXTURE_2D, shadowMap);
    setWorld("box");
    drawBoxes(boxParts.toViewer);
    setWorld("v");
    drawWings();
    // The sky last, only where nothing else is, then the eye over it.
    setWorld("sky");
    gl.bindVertexArray(noShape);
    gl.depthFunc(gl.LEQUAL);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthFunc(gl.LESS);
    setWorld("eye");
    gl.bindVertexArray(boardShape);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);
    gl.depthMask(false);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);

    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, made.buffers[0] ?? null);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, made.buffers[1] ?? null);
    gl.blitFramebuffer(
      ...([0, 0, width, height] as const),
      ...([0, 0, width, height] as const),
      gl.COLOR_BUFFER_BIT,
      gl.NEAREST,
    );
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [
      gl.COLOR_ATTACHMENT0,
      gl.DEPTH_ATTACHMENT,
    ]);
    blur(made);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    const at = setProgram("last");
    for (const [unit, [index, name]] of [
      [0, "t"] as const,
      [2, "b"] as const,
      [4, "b2"] as const,
    ].entries()) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, made.textures[index] ?? null);
      gl.uniform1i(at[name] ?? null, unit);
    }
    number(at.uDay, now.day);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    for (const unit of [2, 1, 0]) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, null);
    }
  };

  loadBoxes(view);

  const isTurning = () =>
    now.day !== wish.day || Math.abs(now.orbit - wish.orbit) > 0.002;

  return {
    gl,
    places,
    wish,
    status: () => {
      if (status !== "building") return status;
      // Asked for, never waited for: building them takes a second or two on
      // some machines, and the page must stay quick meanwhile.
      const isDone = started.every(
        ([, program]) =>
          !parallel ||
          gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR),
      );
      if (!isDone) return status;
      const isGood = started.every(([, program]) =>
        gl.getProgramParameter(program, gl.LINK_STATUS),
      );
      if (isGood)
        for (const [name, program] of started)
          programs[name] = locate(gl, program);
      status = isGood ? "ready" : "failed";
      return status;
    },
    setView: (next, pixelWidth, pixelHeight) => {
      if (next.shape !== view.shape || next.shift !== view.shift)
        loadBoxes(next);
      view = next;
      camera = cameraFor(view, pose());
      if (pixelWidth === width && pixelHeight === height) return;
      width = pixelWidth;
      height = pixelHeight;
      canvas.width = width;
      canvas.height = height;
      freeTargets();
    },
    step,
    draw,
    pick: (x, y) => pick(camera, places, x, y),
    labelAt: (index) => {
      const place = places[index];
      return place
        ? project(camera, [place.x, place.base + place.h + 0.25, place.z])
        : [0, 0];
    },
    wake: (index) => {
      const place = places[index];
      const group = groups[index];
      if (!place || !group || group.since < reactionSeconds) return;
      groups = groups.map((other, i) =>
        i === index ? { ...other, since: 0 } : other,
      );
      const [dx, dz] = place.ringAt ?? [0, 0];
      const isSeaside = place.react === reaction.sea;
      addWave(place.x + dx, place.z + dz, isSeaside ? 1.5 : 0.7);
      if (isSeaside) addWave(place.x, place.z + 0.5, 1.1, -0.42);
    },
    openWings: () => {
      sinceWings = 0;
      addWave(vPlace.x, vPlace.z, 1.2);
    },
    wave: (x, z) => addWave(x, z, 1),
    isBusy: () =>
      sinceWings < wingSeconds ||
      waves.length > 0 ||
      isTurning() ||
      groups.some(({ since }) => since < reactionSeconds),
    isTurning,
    free: () => {
      if (gl.isContextLost()) return;
      freeTargets();
      gl.deleteTexture(shadowMap);
      gl.deleteFramebuffer(shadowFrame);
      for (const made of [boxBuffer, pieces, wingBuffer, boardBuffer])
        gl.deleteBuffer(made);
      for (const made of [
        placeShape,
        groundShape,
        wingShape,
        boardShape,
        noShape,
      ])
        gl.deleteVertexArray(made);
      for (const [, program] of started) gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
