import { expect, test } from "@playwright/test";
import { editorHtml, openPlayground, paste, typeIn } from "./helpers";

test.describe("Find and replace", () => {
    test("Ctrl+F finds matches and replace all updates every one", async ({ page }) => {
        const editor = await openPlayground(page);
        await typeIn(editor, "alpha beta alpha");
        await page.keyboard.press("Control+f");
        const bar = page.getByTestId("find-bar");
        await expect(bar).toBeVisible();
        await bar.getByPlaceholder("Find").fill("alpha");
        await expect(bar.locator(".wysiwyg-find__count")).toHaveText("1/2");
        await bar.getByTitle("Next match").click();
        await expect(bar.locator(".wysiwyg-find__count")).toHaveText("2/2");
        await bar.getByPlaceholder("Replace").fill("omega");
        await bar.getByTitle("Replace all").click();
        await expect(editor).toContainText("omega beta omega");
        await expect(editor).not.toContainText("alpha");
        await bar.getByTitle("Close find").click();
        await expect(bar).toHaveCount(0);
    });

    test("replace changes only the current match", async ({ page }) => {
        const editor = await openPlayground(page);
        await typeIn(editor, "one one");
        await page.getByTitle("Find and replace", { exact: true }).click();
        const bar = page.getByTestId("find-bar");
        await bar.getByPlaceholder("Find").fill("one");
        await bar.getByPlaceholder("Replace").fill("two");
        await bar.getByTitle("Replace", { exact: true }).click();
        await expect(editor).toHaveText(/two one|one two/);
        expect((await editor.innerText()).split("one").length - 1).toBe(1);
    });
});

test.describe("Paste", () => {
    test("plain lines become paragraphs", async ({ page }) => {
        const editor = await openPlayground(page);
        await paste(editor, { plain: "First line\nSecond line" });
        await expect(editor.locator("p")).toHaveCount(2);
        await expect(editor).toContainText("First line");
        await expect(editor).toContainText("Second line");
    });

    test("a lone dash line stays a paragraph", async ({ page }) => {
        const editor = await openPlayground(page);
        await paste(editor, { plain: "- item" });
        await expect(editor.locator("ul")).toHaveCount(0);
        await expect(editor).toContainText("- item");
    });

    test("markdown paste becomes headings, emphasis, lists, and a table", async ({ page }) => {
        const editor = await openPlayground(page);
        await paste(editor, {
            plain: [
                "# Release notes",
                "",
                "Ship **bold** and *italic*.",
                "",
                "- one",
                "- two",
                "",
                "| Name | State |",
                "| --- | --- |",
                "| Editor | Ready |",
            ].join("\n"),
        });
        await expect(editor.locator("h1")).toContainText("Release notes");
        await expect(editor.locator("strong")).toContainText("bold");
        await expect(editor.locator("em")).toContainText("italic");
        await expect(editor.locator("ul li")).toHaveCount(2);
        await expect(editor.locator("table")).toContainText("Editor");
    });

    test("HTML paste keeps formatting and drops scripts", async ({ page }) => {
        const editor = await openPlayground(page);
        await paste(editor, {
            html: "<p>Safe <b>bold</b></p><script>window.__pwned = true</script><img src=x onerror=\"window.__pwned=true\">",
            plain: "Safe bold",
        });
        await expect(editor.locator("b, strong")).toContainText("bold");
        await expect(editor.locator("script")).toHaveCount(0);
        expect(await editorHtml(editor)).not.toContain("onerror");
        expect(await page.evaluate(() => (window as unknown as { __pwned?: boolean }).__pwned)).toBeUndefined();
    });

    test("Word list paste becomes a real list", async ({ page }) => {
        const editor = await openPlayground(page);
        await paste(editor, {
            html: "<p class=\"MsoListParagraph\" style=\"mso-list:l0 level1 lfo1\"><span style=\"mso-list:Ignore\">1.<span>&nbsp;</span></span>Open the record</p>",
            plain: "1. Open the record",
        });
        await expect(editor.locator("ol li, ul li")).toContainText("Open the record");
    });
});
