# Editor demo (Cloudscape)

Interactive demo for `nodegeeks-react-wysiwyg-editor`, styled with [Cloudscape Design System](https://cloudscape.design/).

## Scenarios

- **Ticket reply** — compact support composer
- **CRM / sales email** — templates + live merge fields
- **Knowledge base** — headings, tables, code blocks
- **Task / ops notes** — minimal toolbar
- **Web builder block** — content blocks with variables

## Local

```bash
# from repo root
npm install
cd example
npm install
npm run dev
```

Open http://localhost:5173

## Production build

```bash
cd example
VITE_BASE_PATH=/react-wysiwyg-editor/ npm run build
```

GitHub Pages is published from this app via `.github/workflows/pages.yml`.
