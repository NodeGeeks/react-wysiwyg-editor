/**
 * Hooks a host app implements. The editor paints marks and carets.
 * The host stores threads, broadcasts HTML, and applies remote HTML
 * by passing a new `content` value.
 */
export interface EditorUser {
    id: string;
    name: string;
    /** CSS color used for this person's caret and suggestion marks */
    color?: string;
}

export interface CommentMessage {
    id: string;
    authorId: string;
    body: string;
    createdAt: string;
}

export interface CommentThread {
    id: string;
    /** Text that was selected when the thread was created */
    quote: string;
    resolved?: boolean;
    messages: CommentMessage[];
}

export interface CommentDraft {
    id: string;
    quote: string;
    body: string;
}

export interface CommentReply {
    id: string;
    body: string;
}

/**
 * Comment threads live in the host. The editor only stores `data-comment-id`
 * on the selected text and calls these methods when the reader acts.
 */
export interface CommentAdapter {
    threads: CommentThread[];
    currentUser: EditorUser;
    onCreate: (draft: CommentDraft) => void;
    onReply?: (threadId: string, message: CommentReply) => void;
    onResolve?: (threadId: string, resolved: boolean) => void;
    onDelete?: (threadId: string) => void;
}

export type TrackedChangeKind = "insert" | "delete";

export interface TrackedChange {
    id: string;
    kind: TrackedChangeKind;
    authorId: string;
    createdAt: string;
    text: string;
}

/**
 * While `enabled` is true, typing inserts `<ins>` and delete wraps text in `<del>`.
 * The suggestion markup is part of the HTML the host already saves.
 * `onAccept` and `onReject` are notifications after the editor updates that HTML.
 */
export interface TrackChangesAdapter {
    enabled: boolean;
    currentUser: EditorUser;
    onToggle?: (enabled: boolean) => void;
    onAccept?: (change: TrackedChange) => void;
    onReject?: (change: TrackedChange) => void;
}

export interface CollaboratorPresence {
    user: EditorUser;
    /** Character offset in the editor text. `null` hides the caret. */
    offset: number | null;
    length?: number;
}

export interface PresenceSnapshot {
    offset: number;
    length: number;
}

/**
 * Live editing prep. The host sends `onDocument` HTML to other clients and
 * feeds their HTML back through the `content` prop. `peers` are painted as carets.
 * Conflict handling (OT or CRDT) stays in the host.
 */
export interface CollaborationAdapter {
    user: EditorUser;
    peers?: CollaboratorPresence[];
    onDocument?: (html: string) => void;
    onPresence?: (presence: PresenceSnapshot) => void;
}
