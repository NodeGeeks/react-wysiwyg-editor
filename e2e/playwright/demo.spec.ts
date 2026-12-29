import { expect, test } from "./fixtures";
import { editorHtml, openDemo, paste, selectText } from "./helpers";

test.describe("Product presets", () => {
    test("ticket reply keeps the composer tools and hides document tools", async ({ page }) => {
        const editor = await openDemo(page, "Ticket reply", "Ticket reply editor");
        await expect(editor).toContainText("Thanks for reporting this");
        await expect(page.getByTitle("Bold", { exact: true }).locator("visible=true")).toBeVisible();
        await expect(page.getByTitle("Highlight", { exact: true }).locator("visible=true")).toBeVisible();
        await expect(page.getByTitle("Heading").locator("visible=true")).toHaveCount(0);
        await expect(page.getByTitle("Insert Table", { exact: true }).locator("visible=true")).toHaveCount(0);
        await expect(page.getByTitle("Find and replace", { exact: true }).locator("visible=true")).toHaveCount(0);
        await expect(page.getByTestId("word-count").locator("visible=true")).toHaveCount(0);
    });

    test("notes keep a compact toolbar", async ({ page }) => {
        await openDemo(page, "Task / ops notes", "Task / ops notes editor");
        await expect(page.getByTitle("Bold", { exact: true }).locator("visible=true")).toBeVisible();
        await expect(page.getByTitle("Checklist", { exact: true }).locator("visible=true")).toBeVisible();
        await expect(page.getByTitle("Underline", { exact: true }).locator("visible=true")).toHaveCount(0);
        await expect(page.getByTitle("Add Image", { exact: true }).locator("visible=true")).toHaveCount(0);
        await expect(page.getByTitle("Highlight", { exact: true }).locator("visible=true")).toHaveCount(0);
    });

    test("CRM email inserts a merge field and a template uses live bindings", async ({ page }) => {
        const editor = await openDemo(page, "CRM / sales email", "CRM / sales email editor");
        await expect(page.getByTestId("word-count").locator("visible=true")).toContainText("/ 180");
        await editor.click();
        await page.getByTitle("Insert Variable", { exact: true }).locator("visible=true").click();
        await page.locator(".template-dropdown").locator("visible=true").selectOption("contact.firstName");
        await expect(editor.locator(".template-binding")).toContainText("Jordan");

        await page.getByTitle("Template", { exact: true }).locator("visible=true").click();
        await page.locator(".template-dropdown").locator("visible=true").selectOption("Intro outreach");
        await expect(editor).toContainText("Hi Jordan");
        await expect(editor).toContainText("Northwind Logistics");

        await page.getByLabel("contact.firstName").fill("Casey");
        await expect(editor).toContainText("Casey");
    });

    test("ticket mention inserts a chip and Backspace removes it", async ({ page }) => {
        const editor = await openDemo(page, "Ticket reply", "Ticket reply editor");
        await editor.click();
        await page.keyboard.press("Control+End");
        await page.keyboard.type(" @Alex");
        const menu = page.getByTestId("mention-menu");
        await expect(menu).toBeVisible();
        await menu.getByRole("option", { name: "Alex Rivera" }).click();
        await expect(editor.locator(".wysiwyg-mention")).toContainText("@Alex Rivera");
        await editor.evaluate((root) => {
            const chip = root.querySelector(".wysiwyg-mention");
            const range = document.createRange();
            range.setStartAfter(chip!);
            range.collapse(true);
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(range);
        });
        await page.keyboard.press("Backspace");
        await expect(editor.locator(".wysiwyg-mention")).toHaveCount(0);
    });

    test("web builder template resolves product bindings", async ({ page }) => {
        const editor = await openDemo(page, "Web builder block", "Web builder block editor");
        await page.getByTitle("Template", { exact: true }).locator("visible=true").click();
        await page.locator(".template-dropdown").locator("visible=true").selectOption("Hero section");
        await expect(editor).toContainText("NodeGeeks Suite");
        await expect(editor).toContainText("Start free trial");
        await page.getByLabel("product.name").fill("Harbor");
        await expect(editor).toContainText("Harbor");
    });
});

test.describe("Knowledge base article", () => {
    test("saved article renders headings, a warning, a checklist, code, and a table", async ({ page }) => {
        const editor = await openDemo(page, "Knowledge base", "Knowledge base editor");
        await expect(editor.locator("h1")).toContainText("Incident response checklist");
        await expect(editor.locator(".wysiwyg-callout")).toHaveAttribute("data-callout", "warning");
        await expect(editor.locator("ul.wysiwyg-checklist li")).toHaveCount(3);
        await expect(editor.locator("pre.wysiwyg-code-block")).toHaveAttribute("data-language", "bash");
        await expect(editor.locator("table")).toContainText("Sev-1");
        await expect(page.getByRole("button", { name: "Code language: Bash" })).toBeVisible();
        await expect(page.getByTestId("outline-panel").locator("visible=true")).toContainText("First 15 minutes");
    });

    test("output preview uses the editor content styles and still accepts host CSS", async ({ page }) => {
        const editor = await openDemo(page, "Knowledge base", "Knowledge base editor");
        const preview = page.locator(".demo-preview").locator("visible=true");
        await expect(preview).toHaveClass(/nodegeeks-react-wysiwyg-content/);
        await expect(preview).not.toHaveClass(/nodegeeks-react-wysiwyg-editor/);

        const editorCallout = editor.locator(".wysiwyg-callout");
        const previewCallout = preview.locator(".wysiwyg-callout");
        await expect(previewCallout).toHaveCSS("background-color", await editorCallout.evaluate((node) => getComputedStyle(node).backgroundColor));
        await expect(preview.locator("ul.wysiwyg-checklist")).toHaveCSS("list-style-type", "none");
        await expect(preview.locator("pre.wysiwyg-code-block")).toHaveCSS("background-color", "rgb(248, 249, 250)");
        await expect(preview.locator("td").first()).toHaveCSS("border-top-style", "solid");
        await expect(preview).toHaveCSS("resize", "none");

        await page.addStyleTag({
            content: ".demo-preview .wysiwyg-callout[data-callout=\"warning\"] { background: rgb(255, 0, 0); }",
        });
        await expect(previewCallout).toHaveCSS("background-color", "rgb(255, 0, 0)");
        await expect(editorCallout).toHaveCSS("background-color", "rgb(255, 248, 232)");
    });

    test("checklist item toggles from the checkbox gutter", async ({ page }) => {
        const editor = await openDemo(page, "Knowledge base", "Knowledge base editor");
        const item = editor.locator("ul.wysiwyg-checklist li").first();
        await expect(item).toHaveAttribute("data-checked", "false");
        await item.scrollIntoViewIfNeeded();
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

    test("code language menu switches Bash to Python", async ({ page }) => {
        const editor = await openDemo(page, "Knowledge base", "Knowledge base editor");
        await page.getByRole("button", { name: "Code language: Bash" }).click();
        await page.getByRole("option", { name: "Python" }).click();
        await expect(editor.locator("pre.wysiwyg-code-block")).toHaveAttribute("data-language", "python");
    });

    test("comment, reply, resolve, and delete stay with the selected text", async ({ page }) => {
        const editor = await openDemo(page, "Knowledge base", "Knowledge base editor");
        await selectText(editor, "Declare the incident channel");
        const review = page.getByTestId("review-bar");
        await review.getByLabel("Comment").fill("Who owns this?");
        await expect(review.getByTitle("Comment")).toBeEnabled();
        await review.getByTitle("Comment").click();
        await expect(editor.locator(".wysiwyg-comment")).toContainText("Declare the incident channel");
        const thread = page.getByTestId("comment-thread");
        if (!(await thread.isVisible())) {
            await review.getByRole("button", { name: "Declare the incident channel" }).click();
        }
        await expect(thread).toContainText("Who owns this?");
        await thread.getByLabel("Reply").fill("The incident commander.");
        await thread.getByRole("button", { name: "Reply" }).click();
        await expect(thread).toContainText("The incident commander.");
        await thread.getByRole("button", { name: "Resolve" }).click();
        await expect(review.getByRole("button", { name: "Resolved" })).toBeVisible();
        if (!(await thread.isVisible())) {
            await review.getByRole("button", { name: "Resolved" }).click();
        }
        await thread.getByRole("button", { name: "Delete" }).click();
        await expect(page.getByTestId("comment-thread")).toHaveCount(0);
    });

    test("track changes records an insertion that can be accepted or rejected", async ({ page }) => {
        const editor = await openDemo(page, "Knowledge base", "Knowledge base editor");
        await page.getByTitle("Track changes").click();
        await expect(page.getByTitle("Track changes")).toHaveAttribute("aria-pressed", "true");
        await editor.click();
        await page.keyboard.press("Control+End");
        await page.keyboard.type("Z");
        await expect(editor.locator("ins.wysiwyg-change")).toContainText("Z");

        await editor.locator("ins.wysiwyg-change").evaluate((node) => {
            const range = document.createRange();
            range.selectNodeContents(node);
            range.collapse(false);
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(range);
            document.dispatchEvent(new Event("selectionchange"));
        });
        await page.getByRole("button", { name: "Reject" }).click();
        await expect(editor.locator("ins.wysiwyg-change")).toHaveCount(0);

        await editor.click();
        await page.keyboard.press("Control+End");
        await page.keyboard.type("Q");
        await editor.locator("ins.wysiwyg-change").evaluate((node) => {
            const range = document.createRange();
            range.selectNodeContents(node);
            range.collapse(false);
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(range);
            document.dispatchEvent(new Event("selectionchange"));
        });
        await page.getByRole("button", { name: "Accept" }).click();
        await expect(editor.locator("ins.wysiwyg-change")).toHaveCount(0);
        await expect(editor).toContainText("Q");
    });

    test("shared editing shows the peer and the local author", async ({ page }) => {
        await openDemo(page, "Knowledge base", "Knowledge base editor");
        await expect(page.getByTestId("review-bar")).toContainText("Sharing as Sam Chen");
        await expect(page.locator(".wysiwyg-caret")).toHaveAttribute("data-name", "Alex Rivera");
    });

    test("image upload inserts the returned file URL", async ({ page }) => {
        const editor = await openDemo(page, "Knowledge base", "Knowledge base editor");
        await editor.click();
        await page.getByTitle("Add Image", { exact: true }).locator("visible=true").click();
        const popover = page.getByTestId("image-popover");
        await popover.getByLabel("Upload file").setInputFiles({
            name: "diagram.png",
            mimeType: "image/png",
            buffer: Buffer.from(
                "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
                "base64",
            ),
        });
        const image = editor.locator("img");
        await expect(image).toHaveAttribute("src", /^blob:/);
        await expect(image).toHaveAttribute("alt", "diagram.png");
    });

    test("knowledge paste still sanitizes HTML", async ({ page }) => {
        const editor = await openDemo(page, "Knowledge base", "Knowledge base editor");
        await paste(editor, { html: "<p>Note</p><iframe src=\"https://example.com\"></iframe>", plain: "Note" });
        expect(await editorHtml(editor)).not.toContain("iframe");
        await expect(editor).toContainText("Note");
    });
});
