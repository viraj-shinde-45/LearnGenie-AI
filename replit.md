# LearnGenie AI

An AI-powered learning assistant that helps students study smarter with personalized study plans, AI-generated quizzes, flashcards, a streaming chat tutor, progress analytics, and note-taking — all powered by Google Gemini.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/learngenie run dev` — run the frontend (port 20891)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `GEMINI_API_KEY` — Google Gemini API key

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 19 + Vite + Tailwind CSS v4 + shadcn/ui + framer-motion + recharts + wouter
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- AI: Google Gemini (via `@google/genai`, user-provided `GEMINI_API_KEY`)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/db/src/schema/learngenie.ts` — DB schema (source of truth for all tables)
- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for API contracts)
- `lib/api-client-react/src/generated/` — generated React Query hooks (do not edit manually)
- `lib/api-zod/src/generated/` — generated Zod schemas (do not edit manually)
- `lib/integrations-gemini-ai/src/client.ts` — Gemini AI client (uses `GEMINI_API_KEY`)
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/learngenie/src/pages/` — React page components
- `artifacts/learngenie/src/index.css` — theme variables (deep indigo primary, purple/amber accents)

## Architecture decisions

- Contract-first API: OpenAPI spec → Orval codegen → React Query hooks + Zod schemas. Never edit generated files.
- SSE for AI chat streaming: frontend uses raw `fetch` + `ReadableStream`, not the generated hook, since hooks don't support SSE.
- Gemini AI uses user's own `GEMINI_API_KEY` secret (not Replit proxy). The Gemini integration lib was patched to remove the Replit proxy requirement.
- All Gemini lib clients (main + image) use `GEMINI_API_KEY` directly — the image client was fixed from the Replit integration template default.
- `@google/genai` is declared as a direct dependency of both `lib/integrations-gemini-ai` and `artifacts/api-server` to prevent esbuild bundle resolution failures.

## Product

- **Landing page** — hero with feature highlights and CTA
- **Dashboard** — stats (study time, streak, quizzes, XP/level), Pomodoro timer, quick actions, recent activity
- **AI Tutor (Chat)** — streaming SSE chat with Gemini, conversation history, sidebar with conversation list
- **Study Planner** — AI-generated weekly study plans with subject/duration configuration
- **Quizzes** — AI-generated multiple-choice quizzes with timer, results, confetti on passing
- **Flashcards** — AI-generated flashcard sets with 3D flip animation, mastery tracking (new/learning/mastered)
- **Notes** — rich note-taking with create/edit/delete, search, and pinning
- **Progress** — recharts analytics (study time over time, quiz performance bar chart)
- **Profile** — weekly goal setting and account overview

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Run `pnpm --filter @workspace/api-spec run codegen` after any OpenAPI spec change before editing routes or frontend
- Run `pnpm run typecheck:libs` after changing any `lib/*` package before checking leaf artifacts
- Do not run `pnpm dev` at workspace root — use workflow restart instead
- SSE chat endpoint: POST `/api/chat/conversations/{id}/messages` — must use raw fetch, not the generated hook

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
