import { expect, test } from "@playwright/test";
import { editorHtml, openPlayground, selectText, typeIn } from "./helpers";

test.describe("Links, images, and code", () => {
    test("link popover wraps the selection and can remove the link", async ({ page }) => {
        const editor = await openPlayground(page);
        await typeIn(editor, "Docs");
        await selectText(editor, "Docs");
        await page.getByTitle("Add Link", { exact: true }).click();
        const popover = page.getByTestId("link-popover");
        await expect(popover).toBeVisible();
        await popover.getByLabel("Link URL").fill("https://example.com/docs");
        await popover.getByRole("button", { name: "Apply" }).click();
        await expect(editor.locator("a")).toHaveAttribute("href", "https://example.com/docs");
        await expect(editor.locator("a")).toContainText("Docs");

        await editor.locator("a").click();
        await page.getByTitle("Add Link", { exact: true }).click();
        await page.getByTestId("link-popover").getByRole("button", { name: "Remove" }).click();
        await expect(editor.locator("a")).toHaveCount(0);
        await expect(editor).toContainText("Docs");
    });

    test("unsafe link URLs are rejected", async ({ page }) => {
        const editor = await openPlayground(page);
        await typeIn(editor, "Bad");
        await selectText(editor, "Bad");
        await page.getByTitle("Add Link", { exact: true }).click();
        await page.getByLabel("Link URL").fill("javascript:alert(1)");
        await page.getByTestId("link-popover").getByRole("button", { name: "Apply" }).click();
        await expect(editor.locator("a")).toHaveCount(0);
        await expect(editor).toContainText("Bad");
    });

    test("image popover inserts a picture with alt text and width", async ({ page }) => {
        const editor = await openPlayground(page);
        await editor.click();
        await page.getByTitle("Add Image", { exact: true }).click();
        const popover = page.getByTestId("image-popover");
        await popover.getByLabel("Image URL").fill("https://example.com/photo.png");
        await popover.getByLabel("Alt text").fill("A diagram");
        await popover.getByTitle("M width").click();
        await popover.getByRole("button", { name: "Apply" }).click();
        const image = editor.locator("img");
        await expect(image).toHaveAttribute("src", "https://example.com/photo.png");
        await expect(image).toHaveAttribute("alt", "A diagram");
        await expect(image).toHaveAttribute("width", "420");
    });

    test("code block accepts typing, Tab, Enter, and a language change", async ({ page }) => {
        const editor = await openPlayground(page);
        await editor.click();
        await page.getByTitle("Code Block", { exact: true }).click();
        const block = editor.locator("pre.wysiwyg-code-block");
        await expect(block).toBeVisible();
        await expect(block).toHaveAttribute("data-language", "plaintext");

        await page.keyboard.type("const n = 1;");
        await page.keyboard.press("Enter");
        await page.keyboard.press("Tab");
        await page.keyboard.type("return n;");
        await expect(block).toContainText("const n = 1;");
        await expect(block).toContainText("return n;");
        expect(await block.innerText()).toContain("  return n;");

        await page.getByRole("button", { name: "Code language: Plain text" }).click();
        await expect(page.getByRole("listbox", { name: "Code languages" }).getByRole("option")).toHaveCount(21);
        await page.getByRole("option", { name: "JavaScript" }).click();
        await expect(block).toHaveAttribute("data-language", "javascript");
        await expect(page.getByRole("button", { name: "Code language: JavaScript" })).toBeVisible();
    });

    test("undo and redo restore formatting changes", async ({ page }) => {
        const editor = await openPlayground(page);
        await typeIn(editor, "History");
        await expect(page.locator("pre")).toContainText("History");
        await page.getByTitle("Bold", { exact: true }).click();
        await page.keyboard.press("Control+a");
        await page.getByTitle("Bold", { exact: true }).click();
        const boldHtml = (await editorHtml(editor)).toLowerCase();
        expect(boldHtml.includes("<b>") || boldHtml.includes("<strong>")).toBeTruthy();

        await page.getByTitle("Undo", { exact: true }).click();
        const undone = (await editorHtml(editor)).toLowerCase();
        expect(undone.includes("<b>") || undone.includes("<strong>")).toBeFalsy();
        await expect(editor).toContainText("History");

        await page.getByTitle("Redo", { exact: true }).click();
        const redone = (await editorHtml(editor)).toLowerCase();
        expect(redone.includes("<b>") || redone.includes("<strong>")).toBeTruthy();
    });
});
