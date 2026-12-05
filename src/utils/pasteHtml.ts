const DROP_TAGS = new Set(["script", "style", "meta", "link", "title", "xml", "o:p"]);

interface StyleFlags {
    weight: boolean;
    italic: boolean;
    underline: boolean;
    strike: boolean;
    color?: string;
    background?: string;
}

function readStyle(style: string): StyleFlags {
    return {
        weight: /font-weight:\s*(bold|[6-9]00)/i.test(style),
        italic: /font-style:\s*italic/i.test(style),
        underline: /text-decoration:[^;"]*underline/i.test(style),
        strike: /text-decoration:[^;"]*line-through/i.test(style),
        color: style.match(/(?:^|;)\s*color:\s*([^;]+)/i)?.[1]?.trim(),
        background: style.match(/background(?:-color)?:\s*([^;]+)/i)?.[1]?.trim(),
    };
}

function isNeutralBold(element: HTMLElement): boolean {
    const tag = element.tagName;
    if (tag !== "B" && tag !== "STRONG") return false;
    return /font-weight:\s*normal/i.test(element.getAttribute("style") || "");
}

function wordHeadingTag(element: HTMLElement): string | null {
    const className = element.getAttribute("class") || "";
    const style = element.getAttribute("style") || "";
    const match = className.match(/MsoHeading([1-3])/i) || style.match(/mso-style-name:\s*heading\s*([1-3])/i);
    return match ? `h${match[1]}` : null;
}

function isListParagraph(element: HTMLElement): boolean {
    const className = element.getAttribute("class") || "";
    const style = element.getAttribute("style") || "";
    return /MsoListParagraph/i.test(className) || /mso-list\s*:/i.test(style);
}

function appendConverted(target: Node, source: Node): void {
    if (source instanceof DocumentFragment) {
        target.appendChild(source);
        return;
    }
    target.appendChild(source);
}

function convertChildren(element: HTMLElement): DocumentFragment {
    const fragment = document.createDocumentFragment();
    Array.from(element.childNodes).forEach((child) => {
        const converted = convertNode(child);
        if (converted) appendConverted(fragment, converted);
    });
    return fragment;
}

function wrap(tag: string, source: Node, style?: string): HTMLElement {
    const element = document.createElement(tag);
    if (style) element.setAttribute("style", style);
    appendConverted(element, source);
    return element;
}

function applyStyle(flags: StyleFlags, source: Node, skipWeight = false): Node {
    let node = source;
    if (flags.weight && !skipWeight) node = wrap("strong", node);
    if (flags.italic) node = wrap("em", node);
    if (flags.underline) node = wrap("u", node);
    if (flags.strike) node = wrap("s", node);
    if (flags.background && !/transparent/i.test(flags.background)) {
        node = wrap("span", node, `background-color: ${flags.background}`);
    }
    if (flags.color) node = wrap("span", node, `color: ${flags.color}`);
    return node;
}

function copySafeLink(element: HTMLElement, children: DocumentFragment): HTMLAnchorElement {
    const link = document.createElement("a");
    const href = element.getAttribute("href");
    if (href) link.setAttribute("href", href);
    if (element.getAttribute("target") === "_blank") link.setAttribute("target", "_blank");
    link.appendChild(children);
    return link;
}

function copyImage(element: HTMLElement): HTMLImageElement {
    const image = document.createElement("img");
    ["src", "alt", "width", "height"].forEach((name) => {
        const value = element.getAttribute(name);
        if (value) image.setAttribute(name, value);
    });
    return image;
}

function convertNode(node: Node): Node | null {
    if (node.nodeType === Node.TEXT_NODE) {
        return node.cloneNode(true);
    }
    if (node.nodeType !== Node.ELEMENT_NODE) {
        return null;
    }

    const element = node as HTMLElement;
    const tag = element.tagName.toLowerCase();
    if (DROP_TAGS.has(tag)) return null;

    if (isNeutralBold(element)) {
        return convertChildren(element);
    }

    const children = convertChildren(element);
    const style = element.getAttribute("style") || "";
    const flags = readStyle(style);

    if (tag === "span" || tag === "font") {
        return applyStyle(flags, children);
    }

    if (tag === "b" || tag === "strong") {
        return applyStyle(flags, wrap("strong", children), true);
    }
    if (tag === "i" || tag === "em") {
        return applyStyle(flags, wrap("em", children), false);
    }

    const heading = wordHeadingTag(element);
    if ((tag === "p" || tag === "div") && heading) {
        return wrap(heading, children);
    }
    if (tag === "p" && isListParagraph(element)) {
        return wrap("li", children);
    }

    if (tag === "a") return copySafeLink(element, children);
    if (tag === "img") return copyImage(element);
    if (tag === "br" || tag === "hr") return document.createElement(tag);

    const keep = new Set([
        "p", "div", "h1", "h2", "h3", "h4", "h5", "h6",
        "ul", "ol", "li", "blockquote", "pre", "code",
        "table", "thead", "tbody", "tfoot", "tr", "th", "td",
        "u", "s", "sub", "sup", "mark",
    ]);
    if (!keep.has(tag)) {
        return children;
    }

    const next = document.createElement(tag);
    if (tag === "td" || tag === "th") {
        const colspan = element.getAttribute("colspan");
        const rowspan = element.getAttribute("rowspan");
        if (colspan) next.setAttribute("colspan", colspan);
        if (rowspan) next.setAttribute("rowspan", rowspan);
    }
    next.appendChild(children);
    return next;
}

function groupLooseListItems(root: HTMLElement): void {
    const children = Array.from(root.childNodes);
    let index = 0;
    while (index < children.length) {
        const child = children[index];
        if (!(child instanceof HTMLLIElement) || child.parentElement !== root) {
            index += 1;
            continue;
        }
        const list = document.createElement("ul");
        root.insertBefore(list, child);
        while (index < children.length && children[index] instanceof HTMLLIElement && children[index].parentElement === root) {
            list.appendChild(children[index]);
            index += 1;
        }
    }
}

/**
 * Turns Google Docs and Word clipboard HTML into structural markup
 * (headings, lists, tables, bold, italic) before sanitizing.
 */
export function normalizePastedHtml(html: string): string {
    if (!html || typeof document === "undefined") return html || "";
    const doc = new DOMParser().parseFromString(html, "text/html");
    const result = document.createElement("div");
    Array.from(doc.body.childNodes).forEach((node) => {
        const converted = convertNode(node);
        if (converted) appendConverted(result, converted);
    });
    groupLooseListItems(result);
    return result.innerHTML;
}
