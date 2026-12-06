# Changelog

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
