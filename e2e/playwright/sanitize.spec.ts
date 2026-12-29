import { expect, test } from "./fixtures";
import { editorHtml, openPlayground, paste } from "./helpers";

test.describe("HTML sanitization", () => {
    test("a hostile content prop is cleaned before it is shown", async ({ page }) => {
        await page.goto("/coverage-harness");
        await expect(page.getByTestId("library-coverage")).toHaveText("ok");
        const editor = page.getByRole("textbox", { name: "Sanitize editor" });
        await expect(editor).toContainText("Safe start");
        await expect(editor).toContainText("bad link");
        const html = await editorHtml(editor);
        expect(html).not.toContain("<script");
        expect(html).not.toContain("iframe");
        expect(html).not.toContain("javascript:");
        expect(html).not.toContain("onerror");
        expect(await page.evaluate(() => (window as unknown as { __pwned?: boolean }).__pwned)).toBeUndefined();

        await page.getByRole("button", { name: "Replace content" }).click();
        await expect(editor).toContainText("Updated");
        const updated = await editorHtml(editor);
        expect(updated).not.toContain("<svg");
        expect(updated).not.toContain("<style");
        expect(updated).not.toContain("data:text/html");
        expect(await page.evaluate(() => (window as unknown as { __pwned?: boolean }).__pwned)).toBeUndefined();
    });

    test("pasted javascript and data links lose their unsafe URLs", async ({ page }) => {
        const editor = await openPlayground(page);
        await paste(editor, {
            html: '<p><a href="javascript:alert(1)">bad</a> <a href="https://example.com/safe">safe</a> <img src="javascript:alert(1)" alt="bad image"> <img src="data:text/html,hi" alt="data image"></p>',
            plain: "bad safe",
        });
        const html = await editorHtml(editor);
        expect(html).not.toContain("javascript:");
        expect(html).not.toContain("data:text/html");
        await expect(editor.locator('a[href="https://example.com/safe"]')).toContainText("safe");
        await expect(editor).toContainText("bad");
    });

    test("a javascript image URL is rejected", async ({ page }) => {
        const editor = await openPlayground(page);
        await editor.click();
        await page.getByTitle("Add Image", { exact: true }).click();
        const popover = page.getByTestId("image-popover");
        await popover.getByLabel("Image URL").fill("javascript:alert(1)");
        await popover.getByLabel("Alt text").fill("Nope");
        await popover.getByRole("button", { name: "Apply" }).click();
        await expect(editor.locator("img")).toHaveCount(0);
        expect(await editorHtml(editor)).not.toContain("javascript:");
    });
});
