# Changelog

## 0.8.5

- Saved HTML can be rendered with `class="nodegeeks-react-wysiwyg-content"`. That class applies the editor's base content styles without editor chrome. `class="nodegeeks-react-wysiwyg-editor"` still applies those content rules. Host CSS can override either class.
- Aligning the DOM editor, or applying another block format to the whole document, keeps the editor in place. Alignment also writes the chosen text-align style.
- Playwright line and statement coverage of `src` is gated at 100%.
- Inserting a callout while the caret is already in one, or in a code block, places the new callout after that block, instead of nesting it inside.
- The image popover ignores a URL the sanitizer strips, including `javascript:` sources.

## 0.8.4

- Typing shortcuts and the slash menu work on a fresh empty document. Align Left replaces a previous alignment. Switching highlighter color keeps the selection. A comment thread stays open while you reply.

## 0.8.3

- Highlight toggles off when you apply the same marker color again. The choices are yellow, green, pink, orange, and blue, instead of a full color picker.

## 0.8.2

- The text-color picker applies once, when it closes, instead of recording every drag step for undo. Highlight (H) applies the highlight directly. The color swatch is the click target and is slightly taller.

## 0.8.1

- Blockquotes toggle off instead of nesting. Shift+Enter stays in the quote, Enter ends it, and Backspace at the start removes it. A quote is no longer inserted inside a code block.

## 0.8.0

- `upload` sends dropped, pasted, and chosen files to an endpoint the host assigns. Pass a URL, `{ endpoint, field, headers }`, or a function that returns the public URL. Images become `<img>`. Other files become links. The editor does not store the file.

## 0.7.0

- Comment anchors (`data-comment-id`) with a host `comments` adapter for create, reply, resolve, and delete. Thread text stays in the host.
- Track changes: while enabled, typing writes `<ins>` and delete writes `<del>` into the HTML the host already saves. Accept and reject update that HTML and notify the host.
- Live editing hook: `collaboration.onDocument` and `onPresence` for the host to broadcast, plus `peers` painted as carets. The host applies a remote document through `content`.
- Markdown in and out: `markdownToHtml`, `htmlToMarkdown`, and plain-text paste that is obviously Markdown
- Word paste keeps numbered and nested lists, titles, text inside `o:p`, and drawing images. Shift+paste stays plain text.

## 0.6.0

- Checklists, highlight color, and clear formatting
- Typing shortcuts (`# `, `- `, `1. `, `[] `, `` ``` ``) and a `/` insert menu
- `@` mention chips and merge-field chips that delete as one unit
- Find and replace
- Paste from Google Docs and Word keeps headings, lists, tables, and emphasis
- Table editing: rows, columns, header row, merge, and split
- Link and image popovers, including alt text and image width
- Callouts (note, warning, tip), a heading outline, and a word count with an optional limit
- Public docs for props, presets, shortcuts, saved HTML, and package exports (`README.md` ships with the npm package)

## 0.5.2

- Replace the native code-language `<select>` with an inline menu so every language is visible and selectable
- Language control is borderless with a transparent background

## 0.5.1

- Always show the code-block language dropdown on every code block (not only when the caret is detected inside it)
- Insert code blocks with the DOM so the language control is present immediately

## 0.5.0

### Code blocks
- Google Docs–style language picker on active code blocks
- Syntax highlighting via Prism.js (MIT) for a curated popular language set
- Plain-text paste, Enter, and Tab behave correctly inside code blocks
- Exported `CODE_LANGUAGES`, `createCodeBlockHtml`, and highlight helpers

## 0.4.0

### Capabilities for Cloudscape product suites
- `features` prop to enable/disable toolbar capabilities per surface
- Presets: `TICKET_EDITOR_FEATURES`, `CRM_EDITOR_FEATURES`, `KNOWLEDGE_BASE_EDITOR_FEATURES`, `NOTES_EDITOR_FEATURES`
- Insert merge-field variables at caret (`variables` prop)
- Headings, strikethrough, blockquote, code block, horizontal rule
- Form-friendly props: `placeholder`, `minHeight`, `maxHeight`, `readOnly`, `disabled`, `variant`, `onBlur`, `onFocus`
- Cloudscape-aligned CSS variables (`--wysiwyg-*`)

### Demo
- Cloudscape Design System multi-scenario demo in `/example`
- GitHub Pages workflow (`.github/workflows/pages.yml`)

## 0.3.0

### Packaging
- Emit TypeScript declaration files (`dist/index.d.ts`)
- Ship unhashed global `styles.css` (CSS modules were breaking consumer class names)
- Dual publish as ESM + CJS (`.esm.js` / `.cjs`) with correct `exports` map
- Add MIT `LICENSE`, repository metadata, and GitHub Actions CI
- Replace private CodeArtifact tarball URLs in the lockfile with the public npm registry

### Security & reliability
- Shared HTML sanitizer for paste/content insertion
- Block dangerous tags, URL schemes, and unsafe styles
- Fix selection jump after applying formatting (#6)
- Fix live data-binding updates on `ModernEditorComponent` (#5)
- Implement table insertion for the modern editor (no longer throws)

### API / docs
- Export `ModernEditorComponent`, `sanitizeHtml`, and binding helpers
- Document production usage and remove the “under development” banner
