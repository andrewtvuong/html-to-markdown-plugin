# html-to-markdown-plugin

A Chrome Manifest V3 extension that converts the active tab into clean, LLM-ready Markdown. Everything happens locally in your browser — **no network calls, no remote scripts, no third-party servers**.

## What it does

- Click the toolbar icon → popup opens.
- Reads the active tab via `activeTab` permission only.
- Extracts the main readable content (Mozilla Readability + fallback heuristic).
- Converts to Markdown with a first-party DOM walker.
- Keeps inline links (any domain).
- Appends a **References** section listing same-domain links found in the content.
- Appends an **Images** section with alt text and absolute URLs.
- Appends a `Source: <url> — Captured: <ISO date>` footer.
- Provides **Copy Markdown** and **Download .md** buttons.

## Install (unpacked, for development)

1. Run the build once:
   ```bash
   nvm use            # node 22
   npm install
   npm run verify-vendor
   npm test
   npm run pack
   ```
   That produces `dist/staged/` (with `manifest.json` at its root and `vendor/` as a sibling). It also creates `dist/html-to-markdown-plugin-<version>.zip` for distribution.

2. Recommended: use a **separate Chrome profile** so the extension can't see anything in your normal browsing session:
   ```bash
   open -na "Google Chrome" --args --user-data-dir="$HOME/.chrome-html2md-dev"
   ```

3. In that Chrome window:
   - Go to `chrome://extensions`.
   - Toggle **Developer mode** on.
   - Click **Load unpacked**.
   - **Point it at `dist/staged/`** — not the repo root and not `src/` (which is missing `vendor/`).

4. Click the toolbar icon on any normal web page to convert.

## Threat model

What this extension does on a given page:

- Reads the DOM of the active tab (only when you click the icon — `activeTab` permission).
- Runs Mozilla Readability + a first-party Markdown converter, both locally.
- Writes the result to your clipboard (on Copy) or downloads a `.md` file (on Download, via a `Blob` URL — no `downloads` permission requested).

What it explicitly does **not** do:

- No outbound network requests — the popup makes zero `fetch`/`XHR` calls.
- No remote script loading — Readability is vendored and SHA-256-pinned (`scripts/vendor-hashes.txt`); `npm run verify-vendor` checks integrity.
- No telemetry, no analytics, no error reporting.
- No background service worker, no host permissions, no `<all_urls>`, no `tabs`, no `downloads`.
- Doesn't auto-fetch links the page references.
- Doesn't traverse iframes or shadow DOM in MVP (top frame, light DOM only).

Verify yourself: open the popup, right-click the extension icon → **Inspect popup** → DevTools **Network** tab → click the icon to convert. You should see only `chrome-extension://` resource loads, nothing outbound.

## Build / test

Local development is the primary path (Docker is provided but optional):

```bash
npm test               # vitest + jsdom unit + integration tests
npm run lint           # eslint
npm run verify-vendor  # SHA-256 check on vendored Readability
npm run pack           # produce dist/staged/ and dist/*.zip
```

Optional Docker path:
```bash
docker build -t html-to-markdown-plugin .
docker run --rm -v "$PWD:/app" -w /app html-to-markdown-plugin \
  bash -c "npm ci && npm run verify-vendor && npm test && npm run pack"
```

## Same-domain rule (important)

The References section uses **strict hostname equality** — no subdomain folding, no public-suffix logic. That means:

- `docs.example.com` is **not** the same as `example.com`.
- `www.example.com` is **not** the same as `example.com`.
- `blog.example.com` is **not** the same as `example.com`.

This is intentional: it's conservative, predictable, and avoids needing a public-suffix list. Cross-domain and cross-subdomain links are still rendered inline in the body — they just don't get listed in References.

## Link / image filtering

Filtered out of inline rendering, References, and Images entirely:

- Schemes: `javascript:`, `data:`, `blob:`, `mailto:`, `tel:`, `vbscript:`, `file:` (links).
- Schemes: `data:`, `blob:` (images).
- Pure `#fragment` anchors.
- Any URL that fails to resolve against the page URL.

`http://` and `https://` (after resolution) are accepted.

## Vendored code

`vendor/readability/Readability.js` is [mozilla/readability](https://github.com/mozilla/readability) v0.5.0, vendored under Apache 2.0. Its hash is pinned in `scripts/vendor-hashes.txt` and verified by `npm run verify-vendor`. License: `vendor/readability/LICENSE.md`.

## Project layout

```
src/                  Source for the extension
  manifest.json       MV3 manifest (activeTab + scripting only)
  popup/              popup UI (HTML/CSS/JS, CSP-safe ES module)
  content/extract.js  Injected: clone doc, run Readability, fallback strip, return JSON
  lib/                Pure modules (no chrome.*), unit-testable in jsdom
    markdown.js       DOM → Markdown walker
    filters.js        Link/image/same-domain predicates
    escape.js         Markdown text-node escaping
    dedupe.js         Stable, first-wins de-duplication
    assemble.js       Final string composition
  icons/              16/32/48/128 PNG placeholders
vendor/readability/   Pinned Readability.js + LICENSE + VERSION
scripts/              verify-vendor.sh, pack.sh, vendor-hashes.txt
tests/                vitest + jsdom unit + integration tests
Dockerfile            Optional containerized build/test
```

## Manual test guide

Once loaded unpacked in the dev profile, exercise these scenarios:

1. **Blog post** — convert a long-form article. Confirm H1, paragraphs, code blocks, lists, same-domain References, Images, and footer all render correctly.
2. **Docs page** — try an MDN page. Confirm fenced code blocks have language tags, GFM tables render with alignment, no `javascript:` URLs in References.
3. **Wikipedia article** — confirm citation footnote anchors (`#cite_note-*`) are stripped from References, References + Images are deduped.
4. **Browser-internal page** — open `chrome://settings` → click icon. Should show "This page can't be converted (browser/internal page)." with both buttons disabled.
5. **Chrome Web Store** — same friendly error path.
6. **Empty page** — go to a near-empty page (`data:text/html,<p>hi</p>` in the address bar). Either the fallback path succeeds or you get "Couldn't extract readable content from this page."
7. **Copy + Download parity** — Copy to clipboard, paste into an editor; then click Download; open the `.md` file; the two should be byte-for-byte identical.
8. **No network** — verify in DevTools Network tab on the popup that zero outbound requests occur during conversion.

## License

Apache License 2.0 — see `LICENSE`.
