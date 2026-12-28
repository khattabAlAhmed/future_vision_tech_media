// The program that lights the room (spec 0023.6, AC-B3), for WebGL 1 and 2.
//
//   picture = (base + tint * sun) * print
//
// `sun` is the light of the four kinds of glass added together, each in its
// own colour. All of it is worked out as amounts of light, and only the last
// step turns it into the numbers a screen shows.

/** One triangle that covers the whole canvas. */
export const vertexShader = `
attribute vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }`;

/** The names of the faces in the program, in the order of `faceNames`. */
export const faceUniforms = [0, 1, 2, 3].map((i) => ({
  flat: `flat${i}`,
  place: `place${i}`,
  pixel: `pixel${i}`,
}));

const faces = faceUniforms.map(
  ({ flat, place, pixel }) => `
uniform mat3 ${flat};
uniform vec4 ${place};
uniform vec2 ${pixel};`,
);
const laid = faceUniforms.map(
  ({ flat, place, pixel }) => `
  lay(print, spot, ${flat}, ${place}, ${pixel});`,
);

export const fragmentShader = `
precision highp float;

uniform vec2 size;
/* 1 when the room is turned round for Arabic. */
uniform float turned;
/* How far the light has moved with the mouse. */
uniform vec2 lean;

uniform sampler2D base, tint, lights;
uniform float baseGain;
uniform vec3 colorA, colorB, colorC, colorMilk;

/* The prints as they were and as they are, and how far between the two. */
uniform sampler2D printsBefore, printsNow;
uniform float crossed;
${faces.join("")}

const float exposure = 1.3;

vec3 asLight(vec3 shown) { return pow(shown, vec3(2.2)); }

/* One of the four grey pictures that stand on top of each other in one file. */
float lightOf(vec2 at, float layer) {
  float y = (clamp(at.y, 0.0008, 0.9992) + layer) * 0.25;
  return pow(texture2D(lights, vec2(at.x, y)).r, 2.2);
}

/* Lays one print over what is there, with an edge one pixel soft. */
void lay(inout vec3 print, vec2 spot, mat3 face, vec4 place, vec2 pixel) {
  vec3 at = face * vec3(spot, 1.0);
  if (at.z <= 0.0) return;
  vec2 on = at.xy / at.z;
  vec2 edge = min(on, 1.0 - on) / pixel;
  float cover = clamp(min(edge.x, edge.y) + 0.5, 0.0, 1.0);
  if (cover == 0.0) return;
  vec2 from = place.xy + clamp(on, 0.002, 0.998) * place.zw;
  vec3 color = mix(
    texture2D(printsBefore, from).rgb,
    texture2D(printsNow, from).rgb,
    crossed
  );
  print = mix(print, asLight(color), cover);
}

void main() {
  vec2 spot = gl_FragCoord.xy / size;
  spot.y = 1.0 - spot.y;
  vec2 room = vec2(mix(spot.x, 1.0 - spot.x, turned), spot.y);

  /* The light leans, and the window it comes from stays where it is. */
  vec2 lit = room + lean * (1.0 - smoothstep(0.6, 0.86, room.x));
  vec3 sun = colorA * lightOf(lit, 0.0) + colorB * lightOf(lit, 1.0)
    + colorC * lightOf(lit, 2.0) + colorMilk * lightOf(lit, 3.0);

  vec3 print = vec3(1.0);
${laid.join("")}

  vec3 color = asLight(texture2D(base, room).rgb) * baseGain
    + asLight(texture2D(tint, room).rgb) * sun;
  color *= print * exposure;

  /* The tone curve. Bent by the brightest of the three, a strong colour stays
     pure. A little of the usual curve lets it still turn pale near white. */
  float most = max(max(color.r, color.g), max(color.b, 0.0001));
  vec3 usual = color * (1.0 + color * 0.25) / (1.0 + color);
  vec3 pure = color * (1.0 + most * 0.25) / (1.0 + most);
  color = pow(mix(usual, pure, 0.85), vec3(1.0 / 2.2));

  /* Grain under one step of the screen, so the dark wall has no bands. No
     sine: some chips have none for a number as large as a tall canvas gives,
     and the top of the picture went black. */
  float grain = fract(
    52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))
  );
  gl_FragColor = vec4(color + (grain - 0.5) / 255.0, 1.0);
}`;
