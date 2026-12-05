import Prism from "prismjs";
import "prismjs/components/prism-markup";
import "prismjs/components/prism-css";
import "prismjs/components/prism-clike";
import "prismjs/components/prism-javascript";
import "prismjs/components/prism-typescript";
import "prismjs/components/prism-jsx";
import "prismjs/components/prism-tsx";
import "prismjs/components/prism-json";
import "prismjs/components/prism-python";
import "prismjs/components/prism-java";
import "prismjs/components/prism-c";
import "prismjs/components/prism-cpp";
import "prismjs/components/prism-csharp";
import "prismjs/components/prism-go";
import "prismjs/components/prism-rust";
import "prismjs/components/prism-ruby";
import "prismjs/components/prism-markup-templating";
import "prismjs/components/prism-php";
import "prismjs/components/prism-sql";
import "prismjs/components/prism-swift";
import "prismjs/components/prism-kotlin";
import "prismjs/components/prism-bash";
import "prismjs/components/prism-yaml";

import { DEFAULT_CODE_LANGUAGE, isSupportedCodeLanguage } from "./codeLanguages";

const PRISM_ALIASES: Record<string, string> = {
    plaintext: "plain",
    html: "markup",
    xml: "markup",
    js: "javascript",
    ts: "typescript",
    py: "python",
    sh: "bash",
    shell: "bash",
    yml: "yaml",
    "c++": "cpp",
    "c#": "csharp",
};

export const CODE_BLOCK_CLASS = "wysiwyg-code-block";

function escapeHtml(text: string): string {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

export function normalizeCodeLanguage(language?: string | null): string {
    if (!language) return DEFAULT_CODE_LANGUAGE;
    const trimmed = language.trim().toLowerCase();
    const aliased = PRISM_ALIASES[trimmed] || trimmed;
    if (aliased === "plain" || aliased === "text" || aliased === "none") {
        return DEFAULT_CODE_LANGUAGE;
    }
    return isSupportedCodeLanguage(aliased) ? aliased : DEFAULT_CODE_LANGUAGE;
}

function resolvePrismLanguage(language: string): string {
    const normalized = normalizeCodeLanguage(language);
    if (normalized === DEFAULT_CODE_LANGUAGE) return "plain";
    return PRISM_ALIASES[normalized] || normalized;
}

export function findCodeBlock(node: Node | null, root?: HTMLElement | null): HTMLPreElement | null {
    let current: Node | null = node;
    while (current && current !== root) {
        if (current instanceof HTMLPreElement && current.classList.contains(CODE_BLOCK_CLASS)) {
            return current;
        }
        current = current.parentNode;
    }
    return null;
}

export function getCodeBlockLanguage(pre: HTMLPreElement): string {
    return normalizeCodeLanguage(pre.getAttribute("data-language") || pre.dataset.language);
}

export function createCodeBlockElement(language = DEFAULT_CODE_LANGUAGE, initial = ""): HTMLPreElement {
    const lang = normalizeCodeLanguage(language);
    const pre = document.createElement("pre");
    pre.className = CODE_BLOCK_CLASS;
    pre.setAttribute("data-language", lang);
    const code = document.createElement("code");
    code.className = `language-${lang}`;
    code.textContent = initial || "\n";
    pre.appendChild(code);
    return pre;
}

export function createCodeBlockHtml(language = DEFAULT_CODE_LANGUAGE, initial = ""): string {
    return createCodeBlockElement(language, initial).outerHTML;
}

export function placeCaretInCodeBlock(pre: HTMLPreElement): void {
    const code = pre.querySelector("code") || pre;
    const selection = window.getSelection();
    if (!selection) return;
    const range = document.createRange();
    range.selectNodeContents(code);
    range.collapse(false);
    selection.removeAllRanges();
    selection.addRange(range);
}

export function highlightCodeElement(code: HTMLElement, language: string): void {
    const lang = normalizeCodeLanguage(language);
    const prismLang = resolvePrismLanguage(lang);
    const source = code.textContent || "";

    code.className = `language-${lang}`;

    if (lang === DEFAULT_CODE_LANGUAGE || !Prism.languages[prismLang]) {
        code.innerHTML = escapeHtml(source);
        return;
    }

    code.innerHTML = Prism.highlight(source, Prism.languages[prismLang], prismLang);
}

export function applyCodeBlockLanguage(pre: HTMLPreElement, language: string): void {
    const lang = normalizeCodeLanguage(language);
    pre.setAttribute("data-language", lang);
    pre.dataset.language = lang;
    pre.classList.add(CODE_BLOCK_CLASS);

    let code = pre.querySelector("code");
    if (!code) {
        code = document.createElement("code");
        code.textContent = pre.textContent || "";
        pre.textContent = "";
        pre.appendChild(code);
    }

    highlightCodeElement(code as HTMLElement, lang);
}

export function highlightAllCodeBlocks(root: HTMLElement): void {
    root.querySelectorAll<HTMLPreElement>(`pre.${CODE_BLOCK_CLASS}, pre[data-language]`).forEach((pre) => {
        pre.classList.add(CODE_BLOCK_CLASS);
        applyCodeBlockLanguage(pre, getCodeBlockLanguage(pre));
    });
}

/**
 * Capture a caret offset inside a code element (text-only offset), then restore after DOM rewrite.
 */
export function getTextOffsetWithin(root: Node, target: Node, targetOffset: number): number {
    const range = document.createRange();
    range.selectNodeContents(root);
    range.setEnd(target, targetOffset);
    return range.toString().length;
}

export function setTextOffsetWithin(root: Node, offset: number): void {
    const selection = window.getSelection();
    if (!selection) return;

    let remaining = offset;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let textNode = walker.nextNode();

    while (textNode) {
        const length = textNode.textContent?.length || 0;
        if (remaining <= length) {
            const range = document.createRange();
            range.setStart(textNode, Math.max(0, remaining));
            range.collapse(true);
            selection.removeAllRanges();
            selection.addRange(range);
            return;
        }
        remaining -= length;
        textNode = walker.nextNode();
    }

    const range = document.createRange();
    range.selectNodeContents(root);
    range.collapse(false);
    selection.removeAllRanges();
    selection.addRange(range);
}

export function rehighlightActiveCodeBlock(pre: HTMLPreElement): void {
    const code = pre.querySelector("code") as HTMLElement | null;
    if (!code) {
        applyCodeBlockLanguage(pre, getCodeBlockLanguage(pre));
        return;
    }

    const selection = window.getSelection();
    let offset: number | null = null;
    if (selection && selection.rangeCount > 0 && code.contains(selection.anchorNode)) {
        offset = getTextOffsetWithin(code, selection.anchorNode as Node, selection.anchorOffset);
    }

    highlightCodeElement(code, getCodeBlockLanguage(pre));

    if (offset !== null) {
        setTextOffsetWithin(code, offset);
    }
}
