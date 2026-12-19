export function closestElement(node: Node | null, selector: string, root?: HTMLElement | null): HTMLElement | null {
    let current: Node | null = node;
    while (current && current !== root) {
        if (current instanceof HTMLElement && current.matches(selector)) {
            return current;
        }
        current = current.parentNode;
    }
    return null;
}

const BLOCK_TAGS = new Set(["P", "DIV", "H1", "H2", "H3", "H4", "H5", "H6", "LI", "BLOCKQUOTE", "PRE", "TD", "TH"]);

export function findTextBlock(node: Node | null, root: HTMLElement): HTMLElement | null {
    let current: Node | null = node;
    while (current && current !== root) {
        if (current instanceof HTMLElement && BLOCK_TAGS.has(current.tagName) && current !== root) {
            return current;
        }
        current = current.parentNode;
    }
    return null;
}

/** Wraps a text node that sits directly in the editor so block commands have a paragraph to format. */
export function wrapLooseCaretBlock(root: HTMLElement): void {
    const selection = window.getSelection();
    if (!selection || !selection.rangeCount) return;
    const node = selection.anchorNode;
    if (!node || node.parentNode !== root || node.nodeType !== Node.TEXT_NODE) return;
    const offset = selection.anchorOffset;
    const paragraph = document.createElement("p");
    root.insertBefore(paragraph, node);
    paragraph.appendChild(node);
    const range = document.createRange();
    range.setStart(node, Math.min(offset, node.textContent?.length || 0));
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
}

export function getTextBeforeCaret(root: HTMLElement): { block: HTMLElement; text: string } | null {
    const selection = window.getSelection();
    if (!selection || !selection.rangeCount || !selection.isCollapsed) return null;
    const range = selection.getRangeAt(0);
    if (!root.contains(range.startContainer)) return null;
    const block = findTextBlock(range.startContainer, root) || root;

    const before = range.cloneRange();
    before.selectNodeContents(block);
    before.setEnd(range.startContainer, range.startOffset);
    return { block, text: before.toString().replace(/\u00a0/g, " ") };
}

export function positionInContainer(container: HTMLElement, rect: DOMRect): { top: number; left: number } {
    const containerRect = container.getBoundingClientRect();
    return {
        top: rect.bottom - containerRect.top + container.scrollTop + 4,
        left: Math.max(0, rect.left - containerRect.left + container.scrollLeft),
    };
}

export function escapeHtml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

/** Deletes `marker` when it sits immediately before the caret in one text node. */
export function deleteMarkerBeforeCaret(marker: string): boolean {
    const selection = window.getSelection();
    if (!selection || !selection.rangeCount || !selection.isCollapsed) return false;
    const range = selection.getRangeAt(0);
    if (range.startContainer.nodeType !== Node.TEXT_NODE) return false;
    const text = range.startContainer.textContent || "";
    if (range.startOffset < marker.length) return false;
    if (text.slice(range.startOffset - marker.length, range.startOffset) !== marker) return false;
    const next = range.cloneRange();
    next.setStart(range.startContainer, range.startOffset - marker.length);
    next.deleteContents();
    return true;
}
