import { expect, test } from "@playwright/test";
import { editorHtml, openPlayground, selectText, typeIn } from "./helpers";

test.describe("Basic formatting", () => {
    test.beforeEach(async ({ page }) => {
        await openPlayground(page);
    });

    test("bold, italic, underline, and strikethrough wrap the selection", async ({ page }) => {
        const editor = page.locator(".nodegeeks-react-wysiwyg-editor");
        await typeIn(editor, "format me");
        await selectText(editor, "format me");
        await page.getByTitle("Bold", { exact: true }).click();
        await selectText(editor, "format me");
        await page.getByTitle("Italic", { exact: true }).click();
        await selectText(editor, "format me");
        await page.getByTitle("Underline", { exact: true }).click();
        await selectText(editor, "format me");
        await page.getByTitle("Strikethrough", { exact: true }).click();

        const html = (await editorHtml(editor)).toLowerCase();
        expect(html.includes("<b>") || html.includes("<strong>")).toBeTruthy();
        expect(html.includes("<i>") || html.includes("<em>")).toBeTruthy();
        expect(html).toContain("<u>");
        expect(html.includes("<strike>") || html.includes("<s>")).toBeTruthy();
    });

    test("bold toggles off when applied again", async ({ page }) => {
        const editor = page.locator(".nodegeeks-react-wysiwyg-editor");
        await typeIn(editor, "toggle");
        await selectText(editor, "toggle");
        await page.getByTitle("Bold", { exact: true }).click();
        await selectText(editor, "toggle");
        await page.getByTitle("Bold", { exact: true }).click();
        const html = (await editorHtml(editor)).toLowerCase();
        expect(html.includes("<b>") || html.includes("<strong>")).toBeFalsy();
        await expect(editor).toContainText("toggle");
    });

    test("keyboard shortcuts apply bold, italic, and underline", async ({ page }) => {
        const editor = page.locator(".nodegeeks-react-wysiwyg-editor");
        await typeIn(editor, "keys");
        await selectText(editor, "keys");
        await page.keyboard.press("Control+b");
        await selectText(editor, "keys");
        await page.keyboard.press("Control+i");
        await selectText(editor, "keys");
        await page.keyboard.press("Control+u");
        const html = (await editorHtml(editor)).toLowerCase();
        expect(html.includes("<b>") || html.includes("<strong>")).toBeTruthy();
        expect(html.includes("<i>") || html.includes("<em>")).toBeTruthy();
        expect(html).toContain("<u>");
    });

    test("heading menu turns the paragraph into each heading level", async ({ page }) => {
        const editor = page.locator(".nodegeeks-react-wysiwyg-editor");
        for (const level of ["h1", "h2", "h3", "h4"] as const) {
            await editor.click();
            await page.keyboard.press("Control+a");
            await page.keyboard.press("Backspace");
            await typeIn(editor, `Level ${level}`);
            await page.getByTitle("Heading").selectOption(level);
            await expect(editor.locator(level)).toContainText(`Level ${level}`);
        }
        await page.getByTitle("Heading").selectOption("p");
        await expect(editor.locator("h4")).toHaveCount(0);
    });

    test("font size and font family apply to the selection", async ({ page }) => {
        const editor = page.locator(".nodegeeks-react-wysiwyg-editor");
        await typeIn(editor, "styled");
        await selectText(editor, "styled");
        await page.getByTitle("Font Size").selectOption("24px");
        await selectText(editor, "styled");
        await page.getByTitle("Font Family").selectOption("Georgia");
        const html = await editorHtml(editor);
        expect(html.toLowerCase()).toMatch(/georgia|font-family/i);
        expect(html).toMatch(/size="6"|font-size:\s*24px|xxx-large/i);
    });

    test("alignment buttons set left, center, and right", async ({ page }) => {
        const editor = page.locator(".nodegeeks-react-wysiwyg-editor");
        await typeIn(editor, "aligned");
        await selectText(editor, "aligned");
        await page.getByTitle("Align Center", { exact: true }).click();
        expect(await editorHtml(editor)).toMatch(/text-align:\s*center/i);
        await selectText(editor, "aligned");
        await page.getByTitle("Align Right", { exact: true }).click();
        expect(await editorHtml(editor)).toMatch(/text-align:\s*right/i);
        await selectText(editor, "aligned");
        await page.getByTitle("Align Left", { exact: true }).click();
        const align = await editor.locator("div, p").first().evaluate((node) => getComputedStyle(node).textAlign);
        expect(["left", "start"]).toContain(align);
    });

    test("text color applies when the picker commits", async ({ page }) => {
        const editor = page.locator(".nodegeeks-react-wysiwyg-editor");
        await typeIn(editor, "colored");
        await selectText(editor, "colored");
        await page.getByTestId("color-input").evaluate((input: HTMLInputElement) => {
            input.value = "#cc0000";
            input.dispatchEvent(new Event("input", { bubbles: true }));
            input.dispatchEvent(new Event("change", { bubbles: true }));
        });
        const html = (await editorHtml(editor)).toLowerCase();
        expect(html.includes("#cc0000") || html.includes("rgb(204, 0, 0)")).toBeTruthy();
    });

    test("clear formatting removes inline styles and Ctrl+\\ does the same", async ({ page }) => {
        const editor = page.locator(".nodegeeks-react-wysiwyg-editor");
        await typeIn(editor, "plain again");
        await selectText(editor, "plain again");
        await page.getByTitle("Bold", { exact: true }).click();
        await selectText(editor, "plain again");
        await page.getByTitle("Clear formatting", { exact: true }).click();
        let html = (await editorHtml(editor)).toLowerCase();
        expect(html.includes("<b>") || html.includes("<strong>")).toBeFalsy();

        await selectText(editor, "plain again");
        await page.getByTitle("Italic", { exact: true }).click();
        await selectText(editor, "plain again");
        await page.keyboard.press("Control+\\");
        html = (await editorHtml(editor)).toLowerCase();
        expect(html.includes("<i>") || html.includes("<em>")).toBeFalsy();
        await expect(editor).toContainText("plain again");
    });
});

test.describe("Highlight markers", () => {
    test("each store color paints the selection and the same color removes it", async ({ page }) => {
        const editor = await openPlayground(page);
        const markers = [
            { title: "Yellow highlight", rgb: "rgb(255, 243, 163)" },
            { title: "Green highlight", rgb: "rgb(182, 242, 160)" },
            { title: "Pink highlight", rgb: "rgb(255, 179, 217)" },
            { title: "Orange highlight", rgb: "rgb(255, 194, 102)" },
            { title: "Blue highlight", rgb: "rgb(168, 212, 255)" },
        ];
        await typeIn(editor, "marker");
        for (const marker of markers) {
            await selectText(editor, "marker");
            await page.getByTitle(marker.title, { exact: true }).click();
            expect(await editorHtml(editor)).toContain(marker.rgb);
        }
        await selectText(editor, "marker");
        await page.getByTitle("Blue highlight", { exact: true }).click();
        expect(await editorHtml(editor)).not.toContain("background-color");
        await expect(editor).toContainText("marker");
    });

    test("H applies the selected marker and a second click clears it", async ({ page }) => {
        const editor = await openPlayground(page);
        await typeIn(editor, "toggle mark");
        await selectText(editor, "toggle mark");
        await page.getByTitle("Pink highlight", { exact: true }).click();
        await selectText(editor, "toggle mark");
        await page.getByRole("button", { name: "H", exact: true }).click();
        expect(await editorHtml(editor)).not.toContain("background-color");
    });
});
