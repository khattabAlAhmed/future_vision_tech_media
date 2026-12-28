import type { ReactNode } from "react";

import type { Locale } from "@/lib/i18n/editions";

import { marks, type Almond } from "./almonds";
import { Mark, Name, Pattern, outlinesOf } from "./drawings";
import { nameIn, printThickness } from "./names";
import type { Person } from "./people";
import type { WindowName } from "./pictures";

// The six files as drawings (spec 0023.6, AC-B9), from the mark, the name and
// the pattern the visitor made. Their colours come from CSS, so a drawing only
// changes with the window's shape. Every sheet is 460 wide.

interface FileProps {
  shape: WindowName;
  locale: Locale;
}
type Draw = (props: FileProps) => ReactNode;

const width = 460;
const tileId = "bi-file-tile";
const tileFill = `url(#${tileId})`;
const short = (value: number) => Number(value.toFixed(3));

const nameFor = (locale: Locale) => nameIn[locale](printThickness);
/** Where something goes from the side that a line begins at. */
const fromStart =
  (locale: Locale) =>
  (x: number, own = 0) =>
    locale === "ar" ? width - x - own : x;

const Sheet = ({
  height,
  children,
}: {
  height: number;
  children: ReactNode;
}) => <svg viewBox={`0 0 ${width} ${height}`}>{children}</svg>;
const WholePage = () => <path className="bi-paper" d="M0 0H460V400H0Z" />;

/** What a print shop prints with. */
const inks = ["cyan", "magenta", "yellow", "black"] as const;

/** The box as a print shop needs it: its bleed, its marks and its four inks. */
const Printer: Draw = ({ shape, locale }) => {
  const name = nameFor(locale);
  const [x, y, w, h] = [62, 78, 336, 210];
  const bleed = 12;
  const size = 27;
  const whole = `M${x - bleed} ${y - bleed}h${w + bleed * 2}v${h + bleed * 2}h-${w + bleed * 2}Z`;
  const cropMarks = (
    [
      [x, y, -1, -1],
      [x + w, y, 1, -1],
      [x + w, y + h, 1, 1],
      [x, y + h, -1, 1],
    ] as const
  )
    .map(
      ([cx, cy, u, v]) =>
        `M${cx + u * 18} ${cy}h${u * 24}M${cx} ${cy + v * 18}v${v * 24}`,
    )
    .join("");
  const targets = [
    [230, 17],
    [230, 383],
    [22, 194],
    [438, 194],
  ] as const;
  return (
    <Sheet height={400}>
      <defs>
        <Pattern id={tileId} shape={shape} size={56} />
      </defs>
      <WholePage />
      <path className="bi-box-paper" d={whole} />
      <path fill={tileFill} d={whole} />
      <path
        className="bi-fill-a"
        d={`M${x - bleed} ${y + 66}h${w + bleed * 2}v84h-${w + bleed * 2}Z`}
      />
      <Name
        name={name}
        x={x + (w - name.width * size) / 2}
        y={y + 126}
        scale={size}
        className="bi-on-a"
      />
      <g className="bi-hair">
        <path
          d={`${cropMarks}${targets.map(([cx, cy]) => `M${cx} ${cy - 11}v22M${cx - 11} ${cy}h22`).join("")}`}
        />
        {targets.map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="6" />
        ))}
      </g>
      {inks.map((ink, i) => (
        <g key={ink} className={`bi-ink-${ink}`}>
          <path d={`M${62 + i * 40} 334h34v24h-34Z`} />
          <path opacity=".4" d={`M${278 + i * 31} 334h25v24h-25Z`} />
        </g>
      ))}
    </Sheet>
  );
};

/** The points and the arms that lead a cutter round one almond. */
function handlesOf({ x, y, angle, length, width: half }: Almond, size: number) {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const at = [230 + x * size, 215 - y * size] as const;
  const arm = length * size * 0.5;
  const point = (px: number, py: number) =>
    `M${short(px - 4)} ${short(py - 4)}h8v8h-8Z`;
  return [-1, 1].map((side) => {
    const [px, py] = [
      at[0] - sin * half * size * side,
      at[1] - cos * half * size * side,
    ];
    const ends = [-1, 1].map(
      (end) => [px + cos * arm * end, py - sin * arm * end] as const,
    );
    return {
      points:
        point(
          at[0] + cos * length * size * side,
          at[1] - sin * length * size * side,
        ) + point(px, py),
      arm: `M${ends.map(([ex, ey]) => `${short(ex)} ${short(ey)}`).join("L")}`,
      knobs: ends
        .map(
          ([ex, ey]) =>
            `M${short(ex - 2.6)} ${short(ey)}a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0Z`,
        )
        .join(""),
    };
  });
}

/** The sign maker: only the outline, with the points that a cutter follows. */
const SignMaker: Draw = ({ shape }) => {
  const size = 186;
  const handles = marks[shape].flatMap((almond) => handlesOf(almond, size));
  const all = (part: "points" | "arm" | "knobs") =>
    handles.map((handle) => handle[part]).join("");
  return (
    <Sheet height={420}>
      <path
        className="bi-outline"
        transform={`translate(230 215) scale(${size})`}
        d={outlinesOf(shape).join("")}
      />
      <path className="bi-arms" d={all("arm")} />
      <path className="bi-knobs" d={all("knobs")} />
      <path className="bi-points" d={all("points")} />
    </Sheet>
  );
};

/** The developer: one file at three sizes, all of them sharp. */
const Developer: Draw = ({ shape }) => (
  <Sheet height={400}>
    <WholePage />
    <Mark shape={shape} x={168} y={196} r={128} />
    <Mark shape={shape} x={352} y={281} r={38} />
    <Mark shape={shape} x={421} y={308} r={9} />
  </Sheet>
);

/** Social media: the mark with nothing behind it. */
const Social: Draw = ({ shape }) => (
  <Sheet height={400}>
    <defs>
      <pattern
        id="bi-empty"
        width="40"
        height="40"
        patternUnits="userSpaceOnUse"
      >
        <path className="bi-empty-light" d="M0 0H40V40H0Z" />
        <path className="bi-empty-gray" d="M0 0H20V20H0ZM20 20H40V40H20Z" />
      </pattern>
    </defs>
    <path fill="url(#bi-empty)" d="M0 0H460V400H0Z" />
    <Mark shape={shape} x={230} y={200} r={160} />
  </Sheet>
);

/** An employee: a letter with a slide behind it, both ready to fill in. */
const Employee: Draw = ({ shape, locale }) => {
  const name = nameFor(locale);
  const at = fromStart(locale);
  const lines: readonly (readonly [number, number])[] = [
    [128, 96],
    [160, 236],
    [178, 228],
    [196, 236],
    [214, 150],
    [246, 232],
    [264, 236],
    [282, 118],
    [322, 74],
  ];
  return (
    <Sheet height={420}>
      <defs>
        <Pattern id={tileId} shape={shape} size={34} />
      </defs>
      <path className="bi-fill-a" d={`M${at(200, 260)} 150h260v176h-260Z`} />
      <Mark shape={shape} x={at(387)} y={196} r={27} className="bi-on-ground" />
      <Name
        name={name}
        x={at(387) - (name.width * 14) / 2}
        y={262}
        scale={14}
        className="bi-on-a"
      />
      <path
        fill={tileFill}
        opacity=".9"
        d={`M${at(200, 260)} 292h260v34h-260Z`}
      />
      <path className="bi-paper" d={`M${at(18, 296)} 0h296v420h-296Z`} />
      <Mark shape={shape} x={at(72)} y={52} r={24} />
      <Name
        name={name}
        x={at(108, name.width * 15)}
        y={66}
        scale={15}
        className="bi-on-paper"
      />
      <path
        className="bi-lines"
        d={lines
          .map(([y, long]) => `M${at(48, long)} ${y}h${long}v7h-${long}Z`)
          .join("")}
      />
      <path
        fill={tileFill}
        transform="translate(0 386)"
        d={`M${at(18, 296)} 0h296v34h-296Z`}
      />
      <path className="bi-fill-a" d={`M${at(18, 296)} 380h296v6h-296Z`} />
    </Sheet>
  );
};

/** A new designer: the guide, open at a right and a wrong example. */
const Designer: Draw = ({ locale }) => {
  const name = nameFor(locale);
  const at = fromStart(locale);
  const size = Math.min(108 / name.width, 27);
  const captions = [170, 158, 96].flatMap((long, i) =>
    [30, 260].map((x) => `M${at(x, long)} ${256 + i * 16}h${long}v6h-${long}Z`),
  );
  return (
    <Sheet height={340}>
      <path className="bi-cover" d="M4 14H456V338H4Z" />
      <path className="bi-paper" d="M230 14Q120 -6 0 6V326Q120 314 230 334Z" />
      <path
        className="bi-paper bi-paper-shaded"
        d="M230 14Q340 -6 460 6V326Q340 314 230 334Z"
      />
      <path className="bi-fold" d="M230 14V334" />
      <path
        className="bi-fill-a"
        d={`M${at(30, 170)} 52h170v120h-170ZM${at(260, 170)} 52h170v120h-170Z`}
      />
      <Name
        name={name}
        x={at(30, 170) + (170 - name.width * size) / 2}
        y={126}
        scale={size}
        className="bi-on-a"
      />
      <path className="bi-right" d={`M${at(115) - 22} 214l14 15 30 -32`} />
      <g
        transform={`translate(${at(260, 170) + 85} 112) rotate(-11) scale(1.12 .62)`}
      >
        <Name
          name={name}
          x={(-name.width * size) / 2}
          y={14}
          scale={size}
          className="bi-wrong-ink"
        />
      </g>
      <path
        className="bi-wrong"
        d={`M${at(345) - 15} 199l30 30m0 -30l-30 30`}
      />
      <path className="bi-lines" d={captions.join("")} />
    </Sheet>
  );
};

const drawings: Readonly<Record<Person, Draw>> = {
  printer: Printer,
  signMaker: SignMaker,
  developer: Developer,
  social: Social,
  employee: Employee,
  designer: Designer,
};

export function FileDrawing({
  person,
  ...props
}: FileProps & { person: Person }) {
  const Drawing = drawings[person];
  return <Drawing {...props} />;
}
