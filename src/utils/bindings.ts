export type Bindings = Record<string, unknown>;

export function resolveBinding(bindings: Bindings, path: string): unknown {
    return path.split(".").reduce<unknown>((acc, part) => {
        if (acc && typeof acc === "object" && part in (acc as Record<string, unknown>)) {
            return (acc as Record<string, unknown>)[part];
        }
        return undefined;
    }, bindings);
}

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

/** A merge field drawn as a single chip. Backspace deletes the whole chip. */
export function bindingChipHtml(path: string, display: string): string {
    const safePath = path.replace(/[<>"']/g, "");
    return `<span class="template-binding wysiwyg-chip" data-binding="${safePath}" contenteditable="false">${escapeHtml(display)}</span>`;
}

/**
 * Replaces `{{path.to.value}}` tokens with binding values wrapped in chips.
 */
export function processBindings(text: string, bindings: Bindings = {}): string {
    if (!text) return "";

    return text.replace(/\{\{([^}]+)\}\}/g, (match, key: string) => {
        const trimmedKey = key.trim();
        const value = resolveBinding(bindings, trimmedKey);
        const display = value !== undefined ? String(value) : match;
        return bindingChipHtml(trimmedKey, display);
    });
}

/**
 * Updates existing `.template-binding` spans in-place when bindings change.
 */
export function applyBindingsToElement(element: HTMLElement, bindings: Bindings): void {
    const spans = element.querySelectorAll(".template-binding");
    spans.forEach((span) => {
        const binding = span.getAttribute("data-binding");
        if (!binding) return;
        const value = resolveBinding(bindings, binding);
        span.textContent = value !== undefined ? String(value) : `{{${binding}}}`;
    });
}
