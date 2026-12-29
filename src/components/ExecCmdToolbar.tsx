import React, { useEffect } from "react";
import { FormatState } from "../hooks/useFormatState";
import "../styles/ExecCmdToolbar.css";
import { EditorFeatures, VariableOption } from "../types/EditorFeatures";
import { TableStyles } from "../types/TableStyles";
import { Template } from "../types/Template";
import { TablePopover } from "./TablePopover";
import { DEFAULT_HIGHLIGHT_COLOR, HIGHLIGHT_COLORS } from "../utils/highlight";

interface ColorPickerProps {
    value: string;
    title: string;
    testId: string;
    onPreview: (color: string) => void;
    onCommit: (color: string) => void;
}

/** The swatch opens the picker. Dragging only updates the swatch; the color is applied when the picker closes. */
const ColorPicker: React.FC<ColorPickerProps> = ({ value, title, testId, onPreview, onCommit }) => {
    const commitRef = React.useRef(onCommit);
    commitRef.current = onCommit;
    const inputRef = React.useRef<HTMLInputElement>(null);

    useEffect(() => {
        const node = inputRef.current as HTMLInputElement;
        const commit = () => commitRef.current(node.value);
        node.addEventListener("change", commit);
        return () => node.removeEventListener("change", commit);
    }, []);

    return (
        <label className="wysiwyg-color__swatch" style={{ background: value }}>
            <input
                ref={inputRef}
                data-testid={testId}
                type="color"
                value={value}
                title={title}
                onInput={(event) => onPreview(event.currentTarget.value)}
            />
        </label>
    );
};

interface ToolbarProps {
    onBold: () => void;
    onItalic: () => void;
    onUnderline: () => void;
    onStrikethrough: () => void;
    onHeading: (level: string) => void;
    onFontSize: (size: string) => void;
    onFontFamily: (font: string) => void;
    onColor: (color: string) => void;
    onLink: () => void;
    onImage: () => void;
    onUndo: () => void;
    onRedo: () => void;
    onAlignLeft: () => void;
    onAlignCenter: () => void;
    onAlignRight: () => void;
    onBulletList: () => void;
    onOrderedList: () => void;
    onIndent: () => void;
    onOutdent: () => void;
    onBlockquote: () => void;
    onCodeBlock: () => void;
    onHorizontalRule: () => void;
    onHighlight: (color: string) => void;
    onClearFormatting: () => void;
    onChecklist: () => void;
    onCallout: () => void;
    onFind: () => void;
    findOpen?: boolean;
    onInsertVariable: (path: string) => void;
    onTable: (rows: number, columns: number, styles: TableStyles) => void;
    onShowTablePopover: () => void;
    showTablePopover: boolean;
    setShowTablePopover: (show: boolean) => void;
    tablePopoverRef: React.RefObject<HTMLDivElement>;
    templates: Template[];
    onSelectTemplate: (template: Template) => void;
    formatState: FormatState;
    features: Required<EditorFeatures>;
    variables: VariableOption[];
    className?: string;
}

const toolbarIcons = {
    bold: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon icon-tabler icons-tabler-outline icon-tabler-bold"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M7 5h6a3.5 3.5 0 0 1 0 7h-6z" /><path d="M13 12h1a3.5 3.5 0 0 1 0 7h-7v-7" /></svg>,
    italic: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon icon-tabler icons-tabler-outline icon-tabler-italic"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M11 5l6 0" /><path d="M7 19l6 0" /><path d="M14 5l-4 14" /></svg>,
    strikethrough: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon icon-tabler icons-tabler-outline icon-tabler-strikethrough"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M5 12l14 0" /><path d="M16 6.5a4 2 0 0 0 -4 -1.5h-1a3.5 3.5 0 0 0 0 7h2a3.5 3.5 0 0 1 0 7h-1.5a4 2 0 0 1 -4 -1.5" /></svg>,
    underline: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon icon-tabler icons-tabler-outline icon-tabler-underline"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M7 5v5a5 5 0 0 0 10 0v-5" /><path d="M5 19h14" /></svg>,
    alignLeft: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon icon-tabler icons-tabler-outline icon-tabler-align-left"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M4 6l16 0" /><path d="M4 12l10 0" /><path d="M4 18l14 0" /></svg>,
    alignRight: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon icon-tabler icons-tabler-outline icon-tabler-align-right"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M4 6l16 0" /><path d="M10 12l10 0" /><path d="M6 18l14 0" /></svg>,
    alignCenter: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon icon-tabler icons-tabler-outline icon-tabler-align-center"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M4 6l16 0" /><path d="M8 12l8 0" /><path d="M6 18l12 0" /></svg>,
    unorderedList: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon icon-tabler icons-tabler-outline icon-tabler-list"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M9 6l11 0" /><path d="M9 12l11 0" /><path d="M9 18l11 0" /><path d="M5 6l0 .01" /><path d="M5 12l0 .01" /><path d="M5 18l0 .01" /></svg>,
    orderedList: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon icon-tabler icons-tabler-outline icon-tabler-list-numbers"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M11 6h9" /><path d="M11 12h9" /><path d="M12 18h8" /><path d="M4 16a2 2 0 1 1 4 0c0 .591 -.5 1 -1 1.5l-3 2.5h4" /><path d="M6 10v-6l-2 2" /></svg>,
    indentIncrease: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon icon-tabler icons-tabler-outline icon-tabler-indent-increase"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M20 6l-11 0" /><path d="M20 12l-7 0" /><path d="M20 18l-11 0" /><path d="M4 8l4 4l-4 4" /></svg>,
    indentDescrease: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon icon-tabler icons-tabler-outline icon-tabler-indent-decrease"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M20 6l-7 0" /><path d="M20 12l-9 0" /><path d="M20 18l-7 0" /><path d="M8 8l-4 4l4 4" /></svg>,
    link: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon icon-tabler icons-tabler-outline icon-tabler-link"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M9 15l6 -6" /><path d="M11 6l.463 -.536a5 5 0 0 1 7.071 7.072l-.534 .464" /><path d="M13 18l-.397 .534a5.068 5.068 0 0 1 -7.127 0a4.972 4.972 0 0 1 0 -7.071l.524 -.463" /></svg>,
    image: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon icon-tabler icons-tabler-outline icon-tabler-photo"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M15 8h.01" /><path d="M3 6a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3v-12z" /><path d="M3 16l5 -5c.928 -.893 2.072 -.893 3 0l5 5" /><path d="M14 14l1 -1c.928 -.893 2.072 -.893 3 0l3 3" /></svg>,
    redo: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon icon-tabler icons-tabler-outline icon-tabler-arrow-forward-up"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M15 14l4 -4l-4 -4" /><path d="M19 10h-11a4 4 0 1 0 0 8h1" /></svg>,
    undo: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon icon-tabler icons-tabler-outline icon-tabler-arrow-back-up"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M9 14l-4 -4l4 -4" /><path d="M5 10h11a4 4 0 1 1 0 8h-1" /></svg>,
    table: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon icon-tabler icons-tabler-outline icon-tabler-table"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M3 5a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14z" /><path d="M3 10h18" /><path d="M10 3v18" /></svg>,
    blockquote: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon icon-tabler icons-tabler-outline icon-tabler-blockquote"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M6 15h15" /><path d="M21 19h-15" /><path d="M15 11h6" /><path d="M21 7h-6" /><path d="M9 9h1a1 1 0 1 1 -1 1v-2.5a2 2 0 0 1 2 -2" /><path d="M3 9h1a1 1 0 1 1 -1 1v-2.5a2 2 0 0 1 2 -2" /></svg>,
    code: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M7 8l-4 4l4 4" /><path d="M17 8l4 4l-4 4" /><path d="M14 4l-4 16" /></svg>,
    hr: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M4 12l16 0" /></svg>,
    checklist: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6h11" /><path d="M9 12h11" /><path d="M9 18h11" /><path d="M4 6l1 1l2 -2" /><path d="M4 12l1 1l2 -2" /><path d="M4 18l1 1l2 -2" /></svg>,
    clear: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 20h-10.5l-4.21 -4.3a1 1 0 0 1 0 -1.41l10 -10a1 1 0 0 1 1.41 0l5 5a1 1 0 0 1 0 1.41l-9.2 9.3" /><path d="M18 13.3l-6.3 -6.3" /></svg>,
    callout: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 9h.01" /><path d="M11 12h1v4h1" /><path d="M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-8l-4 4v-4h-2a2 2 0 0 1 -2 -2z" /></svg>,
    find: <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 10m-7 0a7 7 0 1 0 14 0a7 7 0 1 0 -14 0" /><path d="M21 21l-6 -6" /></svg>,
};

export const Toolbar: React.FC<ToolbarProps> = ({
    onBold,
    onItalic,
    onUnderline,
    onStrikethrough,
    onHeading,
    onFontSize,
    onFontFamily,
    onColor,
    onLink,
    onImage,
    onUndo,
    onRedo,
    onAlignLeft,
    onAlignCenter,
    onAlignRight,
    onBulletList,
    onOrderedList,
    onIndent,
    onOutdent,
    onBlockquote,
    onCodeBlock,
    onHorizontalRule,
    onHighlight,
    onClearFormatting,
    onChecklist,
    onCallout,
    onFind,
    findOpen = false,
    onInsertVariable,
    onTable,
    onShowTablePopover,
    showTablePopover,
    setShowTablePopover,
    tablePopoverRef,
    templates,
    onSelectTemplate,
    formatState,
    features,
    variables,
    className,
}) => {
    const [highlightedTextColor, setHighlightedTextColor] = React.useState("#000000");
    const [highlightColor, setHighlightColor] = React.useState<string>(DEFAULT_HIGHLIGHT_COLOR);
    const [showTemplateSelector, setShowTemplateSelector] = React.useState(false);
    const [showVariableSelector, setShowVariableSelector] = React.useState(false);
    const templateSelectorRef = React.useRef<HTMLDivElement>(null);
    const variableSelectorRef = React.useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (templateSelectorRef.current && !templateSelectorRef.current.contains(event.target as Node)) {
                setShowTemplateSelector(false);
            }
            if (variableSelectorRef.current && !variableSelectorRef.current.contains(event.target as Node)) {
                setShowVariableSelector(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    const showInline = features.bold || features.italic || features.underline || features.strikethrough;
    const showFonts = features.fontSize || features.fontFamily || features.headings;
    const showAlign = features.alignment;
    const showLists = features.lists || features.indent || features.checklist;
    const showInsert = features.color || features.highlight || features.clearFormatting || features.link || features.image || features.blockquote || features.codeBlock || features.horizontalRule || features.callout;
    const showHistory = features.undo;
    const showTable = features.table;
    const showTemplates = features.templates && templates.length > 0;
    const showVariables = features.variables && variables.length > 0;

    return (
        <div className={`wysiwyg-toolbar${className ? ` ${className}` : ""}`}>
            {showInline && (
                <div className="toolbar-group">
                    {features.bold && <button type="button" onClick={onBold} title="Bold" className={formatState.isBold ? "active" : ""}>{toolbarIcons.bold}</button>}
                    {features.italic && <button type="button" onClick={onItalic} title="Italic" className={formatState.isItalic ? "active" : ""}>{toolbarIcons.italic}</button>}
                    {features.underline && <button type="button" onClick={onUnderline} title="Underline" className={formatState.isUnderline ? "active" : ""}>{toolbarIcons.underline}</button>}
                    {features.strikethrough && <button type="button" onClick={onStrikethrough} title="Strikethrough">{toolbarIcons.strikethrough}</button>}
                </div>
            )}

            {showFonts && (
                <div className="toolbar-group">
                    {features.headings && (
                        <select onChange={(e) => onHeading(e.target.value)} data-testid="heading-select" title="Heading" defaultValue="p">
                            <option value="p">Paragraph</option>
                            <option value="h1">Heading 1</option>
                            <option value="h2">Heading 2</option>
                            <option value="h3">Heading 3</option>
                            <option value="h4">Heading 4</option>
                        </select>
                    )}
                    {features.fontSize && (
                        <select onChange={(e) => onFontSize(e.target.value)} data-testid="font-size-select" title="Font Size">
                            <option value="12px">12px</option>
                            <option value="14px">14px</option>
                            <option value="16px">16px</option>
                            <option value="18px">18px</option>
                            <option value="24px">24px</option>
                        </select>
                    )}
                    {features.fontFamily && (
                        <select onChange={(e) => onFontFamily(e.target.value)} data-testid="font-family-select" title="Font Family">
                            <option value="Arial">Arial</option>
                            <option value="Times New Roman">Times New Roman</option>
                            <option value="Helvetica">Helvetica</option>
                            <option value="Georgia">Georgia</option>
                            <option value="Verdana">Verdana</option>
                        </select>
                    )}
                </div>
            )}

            {showAlign && (
                <div className="toolbar-group">
                    <button type="button" onClick={onAlignLeft} title="Align Left" className={formatState.isAlignLeft ? "active" : ""}>{toolbarIcons.alignLeft}</button>
                    <button type="button" onClick={onAlignCenter} title="Align Center" className={formatState.isAlignCenter ? "active" : ""}>{toolbarIcons.alignCenter}</button>
                    <button type="button" onClick={onAlignRight} title="Align Right" className={formatState.isAlignRight ? "active" : ""}>{toolbarIcons.alignRight}</button>
                </div>
            )}

            {showLists && (
                <div className="toolbar-group">
                    {features.lists && (
                        <>
                            <button type="button" onClick={onBulletList} title="Bullet List" className={formatState.isBulletList ? "active" : ""}>{toolbarIcons.unorderedList}</button>
                            <button type="button" onClick={onOrderedList} title="Numbered List" className={formatState.isOrderedList ? "active" : ""}>{toolbarIcons.orderedList}</button>
                        </>
                    )}
                    {features.checklist && (
                        <button type="button" onClick={onChecklist} title="Checklist">{toolbarIcons.checklist}</button>
                    )}
                    {features.indent && (
                        <>
                            <button type="button" onClick={onIndent} title="Increase Indent">{toolbarIcons.indentIncrease}</button>
                            <button type="button" onClick={onOutdent} title="Decrease Indent">{toolbarIcons.indentDescrease}</button>
                        </>
                    )}
                </div>
            )}

            {showInsert && (
                <div className="toolbar-group">
                    {features.color && (
                        <div className="wysiwyg-color">
                            <button
                                type="button"
                                title="Apply text color"
                                onMouseDown={(event) => event.preventDefault()}
                                onClick={() => onColor(highlightedTextColor)}
                            >
                                A
                            </button>
                            <ColorPicker
                                value={highlightedTextColor}
                                title="Text Color"
                                testId="color-input"
                                onPreview={setHighlightedTextColor}
                                onCommit={(color) => {
                                    setHighlightedTextColor(color);
                                    onColor(color);
                                }}
                            />
                        </div>
                    )}
                    {features.highlight && (
                        <div className="wysiwyg-highlights">
                            <button
                                type="button"
                                title="Highlight"
                                className="wysiwyg-highlight"
                                style={{ borderBottomColor: highlightColor }}
                                onMouseDown={(event) => event.preventDefault()}
                                onClick={() => onHighlight(highlightColor)}
                            >
                                H
                            </button>
                            {HIGHLIGHT_COLORS.map((marker) => (
                                <button
                                    key={marker.id}
                                    type="button"
                                    title={`${marker.label} highlight`}
                                    className={`wysiwyg-highlight__swatch${highlightColor === marker.value ? " is-selected" : ""}`}
                                    style={{ background: marker.value }}
                                    onMouseDown={(event) => event.preventDefault()}
                                    onClick={() => {
                                        setHighlightColor(marker.value);
                                        onHighlight(marker.value);
                                    }}
                                />
                            ))}
                        </div>
                    )}
                    {features.clearFormatting && (
                        <button type="button" onClick={onClearFormatting} title="Clear formatting">{toolbarIcons.clear}</button>
                    )}
                    {features.link && <button type="button" onClick={onLink} title="Add Link">{toolbarIcons.link}</button>}
                    {features.image && <button type="button" onClick={onImage} title="Add Image">{toolbarIcons.image}</button>}
                    {features.blockquote && (
                        <button
                            type="button"
                            title="Blockquote"
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={onBlockquote}
                        >
                            {toolbarIcons.blockquote}
                        </button>
                    )}
                    {features.codeBlock && <button type="button" onClick={onCodeBlock} title="Code Block">{toolbarIcons.code}</button>}
                    {features.callout && (
                        <button
                            type="button"
                            title="Callout"
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={onCallout}
                        >
                            {toolbarIcons.callout}
                        </button>
                    )}
                    {features.horizontalRule && <button type="button" onClick={onHorizontalRule} title="Horizontal Rule">{toolbarIcons.hr}</button>}
                </div>
            )}

            {showHistory && (
                <div className="toolbar-group">
                    <button type="button" onClick={onUndo} title="Undo">{toolbarIcons.undo}</button>
                    <button type="button" onClick={onRedo} title="Redo">{toolbarIcons.redo}</button>
                    {features.findReplace && (
                        <button type="button" onClick={onFind} title="Find and replace" className={findOpen ? "active" : ""}>{toolbarIcons.find}</button>
                    )}
                </div>
            )}

            {showTable && (
                <div className="toolbar-group">
                    <button
                        type="button"
                        onClick={() => {
                            setShowTablePopover(!showTablePopover);
                            onShowTablePopover();
                        }}
                        title="Insert Table"
                    >
                        {toolbarIcons.table}
                    </button>
                    {showTablePopover && (
                        <TablePopover
                            ref={tablePopoverRef}
                            onSelect={(rows: number, columns: number, styles: TableStyles) => {
                                onTable(rows, columns, styles);
                                setShowTablePopover(false);
                            }}
                        />
                    )}
                </div>
            )}

            {showVariables && (
                <div className="toolbar-group">
                    <div className="template-selector" ref={variableSelectorRef}>
                        <button
                            type="button"
                            onClick={() => setShowVariableSelector(!showVariableSelector)}
                            title="Insert Variable"
                        >
                            {"{{ }}"}
                        </button>
                        {showVariableSelector && (
                            <select
                                className="template-dropdown"
                                size={Math.min(8, variables.length)}
                                onChange={(e) => {
                                    if (e.target.value) {
                                        onInsertVariable(e.target.value);
                                        setShowVariableSelector(false);
                                    }
                                }}
                                defaultValue=""
                            >
                                <option value="" disabled>Insert variable…</option>
                                {variables.map((variable) => (
                                    <option key={variable.path} value={variable.path} title={variable.description}>
                                        {variable.label}
                                    </option>
                                ))}
                            </select>
                        )}
                    </div>
                </div>
            )}

            {showTemplates && (
                <div className="toolbar-group">
                    <div className="template-selector" ref={templateSelectorRef}>
                        <button
                            type="button"
                            onClick={() => setShowTemplateSelector(!showTemplateSelector)}
                            title="Template"
                        >
                            Template
                        </button>
                        {showTemplateSelector && (
                            <select
                                className="template-dropdown"
                                size={5}
                                onChange={(e) => {
                                    const selectedTemplate = templates.find(template => template.name === e.target.value);
                                    if (selectedTemplate) {
                                        onSelectTemplate(selectedTemplate);
                                        setShowTemplateSelector(false);
                                    }
                                }}
                            >
                                {templates.map((template) => (
                                    <option key={template.name} value={template.name}>
                                        {template.name}
                                    </option>
                                ))}
                            </select>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};
