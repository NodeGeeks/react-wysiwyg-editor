import { expect, test } from "@playwright/test";
import { editorHtml, openPlayground, typeIn } from "./helpers";

test.describe("Lists and blocks", () => {
    test("bullet and numbered lists wrap the current line", async ({ page }) => {
        const editor = await openPlayground(page);
        await typeIn(editor, "Bullet item");
        await page.getByTitle("Bullet List", { exact: true }).click();
        await expect(editor.locator("ul li")).toContainText("Bullet item");

        await editor.click();
        await page.keyboard.press("Control+a");
        await page.keyboard.press("Backspace");
        await typeIn(editor, "Numbered item");
        await page.getByTitle("Numbered List", { exact: true }).click();
        await expect(editor.locator("ol li")).toContainText("Numbered item");
    });

    test("checklist inserts a task and a click on the box toggles it", async ({ page }) => {
        const editor = await openPlayground(page);
        await editor.click();
        await page.getByTitle("Checklist", { exact: true }).click();
        await page.keyboard.type("Ship the fix");
        const item = editor.locator("ul.wysiwyg-checklist li");
        await expect(item).toContainText("Ship the fix");
        await expect(item).toHaveAttribute("data-checked", "false");

        await item.evaluate((li) => {
            const rect = li.getBoundingClientRect();
            li.dispatchEvent(new MouseEvent("mousedown", {
                bubbles: true,
                clientX: rect.left + 8,
                clientY: rect.top + rect.height / 2,
            }));
        });
        await expect(item).toHaveAttribute("data-checked", "true");
    });

    test("indent and outdent change the block", async ({ page }) => {
        const editor = await openPlayground(page);
        await typeIn(editor, "Indented line");
        const before = await editorHtml(editor);
        await page.getByTitle("Increase Indent", { exact: true }).click();
        const indented = await editorHtml(editor);
        expect(indented).not.toBe(before);
        await page.getByTitle("Decrease Indent", { exact: true }).click();
        await expect(editor).toContainText("Indented line");
    });

    test("blockquote wraps the line, Shift+Enter stays inside, and Enter leaves", async ({ page }) => {
        const editor = await openPlayground(page);
        await typeIn(editor, "Quoted");
        await page.getByTitle("Blockquote", { exact: true }).click();
        await expect(editor.locator("blockquote")).toContainText("Quoted");

        await page.keyboard.press("Shift+Enter");
        await page.keyboard.type("still quoted");
        await expect(editor.locator("blockquote")).toContainText("still quoted");

        await page.keyboard.press("Enter");
        await page.keyboard.type("after quote");
        await expect(editor.locator("blockquote")).not.toContainText("after quote");
        await expect(editor).toContainText("after quote");
    });

    test("blockquote button toggles the quote off", async ({ page }) => {
        const editor = await openPlayground(page);
        await typeIn(editor, "Unwrap me");
        await page.getByTitle("Blockquote", { exact: true }).click();
        await expect(editor.locator("blockquote")).toHaveCount(1);
        await page.getByTitle("Blockquote", { exact: true }).click();
        await expect(editor.locator("blockquote")).toHaveCount(0);
        await expect(editor).toContainText("Unwrap me");
    });

    test("Backspace at the start of a quote removes the quote and keeps the text", async ({ page }) => {
        const editor = await openPlayground(page);
        await typeIn(editor, "Keep this");
        await page.getByTitle("Blockquote", { exact: true }).click();
        await page.keyboard.press("Home");
        await page.keyboard.press("Backspace");
        await expect(editor.locator("blockquote")).toHaveCount(0);
        await expect(editor).toContainText("Keep this");
    });

    test("horizontal rule inserts a divider", async ({ page }) => {
        const editor = await openPlayground(page);
        await typeIn(editor, "Above");
        await page.getByTitle("Horizontal Rule", { exact: true }).click();
        await expect(editor.locator("hr")).toHaveCount(1);
    });

    test("callout inserts a note and the type can change to warning or tip", async ({ page }) => {
        const editor = await openPlayground(page);
        await editor.click();
        await page.getByTitle("Callout", { exact: true }).click();
        await page.keyboard.type("Remember this");
        const callout = editor.locator(".wysiwyg-callout");
        await expect(callout).toHaveAttribute("data-callout", "note");
        await expect(callout).toContainText("Remember this");

        await page.getByTestId("callout-picker").getByRole("button").click();
        await page.getByRole("option", { name: "Warning" }).click();
        await expect(callout).toHaveAttribute("data-callout", "warning");

        await page.getByTestId("callout-picker").getByRole("button").click();
        await page.getByRole("option", { name: "Tip" }).click();
        await expect(callout).toHaveAttribute("data-callout", "tip");
    });
});
