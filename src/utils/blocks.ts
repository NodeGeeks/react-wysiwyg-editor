import { toggleBlockquote } from "./blockquote";
import { createCodeBlockElement, placeCaretInCodeBlock } from "./codeHighlight";
import { deleteMarkerBeforeCaret, escapeHtml, wrapLooseCaretBlock } from "./editorDom";

export const CHECKLIST_CLASS = "wysiwyg-checklist";
export const CALLOUT_CLASS = "wysiwyg-callout";
export const CHIP_CLASS = "wysiwyg-chip";

export type CalloutType = "note" | "warning" | "tip";

export const CALLOUT_TYPES: Array<{ id: CalloutType; label: string }> = [
    { id: "note", label: "Note" },
    { id: "warning", label: "Warning" },
    { id: "tip", label: "Tip" },
];

export type ShortcutAction =
    | { type: "heading"; level: "h1" | "h2" | "h3" }
    | { type: "bullet" }
    | { type: "ordered" }
    | { type: "checklist" }
    | { type: "quote" }
    | { type: "code" };

const SHORTCUTS: Array<{ marker: string; action: ShortcutAction }> = [
    { marker: "###", action: { type: "heading", level: "h3" } },
    { marker: "##", action: { type: "heading", level: "h2" } },
    { marker: "#", action: { type: "heading", level: "h1" } },
    { marker: "- [ ]", action: { type: "checklist" } },
    { marker: "[]", action: { type: "checklist" } },
    { marker: "[ ]", action: { type: "checklist" } },
    { marker: "-", action: { type: "bullet" } },
    { marker: "*", action: { type: "bullet" } },
    { marker: "1.", action: { type: "ordered" } },
    { marker: ">", action: { type: "quote" } },
];

export function matchTypingShortcut(text: string): { marker: string; action: ShortcutAction } | null {
    return SHORTCUTS.find((shortcut) => shortcut.marker === text) || null;
}

export function isCodeFencePrefix(text: string): boolean {
    return text === "``";
}

export function slashQuery(text: string): string | null {
    const match = text.match(/^\/([a-zA-Z]*)$/);
    return match ? match[1] : null;
}

export function mentionQuery(text: string): string | null {
    const match = text.match(/(?:^|\s)@([^\n@]*)$/);
    return match ? match[1] : null;
}

export function checklistHtml(): string {
    return `<ul class="${CHECKLIST_CLASS}"><li data-checked="false"><br></li></ul>`;
}

export function calloutHtml(type: CalloutType = "note"): string {
    return `<div class="${CALLOUT_CLASS}" data-callout="${type}"><p><br></p></div>`;
}

export function mentionChipHtml(id: string, label: string, kind = "person"): string {
    const safeId = id.replace(/[<>"']/g, "");
    const safeKind = kind.replace(/[<>"']/g, "");
    return `<span class="${CHIP_CLASS} wysiwyg-mention" data-mention-id="${safeId}" data-mention-kind="${safeKind}" contenteditable="false">@${escapeHtml(label)}</span>`;
}

export function normalizeChecklist(root: HTMLElement): void {
    root.querySelectorAll(`ul.${CHECKLIST_CLASS} > li`).forEach((item) => {
        if (!(item instanceof HTMLElement)) return;
        if (item.dataset.checked !== "true" && item.dataset.checked !== "false") {
            item.dataset.checked = "false";
        }
    });
}

export function toggleChecklistItem(item: HTMLElement): void {
    item.dataset.checked = item.dataset.checked === "true" ? "false" : "true";
}

export function checklistItemFromClick(event: { clientX: number; target: EventTarget | null }): HTMLElement | null {
    const target = event.target;
    if (!(target instanceof Element)) return null;
    const item = target.closest("li");
    if (!item || !item.parentElement?.classList.contains(CHECKLIST_CLASS)) return null;
    const rect = item.getBoundingClientRect();
    if (event.clientX - rect.left > 28) return null;
    return item;
}

export function isChip(node: Node | null): node is HTMLElement {
    return node instanceof HTMLElement && node.classList.contains(CHIP_CLASS);
}

export function chipBeforeCaret(): HTMLElement | null {
    const selection = window.getSelection();
    if (!selection || !selection.rangeCount || !selection.isCollapsed) return null;
    const range = selection.getRangeAt(0);
    if (range.startContainer.nodeType === Node.TEXT_NODE) {
        if (range.startOffset > 0) return null;
        return isChip(range.startContainer.previousSibling) ? range.startContainer.previousSibling : null;
    }
    if (range.startContainer.nodeType === Node.ELEMENT_NODE) {
        const previous = range.startContainer.childNodes[range.startOffset - 1] || null;
        return isChip(previous) ? previous : null;
    }
    return null;
}

export function removeChipBeforeCaret(): boolean {
    const chip = chipBeforeCaret();
    if (!chip) return false;
    chip.remove();
    return true;
}

export type TableAction =
    | "row-above"
    | "row-below"
    | "row-delete"
    | "col-left"
    | "col-right"
    | "col-delete"
    | "header"
    | "merge"
    | "split";

function copyCell(source: HTMLTableCellElement): HTMLTableCellElement {
    const cell = document.createElement(source.tagName.toLowerCase()) as HTMLTableCellElement;
    const style = source.getAttribute("style");
    if (style) cell.setAttribute("style", style);
    cell.innerHTML = "<br>";
    return cell;
}

export function findTableCell(node: Node | null, root: HTMLElement): HTMLTableCellElement | null {
    let current: Node | null = node;
    while (current && current !== root) {
        if (current instanceof HTMLTableCellElement) return current;
        current = current.parentNode;
    }
    return null;
}

export function editTable(cell: HTMLTableCellElement, action: TableAction): void {
    const row = cell.parentElement as HTMLTableRowElement | null;
    const table = cell.closest("table");
    if (!row || !table) return;

    if (action === "row-above" || action === "row-below") {
        const next = document.createElement("tr");
        Array.from(row.cells).forEach((source) => next.appendChild(copyCell(source)));
        if (action === "row-above") row.before(next);
        else row.after(next);
        return;
    }

    if (action === "row-delete") {
        row.remove();
        if (table.rows.length === 0) table.remove();
        return;
    }

    const index = cell.cellIndex;
    if (action === "col-left" || action === "col-right") {
        const insertAt = action === "col-left" ? index : index + 1;
        Array.from(table.rows).forEach((tableRow) => {
            const source = tableRow.cells[Math.min(index, tableRow.cells.length - 1)] || cell;
            const created = copyCell(source);
            const reference = tableRow.cells[insertAt] || null;
            tableRow.insertBefore(created, reference);
        });
        return;
    }

    if (action === "col-delete") {
        Array.from(table.rows).forEach((tableRow) => {
            tableRow.cells[index]?.remove();
            if (tableRow.cells.length === 0) tableRow.remove();
        });
        if (table.rows.length === 0) table.remove();
        return;
    }

    if (action === "header") {
        const first = table.rows[0];
        if (!first) return;
        const asHeader = first.cells[0]?.tagName !== "TH";
        Array.from(first.cells).forEach((source) => {
            const created = document.createElement(asHeader ? "th" : "td");
            created.innerHTML = source.innerHTML;
            const style = source.getAttribute("style");
            if (style) created.setAttribute("style", style);
            const colspan = source.getAttribute("colspan");
            if (colspan) created.setAttribute("colspan", colspan);
            source.replaceWith(created);
        });
        return;
    }

    if (action === "merge") {
        const next = cell.nextElementSibling;
        if (!(next instanceof HTMLTableCellElement)) return;
        cell.colSpan = (cell.colSpan || 1) + (next.colSpan || 1);
        while (next.firstChild) cell.appendChild(next.firstChild);
        next.remove();
        return;
    }

    if (action === "split" && cell.colSpan > 1) {
        cell.colSpan -= 1;
        const created = document.createElement(cell.tagName.toLowerCase());
        created.innerHTML = "<br>";
        cell.after(created);
    }
}

export function applyShortcut(action: ShortcutAction, marker: string): void {
    if (!deleteMarkerBeforeCaret(marker) && action.type !== "code") {
        return;
    }

    if (action.type === "heading") {
        const anchor = window.getSelection()?.anchorNode;
        const root = anchor instanceof Element
            ? anchor.closest(".nodegeeks-react-wysiwyg-editor")
            : anchor?.parentElement?.closest(".nodegeeks-react-wysiwyg-editor");
        if (root instanceof HTMLElement) wrapLooseCaretBlock(root);
        document.execCommand("formatBlock", false, action.level);
        return;
    }
    if (action.type === "bullet") {
        document.execCommand("insertUnorderedList", false);
        return;
    }
    if (action.type === "ordered") {
        document.execCommand("insertOrderedList", false);
        return;
    }
    if (action.type === "quote") {
        const anchor = window.getSelection()?.anchorNode;
        const root = anchor instanceof Element
            ? anchor.closest(".nodegeeks-react-wysiwyg-editor")
            : anchor?.parentElement?.closest(".nodegeeks-react-wysiwyg-editor");
        if (root instanceof HTMLElement) toggleBlockquote(root);
        return;
    }
    if (action.type === "checklist") {
        document.execCommand("insertUnorderedList", false);
        const selection = window.getSelection();
        const anchor = selection?.anchorNode;
        const item = anchor instanceof Element ? anchor.closest("li") : anchor?.parentElement?.closest("li");
        const list = item?.parentElement;
        if (list && (list.tagName === "UL" || list.tagName === "OL")) {
            list.classList.add(CHECKLIST_CLASS);
            Array.from(list.children).forEach((child) => {
                if (child instanceof HTMLElement && child.tagName === "LI" && !child.dataset.checked) {
                    child.dataset.checked = "false";
                }
            });
        }
    }
}

export function insertCodeFence(root: HTMLElement): void {
    if (!deleteMarkerBeforeCaret("``")) return;
    const selection = window.getSelection();
    const anchor = selection?.anchorNode || null;
    let block: Node | null = anchor;
    while (block && block.parentNode && block.parentNode !== root) {
        block = block.parentNode;
    }
    const pre = createCodeBlockElement("plaintext", "\n");
    if (block instanceof Element && block.parentNode === root) {
        block.replaceWith(pre);
    } else {
        root.appendChild(pre);
    }
    placeCaretInCodeBlock(pre);
}

export interface SlashItem {
    id: string;
    label: string;
    keywords: string;
}

export function slashItems(flags: {
    headings: boolean;
    lists: boolean;
    checklist: boolean;
    blockquote: boolean;
    codeBlock: boolean;
    table: boolean;
    callout: boolean;
    horizontalRule: boolean;
    image: boolean;
    variables: boolean;
}): SlashItem[] {
    const items: Array<SlashItem & { enabled: boolean }> = [
        { id: "h1", label: "Heading 1", keywords: "heading title h1", enabled: flags.headings },
        { id: "h2", label: "Heading 2", keywords: "heading h2", enabled: flags.headings },
        { id: "h3", label: "Heading 3", keywords: "heading h3", enabled: flags.headings },
        { id: "bullet", label: "Bullet list", keywords: "list bullet ul", enabled: flags.lists },
        { id: "numbered", label: "Numbered list", keywords: "list numbered ol", enabled: flags.lists },
        { id: "checklist", label: "Checklist", keywords: "todo checkbox task", enabled: flags.checklist },
        { id: "quote", label: "Quote", keywords: "blockquote", enabled: flags.blockquote },
        { id: "code", label: "Code block", keywords: "code snippet", enabled: flags.codeBlock },
        { id: "table", label: "Table", keywords: "grid", enabled: flags.table },
        { id: "note", label: "Note", keywords: "callout info", enabled: flags.callout },
        { id: "warning", label: "Warning", keywords: "callout caution", enabled: flags.callout },
        { id: "tip", label: "Tip", keywords: "callout hint", enabled: flags.callout },
        { id: "divider", label: "Divider", keywords: "horizontal rule line", enabled: flags.horizontalRule },
        { id: "image", label: "Image", keywords: "picture photo", enabled: flags.image },
        { id: "variable", label: "Variable", keywords: "merge field", enabled: flags.variables },
    ];
    return items.filter((item) => item.enabled).map(({ id, label, keywords }) => ({ id, label, keywords }));
}

export function filterSlashItems(items: SlashItem[], query: string): SlashItem[] {
    const needle = query.trim().toLowerCase();
    if (!needle) return items;
    return items.filter((item) => `${item.label} ${item.keywords}`.toLowerCase().includes(needle));
}
