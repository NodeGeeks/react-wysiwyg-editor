/**
 * Where the editor sends a dropped, pasted, or chosen file.
 * Pass your own URL, or a function when the request is not a plain POST.
 * The editor inserts the URL your endpoint returns. It does not store the file.
 */
export interface UploadEndpoint {
    /** Absolute or site-relative URL. The editor POSTs `multipart/form-data` here. */
    endpoint: string;
    /** Form field that carries the file. Default `file`. */
    field?: string;
    /** Extra text fields sent with the file. */
    fields?: Record<string, string>;
    /** Headers for the POST. Use a function when a token changes between uploads. */
    headers?: HeadersInit | (() => HeadersInit | Promise<HeadersInit>);
    /**
     * Read the public URL from the response.
     * The default accepts JSON `url`, `src`, or `href` (including `data.url` and `file.url`),
     * a plain-text URL, or a `Location` header.
     */
    readUrl?: (response: Response) => Promise<string>;
    /** File picker filter. Default `image/*`. Dropped files of any type the endpoint accepts are still uploaded. */
    accept?: string;
}

/** A URL string, an endpoint config, or a function that returns the public URL. */
export type UploadTarget = string | UploadEndpoint | ((file: File) => Promise<string>);
