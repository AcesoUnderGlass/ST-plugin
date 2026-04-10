# Statement Tracker — Chrome Extension

Chrome extension for submitting articles to the StatementTracking API. Click a button, and the server fetches the page, extracts AI-related quotes via LLM, and saves them for review.

## Install (no build required)

The `dist/` folder contains the ready-to-load extension. No Node.js, npm, or build step needed.

1. Open `chrome://extensions` in Chrome
2. Enable **Developer mode** (top-right toggle)
3. Click **Load unpacked**
4. Select the `dist/` folder from this project

That's it — the extension icon appears in your toolbar.

## Configuration

Click the extension icon → **Settings** (footer link), or right-click the icon → **Options**.

| Setting | Default | Description |
|---------|---------|-------------|
| API Base URL | `http://localhost:8000` | The StatementTracking API root. No trailing slash. |
| API Key | _(empty)_ | Optional Bearer token for future auth support. |

Use the **Test Connection** button to verify the API is reachable.

## How It Works

1. **On every page load**, the background service worker checks if the API is online and whether the current URL already exists in the database.
2. The badge icon updates: `!` (offline), `✓` (already tracked), or blank (ready to submit).
3. **Click the popup** to see the page status. If ready, click **Submit Article**.
4. The API fetches the page content, runs LLM extraction, and returns the result.
5. The popup shows the outcome: success (with quote count), skipped (with reason), or error (with retry).

## Supported URL Types

The server-side fetcher handles these automatically — just submit the URL as-is:

- HTML articles (any standard webpage)
- YouTube videos (`youtube.com/watch?v=...`)
- Twitter/X posts
- Bluesky posts
- Facebook posts
- C-SPAN transcripts
- PDF documents
- Google News redirect links

## Development (optional — requires Node.js)

Only needed if you want to modify the source TypeScript files in `src/`.

```bash
npm install
npm run build    # production build (minified) → dist/
npm run watch    # rebuild on file changes
npm run clean    # remove dist/
```

After building, reload the extension in `chrome://extensions` to pick up changes.
