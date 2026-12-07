import { readUploadUrl, uploadFile } from "../utils/uploadFile";

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
    const text = JSON.stringify(body);
    return {
        ok: status >= 200 && status < 300,
        status,
        headers: { get: (name: string) => headers[name] ?? headers[name.toLowerCase()] ?? null },
        text: async () => text,
    } as unknown as Response;
}

class MemoryForm {
    private pairs: Array<[string, FormDataEntryValue]> = [];
    append(key: string, value: FormDataEntryValue): void {
        this.pairs.push([key, value]);
    }
    get(key: string): FormDataEntryValue | null {
        return this.pairs.find(([name]) => name === key)?.[1] ?? null;
    }
}

describe("upload endpoint", () => {
    it("reads a url from common JSON shapes, plain text, and Location", async () => {
        await expect(readUploadUrl(jsonResponse({ url: "https://cdn.example/a.png" }))).resolves.toBe("https://cdn.example/a.png");
        await expect(readUploadUrl(jsonResponse({ data: { url: "/media/a.png" } }))).resolves.toBe("/media/a.png");
        await expect(readUploadUrl({
            ok: true,
            status: 200,
            headers: { get: () => null },
            text: async () => "https://cdn.example/plain.png",
        } as unknown as Response)).resolves.toBe("https://cdn.example/plain.png");
        await expect(readUploadUrl({
            ok: true,
            status: 201,
            headers: { get: (name: string) => (name.toLowerCase() === "location" ? "https://cdn.example/created.png" : null) },
            text: async () => "",
        } as unknown as Response)).resolves.toBe("https://cdn.example/created.png");
    });

    it("surfaces the endpoint error message", async () => {
        await expect(readUploadUrl(jsonResponse({ error: "too large" }, 413))).rejects.toThrow("too large");
    });

    it("POSTs the file to the endpoint the developer assigned", async () => {
        const fetchMock = jest.fn().mockResolvedValue(jsonResponse({ src: "https://cdn.example/note.pdf" }));
        const originalFetch = global.fetch;
        const originalForm = global.FormData;
        global.fetch = fetchMock as unknown as typeof fetch;
        global.FormData = MemoryForm as unknown as typeof FormData;
        try {
            const file = new File(["%PDF"], "note.pdf", { type: "application/pdf" });
            const url = await uploadFile({
                endpoint: "/api/uploads",
                field: "document",
                fields: { folder: "tickets" },
                headers: () => ({ "X-Tenant": "suite" }),
            }, file);
            expect(url).toBe("https://cdn.example/note.pdf");
            expect(fetchMock).toHaveBeenCalledWith("/api/uploads", expect.objectContaining({ method: "POST" }));
            const init = fetchMock.mock.calls[0][1] as RequestInit;
            expect(init.headers).toEqual({ "X-Tenant": "suite" });
            const body = init.body as FormData;
            expect(body.get("document")).toBe(file);
            expect(body.get("folder")).toBe("tickets");
        } finally {
            global.fetch = originalFetch;
            global.FormData = originalForm;
        }
    });

    it("uses a host function when the request is not a plain POST", async () => {
        const file = new File(["x"], "a.png", { type: "image/png" });
        const url = await uploadFile(async (received) => {
            expect(received).toBe(file);
            return "blob:local";
        }, file);
        expect(url).toBe("blob:local");
    });
});
