import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";
import type { CSSProperties, ReactElement } from "react";

import { brandHex } from "@/lib/brand/colors";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import { editions, type Locale } from "@/lib/i18n/editions";
import { compactBrand } from "@/lib/nav/nav";

import { visualText } from "./arabic-visual";
import type { ShareKind } from "./share-art";
import { sharePicture } from "./share-drawing";
import { shareImageSize } from "./share-image";

// The art share image itself (spec 0021.1, AC-R14): one picture, one short
// title and the brand name. No claim, number, office or price.

const fontFiles = [
  { file: "IBMPlexSansArabic-Bold.ttf", weight: 700 },
  { file: "IBMPlexSansArabic-Medium.ttf", weight: 500 },
] as const;
const fontFamily = "IBM Plex Sans Arabic";

// Read once, on the first image. next.config.ts traces the folder into the
// deployed function. A failed read is forgotten, so the next request retries.
let fonts: Promise<{ data: Buffer; weight: 500 | 700 }[]> | null = null;
function readFonts() {
  fonts ??= Promise.all(
    fontFiles.map(async ({ file, weight }) => ({
      data: await readFile(join(process.cwd(), "src/assets/fonts", file)),
      weight,
    })),
  ).catch((error: unknown) => {
    fonts = null;
    throw error;
  });
  return fonts;
}

/** How far Plex's own anchors lift a mark off its letter, in em. */
const markLift = 0.14;

/** One line of text, with Arabic shaped and its vowel marks in place. */
function Line({ text, style }: { text: string; style: CSSProperties }) {
  const visual = visualText(text);
  return (
    <div
      style={{
        display: "flex",
        position: "relative",
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {visual.text}
      {visual.marks.map(({ mark, before }) => (
        <div
          key={before}
          style={{
            display: "flex",
            position: "absolute",
            left: 0,
            top: `${-markLift}em`,
          }}
        >
          <div style={{ display: "flex", color: "transparent" }}>{before}</div>
          {/* A mark has no width, and satori skips an empty box. */}
          <div style={{ display: "flex" }}>{`${mark}\u00a0`}</div>
        </div>
      ))}
    </div>
  );
}

const accents = {
  built: brandHex["amber-400"],
  seen: brandHex["coral-400"],
} as const;

function words(kind: ShareKind, locale: Locale, brand: string): ReactElement {
  const align = editions[locale].dir === "rtl" ? "flex-end" : "flex-start";
  const column: CSSProperties = {
    display: "flex",
    flexDirection: "column",
    alignItems: align,
  };
  if (kind === "default") {
    const name = compactBrand(brand);
    const trade = brand.split(" | ")[1]?.trim();
    // A two word name stacks, so it can be set large.
    const parts = name.split(" ");
    const lines = parts.length === 2 ? parts : [name];
    return (
      <div style={{ ...column, height: "100%", justifyContent: "center" }}>
        {lines.map((text) => (
          <Line
            key={text}
            text={text}
            style={{ fontSize: 124, fontWeight: 700, lineHeight: 1.12 }}
          />
        ))}
        {trade ? (
          <Line
            text={trade}
            style={{
              marginTop: 28,
              fontSize: 48,
              fontWeight: 500,
              color: brandHex["turquoise-400"],
            }}
          />
        ) : null}
      </div>
    );
  }
  const { ui, seo } = dictionaryFor(locale);
  return (
    <div style={{ ...column, height: "100%", justifyContent: "space-between" }}>
      <div style={{ ...column }}>
        <Line
          text={ui.shell.door[kind].name}
          style={{
            fontSize: 150,
            fontWeight: 700,
            lineHeight: 1.2,
            color: accents[kind],
          }}
        />
        <Line
          text={seo.side[kind]}
          style={{ marginTop: 12, fontSize: 48, fontWeight: 500 }}
        />
      </div>
      <Line
        text={brand}
        style={{
          fontSize: 28,
          fontWeight: 500,
          lineHeight: 1,
          color: brandHex["slate-300"],
        }}
      />
    </div>
  );
}

export interface ShareCard {
  body: ArrayBuffer | Uint8Array<ArrayBuffer>;
  type: "image/png" | "image/jpeg";
}

/**
 * The generator only writes PNG, and a rendered emblem makes that 400 to 800
 * KB; WhatsApp drops previews over about 300. So a card with an emblem goes
 * out as a JPEG. sharp comes with Next.js; where it cannot load, the heavier
 * PNG still shows.
 */
async function lighten(png: ArrayBuffer): Promise<ShareCard> {
  try {
    const { default: sharp } = await import("sharp");
    const jpeg = await sharp(png)
      .flatten({ background: brandHex["ink-950"] })
      .jpeg({ quality: 84, chromaSubsampling: "4:4:4", progressive: true })
      .toBuffer();
    return { body: new Uint8Array(jpeg), type: "image/jpeg" };
  } catch (error) {
    console.error("Writing the share image as a JPEG failed.", error);
    return { body: png, type: "image/png" };
  }
}

/** Draws the picture and waits for its bytes, so a failure throws here. */
export async function renderShareCard(
  kind: ShareKind,
  locale: Locale,
  brand: string,
): Promise<ShareCard> {
  const { dir } = editions[locale];
  const picture = await sharePicture(kind, dir);
  const image = new ImageResponse(
    <div
      style={{
        display: "flex",
        position: "relative",
        width: "100%",
        height: "100%",
        padding: "56px 72px 28px",
        justifyContent: dir === "rtl" ? "flex-end" : "flex-start",
        fontFamily,
        color: brandHex["paper-50"],
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- drawn by satori, not a page */}
      <img
        alt=""
        src={picture}
        width={shareImageSize.width}
        height={shareImageSize.height}
        style={{ position: "absolute", top: 0, left: 0 }}
      />
      {words(kind, locale, brand)}
    </div>,
    {
      ...shareImageSize,
      fonts: (await readFonts()).map((font) => ({
        ...font,
        name: fontFamily,
        style: "normal" as const,
      })),
    },
  );
  const png = await image.arrayBuffer();
  return kind === "default" ? { body: png, type: "image/png" } : lighten(png);
}
