// Reads the Playwright JSON report of the Web Vitals checks
// (e2e/motion-vitals.spec.ts, run with --repeat-each) and prints one table with
// every run of every case. Used by .github/workflows/speed.yml.
//
//   node scripts/speed-summary.mjs <report.json> --runs 3
//
// Exits 1 when a case failed in most of its runs, or when any run of any case
// gave no numbers. The limits live only in the spec: a run counts as a miss
// when its test failed there.

import { appendFileSync, readFileSync } from "node:fs";
import { availableParallelism, cpus } from "node:os";
import { parseArgs, stripVTControlCharacters } from "node:util";

const cases = ["ar", "en"].flatMap((edition) =>
  ["full", "light", "still"].map((level) => `/${edition} at ${level}`),
);

const { values: args, positionals } = parseArgs({
  allowPositionals: true,
  options: { runs: { type: "string", default: "3" } },
});
const reportPath = positionals[0];
const runs = Number(args.runs);
if (!reportPath || !Number.isInteger(runs) || runs < 1) {
  console.error("Usage: speed-summary.mjs <report.json> --runs <count>");
  process.exit(2);
}

function readReport(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    return { suites: [], errors: [{ message: `No report: ${error.message}` }] };
  }
}

const allSpecs = (suites = []) =>
  suites.flatMap((suite) => [
    ...(suite.specs ?? []),
    ...allSpecs(suite.suites),
  ]);

/** The numbers the spec attached, or null when the run never got that far. */
function readVitals(result) {
  const note = result?.annotations?.find(({ type }) => type === "vitals");
  if (!note) return null;
  const { lcp, cls, tap } = JSON.parse(note.description);
  // The page starts from an LCP of 0, so 0 means none was ever reported.
  const measured = [lcp, cls, tap].every(Number.isFinite) && lcp > 0;
  return measured ? { lcp, cls, tap } : null;
}

/** The failed line of the spec (marked ">" in the snippet), else the message. */
function failure(result) {
  const text = stripVTControlCharacters(
    result?.errors?.map(({ message }) => message ?? "").join("\n") ?? "",
  );
  const line = /^>\s*\d+ \|\s*(.+)$/m.exec(text)?.[1] ?? text.split("\n")[0];
  if (line) return line;
  return result ? "no numbers reported" : "did not run";
}

const report = readReport(reportPath);
const specs = allSpecs(report.suites);

// With --repeat-each the report lists the whole set once per run, in order, so
// a case shows up as several specs with the same title.
const rows = cases.flatMap((name) => {
  const tests = specs
    .filter((spec) => spec.title === name)
    .flatMap((spec) => spec.tests);
  return Array.from({ length: runs }, (_, index) => {
    const result = tests[index]?.results?.at(-1);
    const vitals = readVitals(result);
    const passed = vitals !== null && result.status === "passed";
    return { name, run: index + 1, vitals, passed, result };
  });
});

const outcome = ({ vitals, passed, result }) => {
  if (passed) return "pass";
  return `${vitals ? "MISS" : "NO RESULT"}: ${failure(result)}`;
};

const cells = (row) => [
  row.name,
  row.run,
  row.vitals ? Math.round(row.vitals.lcp) : "-",
  row.vitals ? row.vitals.cls.toFixed(3) : "-",
  row.vitals ? Math.round(row.vitals.tap) : "-",
  outcome(row).replaceAll("|", "\\|"),
];

const missing = rows.filter(({ vitals }) => vitals === null);
const failedCases = cases.filter(
  (name) =>
    rows.filter((row) => row.name === name && row.vitals && !row.passed)
      .length >
    runs / 2,
);

const problems = [
  ...(report.errors ?? []).map(
    ({ message }) =>
      `Playwright: ${stripVTControlCharacters(message ?? "unknown error").split("\n")[0]}`,
  ),
  ...failedCases.map((name) => `${name} missed in most of its ${runs} runs.`),
  ...(missing.length > 0
    ? [`${missing.length} of ${rows.length} results are missing.`]
    : []),
];
const failed = failedCases.length > 0 || missing.length > 0;

const summary = [
  "## Web Vitals, home page",
  "",
  `Processor: ${cpus()[0]?.model.trim() ?? "unknown"} (${availableParallelism()} threads)`,
  "",
  "| Case | Run | LCP (ms) | CLS | Tap (ms) | Result |",
  "| --- | --- | --- | --- | --- | --- |",
  ...rows.map((row) => `| ${cells(row).join(" | ")} |`),
  "",
  `**${failed ? "Failed" : "Passed"}**`,
  ...problems.map((problem) => `- ${problem}`),
  "",
].join("\n");

console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summary}\n`);
}
process.exitCode = failed ? 1 : 0;
