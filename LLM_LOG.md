# LLM Conversation Log

## 2026-06-10 — Project bootstrap

**User:** Read `prompts/Architecture-01.md` and get started creating the project.

**Agent:** Set up the monorepo per the architecture prompt:

- Documented stack and layout in `ARCHITECTURE.md`
- Created npm workspaces: `shared`, `server`, `client`
- Configured TypeScript (ESM), Vite, ESLint (typescript-eslint successor to TSLint), Prettier, Vitest, Husky + lint-staged
- Implemented core domain types from `INTERSECTION.md`: `Lane`, `Approach`, `Phase`, `Intersection`, `IntersectionController`, `Light`
- Wired Socket.io server (phase tick loop) and Pixi.js client (road + traffic lights)
- Added Cursor rules in `.cursor/rules/` and this conversation log

## 2026-06-10 — Phase schedule correction

**User:** Phases were wrong in the readme; update them.

**Agent:** Updated `DEFAULT_PHASES` to match `INTERSECTION.md` — eight phases separating straight and left-turn movements for N/S and E/W, with straight lights red during protected left turns. Updated tests and `ARCHITECTURE.md`.

## 2026-06-10 — Phase schedule fix (yellow straight)

**User:** One more mistake in the phases; please update.

## 2026-06-10 — Single package + Vite proxy

**User:** CORS error when client runs on 5174; consolidate to single package.json, root vite.config with proxy.

**Agent:** Removed npm workspaces and per-package `package.json` files. Moved `vite.config.ts` to project root with `/socket.io` proxy to port 3001. Client connects via same-origin `io()`. Removed Socket.io CORS config from server.

## 2026-06-10 — ALL_RED clearance phases

**User:** Updated phases in `INTERSECTION.md` with an additional phase.

**Agent:** Added `ALL_RED` (3s) between each movement group in `DEFAULT_PHASES` — now 12 phases total. Updated tests and `ARCHITECTURE.md`.
