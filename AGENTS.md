<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Daylab: design rules (read before any UI change)

The UI must never look AI-generated or template-made. Follow
`docs/design-system.md` (the system: colour, type, layout, components, motion — the values
that are in force), `docs/design/PRINCIPLES.md` (the principles and the checklist) and
`docs/design/VOICE.md` (copy in EN/RU), and run `npm run lint:design`.
