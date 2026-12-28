import { screenColor, type Rgb } from "./light";
import { planPictures } from "./pictures";

// The light on the plan of the set (spec 0023.7, AC-V2). A lamp has a width,
// so eleven points of it shine, each with hard shadows of its own. Together
// the shadows are soft.

const size = 256;
const points = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5] as const;
/** Half of the beam's opening, as a slope, and how far the light reaches. */
const beam = { open: 0.52, reach: planPictures.plan.rail * 2.2 } as const;

const falloff = [
  [0, 0.95],
  [0.14, 0.8],
  [0.36, 0.42],
  [0.7, 0.18],
  [1, 0],
] as const;

const [middleX, middleY] = planPictures.plan.center;

/** The glass and the teapot: x, y, radius, and how dark the shadow is. */
const things = [
  [middleX, middleY, 0.052, 0.5],
  [0.3805, 0.4867, 0.062, 1],
] as const;

type Pair = readonly [number, number];

/** One point of the lamp, on `sheet`, with the shadows it throws. */
function shine(
  sheet: CanvasRenderingContext2D,
  [x, y]: Pair,
  [wayX, wayY]: Pair,
  slant: number,
  color: string,
) {
  const [sideX, sideY] = [-wayY, wayX];
  const move = (a: number, b: number) => sheet.moveTo(a * size, b * size);
  const line = (a: number, b: number) => sheet.lineTo(a * size, b * size);
  const ray = (slope: number) =>
    line(
      x + (wayX + sideX * slope) * beam.reach,
      y + (wayY + sideY * slope) * beam.reach,
    );

  sheet.globalCompositeOperation = "source-over";
  sheet.globalAlpha = 1;
  sheet.clearRect(0, 0, size, size);
  const light = sheet.createRadialGradient(
    x * size,
    y * size,
    0,
    x * size,
    y * size,
    beam.reach * size,
  );
  for (const [place, strength] of falloff)
    light.addColorStop(place, `rgb(${color} / ${strength})`);
  sheet.fillStyle = light;
  sheet.beginPath();
  move(x, y);
  ray(slant - beam.open);
  ray(slant + beam.open);
  sheet.fill();

  sheet.globalCompositeOperation = "destination-out";
  sheet.fillStyle = "black";
  for (const [thingX, thingY, radius, dark] of things) {
    const [dx, dy] = [thingX - x, thingY - y];
    const far = Math.hypot(dx, dy);
    const [edgeX, edgeY] = [(-dy / far) * radius, (dx / far) * radius];
    const end = (beam.reach * 1.3) / far;
    sheet.globalAlpha = dark;
    sheet.beginPath();
    move(thingX + edgeX, thingY + edgeY);
    line(thingX - edgeX, thingY - edgeY);
    line(x + (dx - edgeX) * end, y + (dy - edgeY) * end);
    line(x + (dx + edgeX) * end, y + (dy + edgeY) * end);
    sheet.fill();
  }
}

/** Draws the lamp's light over the plan. */
export function createPlanLight(
  canvas: HTMLCanvasElement,
): (deg: number, light: Rgb) => void {
  const sheet = document.createElement("canvas");
  for (const each of [canvas, sheet]) each.width = each.height = size;
  const whole = canvas.getContext("2d");
  const one = sheet.getContext("2d");
  if (!whole || !one) return () => {};

  return (deg, light) => {
    const angle = (deg * Math.PI) / 180;
    // From the lamp to the glass.
    const way: Pair = [-Math.sin(angle), Math.cos(angle)];
    const far = planPictures.plan.rail - 0.055;
    const color = screenColor(light);
    whole.clearRect(0, 0, size, size);
    whole.globalCompositeOperation = "lighter";
    whole.globalAlpha = 1 / points.length;
    for (const point of points) {
      const aside = point * 0.0075;
      const from: Pair = [
        middleX - way[0] * far - way[1] * aside,
        middleY - way[1] * far + way[0] * aside,
      ];
      shine(one, from, way, point * 0.035, color);
      whole.drawImage(sheet, 0, 0);
    }
  };
}
