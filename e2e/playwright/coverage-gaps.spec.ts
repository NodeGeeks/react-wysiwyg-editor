import { expect, test } from "./fixtures";
import { editorHtml, openDemo, openPlayground, paste, selectText, typeIn } from "./helpers";

test.describe("Editor paths the first suite left thin", () => {
    test("find moves backward, submits with Enter, and closes from the toolbar", async ({ page }) => {
        const editor = await openPlayground(page);
        await typeIn(editor, "alpha beta alpha");
        await page.keyboard.press("Control+f");
        const bar = page.getByTestId("find-bar");
        await bar.getByPlaceholder("Find").fill("alpha");
        await expect(bar.locator(".wysiwyg-find__count")).toHaveText("1/2");
        await bar.getByTitle("Next match").click();
        await expect(bar.locator(".wysiwyg-find__count")).toHaveText("2/2");
        await bar.evaluate((form: HTMLFormElement) => form.requestSubmit());
        await expect(bar.locator(".wysiwyg-find__count")).toHaveText("1/2");
        await bar.getByTitle("Previous match").click();
        await expect(bar.locator(".wysiwyg-find__count")).toHaveText("2/2");
        await page.getByTitle("Find and replace", { exact: true }).click();
        await expect(bar).toHaveCount(0);
    });

    test("slash menu moves with arrows and inserts on hover click", async ({ page }) => {
        const editor = await openPlayground(page);
        await editor.click();
        await page.keyboard.type("/");
        const menu = page.getByTestId("slash-menu");
        await expect(menu).toBeVisible();
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("ArrowUp");
        await menu.getByRole("option", { name: "Heading 2" }).hover();
        await menu.getByRole("option", { name: "Heading 2" }).click();
        await page.keyboard.type("Hovered heading");
        await expect(editor.locator("h2")).toContainText("Hovered heading");
    });

    test("slash menu inserts a quote, code block, checklist, and image prompt", async ({ page }) => {
        const editor = await openPlayground(page);
        await editor.click();
        await page.keyboard.type("/quote");
        await page.keyboard.press("Enter");
        await page.keyboard.type("Quoted");
        await expect(editor.locator("blockquote")).toContainText("Quoted");

        await page.keyboard.press("Control+a");
        await page.keyboard.press("Backspace");
        await page.keyboard.type("/code");
        await page.keyboard.press("Enter");
        await expect(editor.locator("pre.wysiwyg-code-block")).toBeVisible();

        await page.keyboard.press("Control+a");
        await page.keyboard.press("Backspace");
        await page.keyboard.type("/check");
        await page.keyboard.press("Enter");
        await expect(editor.locator("ul.wysiwyg-checklist")).toBeVisible();

        await page.keyboard.press("Control+a");
        await page.keyboard.press("Backspace");
        await page.keyboard.type("/image");
        await page.keyboard.press("Enter");
        await expect(page.getByTestId("image-popover")).toBeVisible();
        await page.getByLabel("Close image").click();
    });

    test("link popover edits an existing URL and can be closed", async ({ page }) => {
        const editor = await openPlayground(page);
        await typeIn(editor, "Docs");
        await selectText(editor, "Docs");
        await page.getByTitle("Add Link", { exact: true }).click();
        await page.getByLabel("Link URL").fill("https://example.com/one");
        await page.getByTestId("link-popover").getByRole("button", { name: "Apply" }).click();
        await editor.locator("a").click();
        const popover = page.getByTestId("link-popover");
        await expect(popover).toBeVisible();
        await expect(popover.getByRole("link", { name: "Open" })).toHaveAttribute("href", "https://example.com/one");
        await popover.evaluate((form: HTMLFormElement) => {
            const input = form.querySelector<HTMLInputElement>("[aria-label='Link URL']");
            if (!input) throw new Error("missing link URL");
            const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
            setter?.call(input, "https://example.com/two");
            input.dispatchEvent(new Event("input", { bubbles: true }));
            form.requestSubmit();
        });
        await expect(editor.locator("a")).toHaveAttribute("href", "https://example.com/two");
        await editor.locator("a").evaluate((link) => {
            const range = document.createRange();
            range.selectNodeContents(link);
            range.collapse(true);
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(range);
            document.dispatchEvent(new Event("selectionchange"));
        });
        await expect(page.getByTestId("link-popover")).toBeVisible();
        await page.getByLabel("Close link").click();
        await expect(page.getByTestId("link-popover")).toHaveCount(0);
    });

    test("clicking an image opens the editor and updates alt text", async ({ page }) => {
        const editor = await openPlayground(page);
        await editor.click();
        await page.getByTitle("Add Image", { exact: true }).click();
        const create = page.getByTestId("image-popover");
        await create.getByLabel("Image URL").fill("https://example.com/photo.png");
        await create.getByLabel("Alt text").fill("Before");
        await create.getByRole("button", { name: "Apply" }).click();
        await editor.locator("img").click();
        const edit = page.getByTestId("image-popover");
        await expect(edit).toBeVisible();
        await edit.getByLabel("Alt text").fill("After");
        await edit.getByTitle("S width").click();
        await expect(editor.locator("img")).toHaveAttribute("alt", "After");
        await expect(editor.locator("img")).toHaveAttribute("width", "240");
    });

    test("collapsed link insert uses the URL as the label", async ({ page }) => {
        const editor = await openPlayground(page);
        await editor.click();
        await page.getByTitle("Add Link", { exact: true }).click();
        await page.getByLabel("Link URL").fill("https://example.com/plain");
        await page.getByTestId("link-popover").getByRole("button", { name: "Apply" }).click();
        await expect(editor.locator("a")).toHaveAttribute("href", "https://example.com/plain");
        await expect(editor.locator("a")).toContainText("https://example.com/plain");
    });

    test("Shift paste stays plain text and code blocks paste as text", async ({ page }) => {
        const editor = await openPlayground(page);
        await editor.click();
        await page.keyboard.press("Control+Shift+V");
        await paste(editor, { html: "<p><b>Bold paste</b></p>", plain: "Bold paste" });
        expect((await editorHtml(editor)).toLowerCase()).not.toContain("<b>");
        await expect(editor).toContainText("Bold paste");

        await page.keyboard.press("Control+a");
        await page.keyboard.press("Backspace");
        await page.getByTitle("Code Block", { exact: true }).click();
        await paste(editor.locator("pre.wysiwyg-code-block"), { plain: "const n = 1;" });
        await expect(editor.locator("pre.wysiwyg-code-block")).toContainText("const n = 1;");
    });

    test("language and callout menus close on Escape or an outside click", async ({ page }) => {
        const editor = await openPlayground(page);
        await editor.click();
        await page.getByTitle("Code Block", { exact: true }).click();
        await page.getByRole("button", { name: "Code language: Plain text" }).click();
        await expect(page.getByRole("listbox", { name: "Code languages" })).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(page.getByRole("listbox", { name: "Code languages" })).toHaveCount(0);

        await page.getByTitle("Callout", { exact: true }).click();
        await page.getByTestId("callout-picker").getByRole("button").click();
        await expect(page.getByRole("listbox", { name: "Callout type" })).toBeVisible();
        await page.locator("h1").first().click();
        await expect(page.getByRole("listbox", { name: "Callout type" })).toHaveCount(0);
    });

    test("outline starts empty and the text color button applies the swatch", async ({ page }) => {
        const editor = await openPlayground(page);
        await expect(page.getByTestId("outline-panel")).toContainText("Add a heading");
        await typeIn(editor, "Painted");
        await selectText(editor, "Painted");
        await page.getByTestId("color-input").evaluate((input: HTMLInputElement) => {
            input.value = "#0055aa";
            input.dispatchEvent(new Event("input", { bubbles: true }));
        });
        await page.getByTitle("Apply text color").click();
        const html = (await editorHtml(editor)).toLowerCase();
        expect(html.includes("#0055aa") || html.includes("rgb(0, 85, 170)")).toBeTruthy();
    });

    test("table bar inserts a row above and a column to the left", async ({ page }) => {
        const editor = await openPlayground(page);
        await editor.click();
        await page.getByTitle("Insert Table", { exact: true }).click();
        const cell = page.locator(".table-popover-cell").nth(0);
        await cell.hover();
        await cell.click();
        await expect(editor.locator("table tr")).toHaveCount(1);
        await editor.locator("table td").first().click();
        const bar = page.getByTestId("table-edit-bar");
        await bar.getByTitle("Row above").click();
        await expect(editor.locator("table tr")).toHaveCount(2);
        await editor.locator("table td, table th").first().click();
        await expect(bar).toBeVisible();
        await bar.getByTitle("Column left").click();
        await expect(editor.locator("table tr").first().locator("td, th")).toHaveCount(2);
    });
});

test.describe("Review, upload, and limits", () => {
    test("mention menu filters and inserts with the keyboard", async ({ page }) => {
        const editor = await openDemo(page, "Ticket reply", "Ticket reply editor");
        await editor.click();
        await page.keyboard.press("Control+End");
        await page.keyboard.type(" @Al");
        const menu = page.getByTestId("mention-menu");
        await expect(menu).toBeVisible();
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("ArrowUp");
        await page.keyboard.press("Enter");
        await expect(editor.locator(".wysiwyg-mention")).toContainText("@Alex Rivera");
    });

    test("track changes marks deletions and a resolved comment can reopen", async ({ page }) => {
        const editor = await openDemo(page, "Knowledge base", "Knowledge base editor");
        await selectText(editor, "Declare the incident channel");
        const review = page.getByTestId("review-bar");
        await review.getByLabel("Comment").fill("Check this");
        await review.getByTitle("Comment").click();
        const thread = page.getByTestId("comment-thread");
        if (!(await thread.isVisible())) {
            await review.getByRole("button", { name: "Declare the incident channel" }).click();
        }
        await thread.getByRole("button", { name: "Resolve" }).click();
        await expect(review.getByRole("button", { name: "Resolved" })).toBeVisible();
        if (!(await thread.isVisible())) {
            await review.getByRole("button", { name: "Resolved" }).click();
        }
        await thread.getByRole("button", { name: "Reopen" }).click();
        await expect(thread.getByRole("button", { name: "Resolve" })).toBeVisible();

        await page.getByTitle("Track changes").click();
        await editor.locator("h1").click();
        await page.keyboard.press("End");
        await page.keyboard.press("Backspace");
        await expect(editor.locator("del.wysiwyg-change")).toHaveCount(1);
        await editor.locator("h1").click();
        await page.keyboard.press("Home");
        await page.keyboard.press("Delete");
        await expect(editor.locator("del.wysiwyg-change")).toHaveCount(2);
    });

    test("dropping a file and pasting a non-image upload insert links or images", async ({ page }) => {
        const editor = await openDemo(page, "Knowledge base", "Knowledge base editor");
        await editor.click();
        await editor.evaluate((root) => {
            const transfer = new DataTransfer();
            transfer.items.add(new File(["hello"], "notes.txt", { type: "text/plain" }));
            root.dispatchEvent(new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer: transfer }));
            root.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: transfer }));
        });
        await expect(editor.locator("a")).toContainText("notes.txt");
        await expect(editor.locator("a")).toHaveAttribute("href", /^blob:/);

        await editor.evaluate((root) => {
            const transfer = new DataTransfer();
            const bytes = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0));
            transfer.items.add(new File([bytes], "paste.png", { type: "image/png" }));
            root.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: transfer }));
        });
        await expect(editor.locator("img[alt='paste.png']")).toHaveAttribute("src", /^blob:/);
    });

    test("CRM word count marks a document over the limit", async ({ page }) => {
        const editor = await openDemo(page, "CRM / sales email", "CRM / sales email editor");
        await editor.click();
        await page.keyboard.press("Control+End");
        await page.keyboard.insertText(` ${"word ".repeat(190)}`);
        await expect(page.getByTestId("word-count").locator("visible=true")).toHaveClass(/is-over/);
    });
});
