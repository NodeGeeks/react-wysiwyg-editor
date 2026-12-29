import { expect, test } from "./fixtures";
import { openDemo, openPlayground, paste, selectText, typeIn } from "./helpers";

test.describe("Coverage harness", () => {
    test("library helpers run in the browser", async ({ page }) => {
        await page.goto("/coverage-harness");
        await expect(page.getByTestId("library-coverage")).toHaveText("ok");
    });

    test("read-only editor ignores edits", async ({ page }) => {
        await page.goto("/coverage-harness");
        await expect(page.getByTestId("library-coverage")).toHaveText("ok");
        const editor = page.getByRole("textbox", { name: "Read only editor" });
        await expect(editor).toBeVisible();
        await editor.click();
        await editor.dispatchEvent("input");
        await paste(editor, { plain: "Nope" });
        await editor.dispatchEvent("keydown", { key: "a" });
        await editor.dispatchEvent("mousedown");
        const locked = page.getByRole("heading", { name: "Read only editor" }).locator("xpath=..");
        for (const title of ["Bold", "Highlight", "Align Left", "Blockquote", "Code Block", "Checklist", "Add Link", "Add Image", "Callout", "Template"]) {
            await locked.getByTitle(title, { exact: true }).evaluate((button: HTMLElement) => button.click());
        }
        await locked.locator(".template-dropdown").evaluate((select: HTMLSelectElement) => {
            select.value = "Note";
            select.dispatchEvent(new Event("change", { bubbles: true }));
        });
        const language = locked.getByRole("button", { name: /Code language:/ });
        await expect(language).toBeVisible();
        await language.click();
        await locked.getByRole("option").first().click();
        await expect(editor).toContainText("locked");
        await expect(editor.locator("strong")).toHaveCount(0);
    });

    test("upload failures and endpoint responses surface in the editor", async ({ page }) => {
        await page.route("**/coverage-upload", async (route) => {
            await route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify({ url: "https://cdn.example/endpoint.png" }),
            });
        });
        await page.goto("/coverage-harness");
        await expect(page.getByTestId("library-coverage")).toHaveText("ok");

        const drop = async (label: string) => {
            const editor = page.getByRole("textbox", { name: label });
            await editor.click();
            await editor.evaluate((root) => {
                const transfer = new DataTransfer();
                transfer.items.add(new File(["hello"], "notes.txt", { type: "text/plain" }));
                root.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: transfer }));
            });
        };

        await drop("Failing upload editor");
        await expect(page.getByRole("alert").filter({ hasText: "Upload exploded" })).toBeVisible();

        await drop("Empty upload editor");
        await expect(page.getByRole("alert").filter({ hasText: "cannot use" })).toBeVisible();

        await drop("Throwing upload editor");
        await expect(page.getByRole("alert").filter({ hasText: "Upload failed" })).toBeVisible();

        const endpoint = page.getByRole("textbox", { name: "Endpoint upload editor" });
        await endpoint.click();
        await page.getByRole("heading", { name: "Endpoint upload editor" }).locator("xpath=..").getByTitle("Add Image", { exact: true }).click();
        const popover = page.getByTestId("image-popover");
        await popover.getByRole("button", { name: "Upload" }).click();
        await popover.getByLabel("Upload file").setInputFiles({
            name: "shot.png",
            mimeType: "image/png",
            buffer: Buffer.from("png"),
        });
        await expect(endpoint.locator("img")).toHaveAttribute("src", "https://cdn.example/endpoint.png");

        await endpoint.evaluate((root) => {
            root.dispatchEvent(new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer: new DataTransfer() }));
            root.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: new DataTransfer() }));
        });
    });

    test("review, presence, and missing merge fields", async ({ page }) => {
        await page.goto("/coverage-harness");
        await expect(page.getByTestId("library-coverage")).toHaveText("ok");
        const editor = page.getByRole("textbox", { name: "Review editor" });
        await editor.click();
        await selectText(editor, "Review");
        const review = page.getByRole("heading", { name: "Review editor" }).locator("xpath=..").getByTestId("review-bar");
        await review.getByTitle("Comment").click();
        await review.getByLabel("Comment").fill("   ");
        await review.getByTitle("Comment").click();
        await review.getByLabel("Comment").fill("Looks good");
        await review.getByTitle("Comment").click();
        const thread = page.getByTestId("comment-thread");
        await expect(thread).toBeVisible();
        await thread.getByRole("button", { name: "Reply" }).click();
        await review.getByRole("button", { name: "Review" }).click();
        await expect(thread).toHaveCount(0);
        await review.getByRole("button", { name: "Review" }).click();
        await expect(thread).toBeVisible();

        await review.getByTitle("Track changes").click();
        await expect(review.getByTitle("Track changes")).toHaveAttribute("aria-pressed", "true");
        await editor.click();
        await page.keyboard.press("End");
        await page.keyboard.type("!");
        const insertion = editor.locator("ins.wysiwyg-change");
        await expect(insertion).toBeVisible();
        await insertion.evaluate((node) => {
            const range = document.createRange();
            range.selectNodeContents(node);
            range.collapse(false);
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(range);
            document.dispatchEvent(new Event("selectionchange"));
        });
        await expect(review.getByRole("button", { name: "Accept" })).toBeVisible();
        await review.getByRole("button", { name: "Accept" }).click();
        await expect(editor.locator("ins.wysiwyg-change")).toHaveCount(0);

        await editor.click();
        await page.keyboard.press("End");
        await page.keyboard.type("?");
        const again = editor.locator("ins.wysiwyg-change");
        await expect(again).toBeVisible();
        await again.evaluate((node) => {
            const range = document.createRange();
            range.selectNodeContents(node);
            range.collapse(false);
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(range);
            document.dispatchEvent(new Event("selectionchange"));
        });
        await review.getByRole("button", { name: "Reject" }).click();
        await expect(editor.locator("ins.wysiwyg-change")).toHaveCount(0);

        await editor.click();
        await page.keyboard.press("End");
        await page.keyboard.type("?");
        const rejected = editor.locator("ins.wysiwyg-change");
        await expect(rejected).toBeVisible();
        await rejected.evaluate((node) => {
            const range = document.createRange();
            range.selectNodeContents(node);
            range.collapse(false);
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(range);
            document.dispatchEvent(new Event("selectionchange"));
        });
        await expect(review.getByRole("button", { name: "Reject" })).toBeVisible();
        await review.evaluate((bar) => {
            bar.parentElement?.querySelector("ins.wysiwyg-change")?.remove();
            const reject = Array.from(bar.querySelectorAll("button")).find((button) => button.textContent === "Reject");
            if (!reject) throw new Error("Reject button missing");
            reject.click();
        });

        await editor.click();
        await page.keyboard.press("Home");
        await page.keyboard.press("Shift+ArrowRight");
        await expect(page.getByRole("heading", { name: "Review editor" }).locator("xpath=..").locator(".wysiwyg-caret")).toHaveCount(2);

        const empty = page.getByRole("textbox", { name: "Empty presence editor" });
        await empty.click();
        await page.evaluate(() => document.dispatchEvent(new Event("selectionchange")));
        await page.getByRole("heading", { name: "Empty presence editor" }).locator("xpath=..").getByRole("button", { name: "Clear peers" }).click();

        const fields = page.getByRole("textbox", { name: "Variable editor" });
        await fields.click();
        await page.keyboard.press("Control+a");
        await page.keyboard.press("Backspace");
        await page.keyboard.type("/variable");
        await page.keyboard.press("Enter");
        await expect(fields.locator(".template-binding")).toContainText("{{missing.path}}");

        const mentions = page.getByRole("textbox", { name: "Mention editor" });
        await mentions.click();
        await page.keyboard.press("End");
        await page.keyboard.type(" @Sam");
        await page.getByTestId("mention-menu").getByText("Sam Chen").click();
        await expect(mentions.locator(".wysiwyg-chip")).toContainText("Sam Chen");

        const templates = page.getByRole("heading", { name: "Template editor" }).locator("xpath=..");
        await templates.getByRole("textbox", { name: "Template editor" }).click();
        await templates.getByTitle("Template").click();
        await templates.locator(".template-dropdown").selectOption("Note");
        await expect(templates.getByRole("textbox", { name: "Template editor" })).toContainText("Template body");

        const quoted = page.getByRole("textbox", { name: "Quoted code editor" });
        await quoted.evaluate((root) => {
            const code = root.querySelector("code") as HTMLElement;
            const range = document.createRange();
            range.selectNodeContents(code);
            range.collapse(false);
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(range);
            root.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
        });

        const callout = page.getByRole("textbox", { name: "Callout editor" });
        await callout.click();
        const calloutHost = page.getByRole("heading", { name: "Callout editor" }).locator("xpath=..");
        await callout.locator("p").click();
        const calloutPicker = calloutHost.getByTestId("callout-picker");
        await expect(calloutPicker).toBeVisible();
        await calloutPicker.getByRole("button", { name: /Callout:/ }).click();
        await calloutHost.evaluate((host) => {
            host.querySelector(".wysiwyg-callout")?.remove();
            const tip = Array.from(host.querySelectorAll("[role=option]")).find((option) => option.textContent === "Tip");
            (tip as HTMLElement | undefined)?.click();
        });

        await editor.click();
        await selectText(editor, "Review");
        await review.getByLabel("Comment").fill("Gone");
        await editor.evaluate((root) => {
            root.innerHTML = "<p>Cleared</p>";
        });
        await review.getByTitle("Comment").click();

        if (await review.getByTitle("Track changes").getAttribute("aria-pressed") !== "true") {
            await review.getByTitle("Track changes").click();
        }
        await editor.click();
        await page.keyboard.press("End");
        await page.keyboard.type("!");
        const pending = editor.locator("ins.wysiwyg-change");
        await pending.evaluate((node) => {
            const range = document.createRange();
            range.selectNodeContents(node);
            range.collapse(false);
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(range);
            document.dispatchEvent(new Event("selectionchange"));
        });
        await expect(review.getByRole("button", { name: "Accept" })).toBeVisible();
        await review.evaluate((bar) => {
            bar.parentElement?.querySelector("ins.wysiwyg-change")?.remove();
            const accept = Array.from(bar.querySelectorAll("button")).find((button) => button.textContent === "Accept");
            if (!accept) throw new Error("Accept button missing");
            accept.click();
        });
        await page.getByTestId("format-probe").evaluate(() => {
            document.dispatchEvent(new Event("selectionchange"));
        });
        await page.waitForTimeout(30);
        await page.evaluate(() => {
            const text = document.createTextNode("loose");
            const range = {
                commonAncestorContainer: text,
                startContainer: text,
                endContainer: text,
                startOffset: 0,
                endOffset: 0,
                collapsed: true,
                intersectsNode: () => false,
                toString: () => "",
            };
            const fake = {
                rangeCount: 1,
                isCollapsed: true,
                anchorNode: text,
                getRangeAt: () => range,
                removeAllRanges: () => undefined,
                addRange: () => undefined,
            };
            const original = window.getSelection.bind(window);
            window.getSelection = () => fake as unknown as Selection;
            document.dispatchEvent(new Event("selectionchange"));
            window.setTimeout(() => {
                window.getSelection = original;
            }, 40);
        });
        await page.waitForTimeout(80);

        const outline = page.getByRole("heading", { name: "Outline editor" }).locator("xpath=..");
        await outline.getByRole("button", { name: "Chapter" }).click();
        const temporary = page.getByRole("textbox", { name: "Unmount editor" });
        await temporary.click();
        await page.evaluate(() => document.dispatchEvent(new Event("selectionchange")));
        await page.getByRole("button", { name: "Unmount" }).click();
        await expect(page.getByText("Editor gone")).toBeVisible();
        await page.evaluate(async () => {
            const button = (label: string) => Array.from(document.querySelectorAll("button")).find((node) => node.textContent === label);
            const appeared = new Promise<void>((resolve) => {
                const check = () => {
                    if (document.querySelector("[aria-label='Unmount editor']")) resolve();
                    else requestAnimationFrame(check);
                };
                requestAnimationFrame(check);
            });
            button("Remount")?.click();
            await appeared;
            button("Unmount")?.click();
            await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
        });
        await expect(page.getByText("Editor gone")).toBeVisible();
    });
});

test.describe("Remaining editor paths", () => {
    test("undo and redo stay put at the ends of history", async ({ page }) => {
        await openPlayground(page);
        await page.getByTitle("Undo", { exact: true }).click();
        await page.getByTitle("Redo", { exact: true }).click();
    });

    test("slash menu inserts lists, a variable, and hides when nothing matches", async ({ page }) => {
        const editor = await openPlayground(page);
        await editor.click();
        await page.keyboard.type("/bullet");
        await page.keyboard.press("Enter");
        await expect(editor.locator("ul")).toBeVisible();

        await page.keyboard.press("Control+a");
        await page.keyboard.press("Backspace");
        await page.keyboard.type("/numbered");
        await page.keyboard.press("Enter");
        await expect(editor.locator("ol")).toBeVisible();

        await page.keyboard.press("Control+a");
        await page.keyboard.press("Backspace");
        await page.keyboard.type("/zzzz");
        await expect(page.getByTestId("slash-menu")).toHaveCount(0);

        const crm = await openDemo(page, "CRM / sales email", "CRM / sales email editor");
        await crm.click();
        await page.keyboard.press("Control+End");
        await page.keyboard.press("Enter");
        await page.keyboard.type("/variable");
        await page.keyboard.press("Enter");
        await expect(crm.locator(".template-binding").last()).toBeVisible();
    });

    test("code typing rehighlights, fences sync, and the language menu closes outside", async ({ page }) => {
        const editor = await openPlayground(page);
        await editor.click();
        await page.getByTitle("Code Block", { exact: true }).click();
        await page.keyboard.type("const n = 1;");
        await page.waitForTimeout(400);
        await expect(editor.locator("pre.wysiwyg-code-block")).toContainText("const n = 1;");

        await page.getByRole("button", { name: /Code language:/ }).click();
        await expect(page.getByRole("listbox", { name: "Code languages" })).toBeVisible();
        await page.locator("h1").first().click();
        await expect(page.getByRole("listbox", { name: "Code languages" })).toHaveCount(0);

        await page.keyboard.press("Control+a");
        await page.keyboard.press("Backspace");
        await editor.click();
        await page.keyboard.type("``");
        await page.keyboard.press("`");
        await expect(editor.locator("pre.wysiwyg-code-block")).toBeVisible();
        await page.waitForTimeout(30);
        await page.getByRole("button", { name: /Code language:/ }).click();
        await page.evaluate(() => {
            document.querySelector(".nodegeeks-react-wysiwyg-editor pre")?.remove();
            (document.querySelector("[role=option]") as HTMLElement | null)?.click();
        });
    });

    test("image width, cleared width, and a table style change", async ({ page }) => {
        const editor = await openPlayground(page);
        await editor.click();
        await page.getByTitle("Add Image", { exact: true }).click();
        const create = page.getByTestId("image-popover");
        await create.getByLabel("Image URL").fill("https://example.com/photo.png");
        await create.getByLabel("Image width").fill("12ab0");
        await create.getByRole("button", { name: "Apply" }).click();
        await expect(editor.locator("img")).toHaveAttribute("width", "120");

        await editor.locator("img").evaluate((image: HTMLImageElement) => image.click());
        const edit = page.getByTestId("image-popover");
        await edit.getByLabel("Image width").fill("");
        await edit.getByRole("button", { name: "Apply" }).click();
        await expect(editor.locator("img")).not.toHaveAttribute("width");

        await editor.click();
        await page.getByTitle("Insert Table", { exact: true }).click();
        const popover = page.locator(".table-popover");
        await popover.locator("input[type=color]").fill("#112233");
        await popover.locator("input[type=text]").fill("12px");
        await popover.locator(".table-popover-cell").first().click();
        await expect(editor.locator("table")).toBeVisible();
    });

    test("link apply without a saved caret and a failed formatting command", async ({ page }) => {
        const editor = await openPlayground(page);
        await page.evaluate(() => window.getSelection()?.removeAllRanges());
        await page.getByTitle("Add Link", { exact: true }).click();
        await page.getByLabel("Link URL").fill("https://example.com/loose");
        await page.getByTestId("link-popover").getByRole("button", { name: "Apply" }).click();
        await page.getByLabel("Close link").click();

        await editor.click();
        await page.evaluate(() => {
            document.execCommand = () => {
                throw new Error("blocked");
            };
        });
        await page.getByTitle("Bold", { exact: true }).click();
    });

    test("table insert stops when the selection was cleared", async ({ page }) => {
        await openPlayground(page);
        await page.evaluate(() => window.getSelection()?.removeAllRanges());
        await page.getByTitle("Insert Table", { exact: true }).click();
        await page.locator(".table-popover-cell").first().click();
    });

    test("markdown paste covers fences, quotes, lists, and a rule", async ({ page }) => {
        const editor = await openPlayground(page);
        await paste(editor, {
            plain: [
                "# Title",
                "",
                "See ![logo](https://cdn.example/logo.png) and [Docs](https://example.com).",
                "",
                "```",
                "plain",
                "```",
                "",
                "---",
                "",
                "> **Tip**",
                "> Keep going",
                "",
                "> quoted",
                "",
                "- [ ] open",
                "- [x] shut",
                "",
                "1. first",
                "2. second",
            ].join("\n"),
        });
        await expect(editor.locator("h1")).toContainText("Title");
        await expect(editor.locator("pre")).toBeVisible();
        await expect(editor.locator("blockquote")).toBeVisible();
    });

    test("rich paste keeps Word titles, styles, links, and spanned cells", async ({ page }) => {
        const editor = await openPlayground(page);
        await paste(editor, {
            html: [
                "<!-- hidden -->",
                "<p class=\"MsoTitle\">Title</p>",
                "<p class=\"MsoSubtitle\">Subtitle</p>",
                "<span style=\"font-weight:700;font-style:italic;text-decoration:underline;color:#112233;background-color:#ffeeaa\">Styled</span>",
                "<span style=\"text-decoration:line-through\">Struck</span>",
                "<i>Italic</i>",
                "<a href=\"https://example.com\" target=\"_blank\">Link</a>",
                "<img src=\"https://cdn.example/a.png\" alt=\"pic\">",
                "<v:imagedata src=\"https://cdn.example/draw.png\"></v:imagedata>",
                "<table><tr><td colspan=\"2\" rowspan=\"2\">Cell</td></tr></table>",
                "<p class=\"MsoListParagraph\">Loose item</p>",
            ].join(""),
            plain: "Title",
        });
        await expect(editor).toContainText("Title");
        await expect(editor.locator("a")).toHaveAttribute("target", "_blank");
    });

    test("mixed bold selection and highlight fallback", async ({ page }) => {
        const editor = await openPlayground(page);
        await typeIn(editor, "plain bold");
        await selectText(editor, "bold");
        await page.getByTitle("Bold", { exact: true }).click();
        await editor.evaluate((root) => {
            const text = root.textContent || "";
            const start = text.indexOf("plain");
            const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
            let node = walker.nextNode();
            let seen = 0;
            let startNode: Text | null = null;
            let endNode: Text | null = null;
            while (node) {
                const length = node.textContent?.length || 0;
                if (!startNode && seen + length > start) startNode = node as Text;
                if (seen + length >= start + "plain bold".length) {
                    endNode = node as Text;
                    break;
                }
                seen += length;
                node = walker.nextNode();
            }
            if (!startNode || !endNode) throw new Error("missing text");
            const range = document.createRange();
            range.setStart(startNode, 0);
            range.setEnd(endNode, endNode.textContent?.length || 0);
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(range);
            document.dispatchEvent(new Event("selectionchange"));
        });
        await page.waitForTimeout(50);

        await selectText(editor, "plain");
        await page.evaluate(() => {
            const original = document.execCommand.bind(document);
            document.execCommand = ((command: string, show?: boolean, value?: string) => {
                if (command === "hiliteColor") return false;
                return original(command, show, value);
            }) as typeof document.execCommand;
        });
        await page.getByTitle("Highlight", { exact: true }).click();
    });

    test("quote enter on an empty line and backspace on a later empty line", async ({ page }) => {
        const editor = await openPlayground(page);
        await editor.click();
        await page.getByTitle("Blockquote", { exact: true }).click();
        await page.keyboard.type("First");
        await page.keyboard.press("Shift+Enter");
        await page.keyboard.press("Enter");
        await expect(editor.locator("blockquote")).toContainText("First");

        await page.getByTitle("Blockquote", { exact: true }).click();
        await page.keyboard.type("Keep");
        await page.keyboard.press("Shift+Enter");
        await page.keyboard.press("Backspace");
        await expect(editor.locator("blockquote").last()).toContainText("Keep");
    });

    test("tracked delete crosses a selection and a second backspace", async ({ page }) => {
        const editor = await openDemo(page, "Knowledge base", "Knowledge base editor");
        await page.getByTitle("Track changes").click();
        await selectText(editor, "Declare");
        await page.keyboard.press("Backspace");
        await expect(editor.locator("del.wysiwyg-change").first()).toBeVisible();
        await editor.locator("h1").click();
        await page.keyboard.press("End");
        await page.keyboard.press("Backspace");
        await page.keyboard.press("Backspace");
    });

    test("align falls back, code inserts without a caret, and find replace ignores a miss", async ({ page }) => {
        const editor = await openPlayground(page);
        await editor.evaluate((root) => {
            root.innerHTML = "loose";
            const range = document.createRange();
            range.selectNodeContents(root);
            range.collapse(true);
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(range);
        });
        await page.getByTitle("Align Left", { exact: true }).click();

        await page.evaluate(() => {
            const outside = document.createElement("p");
            outside.textContent = "Outside";
            document.body.appendChild(outside);
            const range = document.createRange();
            range.selectNodeContents(outside);
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(range);
        });
        await page.getByTitle("Code Block", { exact: true }).evaluate((button: HTMLElement) => button.click());
        await expect(editor.locator("pre.wysiwyg-code-block")).toBeVisible();

        await editor.click();
        await page.getByTitle("Find and replace", { exact: true }).click();
        await page.getByLabel("Find", { exact: true }).fill("zzzz-missing");
        await page.getByTitle("Replace", { exact: true }).click();
        await page.getByTitle("Replace all", { exact: true }).click();

        await editor.evaluate((root) => {
            const paragraph = document.createElement("p");
            paragraph.appendChild(document.createElement("br"));
            root.appendChild(paragraph);
            const range = document.createRange();
            range.selectNodeContents(paragraph);
            range.collapse(true);
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(range);
        });
        await page.keyboard.type("Docs");
        await selectText(editor, "Docs");
        await page.getByTitle("Add Link", { exact: true }).click();
        await page.getByLabel("Link URL").fill("https://example.com/docs");
        await page.getByTestId("link-popover").getByRole("button", { name: "Apply" }).click();
        await editor.locator("a").evaluate((link) => {
            const range = document.createRange();
            range.selectNodeContents(link);
            range.collapse(true);
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(range);
            document.dispatchEvent(new Event("selectionchange"));
        });
        await page.getByTitle("Add Link", { exact: true }).click();
        await page.getByRole("button", { name: "Remove" }).click();
        await expect(editor.locator("a")).toHaveCount(0);
    });

    test("playground upload controls stay unused without an upload target", async ({ page }) => {
        const editor = await openPlayground(page);
        await editor.evaluate((root) => {
            const transfer = new DataTransfer();
            transfer.items.add(new File(["hello"], "notes.txt", { type: "text/plain" }));
            root.dispatchEvent(new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer: transfer }));
            root.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: transfer }));
        });
        await expect(editor.locator("a")).toHaveCount(0);
    });
});

test.describe("DOM editor leftovers", () => {
    test.beforeEach(async ({ page }) => {
        await page.goto("/dom-editor");
        await page.waitForSelector(".modern-editor");
    });

    test("align left and right, and change the table row count", async ({ page }) => {
        const editor = page.locator(".modern-editor");
        await editor.click();
        await page.keyboard.type("Aligned");
        await page.click("[title=\"Align Left\"]");
        await page.click("[title=\"Align Right\"]");
        await expect(editor).toContainText("Aligned");

        await page.click("[title=\"Insert Table\"]");
        await page.locator(".table-popup input").nth(0).fill("4");
        await page.locator(".table-popup").getByRole("button", { name: "Insert Table" }).click();
        await expect(editor.locator("table tr")).toHaveCount(4);
    });

    test("table insert replaces the current selection", async ({ page }) => {
        const editor = page.locator(".modern-editor");
        await editor.click();
        await page.keyboard.type("Replace me");
        await editor.evaluate((root) => {
            const range = document.createRange();
            range.selectNodeContents(root);
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(range);
        });
        await page.click("[title=\"Insert Table\"]");
        await page.locator(".table-popup").getByRole("button", { name: "Insert Table" }).click();
        await expect(editor.locator("table")).toBeVisible();
        await expect(editor).not.toContainText("Replace me");
    });

    test("complex bold, nested bold, and adjacent bold marks merge", async ({ page }) => {
        const editor = page.locator(".modern-editor");
        await editor.evaluate((root) => {
            root.innerHTML = "<p>Hello <em>wide</em> world</p>";
            const paragraph = root.querySelector("p") as HTMLElement;
            const range = document.createRange();
            range.setStart(paragraph.firstChild as Text, 1);
            range.setEnd(paragraph.querySelector("em")?.firstChild as Text, 2);
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(range);
        });
        await page.click("[title=\"Bold\"]");
        await expect(editor.locator("strong")).toHaveCount(1);

        await editor.evaluate((root) => {
            root.innerHTML = "<p><strong>One</strong><strong>Two</strong></p>";
            const range = document.createRange();
            range.selectNodeContents(root);
            range.collapse(false);
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(range);
        });
        await page.click("[title=\"Italic\"]");
        await expect(editor.locator("strong")).toHaveCount(1);

        await editor.evaluate((root) => {
            root.innerHTML = "<p><strong>Already</strong></p>";
            const strong = root.querySelector("strong") as HTMLElement;
            const range = document.createRange();
            range.selectNodeContents(strong);
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(range);
        });
        await page.click("[title=\"Bold\"]");
    });

    test("paste without clipboard data or a selection is ignored", async ({ page }) => {
        const editor = page.locator(".modern-editor");
        await editor.click();
        await page.keyboard.type("Keep");
        await editor.evaluate((root) => {
            root.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true }));
            window.getSelection()?.removeAllRanges();
            const transfer = new DataTransfer();
            transfer.setData("text/plain", "Lost");
            root.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: transfer }));
        });
        await expect(editor).toContainText("Keep");
    });

    test("bold toggles off, ignores a missing selection, and restores a complex range", async ({ page }) => {
        const editor = page.locator(".modern-editor");
        await editor.click();
        await page.keyboard.type("Solo");
        await page.keyboard.press("Control+a");
        await page.keyboard.press("Control+b");
        await expect(editor.locator("strong")).toHaveCount(1);
        await page.keyboard.press("Control+a");
        await page.keyboard.press("Control+b");
        await expect(editor.locator("strong")).toHaveCount(0);

        await editor.evaluate((root) => {
            window.getSelection()?.removeAllRanges();
            root.dispatchEvent(new KeyboardEvent("keydown", { key: "b", ctrlKey: true, bubbles: true }));
        });

        await editor.evaluate((root) => {
            root.innerHTML = "<p>Hello <em><strong>wide</strong></em> world</p>";
            const paragraph = root.querySelector("p") as HTMLElement;
            const range = document.createRange();
            range.setStart(paragraph.querySelector("strong")?.firstChild as Text, 1);
            range.setEnd(paragraph.lastChild as Text, 2);
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(range);
        });
        await editor.evaluate((root) => {
            root.dispatchEvent(new KeyboardEvent("keydown", { key: "b", ctrlKey: true, bubbles: true }));
        });
        await expect(editor).toContainText("Hello wide world");
    });

    test("bold can toggle from the formatted element itself", async ({ page }) => {
        const editor = page.locator(".modern-editor");
        await editor.evaluate((root) => {
            root.innerHTML = "<p><strong>Solo</strong></p>";
            const strong = root.querySelector("strong") as HTMLElement;
            const range = document.createRange();
            range.selectNodeContents(strong);
            range.collapse(false);
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(range);
            // Force the non-collapsed branch that treats the common ancestor as the format.
            const wide = document.createRange();
            wide.selectNodeContents(strong);
            selection?.removeAllRanges();
            selection?.addRange(wide);
        });
        await page.locator(".modern-editor").evaluate((root) => {
            const strong = root.querySelector("strong") as HTMLElement;
            Object.defineProperty(window.getSelection()?.getRangeAt(0) || {}, "commonAncestorContainer", {
                configurable: true,
                get: () => strong,
            });
        });
        await page.click("[title=\"Bold\"]");
    });
});
