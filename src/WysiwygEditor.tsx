import React from "react";
import { DebugPanel } from "./components/DebugPanel";
import { Toolbar } from "./components/ExecCmdToolbar";
import { useFormatState } from "./hooks/useFormatState";
import "./styles.css";
import {
    EditorFeatures,
    resolveFeatures,
    VariableOption
} from "./types/EditorFeatures";
import { TableStyles } from "./types/TableStyles";
import { Template } from "./types/Template";
import { applyBindingsToElement, processBindings } from "./utils/bindings";
import { sanitizeHtml } from "./utils/sanitizeHtml";

export type { Template };
export type { EditorFeatures, VariableOption } from "./types/EditorFeatures";
export {
    DEFAULT_EDITOR_FEATURES,
    TICKET_EDITOR_FEATURES,
    CRM_EDITOR_FEATURES,
    KNOWLEDGE_BASE_EDITOR_FEATURES,
    NOTES_EDITOR_FEATURES
} from "./types/EditorFeatures";

export interface WysiwygEditorProps {
    content: string;
    setContent: (content: string) => void;
    bindings?: Record<string, unknown>;
    templates?: Template[];
    /** Merge-field options shown in the variables menu */
    variables?: VariableOption[];
    /** Toggle toolbar capabilities per product surface */
    features?: EditorFeatures;
    debug?: boolean;
    placeholder?: string;
    minHeight?: number | string;
    maxHeight?: number | string;
    readOnly?: boolean;
    disabled?: boolean;
    className?: string;
    toolbarClassName?: string;
    ariaLabel?: string;
    /** Use inside Cloudscape FormField / bordered containers */
    variant?: "default" | "borderless";
    onBlur?: () => void;
    onFocus?: () => void;
}

interface SelectionState {
    isCollapsed: boolean;
    start: number;
    end: number;
    length: number;
}

const getAbsoluteOffset = (
    root: HTMLElement,
    targetNode: Node,
    targetOffset: number
): number => {
    let absolute = 0;

    const walk = (node: Node): boolean => {
        if (node === targetNode) {
            absolute += targetOffset;
            return true;
        }

        if (node.nodeType === Node.TEXT_NODE) {
            absolute += node.textContent?.length || 0;
            return false;
        }

        if (node.nodeName === "BR") {
            absolute += 1;
            return false;
        }

        for (const child of Array.from(node.childNodes)) {
            if (walk(child)) {
                return true;
            }
        }
        return false;
    };

    walk(root);
    return absolute;
};

const toCssSize = (value?: number | string): string | undefined => {
    if (value === undefined) return undefined;
    return typeof value === "number" ? `${value}px` : value;
};

export const WysiwygEditor: React.FC<WysiwygEditorProps> = ({
    content,
    setContent,
    bindings = {},
    templates = [],
    variables = [],
    features,
    debug = false,
    placeholder,
    minHeight,
    maxHeight,
    readOnly = false,
    disabled = false,
    className,
    toolbarClassName,
    ariaLabel = "Rich text editor",
    variant = "default",
    onBlur,
    onFocus,
}) => {
    const resolvedFeatures = resolveFeatures(features);
    const [history, setHistory] = React.useState<string[]>([content]);
    const [historyIndex, setHistoryIndex] = React.useState(0);
    const [selectionState, setSelectionState] = React.useState<SelectionState | null>(null);
    const editorRef = React.useRef<HTMLDivElement>(null);
    const formatState = useFormatState(editorRef);
    const [storedSelection, setStoredSelection] = React.useState<Range | null>(null);
    const [showTablePopover, setShowTablePopover] = React.useState(false);
    const tablePopoverRef = React.useRef<HTMLDivElement>(null);
    const isInternalUpdate = React.useRef(false);
    const editable = !readOnly && !disabled;

    React.useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                editorRef.current &&
                !editorRef.current.contains(event.target as Node) &&
                tablePopoverRef.current &&
                !tablePopoverRef.current.contains(event.target as Node)
            ) {
                setShowTablePopover(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    const getCaretPosition = (): SelectionState | null => {
        const selection = document.getSelection();
        if (!selection || !selection.rangeCount || !editorRef.current) return null;

        const range = selection.getRangeAt(0);
        if (!editorRef.current.contains(range.commonAncestorContainer)) return null;

        const start = getAbsoluteOffset(editorRef.current, range.startContainer, range.startOffset);
        const end = getAbsoluteOffset(editorRef.current, range.endContainer, range.endOffset);

        return {
            isCollapsed: range.collapsed,
            start,
            end,
            length: end - start
        };
    };

    React.useEffect(() => {
        if (editorRef.current) {
            editorRef.current.innerHTML = processBindings(sanitizeHtml(content), bindings);
        }

        if (!debug) return undefined;

        const handleSelectionChange = () => {
            const next = getCaretPosition();
            if (next) setSelectionState(next);
        };
        document.addEventListener("selectionchange", handleSelectionChange);
        return () => {
            document.removeEventListener("selectionchange", handleSelectionChange);
        };
    }, []);

    React.useEffect(() => {
        if (!editorRef.current || isInternalUpdate.current) return;
        const processedContent = processBindings(sanitizeHtml(content), bindings);
        if (editorRef.current.innerHTML !== processedContent) {
            editorRef.current.innerHTML = processedContent;
        }
    }, [content, bindings]);

    React.useEffect(() => {
        if (!editorRef.current) return;
        applyBindingsToElement(editorRef.current, bindings);
        isInternalUpdate.current = true;
        setContent(editorRef.current.innerHTML);
        queueMicrotask(() => {
            isInternalUpdate.current = false;
        });
    }, [bindings, setContent]);

    const saveToHistory = (newContent: string) => {
        const newHistory = [...history.slice(0, historyIndex + 1), newContent];
        setHistory(newHistory);
        setHistoryIndex(newHistory.length - 1);
    };

    const publishContent = (newContent: string) => {
        isInternalUpdate.current = true;
        setContent(newContent);
        saveToHistory(newContent);
        queueMicrotask(() => {
            isInternalUpdate.current = false;
        });
    };

    const handleChange = (event: React.FormEvent<HTMLDivElement>) => {
        if (!editable) return;
        publishContent(event.currentTarget.innerHTML);
    };

    const handlePaste = (event: React.ClipboardEvent<HTMLDivElement>) => {
        if (!editable) return;
        event.preventDefault();
        const clipboard = event.clipboardData;
        let html = clipboard.getData("text/html");
        if (!html) {
            const text = clipboard.getData("text/plain");
            html = text
                .split(/\r\n|\r|\n/)
                .map((line) => (line.trim() ? `<p>${line}</p>` : "<p><br></p>"))
                .join("");
        }

        document.execCommand("insertHTML", false, sanitizeHtml(html));
        if (editorRef.current) {
            publishContent(editorRef.current.innerHTML);
        }
    };

    const execCommand = (command: string, value: string | boolean | number = false) => {
        if (!editorRef.current || !editable) return;

        editorRef.current.focus();

        try {
            if (["bold", "italic", "underline", "strikeThrough"].includes(command) && document.queryCommandState(command)) {
                document.execCommand(command, false, "");
            } else {
                document.execCommand(command, false, value.toString());
            }
            publishContent(editorRef.current.innerHTML);
            if (debug) {
                const next = getCaretPosition();
                if (next) setSelectionState(next);
            }
        } catch (e) {
            console.warn("execCommand failed:", e);
        }
    };

    const insertHtmlAtCaret = (html: string) => {
        if (!editorRef.current || !editable) return;
        editorRef.current.focus();
        document.execCommand("insertHTML", false, sanitizeHtml(html));
        publishContent(editorRef.current.innerHTML);
    };

    const handleBold = () => execCommand("bold");
    const handleItalic = () => execCommand("italic");
    const handleUnderline = () => execCommand("underline");
    const handleStrikethrough = () => execCommand("strikeThrough");

    const handleHeading = (level: string) => {
        execCommand("formatBlock", level === "p" ? "p" : level);
    };

    const handleFontSize = (size: string) => {
        const sizeNum = parseInt(size, 10);
        const fontSizeValue = Math.min(7, Math.max(1, Math.floor(sizeNum / 4)));
        execCommand("fontSize", fontSizeValue);
    };

    const handleColor = (color: string) => execCommand("foreColor", color);

    const handleLink = () => {
        const url = prompt("Enter URL:");
        if (!url) return;
        const safe = sanitizeHtml(`<a href="${url}">link</a>`);
        const match = safe.match(/href="([^"]*)"/);
        if (match?.[1]) execCommand("createLink", match[1]);
    };

    const handleImage = () => {
        const url = prompt("Enter image URL:");
        if (!url) return;
        const safe = sanitizeHtml(`<img src="${url}" alt="" />`);
        const match = safe.match(/src="([^"]*)"/);
        if (match?.[1]) execCommand("insertImage", match[1]);
    };

    const handleUndo = () => {
        if (historyIndex <= 0 || !editorRef.current) return;
        const previousContent = history[historyIndex - 1];
        setHistoryIndex(historyIndex - 1);
        editorRef.current.innerHTML = previousContent;
        isInternalUpdate.current = true;
        setContent(previousContent);
        queueMicrotask(() => {
            isInternalUpdate.current = false;
        });
    };

    const handleRedo = () => {
        if (historyIndex >= history.length - 1 || !editorRef.current) return;
        const nextContent = history[historyIndex + 1];
        setHistoryIndex(historyIndex + 1);
        editorRef.current.innerHTML = nextContent;
        isInternalUpdate.current = true;
        setContent(nextContent);
        queueMicrotask(() => {
            isInternalUpdate.current = false;
        });
    };

    const handleAlignLeft = () => execCommand("justifyLeft");
    const handleAlignCenter = () => execCommand("justifyCenter");
    const handleAlignRight = () => execCommand("justifyRight");
    const handleBulletList = () => execCommand("insertUnorderedList");
    const handleOrderedList = () => execCommand("insertOrderedList");
    const handleIndent = () => execCommand("indent");
    const handleOutdent = () => execCommand("outdent");
    const handleFontFamily = (font: string) => execCommand("fontName", font);
    const handleBlockquote = () => execCommand("formatBlock", "blockquote");
    const handleCodeBlock = () => insertHtmlAtCaret("<pre><code>code</code></pre>");
    const handleHorizontalRule = () => execCommand("insertHorizontalRule");

    const handleInsertVariable = (path: string) => {
        const safePath = path.replace(/[<>"']/g, "");
        const value = safePath.split(".").reduce<unknown>((acc, part) => {
            if (acc && typeof acc === "object" && part in (acc as Record<string, unknown>)) {
                return (acc as Record<string, unknown>)[part];
            }
            return undefined;
        }, bindings);
        const display = value !== undefined ? String(value) : `{{${safePath}}}`;
        insertHtmlAtCaret(
            `<span class="template-binding" data-binding="${safePath}">${display}</span>&nbsp;`
        );
    };

    const handleTemplate = (template: Template) => {
        if (!editorRef.current || !editable) return;
        const processedContent = processBindings(sanitizeHtml(template.content), bindings);
        editorRef.current.innerHTML = processedContent;
        publishContent(processedContent);
    };

    const handleTable = (rows: number, columns: number, styles: TableStyles) => {
        if (!editorRef.current || !storedSelection || !editable) return;

        const selection = window.getSelection();
        if (!selection) return;

        selection.removeAllRanges();
        selection.addRange(storedSelection);

        const borderColor = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(styles.borderColor)
            ? styles.borderColor
            : "#000000";
        const cellPadding = /^[\d.]+(?:px|em|rem|%)?$/.test(styles.cellPadding)
            ? styles.cellPadding
            : "8px";

        let tableHTML = `<table style="border-color: ${borderColor}; border-collapse: collapse;">`;
        for (let i = 0; i < rows; i++) {
            tableHTML += "<tr>";
            for (let j = 0; j < columns; j++) {
                tableHTML += `<td style="border: 1px solid ${borderColor}; padding: ${cellPadding};">&nbsp;</td>`;
            }
            tableHTML += "</tr>";
        }
        tableHTML += "</table>";

        const tempDiv = document.createElement("div");
        tempDiv.innerHTML = sanitizeHtml(tableHTML);
        const fragment = document.createDocumentFragment();
        let node: ChildNode | null;
        while ((node = tempDiv.firstChild)) {
            fragment.appendChild(node);
        }

        const lastChild = fragment.lastChild;
        storedSelection.deleteContents();
        storedSelection.insertNode(fragment);

        if (lastChild) {
            storedSelection.setStartAfter(lastChild);
            storedSelection.setEndAfter(lastChild);
            selection.removeAllRanges();
            selection.addRange(storedSelection);
        }

        publishContent(editorRef.current.innerHTML);
    };

    const containerClass = [
        "wysiwyg-container",
        variant === "borderless" ? "wysiwyg-container--borderless" : "",
        disabled ? "wysiwyg-container--disabled" : "",
        className || "",
    ].filter(Boolean).join(" ");

    const isEmpty = !content || content === "" || content === "<br>" || content === "<p><br></p>";

    return (
        <div className={containerClass} style={{ position: "relative" }}>
            {editable && (
                <Toolbar
                    onBold={handleBold}
                    onItalic={handleItalic}
                    onUnderline={handleUnderline}
                    onStrikethrough={handleStrikethrough}
                    onHeading={handleHeading}
                    onFontSize={handleFontSize}
                    onFontFamily={handleFontFamily}
                    onColor={handleColor}
                    onLink={handleLink}
                    onImage={handleImage}
                    onUndo={handleUndo}
                    onRedo={handleRedo}
                    onAlignLeft={handleAlignLeft}
                    onAlignCenter={handleAlignCenter}
                    onAlignRight={handleAlignRight}
                    onBulletList={handleBulletList}
                    onOrderedList={handleOrderedList}
                    onIndent={handleIndent}
                    onOutdent={handleOutdent}
                    onBlockquote={handleBlockquote}
                    onCodeBlock={handleCodeBlock}
                    onHorizontalRule={handleHorizontalRule}
                    onInsertVariable={handleInsertVariable}
                    onTable={handleTable}
                    onShowTablePopover={() => {
                        const selection = window.getSelection();
                        if (selection && selection.rangeCount > 0) {
                            setStoredSelection(selection.getRangeAt(0).cloneRange());
                        }
                        setShowTablePopover(true);
                    }}
                    showTablePopover={showTablePopover}
                    setShowTablePopover={setShowTablePopover}
                    tablePopoverRef={tablePopoverRef}
                    templates={templates}
                    onSelectTemplate={handleTemplate}
                    formatState={formatState}
                    features={resolvedFeatures}
                    variables={variables}
                    className={toolbarClassName}
                />
            )}
            <div
                ref={editorRef}
                className={`nodegeeks-react-wysiwyg-editor${placeholder && isEmpty ? " is-empty" : ""}`}
                contentEditable={editable}
                onInput={handleChange}
                onPaste={handlePaste}
                onBlur={onBlur}
                onFocus={onFocus}
                suppressContentEditableWarning={true}
                role="textbox"
                aria-label={ariaLabel}
                aria-multiline="true"
                aria-disabled={disabled || undefined}
                aria-readonly={readOnly || undefined}
                data-placeholder={placeholder}
                spellCheck
                style={{
                    minHeight: toCssSize(minHeight),
                    maxHeight: toCssSize(maxHeight),
                }}
            />
            {debug ? <DebugPanel selectionState={selectionState} /> : null}
        </div>
    );
};
