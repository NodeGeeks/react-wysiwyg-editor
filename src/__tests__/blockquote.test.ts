import {
    exitBlockquote,
    extendBlockquote,
    toggleBlockquote,
    unwrapBlockquoteOnBackspace,
} from "../utils/blockquote";

function caret(node: Node, offset: number): void {
    const range = document.createRange();
    range.setStart(node, offset);
    range.collapse(true);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
}

function editor(html: string): HTMLElement {
    const root = document.createElement("div");
    root.className = "nodegeeks-react-wysiwyg-editor";
    root.innerHTML = html;
    document.body.replaceChildren(root);
    return root;
}

describe("blockquotes", () => {
    it("toggles a quote around the paragraph and does not nest a second one", () => {
        const root = editor("<p>Hello</p>");
        const text = root.querySelector("p")?.firstChild as Text;
        caret(text, 2);
        toggleBlockquote(root);
        expect(root.innerHTML).toBe("<blockquote><p>Hello</p></blockquote>");
        caret(root.querySelector("p")?.firstChild as Text, 2);
        toggleBlockquote(root);
        expect(root.querySelector("blockquote")).toBeNull();
        expect(root.textContent).toBe("Hello");
    });

    it("wraps a first line that is still a loose text node", () => {
        const root = editor("Hello");
        caret(root.firstChild as Text, 5);
        toggleBlockquote(root);
        expect(root.innerHTML).toBe("<blockquote><p>Hello</p></blockquote>");
    });

    it("places a new quote after a code block instead of inside it", () => {
        const root = editor("<pre class=\"wysiwyg-code-block\">line</pre>");
        caret(root.querySelector("pre")?.firstChild as Text, 1);
        toggleBlockquote(root);
        const pre = root.querySelector("pre");
        expect(pre?.querySelector("blockquote")).toBeNull();
        expect(pre?.nextElementSibling?.tagName).toBe("BLOCKQUOTE");
    });

    it("keeps Shift+Enter inside the quote and lets Enter end it", () => {
        const root = editor("<blockquote><p>Hello</p></blockquote>");
        caret(root.querySelector("p")?.firstChild as Text, 5);
        expect(extendBlockquote(root)).toBe(true);
        expect(root.querySelectorAll("blockquote p")).toHaveLength(2);
        expect(root.querySelector("blockquote")?.nextElementSibling).toBeNull();

        const second = root.querySelectorAll("blockquote p")[1];
        second.textContent = "there";
        caret(second.firstChild as Text, 5);
        expect(exitBlockquote(root)).toBe(true);
        expect(root.innerHTML).toBe("<blockquote><p>Hello</p><p>there</p></blockquote><p><br></p>");
    });

    it("moves text after the caret out of the quote on Enter", () => {
        const root = editor("<blockquote><p>Hello world</p></blockquote>");
        caret(root.querySelector("p")?.firstChild as Text, 6);
        exitBlockquote(root);
        expect(root.innerHTML).toBe("<blockquote><p>Hello </p></blockquote><p>world</p>");
    });

    it("removes an empty quote on Enter and on Backspace", () => {
        const root = editor("<blockquote><p><br></p></blockquote>");
        caret(root.querySelector("p") as HTMLElement, 0);
        exitBlockquote(root);
        expect(root.querySelector("blockquote")).toBeNull();
        expect(root.querySelector("p")).not.toBeNull();

        const again = editor("<blockquote><p>Hello</p></blockquote>");
        caret(again.querySelector("p")?.firstChild as Text, 0);
        expect(unwrapBlockquoteOnBackspace(again)).toBe(true);
        expect(again.querySelector("blockquote")).toBeNull();
        expect(again.textContent).toBe("Hello");
    });

    it("lifts an Enter out of a quote that was stuck inside a code block", () => {
        const root = editor("<pre class=\"wysiwyg-code-block\"><blockquote><p><br></p></blockquote>line</pre>");
        caret(root.querySelector("p") as HTMLElement, 0);
        exitBlockquote(root);
        const pre = root.querySelector("pre");
        expect(pre?.querySelector("blockquote")).toBeNull();
        expect(pre?.textContent).toBe("line");
        expect(pre?.nextElementSibling?.tagName).toBe("P");
    });
});
