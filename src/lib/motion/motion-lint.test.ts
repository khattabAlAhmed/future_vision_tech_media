import { ESLint } from "eslint";
import { beforeAll, describe, expect, it } from "vitest";

// The device motion variant guard in eslint.config.mjs (spec 0005, AC-12),
// run through the real project config on code that never touches the disk.

const eslint = new ESLint({ cwd: process.cwd() });

// Loading the project config takes seconds, more when lint test files run in
// parallel; do it once, outside the per test timeout.
beforeAll(
  () => eslint.calculateConfigForFile("src/components/sample.tsx"),
  30_000,
);

const ruleMessage = /instead of motion-safe: or motion-reduce:/;

async function motionErrors(
  code: string,
  filePath = "src/components/sample.tsx",
) {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).filter((message) =>
    ruleMessage.test(message.message),
  );
}

function jsx(attribute: string) {
  return `export function Sample() {\n  return <div ${attribute} />;\n}\n`;
}

describe("device motion variant lint rule", () => {
  // covers: AC-12
  it.each([
    "motion-safe:animate-spin",
    "motion-reduce:transition-none",
    "flex md:motion-safe:translate-x-2",
  ])('fails className="%s"', async (classes) => {
    expect(await motionErrors(jsx(`className="${classes}"`))).toHaveLength(1);
  });

  it.each([
    "motion-full:translate-y-2",
    "motion-light:opacity-100 motion-still:transition-none",
    "flex gap-4",
  ])('passes className="%s"', async (classes) => {
    expect(await motionErrors(jsx(`className="${classes}"`))).toEqual([]);
  });

  it("checks plain string literals and template parts", async () => {
    const code = `export const a = "motion-safe:animate-pulse";\nexport const b = \`flex \${String(1)} motion-reduce:hidden\`;\n`;
    expect(await motionErrors(code)).toHaveLength(2);
  });

  it("only checks .tsx files under src", async () => {
    const code = `export const a = "motion-safe:animate-pulse";\n`;
    expect(await motionErrors(code, "src/lib/sample.ts")).toEqual([]);
  });
});
