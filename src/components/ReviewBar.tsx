import React from "react";
import { CommentThread } from "../types/collaboration";

interface ReviewBarProps {
    canComment: boolean;
    threads: CommentThread[];
    activeThreadId: string | null;
    onComment: (body: string) => void;
    onReply: (threadId: string, body: string) => void;
    onResolve: (threadId: string, resolved: boolean) => void;
    onDelete: (threadId: string) => void;
    onSelectThread: (threadId: string | null) => void;
    tracking: boolean | null;
    onToggleTracking?: (enabled: boolean) => void;
    activeChangeLabel: string | null;
    onAcceptChange: () => void;
    onRejectChange: () => void;
    collaboratorName?: string;
}

export const ReviewBar: React.FC<ReviewBarProps> = ({
    canComment,
    threads,
    activeThreadId,
    onComment,
    onReply,
    onResolve,
    onDelete,
    onSelectThread,
    tracking,
    onToggleTracking,
    activeChangeLabel,
    onAcceptChange,
    onRejectChange,
    collaboratorName,
}) => {
    const [draft, setDraft] = React.useState("");
    const [reply, setReply] = React.useState("");
    const active = threads.find((thread) => thread.id === activeThreadId) || null;

    return (
        <div className="wysiwyg-review" data-testid="review-bar">
            <button
                type="button"
                title="Comment"
                disabled={!canComment}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                    const body = draft.trim();
                    if (!body) return;
                    onComment(body);
                    setDraft("");
                }}
            >
                Comment
            </button>
            <input
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                aria-label="Comment"
                placeholder="Comment on the selection"
                disabled={!canComment}
            />
            {tracking !== null ? (
                <button
                    type="button"
                    title="Track changes"
                    aria-pressed={tracking}
                    className={tracking ? "is-on" : ""}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => onToggleTracking?.(!tracking)}
                >
                    {tracking ? "Tracking on" : "Track changes"}
                </button>
            ) : null}
            {activeChangeLabel ? (
                <span className="wysiwyg-review__change">
                    {activeChangeLabel}
                    <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={onAcceptChange}>Accept</button>
                    <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={onRejectChange}>Reject</button>
                </span>
            ) : null}
            {collaboratorName ? <span className="wysiwyg-review__presence">Sharing as {collaboratorName}</span> : null}
            {threads.length > 0 ? (
                <div className="wysiwyg-review__threads">
                    {threads.map((thread) => (
                        <button
                            key={thread.id}
                            type="button"
                            className={thread.id === activeThreadId ? "is-on" : ""}
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => onSelectThread(thread.id === activeThreadId ? null : thread.id)}
                        >
                            {thread.resolved ? "Resolved" : thread.quote.slice(0, 32) || "Comment"}
                        </button>
                    ))}
                </div>
            ) : null}
            {active ? (
                <div className="wysiwyg-review__panel" data-testid="comment-thread">
                    <p>{active.quote}</p>
                    {active.messages.map((message) => (
                        <p key={message.id}><strong>{message.authorId}</strong> {message.body}</p>
                    ))}
                    <input
                        value={reply}
                        onChange={(event) => setReply(event.target.value)}
                        aria-label="Reply"
                        placeholder="Reply"
                    />
                    <button
                        type="button"
                        onClick={() => {
                            const body = reply.trim();
                            if (!body) return;
                            onReply(active.id, body);
                            setReply("");
                        }}
                    >
                        Reply
                    </button>
                    <button type="button" onClick={() => onResolve(active.id, !active.resolved)}>
                        {active.resolved ? "Reopen" : "Resolve"}
                    </button>
                    <button type="button" onClick={() => onDelete(active.id)}>Delete</button>
                </div>
            ) : null}
        </div>
    );
};
