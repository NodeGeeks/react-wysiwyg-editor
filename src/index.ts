export { WysiwygEditor } from "./WysiwygEditor";
export type { WysiwygEditorProps } from "./WysiwygEditor";

export { ModernEditorComponent } from "./ModernWysiwygEditor";
export type { ModernEditorProps } from "./ModernWysiwygEditor";

export type { Template } from "./types/Template";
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
export { looksLikeMarkdown, markdownToHtml, htmlToMarkdown } from "./utils/markdown";
export type { UploadEndpoint, UploadTarget } from "./types/upload";
export { readUploadUrl, uploadFile } from "./utils/uploadFile";
export {
    DEFAULT_EDITOR_FEATURES,
    TICKET_EDITOR_FEATURES,
    CRM_EDITOR_FEATURES,
    KNOWLEDGE_BASE_EDITOR_FEATURES,
    NOTES_EDITOR_FEATURES,
    resolveFeatures
} from "./types/EditorFeatures";

export { sanitizeHtml } from "./utils/sanitizeHtml";
export { processBindings, applyBindingsToElement, resolveBinding } from "./utils/bindings";
export type { Bindings } from "./utils/bindings";

export { CODE_LANGUAGES, DEFAULT_CODE_LANGUAGE } from "./utils/codeLanguages";
export type { CodeLanguage } from "./utils/codeLanguages";
export {
    createCodeBlockHtml,
    highlightAllCodeBlocks,
    applyCodeBlockLanguage,
    normalizeCodeLanguage
} from "./utils/codeHighlight";
