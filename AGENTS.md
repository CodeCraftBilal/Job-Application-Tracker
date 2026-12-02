<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project context — read `README.md` first

`README.md` is the source of truth for this project's structure, tech stack, architecture conventions, data model, env vars and known gaps. Read it before you start any task.

## Keep `README.md` up to date

When a **major change or upgrade** happens, update `README.md` in the same change, before you report the task as done. Major changes include:

- New, removed or renamed features, pages, API routes, services or component folders.
- Prisma schema changes or new migrations (update the Data Model section).
- Upgrades of major dependencies (Next.js, React, Prisma, NextAuth, Tailwind, Zod, Supabase) or changes to `next.config.ts` / `proxy.ts`.
- New, removed or renamed environment variables (also update `.env.example`).
- Changes to architecture conventions or key domain rules (statuses, auto-reject, resume limits, auth flow).
- Resolving or introducing items in the "Known Gaps / Tech Debt" section.

Small bug fixes, styling tweaks and refactors that don't change structure or behavior don't need a README update.
