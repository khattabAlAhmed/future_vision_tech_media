import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

// Spec 0002, AC-20. The ESLint guard in eslint.config.mjs keeps every GROQ
// language pick in the one spelling TypeGen types as a plain field.

const eslint = new ESLint();
const filePath = "src/sanity/lib/lint-guard-sample.ts";

async function restrictedMessages(code: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? [])
    .filter((message) => message.ruleId === "no-restricted-syntax")
    .map((message) => message.message);
}

describe("GROQ language pick lint guard", () => {
  // covers: AC-20
  it("allows the select spelling with an ar arm", async () => {
    const code =
      'export const q = `{ "title": select($locale == "ar" => title.ar, title.en) }`;\n';
    expect(await restrictedMessages(code)).toEqual([]);
  }, 30_000);

  // covers: AC-20
  it("rejects the bracket form", async () => {
    const code = 'export const q = `{ "title": title[$locale] }`;\n';
    expect(await restrictedMessages(code)).toEqual([
      expect.stringContaining("not x[$locale]"),
    ]);
  }, 30_000);

  // covers: AC-20
  it("rejects an en arm", async () => {
    const code =
      'export const q = `{ "title": select($locale == "en" => title.en, title.ar) }`;\n';
    expect(await restrictedMessages(code)).toEqual([
      expect.stringContaining('Only the "ar" arm'),
    ]);
  }, 30_000);

  // covers: AC-20
  it("never checks comments", async () => {
    const code =
      '// title[$locale] and select($locale == "en" => x) are wrong\nexport const q = 1;\n';
    expect(await restrictedMessages(code)).toEqual([]);
  }, 30_000);

  it("catches the bracket form in an interpolated template piece too", async () => {
    const code =
      'const a = "x";\nexport const q = `${a} { "t": title[ $locale ] }`;\n';
    expect(await restrictedMessages(code)).toHaveLength(1);
  }, 30_000);
});
