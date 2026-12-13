# Throughline

*Plan products from the foundation up.*

Throughline is a product planning board of cards in four stacked layers. Layer 1, Jobs & Objectives, is the protected foundation: what must stay true, with no solutions in it. The layers above it are decisions made to serve that foundation, and typed connections trace each one back down to it. The public site (`/`) explains the idea; signed-in users build their own maps under `/projects`.

## Layers

| Layer | Name | Colour | Contains |
|---|---|---|---|
| 4 | Interface Design | blue | Screens and components that deliver each interaction |
| 3 | Interactions | green | Interaction flows and information architecture |
| 2 | Specifications | purple | Functional specs, content requirements, system needs |
| 1 | Jobs & Objectives (foundation) | orange | User jobs, business objectives, secondary considerations |

Every stacked depiction (layer nav, landing visuals, logo) shows layer 4 at the top and the foundation at the bottom.

Entities live on one layer. Connections (`SUPPORTS`, `DERIVES_FROM`, `CONFLICTS_WITH`, `INFORMS`) may link entities on the same or an adjacent layer. The canvas shows the current layer in full with every other layer ghosted behind it, fading with distance (nearer layers draw over farther ones). Everything is coloured by layer — 1 orange, 2 purple, 3 green, 4 blue — and faded layers keep their colours, so the stack reads by colour.

Connections are curves between the facing sides of their two cards (top/bottom when the cards are mostly stacked, left/right when mostly side by side). A same-layer connection is drawn in its layer's colour; a cross-layer one blends from the source layer's colour to the target's. The type is shown by line shape, not colour: `SUPPORTS` solid, `DERIVES_FROM` solid with an arrowhead at the target, `INFORMS` long dashes, `CONFLICTS_WITH` short ink dashes with an ✕ block at the midpoint. A selected connection turns ink and thicker.

A card above layer 1 is **untraced** when no chain of connections leads from it down to a layer-1 card, each step going to the same layer or one layer lower (either direction; `CONFLICTS_WITH` doesn't count). Untraced cards get a dashed border and an `UNTRACED` tag, and the inspector says so (`untracedEntityIds` in `src/lib/impact.ts`).

## Change tracking

Editing an entity's content (title, description, data, tags, status) records a `ChangeEvent` and flags every entity reachable through connections to a *higher* layer as `DOWNSTREAM_IMPACT`. Flagged entities get a yellow `REVIEW` tag on the canvas and appear in the sidebar's **Review** tab, where they can be jumped to or marked as reviewed. Deleting an entity flags every entity it was directly connected to (any layer, either direction) plus its downstream set. Editing a flagged entity clears its own flag. Moving entities never counts as a change. With one entity selected, the Review tab also previews what a change to it would affect.

## First run

A new account has no projects and no `onboardedAt`, so `/projects` creates **My first map** and opens it on the foundation layer with a docked guide: add a card, a user need and a business objective on layer 1, go up a layer, then connect a specification down to the need. Each step completes by itself from what is on the map, so a reload resumes where you left off. Finishing or **Skip guide** sets `onboardedAt`, and the guide doesn't return. Accounts that existed before the guide are marked onboarded by the migration.

## Stack

- Next.js 15 (App Router) · React 19 · TypeScript · Tailwind v4
- Konva / react-konva for the canvas
- Zustand for client state (`src/stores`)
- Prisma 6 + Postgres (Neon on Vercel; any Postgres locally)

## Getting started

```bash
cp .env.example .env         # set DATABASE_URL, AUTH_SECRET, and Google and/or Resend keys
npm install                 # postinstall runs prisma generate
npx prisma migrate dev      # applies prisma/migrations to that database
npm run dev                 # http://localhost:3000
npm test                    # vitest: pure geometry, card layout, impact-analysis and guide-step helpers
```

## Workspace layout

- **Top bar** — back, project name (click to rename), undo/redo, zoom, Review badge, a `⋯` menu (rename, export JSON, delete project), and the account menu (sign out).
- **Layer nav** (floating, top-left of the canvas) — shows the current layer; the layers icon expands it into a stack of all four (layer 4 at the top, the foundation at the bottom) with entity/flag counts, plus an eye toggle for the ghosted other layers. The outline toggle sits directly beneath it.
- **Tool strip** (floating, bottom-centre) — Select (V), Pan (H), Connect (C), Add (creates the layer's default type; the chevron picks another), snap-to-grid, zoom to fit. While connecting, a status pill above it says what to do next, and after a connection is made a short "Connected A → B" notice offers Undo.
- **Outline** (left) — searchable list of the current layer's entities grouped by type; searching spans all layers.
- **Inspector** (right) — the selected entity (all fields, connections, review state, what depends on it), the selected connection (type, strength, rationale), or the review queue when nothing is selected. It opens only on request — a card's `⋯` details button (shown on hover/selection, always on touch), the Review badge, the outline, or double-clicking a connection — and then follows the selection; closing it keeps the selection.
- **Connecting** — in Select mode, hover or select a card to show its edge handles (on touch: select the card); drag from a handle and release on another card. Or use Connect mode (C) and tap a source card, then a target. Either way, cards you can connect to are outlined and the rest are dimmed; cards on the neighbouring layers that you can connect to are brought forward and labelled with their layer, so you can connect across layers without switching.
- **Cards** (Slab style: white, square, 1px ink border) have a band in their layer's colour, a mono label with the layer number and type (`02 · FUNCTIONAL SPEC`, plus any `REVIEW` / `UNTRACED` tags), then the title and description, and grow to fit them. Double-click (double-tap) the title or description to edit it in place — Enter saves a title, Ctrl/Cmd+Enter or clicking away saves a description, Esc cancels; double-click below the title to add a description. Type fields and tags are edited in the inspector.

On screens narrower than 1024px the outline becomes a drawer, the inspector a bottom sheet, and the canvas supports one-finger pan, pinch zoom, and double-tap to edit a card's text.

## Project layout

```
src/app/(marketing)/     public landing, privacy, terms
src/app/signin/          Auth.js sign-in pages (src/auth.ts, src/middleware.ts)
src/app/                 app routes and API handlers (app/api/{projects,entities,connections})
src/components/Marketing/ landing-page visuals, logo, brand tokens
src/components/Workspace/ header, layer nav, tool strip, outline, inspector, responsive layout
src/components/Canvas/   Konva canvas: LayerCanvas + hooks, EntityNode, ConnectionPath, minimap, grid
src/components/Projects/ project grid, canvas host, review queue
src/hooks/               keyboard shortcuts, clipboard, media queries
src/stores/              zustand stores (entities, canvas, history, ui)
src/lib/entityTypes.ts   layers, entity types, and their editable fields — single source of truth
src/lib/api/             Prisma data-access functions used by the API routes
src/lib/types.ts         shared entity/connection types
prisma/schema.prisma     data model
```

## Canvas shortcuts

- Scroll to zoom, drag empty space (or hold Space) to pan, `0` to zoom-to-fit
- Click / shift-click / drag-rectangle to select; drag to move selection
- Alt-drag to duplicate; `Ctrl+C` / `Ctrl+V` / `Ctrl+D`; `Delete` to remove
- `Ctrl+Z` undo, `Ctrl+Shift+Z` / `Ctrl+Y` redo (moves, edits, creates, deletes, paste)
- Drag from a card's edge handle to another card to connect them
- Connect tool (C): click a source card, then a target; Esc cancels (press again to leave Connect mode)
- V / H switch to Select / Pan
