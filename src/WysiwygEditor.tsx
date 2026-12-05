import React from "react";
import { DebugPanel } from "./components/DebugPanel";
import { Toolbar } from "./components/ExecCmdToolbar";
import { useFormatState } from "./hooks/useFormatState";
import "./styles.css";
import { TableStyles } from "./types/TableStyles";
import { Template } from "./types/Template";
import { applyBindingsToElement, processBindings } from "./utils/bindings";
import { sanitizeHtml } from "./utils/sanitizeHtml";

export type { Template };

export interface WysiwygEditorProps {
    content: string;
    setContent: (content: string) => void;
    bindings?: Record<string, unknown>;
    templates?: Template[];
    debug?: boolean;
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

export const WysiwygEditor: React.FC<WysiwygEditorProps> = ({
    content,
    setContent,
    bindings = {},
    templates = [],
    debug = false
}) => {
    const [history, setHistory] = React.useState<string[]>([content]);
    const [historyIndex, setHistoryIndex] = React.useState(0);
    const [selectionState, setSelectionState] = React.useState<SelectionState | null>(null);
    const editorRef = React.useRef<HTMLDivElement>(null);
    const formatState = useFormatState(editorRef);
    const [storedSelection, setStoredSelection] = React.useState<Range | null>(null);
    const [showTablePopover, setShowTablePopover] = React.useState(false);
    const tablePopoverRef = React.useRef<HTMLDivElement>(null);
    const isInternalUpdate = React.useRef(false);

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

    // Seed editor HTML on mount only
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
        // Mount-only seed; later content sync is handled below.
    }, []);

    // Sync when parent content changes (skip echo from our own publishes)
    React.useEffect(() => {
        if (!editorRef.current || isInternalUpdate.current) return;
        const processedContent = processBindings(sanitizeHtml(content), bindings);
        if (editorRef.current.innerHTML !== processedContent) {
            editorRef.current.innerHTML = processedContent;
        }
    }, [content, bindings]);

    // Live-update binding values in place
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
        publishContent(event.currentTarget.innerHTML);
    };

    const handlePaste = (event: React.ClipboardEvent<HTMLDivElement>) => {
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
        if (!editorRef.current) return;

        editorRef.current.focus();

        try {
            // Do not manually restore selection after formatting — restoring
            // pre-mutation character offsets causes the caret jump in #6.
            if (["bold", "italic", "underline"].includes(command) && document.queryCommandState(command)) {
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

    const handleBold = () => execCommand("bold");
    const handleItalic = () => execCommand("italic");
    const handleUnderline = () => execCommand("underline");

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

    const handleTemplate = (template: Template) => {
        if (!editorRef.current) return;
        const processedContent = processBindings(sanitizeHtml(template.content), bindings);
        editorRef.current.innerHTML = processedContent;
        publishContent(processedContent);
    };

    const handleTable = (rows: number, columns: number, styles: TableStyles) => {
        if (!editorRef.current || !storedSelection) return;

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

    return (
        <div className="wysiwyg-container" style={{ position: "relative" }}>
            <Toolbar
                onBold={handleBold}
                onItalic={handleItalic}
                onUnderline={handleUnderline}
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
            />
            <div
                ref={editorRef}
                className="nodegeeks-react-wysiwyg-editor"
                contentEditable
                onInput={handleChange}
                onPaste={handlePaste}
                suppressContentEditableWarning={true}
                role="textbox"
                aria-label="Rich text editor"
                aria-multiline="true"
                spellCheck
            />
            {debug ? <DebugPanel selectionState={selectionState} /> : null}
        </div>
    );
};
