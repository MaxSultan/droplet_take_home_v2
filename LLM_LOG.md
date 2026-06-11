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

## 2026-06-10 — UI polish (arrows + light orientation)

**User:** Fix lane arrow orientation and keep E/W traffic lights vertically readable; skip flashing_orange demo.

## 2026-06-10 — Lane markings and American road layout

**User:** Implement lane fixes from `prompts/03-Lane-UI-fixes.md`.

**Agent:** Added `RoadView` with dashed lane dividers on approaches and solid lines through the intersection. Lane centers use right-side driving offsets (N/S horizontal, E/W vertical) so straight lanes align through the intersection.

## 2026-06-10 — Lane layout and signal fixes (browser verified)

**User:** Verify/fix right-side driving, left arrow directions, left-turn light position (3 bulbs, left of main), arrows before intersection.

**Agent:** Swapped lane halves to American right-side rules; fixed left/right arrow shapes in travel-local coords; replaced single-bulb turn signal with `LeftTurnTrafficLight` (3-stack + arrow, left of main). Browser agent verified all 4 criteria PASS.

## 2026-06-10 — Intersection beautification (reference sketch)

**User:** Implement `prompts/04-Lane-UI-fiexs2.md` — match reference sketch, keep traffic lights; 2-agent workflow.

**Agent:** Rescaled road (152px), grass background, medians between opposing flows, incoming/outgoing asphalt tint, per-lane stop bars, arrows before stop line, corrected N/E lane order for right-hand traffic, outgoing lane dashes. Designer agent provided prioritized polish list; applied top items.

## 2026-06-10 — Traffic light placement and arrow orientation

**User:** Implement `prompts/05-Traffic-Light-Fix-and-lane-arrows.md`.

**Agent:** Moved signals to lane-aligned world positions (left-turn at left lane, main at straight-lane midpoint). Fixed per-direction arrow rotations in world space. Moved arrows further upstream.

## 2026-06-10 — Various UI fixes (arrows, labels)

**User:** Implement `prompts/06-Various-UI-Fixes.md`.

**Agent:** Moved arrows closer to stop line and above lights in z-order for visibility. Fixed left-turn lane arrows to screen-left relative to each approach (N=left, S=right, W=up, E=down). Added red direction labels.

## 2026-06-10 — UI refinement (domain mirror)

**User:** Implement UI changes from `prompts/UI-refinement-02.md` — 4 approaches with 4 lanes each, directional arrows, realistic stacked traffic lights, OOP refactor.

**Agent:** Refactored `client/src/main.ts` into focused modules: `VerticalTrafficLight` (3-bulb main signal), `TurnArrowLight` (reusable left/right arrow bulb with `flashing_orange` blink), `LaneArrow` (per-lane direction indicators that turn green when movement is permitted), `ApproachView`, and `IntersectionView`. Lane permissions follow snapshot rules: main green → straight lanes, left light green → left lane.

## 2026-06-11 — Backend car simulation

**User:** Implement backend car simulation per `prompts/07-backend-cars.md` (Option B hybrid architecture).

**Agent:** Added `Car`, `CarFlowController`, `CarSpawner`, `lane-permission`, and `simulation-config` in `shared/`. Extended `Lane` with FIFO queue and single crossing slot; exposed `phaseElapsedMs` / `phaseRemainingMs` on `IntersectionController`. Wired spawner and flow ticks in `server/src/index.ts`. No client or snapshot shape changes.

## 2026-06-11 — Backend car simulation tests (Agent 2)

**User:** Write comprehensive Vitest tests for backend car simulation in `shared/src/`.

**Agent:** Added 6 test files (27 tests): `lane.test.ts`, `car.test.ts`, `lane-permission.test.ts`, `car-flow.test.ts`, `car-spawner.test.ts`, plus existing `intersection-controller.test.ts`. Tests align with Agent 1 API (`Lane.crossing`, `canStartCrossing`, `CarFlowController`, `simulation-config`). **26/27 pass.** One spec gap flagged: yellow-light entry when `phaseRemainingMs >= crossingMs` — `canStartCrossing` only permits green, so cars never start on yellow despite phase-time check in `CarFlowController`.

## 2026-06-11 — Multi-agent car simulation completion

**User:** Run three agents — implementer, test writer, code reviewer.

**Agent 1 (implementer):** Completed domain + server wiring (see prior entry).

**Agent 2 (tests):** 28 tests across 6 files; flagged yellow-light gating bug.

**Fix:** Updated `canStartCrossing` to allow green or yellow; `phaseRemainingMs >= crossingMs` gates actual departure. All **28/28** tests pass; lint and typecheck clean.

**Agent 3 (review):** Code is readable, well-factored, and safe by design — phase schedule never gives N/S and E/W green together; `ALL_RED` clearance + `phaseRemainingMs` prevent late entries. No critical bugs. Recommended follow-ups: phase-transition safety test, in-flight crossing test, end-to-end tick integration test, extend snapshot with car data before UI rendering.

## 2026-06-11 — Multi-car lane crossing capacity

**User:** Implement `prompts/08-backend-lane-fixes.md` — allow multiple cars crossing per lane with follow spacing; detect intersection capacity.

**Agent:** Replaced `Lane.crossing` with `Lane.crossings[]`. Added `lane-capacity.ts` with `occupiedCrossingLength`, `canFitAnotherCar`, and `maxCarsInIntersection` using 100ft crossing zone and 0.25 model-unit follow spacing. `CarFlowController` advances all crossing cars per tick and dequeues while capacity and lights allow. Added `lane-capacity.test.ts`; updated flow/lane/spawner tests. **34/34** tests pass.

## 2026-06-11 — Socket car events and queue rendering

**User:** Implement `prompts/09-backend-socket-message-passing.md` — socket messages for car enqueue/crossing and visual queues.

**Agent:** Extended `IntersectionSnapshot` with per-lane `queue` and `crossings` car data. Added `car:enqueued` and `car:crossing` socket events from server. Client logs enqueue/crossing events to console with length and crossingMs; `LaneCarsView` renders blue queue cars and orange crossing cars from snapshot state. **35/35** tests pass.
