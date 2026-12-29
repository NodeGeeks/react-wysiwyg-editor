import { useEffect, useRef, useState } from 'react';
import { WysiwygEditor, type CommentThread } from '../../../src';
import { useFormatState } from '../../../src/hooks/useFormatState';
import '../../../src/styles.css';
import { runLibraryCoverage } from '../coverageLibrary';

const reviewer = { id: 'sam', name: 'Sam Chen', color: '#0972d3' };

function StatefulEditor(props: {
  label: string;
  initial?: string;
  readOnly?: boolean;
  upload?: Parameters<typeof WysiwygEditor>[0]['upload'];
  comments?: boolean;
  tracking?: boolean;
  collaboration?: boolean;
  emptyPeers?: boolean;
  variables?: boolean;
  mentions?: boolean;
  templates?: boolean;
  outline?: boolean;
}) {
  const [content, setContent] = useState(props.initial ?? '<p>Harness text</p>');
  const [threads, setThreads] = useState<CommentThread[]>([]);
  const [tracking, setTracking] = useState(false);
  const [peers, setPeers] = useState(props.collaboration
    ? [
      { user: { id: 'alex', name: 'Alex Rivera', color: '#6b4fbb' }, offset: props.emptyPeers ? 0 : 4 },
      { user: { id: 'hidden', name: 'Hidden', color: '#333333' }, offset: null },
      { user: { id: 'far', name: 'Far', color: '#111111' }, offset: 400 },
    ]
    : undefined);

  return (
    <section>
      <h2>{props.label}</h2>
      <WysiwygEditor
        ariaLabel={props.label}
        content={content}
        setContent={setContent}
        readOnly={props.readOnly}
        upload={props.upload}
        variables={props.variables ? [{ label: 'Missing field', path: 'missing.path' }] : []}
        mentions={props.mentions ? [{ id: 'sam', label: 'Sam Chen', kind: 'person' }] : []}
        templates={props.templates ? [{ name: 'Note', content: '<p>Template body</p>' }] : []}
        features={props.outline ? { outline: true } : undefined}
        comments={props.comments ? {
          threads,
          currentUser: reviewer,
          onCreate: (draft) => setThreads((current) => [
            ...current,
            {
              id: draft.id,
              quote: draft.quote,
              resolved: false,
              messages: [{ id: `${draft.id}-1`, authorId: reviewer.id, body: draft.body, createdAt: new Date().toISOString() }],
            },
          ]),
        } : undefined}
        trackChanges={props.tracking ? {
          enabled: tracking,
          currentUser: reviewer,
          onToggle: setTracking,
        } : undefined}
        collaboration={props.collaboration ? {
          user: reviewer,
          peers,
          onPresence: () => undefined,
          onDocument: () => undefined,
        } : undefined}
      />
      {props.collaboration ? (
        <button type="button" onClick={() => setPeers([])}>Clear peers</button>
      ) : null}
    </section>
  );
}

let libraryCoverage: Promise<string> | null = null;

function FormatProbe() {
  const editorRef = useRef<HTMLDivElement>(null);
  useFormatState(editorRef);
  return <p data-testid="format-probe">Format probe</p>;
}

function SanitizeEditor() {
  const [content, setContent] = useState('<p>Safe start</p><script>window.__pwned = true</script><iframe src="https://example.com"></iframe><a href="javascript:alert(1)">bad link</a><img src="x" onerror="window.__pwned = true" alt="bad image">');
  return (
    <section>
      <h2>Sanitize editor</h2>
      <button type="button" onClick={() => setContent('<p>Updated</p><svg onload="window.__pwned = true"></svg><a href="data:text/html,hi">data link</a><style>body{background:red}</style>')}>Replace content</button>
      <WysiwygEditor ariaLabel="Sanitize editor" content={content} setContent={setContent} />
    </section>
  );
}

function UnmountEditor() {
  const [mounted, setMounted] = useState(true);
  const [content, setContent] = useState('<p>Temporary</p>');
  return (
    <section>
      <h2>Unmount editor</h2>
      <button type="button" onClick={() => setMounted(false)}>Unmount</button>
      <button type="button" onClick={() => setMounted(true)}>Remount</button>
      {mounted ? (
        <WysiwygEditor ariaLabel="Unmount editor" content={content} setContent={setContent} />
      ) : <p>Editor gone</p>}
    </section>
  );
}

export default function CoverageHarness() {
  const [status, setStatus] = useState('running');

  useEffect(() => {
    libraryCoverage ??= runLibraryCoverage();
    libraryCoverage.then(setStatus).catch((error: unknown) => {
      setStatus(error instanceof Error ? `${error.message}\n${error.stack || ''}` : 'failed');
    });
  }, []);

  return (
    <main style={{ padding: 24 }}>
      <h1>Coverage harness</h1>
      <p data-testid="library-coverage">{status}</p>
      <StatefulEditor label="Read only editor" readOnly templates initial="<pre class=&quot;wysiwyg-code-block&quot; data-language=&quot;plaintext&quot; data-code-id=&quot;locked-code&quot;><code>locked</code></pre>" />
      <StatefulEditor
        label="Failing upload editor"
        upload={async () => {
          throw new Error('Upload exploded');
        }}
      />
      <StatefulEditor
        label="Empty upload editor"
        upload={async () => 'javascript:alert(1)'}
      />
      <StatefulEditor
        label="Throwing upload editor"
        upload={async () => {
          throw 'nope';
        }}
      />
      <StatefulEditor
        label="Endpoint upload editor"
        upload={{
          endpoint: '/coverage-upload',
          field: 'asset',
          fields: { folder: 'docs' },
          headers: { 'X-Test': '1' },
          accept: '.png,.txt',
        }}
      />
      <StatefulEditor label="Review editor" comments tracking collaboration initial="<p>Review me</p>" />
      <StatefulEditor label="Empty presence editor" collaboration emptyPeers initial="" />
      <StatefulEditor label="Variable editor" variables initial="<p>Fields</p>" />
      <StatefulEditor label="Mention editor" mentions initial="<p>Hello</p>" />
      <StatefulEditor label="Template editor" templates initial="<p>Start</p>" />
      <StatefulEditor label="Outline editor" outline initial="<h1>Chapter</h1><p>Body</p>" />
      <StatefulEditor
        label="Quoted code editor"
        initial={'<blockquote><pre class="wysiwyg-code-block" data-language="plaintext"><code>code</code></pre></blockquote>'}
      />
      <StatefulEditor
        label="Callout editor"
        initial={'<div class="wysiwyg-callout" data-callout="note" data-callout-id="callout-1"><p>Note body</p></div>'}
      />
      <SanitizeEditor />
      <UnmountEditor />
      <FormatProbe />
    </main>
  );
}
