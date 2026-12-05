import React from "react";

interface LinkPopoverProps {
    top: number;
    left: number;
    mode: "edit" | "create";
    href: string;
    onApply: (href: string) => void;
    onRemove: () => void;
    onClose: () => void;
}

export const LinkPopover: React.FC<LinkPopoverProps> = ({
    top,
    left,
    mode,
    href,
    onApply,
    onRemove,
    onClose,
}) => {
    const [value, setValue] = React.useState(href);

    React.useEffect(() => {
        setValue(href);
    }, [href]);

    return (
        <form
            className="wysiwyg-popover"
            style={{ top, left }}
            data-testid="link-popover"
            onMouseDown={(event) => event.preventDefault()}
            onSubmit={(event) => {
                event.preventDefault();
                onApply(value.trim());
            }}
        >
            <input
                value={value}
                onChange={(event) => setValue(event.target.value)}
                aria-label="Link URL"
                placeholder="https://"
            />
            <button type="submit">Apply</button>
            {mode === "edit" && value ? (
                <a href={value} target="_blank" rel="noopener noreferrer">Open</a>
            ) : null}
            {mode === "edit" ? (
                <button type="button" onClick={onRemove}>Remove</button>
            ) : null}
            <button type="button" onClick={onClose} aria-label="Close link">×</button>
        </form>
    );
};
