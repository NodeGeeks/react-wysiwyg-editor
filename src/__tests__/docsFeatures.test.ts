import { bindingChipHtml } from "../utils/bindings";
import {
    checklistItemFromClick,
    editTable,
    filterSlashItems,
    matchTypingShortcut,
    mentionQuery,
    slashItems,
    slashQuery,
    toggleChecklistItem,
} from "../utils/blocks";
import { collectOutline, countDocument } from "../utils/documentStats";
import { findTextMatches, replaceAllMatches } from "../utils/findReplace";
import { normalizePastedHtml } from "../utils/pasteHtml";
import { sanitizeHtml } from "../utils/sanitizeHtml";

describe("docs-style editing helpers", () => {
    it("turns Google Docs clipboard HTML into headings, emphasis, lists, and tables", () => {
        const html = [
            "<b style=\"font-weight:normal\" id=\"docs-internal-guid-1\">",
            "<h1>Title</h1>",
            "<p><span style=\"font-weight:700\">Bold</span> and <span style=\"font-style:italic\">italic</span></p>",
            "<ul><li>One</li></ul>",
            "<table><tr><td>A</td><td>B</td></tr></table>",
            "</b>",
        ].join("");
        const normalized = sanitizeHtml(normalizePastedHtml(html));
        expect(normalized).toContain("<h1>Title</h1>");
        expect(normalized).toContain("<strong>Bold</strong>");
        expect(normalized).toContain("<em>italic</em>");
        expect(normalized).toContain("<li>One</li>");
        expect(normalized).toContain("<td>A</td>");
        expect(normalized).not.toContain("docs-internal");
    });

    it("maps Word heading paragraphs onto heading tags", () => {
        const normalized = normalizePastedHtml("<p class=\"MsoHeading1\">Title</p><p class=\"MsoListParagraph\">Step</p>");
        expect(normalized).toContain("<h1>Title</h1>");
        expect(normalized).toContain("<ul><li>Step</li></ul>");
    });

    it("matches typing shortcuts and slash or mention queries", () => {
        expect(matchTypingShortcut("#")?.action).toEqual({ type: "heading", level: "h1" });
        expect(matchTypingShortcut("###")?.action).toEqual({ type: "heading", level: "h3" });
        expect(matchTypingShortcut("-")?.action).toEqual({ type: "bullet" });
        expect(matchTypingShortcut("[]")?.action).toEqual({ type: "checklist" });
        expect(matchTypingShortcut("hello")).toBeNull();
        expect(slashQuery("/ta")).toBe("ta");
        expect(slashQuery("hello /ta")).toBeNull();
        expect(mentionQuery("Hi @Al")).toBe("Al");
    });

    it("filters slash commands by what the surface allows", () => {
        const items = slashItems({
            headings: false,
            lists: true,
            checklist: true,
            blockquote: false,
            codeBlock: false,
            table: false,
            callout: false,
            horizontalRule: false,
            image: false,
            variables: false,
        });
        expect(filterSlashItems(items, "check").map((item) => item.id)).toEqual(["checklist"]);
    });

    it("toggles a checklist item from a click on the box", () => {
        document.body.innerHTML = "<ul class=\"wysiwyg-checklist\"><li data-checked=\"false\">Ship it</li></ul>";
        const item = document.querySelector("li") as HTMLElement;
        item.getBoundingClientRect = () => ({ left: 0, top: 0, right: 100, bottom: 20, width: 100, height: 20, x: 0, y: 0, toJSON() { return {}; } });
        const hit = checklistItemFromClick({ clientX: 8, target: item });
        expect(hit).toBe(item);
        toggleChecklistItem(item);
        expect(item.dataset.checked).toBe("true");
        expect(checklistItemFromClick({ clientX: 40, target: item })).toBeNull();
    });

    it("adds and removes table rows and merges cells", () => {
        document.body.innerHTML = "<table><tr><td>A</td><td>B</td></tr><tr><td>C</td><td>D</td></tr></table>";
        const cell = document.querySelector("td") as HTMLTableCellElement;
        editTable(cell, "row-below");
        expect(document.querySelectorAll("tr")).toHaveLength(3);
        editTable(cell, "merge");
        expect(cell.colSpan).toBe(2);
        expect(document.querySelectorAll("td").length).toBeGreaterThan(0);
        editTable(cell, "header");
        expect(document.querySelector("th")?.textContent).toContain("A");
    });

    it("finds and replaces text across the document", () => {
        document.body.innerHTML = "<p>Alpha beta</p><p>alpha</p>";
        expect(findTextMatches(document.body, "alpha")).toHaveLength(2);
        expect(replaceAllMatches(document.body, "alpha", "omega")).toBe(2);
        expect(document.body.textContent).toBe("omega betaomega");
    });

    it("counts words and lists headings", () => {
        document.body.innerHTML = "<h1>Incident</h1><p>Two words</p><h2>Next</h2>";
        expect(countDocument(document.body)).toEqual({ words: 4, characters: 20 });
        expect(collectOutline(document.body).map((item) => item.text)).toEqual(["Incident", "Next"]);
    });

    it("keeps checklist, callout, and mention markup through the sanitizer", () => {
        const html = sanitizeHtml([
            "<ul class=\"wysiwyg-checklist\"><li data-checked=\"true\">Done</li></ul>",
            "<div class=\"wysiwyg-callout\" data-callout=\"warning\"><p>Careful</p></div>",
            bindingChipHtml("customer.name", "Ada"),
            "<span class=\"wysiwyg-chip wysiwyg-mention\" data-mention-id=\"t1\" data-mention-kind=\"ticket\" contenteditable=\"false\">@TCK-1</span>",
        ].join(""));
        expect(html).toContain("data-checked=\"true\"");
        expect(html).toContain("data-callout=\"warning\"");
        expect(html).toContain("data-binding=\"customer.name\"");
        expect(html).toContain("contenteditable=\"false\"");
        expect(html).toContain("data-mention-kind=\"ticket\"");
    });
});
