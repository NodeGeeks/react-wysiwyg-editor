const ALLOWED_TAGS = new Set([
    "p", "div", "span", "br", "hr",
    "h1", "h2", "h3", "h4", "h5", "h6",
    "ul", "ol", "li",
    "blockquote", "pre", "code",
    "strong", "b", "em", "i", "u", "s", "strike", "sub", "sup", "mark", "ins", "del",
    "a", "img",
    "table", "thead", "tbody", "tfoot", "tr", "th", "td",
    "font",
]);

const ALLOWED_ATTRIBUTES: Record<string, Set<string>> = {
    a: new Set(["href", "title", "target", "rel"]),
    img: new Set(["src", "alt", "title", "width", "height"]),
    td: new Set(["colspan", "rowspan", "style"]),
    th: new Set(["colspan", "rowspan", "style"]),
    table: new Set(["style"]),
    font: new Set(["color", "face", "size"]),
    pre: new Set(["data-language", "data-code-id", "class", "spellcheck"]),
    code: new Set(["class"]),
    li: new Set(["data-checked"]),
    div: new Set(["data-callout", "data-callout-id"]),
    span: new Set(["data-mention-id", "data-mention-kind", "contenteditable"]),
    ins: new Set(["data-change-id", "data-change-author", "data-change-at"]),
    del: new Set(["data-change-id", "data-change-author", "data-change-at"]),
    "*": new Set(["style", "class", "data-binding", "data-language", "contenteditable", "data-comment-id", "data-change-id", "data-change-author", "data-change-at"]),
};

const SAFE_URL_PROTOCOLS = /^(https?:|mailto:|tel:|blob:|data:image\/)/i;

function isSafeUrl(value: string): boolean {
    const trimmed = value.trim();
    if (!trimmed) return false;
    if (trimmed.startsWith("#") || trimmed.startsWith("/")) return true;
    return SAFE_URL_PROTOCOLS.test(trimmed);
}

function isSafeStyle(value: string): boolean {
    const lower = value.toLowerCase();
    return !lower.includes("expression(")
        && !lower.includes("url(javascript:")
        && !lower.includes("-moz-binding")
        && !lower.includes("@import")
        && !lower.includes("behavior:");
}

function sanitizeAttribute(tagName: string, name: string, value: string): string | null {
    const allowedForTag = ALLOWED_ATTRIBUTES[tagName];
    const allowedGlobal = ALLOWED_ATTRIBUTES["*"];
    if (!(allowedForTag?.has(name) || allowedGlobal?.has(name))) {
        return null;
    }

    if ((name === "href" || name === "src") && !isSafeUrl(value)) {
        return null;
    }

    if (name === "style" && !isSafeStyle(value)) {
        return null;
    }

    if (name === "target") {
        return value === "_blank" ? "_blank" : null;
    }

    if (name === "contenteditable") {
        return value === "false" ? "false" : null;
    }

    if (name === "data-checked") {
        return value === "true" || value === "false" ? value : null;
    }

    if (name === "data-callout") {
        return value === "note" || value === "warning" || value === "tip" ? value : null;
    }

    if (name === "data-mention-kind") {
        return value === "person" || value === "ticket" || value === "article" ? value : null;
    }

    if (name === "data-comment-id" || name === "data-change-id" || name === "data-change-author") {
        return /^[\w-]{1,64}$/.test(value) ? value : null;
    }

    if (name === "data-change-at") {
        return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(value) ? value : null;
    }

    return value;
}

/**
 * Sanitizes HTML for safe use in a contenteditable editor.
 * Removes disallowed tags/attributes and blocks dangerous URLs/styles.
 */
export function sanitizeHtml(html: string): string {
    if (!html || typeof window === "undefined") {
        return html || "";
    }

    const parsed = document.createElement("template");
    parsed.innerHTML = html;
    const body = parsed.content;

    const sanitizeNode = (node: Node): Node | null => {
        if (node.nodeType === Node.TEXT_NODE) {
            return node.cloneNode(true);
        }

        if (node.nodeType !== Node.ELEMENT_NODE) {
            return null;
        }

        const element = node as HTMLElement;
        const tagName = element.tagName.toLowerCase();

        // Drop executable / non-content tags entirely (including their contents)
        if (["script", "style", "iframe", "object", "embed", "link", "meta", "base"].includes(tagName)) {
            return null;
        }

        if (!ALLOWED_TAGS.has(tagName)) {
            const fragment = document.createDocumentFragment();
            Array.from(element.childNodes).forEach((child) => {
                const sanitizedChild = sanitizeNode(child);
                if (sanitizedChild) {
                    fragment.appendChild(sanitizedChild);
                }
            });
            return fragment.childNodes.length === 1
                ? fragment.firstChild
                : fragment;
        }

        const next = document.createElement(tagName);
        Array.from(element.attributes).forEach((attr) => {
            const safeValue = sanitizeAttribute(tagName, attr.name.toLowerCase(), attr.value);
            if (safeValue !== null) {
                next.setAttribute(attr.name, safeValue);
            }
        });

        if (tagName === "a" && next.getAttribute("target") === "_blank") {
            next.setAttribute("rel", "noopener noreferrer");
        }

        Array.from(element.childNodes).forEach((child) => {
            const sanitizedChild = sanitizeNode(child);
            if (sanitizedChild) {
                next.appendChild(sanitizedChild);
            }
        });

        return next;
    };

    const result = document.createElement("div");
    Array.from(body.childNodes).forEach((node) => {
        const sanitized = sanitizeNode(node);
        if (sanitized) {
            result.appendChild(sanitized);
        }
    });

    return result.innerHTML;
}
