import React from "react";
import { CODE_LANGUAGES, getCodeLanguageLabel } from "../utils/codeLanguages";

interface CodeBlockLanguageSelectProps {
    id: string;
    language: string;
    top: number;
    left: number;
    onChange: (language: string) => void;
}

const CodeIcon = () => (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <path
            d="M6.2 4.2 2.4 8l3.8 3.8M9.8 4.2 13.6 8 9.8 11.8"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </svg>
);

const ChevronIcon = () => (
    <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <path
            d="M4 6.5 8 10.5 12 6.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </svg>
);

const CheckIcon = () => (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <path
            d="M3.5 8.5 6.5 11.5 12.5 4.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </svg>
);

export const CodeBlockLanguageSelect: React.FC<CodeBlockLanguageSelectProps> = ({
    id,
    language,
    top,
    left,
    onChange,
}) => {
    const [open, setOpen] = React.useState(false);
    const [dropUp, setDropUp] = React.useState(false);
    const rootRef = React.useRef<HTMLDivElement>(null);
    const menuRef = React.useRef<HTMLUListElement>(null);
    const label = getCodeLanguageLabel(language);

    React.useEffect(() => {
        if (!open) return undefined;

        const onPointerDown = (event: MouseEvent) => {
            if (!rootRef.current?.contains(event.target as Node)) {
                setOpen(false);
            }
        };
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") setOpen(false);
        };

        document.addEventListener("mousedown", onPointerDown);
        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.removeEventListener("mousedown", onPointerDown);
            document.removeEventListener("keydown", onKeyDown);
        };
    }, [open]);

    React.useEffect(() => {
        if (!open || !rootRef.current) return;
        const rect = rootRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        setDropUp(spaceBelow < 260 && rect.top > spaceBelow);
    }, [open]);

    React.useEffect(() => {
        if (!open || !menuRef.current) return;
        const selected = menuRef.current.querySelector<HTMLElement>("[aria-selected='true']");
        selected?.scrollIntoView({ block: "nearest" });
    }, [open]);

    return (
        <div
            ref={rootRef}
            className={`wysiwyg-code-lang${open ? " is-open" : ""}${dropUp ? " is-up" : ""}`}
            style={{ top, left }}
            contentEditable={false}
            data-testid="code-language-picker"
        >
            <button
                id={id}
                type="button"
                className="wysiwyg-code-lang__trigger"
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-label={`Code language: ${label}`}
                title={label}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => setOpen((current) => !current)}
            >
                <CodeIcon />
                <span className="wysiwyg-code-lang__value">{label}</span>
                <ChevronIcon />
            </button>
            {open ? (
                <ul
                    ref={menuRef}
                    className="wysiwyg-code-lang__menu"
                    role="listbox"
                    aria-label="Code languages"
                >
                    {CODE_LANGUAGES.map((item) => {
                        const selected = item.id === language;
                        return (
                            <li key={item.id} role="presentation">
                                <button
                                    type="button"
                                    role="option"
                                    aria-selected={selected}
                                    className="wysiwyg-code-lang__option"
                                    onMouseDown={(event) => event.preventDefault()}
                                    onClick={() => {
                                        onChange(item.id);
                                        setOpen(false);
                                    }}
                                >
                                    <span className="wysiwyg-code-lang__check" aria-hidden="true">
                                        {selected ? <CheckIcon /> : null}
                                    </span>
                                    <span>{item.label}</span>
                                </button>
                            </li>
                        );
                    })}
                </ul>
            ) : null}
        </div>
    );
};
