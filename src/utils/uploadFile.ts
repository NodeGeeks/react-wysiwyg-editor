import { UploadEndpoint, UploadTarget } from "../types/upload";

const URL_KEYS = ["url", "src", "href", "location"];

function endpointConfig(target: Exclude<UploadTarget, (file: File) => Promise<string>>): UploadEndpoint {
    if (typeof target === "string") return { endpoint: target };
    return target;
}

export function uploadAccept(target: UploadTarget | undefined): string {
    if (!target || typeof target === "function" || typeof target === "string") return "image/*";
    return target.accept || "image/*";
}

function findUrl(value: unknown, depth = 0): string | null {
    if (typeof value === "string") {
        const trimmed = value.trim();
        return /^(https?:|blob:|data:image\/|\/)/i.test(trimmed) ? trimmed : null;
    }
    if (!value || typeof value !== "object" || depth > 4) return null;
    const record = value as Record<string, unknown>;
    for (const key of URL_KEYS) {
        const found = findUrl(record[key], depth + 1);
        if (found) return found;
    }
    return findUrl(record.data, depth + 1) || findUrl(record.file, depth + 1);
}

/** Default response reader for an upload endpoint. */
export async function readUploadUrl(response: Response): Promise<string> {
    const text = await response.text();
    const trimmed = text.trim();
    let parsed: unknown = null;
    if (trimmed.startsWith("{") || trimmed.startsWith("[") || trimmed.startsWith("\"")) {
        try {
            parsed = JSON.parse(trimmed) as unknown;
        } catch {
            parsed = null;
        }
    }
    if (!response.ok) {
        const message = parsed && typeof parsed === "object" && typeof (parsed as { error?: unknown }).error === "string"
            ? (parsed as { error: string }).error
            : `Upload failed (${response.status})`;
        throw new Error(message);
    }
    const fromBody = typeof parsed === "string" ? findUrl(parsed) : findUrl(parsed);
    const plain = fromBody || findUrl(trimmed);
    const location = response.headers.get("Location");
    const url = plain || (location ? findUrl(location) : null);
    if (!url) throw new Error("Upload response did not include a URL");
    return url;
}

/** POST a file to the developer's endpoint, or call their function, and return the public URL. */
export async function uploadFile(target: UploadTarget, file: File): Promise<string> {
    if (typeof target === "function") {
        const url = await target(file);
        if (typeof url !== "string" || !url.trim()) throw new Error("Upload did not return a URL");
        return url.trim();
    }

    const config = endpointConfig(target);
    if (!config?.endpoint) throw new Error("Upload endpoint is missing");
    const body = new FormData();
    body.append(config.field || "file", file, file.name);
    Object.entries(config.fields || {}).forEach(([key, value]) => body.append(key, value));
    const headers = typeof config.headers === "function" ? await config.headers() : config.headers;
    const response = await fetch(config.endpoint, { method: "POST", body, headers });
    return config.readUrl ? config.readUrl(response) : readUploadUrl(response);
}

export function filesFromList(list: FileList | File[] | null | undefined): File[] {
    if (!list) return [];
    return Array.from(list).filter((file) => file && file.size >= 0);
}

/** True when clipboard HTML is a document rather than a lone pasted image. */
export function htmlCarriesDocument(html: string): boolean {
    return /<(p|div|table|h[1-6]|ul|ol|li|blockquote|pre)\b/i.test(html);
}
