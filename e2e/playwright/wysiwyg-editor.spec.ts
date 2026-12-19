import { expect, test } from "@playwright/test";
import { openPlayground, typeIn } from "./helpers";

test.describe("Editor shell", () => {
    test("loads the playground with an editable textbox", async ({ page }) => {
        const editor = await openPlayground(page);
        await expect(page.locator("h1").first()).toContainText("Simple WYSIWYG Editor");
        await expect(editor).toHaveAttribute("contenteditable", "true");
        await expect(editor).toHaveAttribute("role", "textbox");
        await expect(editor).toHaveAttribute("aria-label", "Rich text editor");
        await expect(editor).toHaveAttribute("aria-multiline", "true");
    });

    test("shows the default toolbar for every formatting group", async ({ page }) => {
        await openPlayground(page);
        for (const title of [
            "Bold", "Italic", "Underline", "Strikethrough",
            "Align Left", "Align Center", "Align Right",
            "Bullet List", "Numbered List", "Checklist",
            "Increase Indent", "Decrease Indent",
            "Highlight", "Clear formatting", "Add Link", "Add Image",
            "Blockquote", "Code Block", "Callout", "Horizontal Rule",
            "Undo", "Redo", "Find and replace", "Insert Table", "Template",
        ]) {
            await expect(page.getByTitle(title, { exact: true })).toBeVisible();
        }
        await expect(page.getByTitle("Heading")).toBeVisible();
        await expect(page.getByTitle("Font Size")).toBeVisible();
        await expect(page.getByTitle("Font Family")).toBeVisible();
        await expect(page.getByTestId("color-input")).toBeVisible();
    });

    test("typed text appears in the editor and the content output", async ({ page }) => {
        const editor = await openPlayground(page);
        await typeIn(editor, "Hello Playwright");
        await expect(editor).toContainText("Hello Playwright");
        await expect(page.locator("pre")).toContainText("Hello Playwright");
    });

    test("word count follows the document", async ({ page }) => {
        const editor = await openPlayground(page);
        await typeIn(editor, "one two three");
        await expect(page.getByTestId("word-count")).toContainText("3 words");
        await expect(page.getByTestId("word-count")).toContainText("11 characters");
    });

    test("outline lists headings and jumps to them", async ({ page }) => {
        const editor = await openPlayground(page);
        await typeIn(editor, "Title");
        await page.getByTitle("Heading").selectOption("h1");
        await expect(page.getByTestId("outline-panel")).toContainText("Title");
        await page.getByTestId("outline-panel").getByRole("button", { name: "Title" }).click();
        await expect(editor.locator("h1")).toContainText("Title");
    });

    test("debug panel reports the selection", async ({ page }) => {
        const editor = await openPlayground(page);
        await typeIn(editor, "Hello World");
        await page.keyboard.press("Home");
        await expect(page.locator(".debug-panel")).toContainText("Selection Debug Info");
        await expect(page.locator(".debug-panel")).toContainText("Start Position:");
    });
});
