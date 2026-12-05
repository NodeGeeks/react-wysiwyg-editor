import { TableStyles } from "./TableStyles";
import { Template } from "./Template";

export type { TableStyles };

export interface ToolbarProps {
    onFormat: (format: string, attributes?: Record<string, string>) => void;
    onTable: (rows: number, cols: number, styles: TableStyles) => void;
    onTemplate: (template: Template) => void;
    templates?: Template[];
    showTablePopover?: boolean;
    setShowTablePopover?: (show: boolean) => void;
}
