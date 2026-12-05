import React from "react";
import { SlashItem } from "../utils/blocks";

interface SlashMenuProps {
    label: string;
    top: number;
    left: number;
    items: SlashItem[];
    activeIndex: number;
    testId: string;
    onHover: (index: number) => void;
    onSelect: (item: SlashItem) => void;
}

export const SlashMenu: React.FC<SlashMenuProps> = ({
    label,
    top,
    left,
    items,
    activeIndex,
    testId,
    onHover,
    onSelect,
}) => {
    if (items.length === 0) return null;
    return (
        <ul
            className="wysiwyg-menu"
            style={{ top, left }}
            role="listbox"
            aria-label={label}
            data-testid={testId}
            onMouseDown={(event) => event.preventDefault()}
        >
            {items.map((item, index) => (
                <li key={item.id} role="presentation">
                    <button
                        type="button"
                        role="option"
                        aria-selected={index === activeIndex}
                        className={index === activeIndex ? "is-active" : ""}
                        onMouseEnter={() => onHover(index)}
                        onClick={() => onSelect(item)}
                    >
                        {item.label}
                    </button>
                </li>
            ))}
        </ul>
    );
};
