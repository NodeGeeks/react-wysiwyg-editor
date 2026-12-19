/** Marker colors, the kind you find in a pack of highlighters. */
export const HIGHLIGHT_COLORS = [
    { id: "yellow", label: "Yellow", value: "#fff3a3" },
    { id: "green", label: "Green", value: "#b6f2a0" },
    { id: "pink", label: "Pink", value: "#ffb3d9" },
    { id: "orange", label: "Orange", value: "#ffc266" },
    { id: "blue", label: "Blue", value: "#a8d4ff" },
] as const;

export const DEFAULT_HIGHLIGHT_COLOR = HIGHLIGHT_COLORS[0].value;

function hexByte(value: number): string {
    return value.toString(16).padStart(2, "0");
}

/** Accepts `#rgb`, `#rrggbb`, and `rgb()` / `rgba()`. */
export function normalizeColor(color: string): string | null {
    const text = color.trim().toLowerCase();
    const hex = text.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/);
    if (hex) {
        const digits = hex[1];
        const full = digits.length === 3
            ? digits.split("").map((char) => char + char).join("")
            : digits;
        return `#${full}`;
    }
    const rgb = text.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/);
    if (!rgb) return null;
    return `#${hexByte(Number(rgb[1]))}${hexByte(Number(rgb[2]))}${hexByte(Number(rgb[3]))}`;
}

function inlineBackground(element: HTMLElement): string | null {
    const background = element.style.backgroundColor;
    if (!background || background === "transparent" || background === "rgba(0, 0, 0, 0)") return null;
    return normalizeColor(background);
}

function highlightElement(node: Node | null, root: HTMLElement): HTMLElement | null {
    let current: Node | null = node;
    while (current && current !== root) {
        if (current instanceof HTMLElement && inlineBackground(current)) return current;
        current = current.parentNode;
    }
    return null;
}

function elementsTouching(range: Range, root: HTMLElement): HTMLElement[] {
    const found: HTMLElement[] = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
    let current = walker.nextNode();
    while (current) {
        if (current instanceof HTMLElement && inlineBackground(current)) {
            try {
                if (range.intersectsNode(current)) found.push(current);
            } catch {
                // The node is not in this document.
            }
        }
        current = walker.nextNode();
    }
    const ancestor = highlightElement(range.startContainer, root);
    if (ancestor && !found.includes(ancestor)) found.push(ancestor);
    return found;
}

function unwrapHighlight(element: HTMLElement): void {
    element.style.backgroundColor = "";
    const style = element.getAttribute("style");
    if (!style || !style.trim() || style.trim() === ";") element.removeAttribute("style");
    if (element.tagName === "SPAN" && element.attributes.length === 0) {
        const parent = element.parentNode;
        if (!parent) return;
        while (element.firstChild) parent.insertBefore(element.firstChild, element);
        element.remove();
    }
}

function applyHighlight(color: string): void {
    const applied = document.execCommand("hiliteColor", false, color);
    if (!applied) document.execCommand("backColor", false, color);
}

function offsetIn(root: HTMLElement, node: Node, offset: number): number {
    const probe = document.createRange();
    probe.selectNodeContents(root);
    probe.setEnd(node, offset);
    return probe.toString().length;
}

function pointAt(root: HTMLElement, target: number): { node: Node; offset: number } {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let remaining = target;
    let current = walker.nextNode();
    while (current) {
        const length = current.textContent?.length || 0;
        if (remaining <= length) return { node: current, offset: remaining };
        remaining -= length;
        current = walker.nextNode();
    }
    return { node: root, offset: root.childNodes.length };
}

function restoreOffsets(root: HTMLElement, start: number, end: number): void {
    const from = pointAt(root, start);
    const to = pointAt(root, end);
    const range = document.createRange();
    range.setStart(from.node, from.offset);
    range.setEnd(to.node, to.offset);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
}

/**
 * Applies a highlighter color, or removes it when the selection is already that color.
 * Returns `"removed"` or `"applied"`.
 */
export function toggleHighlight(root: HTMLElement, color: string): "removed" | "applied" {
    const selection = window.getSelection();
    const target = normalizeColor(color);
    if (!selection || !selection.rangeCount || !selection.anchorNode || !root.contains(selection.anchorNode) || !target) {
        applyHighlight(color);
        return "applied";
    }
    const range = selection.getRangeAt(0);
    const start = offsetIn(root, range.startContainer, range.startOffset);
    const end = offsetIn(root, range.endContainer, range.endOffset);
    const marks = elementsTouching(range, root);
    const same = marks.filter((element) => inlineBackground(element) === target);
    if (same.length > 0 && same.length === marks.length) {
        same.forEach(unwrapHighlight);
        restoreOffsets(root, start, end);
        return "removed";
    }
    marks.forEach(unwrapHighlight);
    restoreOffsets(root, start, end);
    applyHighlight(color);
    return "applied";
}
