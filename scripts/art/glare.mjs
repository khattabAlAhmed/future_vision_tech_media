// The glare a lens and the eye add round bright light: a little of the light,
// spread wide. For one grey picture of light, in bytes, worked out in light.

const NEAR = { share: 0.035, radius: 6 };
const WIDE = { share: 0.045, radius: 34 };

/** The average of `2 * radius + 1` pixels in a row. A running sum, so any width costs the same. */
function blurLines(from, lines, length, step, stride, radius) {
  const to = new Float32Array(from.length);
  const inside = (i) => Math.min(length - 1, Math.max(0, i));
  for (let line = 0; line < lines; line++) {
    const at = (i) => line * stride + inside(i) * step;
    let sum = 0;
    for (let i = -radius; i <= radius; i++) sum += from[at(i)];
    for (let i = 0; i < length; i++) {
      to[at(i)] = sum / (2 * radius + 1);
      sum += from[at(i + radius + 1)] - from[at(i - radius)];
    }
  }
  return to;
}

/** Three plain averages one after another are close to a real soft spot. */
function blur(light, width, height, radius) {
  let soft = light;
  for (let i = 0; i < 3; i++) {
    soft = blurLines(soft, height, width, 1, width, radius);
    soft = blurLines(soft, width, height, width, 1, radius);
  }
  return soft;
}

/** Under one step of 8 bit colour, so soft gradients never band. */
const grain = (x, y) =>
  (52.9829189 * ((x * 0.06711056 + y * 0.00583715) % 1)) % 1;

/** `scale` is how many pixels of the picture make one of the wide room. */
export function withGlare(bytes, width, height, scale) {
  const light = Float32Array.from(bytes, (value) => (value / 255) ** 2.2);
  const near = blur(light, width, height, Math.round(NEAR.radius * scale));
  const wide = blur(light, width, height, Math.round(WIDE.radius * scale));
  const own = 1 - NEAR.share - WIDE.share;
  return Buffer.from(
    light.map((value, i) => {
      const sum = value * own + near[i] * NEAR.share + wide[i] * WIDE.share;
      const byte =
        sum ** (1 / 2.2) * 255 + grain(i % width, Math.floor(i / width));
      return Math.min(255, Math.max(0, byte));
    }),
  );
}
