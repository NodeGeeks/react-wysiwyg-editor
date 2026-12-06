import { EditorUser, TrackedChange } from "../types/collaboration";

function safeAuthor(user: EditorUser): string {
    return user.id.replace(/[^\w-]/g, "").slice(0, 64) || "user";
}

function stamp(element: HTMLElement, user: EditorUser): void {
    element.classList.add("wysiwyg-change");
    element.dataset.changeId = `chg-${Math.random().toString(36).slice(2, 10)}`;
    element.dataset.changeAuthor = safeAuthor(user);
    element.dataset.changeAt = new Date().toISOString();
}

function placeCaretAfter(node: Node): void {
    const selection = window.getSelection();
    if (!selection) return;
    const range = document.createRange();
    range.setStartAfter(node);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
}

function placeCaretBefore(node: Node): void {
    const selection = window.getSelection();
    if (!selection) return;
    const range = document.createRange();
    range.setStartBefore(node);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
}

export function readChange(element: HTMLElement): TrackedChange | null {
    const id = element.dataset.changeId;
    if (!id) return null;
    return {
        id,
        kind: element.tagName === "DEL" ? "delete" : "insert",
        authorId: element.dataset.changeAuthor || "",
        createdAt: element.dataset.changeAt || "",
        text: element.textContent || "",
    };
}

export function findChange(node: Node | null, root: HTMLElement): HTMLElement | null {
    let current: Node | null = node;
    while (current && current !== root) {
        if (current instanceof HTMLElement && current.classList.contains("wysiwyg-change") && current.dataset.changeId) {
            return current;
        }
        current = current.parentNode;
    }
    return null;
}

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

function previousPoint(root: HTMLElement, container: Node, offset: number): { node: Text; offset: number } | null {
    if (container.nodeType === Node.TEXT_NODE && offset > 0) {
        return { node: container as Text, offset: offset - 1 };
    }
    const nodes = textNodes(root);
    const index = container.nodeType === Node.TEXT_NODE ? nodes.indexOf(container as Text) : -1;
    const previous = index > 0 ? nodes[index - 1] : null;
    if (!previous || !previous.textContent) return null;
    return { node: previous, offset: previous.textContent.length - 1 };
}

function nextPoint(root: HTMLElement, container: Node, offset: number): { node: Text; offset: number } | null {
    if (container.nodeType === Node.TEXT_NODE) {
        const text = container.textContent || "";
        if (offset < text.length) return { node: container as Text, offset };
    }
    const nodes = textNodes(root);
    const index = container.nodeType === Node.TEXT_NODE ? nodes.indexOf(container as Text) : -1;
    const following = index >= 0 ? nodes[index + 1] : nodes[0];
    if (!following || !following.textContent) return null;
    return { node: following, offset: 0 };
}

function ownInsertion(user: EditorUser): HTMLElement | null {
    const selection = window.getSelection();
    if (!selection || !selection.rangeCount || !selection.isCollapsed) return null;
    const node = selection.anchorNode;
    if (!node) return null;
    const author = safeAuthor(user);
    const matches = (element: Element | null): HTMLElement | null => (
        element instanceof HTMLElement
        && element.tagName === "INS"
        && element.classList.contains("wysiwyg-change")
        && element.dataset.changeAuthor === author
            ? element
            : null
    );
    const parent = node instanceof HTMLElement ? node : node.parentElement;
    const inside = matches(parent?.closest("ins.wysiwyg-change") || null);
    if (inside) {
        const atEnd = (node === inside && selection.anchorOffset === inside.childNodes.length)
            || (node === inside.lastChild && node.nodeType === Node.TEXT_NODE && selection.anchorOffset === (node.textContent || "").length);
        return atEnd ? inside : null;
    }
    const previous = node.nodeType === Node.TEXT_NODE
        ? (selection.anchorOffset === 0 ? node.previousSibling : null)
        : node.childNodes[selection.anchorOffset - 1] || null;
    return matches(previous instanceof Element ? previous : null);
}

function wrapRange(range: Range, tag: "ins" | "del", user: EditorUser): HTMLElement {
    const element = document.createElement(tag);
    stamp(element, user);
    try {
        range.surroundContents(element);
    } catch {
        element.appendChild(range.extractContents());
        range.insertNode(element);
    }
    return element;
}

/** Inserts one typed character as a suggestion, extending the author's current insertion when possible. */
export function insertTrackedCharacter(char: string, user: EditorUser): void {
    const selection = window.getSelection();
    if (!selection || !selection.rangeCount) return;
    const range = selection.getRangeAt(0);
    if (!range.collapsed) {
        const deleted = wrapRange(range, "del", user);
        placeCaretAfter(deleted);
    }
    const existing = ownInsertion(user);
    if (existing) {
        existing.append(char);
        placeCaretAfter(existing);
        return;
    }
    const ins = document.createElement("ins");
    stamp(ins, user);
    ins.textContent = char;
    const caret = window.getSelection();
    if (!caret || !caret.rangeCount) return;
    caret.getRangeAt(0).insertNode(ins);
    placeCaretAfter(ins);
}

function markCharacter(point: { node: Text; offset: number }, user: EditorUser, where: "before" | "after"): boolean {
    const parent = point.node.parentElement;
    if (parent?.tagName === "DEL") {
        if (where === "before") placeCaretBefore(parent);
        else placeCaretAfter(parent);
        return true;
    }
    if (parent?.tagName === "INS" && parent.dataset.changeAuthor === safeAuthor(user)) {
        const text = point.node.textContent || "";
        point.node.textContent = text.slice(0, point.offset) + text.slice(point.offset + 1);
        if (!parent.textContent) parent.remove();
        else placeCaretAfter(parent);
        return true;
    }
    const range = document.createRange();
    range.setStart(point.node, point.offset);
    range.setEnd(point.node, point.offset + 1);
    const del = wrapRange(range, "del", user);
    if (where === "before") placeCaretBefore(del);
    else placeCaretAfter(del);
    return true;
}

export function trackBackwardDelete(root: HTMLElement, user: EditorUser): boolean {
    const selection = window.getSelection();
    if (!selection || !selection.rangeCount) return false;
    const range = selection.getRangeAt(0);
    if (!range.collapsed) {
        placeCaretAfter(wrapRange(range, "del", user));
        return true;
    }
    const point = previousPoint(root, range.startContainer, range.startOffset);
    if (!point) return false;
    return markCharacter(point, user, "before");
}

export function trackForwardDelete(root: HTMLElement, user: EditorUser): boolean {
    const selection = window.getSelection();
    if (!selection || !selection.rangeCount) return false;
    const range = selection.getRangeAt(0);
    if (!range.collapsed) {
        placeCaretAfter(wrapRange(range, "del", user));
        return true;
    }
    const point = nextPoint(root, range.startContainer, range.startOffset);
    if (!point) return false;
    return markCharacter(point, user, "after");
}

export function acceptChange(element: HTMLElement): TrackedChange | null {
    const change = readChange(element);
    if (!change) return null;
    if (element.tagName === "INS") {
        element.replaceWith(document.createTextNode(element.textContent || ""));
    } else {
        element.remove();
    }
    return change;
}

export function rejectChange(element: HTMLElement): TrackedChange | null {
    const change = readChange(element);
    if (!change) return null;
    if (element.tagName === "DEL") {
        element.replaceWith(document.createTextNode(element.textContent || ""));
    } else {
        element.remove();
    }
    return change;
}
