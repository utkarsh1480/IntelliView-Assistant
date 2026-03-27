# IntelliView — AI Interview Platform

## Overview

Full-stack AI-powered technical interview platform. Users can practice coding interviews with an AI interviewer, write and execute code, and receive automated performance evaluations.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (ESM bundle)
- **AI**: OpenAI GPT-5.2 via Replit AI Integrations
- **Frontend**: React + Vite, Tailwind CSS, shadcn/ui
- **Code Editor**: Monaco Editor

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server (auth, interviews, code, openai)
│   └── intelliview/        # React + Vite frontend (IntelliView app)
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   ├── db/                 # Drizzle ORM schema + DB connection
│   └── integrations-openai-ai-server/  # OpenAI integration via Replit AI
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Features

- **Authentication**: JWT-based register/login, protected routes
- **AI Interviewer**: Streaming chat with GPT-5.2, adaptive questions by topic/difficulty
- **Code Editor**: Monaco editor with multi-language support (JS, TS, Python, Java, C++, Go)
- **Code Execution**: Judge0 API integration (requires RAPIDAPI_KEY env var)
- **AI Code Evaluation**: GPT analyzes code for correctness, time/space complexity, score
- **Interview Reports**: Final score, strengths, weaknesses, AI feedback, hire recommendation

## API Routes

- `POST /api/auth/register` — Register user
- `POST /api/auth/login` — Login
- `GET /api/auth/me` — Get current user
- `GET /api/interviews` — List user's interviews
- `POST /api/interviews` — Create interview session
- `GET /api/interviews/:id` — Get interview with messages
- `POST /api/interviews/:id/messages` — Send message (SSE streaming)
- `POST /api/interviews/:id/complete` — Complete interview, generate report
- `POST /api/interviews/:id/code` — Submit code for execution + AI evaluation

## Database Schema

### Tables
- `users` — id, name, email, password_hash, role, created_at
- `interviews` — id, user_id, topic, difficulty, status, score, strengths, weaknesses, feedback, recommendation, created_at, completed_at
- `interview_messages` — id, interview_id, role, content, created_at
- `conversations` — OpenAI conversations table (from integration)
- `messages` — OpenAI messages table (from integration)

## Environment Variables

- `DATABASE_URL` — PostgreSQL connection string (auto-set by Replit DB)
- `AI_INTEGRATIONS_OPENAI_BASE_URL` — OpenAI proxy URL (auto-set by Replit AI)
- `AI_INTEGRATIONS_OPENAI_API_KEY` — OpenAI API key (auto-set by Replit AI)
- `RAPIDAPI_KEY` — (optional) RapidAPI key for Judge0 code execution
- `JWT_SECRET` — JWT signing secret (defaults to hardcoded string, set for production)
- `PORT` — Server port (auto-set per artifact)

## Development Commands

- `pnpm --filter @workspace/api-server run dev` — Run API server
- `pnpm --filter @workspace/intelliview run dev` — Run frontend
- `pnpm --filter @workspace/api-spec run codegen` — Regenerate API client from spec
- `pnpm --filter @workspace/db run push` — Push DB schema changes

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` with `composite: true`. Always typecheck from root:
- `pnpm run typecheck` — builds full dependency graph

## Notes

- Code execution (Judge0) requires a RAPIDAPI_KEY to actually run code. Without it, AI evaluation still works based on static code analysis.
- JWT_SECRET should be set as a proper secret in production via environment variables.
- Frontend routes: `/login`, `/register`, `/` (dashboard), `/interview/:id`, `/interview/:id/report`
