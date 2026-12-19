import { expect, test as base, type Page } from "@playwright/test";
import fs from "fs";
import path from "path";

const coverageEnabled = process.env.COVERAGE === "1";
const coverageDir = path.resolve("coverage/e2e-raw");

async function dumpCoverage(page: Page, id: string): Promise<void> {
    if (!coverageEnabled || page.isClosed()) return;
    try {
        const coverage = await page.evaluate(async () => {
            await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
            await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
            return (window as unknown as { __coverage__?: unknown }).__coverage__;
        });
        if (!coverage) return;
        fs.mkdirSync(coverageDir, { recursive: true });
        const safe = id.replace(/[^a-zA-Z0-9._-]+/g, "_");
        fs.writeFileSync(path.join(coverageDir, `${safe}.json`), JSON.stringify(coverage));
    } catch {
        // The page may have navigated away before coverage could be read.
    }
}

export const test = base.extend({
    page: async ({ page }, use, testInfo) => {
        let dumps = 0;
        const originalGoto = page.goto.bind(page);
        page.goto = (async (...args: Parameters<Page["goto"]>) => {
            await dumpCoverage(page, `${testInfo.testId}-${dumps++}`);
            return originalGoto(...args);
        }) as Page["goto"];
        await use(page);
        await dumpCoverage(page, `${testInfo.testId}-${dumps}-end`);
    },
});

export { expect };
