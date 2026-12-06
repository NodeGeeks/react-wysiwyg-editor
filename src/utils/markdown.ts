const CALLOUT_LABELS = ["Note", "Warning", "Tip"] as const;

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

function inlineMarkdown(text: string): string {
    let html = escapeHtml(text);
    html = html.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_match, alt: string, src: string) => (
        `<img src="${src}" alt="${alt}" />`
    ));
    html = html.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_match, label: string, href: string) => (
        `<a href="${href}">${label}</a>`
    ));
    html = html.replace(/`([^`]+)`/g, "<code>$1</code>");
    html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    html = html.replace(/~~([^~]+)~~/g, "<s>$1</s>");
    html = html.replace(/(^|[^\*])\*([^*]+)\*/g, "$1<em>$2</em>");
    return html;
}

function isTableRow(line: string): boolean {
    return /^\|.+\|$/.test(line.trim());
}

function isDividerRow(line: string): boolean {
    return /^\|?(\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?$/.test(line.trim());
}

function tableHtml(rows: string[]): string {
    const parsed = rows
        .filter((row) => !isDividerRow(row))
        .map((row) => row.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim()));
    if (parsed.length === 0) return "";
    const head = parsed[0].map((cell) => `<th>${inlineMarkdown(cell)}</th>`).join("");
    const body = parsed.slice(1).map((row) => `<tr>${row.map((cell) => `<td>${inlineMarkdown(cell)}</td>`).join("")}</tr>`).join("");
    return `<table><tr>${head}</tr>${body}</table>`;
}

/**
 * True when plain text is obviously Markdown rather than a normal paragraph.
 * A single dash or number is left alone so ordinary notes still paste as text.
 */
export function looksLikeMarkdown(text: string): boolean {
    const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) return false;
    const structural = lines.some((line) => (
        /^#{1,6}\s+\S/.test(line)
        || /^```/.test(line)
        || /^(\*|-|\+)\s+\[[ xX]\]\s+\S/.test(line)
        || isTableRow(line)
    ));
    if (structural) return true;
    const lists = lines.filter((line) => /^(?:[-*+]|\d+\.)\s+\S/.test(line)).length;
    return lines.length >= 2 && lists === lines.length;
}

/** Converts a Markdown string into editor HTML. Run the result through `sanitizeHtml` before inserting. */
export function markdownToHtml(markdown: string): string {
    const lines = markdown.replace(/\r\n/g, "\n").split("\n");
    const blocks: string[] = [];
    let index = 0;

    const flushParagraph = (buffer: string[]) => {
        const text = buffer.join(" ").trim();
        if (text) blocks.push(`<p>${inlineMarkdown(text)}</p>`);
        buffer.length = 0;
    };

    while (index < lines.length) {
        const line = lines[index];
        const trimmed = line.trim();

        if (!trimmed) {
            index += 1;
            continue;
        }

        if (trimmed.startsWith("```")) {
            const language = trimmed.slice(3).trim();
            const body: string[] = [];
            index += 1;
            while (index < lines.length && !lines[index].trim().startsWith("```")) {
                body.push(lines[index]);
                index += 1;
            }
            index += 1;
            const code = escapeHtml(body.join("\n"));
            const languageName = escapeHtml(language);
            const langAttr = language
                ? " data-language=\"" + languageName + "\" class=\"wysiwyg-code-block\""
                : " class=\"wysiwyg-code-block\"";
            const codeClass = language ? " class=\"language-" + languageName + "\"" : "";
            blocks.push("<pre" + langAttr + "><code" + codeClass + ">" + code + "</code></pre>");
            continue;
        }

        if (/^#{1,6}\s+\S/.test(trimmed)) {
            const level = trimmed.match(/^#+/)?.[0].length || 1;
            blocks.push(`<h${level}>${inlineMarkdown(trimmed.replace(/^#{1,6}\s+/, ""))}</h${level}>`);
            index += 1;
            continue;
        }

        if (/^---+$/.test(trimmed)) {
            blocks.push("<hr />");
            index += 1;
            continue;
        }

        if (isTableRow(trimmed)) {
            const rows: string[] = [];
            while (index < lines.length && isTableRow(lines[index].trim())) {
                rows.push(lines[index].trim());
                index += 1;
            }
            blocks.push(tableHtml(rows));
            continue;
        }

        if (/^>\s?/.test(trimmed)) {
            const quoted: string[] = [];
            while (index < lines.length && /^>\s?/.test(lines[index].trim())) {
                quoted.push(lines[index].trim().replace(/^>\s?/, ""));
                index += 1;
            }
            const label = quoted[0]?.match(/^\*\*(Note|Warning|Tip)\*\*$/);
            if (label) {
                const body = quoted.slice(1).join(" ").trim();
                blocks.push(`<div class="wysiwyg-callout" data-callout="${label[1].toLowerCase()}"><p>${inlineMarkdown(body || label[1])}</p></div>`);
            } else {
                blocks.push(`<blockquote><p>${inlineMarkdown(quoted.join(" "))}</p></blockquote>`);
            }
            continue;
        }

        if (/^(?:[-*+]|\d+\.)\s+\S/.test(trimmed) || /^(\*|-|\+)\s+\[[ xX]\]\s+/.test(trimmed)) {
            const items: string[] = [];
            const checklist = /^(\*|-|\+)\s+\[[ xX]\]\s+/.test(trimmed);
            const ordered = /^\d+\.\s+/.test(trimmed);
            while (index < lines.length) {
                const current = lines[index].trim();
                if (!current) break;
                if (checklist) {
                    const match = current.match(/^(\*|-|\+)\s+\[([ xX])\]\s+(.*)$/);
                    if (!match) break;
                    items.push(`<li data-checked="${match[2].toLowerCase() === "x" ? "true" : "false"}">${inlineMarkdown(match[3])}</li>`);
                } else if (ordered) {
                    const match = current.match(/^\d+\.\s+(.*)$/);
                    if (!match) break;
                    items.push(`<li>${inlineMarkdown(match[1])}</li>`);
                } else {
                    const match = current.match(/^(?:[-*+])\s+(.*)$/);
                    if (!match) break;
                    items.push(`<li>${inlineMarkdown(match[1])}</li>`);
                }
                index += 1;
            }
            if (checklist) blocks.push(`<ul class="wysiwyg-checklist">${items.join("")}</ul>`);
            else if (ordered) blocks.push(`<ol>${items.join("")}</ol>`);
            else blocks.push(`<ul>${items.join("")}</ul>`);
            continue;
        }

        const paragraph: string[] = [];
        while (index < lines.length && lines[index].trim() && !/^#{1,6}\s+\S/.test(lines[index].trim()) && !lines[index].trim().startsWith("```")) {
            paragraph.push(lines[index].trim());
            index += 1;
        }
        flushParagraph(paragraph);
    }

    return blocks.join("");
}

function inlineToMarkdown(node: Node): string {
    if (node.nodeType === Node.TEXT_NODE) {
        return (node.textContent || "").replace(/\s+/g, " ");
    }
    if (!(node instanceof HTMLElement)) return "";
    const tag = node.tagName.toLowerCase();
    const inner = Array.from(node.childNodes).map(inlineToMarkdown).join("");
    if (tag === "strong" || tag === "b") return `**${inner.trim()}**`;
    if (tag === "em" || tag === "i") return `*${inner.trim()}*`;
    if (tag === "s" || tag === "strike" || tag === "del") return `~~${inner.trim()}~~`;
    if (tag === "code") return `\`${inner.trim()}\``;
    if (tag === "a") return `[${inner.trim()}](${node.getAttribute("href") || ""})`;
    if (tag === "img") return `![${node.getAttribute("alt") || ""}](${node.getAttribute("src") || ""})`;
    if (tag === "br") return "\n";
    if (tag === "ins") return inner;
    return inner;
}

function listToMarkdown(list: HTMLElement, ordered: boolean, indent: string): string {
    return Array.from(list.children).filter((child) => child.tagName === "LI").map((item, index) => {
        const li = item as HTMLElement;
        const checked = li.dataset.checked;
        const marker = list.classList.contains("wysiwyg-checklist")
            ? `- [${checked === "true" ? "x" : " "}] `
            : ordered ? `${index + 1}. ` : "- ";
        const own = Array.from(li.childNodes)
            .filter((child) => !(child instanceof HTMLElement && (child.tagName === "UL" || child.tagName === "OL")))
            .map(inlineToMarkdown)
            .join("")
            .trim();
        const nested = Array.from(li.children)
            .filter((child) => child.tagName === "UL" || child.tagName === "OL")
            .map((child) => listToMarkdown(child as HTMLElement, child.tagName === "OL", `${indent}  `))
            .join("");
        return `${indent}${marker}${own}${nested ? `\n${nested.trimEnd()}` : ""}`;
    }).join("\n");
}

function blockToMarkdown(element: HTMLElement): string {
    const tag = element.tagName.toLowerCase();
    if (/^h[1-6]$/.test(tag)) {
        return `${"#".repeat(Number(tag[1]))} ${inlineToMarkdown(element).trim()}`;
    }
    if (tag === "p") return inlineToMarkdown(element).trim();
    if (tag === "blockquote") return inlineToMarkdown(element).trim().split("\n").map((line) => `> ${line}`).join("\n");
    if (tag === "hr") return "---";
    if (tag === "pre") {
        const code = element.querySelector("code") || element;
        const language = element.dataset.language || "";
        return `\`\`\`${language}\n${(code.textContent || "").replace(/\n$/, "")}\n\`\`\``;
    }
    if (tag === "ul" || tag === "ol") return listToMarkdown(element, tag === "ol", "");
    if (tag === "table") {
        const rows = Array.from(element.querySelectorAll("tr")).map((row) => (
            Array.from(row.children).map((cell) => inlineToMarkdown(cell).trim())
        ));
        if (rows.length === 0) return "";
        const header = `| ${rows[0].join(" | ")} |`;
        const rule = `| ${rows[0].map(() => "---").join(" | ")} |`;
        const body = rows.slice(1).map((row) => `| ${row.join(" | ")} |`).join("\n");
        return [header, rule, body].filter(Boolean).join("\n");
    }
    if (element.classList.contains("wysiwyg-callout")) {
        const kind = (element.dataset.callout || "note").toLowerCase();
        const label = CALLOUT_LABELS.find((item) => item.toLowerCase() === kind) || "Note";
        const body = inlineToMarkdown(element).trim();
        return `> **${label}**\n> ${body}`;
    }
    return inlineToMarkdown(element).trim();
}

/** Converts editor HTML to Markdown. Insertions are kept. Deletions are struck through. */
export function htmlToMarkdown(html: string): string {
    if (!html || typeof document === "undefined") return "";
    const root = document.createElement("div");
    root.innerHTML = html;
    const blocks = Array.from(root.childNodes).map((node) => {
        if (node.nodeType === Node.TEXT_NODE) return (node.textContent || "").trim();
        if (node instanceof HTMLElement) return blockToMarkdown(node);
        return "";
    }).filter(Boolean);
    return blocks.join("\n\n");
}
