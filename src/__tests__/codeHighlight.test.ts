import {
    applyCodeBlockLanguage,
    createCodeBlockHtml,
    getCodeBlockLanguage,
    highlightAllCodeBlocks,
    normalizeCodeLanguage,
} from "../utils/codeHighlight";
import { CODE_LANGUAGES, DEFAULT_CODE_LANGUAGE } from "../utils/codeLanguages";

describe("code languages", () => {
    it("includes a Google Docs-like popular set", () => {
        const ids = CODE_LANGUAGES.map((language) => language.id);
        expect(ids).toEqual(expect.arrayContaining([
            "plaintext",
            "javascript",
            "typescript",
            "python",
            "java",
            "sql",
            "bash",
            "json",
        ]));
        expect(CODE_LANGUAGES[0].id).toBe(DEFAULT_CODE_LANGUAGE);
    });

    it("normalizes aliases", () => {
        expect(normalizeCodeLanguage("JS")).toBe("javascript");
        expect(normalizeCodeLanguage("c++")).toBe("cpp");
        expect(normalizeCodeLanguage("unknown-lang")).toBe("plaintext");
    });
});

describe("code highlighting", () => {
    it("creates a code block with language metadata", () => {
        const html = createCodeBlockHtml("javascript", "const x = 1;");
        expect(html).toContain("data-language=\"javascript\"");
        expect(html).toContain("class=\"language-javascript\"");
        expect(html).toContain("const x = 1;");
    });

    it("applies language and Prism tokens", () => {
        document.body.innerHTML = createCodeBlockHtml("javascript", "const answer = 42;");
        const pre = document.querySelector("pre") as HTMLPreElement;
        applyCodeBlockLanguage(pre, "javascript");
        expect(getCodeBlockLanguage(pre)).toBe("javascript");
        expect(pre.querySelector("code")?.innerHTML).toContain("token");
    });

    it("highlights existing blocks in a root", () => {
        document.body.innerHTML = `
          <div id="root">
            <pre class="wysiwyg-code-block" data-language="python"><code>print("hi")</code></pre>
          </div>
        `;
        const root = document.getElementById("root") as HTMLElement;
        highlightAllCodeBlocks(root);
        expect(root.querySelector("code")?.className).toContain("language-python");
        expect(root.querySelector("code")?.innerHTML).toContain("token");
    });
});
