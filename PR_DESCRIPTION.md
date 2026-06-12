# Traffic Intersection Simulator

## Summary

Real-time four-way intersection simulator with authoritative server-side simulation, Socket.io state sync, and a Pixi.js canvas client. Cars spawn, queue per lane, cross when lights and capacity allow, and animate along geometry-aware paths including smooth left/right turn beziers.

This PR also removes development-only debug tooling, shortens ALL_RED clearance to 0.5s, deletes unused constants, and renames cryptic variables for readability.

## Data Model

### Core entities (`shared/`)

| Entity                   | Role                                                                                                   |
| ------------------------ | ------------------------------------------------------------------------------------------------------ |
| `Intersection`           | Owns four fixed `Approach` instances (N/S/E/W). Exposes `snapshot()` for rendering.                    |
| `Approach`               | One road arm: direction, main light, left-turn light, four lanes (left / straight / straight / right). |
| `Lane`                   | Typed queue + in-flight crossings. Cars move queue → crossings → removed when complete.                |
| `Car`                    | Id, length, crossing timing (`crossingMs`, `crossingElapsedMs`, `clearanceMs`).                        |
| `Phase`                  | Named schedule window with per-direction light states and duration.                                    |
| `IntersectionController` | Advances phases on tick; applies light states from the active phase.                                   |
| `CarSpawner`             | Probabilistic car generation per tick.                                                                 |
| `CarFlowController`      | Dequeues head-of-line cars when lights permit, lane capacity allows, and enough phase time remains.    |

### Snapshots and events

The server broadcasts **`IntersectionSnapshot`** each tick:

- `phaseLabel`, `phaseElapsedMs`
- Per approach: light states, per-lane `type`, `queue[]`, `crossings[]`

Discrete events complement snapshots:

- **`car:enqueued`** — new car assigned to a lane (client starts enter animation)
- **`car:crossing`** — car left the queue and entered the intersection

### Phase schedule

12 phases cycling N/S straight → N/S left → E/W straight → E/W left, with **ALL_RED (0.5s)** clearance between each movement group. Conflicting movements never share green; yellow + ALL_RED provide clearance before the next group.

### Design tradeoffs

**Authoritative server + snapshot sync**

- _Why:_ Single source of truth prevents client/server drift; phase timing and crossing permission stay correct under load.
- _Tradeoff:_ Client animation is reconstructive (events + snapshots), not a full physics sim. Extra client logic tracks pending cars and exit animations.
- _Still best?_ Yes for this scope. Client-side prediction would add complexity without much benefit for a deterministic traffic light sim.

**Shared package for domain logic**

- _Why:_ Types, phases, lane permission, and capacity rules are tested once and reused by server and client imports.
- _Tradeoff:_ Client imports domain types but not simulation tick logic — some lane/turn tables are duplicated in client layout code (`lane-layout.ts`).
- _Still best?_ Mostly yes. A future improvement would be exporting turn/outbound lane tables from `shared` to avoid client-only drift (we already hit this once with E/W turn direction mapping).

**Queue + crossings as separate collections**

- _Why:_ Clear separation between waiting and in-intersection state; capacity checks only inspect crossings.
- _Tradeoff:_ Snapshot must carry both arrays; client must reconcile pending enqueue events with backend ids.
- _Still best?_ Yes — maps cleanly to real intersection behavior.

**Uniform crossing duration**

- _Why:_ Simpler tuning and predictable phase clearance math (`clearanceMs` vs `phaseRemainingMs`).
- _Tradeoff:_ Longer cars don't take longer to cross visually in simulation time (only in queue spacing).
- _Still best?_ Acceptable for a take-home; length-aware crossing time would be the next realism step.

## UI

### Rendering stack (`client/`)

Pixi.js canvas (600×600) composed of layered views:

| Layer   | Component              | Responsibility                                                     |
| ------- | ---------------------- | ------------------------------------------------------------------ |
| Base    | `RoadView`             | Grass, asphalt, intersection box, lane markings                    |
| Traffic | `ApproachView` × 4     | Vertical/horizontal lights, turn arrows, lane arrows per direction |
| Cars    | `CarTrafficController` | Spawn, queue, crossing, exit animations                            |
| Overlay | Phase label            | Current phase name and elapsed seconds                             |

### Car animation

- **Entering:** Lerp from off-screen spawn to queue slot (`CAR_ENTERING_MS`)
- **Queued:** Position from bumper-to-bumper layout; head car turns orange when blocked by capacity
- **Crossing:** Straight paths follow lane centerlines; turns follow cubic beziers to outbound merge points with tangent-based rotation
- **Exiting:** Lerp from merge point off-screen after backend removes the car

Turn geometry lives in `turn-paths.ts` + `lane-layout.ts`; animation sampling in `car-paths.ts`. E/W turns required separate outbound lane mapping because travel axis differs from N/S (lane offsets swap axes).

### Client/server sync

Client listens for socket events, maintains local `TrackedCar` map, and reconciles against each snapshot. Cars removed from the backend while mid-exit play a short off-screen animation before destruction.

### UI tradeoffs

**Snapshot-driven lights, event-driven cars**

- _Why:_ Lights change every tick anyway; cars benefit from immediate enqueue/crossing feedback.
- _Tradeoff:_ Client state machine is non-trivial (`pendingByLane`, `wasCrossing`, exit phase).
- _Still best?_ Reasonable split. Pure snapshot-only rendering would simplify client code but feel laggy on enqueue.

**Bezier turn paths computed client-side**

- _Why:_ Server only models occupancy, not pixel coordinates. Keeps shared layer free of rendering concerns.
- _Tradeoff:_ Turn path bugs are client-only; requires dedicated client tests (`car-paths.test.ts`).
- _Still best?_ Yes — rendering geometry doesn't belong in domain logic.

**Pixi.js imperative drawing**

- _Why:_ Good fit for canvas game-style updates; no React re-render overhead.
- _Tradeoff:_ View classes manually manage display objects; less declarative than DOM/React.
- _Still best?_ Yes for animated canvas at this scale.

## Test Plan

- [ ] `npm run test` — 65 domain + client path tests pass
- [ ] `npm run lint && npm run format` — clean
- [ ] `npm run dev` — intersection renders, cars spawn and cross all phases
- [ ] Verify ALL_RED transitions feel brief (~0.5s) between movement groups
- [ ] Confirm left/right turns from all four approaches follow smooth curves and merge onto correct outbound lanes
- [ ] Confirm no `?debug` query param or console debug overlay remains
