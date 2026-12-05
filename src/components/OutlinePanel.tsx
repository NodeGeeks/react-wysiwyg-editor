import React from "react";
import { OutlineItem } from "../utils/documentStats";

interface OutlinePanelProps {
    items: OutlineItem[];
    onSelect: (index: number) => void;
}

export const OutlinePanel: React.FC<OutlinePanelProps> = ({ items, onSelect }) => (
    <nav className="wysiwyg-outline" aria-label="Document outline" data-testid="outline-panel">
        <div className="wysiwyg-outline__title">Outline</div>
        {items.length === 0 ? <p className="wysiwyg-outline__empty">Add a heading</p> : null}
        {items.map((item) => (
            <button
                key={`${item.index}-${item.text}`}
                type="button"
                className={`wysiwyg-outline__item is-h${item.level}`}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => onSelect(item.index)}
            >
                {item.text}
            </button>
        ))}
    </nav>
);
