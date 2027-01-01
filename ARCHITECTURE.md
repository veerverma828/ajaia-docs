# Architecture note

## Priorities

The brief rewards depth over breadth. The order was: an editor that never loses work, sharing rules that are enforced on the server, then file import. Comments, version history and presence were added after the core was complete and deployed. Real-time co-editing was left out on purpose.

## Stack

| Part | Choice | Reason |
|---|---|---|
| App | Next.js and TypeScript | Frontend and API in one codebase with one deployment |
| Editor | TipTap (ProseMirror) | Reliable formatting and a structured JSON document |
| Database | Postgres (Neon), PGlite locally | Same SQL in both places, and no local setup |
| Hosting | Vercel | Free tier, direct fit for Next.js |

## Layout

- `lib/` holds all rules: access control, validation, import, export. It has no UI code and is what the tests cover.
- `app/api/` holds thin route handlers that read the user, call `lib/`, and turn errors into JSON.
- `components/` holds the dashboard, editor, toolbar, share dialog and autosave hook.

## Data model

Six tables: `users`, `documents` (content as `jsonb`, with a `version` number), `shares` (document, user, role), `versions`, `comments` and `presence`. Ownership is `documents.owner_id`.

## Decisions

- **Documents are stored as editor JSON, not HTML.** Formatting survives exactly, and the server checks every save against the same schema the editor uses.
- **Access is checked in the query.** One query returns a document only to its owner or a user it is shared with. Missing and forbidden both answer 404, so ids cannot be probed.
- **Optimistic concurrency.** A save carries the version it started from. If that is stale the server answers 409 and the user chooses which text to keep. This is much smaller than real-time merging and prevents silent loss.
- **Autosave sends one request at a time**, after 800 ms of inactivity, so each save builds on the previous one. Ctrl+S saves at once.
- **History is written in the same statement as the save**, so a save cannot succeed and lose the text it replaced. Restoring is an ordinary save, which keeps the replaced text.
- **Presence and comments are polled** every 5 seconds. Serverless hosting does not hold sockets open, and this needs no extra service.
- **Comments store the quoted text** rather than a position in the document. It is simple and survives edits, but does not highlight the passage.
- **Imports go through the editor schema**, so scripts and unsupported markup are dropped.

## Trade-offs

- Mock sign-in with an unsigned cookie keeps review fast. It is not secure and would be replaced first.
- Whole-document saves are simple but would not scale to very large documents or live co-editing.
- The schema is created on first use instead of through a migration tool.
