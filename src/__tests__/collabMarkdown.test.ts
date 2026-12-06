import { htmlToMarkdown, looksLikeMarkdown, markdownToHtml } from "../utils/markdown";
import { normalizePastedHtml } from "../utils/pasteHtml";
import { sanitizeHtml } from "../utils/sanitizeHtml";
import { acceptChange, insertTrackedCharacter, rejectChange } from "../utils/trackChanges";
import { wrapSelectionAsComment } from "../utils/comments";

const user = { id: "sam", name: "Sam Chen" };

function selectAll(element: HTMLElement): void {
    const range = document.createRange();
    range.selectNodeContents(element);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
}

describe("markdown and host review hooks", () => {
    it("keeps a single dash line as plain text and converts a real markdown note", () => {
        expect(looksLikeMarkdown("- item")).toBe(false);
        expect(looksLikeMarkdown("# Title\n\n- [ ] Open the record")).toBe(true);
        const html = markdownToHtml("# Title\n\n- [ ] Open the record\n\n```bash\nnpm test\n```");
        expect(html).toContain("<h1>Title</h1>");
        expect(html).toContain("data-checked=\"false\"");
        expect(html).toContain("data-language=\"bash\"");
    });

    it("round-trips a callout and keeps insertions while dropping deletions", () => {
        const html = "<div class=\"wysiwyg-callout\" data-callout=\"warning\"><p>Hold the deploy</p></div><p>Keep <ins>this</ins> and <del>that</del></p>";
        const markdown = htmlToMarkdown(html);
        expect(markdown).toContain("> **Warning**");
        expect(markdown).toContain("Hold the deploy");
        expect(markdown).toContain("Keep this");
        expect(markdown).toContain("~~that~~");
    });

    it("nests Word numbered lists and keeps the text inside o:p", () => {
        const html = [
            "<p class=\"MsoTitle\">Incident</p>",
            "<p class=\"MsoListParagraph\" style=\"mso-list:l0 level1 lfo1\"><span style=\"mso-list:Ignore\">1.<span>&nbsp;</span></span>Open the record<o:p> now</o:p></p>",
            "<p class=\"MsoListParagraph\" style=\"mso-list:l0 level2 lfo1\"><span style=\"mso-list:Ignore\">a.<span>&nbsp;</span></span>Confirm the email</p>",
            "<v:imagedata src=\"https://cdn.example/logo.png\" />",
        ].join("");
        const normalized = sanitizeHtml(normalizePastedHtml(html));
        expect(normalized).toContain("<h1>Incident</h1>");
        expect(normalized).toContain("<ol><li>Open the record now<ol><li>Confirm the email</li></ol></li></ol>");
        expect(normalized).toContain("<img");
        expect(normalized).toContain("https://cdn.example/logo.png");
        expect(normalized).not.toContain("mso-list");
    });

    it("anchors a comment on the selection and accepts or rejects a suggestion", () => {
        document.body.innerHTML = "<div id=\"doc\"><p>Ship the fix</p></div>";
        const doc = document.getElementById("doc") as HTMLElement;
        selectAll(doc.querySelector("p") as HTMLElement);
        const draft = wrapSelectionAsComment("cmt-1");
        expect(draft?.quote).toBe("Ship the fix");
        expect(doc.querySelector("[data-comment-id=\"cmt-1\"]")?.textContent).toBe("Ship the fix");

        document.body.innerHTML = "<div id=\"doc\"><p></p></div>";
        const paragraph = document.querySelector("p") as HTMLElement;
        const range = document.createRange();
        range.setStart(paragraph, 0);
        range.collapse(true);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
        insertTrackedCharacter("A", user);
        insertTrackedCharacter("B", user);
        const inserted = paragraph.querySelector("ins");
        expect(inserted?.textContent).toBe("AB");
        expect(inserted?.dataset.changeAuthor).toBe("sam");
        const accepted = acceptChange(inserted as HTMLElement);
        expect(accepted?.kind).toBe("insert");
        expect(paragraph.textContent).toBe("AB");

        document.body.innerHTML = "<div id=\"doc\"><p>Hi</p></div>";
        const word = document.querySelector("p") as HTMLElement;
        selectAll(word);
        const deleted = document.createElement("del");
        deleted.className = "wysiwyg-change";
        deleted.dataset.changeId = "chg-1";
        deleted.dataset.changeAuthor = "sam";
        deleted.dataset.changeAt = "2026-12-06T00:00:00.000Z";
        deleted.textContent = "Hi";
        word.replaceChildren(deleted);
        rejectChange(deleted);
        expect(word.textContent).toBe("Hi");
        expect(word.querySelector("del")).toBeNull();
    });

    it("keeps comment and suggestion markup and drops unsafe ids", () => {
        const html = sanitizeHtml(
            "<p><span class=\"wysiwyg-comment\" data-comment-id=\"cmt-1\">Note</span> <ins class=\"wysiwyg-change\" data-change-id=\"chg-1\" data-change-author=\"sam\" data-change-at=\"2026-12-06T00:00:00.000Z\">new</ins><del data-change-id=\"bad id\">no</del></p>"
        );
        expect(html).toContain("data-comment-id=\"cmt-1\"");
        expect(html).toContain("data-change-author=\"sam\"");
        expect(html).not.toContain("bad id");
    });
});
