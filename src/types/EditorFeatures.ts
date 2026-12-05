/**
 * Toolbar / capability flags for embedding the editor in different product surfaces
 * (tickets, CRM email, knowledge base, task notes, web builder, etc.).
 */
export interface EditorFeatures {
    bold?: boolean;
    italic?: boolean;
    underline?: boolean;
    strikethrough?: boolean;
    headings?: boolean;
    lists?: boolean;
    alignment?: boolean;
    link?: boolean;
    image?: boolean;
    table?: boolean;
    color?: boolean;
    fontSize?: boolean;
    fontFamily?: boolean;
    indent?: boolean;
    undo?: boolean;
    templates?: boolean;
    codeBlock?: boolean;
    blockquote?: boolean;
    horizontalRule?: boolean;
    /** Insert `{{path}}` merge-field tokens at the caret */
    variables?: boolean;
    checklist?: boolean;
    highlight?: boolean;
    clearFormatting?: boolean;
    /** Markdown-style typing shortcuts and the slash menu */
    shortcuts?: boolean;
    findReplace?: boolean;
    callout?: boolean;
    outline?: boolean;
    wordCount?: boolean;
}

export const DEFAULT_EDITOR_FEATURES: Required<EditorFeatures> = {
    bold: true,
    italic: true,
    underline: true,
    strikethrough: true,
    headings: true,
    lists: true,
    alignment: true,
    link: true,
    image: true,
    table: true,
    color: true,
    fontSize: true,
    fontFamily: true,
    indent: true,
    undo: true,
    templates: true,
    codeBlock: true,
    blockquote: true,
    horizontalRule: true,
    variables: true,
    checklist: true,
    highlight: true,
    clearFormatting: true,
    shortcuts: true,
    findReplace: true,
    callout: true,
    outline: true,
    wordCount: true,
};

/** Minimal composer suited to ticket replies / task comments */
export const TICKET_EDITOR_FEATURES: EditorFeatures = {
    bold: true,
    italic: true,
    underline: true,
    strikethrough: true,
    headings: false,
    lists: true,
    alignment: false,
    link: true,
    image: true,
    table: false,
    color: false,
    fontSize: false,
    fontFamily: false,
    indent: false,
    undo: true,
    templates: true,
    codeBlock: true,
    blockquote: true,
    horizontalRule: false,
    variables: false,
    checklist: true,
    highlight: true,
    clearFormatting: true,
    shortcuts: true,
    findReplace: false,
    callout: false,
    outline: false,
    wordCount: false,
};

/** CRM / sales email & document templates with merge fields */
export const CRM_EDITOR_FEATURES: EditorFeatures = {
    ...DEFAULT_EDITOR_FEATURES,
    variables: true,
    templates: true,
    outline: false,
    callout: false,
};

/** Knowledge-base / documentation articles */
export const KNOWLEDGE_BASE_EDITOR_FEATURES: EditorFeatures = {
    ...DEFAULT_EDITOR_FEATURES,
    variables: false,
    image: true,
    table: true,
    codeBlock: true,
    headings: true,
};

/** Compact notes for tasks / ops dashboards */
export const NOTES_EDITOR_FEATURES: EditorFeatures = {
    bold: true,
    italic: true,
    underline: false,
    strikethrough: false,
    headings: false,
    lists: true,
    alignment: false,
    link: true,
    image: false,
    table: false,
    color: false,
    fontSize: false,
    fontFamily: false,
    indent: false,
    undo: true,
    templates: false,
    codeBlock: false,
    blockquote: false,
    horizontalRule: false,
    variables: false,
    checklist: true,
    highlight: false,
    clearFormatting: true,
    shortcuts: true,
    findReplace: false,
    callout: false,
    outline: false,
    wordCount: false,
};

export function resolveFeatures(features?: EditorFeatures): Required<EditorFeatures> {
    return {
        ...DEFAULT_EDITOR_FEATURES,
        ...features,
    };
}

export interface VariableOption {
    label: string;
    path: string;
    description?: string;
}

/** Person, ticket, or article that can be inserted as an @mention chip */
export interface MentionOption {
    id: string;
    label: string;
    kind?: "person" | "ticket" | "article";
}
