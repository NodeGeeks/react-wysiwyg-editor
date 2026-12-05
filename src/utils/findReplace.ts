export interface TextMatch {
    node: Text;
    start: number;
    end: number;
}

export function findTextMatches(root: HTMLElement, query: string): TextMatch[] {
    const needle = query.trim().toLowerCase();
    if (!needle) return [];

    const matches: TextMatch[] = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let current = walker.nextNode();
    while (current) {
        const text = current.textContent || "";
        const lower = text.toLowerCase();
        let from = 0;
        while (from < lower.length) {
            const index = lower.indexOf(needle, from);
            if (index < 0) break;
            matches.push({ node: current as Text, start: index, end: index + needle.length });
            from = index + needle.length;
        }
        current = walker.nextNode();
    }
    return matches;
}

export function selectMatch(match: TextMatch): void {
    const selection = window.getSelection();
    if (!selection) return;
    const range = document.createRange();
    const length = match.node.textContent?.length || 0;
    const start = Math.min(match.start, length);
    const end = Math.min(match.end, length);
    range.setStart(match.node, start);
    range.setEnd(match.node, end);
    selection.removeAllRanges();
    selection.addRange(range);
    const parent = match.node.parentElement;
    parent?.scrollIntoView({ block: "nearest" });
}

export function replaceMatch(match: TextMatch, replacement: string): void {
    const text = match.node.textContent || "";
    match.node.textContent = text.slice(0, match.start) + replacement + text.slice(match.end);
}

export function replaceAllMatches(root: HTMLElement, query: string, replacement: string): number {
    const matches = findTextMatches(root, query);
    for (let index = matches.length - 1; index >= 0; index -= 1) {
        replaceMatch(matches[index], replacement);
    }
    return matches.length;
}
