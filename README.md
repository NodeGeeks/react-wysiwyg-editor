# React WYSIWYG Editor

A feature-rich WYSIWYG editor for React with text formatting, templates, nested data bindings, and per-surface feature presets — designed to embed cleanly in Cloudscape apps (tickets, CRM, knowledge base, tasks, ops, web builder).

[![CI](https://github.com/NodeGeeks/react-wysiwyg-editor/actions/workflows/ci.yml/badge.svg)](https://github.com/NodeGeeks/react-wysiwyg-editor/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/nodegeeks-react-wysiwyg-editor.svg)](https://www.npmjs.com/package/nodegeeks-react-wysiwyg-editor)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

**Live demo:** after Pages is enabled, https://nodegeeks.github.io/react-wysiwyg-editor/  
**Local demo:** `npm run demo:dev` (Cloudscape multi-scenario app in `/example`)

## Features

- Rich text editing (bold, italic, underline, strikethrough, headings, lists, alignment, highlight, clear formatting)
- Checklists, callouts, link and image popovers, and table editing (rows, columns, header, merge)
- Typing shortcuts and a `/` insert menu, plus find and replace
- Code blocks with an inline language menu + Prism.js syntax highlighting (MIT)
- Paste from Google Docs and Word keeps headings, lists, tables, and emphasis
- Template support with live `{{path.to.value}}` chips
- `@` mentions and merge-field chips
- Heading outline and word count
- Per-surface `features` presets (ticket, CRM, knowledge base, notes)
- Cloudscape-friendly CSS variables (`--wysiwyg-*`)
- Undo / redo history
- HTML paste sanitization
- TypeScript types included
- Accessible `contenteditable` surface (`role="textbox"`)

## Installation

```bash
npm install nodegeeks-react-wysiwyg-editor
```

```tsx
import { WysiwygEditor } from "nodegeeks-react-wysiwyg-editor";
import "nodegeeks-react-wysiwyg-editor/styles.css";
```

## Usage

### Basic

```tsx
const [content, setContent] = useState("<p>Hello World!</p>");

<WysiwygEditor content={content} setContent={setContent} />
```

### Cloudscape product surfaces

```tsx
import {
  WysiwygEditor,
  TICKET_EDITOR_FEATURES,
  CRM_EDITOR_FEATURES,
  KNOWLEDGE_BASE_EDITOR_FEATURES,
  NOTES_EDITOR_FEATURES,
} from "nodegeeks-react-wysiwyg-editor";
import FormField from "@cloudscape-design/components/form-field";

<FormField label="Reply">
  <WysiwygEditor
    content={content}
    setContent={setContent}
    features={TICKET_EDITOR_FEATURES}
    placeholder="Write a reply…"
    minHeight={180}
    variant="borderless"
  />
</FormField>
```

### CRM email with merge fields

```tsx
<WysiwygEditor
  content={content}
  setContent={setContent}
  features={CRM_EDITOR_FEATURES}
  templates={templates}
  bindings={bindings}
  variables={[
    { label: "First name", path: "contact.firstName" },
    { label: "Company", path: "contact.company" },
  ]}
/>
```

### Theming (Cloudscape-aligned defaults)

Override CSS variables in your app:

```css
:root {
  --wysiwyg-border-focus: #0972d3;
  --wysiwyg-toolbar-bg: #f2f3f3;
  --wysiwyg-font: "Amazon Ember", "Helvetica Neue", Roboto, Arial, sans-serif;
}
```

## Props

| Prop | Type | Description |
|------|------|-------------|
| `content` | `string` | HTML content |
| `setContent` | `(html: string) => void` | Change handler |
| `bindings` | `Record<string, unknown>` | Values for `{{path}}` tokens |
| `templates` | `Template[]` | Named HTML templates |
| `variables` | `VariableOption[]` | Insertable merge fields |
| `mentions` | `MentionOption[]` | People, tickets, or articles offered from `@` |
| `wordLimit` | `number` | Soft word limit shown next to the count |
| `features` | `EditorFeatures` | Toolbar capability flags |
| `placeholder` | `string` | Empty-state hint |
| `minHeight` / `maxHeight` | `number \| string` | Editor sizing |
| `readOnly` / `disabled` | `boolean` | Lock editing |
| `variant` | `"default" \| "borderless"` | Useful inside Cloudscape FormField |
| `className` / `toolbarClassName` | `string` | Styling hooks |
| `onBlur` / `onFocus` | `() => void` | Form integration |
| `debug` | `boolean` | Selection debug panel |

### Feature presets

- `TICKET_EDITOR_FEATURES`
- `CRM_EDITOR_FEATURES`
- `KNOWLEDGE_BASE_EDITOR_FEATURES`
- `NOTES_EDITOR_FEATURES`
- `DEFAULT_EDITOR_FEATURES`

### Code blocks

Insert a code block from the toolbar. Click inside it to show a compact language menu (Plain text, JavaScript, TypeScript, Python, SQL, Bash, …). Highlighting uses [Prism.js](https://prismjs.com/) (MIT). The language is stored as `data-language` on the `<pre>` for consumers.

```tsx
import { CODE_LANGUAGES, createCodeBlockHtml } from "nodegeeks-react-wysiwyg-editor";
```

## Demo

```bash
npm install
cd example && npm install && npm run dev
```

The demo includes Cloudscape tabs for ticket reply, CRM email, knowledge base, task notes, and a web-builder block. Playgrounds for e2e remain at `/wysiwyg-editor` and `/dom-editor`.

## Security

Pasted and programmatic HTML is sanitized before insertion. Treat editor output as untrusted when rendering elsewhere.

## Development

```bash
npm test
npm run lint
npm run build
npm run demo:dev
```

## Note on `execCommand`

The primary `WysiwygEditor` still uses `document.execCommand` for common rich-text actions. `ModernEditorComponent` explores direct DOM editing and remains experimental.

## Credits

Icons from [Tabler Icons](https://tabler.io/).

## License

MIT © NodeGeeks — see [LICENSE](./LICENSE).
