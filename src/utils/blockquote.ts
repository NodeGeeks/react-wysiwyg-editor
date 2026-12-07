import { findCodeBlock } from "./codeHighlight";
import { findTextBlock } from "./editorDom";

function selection(): Selection | null {
    const current = window.getSelection();
    if (!current || !current.rangeCount || !current.anchorNode) return null;
    return current;
}

function placeAtStart(element: HTMLElement): void {
    const current = window.getSelection();
    if (!current) return;
    const range = document.createRange();
    range.setStart(element, 0);
    range.collapse(true);
    current.removeAllRanges();
    current.addRange(range);
}

function isVisuallyEmpty(element: HTMLElement): boolean {
    return (element.textContent || "").replace(/\u00a0/g, "").trim().length === 0;
}

function caretOffsetIn(element: HTMLElement): number | null {
    const current = selection();
    if (!current || !current.isCollapsed) return null;
    const range = current.getRangeAt(0);
    if (!element.contains(range.startContainer)) return null;
    const before = document.createRange();
    before.selectNodeContents(element);
    before.setEnd(range.startContainer, range.startOffset);
    return before.toString().replace(/\u00a0/g, "").length;
}

export function findBlockquote(node: Node | null, root: HTMLElement): HTMLElement | null {
    let current: Node | null = node;
    while (current && current !== root) {
        if (current instanceof HTMLElement && current.tagName === "BLOCKQUOTE") return current;
        current = current.parentNode;
    }
    return null;
}

function emptyParagraph(): HTMLParagraphElement {
    const paragraph = document.createElement("p");
    paragraph.appendChild(document.createElement("br"));
    return paragraph;
}

function emptyQuote(): HTMLElement {
    const quote = document.createElement("blockquote");
    quote.appendChild(emptyParagraph());
    return quote;
}

function unwrap(quote: HTMLElement): void {
    const parent = quote.parentNode;
    if (!parent) return;
    while (quote.firstChild) parent.insertBefore(quote.firstChild, quote);
    quote.remove();
}

/** The paragraph (or other direct child) of the quote that holds the caret. */
function blockInsideQuote(quote: HTMLElement): HTMLElement {
    const current = selection();
    const anchor = current?.anchorNode || null;
    let node: Node | null = anchor;
    while (node && node !== quote) {
        if (node instanceof HTMLElement && node.parentElement === quote) return node;
        node = node.parentNode;
    }
    const paragraph = document.createElement("p");
    while (quote.firstChild) paragraph.appendChild(quote.firstChild);
    if (!paragraph.childNodes.length) paragraph.appendChild(document.createElement("br"));
    quote.appendChild(paragraph);
    return paragraph;
}

function splitAtCaret(block: HTMLElement): HTMLElement {
    const current = selection();
    const created = document.createElement(block.tagName === "BLOCKQUOTE" ? "p" : block.tagName.toLowerCase());
    if (!current || !block.contains(current.anchorNode)) {
        created.appendChild(document.createElement("br"));
        return created;
    }
    const range = current.getRangeAt(0);
    const tail = document.createRange();
    tail.selectNodeContents(block);
    tail.setStart(range.startContainer, range.startOffset);
    created.appendChild(tail.extractContents());
    if (isVisuallyEmpty(created)) created.replaceChildren(document.createElement("br"));
    if (isVisuallyEmpty(block)) block.replaceChildren(document.createElement("br"));
    return created;
}

function quoteHasText(quote: HTMLElement): boolean {
    return !isVisuallyEmpty(quote);
}

/** Shift+Enter. Adds another paragraph inside the quote. */
export function extendBlockquote(root: HTMLElement): boolean {
    const current = selection();
    if (!current || !current.isCollapsed) return false;
    const quote = findBlockquote(current.anchorNode, root);
    if (!quote) return false;
    const block = blockInsideQuote(quote);
    const next = splitAtCaret(block);
    block.after(next);
    placeAtStart(next);
    return true;
}

/** Enter. Ends the quote and continues in a paragraph after it. */
export function exitBlockquote(root: HTMLElement): boolean {
    const current = selection();
    if (!current || !current.isCollapsed) return false;
    const quote = findBlockquote(current.anchorNode, root);
    if (!quote) return false;
    const block = blockInsideQuote(quote);
    const next = splitAtCaret(block);
    if (isVisuallyEmpty(block)) block.remove();
    const code = findCodeBlock(quote, root);
    if (code && code.contains(quote)) code.after(next);
    else quote.after(next);
    if (!quoteHasText(quote)) quote.remove();
    placeAtStart(next);
    return true;
}

/**
 * Backspace at the start of a quote removes the quote.
 * Backspace on an empty later line inside the quote removes that line.
 */
export function unwrapBlockquoteOnBackspace(root: HTMLElement): boolean {
    const current = selection();
    if (!current || !current.isCollapsed) return false;
    const quote = findBlockquote(current.anchorNode, root);
    if (!quote) return false;
    const block = blockInsideQuote(quote);
    if (caretOffsetIn(block) !== 0) return false;

    const first = quote.firstElementChild;
    if (first && block !== first) {
        if (!isVisuallyEmpty(block)) return false;
        const previous = block.previousElementSibling;
        block.remove();
        if (previous instanceof HTMLElement) {
            const range = document.createRange();
            range.selectNodeContents(previous);
            range.collapse(false);
            current.removeAllRanges();
            current.addRange(range);
        }
        if (!quoteHasText(quote)) quote.remove();
        return true;
    }

    if (!quoteHasText(quote)) {
        const paragraph = emptyParagraph();
        quote.replaceWith(paragraph);
        placeAtStart(paragraph);
        return true;
    }
    unwrap(quote);
    return true;
}

function restoreCaret(anchor: Node | null, offset: number): void {
    const current = window.getSelection();
    if (!current || !anchor || !anchor.isConnected) return;
    const max = anchor.nodeType === Node.TEXT_NODE ? (anchor.textContent || "").length : anchor.childNodes.length;
    const range = document.createRange();
    range.setStart(anchor, Math.min(offset, max));
    range.collapse(true);
    current.removeAllRanges();
    current.addRange(range);
}

/** Turns the quote on around the current block, or off when the caret is already inside one. */
export function toggleBlockquote(root: HTMLElement): void {
    const current = selection();
    const anchor = current?.anchorNode || null;
    const offset = current?.anchorOffset ?? 0;
    if (!anchor || !root.contains(anchor)) {
        const quote = emptyQuote();
        root.appendChild(quote);
        placeAtStart(quote.querySelector("p") as HTMLElement);
        return;
    }
    const finish = () => restoreCaret(anchor, offset);

    const code = findCodeBlock(anchor, root);
    if (code) {
        const quote = emptyQuote();
        code.after(quote);
        placeAtStart(quote.querySelector("p") as HTMLElement);
        return;
    }

    const existing = findBlockquote(anchor, root);
    if (existing) {
        unwrap(existing);
        finish();
        return;
    }

    let block = findTextBlock(anchor, root);
    if (block?.tagName === "LI" && block.parentElement) block = block.parentElement;
    if (!block || block === root || block.tagName === "TD" || block.tagName === "TH") {
        const loose = anchor.nodeType === Node.TEXT_NODE ? anchor : null;
        if (loose?.parentNode === root) {
            const paragraph = document.createElement("p");
            root.insertBefore(paragraph, loose);
            paragraph.appendChild(loose);
            const quote = document.createElement("blockquote");
            paragraph.replaceWith(quote);
            quote.appendChild(paragraph);
            finish();
            return;
        }
        const quote = emptyQuote();
        if (!current) return;
        current.getRangeAt(0).insertNode(quote);
        placeAtStart(quote.querySelector("p") as HTMLElement);
        return;
    }

    const quote = document.createElement("blockquote");
    block.replaceWith(quote);
    quote.appendChild(block);
    finish();
}
