import { expect, test } from "./fixtures";
import { editorHtml, openPlayground, selectText, typeIn } from "./helpers";
import type { Locator, Page } from "@playwright/test";

async function clearEditor(editor: Locator, page: Page): Promise<void> {
    await editor.click();
    await page.keyboard.press("Control+a");
    await page.keyboard.press("Backspace");
}

async function markHtml(editor: Locator): Promise<string> {
    return (await editorHtml(editor)).toLowerCase();
}

test.describe("Format toggles", () => {
    test("bold, italic, underline, and strikethrough turn on and off", async ({ page }) => {
        const editor = await openPlayground(page);
        const marks = [
            { title: "Bold", on: (html: string) => html.includes("<b>") || html.includes("<strong>") },
            { title: "Italic", on: (html: string) => html.includes("<i>") || html.includes("<em>") },
            { title: "Underline", on: (html: string) => html.includes("<u>") },
            { title: "Strikethrough", on: (html: string) => html.includes("<strike>") || html.includes("<s>") },
        ];

        for (const mark of marks) {
            await clearEditor(editor, page);
            await typeIn(editor, "toggle");
            await selectText(editor, "toggle");
            await page.getByTitle(mark.title, { exact: true }).click();
            expect(mark.on(await markHtml(editor))).toBeTruthy();
            await selectText(editor, "toggle");
            await page.getByTitle(mark.title, { exact: true }).click();
            expect(mark.on(await markHtml(editor))).toBeFalsy();
            await expect(editor).toContainText("toggle");
        }
    });

    test("keyboard shortcuts turn bold, italic, and underline on and off", async ({ page }) => {
        const editor = await openPlayground(page);
        const shortcuts = [
            { key: "Control+b", on: (html: string) => html.includes("<b>") || html.includes("<strong>") },
            { key: "Control+i", on: (html: string) => html.includes("<i>") || html.includes("<em>") },
            { key: "Control+u", on: (html: string) => html.includes("<u>") },
        ];

        for (const shortcut of shortcuts) {
            await clearEditor(editor, page);
            await typeIn(editor, "keys");
            await selectText(editor, "keys");
            await page.keyboard.press(shortcut.key);
            expect(shortcut.on(await markHtml(editor))).toBeTruthy();
            await selectText(editor, "keys");
            await page.keyboard.press(shortcut.key);
            expect(shortcut.on(await markHtml(editor))).toBeFalsy();
            await expect(editor).toContainText("keys");
        }
    });

    test("bold applies to part of a word and turns off for that part only", async ({ page }) => {
        const editor = await openPlayground(page);
        await typeIn(editor, "abcdef");
        await editor.evaluate((root) => {
            const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
            const node = walker.nextNode() as Text;
            const range = document.createRange();
            range.setStart(node, 2);
            range.setEnd(node, 4);
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(range);
        });
        await page.getByTitle("Bold", { exact: true }).click();
        await expect(editor.locator("b, strong")).toHaveText("cd");
        await expect(editor).toContainText("abcdef");

        await editor.locator("b, strong").evaluate((node) => {
            const range = document.createRange();
            range.selectNodeContents(node);
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(range);
        });
        await page.getByTitle("Bold", { exact: true }).click();
        await expect(editor.locator("b, strong")).toHaveCount(0);
        await expect(editor).toHaveText("abcdef");
    });

    test("bullet and numbered lists turn on and off", async ({ page }) => {
        const editor = await openPlayground(page);

        await typeIn(editor, "Bullet item");
        await page.getByTitle("Bullet List", { exact: true }).click();
        await expect(editor.locator("ul li")).toContainText("Bullet item");
        await page.getByTitle("Bullet List", { exact: true }).click();
        await expect(editor.locator("ul")).toHaveCount(0);
        await expect(editor).toContainText("Bullet item");

        await clearEditor(editor, page);
        await typeIn(editor, "Numbered item");
        await page.getByTitle("Numbered List", { exact: true }).click();
        await expect(editor.locator("ol li")).toContainText("Numbered item");
        await page.getByTitle("Numbered List", { exact: true }).click();
        await expect(editor.locator("ol")).toHaveCount(0);
        await expect(editor).toContainText("Numbered item");
    });

    test("each heading returns to a paragraph", async ({ page }) => {
        const editor = await openPlayground(page);
        for (const level of ["h1", "h2", "h3", "h4"] as const) {
            await clearEditor(editor, page);
            await typeIn(editor, `Title ${level}`);
            await page.getByTitle("Heading").selectOption(level);
            await expect(editor.locator(level)).toContainText(`Title ${level}`);
            await page.getByTitle("Heading").selectOption("p");
            await expect(editor.locator(level)).toHaveCount(0);
            await expect(editor.locator("p")).toContainText(`Title ${level}`);
        }
    });

    test("nested bold and italic turn off one mark at a time", async ({ page }) => {
        const editor = await openPlayground(page);
        await typeIn(editor, "both");
        await selectText(editor, "both");
        await page.getByTitle("Bold", { exact: true }).click();
        await selectText(editor, "both");
        await page.getByTitle("Italic", { exact: true }).click();
        await expect(editor.locator("b, strong")).toContainText("both");
        await expect(editor.locator("i, em")).toContainText("both");

        await selectText(editor, "both");
        await page.getByTitle("Italic", { exact: true }).click();
        expect((await markHtml(editor)).includes("<i>") || (await markHtml(editor)).includes("<em>")).toBeFalsy();
        await expect(editor.locator("b, strong")).toContainText("both");

        await selectText(editor, "both");
        await page.getByTitle("Bold", { exact: true }).click();
        expect((await markHtml(editor)).includes("<b>") || (await markHtml(editor)).includes("<strong>")).toBeFalsy();
        await expect(editor).toContainText("both");
    });

    test("font size and font family apply and can be set back", async ({ page }) => {
        const editor = await openPlayground(page);
        await typeIn(editor, "styled");
        await selectText(editor, "styled");
        await page.getByTitle("Font Size").selectOption("24px");
        await selectText(editor, "styled");
        await page.getByTitle("Font Family").selectOption("Georgia");
        expect(await editorHtml(editor)).toMatch(/georgia/i);
        expect(await editorHtml(editor)).toMatch(/size="6"|font-size:\s*24px/i);

        await selectText(editor, "styled");
        await page.getByTitle("Font Size").selectOption("16px");
        await selectText(editor, "styled");
        await page.getByTitle("Font Family").selectOption("Arial");
        const reset = await editorHtml(editor);
        expect(reset).toMatch(/arial/i);
        expect(reset).not.toMatch(/georgia/i);
        expect(reset).not.toMatch(/size="6"|font-size:\s*24px/i);

        await selectText(editor, "styled");
        await page.getByTitle("Clear formatting", { exact: true }).click();
        expect((await editorHtml(editor)).toLowerCase()).not.toContain("<font");
        await expect(editor).toContainText("styled");
    });

    test("text color applies and clear formatting removes it", async ({ page }) => {
        const editor = await openPlayground(page);
        await typeIn(editor, "colored");
        await selectText(editor, "colored");
        await page.getByTestId("color-input").evaluate((input: HTMLInputElement) => {
            input.value = "#cc0000";
            input.dispatchEvent(new Event("input", { bubbles: true }));
            input.dispatchEvent(new Event("change", { bubbles: true }));
        });
        expect((await editorHtml(editor)).toLowerCase()).toMatch(/#cc0000|rgb\(204, 0, 0\)/);
        await selectText(editor, "colored");
        await page.getByTitle("Clear formatting", { exact: true }).click();
        expect((await editorHtml(editor)).toLowerCase()).not.toMatch(/#cc0000|rgb\(204, 0, 0\)/);
        await expect(editor).toContainText("colored");
    });

    test("each highlight color turns on, replaces the previous color, and turns off", async ({ page }) => {
        const editor = await openPlayground(page);
        const markers = [
            { title: "Yellow highlight", rgb: "rgb(255, 243, 163)" },
            { title: "Green highlight", rgb: "rgb(182, 242, 160)" },
            { title: "Pink highlight", rgb: "rgb(255, 179, 217)" },
            { title: "Orange highlight", rgb: "rgb(255, 194, 102)" },
            { title: "Blue highlight", rgb: "rgb(168, 212, 255)" },
        ];
        await typeIn(editor, "marker");
        let previous = "";
        for (const marker of markers) {
            await selectText(editor, "marker");
            await page.getByTitle(marker.title, { exact: true }).click();
            const html = await editorHtml(editor);
            expect(html).toContain(marker.rgb);
            if (previous) expect(html).not.toContain(previous);
            previous = marker.rgb;
        }
        await selectText(editor, "marker");
        await page.getByTitle("Blue highlight", { exact: true }).click();
        expect(await editorHtml(editor)).not.toContain("background-color");
        await expect(editor).toContainText("marker");
    });

    test("center and right alignment return to left", async ({ page }) => {
        const editor = await openPlayground(page);
        await typeIn(editor, "aligned");
        await page.getByTitle("Align Center", { exact: true }).click();
        expect(await editorHtml(editor)).toMatch(/text-align:\s*center/i);
        await page.getByTitle("Align Left", { exact: true }).click();
        expect(await editorHtml(editor)).not.toMatch(/text-align:\s*center/i);

        await page.getByTitle("Align Right", { exact: true }).click();
        expect(await editorHtml(editor)).toMatch(/text-align:\s*right/i);
        await page.getByTitle("Align Left", { exact: true }).click();
        expect(await editorHtml(editor)).not.toMatch(/text-align:\s*right/i);
        await expect(editor).toContainText("aligned");
    });

    test("blockquote turns on and off without nesting", async ({ page }) => {
        const editor = await openPlayground(page);
        await typeIn(editor, "Quoted");
        await page.getByTitle("Blockquote", { exact: true }).click();
        await expect(editor.locator("blockquote")).toHaveCount(1);
        await page.getByTitle("Blockquote", { exact: true }).click();
        await expect(editor.locator("blockquote")).toHaveCount(0);
        await expect(editor).toContainText("Quoted");

        await page.getByTitle("Blockquote", { exact: true }).click();
        await page.getByTitle("Blockquote", { exact: true }).click();
        await expect(editor.locator("blockquote blockquote")).toHaveCount(0);
    });

    test("a checklist item checks and unchecks, and a second insert stays unnested", async ({ page }) => {
        const editor = await openPlayground(page);
        await editor.click();
        await page.getByTitle("Checklist", { exact: true }).click();
        await page.keyboard.type("Ship the fix");
        const item = editor.locator("ul.wysiwyg-checklist li").first();
        await item.evaluate((li) => {
            const rect = li.getBoundingClientRect();
            li.dispatchEvent(new MouseEvent("mousedown", {
                bubbles: true,
                clientX: rect.left + 8,
                clientY: rect.top + rect.height / 2,
            }));
        });
        await expect(item).toHaveAttribute("data-checked", "true");
        await item.evaluate((li) => {
            const rect = li.getBoundingClientRect();
            li.dispatchEvent(new MouseEvent("mousedown", {
                bubbles: true,
                clientX: rect.left + 8,
                clientY: rect.top + rect.height / 2,
            }));
        });
        await expect(item).toHaveAttribute("data-checked", "false");

        await page.getByTitle("Checklist", { exact: true }).click();
        await expect(editor.locator("ul.wysiwyg-checklist")).toHaveCount(1);
        await expect(editor.locator("li ul, li .wysiwyg-checklist")).toHaveCount(0);
    });

    test("indent nests a list item and outdent restores it", async ({ page }) => {
        const editor = await openPlayground(page);
        await typeIn(editor, "One");
        await page.getByTitle("Bullet List", { exact: true }).click();
        await page.keyboard.press("End");
        await page.keyboard.press("Enter");
        await page.keyboard.type("Two");
        await expect(editor.locator("ul li")).toHaveCount(2);

        await editor.locator("li").nth(1).click();
        await page.getByTitle("Increase Indent", { exact: true }).click();
        await expect(editor.locator("ul ul li, ol ol li")).toContainText("Two");

        await page.getByTitle("Decrease Indent", { exact: true }).click();
        await expect(editor.locator("ul ul, ol ol")).toHaveCount(0);
        await expect(editor.locator("li")).toContainText(["One", "Two"]);
    });

    test("a link turns on and off", async ({ page }) => {
        const editor = await openPlayground(page);
        await typeIn(editor, "Docs");
        await selectText(editor, "Docs");
        await page.getByTitle("Add Link", { exact: true }).click();
        await page.getByLabel("Link URL").fill("https://example.com/docs");
        await page.getByTestId("link-popover").getByRole("button", { name: "Apply" }).click();
        await expect(editor.locator("a")).toHaveAttribute("href", "https://example.com/docs");

        await editor.locator("a").click();
        await page.getByTitle("Add Link", { exact: true }).click();
        await page.getByTestId("link-popover").getByRole("button", { name: "Remove" }).click();
        await expect(editor.locator("a")).toHaveCount(0);
        await expect(editor).toContainText("Docs");
    });

    test("a second code block stays unnested and undo removes the extra block", async ({ page }) => {
        const editor = await openPlayground(page);
        await editor.click();
        await page.getByTitle("Code Block", { exact: true }).click();
        await page.keyboard.type("const n = 1;");
        await expect(editor.locator("pre.wysiwyg-code-block")).toHaveCount(1);
        await page.getByTitle("Code Block", { exact: true }).click();
        await expect(editor.locator("pre.wysiwyg-code-block")).toHaveCount(2);
        await expect(editor.locator("pre pre")).toHaveCount(0);
        await page.getByTitle("Undo", { exact: true }).click();
        await expect(editor.locator("pre.wysiwyg-code-block")).toHaveCount(1);
        await expect(editor.locator("pre.wysiwyg-code-block")).toContainText("const n = 1;");
    });

    test("a second callout stays unnested and undo removes it", async ({ page }) => {
        const editor = await openPlayground(page);
        await editor.click();
        await page.getByTitle("Callout", { exact: true }).click();
        await page.keyboard.type("Remember");
        await expect(editor.locator(".wysiwyg-callout")).toHaveCount(1);
        await editor.locator(".wysiwyg-callout p").evaluate((node) => {
            const range = document.createRange();
            range.selectNodeContents(node);
            range.collapse(false);
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(range);
        });
        await page.getByTitle("Callout", { exact: true }).click();
        await expect(editor.locator(".wysiwyg-callout")).toHaveCount(2);
        await expect(editor.locator(".wysiwyg-callout .wysiwyg-callout")).toHaveCount(0);
        await expect(editor.locator(".wysiwyg-callout").first()).toContainText("Remember");
        await page.getByTitle("Undo", { exact: true }).click();
        await expect(editor.locator(".wysiwyg-callout")).toHaveCount(1);
        await expect(editor.locator(".wysiwyg-callout")).toContainText("Remember");
    });

    test("undo removes a divider and keeps the text above it", async ({ page }) => {
        const editor = await openPlayground(page);
        await typeIn(editor, "Above");
        await page.getByTitle("Horizontal Rule", { exact: true }).click();
        await expect(editor.locator("hr")).toHaveCount(1);
        await page.getByTitle("Undo", { exact: true }).click();
        await expect(editor.locator("hr")).toHaveCount(0);
        await expect(editor).toContainText("Above");
    });

    test("a quote is not placed inside a code block", async ({ page }) => {
        const editor = await openPlayground(page);
        await editor.click();
        await page.getByTitle("Code Block", { exact: true }).click();
        await page.keyboard.type("const n = 1;");
        await page.getByTitle("Blockquote", { exact: true }).click();
        await expect(editor.locator("pre.wysiwyg-code-block")).toContainText("const n = 1;");
        await expect(editor.locator("pre blockquote")).toHaveCount(0);
        await expect(editor.locator("blockquote")).toHaveCount(1);
    });

    test("a callout is not placed inside a code block", async ({ page }) => {
        const editor = await openPlayground(page);
        await editor.click();
        await page.getByTitle("Code Block", { exact: true }).click();
        await page.keyboard.type("const n = 1;");
        await page.getByTitle("Callout", { exact: true }).click();
        await expect(editor.locator("pre.wysiwyg-code-block")).toContainText("const n = 1;");
        await expect(editor.locator("pre .wysiwyg-callout")).toHaveCount(0);
        await expect(editor.locator(".wysiwyg-callout")).toHaveCount(1);
    });
});

test.describe("DOM editor format toggles", () => {
    test("bold, italic, and underline turn on and off", async ({ page }) => {
        await page.goto("/dom-editor");
        const editor = page.locator(".modern-editor");
        await editor.click();
        await page.keyboard.type("Toggle");

        for (const title of ["Bold", "Italic", "Underline"]) {
            await editor.evaluate((root) => {
                const range = document.createRange();
                range.selectNodeContents(root);
                const selection = window.getSelection();
                selection?.removeAllRanges();
                selection?.addRange(range);
            });
            await page.getByTitle(title, { exact: true }).click();
            const tag = title === "Bold" ? "strong" : title === "Italic" ? "em" : "u";
            await expect(editor.locator(tag)).toContainText("Toggle");
            await editor.locator(tag).evaluate((node) => {
                const range = document.createRange();
                range.selectNodeContents(node);
                const selection = window.getSelection();
                selection?.removeAllRanges();
                selection?.addRange(range);
            });
            await page.getByTitle(title, { exact: true }).click();
            await expect(editor.locator(tag)).toHaveCount(0);
            await expect(editor).toContainText("Toggle");
        }
    });
});
