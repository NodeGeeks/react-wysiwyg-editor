function textNodes(root: HTMLElement): Text[] {
    const nodes: Text[] = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let current = walker.nextNode();
    while (current) {
        nodes.push(current as Text);
        current = walker.nextNode();
    }
    return nodes;
}

export function pointAtOffset(root: HTMLElement, offset: number): { node: Text; offset: number } | null {
    let remaining = Math.max(0, offset);
    const nodes = textNodes(root);
    for (const node of nodes) {
        const length = node.textContent?.length || 0;
        if (remaining <= length) return { node, offset: remaining };
        remaining -= length;
    }
    const last = nodes[nodes.length - 1];
    if (!last) return null;
    return { node: last, offset: last.textContent?.length || 0 };
}

/** Client rect for a caret at a character offset. Returns null when the document has no text. */
export function rectAtOffset(root: HTMLElement, offset: number): DOMRect | null {
    const point = pointAtOffset(root, offset);
    if (!point) return null;
    const range = document.createRange();
    const length = point.node.textContent?.length || 0;
    range.setStart(point.node, Math.min(point.offset, length));
    range.collapse(true);
    const rect = range.getBoundingClientRect();
    return rect;
}
