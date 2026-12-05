export interface OutlineItem {
    index: number;
    level: number;
    text: string;
}

export function collectOutline(root: HTMLElement): OutlineItem[] {
    return Array.from(root.querySelectorAll("h1, h2, h3")).map((heading, index) => ({
        index,
        level: Number(heading.tagName.substring(1)),
        text: (heading.textContent || "").replace(/\s+/g, " ").trim() || "Untitled",
    }));
}

export function focusOutlineItem(root: HTMLElement, index: number): void {
    const heading = root.querySelectorAll("h1, h2, h3")[index] as HTMLElement | undefined;
    if (!heading) return;
    heading.scrollIntoView({ block: "center" });
    const selection = window.getSelection();
    if (!selection) return;
    const range = document.createRange();
    range.selectNodeContents(heading);
    range.collapse(false);
    selection.removeAllRanges();
    selection.addRange(range);
}

export interface DocumentStats {
    words: number;
    characters: number;
}

const COUNT_BLOCKS = "h1, h2, h3, h4, h5, h6, p, li, td, th, blockquote, pre";

export function countDocument(root: HTMLElement): DocumentStats {
    const blocks = Array.from(root.querySelectorAll(COUNT_BLOCKS))
        .filter((node) => !node.querySelector(COUNT_BLOCKS))
        .map((node) => (node.textContent || "").replace(/\u00a0/g, " ").trim())
        .filter(Boolean);
    const text = (blocks.length ? blocks.join(" ") : (root.textContent || ""))
        .replace(/\u00a0/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    if (!text) return { words: 0, characters: 0 };
    return {
        words: text.split(" ").filter(Boolean).length,
        characters: text.replace(/\s/g, "").length,
    };
}
