# AI workflow note

## Tools

Claude Code (Claude Sonnet 5.6) in the Claude desktop app, for planning, code, tests, browser checks, deployment and drafting these notes.

## Where AI sped up the work

- Comparing stack and database options before any code was written
- Writing the data layer, API routes, editor UI and tests
- Driving a browser to check flows, including forcing a save conflict

## My decisions

- Asked for stack and database alternatives before starting, including Supabase
- Chose hosted Neon Postgres so the live link keeps data without manual upkeep
- Built the core first. After it was live, asked for every optional stretch item in the brief: presence, comments, version history, PDF export

## What was changed or rejected

- TypeScript 7 was installed by default and pinned back to version 5 before the first build, as a compatibility precaution
- The first editor design could show a cached old copy after using Back and then report a false conflict. It was changed to check the server version on open
- Real-time co-editing, SQLite (not persistent on Vercel) and Supabase (free projects pause when idle) were rejected
- Link support was turned off rather than shipped without URL safety checks
- The first interface looked basic and generic, so I asked for a redesign: card dashboard with search and filters, document outline, and clearer save status

## How correctness was verified

- Automated tests for access rules, history, comments, presence, stale saves, input validation, and import and export of `.md`, `.txt` and `.docx`
- TypeScript check and production build
- Browser check of sign-in, editing, autosave, the conflict warning, viewer mode, comments, version restore and presence, at desktop and phone widths
- Direct requests against the running server for import and export
