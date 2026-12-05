import React from "react";
import { CALLOUT_TYPES, CalloutType } from "../utils/blocks";

interface CalloutTypeSelectProps {
    type: string;
    top: number;
    left: number;
    onChange: (type: CalloutType) => void;
}

export const CalloutTypeSelect: React.FC<CalloutTypeSelectProps> = ({ type, top, left, onChange }) => {
    const [open, setOpen] = React.useState(false);
    const rootRef = React.useRef<HTMLDivElement>(null);
    const current = CALLOUT_TYPES.find((item) => item.id === type) || CALLOUT_TYPES[0];

    React.useEffect(() => {
        if (!open) return undefined;
        const onPointerDown = (event: MouseEvent) => {
            if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
        };
        document.addEventListener("mousedown", onPointerDown);
        return () => document.removeEventListener("mousedown", onPointerDown);
    }, [open]);

    return (
        <div
            ref={rootRef}
            className="wysiwyg-code-lang"
            style={{ top, left }}
            data-testid="callout-picker"
        >
            <button
                type="button"
                className="wysiwyg-code-lang__trigger"
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-label={`Callout: ${current.label}`}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => setOpen((value) => !value)}
            >
                <span>{current.label}</span>
            </button>
            {open ? (
                <ul className="wysiwyg-code-lang__menu" role="listbox" aria-label="Callout type">
                    {CALLOUT_TYPES.map((item) => (
                        <li key={item.id} role="presentation">
                            <button
                                type="button"
                                role="option"
                                aria-selected={item.id === current.id}
                                className="wysiwyg-code-lang__option"
                                onMouseDown={(event) => event.preventDefault()}
                                onClick={() => {
                                    onChange(item.id);
                                    setOpen(false);
                                }}
                            >
                                {item.label}
                            </button>
                        </li>
                    ))}
                </ul>
            ) : null}
        </div>
    );
};
