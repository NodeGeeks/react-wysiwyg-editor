export type Bindings = Record<string, unknown>;

export function resolveBinding(bindings: Bindings, path: string): unknown {
    return path.split(".").reduce<unknown>((acc, part) => {
        if (acc && typeof acc === "object" && part in (acc as Record<string, unknown>)) {
            return (acc as Record<string, unknown>)[part];
        }
        return undefined;
    }, bindings);
}

/**
 * Replaces `{{path.to.value}}` tokens with binding values wrapped in
 * editable template-binding spans.
 */
export function processBindings(text: string, bindings: Bindings = {}): string {
    if (!text) return "";

    return text.replace(/\{\{([^}]+)\}\}/g, (match, key: string) => {
        const trimmedKey = key.trim();
        const value = resolveBinding(bindings, trimmedKey);
        const display = value !== undefined ? String(value) : match;
        return `<span class="template-binding" data-binding="${trimmedKey}">${display}</span>`;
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
