# Changelog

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

### API
- Export `ModernEditorComponent`, `sanitizeHtml`, and binding helpers
- Document production usage and remove the “under development” banner
