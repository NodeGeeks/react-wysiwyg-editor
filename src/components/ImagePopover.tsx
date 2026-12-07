import React from "react";

interface ImagePopoverProps {
    top: number;
    left: number;
    mode: "edit" | "create";
    src: string;
    alt: string;
    width: string;
    onApply: (next: { src: string; alt: string; width: string }) => void;
    onClose: () => void;
    /** Present when the host assigned an upload endpoint. */
    onPickFile?: (file: File) => void;
    accept?: string;
    uploading?: boolean;
    uploadError?: string | null;
}

const WIDTHS = [
    { label: "S", value: "240" },
    { label: "M", value: "420" },
    { label: "L", value: "640" },
];

export const ImagePopover: React.FC<ImagePopoverProps> = ({
    top,
    left,
    mode,
    src,
    alt,
    width,
    onApply,
    onClose,
    onPickFile,
    accept = "image/*",
    uploading = false,
    uploadError,
}) => {
    const fileRef = React.useRef<HTMLInputElement>(null);
    const [draft, setDraft] = React.useState({ src, alt, width });

    React.useEffect(() => {
        setDraft({ src, alt, width });
    }, [src, alt, width]);

    const apply = (next = draft) => onApply(next);

    return (
        <form
            className="wysiwyg-popover wysiwyg-popover--image"
            style={{ top, left }}
            data-testid="image-popover"
            onMouseDown={(event) => event.preventDefault()}
            onSubmit={(event) => {
                event.preventDefault();
                apply();
            }}
        >
            {mode === "create" ? (
                <input
                    value={draft.src}
                    onChange={(event) => setDraft((current) => ({ ...current, src: event.target.value }))}
                    aria-label="Image URL"
                    placeholder="Image URL"
                />
            ) : null}
            {onPickFile ? (
                <>
                    <button type="button" disabled={uploading} onClick={() => fileRef.current?.click()}>
                        {uploading ? "Uploading…" : "Upload"}
                    </button>
                    <input
                        ref={fileRef}
                        type="file"
                        accept={accept}
                        hidden
                        aria-label="Upload file"
                        onChange={(event) => {
                            const file = event.target.files?.[0];
                            event.target.value = "";
                            if (file) onPickFile(file);
                        }}
                    />
                </>
            ) : null}
            {uploadError ? <span className="wysiwyg-popover__error" role="alert">{uploadError}</span> : null}
            <input
                value={draft.alt}
                onChange={(event) => setDraft((current) => ({ ...current, alt: event.target.value }))}
                aria-label="Alt text"
                placeholder="Alt text"
            />
            <input
                value={draft.width}
                onChange={(event) => setDraft((current) => ({ ...current, width: event.target.value.replace(/[^\d]/g, "") }))}
                aria-label="Image width"
                placeholder="Width"
                inputMode="numeric"
            />
            {WIDTHS.map((preset) => (
                <button
                    key={preset.value}
                    type="button"
                    title={`${preset.label} width`}
                    onClick={() => {
                        const next = { ...draft, width: preset.value };
                        setDraft(next);
                        if (mode === "edit") apply(next);
                    }}
                >
                    {preset.label}
                </button>
            ))}
            <button type="submit">Apply</button>
            <button type="button" onClick={onClose} aria-label="Close image">×</button>
        </form>
    );
};
