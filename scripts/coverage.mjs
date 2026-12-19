import { spawnSync } from "child_process";
import fs from "fs";
import path from "path";
import coverageLib from "istanbul-lib-coverage";
import libReport from "istanbul-lib-report";
import reports from "istanbul-reports";

const { createCoverageMap } = coverageLib;
const root = process.cwd();
const coverageRoot = path.join(root, "coverage");
const unitDir = path.join(coverageRoot, "unit");
const e2eRawDir = path.join(coverageRoot, "e2e-raw");
const reportDir = path.join(coverageRoot, "e2e-report");
const target = 100;

function run(command, args, env = {}) {
    const result = spawnSync(command, args, {
        stdio: "inherit",
        env: { ...process.env, ...env },
        shell: false,
    });
    if (result.status !== 0) {
        process.exit(result.status ?? 1);
    }
}

function readJson(file) {
    return JSON.parse(fs.readFileSync(file, "utf8"));
}

function collectJsonFiles(dir) {
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir)
        .filter((name) => name.endsWith(".json"))
        .map((name) => path.join(dir, name));
}

function isEditorSource(file) {
    return file.includes(`${path.sep}src${path.sep}`)
        && !file.includes(`${path.sep}__tests__${path.sep}`)
        && !file.endsWith(`${path.sep}src${path.sep}index.ts`);
}

fs.rmSync(coverageRoot, { recursive: true, force: true });
fs.mkdirSync(unitDir, { recursive: true });
fs.mkdirSync(e2eRawDir, { recursive: true });

run("npm", ["test", "--", "--ci", "--coverage", `--coverageDirectory=${unitDir}`, "--coverageReporters=json-summary",
    "--collectCoverageFrom=src/**/*.{ts,tsx}",
    "--collectCoverageFrom=!src/**/__tests__/**",
    "--collectCoverageFrom=!src/index.ts",
]);

run("npx", ["playwright", "test"], { COVERAGE: "1" });

const e2eMap = createCoverageMap({});
for (const file of collectJsonFiles(e2eRawDir)) {
    const data = readJson(file);
    const filtered = {};
    for (const [source, coverage] of Object.entries(data)) {
        if (isEditorSource(source)) filtered[source] = coverage;
    }
    e2eMap.merge(filtered);
}

if (e2eMap.files().length === 0) {
    console.error("Playwright did not record coverage. Start the demo with COVERAGE=1.");
    process.exit(1);
}

fs.mkdirSync(reportDir, { recursive: true });
const context = libReport.createContext({
    dir: reportDir,
    coverageMap: e2eMap,
    defaultSummarizer: "nested",
});
reports.create("text").execute(context);
reports.create("text-summary").execute(context);
reports.create("json-summary").execute(context);
reports.create("html").execute(context);

const unitSummary = readJson(path.join(unitDir, "coverage-summary.json")).total;
const e2eSummary = e2eMap.getCoverageSummary();
console.log(`Jest line coverage: ${unitSummary.lines.pct}%`);
console.log(`Playwright line coverage: ${e2eSummary.lines.pct}%`);
console.log(`Playwright statement coverage: ${e2eSummary.statements.pct}%`);

if (e2eSummary.lines.pct < target || e2eSummary.statements.pct < target) {
    console.error(`Playwright coverage is below the ${target}% target.`);
    process.exit(1);
}
