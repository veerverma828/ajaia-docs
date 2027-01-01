# Ajaia Docs

A lightweight collaborative document editor: create, format, import, share and export documents.

**Live app:** https://ajaia-docs-pi-one-36.vercel.app

**Source:** https://github.com/veerverma828/ajaia-docs

## Try it in two minutes

There is no password. Pick a test user on the first screen.

| User | Email | Sample document "Welcome to Ajaia Docs" |
|---|---|---|
| Alice Chen | alice@example.com | Owner |
| Bob Singh | bob@example.com | Can edit |
| Carol Diaz | carol@example.com | No access |

1. Sign in as Alice, open the sample, format some text. The status shows **Saved**.
2. Click **Share**, add `carol@example.com` with **Can view**.
3. **Switch user** to Carol. The document is under **Shared with me** and is read-only.
4. Back on the dashboard, use **Import a file** with a `.txt`, `.md` or `.docx` file.

## What works

- Create, rename, edit, autosave, reopen and delete documents
- Bold, italic, underline, three heading levels, bulleted and numbered lists, undo and redo
- Import `.txt`, `.md` and `.docx` (UTF-8 text, up to 2 MB) as a new document
- Sharing by email with **viewer** or **editor** role, enforced on the server
- Warning when someone else saved first, so work is not silently overwritten
- Export to Markdown, or PDF through the browser's print dialog
- Comments with quoted text, resolve and delete
- Version history with preview and restore
- Live presence: who else has the document open and who is editing
- Search, filters, grid or list view, drag-and-drop import
- Document outline and word count
- Responsive layout for phones, tablets and desktops

## Run locally

Needs Node.js 20 or newer. No database to install.

```bash
npm install
npm run dev
```

Open http://localhost:3000. Data is stored in `./.data` by an embedded Postgres (PGlite). Delete that folder to reset.

To use a hosted Postgres instead, set `DATABASE_URL` (see `.env.example`). Tables and test data are created on first use.

```bash
npm test          # automated tests
npm run typecheck
npm run build
```

## Limitations

- **Sign-in is mocked.** Anyone with the link can choose any test user. Do not store private data.
- No real-time co-editing. Two people editing at once get a conflict warning and choose which version to keep.
- Import drops images, links and tables. Embedded images are not supported.
- A document is limited to 1 MB of content.
- Markdown has no underline, so export writes it as `<u>` tags.
- Presence and new comments are polled every 5 seconds, so they appear with a short delay.
- History keeps a copy when another person takes over, and at most once a minute while one person types. The list shows the latest 50.

## Next, with another 2-4 hours

1. Real sign-in (for example Auth.js) in place of the user picker
2. Real-time co-editing, so two people can type at once
3. Comments anchored to the text, replies and a suggestion mode
4. Links, tables and images, including on import
5. Browser end-to-end tests for the editor and sharing flows
