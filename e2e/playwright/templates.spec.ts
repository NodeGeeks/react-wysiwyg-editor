import { expect, test } from "@playwright/test";
import { openPlayground } from "./helpers";

test.describe("Templates and bindings", () => {
    test("template inserts the welcome email with bound values", async ({ page }) => {
        const editor = await openPlayground(page);
        await page.getByTitle("Template", { exact: true }).click();
        await page.locator(".template-dropdown").selectOption("Welcome Email");
        await expect(editor).toContainText("Welcome John");
        await expect(editor).toContainText("TechCorp");
        await expect(editor).toContainText("john@example.com");
        await expect(editor).toContainText("Member");
    });

    test("changing a binding updates the rendered chip", async ({ page }) => {
        const editor = await openPlayground(page);
        await page.getByTitle("Template", { exact: true }).click();
        await page.locator(".template-dropdown").selectOption("Welcome Email");
        await page.locator("input[placeholder=\"First Name\"]").fill("Alice");
        await expect(editor).toContainText("Alice");
        await expect(editor).not.toContainText("Welcome John");
    });
});
