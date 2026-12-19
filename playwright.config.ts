import { existsSync } from "fs";
import { defineConfig, devices } from "@playwright/test";

const systemChrome = "/usr/local/bin/google-chrome";

export default defineConfig({
    testDir: "./e2e/playwright",
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: process.env.CI ? 1 : undefined,
    reporter: process.env.CI ? "line" : "html",
    timeout: 30000,
    use: {
        baseURL: "http://localhost:5173",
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
        command: "npm run dev",
        url: "http://localhost:5173",
        cwd: "./example",
        reuseExistingServer: !process.env.CI,
        timeout: 60000,
    },
});
