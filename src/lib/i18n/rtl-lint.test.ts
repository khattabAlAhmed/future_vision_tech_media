import { ESLint } from "eslint";
import { beforeAll, describe, expect, it } from "vitest";

// The physical direction guard in eslint.config.mjs (spec 0003, AC-13), run
// through the real project config on code that never touches the disk.

const eslint = new ESLint({ cwd: process.cwd() });

// Loading the project config takes seconds, more when lint test files run in
// parallel; do it once, outside the per test timeout.
beforeAll(
  () => eslint.calculateConfigForFile("src/components/sample.tsx"),
  30_000,
);

const ruleMessage = /Use logical classes/;

async function directionErrors(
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

describe("physical direction lint rule", () => {
  // covers: AC-13
  it.each([
    "ml-4",
    "mr-2",
    "pl-4",
    "pr-0",
    "md:-left-2",
    "right-0",
    "text-right",
    "text-left",
    "border-l-lime-500",
    "border-r",
    "rounded-l-lg",
    "rounded-tr",
    "scroll-ml-4",
    "float-left",
    "clear-right",
    "flex hover:pl-2 gap-4",
  ])('fails className="%s"', async (classes) => {
    expect(await directionErrors(jsx(`className="${classes}"`))).toHaveLength(
      1,
    );
  });

  it.each([
    "ms-4",
    "me-2 ps-4 pe-0",
    "start-0 end-0",
    "text-start",
    "border-lime-500",
    "border-s rounded-s-lg",
    "rounded-lg",
    "pre whitespace-pre",
    "mx-auto px-6 py-2",
    "list-image-none",
  ])('passes className="%s"', async (classes) => {
    expect(await directionErrors(jsx(`className="${classes}"`))).toEqual([]);
  });

  it("checks template literal parts of className", async () => {
    const code = jsx("className={`flex ${String(1)} pl-4`}");
    expect(await directionErrors(code)).toHaveLength(1);
  });

  it.each(["cn", "clsx", "cva"])(
    "checks string arguments of %s",
    async (name) => {
      const code = `declare function ${name}(...args: string[]): string;\nexport const classes = ${name}("flex", "mr-2");\n`;
      expect(await directionErrors(code)).toHaveLength(1);
    },
  );

  it("reports a literal inside cn within className once", async () => {
    const code = `declare function cn(...args: string[]): string;\n${jsx('className={cn("ml-4")}')}`;
    expect(await directionErrors(code)).toHaveLength(1);
  });

  it("ignores physical words outside class strings", async () => {
    const code = `export const label = "pl-4";\nexport function Sample() {\n  return <div title="ml-4">text-right</div>;\n}\n`;
    expect(await directionErrors(code)).toEqual([]);
  });

  it("only checks .tsx files under src", async () => {
    const code = `export const classes = { className: "ml-4" };\n`;
    expect(await directionErrors(code, "src/lib/sample.ts")).toEqual([]);
  });
});
