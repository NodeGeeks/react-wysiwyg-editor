import React from "react";
import { CalloutTypeSelect } from "./components/CalloutTypeSelect";
import { CodeBlockLanguageSelect } from "./components/CodeBlockLanguageSelect";
import { DebugPanel } from "./components/DebugPanel";
import { Toolbar } from "./components/ExecCmdToolbar";
import { FindReplaceBar } from "./components/FindReplaceBar";
import { ImagePopover } from "./components/ImagePopover";
import { LinkPopover } from "./components/LinkPopover";
import { OutlinePanel } from "./components/OutlinePanel";
import { SlashMenu } from "./components/SlashMenu";
import { TableEditBar } from "./components/TableEditBar";
import { useFormatState } from "./hooks/useFormatState";
import "./styles.css";
import {
    EditorFeatures,
    MentionOption,
    resolveFeatures,
    VariableOption
} from "./types/EditorFeatures";
import { TableStyles } from "./types/TableStyles";
import { Template } from "./types/Template";
import {
    applyShortcut,
    CALLOUT_CLASS,
    CalloutType,
    calloutHtml,
    checklistHtml,
    checklistItemFromClick,
    chipBeforeCaret,
    editTable,
    filterSlashItems,
    findTableCell,
    insertCodeFence,
    isCodeFencePrefix,
    matchTypingShortcut,
    mentionChipHtml,
    mentionQuery,
    normalizeChecklist,
    removeChipBeforeCaret,
    slashItems,
    slashQuery,
    TableAction,
    toggleChecklistItem,
} from "./utils/blocks";
import { bindingChipHtml, applyBindingsToElement, processBindings } from "./utils/bindings";
import { collectOutline, countDocument, DocumentStats, focusOutlineItem, OutlineItem } from "./utils/documentStats";
import { deleteMarkerBeforeCaret, findTextBlock, getTextBeforeCaret, positionInContainer, wrapLooseCaretBlock } from "./utils/editorDom";
import { ReviewBar } from "./components/ReviewBar";
import {
    CollaborationAdapter,
    CommentAdapter,
    TrackChangesAdapter,
} from "./types/collaboration";
import { createCommentId, findCommentMark, wrapSelectionAsComment } from "./utils/comments";
import { findTextMatches, replaceAllMatches, replaceMatch, selectMatch, TextMatch } from "./utils/findReplace";
import { UploadTarget } from "./types/upload";
import { exitBlockquote, extendBlockquote, toggleBlockquote, unwrapBlockquoteOnBackspace } from "./utils/blockquote";
import { toggleHighlight } from "./utils/highlight";
import { looksLikeMarkdown, markdownToHtml } from "./utils/markdown";
import { filesFromList, htmlCarriesDocument, uploadAccept, uploadFile } from "./utils/uploadFile";
import { normalizePastedHtml } from "./utils/pasteHtml";
import { rectAtOffset } from "./utils/presence";
import {
    acceptChange,
    findChange,
    insertTrackedCharacter,
    readChange,
    rejectChange,
    trackBackwardDelete,
    trackForwardDelete,
} from "./utils/trackChanges";
import {
    applyCodeBlockLanguage,
    CODE_BLOCK_CLASS,
    createCodeBlockElement,
    findCodeBlock,
    getCodeBlockLanguage,
    highlightAllCodeBlocks,
    placeCaretInCodeBlock,
    rehighlightActiveCodeBlock
} from "./utils/codeHighlight";
import { sanitizeHtml } from "./utils/sanitizeHtml";

export type { Template };
export type { EditorFeatures, MentionOption, VariableOption } from "./types/EditorFeatures";
export type {
    CollaborationAdapter,
    CollaboratorPresence,
    CommentAdapter,
    CommentDraft,
    CommentMessage,
    CommentReply,
    CommentThread,
    EditorUser,
    PresenceSnapshot,
    TrackChangesAdapter,
    TrackedChange,
} from "./types/collaboration";
export type { UploadEndpoint, UploadTarget } from "./types/upload";
export type { CodeLanguage } from "./utils/codeLanguages";
export {
    DEFAULT_EDITOR_FEATURES,
    TICKET_EDITOR_FEATURES,
    CRM_EDITOR_FEATURES,
    KNOWLEDGE_BASE_EDITOR_FEATURES,
    NOTES_EDITOR_FEATURES
} from "./types/EditorFeatures";
export { CODE_LANGUAGES, DEFAULT_CODE_LANGUAGE } from "./utils/codeLanguages";

export interface WysiwygEditorProps {
    content: string;
    setContent: (content: string) => void;
    bindings?: Record<string, unknown>;
    templates?: Template[];
    /** Merge-field options shown in the variables menu */
    variables?: VariableOption[];
    /** People, tickets, and articles offered from an @ mention */
    mentions?: MentionOption[];
    /** Soft word limit. The count turns red after this many words. */
    wordLimit?: number;
    /** Host-owned comment threads. The editor stores only the anchor id in the HTML. */
    comments?: CommentAdapter;
    /** Suggestion mode. Insertions and deletions stay in the HTML the host already saves. */
    trackChanges?: TrackChangesAdapter;
    /**
     * Live editing hook. The host broadcasts `onDocument` and paints other people
     * by passing `peers`. Applying a remote document means setting `content`.
     */
    collaboration?: CollaborationAdapter;
    /**
     * Where dropped, pasted, and chosen files are sent.
     * Pass your endpoint URL, `{ endpoint, field, headers }`, or a function that returns the public URL.
     */
    upload?: UploadTarget;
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
    mentions = [],
    wordLimit,
    comments,
    trackChanges,
    collaboration,
    upload,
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
    const [codeBlocks, setCodeBlocks] = React.useState<Array<{
        id: string;
        language: string;
        top: number;
        left: number;
    }>>([]);
    const [callouts, setCallouts] = React.useState<Array<{
        id: string;
        type: string;
        top: number;
        left: number;
    }>>([]);
    const [slash, setSlash] = React.useState<{ top: number; left: number; query: string; active: number } | null>(null);
    const [mention, setMention] = React.useState<{ top: number; left: number; query: string; active: number } | null>(null);
    const [linkUi, setLinkUi] = React.useState<{ mode: "edit" | "create"; href: string; top: number; left: number } | null>(null);
    const [imageUi, setImageUi] = React.useState<{ mode: "edit" | "create"; src: string; alt: string; width: string; top: number; left: number } | null>(null);
    const [tableUi, setTableUi] = React.useState<{ top: number; left: number } | null>(null);
    const [outline, setOutline] = React.useState<OutlineItem[]>([]);
    const [stats, setStats] = React.useState<DocumentStats>({ words: 0, characters: 0 });
    const [findOpen, setFindOpen] = React.useState(false);
    const [findQuery, setFindQuery] = React.useState("");
    const [findReplacement, setFindReplacement] = React.useState("");
    const [findIndex, setFindIndex] = React.useState(0);
    const [findCount, setFindCount] = React.useState(0);
    const [canComment, setCanComment] = React.useState(false);
    const [activeCommentId, setActiveCommentId] = React.useState<string | null>(null);
    const [activeChangeId, setActiveChangeId] = React.useState<string | null>(null);
    const [remoteCarets, setRemoteCarets] = React.useState<Array<{ id: string; name: string; color: string; top: number; left: number }>>([]);
    const [uploading, setUploading] = React.useState(false);
    const [uploadError, setUploadError] = React.useState<string | null>(null);
    const lastPresenceRef = React.useRef<{ offset: number; length: number } | null>(null);
    const pastePlainRef = React.useRef(false);
    const commentRangeRef = React.useRef<Range | null>(null);
    const tablePopoverRef = React.useRef<HTMLDivElement>(null);
    const linkTargetRef = React.useRef<HTMLAnchorElement | null>(null);
    const imageTargetRef = React.useRef<HTMLImageElement | null>(null);
    const tableCellRef = React.useRef<HTMLTableCellElement | null>(null);
    const savedRangeRef = React.useRef<Range | null>(null);
    const findMatchesRef = React.useRef<TextMatch[]>([]);
    const slashItemsRef = React.useRef<ReturnType<typeof filterSlashItems>>([]);
    const mentionItemsRef = React.useRef<MentionOption[]>([]);
    const syncRef = React.useRef<(() => void) | null>(null);
    const containerRef = React.useRef<HTMLDivElement>(null);
    const isInternalUpdate = React.useRef(false);
    const highlightTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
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

    const syncCodeBlockPickers = React.useCallback(() => {
        if (!editorRef.current || !containerRef.current || !resolvedFeatures.codeBlock) {
            setCodeBlocks([]);
            return;
        }

        const containerRect = containerRef.current.getBoundingClientRect();
        const pres = Array.from(
            editorRef.current.querySelectorAll<HTMLPreElement>(`pre.${CODE_BLOCK_CLASS}, pre[data-language]`)
        );

        const next = pres.map((pre, index) => {
            pre.classList.add(CODE_BLOCK_CLASS);
            if (!pre.dataset.codeId) {
                pre.dataset.codeId = `code-${index}-${Math.random().toString(36).slice(2, 7)}`;
            }
            const preRect = pre.getBoundingClientRect();
            return {
                id: pre.dataset.codeId,
                language: getCodeBlockLanguage(pre),
                top: preRect.top - containerRect.top + containerRef.current!.scrollTop + 6,
                left: preRect.left - containerRect.left + containerRef.current!.scrollLeft + 8,
            };
        });

        setCodeBlocks((previous) => {
            if (
                previous.length === next.length &&
                previous.every((item, index) =>
                    item.id === next[index].id &&
                    item.language === next[index].language &&
                    Math.abs(item.top - next[index].top) < 1 &&
                    Math.abs(item.left - next[index].left) < 1
                )
            ) {
                return previous;
            }
            return next;
        });
    }, [editable, resolvedFeatures.codeBlock]);

    React.useEffect(() => {
        if (editorRef.current) {
            editorRef.current.innerHTML = processBindings(sanitizeHtml(content), bindings);
            highlightAllCodeBlocks(editorRef.current);
        }

        const handleSelectionChange = () => {
            if (debug) {
                const next = getCaretPosition();
                if (next) setSelectionState(next);
            }
            syncRef.current?.();
        };
        document.addEventListener("selectionchange", handleSelectionChange);
        const editor = editorRef.current;
        const sync = () => syncRef.current?.();
        editor?.addEventListener("scroll", sync);
        window.addEventListener("resize", sync);
        requestAnimationFrame(sync);
        return () => {
            document.removeEventListener("selectionchange", handleSelectionChange);
            editor?.removeEventListener("scroll", sync);
            window.removeEventListener("resize", sync);
        };
    }, []);

    React.useEffect(() => {
        if (!editorRef.current || isInternalUpdate.current) return;
        const processedContent = processBindings(sanitizeHtml(content), bindings);
        if (editorRef.current.innerHTML !== processedContent) {
            editorRef.current.innerHTML = processedContent;
            highlightAllCodeBlocks(editorRef.current);
            requestAnimationFrame(syncCodeBlockPickers);
        }
    }, [content, bindings, syncCodeBlockPickers]);

    React.useEffect(() => {
        applyBindingsToElement(editorRef.current as HTMLDivElement, bindings);
        isInternalUpdate.current = true;
        setContent((editorRef.current as HTMLDivElement).innerHTML);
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
        collaboration?.onDocument?.(newContent);
    };

    const handleChange = (event: React.FormEvent<HTMLDivElement>) => {
        if (!editable) return;
        normalizeChecklist(event.currentTarget);
        publishContent(event.currentTarget.innerHTML);

        const selection = window.getSelection();
        const pre = selection ? findCodeBlock(selection.anchorNode, editorRef.current) : null;
        if (pre) {
            if (highlightTimer.current) clearTimeout(highlightTimer.current);
            highlightTimer.current = setTimeout(() => {
                rehighlightActiveCodeBlock(pre);
                syncRef.current?.();
            }, 250);
        } else {
            syncRef.current?.();
        }
    };

    const handlePaste = (event: React.ClipboardEvent<HTMLDivElement>) => {
        if (!editable) return;
        event.preventDefault();
        const clipboard = event.clipboardData;
        const selection = window.getSelection();
        const inCode = selection ? findCodeBlock(selection.anchorNode, editorRef.current) : null;

        if (inCode) {
            const text = clipboard.getData("text/plain");
            document.execCommand("insertText", false, text);
            rehighlightActiveCodeBlock(inCode);
            if (editorRef.current) publishContent(editorRef.current.innerHTML);
            return;
        }

        if (upload) {
            const files = filesFromList(clipboard.files);
            if (files.length > 0 && !htmlCarriesDocument(clipboard.getData("text/html"))) {
                void insertUploadedFiles(files);
                return;
            }
        }

        const plainPaste = pastePlainRef.current;
        pastePlainRef.current = false;
        let html = plainPaste ? "" : clipboard.getData("text/html");
        if (!html) {
            const text = clipboard.getData("text/plain");
            html = looksLikeMarkdown(text)
                ? markdownToHtml(text)
                : text
                    .split(/\r\n|\r|\n/)
                    .map((line) => (line.trim() ? `<p>${line}</p>` : "<p><br></p>"))
                    .join("");
        } else {
            html = normalizePastedHtml(html);
        }

        document.execCommand("insertHTML", false, sanitizeHtml(html));
        if (editorRef.current) {
            highlightAllCodeBlocks(editorRef.current);
            publishContent(editorRef.current.innerHTML);
        }
    };

    const rememberRange = () => {
        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0) {
            savedRangeRef.current = selection.getRangeAt(0).cloneRange();
        }
    };

    const restoreRange = () => {
        const selection = window.getSelection();
        if (!selection || !savedRangeRef.current) return;
        selection.removeAllRanges();
        selection.addRange(savedRangeRef.current);
    };

    const safeUrl = (url: string): string | null => {
        const safe = sanitizeHtml(`<a href="${url.replace(/"/g, "")}">x</a>`);
        return safe.match(/href="([^"]*)"/)?.[1] || null;
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
        if ((event.metaKey || event.ctrlKey) && event.shiftKey && event.key.toLowerCase() === "v") {
            pastePlainRef.current = true;
        } else if (event.key !== "Shift" && event.key !== "Control" && event.key !== "Meta") {
            pastePlainRef.current = false;
        }
        if (!editable || !editorRef.current) return;
        const editor = editorRef.current;
        const quoteKey = (): boolean => {
            const plain = !event.metaKey && !event.ctrlKey && !event.altKey;
            if (!plain) return false;
            if (event.key === "Enter") {
                const handled = event.shiftKey ? extendBlockquote(editor) : exitBlockquote(editor);
                if (!handled) return false;
                event.preventDefault();
                publishContent(editor.innerHTML);
                return true;
            }
            if (event.key === "Backspace" && !event.shiftKey && unwrapBlockquoteOnBackspace(editor)) {
                event.preventDefault();
                publishContent(editor.innerHTML);
                return true;
            }
            return false;
        };
        const selection = window.getSelection();
        const pre = selection ? findCodeBlock(selection.anchorNode, editor) : null;

        if (pre) {
            if (quoteKey()) return;
            if (event.key === "Enter") {
                event.preventDefault();
                document.execCommand("insertText", false, "\n");
                rehighlightActiveCodeBlock(pre);
                publishContent(editorRef.current.innerHTML);
            }
            if (event.key === "Tab") {
                event.preventDefault();
                document.execCommand("insertText", false, "  ");
                rehighlightActiveCodeBlock(pre);
                publishContent(editorRef.current.innerHTML);
            }
            return;
        }

        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "f" && resolvedFeatures.findReplace) {
            event.preventDefault();
            setFindOpen(true);
            return;
        }

        if ((event.metaKey || event.ctrlKey) && event.key === "\\" && resolvedFeatures.clearFormatting) {
            event.preventDefault();
            execCommand("removeFormat");
            return;
        }

        if (event.key === "Backspace" && chipBeforeCaret()) {
            event.preventDefault();
            removeChipBeforeCaret();
            publishContent(editorRef.current.innerHTML);
            return;
        }

        const menu = slash ? slashItemsRef.current : mention ? mentionItemsRef.current : null;
        if (menu && (slash || mention)) {
            const length = menu.length;
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                const delta = event.key === "ArrowDown" ? 1 : -1;
                if (slash) {
                    setSlash({ ...slash, active: (slash.active + delta + length) % Math.max(length, 1) });
                } else if (mention) {
                    setMention({ ...mention, active: (mention.active + delta + length) % Math.max(length, 1) });
                }
                return;
            }
            if (event.key === "Escape") {
                event.preventDefault();
                setSlash(null);
                setMention(null);
                return;
            }
            if (event.key === "Enter" && length > 0) {
                event.preventDefault();
                if (slash) runSlashCommand(slashItemsRef.current[slash.active]?.id);
                else insertMention(mentionItemsRef.current[mention?.active || 0]);
                return;
            }
        }

        if (quoteKey()) return;

        const before = resolvedFeatures.shortcuts ? getTextBeforeCaret(editorRef.current) : null;
        if (before && event.key === "`" && isCodeFencePrefix(before.text) && resolvedFeatures.codeBlock) {
            event.preventDefault();
            insertCodeFence(editorRef.current);
            publishContent(editorRef.current.innerHTML);
            requestAnimationFrame(() => syncRef.current?.());
            return;
        }

        if (before && event.key === " " && !event.metaKey && !event.ctrlKey && !event.altKey) {
            const shortcut = matchTypingShortcut(before.text);
            const allowed = shortcut && (
                (shortcut.action.type === "heading" && resolvedFeatures.headings)
                || ((shortcut.action.type === "bullet" || shortcut.action.type === "ordered") && resolvedFeatures.lists)
                || (shortcut.action.type === "checklist" && resolvedFeatures.checklist)
                || (shortcut.action.type === "quote" && resolvedFeatures.blockquote)
            );
            if (shortcut && allowed) {
                event.preventDefault();
                applyShortcut(shortcut.action, shortcut.marker);
                normalizeChecklist(editorRef.current);
                publishContent(editorRef.current.innerHTML);
                return;
            }
        }

        if (trackChanges?.enabled && !event.metaKey && !event.ctrlKey && !event.altKey) {
            const editor = editorRef.current;
            const user = trackChanges.currentUser;
            if (event.key === "Backspace") {
                event.preventDefault();
                if (trackBackwardDelete(editor, user)) publishContent(editor.innerHTML);
                return;
            }
            if (event.key === "Delete") {
                event.preventDefault();
                if (trackForwardDelete(editor, user)) publishContent(editor.innerHTML);
                return;
            }
            if (event.key.length === 1) {
                event.preventDefault();
                insertTrackedCharacter(event.key, user);
                publishContent(editor.innerHTML);
            }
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
        if (editorRef.current) wrapLooseCaretBlock(editorRef.current);
        execCommand("formatBlock", level === "p" ? "p" : level);
    };

    const handleFontSize = (size: string) => {
        const sizeNum = parseInt(size, 10);
        const fontSizeValue = Math.min(7, Math.max(1, Math.floor(sizeNum / 4)));
        execCommand("fontSize", fontSizeValue);
    };

    const handleColor = (color: string) => execCommand("foreColor", color);
    const handleHighlight = (color: string) => {
        if (!editorRef.current || !editable) return;
        editorRef.current.focus();
        toggleHighlight(editorRef.current, color);
        publishContent(editorRef.current.innerHTML);
    };
    const handleClearFormatting = () => execCommand("removeFormat");

    const placeSavedCaret = () => {
        editorRef.current?.focus();
        restoreRange();
    };

    const handleLink = () => {
        rememberRange();
        const selection = window.getSelection();
        const anchor = selection?.anchorNode || null;
        const existing = anchor ? (anchor instanceof Element ? anchor.closest("a") : anchor.parentElement?.closest("a")) : null;
        if (existing instanceof HTMLAnchorElement) {
            linkTargetRef.current = existing;
            return;
        }
        const rect = selection && selection.rangeCount > 0
            ? selection.getRangeAt(0).getBoundingClientRect()
            : (editorRef.current as HTMLDivElement).getBoundingClientRect();
        const pos = positionInContainer(containerRef.current as HTMLDivElement, rect);
        linkTargetRef.current = null;
        setLinkUi({ mode: "create", href: "https://", ...pos });
    };

    const applyLink = (href: string) => {
        const safe = safeUrl(href);
        if (!safe || !editorRef.current) return;
        if (linkUi?.mode === "edit" && linkTargetRef.current) {
            linkTargetRef.current.setAttribute("href", safe);
        } else {
            placeSavedCaret();
            const selection = window.getSelection();
            const collapsed = !selection || selection.isCollapsed;
            if (collapsed) {
                document.execCommand("insertHTML", false, sanitizeHtml(`<a href="${safe}">${safe}</a>`));
            } else {
                document.execCommand("createLink", false, safe);
            }
        }
        setLinkUi(null);
        publishContent(editorRef.current.innerHTML);
    };

    const removeLink = () => {
        const link = linkTargetRef.current as HTMLAnchorElement;
        const text = document.createTextNode(link.textContent || "");
        link.replaceWith(text);
        setLinkUi(null);
        publishContent((editorRef.current as HTMLDivElement).innerHTML);
    };

    const handleImage = () => {
        rememberRange();
        const rect = (editorRef.current as HTMLDivElement).getBoundingClientRect();
        const pos = positionInContainer(containerRef.current as HTMLDivElement, rect);
        imageTargetRef.current = null;
        setImageUi({ mode: "create", src: "", alt: "", width: "", ...pos });
    };

    const insertUploadedFiles = async (files: File[]) => {
        rememberRange();
        setUploading(true);
        setUploadError(null);
        try {
            for (const file of files) {
                const url = await uploadFile(upload as UploadTarget, file);
                const name = file.name.replace(/[<>"]/g, "");
                const quotedUrl = url.replace(/"/g, "");
                const markup = file.type.startsWith("image/")
                    ? `<img src="${quotedUrl}" alt="${name}" />`
                    : `<a href="${quotedUrl}">${name}</a>`;
                const html = sanitizeHtml(markup);
                const safeLink = sanitizeHtml(`<a href="${quotedUrl}">${name || "file"}</a>`);
                if (!html.trim() || !safeLink.includes("href=")) {
                    throw new Error("Upload returned a URL the editor cannot use");
                }
                placeSavedCaret();
                document.execCommand("insertHTML", false, html);
                rememberRange();
            }
            publishContent((editorRef.current as HTMLDivElement).innerHTML);
            setImageUi(null);
        } catch (error) {
            setUploadError(error instanceof Error ? error.message : "Upload failed");
        } finally {
            setUploading(false);
        }
    };

    const applyImage = (next: { src: string; alt: string; width: string }) => {
        if (imageUi?.mode === "edit" && imageTargetRef.current) {
            imageTargetRef.current.alt = next.alt;
            if (next.width) imageTargetRef.current.setAttribute("width", next.width);
            else imageTargetRef.current.removeAttribute("width");
        } else if (next.src) {
            placeSavedCaret();
            const width = next.width ? ` width="${next.width.replace(/[^\d]/g, "")}"` : "";
            const html = sanitizeHtml(`<img src="${next.src.replace(/"/g, "")}" alt="${next.alt.replace(/"/g, "")}"${width} />`);
            if (/<img\b[^>]*\ssrc="/i.test(html)) document.execCommand("insertHTML", false, html);
        }
        setImageUi(null);
        publishContent((editorRef.current as HTMLDivElement).innerHTML);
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

    const handleAlign = (align: "left" | "center" | "right") => {
        if (!editorRef.current || !editable) return;
        editorRef.current.focus();
        wrapLooseCaretBlock(editorRef.current);
        const anchor = window.getSelection()?.anchorNode || null;
        const block = findTextBlock(anchor, editorRef.current);
        if (block) block.style.textAlign = align;
        else execCommand(align === "left" ? "justifyLeft" : align === "center" ? "justifyCenter" : "justifyRight");
        publishContent(editorRef.current.innerHTML);
    };
    const handleAlignLeft = () => handleAlign("left");
    const handleAlignCenter = () => handleAlign("center");
    const handleAlignRight = () => handleAlign("right");
    const handleBulletList = () => execCommand("insertUnorderedList");
    const handleOrderedList = () => execCommand("insertOrderedList");
    const handleIndent = () => execCommand("indent");
    const handleOutdent = () => execCommand("outdent");
    const handleFontFamily = (font: string) => execCommand("fontName", font);
    const handleBlockquote = () => {
        if (!editorRef.current || !editable) return;
        toggleBlockquote(editorRef.current);
        publishContent(editorRef.current.innerHTML);
    };
    const handleCodeBlock = () => {
        if (!editorRef.current || !editable) return;
        editorRef.current.focus();

        const pre = createCodeBlockElement("plaintext", "\n");
        const selection = window.getSelection();
        const anchor = selection && selection.rangeCount > 0 ? selection.anchorNode : null;

        if (anchor && editorRef.current.contains(anchor)) {
            let block: Node = anchor.nodeType === Node.TEXT_NODE ? (anchor.parentNode as Node) : anchor;
            while (block.parentNode && block.parentNode !== editorRef.current) {
                block = block.parentNode;
            }
            if (block.parentNode === editorRef.current) {
                block.parentNode.insertBefore(pre, block.nextSibling);
            } else {
                editorRef.current.appendChild(pre);
            }
        } else {
            editorRef.current.appendChild(pre);
        }

        placeCaretInCodeBlock(pre);
        publishContent(editorRef.current.innerHTML);
        requestAnimationFrame(syncCodeBlockPickers);
    };
    const handleHorizontalRule = () => execCommand("insertHorizontalRule");

    const handleCodeLanguageChange = (codeId: string, language: string) => {
        if (!editorRef.current || !editable) return;
        const pre = editorRef.current.querySelector<HTMLPreElement>(`pre[data-code-id="${codeId}"]`);
        if (!pre) return;
        applyCodeBlockLanguage(pre, language);
        publishContent(editorRef.current.innerHTML);
        requestAnimationFrame(syncCodeBlockPickers);
    };

    const handleInsertVariable = (path: string) => {
        const safePath = path.replace(/[<>"']/g, "");
        const value = safePath.split(".").reduce<unknown>((acc, part) => {
            if (acc && typeof acc === "object" && part in (acc as Record<string, unknown>)) {
                return (acc as Record<string, unknown>)[part];
            }
            return undefined;
        }, bindings);
        const display = value !== undefined ? String(value) : `{{${safePath}}}`;
        insertHtmlAtCaret(`${bindingChipHtml(safePath, display)}&nbsp;`);
    };

    const handleChecklist = () => insertHtmlAtCaret(checklistHtml());

    const handleCallout = (type: CalloutType = "note") => {
        const editor = editorRef.current;
        if (!editor || !editable) return;
        const anchor = window.getSelection()?.anchorNode || null;
        const host = anchor instanceof Element ? anchor : anchor?.parentElement;
        const code = findCodeBlock(anchor, editor);
        const current = host?.closest(`.${CALLOUT_CLASS}`);
        const reference = code && editor.contains(code)
            ? code
            : current && editor.contains(current)
                ? current
                : null;
        if (reference) {
            const holder = document.createElement("div");
            holder.innerHTML = sanitizeHtml(calloutHtml(type));
            const next = holder.firstElementChild;
            if (next) {
                reference.after(next);
                const paragraph = next.querySelector("p");
                if (paragraph) {
                    const range = document.createRange();
                    range.selectNodeContents(paragraph);
                    range.collapse(true);
                    const selection = window.getSelection();
                    selection?.removeAllRanges();
                    selection?.addRange(range);
                }
                publishContent(editor.innerHTML);
                requestAnimationFrame(() => syncRef.current?.());
                return;
            }
        }
        insertHtmlAtCaret(calloutHtml(type));
        requestAnimationFrame(() => syncRef.current?.());
    };

    const runSlashCommand = (id?: string) => {
        const query = slash?.query || "";
        deleteMarkerBeforeCaret(`/${query}`);
        setSlash(null);
        if (id === "h1" || id === "h2" || id === "h3") {
            wrapLooseCaretBlock(editorRef.current as HTMLDivElement);
            execCommand("formatBlock", id);
        }
        else if (id === "bullet") execCommand("insertUnorderedList");
        else if (id === "numbered") execCommand("insertOrderedList");
        else if (id === "checklist") handleChecklist();
        else if (id === "quote") {
            toggleBlockquote(editorRef.current as HTMLDivElement);
            publishContent((editorRef.current as HTMLDivElement).innerHTML);
        }
        else if (id === "code") handleCodeBlock();
        else if (id === "table") {
            insertHtmlAtCaret("<table><tr><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr><tr><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr><tr><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr></table>");
        }
        else if (id === "note" || id === "warning" || id === "tip") handleCallout(id);
        else if (id === "divider") execCommand("insertHorizontalRule");
        else if (id === "image") handleImage();
        else if (id === "variable" && variables[0]) handleInsertVariable(variables[0].path);
    };

    const insertMention = (option?: MentionOption) => {
        deleteMarkerBeforeCaret(`@${mention?.query || ""}`);
        setMention(null);
        insertHtmlAtCaret(`${mentionChipHtml((option as MentionOption).id, (option as MentionOption).label, (option as MentionOption).kind || "person")}&nbsp;`);
    };

    const handleTableAction = (action: TableAction) => {
        const cell = tableCellRef.current as HTMLTableCellElement;
        editTable(cell, action);
        publishContent((editorRef.current as HTMLDivElement).innerHTML);
        requestAnimationFrame(() => syncRef.current?.());
    };

    const handleCalloutType = (calloutId: string, type: CalloutType) => {
        const node = editorRef.current?.querySelector<HTMLElement>(`[data-callout-id="${calloutId}"]`);
        if (!node || !editorRef.current) return;
        node.dataset.callout = type;
        publishContent((editorRef.current as HTMLDivElement).innerHTML);
        requestAnimationFrame(() => syncRef.current?.());
    };

    const selectFindMatch = (matches: TextMatch[], index: number) => {
        if (matches.length === 0) return;
        const next = ((index % matches.length) + matches.length) % matches.length;
        setFindIndex(next);
        selectMatch(matches[next]);
    };

    const refreshFindMatches = (query: string, index = 0) => {
        const matches = findTextMatches(editorRef.current as HTMLDivElement, query);
        findMatchesRef.current = matches;
        setFindCount(matches.length);
        selectFindMatch(matches, index);
    };

    const handleReplace = () => {
        const match = findMatchesRef.current[findIndex];
        if (!match || !editorRef.current) return;
        replaceMatch(match, findReplacement);
        publishContent(editorRef.current.innerHTML);
        refreshFindMatches(findQuery, findIndex);
    };

    const handleReplaceAll = () => {
        replaceAllMatches(editorRef.current as HTMLDivElement, findQuery, findReplacement);
        publishContent((editorRef.current as HTMLDivElement).innerHTML);
        refreshFindMatches(findQuery, 0);
    };

    const handleTemplate = (template: Template) => {
        if (!editorRef.current || !editable) return;
        const processedContent = processBindings(sanitizeHtml(template.content), bindings);
        editorRef.current.innerHTML = processedContent;
        publishContent(processedContent);
    };

    const handleTable = (rows: number, columns: number, styles: TableStyles) => {
        if (!editorRef.current || !storedSelection || !editable) return;

        const selection = window.getSelection() as Selection;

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

    React.useEffect(() => {
        if (!findOpen || !editorRef.current) return;
        const matches = findTextMatches(editorRef.current, findQuery);
        findMatchesRef.current = matches;
        setFindCount(matches.length);
        if (matches[0]) {
            setFindIndex(0);
            selectMatch(matches[0]);
        } else {
            setFindIndex(0);
        }
    }, [findOpen, findQuery]);

    const commandItems = filterSlashItems(slashItems({
        headings: resolvedFeatures.headings,
        lists: resolvedFeatures.lists,
        checklist: resolvedFeatures.checklist,
        blockquote: resolvedFeatures.blockquote,
        codeBlock: resolvedFeatures.codeBlock,
        table: resolvedFeatures.table,
        callout: resolvedFeatures.callout,
        horizontalRule: resolvedFeatures.horizontalRule,
        image: resolvedFeatures.image,
        variables: resolvedFeatures.variables && variables.length > 0,
    }), slash?.query || "");
    slashItemsRef.current = commandItems;

    const mentionChoices = mentions.filter((item) =>
        item.label.toLowerCase().includes((mention?.query || "").trim().toLowerCase())
    );
    mentionItemsRef.current = mentionChoices;

    syncRef.current = () => {
        syncCodeBlockPickers();
        const editor = editorRef.current;
        const container = containerRef.current;
        if (!editor || !container) return;

        if (resolvedFeatures.callout && editable) {
            const containerRect = container.getBoundingClientRect();
            const next = Array.from(editor.querySelectorAll<HTMLElement>(`.${CALLOUT_CLASS}`)).map((node, index) => {
                if (!node.dataset.calloutId) {
                    node.dataset.calloutId = `callout-${index}-${Math.random().toString(36).slice(2, 7)}`;
                }
                const rect = node.getBoundingClientRect();
                return {
                    id: node.dataset.calloutId,
                    type: node.dataset.callout || "note",
                    top: rect.top - containerRect.top + container.scrollTop + 6,
                    left: rect.left - containerRect.left + container.scrollLeft + 8,
                };
            });
            setCallouts((previous) => (
                previous.length === next.length && previous.every((item, index) =>
                    item.id === next[index].id &&
                    item.type === next[index].type &&
                    Math.abs(item.top - next[index].top) < 1 &&
                    Math.abs(item.left - next[index].left) < 1
                ) ? previous : next
            ));
        } else {
            setCallouts((previous) => (previous.length ? [] : previous));
        }

        if (resolvedFeatures.outline) {
            const nextOutline = collectOutline(editor);
            setOutline((previous) => (
                previous.length === nextOutline.length && previous.every((item, index) =>
                    item.text === nextOutline[index].text && item.level === nextOutline[index].level
                ) ? previous : nextOutline
            ));
        }

        if (resolvedFeatures.wordCount) {
            const nextStats = countDocument(editor);
            setStats((previous) => (
                previous.words === nextStats.words && previous.characters === nextStats.characters ? previous : nextStats
            ));
        }

        const selection = window.getSelection();
        const anchor = selection && selection.rangeCount > 0 ? selection.anchorNode : null;
        const inside = Boolean(anchor && editor.contains(anchor));

        if (resolvedFeatures.link && linkUi?.mode !== "create") {
            const link = inside
                ? (anchor instanceof Element ? anchor.closest("a") : anchor?.parentElement?.closest("a") || null)
                : null;
            if (link instanceof HTMLAnchorElement) {
                linkTargetRef.current = link;
                const pos = positionInContainer(container, link.getBoundingClientRect());
                const href = link.getAttribute("href") || "";
                setLinkUi((current) => (
                    current && current.mode === "edit" && current.href === href && Math.abs(current.top - pos.top) < 2
                        ? current
                        : { mode: "edit", href, ...pos }
                ));
            } else {
                setLinkUi((current) => (current ? null : current));
            }
        }

        if (resolvedFeatures.table && inside && anchor) {
            const cell = findTableCell(anchor, editor);
            tableCellRef.current = cell;
            const table = cell?.closest("table");
            if (table) {
                const pos = positionInContainer(container, table.getBoundingClientRect());
                setTableUi((current) => (
                    current && Math.abs(current.top - pos.top) < 1 && Math.abs(current.left - pos.left) < 1 ? current : pos
                ));
            } else {
                setTableUi((current) => (current ? null : current));
            }
        } else if (!inside) {
            setTableUi((current) => (current ? null : current));
        }

        if (comments) {
            const reviewing = Boolean(document.activeElement?.closest(".wysiwyg-review"));
            if (!reviewing) {
                const mark = inside ? findCommentMark(anchor, editor) : null;
                setActiveCommentId(mark?.dataset.commentId || null);
            }
            const canMark = Boolean(inside && selection && selection.rangeCount > 0 && !selection.isCollapsed && selection.toString().trim());
            if (canMark && selection) {
                commentRangeRef.current = selection.getRangeAt(0).cloneRange();
                setCanComment(true);
            } else if (!document.activeElement?.closest(".wysiwyg-review")) {
                commentRangeRef.current = null;
                setCanComment(false);
            }
        }

        if (trackChanges) {
            const change = inside ? findChange(anchor, editor) : null;
            setActiveChangeId(change?.dataset.changeId || null);
        }

        if (collaboration?.onPresence && inside && selection && selection.rangeCount > 0) {
            const range = selection.getRangeAt(0);
            const start = document.createRange();
            start.selectNodeContents(editor);
            start.setEnd(range.startContainer, range.startOffset);
            const offset = start.toString().length;
            const length = selection.isCollapsed ? 0 : selection.toString().length;
            const previous = lastPresenceRef.current;
            if (!previous || previous.offset !== offset || previous.length !== length) {
                lastPresenceRef.current = { offset, length };
                collaboration.onPresence({ offset, length });
            }
        }

        if (collaboration?.peers && container) {
            const bounds = container.getBoundingClientRect();
            const nextCarets = collaboration.peers.flatMap((peer) => {
                if (peer.offset === null) return [];
                const rect = rectAtOffset(editor, peer.offset);
                if (!rect) return [];
                return [{
                    id: peer.user.id,
                    name: peer.user.name,
                    color: peer.user.color || "#0972d3",
                    top: rect.top - bounds.top,
                    left: rect.left - bounds.left,
                }];
            });
            setRemoteCarets((current) => (
                current.length === nextCarets.length && current.every((caret, index) =>
                    caret.id === nextCarets[index].id && Math.abs(caret.top - nextCarets[index].top) < 1
                ) ? current : nextCarets
            ));
        }

        if (!resolvedFeatures.shortcuts || !inside || !selection?.isCollapsed) {
            setSlash((current) => (current ? null : current));
            setMention((current) => (current ? null : current));
            return;
        }

        const before = getTextBeforeCaret(editor);
        const query = before ? slashQuery(before.text) : null;
        if (query !== null && selection.rangeCount > 0) {
            const pos = positionInContainer(container, selection.getRangeAt(0).getBoundingClientRect());
            setSlash((current) => {
                if (current && current.query === query && Math.abs(current.top - pos.top) < 2 && Math.abs(current.left - pos.left) < 2) {
                    return current;
                }
                return current && current.query === query
                    ? { ...current, ...pos }
                    : { ...pos, query, active: 0 };
            });
            setMention((current) => (current ? null : current));
            return;
        }
        setSlash((current) => (current ? null : current));

        const typedMention = before && mentions.length > 0 ? mentionQuery(before.text) : null;
        if (typedMention !== null && selection.rangeCount > 0) {
            const pos = positionInContainer(container, selection.getRangeAt(0).getBoundingClientRect());
            setMention((current) => {
                if (
                    current &&
                    current.query === typedMention &&
                    Math.abs(current.top - pos.top) < 2 &&
                    Math.abs(current.left - pos.left) < 2
                ) {
                    return current;
                }
                return current && current.query === typedMention
                    ? { ...current, ...pos }
                    : { ...pos, query: typedMention, active: 0 };
            });
        } else {
            setMention((current) => (current ? null : current));
        }
    };

    const handleAddComment = (body: string) => {
        const id = createCommentId();
        const draft = wrapSelectionAsComment(id, commentRangeRef.current);
        commentRangeRef.current = null;
        if (!draft) return;
        comments?.onCreate?.({ ...draft, body });
        publishContent((editorRef.current as HTMLDivElement).innerHTML);
        setActiveCommentId(id);
    };

    const handleAcceptActiveChange = () => {
        const element = editorRef.current?.querySelector(`[data-change-id="${activeChangeId}"]`);
        if (!(element instanceof HTMLElement)) return;
        const change = acceptChange(element);
        if (change) trackChanges?.onAccept?.(change);
        publishContent((editorRef.current as HTMLDivElement).innerHTML);
        setActiveChangeId(null);
    };

    const handleRejectActiveChange = () => {
        const element = editorRef.current?.querySelector(`[data-change-id="${activeChangeId}"]`);
        if (!(element instanceof HTMLElement)) return;
        const change = rejectChange(element);
        if (change) trackChanges?.onReject?.(change);
        publishContent((editorRef.current as HTMLDivElement).innerHTML);
        setActiveChangeId(null);
    };

    const activeChangeElement = activeChangeId && editorRef.current
        ? editorRef.current.querySelector(`[data-change-id="${activeChangeId}"]`)
        : null;
    const activeChange = activeChangeElement instanceof HTMLElement ? readChange(activeChangeElement) : null;

    const containerClass = [
        "wysiwyg-container",
        resolvedFeatures.outline ? "has-outline" : "",
        variant === "borderless" ? "wysiwyg-container--borderless" : "",
        disabled ? "wysiwyg-container--disabled" : "",
        className || "",
    ].filter(Boolean).join(" ");

    const isEmpty = !content || content === "" || content === "<br>" || content === "<p><br></p>";
    const overLimit = typeof wordLimit === "number" && stats.words > wordLimit;

    return (
        <div ref={containerRef} className={containerClass} style={{ position: "relative" }}>
            <div className="wysiwyg-main">
                <div hidden={!editable}>
                    <Toolbar
                        onBold={handleBold}
                        onItalic={handleItalic}
                        onUnderline={handleUnderline}
                        onStrikethrough={handleStrikethrough}
                        onHeading={handleHeading}
                        onFontSize={handleFontSize}
                        onFontFamily={handleFontFamily}
                        onColor={handleColor}
                        onHighlight={handleHighlight}
                        onClearFormatting={handleClearFormatting}
                        onChecklist={handleChecklist}
                        onCallout={() => handleCallout("note")}
                        onFind={() => setFindOpen((open) => !open)}
                        findOpen={findOpen}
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
                </div>
                {editable && findOpen && resolvedFeatures.findReplace ? (
                    <FindReplaceBar
                        query={findQuery}
                        replacement={findReplacement}
                        index={findIndex}
                        total={findCount}
                        onQuery={setFindQuery}
                        onReplacement={setFindReplacement}
                        onPrev={() => selectFindMatch(findMatchesRef.current, findIndex - 1)}
                        onNext={() => selectFindMatch(findMatchesRef.current, findIndex + 1)}
                        onReplace={handleReplace}
                        onReplaceAll={handleReplaceAll}
                        onClose={() => setFindOpen(false)}
                    />
                ) : null}
                {(comments || trackChanges || collaboration) && editable ? (
                    <ReviewBar
                        canComment={Boolean(comments) && canComment}
                        threads={comments?.threads || []}
                        activeThreadId={activeCommentId}
                        onComment={handleAddComment}
                        onReply={(threadId, body) => comments?.onReply?.(threadId, { id: createCommentId(), body })}
                        onResolve={(threadId, resolved) => comments?.onResolve?.(threadId, resolved)}
                        onDelete={(threadId) => comments?.onDelete?.(threadId)}
                        onSelectThread={setActiveCommentId}
                        tracking={trackChanges ? trackChanges.enabled : null}
                        onToggleTracking={trackChanges?.onToggle}
                        activeChangeLabel={activeChange
                            ? `${activeChange.kind === "insert" ? "Inserted" : "Deleted"} by ${activeChange.authorId}`
                            : null}
                        onAcceptChange={handleAcceptActiveChange}
                        onRejectChange={handleRejectActiveChange}
                        collaboratorName={collaboration?.user.name}
                    />
                ) : null}
                {uploadError && !imageUi ? (
                    <div className="wysiwyg-upload-status" role="alert">{uploadError}</div>
                ) : null}
                <div
                    ref={editorRef}
                    className={`nodegeeks-react-wysiwyg-editor${placeholder && isEmpty ? " is-empty" : ""}`}
                    contentEditable={editable}
                    onInput={handleChange}
                    onPaste={handlePaste}
                    onDragOver={(event) => {
                        if (!upload || !event.dataTransfer.types.includes("Files")) return;
                        event.preventDefault();
                        rememberRange();
                    }}
                    onDrop={(event) => {
                        if (!upload) return;
                        const files = filesFromList(event.dataTransfer.files);
                        if (files.length === 0) return;
                        event.preventDefault();
                        void insertUploadedFiles(files);
                    }}
                    onKeyDown={handleKeyDown}
                    onBlur={onBlur}
                    onFocus={onFocus}
                    onMouseDown={(event) => {
                        if (!editable || !resolvedFeatures.checklist) return;
                        const item = checklistItemFromClick(event);
                        if (!item || !editorRef.current) return;
                        event.preventDefault();
                        toggleChecklistItem(item);
                        publishContent(editorRef.current.innerHTML);
                    }}
                    onClick={(event) => {
                        const target = event.target;
                        if (!(target instanceof HTMLImageElement) || !resolvedFeatures.image || !containerRef.current) return;
                        imageTargetRef.current = target;
                        const pos = positionInContainer(containerRef.current, target.getBoundingClientRect());
                        setLinkUi(null);
                        setImageUi({
                            mode: "edit",
                            src: target.getAttribute("src") || "",
                            alt: target.alt || "",
                            width: target.getAttribute("width") || "",
                            ...pos,
                        });
                    }}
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
                {resolvedFeatures.wordCount ? (
                    <div className={`wysiwyg-status${overLimit ? " is-over" : ""}`} data-testid="word-count">
                        {stats.words} {stats.words === 1 ? "word" : "words"}
                        {typeof wordLimit === "number" ? ` / ${wordLimit}` : ""}
                        {" · "}
                        {stats.characters} characters
                    </div>
                ) : null}
                {codeBlocks.map((block) => (
                    <CodeBlockLanguageSelect
                        key={block.id}
                        id={`wysiwyg-code-lang-${block.id}`}
                        language={block.language}
                        top={block.top}
                        left={block.left}
                        onChange={(language) => handleCodeLanguageChange(block.id, language)}
                    />
                ))}
                {callouts.map((item) => (
                    <CalloutTypeSelect
                        key={item.id}
                        type={item.type}
                        top={item.top}
                        left={item.left}
                        onChange={(type) => handleCalloutType(item.id, type)}
                    />
                ))}
                {slash ? (
                    <SlashMenu
                        label="Insert"
                        testId="slash-menu"
                        top={slash.top}
                        left={slash.left}
                        items={commandItems}
                        activeIndex={slash.active}
                        onHover={(index) => setSlash({ ...slash, active: index })}
                        onSelect={(item) => runSlashCommand(item.id)}
                    />
                ) : null}
                {mention ? (
                    <SlashMenu
                        label="Mention"
                        testId="mention-menu"
                        top={mention.top}
                        left={mention.left}
                        items={mentionChoices.map((item) => ({ id: item.id, label: item.label, keywords: item.kind || "" }))}
                        activeIndex={mention.active}
                        onHover={(index) => setMention({ ...mention, active: index })}
                        onSelect={(item) => insertMention(mentionChoices.find((choice) => choice.id === item.id))}
                    />
                ) : null}
                {linkUi ? (
                    <LinkPopover
                        top={linkUi.top}
                        left={linkUi.left}
                        mode={linkUi.mode}
                        href={linkUi.href}
                        onApply={applyLink}
                        onRemove={removeLink}
                        onClose={() => setLinkUi(null)}
                    />
                ) : null}
                {imageUi ? (
                    <ImagePopover
                        top={imageUi.top}
                        left={imageUi.left}
                        mode={imageUi.mode}
                        src={imageUi.src}
                        alt={imageUi.alt}
                        width={imageUi.width}
                        onApply={applyImage}
                        onClose={() => {
                            setUploadError(null);
                            setImageUi(null);
                        }}
                        onPickFile={upload ? (file) => { void insertUploadedFiles([file]); } : undefined}
                        accept={uploadAccept(upload)}
                        uploading={uploading}
                        uploadError={uploadError}
                    />
                ) : null}
                {tableUi ? (
                    <TableEditBar top={tableUi.top} left={tableUi.left} onAction={handleTableAction} />
                ) : null}
                {remoteCarets.map((caret) => (
                    <span
                        key={caret.id}
                        className="wysiwyg-caret"
                        style={{ top: caret.top, left: caret.left, background: caret.color }}
                        data-name={caret.name}
                    />
                ))}
                {debug ? <DebugPanel selectionState={selectionState} /> : null}
            </div>
            {resolvedFeatures.outline ? (
                <OutlinePanel
                    items={outline}
                    onSelect={(index) => {
                        focusOutlineItem(editorRef.current as HTMLDivElement, index);
                    }}
                />
            ) : null}
        </div>
    );
};
