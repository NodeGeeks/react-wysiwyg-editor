import React from "react";

interface FindReplaceBarProps {
    query: string;
    replacement: string;
    index: number;
    total: number;
    onQuery: (value: string) => void;
    onReplacement: (value: string) => void;
    onPrev: () => void;
    onNext: () => void;
    onReplace: () => void;
    onReplaceAll: () => void;
    onClose: () => void;
}

export const FindReplaceBar: React.FC<FindReplaceBarProps> = ({
    query,
    replacement,
    index,
    total,
    onQuery,
    onReplacement,
    onPrev,
    onNext,
    onReplace,
    onReplaceAll,
    onClose,
}) => {
    const inputRef = React.useRef<HTMLInputElement>(null);

    React.useEffect(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
    }, []);

    return (
        <form
            className="wysiwyg-find"
            data-testid="find-bar"
            onSubmit={(event) => {
                event.preventDefault();
                onNext();
            }}
        >
            <input
                ref={inputRef}
                value={query}
                onChange={(event) => onQuery(event.target.value)}
                placeholder="Find"
                aria-label="Find"
            />
            <input
                value={replacement}
                onChange={(event) => onReplacement(event.target.value)}
                placeholder="Replace"
                aria-label="Replace"
            />
            <span className="wysiwyg-find__count">{total === 0 ? "0" : `${index + 1}/${total}`}</span>
            <button type="button" onClick={onPrev} title="Previous match">Prev</button>
            <button type="button" onClick={onNext} title="Next match">Next</button>
            <button type="button" onClick={onReplace} title="Replace">Replace</button>
            <button type="button" onClick={onReplaceAll} title="Replace all">All</button>
            <button type="button" onClick={onClose} title="Close find" aria-label="Close find">×</button>
        </form>
    );
};
