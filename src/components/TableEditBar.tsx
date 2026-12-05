import React from "react";
import { TableAction } from "../utils/blocks";

const ACTIONS: Array<{ id: TableAction; label: string; title: string }> = [
    { id: "row-above", label: "+ Row", title: "Row above" },
    { id: "row-below", label: "+ Row below", title: "Row below" },
    { id: "row-delete", label: "− Row", title: "Delete row" },
    { id: "col-left", label: "+ Col", title: "Column left" },
    { id: "col-right", label: "+ Col right", title: "Column right" },
    { id: "col-delete", label: "− Col", title: "Delete column" },
    { id: "header", label: "Header", title: "Header row" },
    { id: "merge", label: "Merge", title: "Merge right" },
    { id: "split", label: "Split", title: "Split cell" },
];

interface TableEditBarProps {
    top: number;
    left: number;
    onAction: (action: TableAction) => void;
}

export const TableEditBar: React.FC<TableEditBarProps> = ({ top, left, onAction }) => (
    <div
        className="wysiwyg-tablebar"
        style={{ top, left }}
        data-testid="table-edit-bar"
        onMouseDown={(event) => event.preventDefault()}
    >
        {ACTIONS.map((action) => (
            <button key={action.id} type="button" title={action.title} onClick={() => onAction(action.id)}>
                {action.label}
            </button>
        ))}
    </div>
);
