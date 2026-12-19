import { existsSync } from "fs";
import { defineConfig, devices } from "@playwright/test";

const systemChrome = "/usr/local/bin/google-chrome";
const coverage = process.env.COVERAGE === "1";
const port = coverage ? 5174 : 5173;

export default defineConfig({
    testDir: "./e2e/playwright",
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: process.env.CI ? 1 : undefined,
    reporter: process.env.CI ? "line" : "html",
    timeout: 30000,
    use: {
        baseURL: `http://localhost:${port}`,
        trace: "on-first-retry",
        screenshot: "only-on-failure",
    },
    projects: [
        {
            name: "chromium",
            use: {
                ...devices["Desktop Chrome"],
                ...(existsSync(systemChrome) ? { launchOptions: { executablePath: systemChrome } } : {}),
            },
        },
    ],
    webServer: {
        command: coverage
            ? `COVERAGE=1 npm run dev -- --port ${port} --strictPort`
            : "npm run dev",
        url: `http://localhost:${port}`,
        cwd: "./example",
        reuseExistingServer: coverage ? false : !process.env.CI,
        timeout: 60000,
    },
});
