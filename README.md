# React WYSIWYG Editor

A feature-rich WYSIWYG editor for React with text formatting, templates, and nested data bindings.

[![CI](https://github.com/NodeGeeks/react-wysiwyg-editor/actions/workflows/ci.yml/badge.svg)](https://github.com/NodeGeeks/react-wysiwyg-editor/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/nodegeeks-react-wysiwyg-editor.svg)](https://www.npmjs.com/package/nodegeeks-react-wysiwyg-editor)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

## Features

- Rich text editing (bold, italic, underline, lists, alignment)
- Text color and font size controls
- Link and image insertion
- Table insertion
- Template support with live variable bindings
- Undo / redo history
- HTML paste sanitization
- TypeScript types included
- Accessible `contenteditable` surface (`role="textbox"`)

## Installation

```bash
npm install nodegeeks-react-wysiwyg-editor
# or
yarn add nodegeeks-react-wysiwyg-editor
```

## Usage

### Basic

```tsx
import React, { useState } from "react";
import { WysiwygEditor } from "nodegeeks-react-wysiwyg-editor";
import "nodegeeks-react-wysiwyg-editor/styles.css";

const MyEditor = () => {
  const [content, setContent] = useState("<p>Hello World!</p>");

  return (
    <WysiwygEditor
      content={content}
      setContent={setContent}
    />
  );
};
```

### Templates and bindings

```tsx
import React, { useState } from "react";
import { WysiwygEditor } from "nodegeeks-react-wysiwyg-editor";
import "nodegeeks-react-wysiwyg-editor/styles.css";

const MyAdvancedEditor = () => {
  const [content, setContent] = useState("");

  const templates = [
    {
      name: "Welcome Email",
      content: "<h1>Welcome {{user.firstName}}!</h1><p>Glad you're here at {{company.name}}.</p>"
    }
  ];

  const [bindings, setBindings] = useState({
    user: { firstName: "John" },
    company: { name: "TechCorp" }
  });

  return (
    <WysiwygEditor
      content={content}
      setContent={setContent}
      templates={templates}
      bindings={bindings}
    />
  );
};
```

### Experimental DOM editor

`ModernEditorComponent` uses direct DOM manipulation instead of `document.execCommand` for formatting. It is available but still evolving.

```tsx
import { ModernEditorComponent } from "nodegeeks-react-wysiwyg-editor";
import "nodegeeks-react-wysiwyg-editor/styles.css";

<ModernEditorComponent
  content={content}
  setContent={setContent}
  templates={templates}
  bindings={bindings}
/>
```

## Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `content` | `string` | Yes | HTML content shown in the editor |
| `setContent` | `(content: string) => void` | Yes | Called when content changes |
| `bindings` | `Record<string, unknown>` | No | Values for `{{path.to.value}}` tokens |
| `templates` | `Template[]` | No | Named HTML templates |
| `debug` | `boolean` | No | Shows selection debug panel |

### Template object

| Property | Type | Description |
|----------|------|-------------|
| `name` | `string` | Template label |
| `content` | `string` | Template HTML (may include `{{bindings}}`) |

## Keyboard shortcuts

- Ctrl/Cmd + B — bold
- Ctrl/Cmd + I — italic
- Ctrl/Cmd + U — underline
- Ctrl/Cmd + Z — undo
- Ctrl/Cmd + Shift + Z — redo

## Security

Pasted and programmatic HTML is sanitized before insertion:

- Disallowed tags are stripped
- Dangerous URL schemes (`javascript:`, etc.) are blocked
- Unsafe inline styles are rejected
- `target="_blank"` links get `rel="noopener noreferrer"`

Always treat editor output as untrusted HTML when rendering elsewhere (for example with DOMPurify on the display path).

## Development

```bash
npm install
npm test
npm run lint
npm run build
```

Example app:

```bash
cd example
npm install
npm run dev
```

## Note on `execCommand`

The primary `WysiwygEditor` still uses `document.execCommand` for common rich-text actions. Browser support remains broad, and migrating fully to custom DOM editing is an ongoing goal tracked by `ModernEditorComponent`.

## Credits

Icons from [Tabler Icons](https://tabler.io/).

## License

MIT © NodeGeeks — see [LICENSE](./LICENSE).
