# Throughline — notes for Claude

See README.md for the product overview and layout.

## Commands
- `npm run dev` — dev server (Webpack; Turbopack is deliberately disabled in next.config.ts)
- `npm test` — vitest, covers `src/lib/impact.ts` and the pure canvas helpers in `src/lib/canvas/*` (geometry, card layout, drag math, frame throttle); add tests there for any change to graph walks, snapping, dragging, or card layout
- `npm run build` / `npm run lint` — verify before committing
- `npx prisma migrate dev` — apply schema changes; `npx prisma studio` to inspect data

## Conventions
- API routes in `src/app/api/**` are thin: validate input, call a function in `src/lib/api/*`, return `{ <resource> }` JSON. Keep Prisma calls out of route files.
- Client state is Zustand: `entityStore` (Map of entities + connections) and `canvasStore` (viewport, selection, tool mode). Components call the API with `fetch` and then update the store; there is no server-state library.
- Layers, entity types, per-type editable fields, and connection/status enums are defined once in `src/lib/entityTypes.ts`; never hardcode them in components. Connections must be same-layer or adjacent — enforced server-side in `lib/api/connections.ts`.
- Entity `data` is a JSON column; the per-type shapes are in `src/lib/types.ts`. New entities start with `data: {}`; a type's `fields` are optional and the inspector adds them on request. `STICKY` (`type: 'note'`) is the blank default that can be converted to any type on its layer.

- Workspace chrome lives in `src/components/Workspace/`. Panels are the same components on every screen size; `WorkspaceLayout` decides column vs. drawer/sheet using `useIsMobile()` (Tailwind `lg`, 1024px). Keep new UI usable at 400px wide.
- Chrome outside the canvas reaches zoom/pan through `canvasStore.viewActions`, registered by `LayerCanvas`.

## Known state
- Public site: `src/app/(marketing)/` (landing, privacy, terms — static, no session reads) with brand tokens in `globals.css` (`bg-paper`, `text-ink`, `l1`–`l4`). `globals.css` keeps `html/body` overflow hidden for the canvas; a scrolling page puts `page-scroll` on its root. Public paths are listed in `src/middleware.ts`; everything else requires sign-in. New users get a sample project (`lib/api/sampleProject.ts`, via Auth.js `events.createUser`).
- Auth: Auth.js v5 (`src/auth.ts`; edge-safe half in `src/auth.config.ts` for `src/middleware.ts`), JWT sessions, Prisma adapter, Google + Resend magic link (each enabled only if its env is set). Every API route calls `currentUserId()` from `lib/api/session.ts` (401 if signed out) and passes `userId` into `lib/api/*`, which scope all queries to `project.ownerId`; another user's resource is a 404. `createdBy` / `userId` are always the session user, never from the request body.
- Undo/redo: every canvas mutation goes through `src/lib/commands.ts` (which calls `src/lib/client/api.ts`) and pushes a Command onto `historyStore`. New mutations should follow that pattern rather than calling `fetch` directly.
- Change tracking: pure graph/diff logic in `src/lib/impact.ts` (shared with the client), Prisma glue in `src/lib/api/reconciliation.ts`, hooked into PUT and DELETE on `/api/entities/[id]`. A `ReconciliationStatus` row exists only while an entity is flagged. `ConflictResolution` and `ProjectSnapshot` are still schema-only.
- Canvas logic is split into `src/components/Canvas/hooks/*` and pure helpers in `src/lib/canvas/*`; keep `LayerCanvas.tsx` as composition + JSX.
- Canvas performance: nothing may write to `entityStore` (or other state `LayerCanvas` subscribes to) per pointer move. A card drag publishes its offset to the transient `stores/dragStore.ts` (rAF-throttled via `lib/canvas/frameThrottle.ts`), which only the dragged cards and their connections read; the entity store is written once on drop via `moveEntities`. Pan/pinch/wheel move the Konva stage directly and commit `viewport` when the gesture ends; the grid reads the stage transform when drawn. `EntityNode`, `ConnectionPath` and `OtherLayer` are memoised, so callbacks passed to them must be stable (read store state with `getState()` at call time) and visuals constant. Never subscribe to a whole store (`useXStore()` with no selector). Grid and ghosted layers live on a separate non-listening Konva `Layer`.
- Cards show title + description only (no truncation; type fields and tags live in the inspector), edited in place via `useCardTextEditing` + `CardTextEditor`; a new card opens in title editing via `canvasStore.requestTitleEdit`. The inspector opens only on request (card `⋯` button, Review badge, outline), never on plain selection. Every layer renders; non-current layers fade by distance via `layerOpacity()` in `Canvas/layerVisuals.ts`. Connection handles appear only in Connect mode. Card height is content-driven: `cardLayout()`/`entityHeight()` in `src/lib/canvas/cardLayout.ts` is the single source for it, and geometry (anchors, snapping, selection, minimap) reads height from there rather than a constant.
- Database is Postgres via `DATABASE_URL` (gitignored `.env`; see `.env.example`). Vercel runs `vercel-build`, which applies migrations before `next build`, over `DATABASE_URL_UNPOOLED` when set (Neon's pooler breaks Prisma's advisory lock). The old `prisma/dev.db` is obsolete.
