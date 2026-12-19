import { expect, test } from "@playwright/test";
import { openPlayground } from "./helpers";

test.describe("Typing shortcuts and the slash menu", () => {
    test("markdown markers become headings, lists, a checklist, and a quote", async ({ page }) => {
        const editor = await openPlayground(page);

        await editor.click();
        await page.keyboard.type("# ");
        await page.keyboard.type("Heading one");
        await expect(editor.locator("h1")).toContainText("Heading one");

        await page.keyboard.press("Enter");
        await page.keyboard.type("## ");
        await page.keyboard.type("Heading two");
        await expect(editor.locator("h2")).toContainText("Heading two");

        await page.keyboard.press("Enter");
        await page.keyboard.type("### ");
        await page.keyboard.type("Heading three");
        await expect(editor.locator("h3")).toContainText("Heading three");

        await page.keyboard.press("Enter");
        await page.keyboard.type("- ");
        await page.keyboard.type("Bullet");
        await expect(editor.locator("ul:not(.wysiwyg-checklist) li")).toContainText("Bullet");

        await page.keyboard.press("Enter");
        await page.keyboard.press("Enter");
        await page.keyboard.type("1. ");
        await page.keyboard.type("First");
        await expect(editor.locator("ol li")).toContainText("First");

        await page.keyboard.press("Enter");
        await page.keyboard.press("Enter");
        await page.keyboard.type("[] ");
        await page.keyboard.type("Task");
        await expect(editor.locator("ul.wysiwyg-checklist li")).toContainText("Task");

        await page.keyboard.press("Enter");
        await page.keyboard.press("Enter");
        await page.keyboard.type("> ");
        await page.keyboard.type("Quoted line");
        await expect(editor.locator("blockquote")).toContainText("Quoted line");
    });

    test("three backticks become a code block", async ({ page }) => {
        const editor = await openPlayground(page);
        await editor.click();
        await page.keyboard.type("```");
        await expect(editor.locator("pre.wysiwyg-code-block")).toBeVisible();
    });

    test("slash menu filters commands and inserts the chosen block", async ({ page }) => {
        const editor = await openPlayground(page);
        await editor.click();
        await page.keyboard.type("/");
        const menu = page.getByTestId("slash-menu");
        await expect(menu).toBeVisible();
        await expect(menu.getByRole("option", { name: "Heading 1" })).toBeVisible();
        await page.keyboard.type("head");
        await expect(menu.getByRole("option", { name: "Heading 1" })).toBeVisible();
        await expect(menu.getByRole("option", { name: "Table" })).toHaveCount(0);
        await page.keyboard.press("Enter");
        await page.keyboard.type("From slash");
        await expect(editor.locator("h1")).toContainText("From slash");
    });

    test("slash menu can insert a table, a callout, and a divider", async ({ page }) => {
        const editor = await openPlayground(page);
        await editor.click();
        await page.keyboard.type("/table");
        await page.keyboard.press("Enter");
        await expect(editor.locator("table")).toBeVisible();

        await page.keyboard.press("Control+a");
        await page.keyboard.press("Backspace");
        await page.keyboard.type("/warn");
        await page.keyboard.press("Enter");
        await expect(editor.locator(".wysiwyg-callout")).toHaveAttribute("data-callout", "warning");

        await page.keyboard.press("Control+a");
        await page.keyboard.press("Backspace");
        await page.keyboard.type("/div");
        await page.keyboard.press("Enter");
        await expect(editor.locator("hr")).toHaveCount(1);
    });

    test("Escape closes the slash menu", async ({ page }) => {
        const editor = await openPlayground(page);
        await editor.click();
        await page.keyboard.type("/");
        await expect(page.getByTestId("slash-menu")).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(page.getByTestId("slash-menu")).toHaveCount(0);
    });
});
