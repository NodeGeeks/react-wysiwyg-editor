# Editor demo (Cloudscape)

Interactive demo for `nodegeeks-react-wysiwyg-editor`, styled with the [Cloudscape Design System](https://cloudscape.design/).

The editor source is imported from `../src`, so this app shows the current repository rather than the last version published to npm.

## Scenarios

- **Ticket reply.** Compact composer: formatting, lists, checklists, links, images, quotes, code blocks, templates, and `@` mentions.
- **CRM / sales email.** Merge-field chips, templates, mentions, and a 180-word soft limit.
- **Knowledge base.** Headings, outline, checklist, warning callout, code block with a language control, and an editable table. The demo keeps comment threads, a track-changes toggle, one shared caret, and an upload hook in memory. Point `upload.endpoint` at your own API in production.
- **Task / ops notes.** Bold, italic, lists, links, and checklists.
- **Web builder block.** Full article tools plus merge fields for a landing-page block.

## Local

```bash
# from the repository root
npm install
cd example
npm install
npm run dev
```

Open http://localhost:5173. If that port is taken, Vite prints the next one.

## Production build

```bash
cd example
VITE_BASE_PATH=/react-wysiwyg-editor/ npm run build
```

`.github/workflows/pages.yml` runs that build and deploys it. In the repository settings, set Pages to GitHub Actions. The site is then https://nodegeeks.github.io/react-wysiwyg-editor/.
