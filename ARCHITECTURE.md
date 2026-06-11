# Traffic Intersection — Architecture

## Overview

A real-time traffic intersection simulator with a Pixi.js canvas client and a Node.js backend that share state over Socket.io. The domain model lives in a shared package so types stay consistent across client and server.

```
┌─────────────┐     Socket.io      ┌─────────────┐
│   Client    │ ◄────────────────► │   Server    │
│  Vite+Pixi  │   intersection     │  Node (raw) │
│             │   state events     │             │
└──────┬──────┘                    └──────┬──────┘
       │                                  │
       └──────────► shared ◄──────────────┘
                    (types + domain)
```

## Tech Stack

| Layer      | Choice                     | Notes                                  |
| ---------- | -------------------------- | -------------------------------------- |
| Language   | TypeScript                 | Strict mode, ESM throughout            |
| Bundler    | Vite                       | Client dev server and production build |
| Linting    | ESLint + typescript-eslint | Successor to TSLint (deprecated)       |
| Formatting | Prettier                   | Enforced on commit                     |
| Testing    | Vitest                     | Unit tests for domain logic            |
| Backend    | Raw Node.js                | No framework; `http` + Socket.io       |
| Realtime   | Socket.io                  | Client and server                      |
| Rendering  | Pixi.js                    | Canvas-based intersection UI           |
| Modules    | ESM                        | Single root `package.json`             |

## Project Layout

```
├── client/          # Vite app root — Pixi renderer, Socket.io client
├── server/          # Node process — IntersectionController, Socket.io server
├── shared/          # Domain types, Intersection, phases, snapshots
├── vite.config.ts   # Dev server + /socket.io proxy to backend
├── package.json     # Single package for all dependencies and scripts
├── ARCHITECTURE.md
├── LLM_LOG.md
└── .cursor/rules/   # Cursor agent conventions
```

In development, the Vite dev server proxies `/socket.io` to the backend on port 3001 so the browser uses same-origin requests and CORS is not required.

### `shared`

Pure TypeScript domain layer with no I/O dependencies.

- **Types**: `MainLight`, `LeftTurnLight`, `LaneType`, `DirectionType`, phase definitions
- **Intersection**: holds four `Approach` instances; exposes `snapshot()` for rendering
- **IntersectionController**: owns the intersection, advances phases on `tick()`
- **Light**: generic wrapper for light state transitions

### `server`

- Creates an `http.Server`, attaches Socket.io
- Runs `IntersectionController.tick()` on an interval
- Broadcasts `intersection:state` snapshots to connected clients
- Listens for client events (walk button, sensor updates — future)

### `client`

- Vite entry loads Pixi.js `Application` bound to a `<canvas>`
- Connects to the server via Socket.io
- Renders approaches, lanes, lights, and cars from snapshot data
- Sends user input (walk button presses) back to the server

## Domain Model

See `INTERSECTION.md` for feature requirements. Core entities:

| Entity                   | Responsibility                                                                   |
| ------------------------ | -------------------------------------------------------------------------------- |
| `Lane`                   | Lane type (left / straight / right)                                              |
| `Approach`               | One side of the intersection: direction, main light, left-turn light, four lanes |
| `Phase`                  | Named timing window with valid light states per direction                        |
| `Intersection`           | Four approaches; `snapshot()` for the renderer                                   |
| `IntersectionController` | Phase timer; `tick()` advances when duration elapses                             |

### Phase Order

| Phase              | Duration | N/S main | N/S left | E/W main | E/W left |
| ------------------ | -------- | -------- | -------- | -------- | -------- |
| NS_GREEN_STRAIGHT  | 15s      | green    | red      | red      | red      |
| NS_YELLOW_STRAIGHT | 4s       | yellow   | red      | red      | red      |
| ALL_RED            | 3s       | red      | red      | red      | red      |
| NS_GREEN_LEFT      | 15s      | red      | green    | red      | red      |
| NS_YELLOW_LEFT     | 4s       | red      | yellow   | red      | red      |
| ALL_RED            | 3s       | red      | red      | red      | red      |
| EW_GREEN_STRAIGHT  | 15s      | red      | red      | green    | red      |
| EW_YELLOW_STRAIGHT | 4s       | red      | red      | yellow   | red      |
| ALL_RED            | 3s       | red      | red      | red      | red      |
| EW_GREEN_LEFT      | 15s      | red      | red      | red      | green    |
| EW_YELLOW_LEFT     | 4s       | red      | red      | red      | yellow   |
| ALL_RED            | 3s       | red      | red      | red      | red      |

## Data Flow

1. Server starts with a default phase schedule and empty intersection.
2. Every tick (e.g. 100 ms), the controller checks elapsed time against the current phase duration.
3. On phase change or periodic heartbeat, the server emits a snapshot.
4. Client receives the snapshot, updates Pixi display objects.
5. User interactions emit events; server updates domain state and re-broadcasts.

## Development

```bash
npm install
npm run dev        # client + server concurrently
npm run lint       # ESLint across all packages
npm run format     # Prettier check
npm run test       # Vitest
npm run build      # production client build
```

## Design Principles

- **SOLID**: single-responsibility classes; controller orchestrates, intersection stores state
- **Small types**: no `any`; model the domain with minimal union types
- **Simplicity first**: smallest change that satisfies the feature
- **No God objects**: split rendering (client) from simulation (server/shared)
