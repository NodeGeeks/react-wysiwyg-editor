# React WYSIWYG Editor

A React rich-text editor for product surfaces such as ticket replies, CRM email, knowledge-base articles, task notes, and web-builder blocks. It ships formatting, code blocks, checklists, callouts, merge fields, and mentions, with a feature flag for each toolbar control.

[![CI](https://github.com/NodeGeeks/react-wysiwyg-editor/actions/workflows/ci.yml/badge.svg)](https://github.com/NodeGeeks/react-wysiwyg-editor/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/nodegeeks-react-wysiwyg-editor.svg)](https://www.npmjs.com/package/nodegeeks-react-wysiwyg-editor)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

**Repository:** https://github.com/NodeGeeks/react-wysiwyg-editor  
**Changelog:** [CHANGELOG.md](./CHANGELOG.md)  
**Live demo:** https://nodegeeks.github.io/react-wysiwyg-editor/ after GitHub Pages is set to deploy from the Actions workflow  
**Local demo:** `npm run demo:dev`

The current source is **0.8.5**. The copy on npm stays at the last version you publish.

## Installation

```bash
npm install nodegeeks-react-wysiwyg-editor
```

Peer dependencies: `react` and `react-dom` 16.8, 17, 18, or 19.

```tsx
import { WysiwygEditor } from "nodegeeks-react-wysiwyg-editor";
import "nodegeeks-react-wysiwyg-editor/styles.css";
```

Import the stylesheet once. Checklists, callouts, chips, code blocks, and the toolbar read those classes. Without it, the editor still edits HTML, and the saved markup loses its appearance.

## Usage

### Basic

```tsx
const [content, setContent] = useState("<p>Hello World!</p>");

<WysiwygEditor content={content} setContent={setContent} />
```

`content` is an HTML string. `setContent` runs on each edit with the sanitized HTML currently in the editor.

### Ticket reply

```tsx
import {
  WysiwygEditor,
  TICKET_EDITOR_FEATURES,
} from "nodegeeks-react-wysiwyg-editor";

<WysiwygEditor
  content={content}
  setContent={setContent}
  features={TICKET_EDITOR_FEATURES}
  placeholder="Write a reply…"
  minHeight={180}
  variant="borderless"
  ariaLabel="Ticket reply"
/>
```

`variant="borderless"` drops the outer border when the editor sits inside a Cloudscape `FormField` or another bordered container.

### CRM email with merge fields and a word limit

```tsx
<WysiwygEditor
  content={content}
  setContent={setContent}
  features={CRM_EDITOR_FEATURES}
  wordLimit={180}
  templates={[
    {
      name: "Intro",
      content: "<p>Hi {{contact.firstName}},</p><p>I saw {{contact.company}} is hiring.</p>",
    },
  ]}
  bindings={{ contact: { firstName: "Jordan", company: "Northwind" } }}
  variables={[
    { label: "First name", path: "contact.firstName" },
    { label: "Company", path: "contact.company" },
  ]}
  mentions={[
    { id: "jordan", label: "Jordan Lee", kind: "person" },
    { id: "tck-1842", label: "TCK-1842", kind: "ticket" },
  ]}
/>
```

`{{contact.firstName}}` in templates and typed text becomes a chip. The chip shows the binding value when `bindings` has one, and the raw `{{path}}` when it does not. Updating `bindings` refreshes every chip in place. The variables menu inserts the same chip at the caret. Backspace deletes the whole chip.

Type `@` to filter `mentions`. A mention is stored as its own chip (`data-mention-id`, `data-mention-kind`). Kinds are `"person"`, `"ticket"`, and `"article"`.

`wordLimit` is a soft cap. The footer stays plain under the limit and turns red after it. Nothing blocks typing.

### Knowledge base

```tsx
import { KNOWLEDGE_BASE_EDITOR_FEATURES } from "nodegeeks-react-wysiwyg-editor";

<WysiwygEditor
  content={content}
  setContent={setContent}
  features={KNOWLEDGE_BASE_EDITOR_FEATURES}
  minHeight={360}
/>
```

This preset keeps headings, tables, code blocks, callouts, the outline, and the word count. It turns merge fields off.

## Typing

These run when the marker is the entire text of the current block and you press Space:

| Type this | Result |
|-----------|--------|
| `# `, `## `, `### ` | Heading 1, 2, or 3 |
| `- ` or `* ` | Bullet list |
| `1. ` | Numbered list |
| `[] `, `[ ] `, or `- [ ] ` | Checklist |
| `> ` | Quote |

Inside a quote, Shift+Enter adds another line and Enter ends the quote. Backspace at the start of the quote removes it. The quote button does the same toggle, and it will not place a quote inside a code block. A second callout is placed after the current callout, and a callout started from a code block is placed after that block.

A line that is exactly three backticks becomes a code block. `/` at the start of a block opens the insert menu (headings, lists, checklist, quote, code, table, callouts, divider, image, variable). The menu only lists commands the current `features` allow.

| Shortcut | Action |
|----------|--------|
| Ctrl or Cmd + F | Find and replace |
| Ctrl or Cmd + \ | Clear formatting |
| Backspace before a chip | Delete that chip |

Find and replace matches case-insensitively and can replace the current match or every match.

## Props

| Prop | Type | Description |
|------|------|-------------|
| `content` | `string` | HTML content |
| `setContent` | `(html: string) => void` | Called with the editor HTML after each edit |
| `bindings` | `Record<string, unknown>` | Values for `{{path.to.value}}` chips |
| `templates` | `Template[]` | `{ name, content }` snippets. The menu is hidden when this is empty |
| `variables` | `VariableOption[]` | `{ label, path, description? }` merge fields |
| `mentions` | `MentionOption[]` | `{ id, label, kind? }` options for `@` |
| `wordLimit` | `number` | Soft word limit shown next to the count |
| `comments` | `CommentAdapter` | Host-owned threads. The editor stores only `data-comment-id` |
| `trackChanges` | `TrackChangesAdapter` | Suggestion mode. Insertions and deletions stay in the saved HTML |
| `collaboration` | `CollaborationAdapter` | Local HTML and caret snapshots out, remote carets in |
| `upload` | `UploadTarget` | Endpoint, `{ endpoint, field, headers }`, or `(file) => url`. The host stores the file |
| `features` | `EditorFeatures` | Flags below. Omitted flags use the default |
| `placeholder` | `string` | Shown while the document is empty |
| `minHeight` / `maxHeight` | `number \| string` | Editor body size. Numbers are pixels |
| `readOnly` / `disabled` | `boolean` | Lock editing. `disabled` also dims the control |
| `variant` | `"default" \| "borderless"` | Outer chrome |
| `className` / `toolbarClassName` | `string` | Extra classes on the container and toolbar |
| `ariaLabel` | `string` | Accessible name. Default `"Rich text editor"` |
| `onBlur` / `onFocus` | `() => void` | Form integration |
| `debug` | `boolean` | Shows a selection debug panel |

`Template`, `VariableOption`, `MentionOption`, and `EditorFeatures` are exported types.

## Feature flags

Every flag defaults to `true`. `resolveFeatures(partial)` copies `DEFAULT_EDITOR_FEATURES` and overlays `partial`.

| Flag | What it controls |
|------|------------------|
| `bold`, `italic`, `underline`, `strikethrough` | Inline formatting |
| `headings` | Paragraph / heading menu, and `# ` shortcuts |
| `fontSize`, `fontFamily`, `color` | Font menus and text color |
| `highlight` | Yellow, green, pink, orange, and blue. The same color again removes it |
| `clearFormatting` | Remove inline formatting |
| `alignment` | Left, center, right |
| `lists`, `indent` | Bullets, numbers, indent, outdent |
| `checklist` | Checkbox lists |
| `link`, `image` | Link and image popovers |
| `table` | Insert a table, and the row / column bar while the caret is in one |
| `blockquote`, `codeBlock`, `horizontalRule`, `callout` | Quote, code block, divider, note / warning / tip |
| `shortcuts` | The Space shortcuts and the `/` menu |
| `findReplace` | Find and replace |
| `outline` | Heading outline beside the editor |
| `wordCount` | Word and character footer |
| `undo` | Undo and redo |
| `templates` | Template menu. Also requires a non-empty `templates` array |
| `variables` | Merge-field menu. Also requires a non-empty `variables` array |

### Presets

`TICKET_EDITOR_FEATURES` is a reply composer. It keeps inline formatting, lists, checklists, links, images, quotes, code blocks, templates, highlight, clear formatting, and shortcuts. It turns off headings, alignment, tables, fonts, text color, indent, horizontal rules, variables, find and replace, callouts, the outline, and the word count.

`CRM_EDITOR_FEATURES` starts from the default and turns off the outline and callouts. Pair it with `wordLimit` for a soft email length.

`KNOWLEDGE_BASE_EDITOR_FEATURES` starts from the default and turns off merge-field variables.

`NOTES_EDITOR_FEATURES` keeps bold, italic, lists, links, undo, checklists, clear formatting, and shortcuts.

`DEFAULT_EDITOR_FEATURES` enables every flag.

## Saved HTML

The editor stores structural HTML, not a private document format. Import `nodegeeks-react-wysiwyg-editor/styles.css` and render the saved markup inside an element with `class="nodegeeks-react-wysiwyg-content"`. That class applies the editor's base content styles for checklists, callouts, chips, code blocks, tables, comments, and tracked changes, without editor chrome such as the resize handle. `class="nodegeeks-react-wysiwyg-editor"` still applies those same content rules.

```html
<link rel="stylesheet" href="node_modules/nodegeeks-react-wysiwyg-editor/styles.css" />
<article class="nodegeeks-react-wysiwyg-content">
  <!-- saved HTML -->
</article>
```

Host CSS loaded after the package stylesheet can override those rules. Match the package selector, for example `.article .wysiwyg-callout[data-callout="warning"]`. Theme variables (`--wysiwyg-*`) work on the content wrapper the same way they work on the editor. Do not inject a `<style>` tag into the saved document: `sanitizeHtml` strips style tags.

```html
<ul class="wysiwyg-checklist">
  <li data-checked="false">Declare the incident channel</li>
  <li data-checked="true">Page the commander</li>
</ul>

<div class="wysiwyg-callout" data-callout="warning">
  <p>Declare the incident before changing production.</p>
</div>

<pre class="wysiwyg-code-block" data-language="python">
  <code class="language-python">print("hello")</code>
</pre>

<span class="template-binding wysiwyg-chip" data-binding="contact.firstName" contenteditable="false">Jordan</span>
<span class="wysiwyg-chip wysiwyg-mention" data-mention-id="alex" data-mention-kind="person" contenteditable="false">@Alex Rivera</span>
```

`data-checked` is `"true"` or `"false"`. `data-callout` is `"note"`, `"warning"`, or `"tip"`. `data-language` is a Prism id such as `python` or `plaintext`. The language list is the exported `CODE_LANGUAGES` array: Plain text, Bash, C, C++, C#, CSS, Go, HTML, Java, JavaScript, JSON, Kotlin, PHP, Python, Ruby, Rust, SQL, Swift, TypeScript, XML, and YAML.

Images keep `src`, `alt`, and `width`. Links keep `href`. Tables keep `colspan` and `rowspan`.

Highlighting inside the live editor is applied for you. For saved HTML rendered somewhere else, call `highlightAllCodeBlocks(container)` after the markup is in the document.

A comment is `<span class="wysiwyg-comment" data-comment-id="cmt-1">selected text</span>`. The thread body is not in the HTML. A suggestion is `<ins class="wysiwyg-change" data-change-id="chg-1" data-change-author="sam" data-change-at="2026-12-06T00:00:00.000Z">` or the same attributes on `<del>`.

## Comments, track changes, and shared editing

The editor does not store threads or sync documents. Pass adapters and keep the API in your app.

```tsx
<WysiwygEditor
  content={html}
  setContent={setHtml}
  comments={{
    threads,
    currentUser: { id: "sam", name: "Sam Chen" },
    onCreate: (draft) => saveThread(draft),
    onReply: (threadId, message) => saveReply(threadId, message),
    onResolve: (threadId, resolved) => saveResolved(threadId, resolved),
    onDelete: (threadId) => removeThread(threadId),
  }}
  trackChanges={{
    enabled: tracking,
    currentUser: { id: "sam", name: "Sam Chen" },
    onToggle: setTracking,
    onAccept: (change) => recordDecision(change, "accept"),
    onReject: (change) => recordDecision(change, "reject"),
  }}
  collaboration={{
    user: { id: "sam", name: "Sam Chen", color: "#0972d3" },
    peers,
    onDocument: (nextHtml) => broadcast(nextHtml),
    onPresence: (presence) => broadcastCaret(presence),
  }}
/>
```

`onDocument` fires for local edits. A remote document comes back through `content`. `peers[].offset` is a character offset; `null` hides that caret. Conflict handling stays in the host.

## Upload

Assign the endpoint that should receive files. The editor POSTs `multipart/form-data` and inserts the URL your API returns. It does not keep the file.

```tsx
<WysiwygEditor
  content={html}
  setContent={setHtml}
  upload={{
    endpoint: "/api/uploads",
    field: "file",
    headers: () => ({ Authorization: `Bearer ${token}` }),
  }}
/>
```

`upload` can also be the URL string, or `async (file) => url` when the request is not a plain POST. A successful response is JSON with `url`, `src`, or `href` (including `data.url` and `file.url`), a plain-text URL, or a `Location` header. Pass `readUrl` when the payload uses another shape. Images are inserted as `<img>`. Other files become links. Dropping a file, pasting a screenshot, and the Upload button in the image popover all use this endpoint. A paste that is a real document keeps its HTML.

Paste of plain text that is obviously Markdown (a heading, a fence, a task list, a table, or a list of at least two items) becomes HTML. One line such as `- item` stays a paragraph. Shift+paste is always plain text. `markdownToHtml` and `htmlToMarkdown` are exported for the same conversion outside the editor. Insertions are kept as text. Deletions become `~~struck~~`.

## Exports

```tsx
import {
  WysiwygEditor,
  ModernEditorComponent,
  DEFAULT_EDITOR_FEATURES,
  TICKET_EDITOR_FEATURES,
  CRM_EDITOR_FEATURES,
  KNOWLEDGE_BASE_EDITOR_FEATURES,
  NOTES_EDITOR_FEATURES,
  resolveFeatures,
  sanitizeHtml,
  processBindings,
  applyBindingsToElement,
  resolveBinding,
  CODE_LANGUAGES,
  DEFAULT_CODE_LANGUAGE,
  createCodeBlockHtml,
  highlightAllCodeBlocks,
  applyCodeBlockLanguage,
  normalizeCodeLanguage,
  markdownToHtml,
  htmlToMarkdown,
  looksLikeMarkdown,
  uploadFile,
  readUploadUrl,
} from "nodegeeks-react-wysiwyg-editor";
```

`ModernEditorComponent` edits the DOM directly and is experimental. `WysiwygEditor` is the supported editor. It uses `document.execCommand` for common formatting commands.

`sanitizeHtml` is the same cleaner the editor runs on paste and on inserted HTML. It drops `script`, `style`, `iframe`, `object`, `embed`, and related tags, blocks unsafe URLs and CSS, and keeps the markup described above.

## Theming

Defaults line up with Cloudscape (Ember-like font stack, `#0972d3` focus, `#7d8998` borders). Override the variables on any ancestor:

```css
:root {
  --wysiwyg-border: #7d8998;
  --wysiwyg-border-focus: #0972d3;
  --wysiwyg-focus-ring: rgba(9, 114, 211, 0.35);
  --wysiwyg-bg: #ffffff;
  --wysiwyg-toolbar-bg: #f2f3f3;
  --wysiwyg-text: #0f141a;
  --wysiwyg-muted: #5f6b7a;
  --wysiwyg-font: "Amazon Ember", "Helvetica Neue", Roboto, Arial, sans-serif;
  --wysiwyg-binding-bg: #f2f8fd;
  --wysiwyg-code-bg: #f4f4f4;
}
```

## Demo

```bash
npm install
cd example && npm install && npm run dev
```

Open http://localhost:5173. The Cloudscape demo has tabs for a ticket reply, a CRM email, a knowledge-base article, task notes, and a web-builder block. Existing end-to-end playgrounds stay at `/wysiwyg-editor` and `/dom-editor`.

GitHub Pages builds this app with `VITE_BASE_PATH=/react-wysiwyg-editor/` from `.github/workflows/pages.yml`. In the repository settings, set Pages to deploy from GitHub Actions.

## Security

Treat saved HTML as untrusted when you render it outside the editor. Run it through `sanitizeHtml` again if anything else can write that string. The cleaner removes executable tags and blocks `javascript:` URLs and unsafe CSS.

## Development

```bash
npm test
npm run lint
npm run build
npm run demo:dev
npm run test:e2e:playwright
npm run test:coverage
```

The Playwright suite covers the playground and the Cloudscape demo: turning each format on and off, lists, tables, paste, shortcuts, comments, tracked changes, and HTML sanitization.

`npm run test:coverage` instruments the demo, runs Jest and Playwright, and fails if Playwright line or statement coverage of `src` is below 100%. The HTML report is written to `coverage/e2e-report`.

`npm publish` runs `prepublishOnly`, which is lint, test, and build. The published tarball contains `dist/`, `README.md`, `CHANGELOG.md`, and `LICENSE`. Entry points are `dist/index.cjs` (CommonJS), `dist/index.esm.js` (ESM), `dist/index.d.ts`, and `dist/styles.css`.

Node 16 or newer. The package is MIT, © NodeGeeks.

## Credits

Toolbar icons are from [Tabler Icons](https://tabler.io/). Code highlighting uses [Prism.js](https://prismjs.com/) (MIT).
