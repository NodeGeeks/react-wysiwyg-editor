import { CommentDraft } from "../types/collaboration";

export function createCommentId(): string {
    return `cmt-${Math.random().toString(36).slice(2, 10)}`;
}

/** Wraps a saved or current selection in a comment anchor. Returns null when nothing is selected. */
export function wrapSelectionAsComment(id: string, saved?: Range | null): CommentDraft | null {
    const selection = window.getSelection();
    const range = saved && saved.toString().trim()
        ? saved
        : selection && selection.rangeCount && !selection.isCollapsed
            ? selection.getRangeAt(0)
            : null;
    if (!range) return null;
    const quote = range.toString();
    if (!quote.trim()) return null;

    const mark = document.createElement("span");
    mark.className = "wysiwyg-comment";
    mark.dataset.commentId = id;
    try {
        range.surroundContents(mark);
    } catch {
        mark.appendChild(range.extractContents());
        range.insertNode(mark);
    }
    const next = document.createRange();
    next.selectNodeContents(mark);
    next.collapse(false);
    selection?.removeAllRanges();
    selection?.addRange(next);
    return { id, quote, body: "" };
}

export function findCommentMark(node: Node | null, root: HTMLElement): HTMLElement | null {
    let current: Node | null = node;
    while (current && current !== root) {
        if (current instanceof HTMLElement && current.classList.contains("wysiwyg-comment") && current.dataset.commentId) {
            return current;
        }
        current = current.parentNode;
    }
    return null;
}
