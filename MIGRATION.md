# Auréa TypeScript migration

The baseline is `23fe81c` on main. The migration branch runs Vite, React, TypeScript, Fastify, Zod, TanStack Query, Zustand and Workbox. Drizzle describes the existing SQLite tables. The database layout and revision protocol are unchanged.

The stack is in place through phase 7, with partial UI conversion. The remaining JavaScript controller still manages editor, grid and Playground interactions. Move those into typed components incrementally, retaining the browser baselines. The checklist tracks verification and follow-up work. Phases 8 and 9 remain separate.

## Target architecture

Keep a single self-hosted Node application, one npm project and one SQLite source of truth. Use strict TypeScript across the browser, server and shared code. Preserve the existing appearance and desktop and iPhone workflows.

```text
src/
  client/        React features, shared UI, design tokens, API client, offline cache
  server/        Fastify routes, services, repositories, networking, backups
  domain/        Inventory, beauty, fashion, hair and styling rules
  engines/       Colour, photography, recommendations and coordination
  shared/        API contracts, validation and serialization
assets/          Branding, decorations, fonts and licences, icons, illustrations, patterns
tests/           Unit, integration, browser and synthetic fixtures
scripts/         Windows installation and launch tooling
migrations/      Versioned database migrations
Data/            Existing local databases, excluded from Git
Backups/         Existing private snapshots, excluded from Git
dist/            Reproducible build output, excluded from Git
```

- Keep domain rules and recommendation logic independent of the DOM, React, network and database. Pass typed inputs and a controllable random source to the engines.
- Let TanStack Query manage server data. Keep drafts and interactions in React state, using Zustand for state shared across views. Keep the offline snapshot read-only.
- Maintain shared Zod contracts at API, import and storage boundaries. Keep existing records readable through adapters.
- Keep user photos in SQLite. Only application-owned artwork belongs in `assets/`. Serve only public build outputs and explicit API routes.

## Phases

Each phase should leave a runnable application and a separate verified Git checkpoint.

### 0. Capture the baseline

- [ ] Verify a SQLite snapshot and portable export. Restore in an isolated directory and compare records, photo hashes, preferences and archive status.
- [x] Run `node smoke.cjs` and `node shared-test.cjs`. Capture repeatable Playwright baselines with synthetic data at desktop and 430 × 932 CSS pixels.
- [ ] Cover collection and compact grids, filtering, editor dialogs, shade library, Playground, wardrobe, hairstyles, archive and offline reopening. Record startup transfer size and render timings.

### 1. Establish TypeScript and asset layout

- [x] Introduce Vite, strict TypeScript, ESLint, Prettier and Vitest. Move source and artwork incrementally into `src/` and `assets/`.
- [ ] Preserve existing entry points while updating Windows scripts, startup shortcut, icon path, asset URLs, service worker and test harness together.
- [ ] Verify development reload, production startup without internet, HTTPS on the existing phone address and an upgrade from a previously cached app.

### 2. Define domain types and contracts

- [ ] Model category-specific fields with discriminated unions. Share validation for shades, photos, stock, archive, sets, accessory quantities and hairstyle preferences.
- [ ] Round-trip old and current JSON backups through adapters. Check stable IDs, saved picks, photo references, optional fields and missing values without rewriting the live database.

### 3. Extract engines

- [ ] Extract OKLab/OKLCH conversions, shade matching and ordering, calibration, sampling and pan detection. Keep Canvas operations at the browser boundary.
- [ ] Extract makeup selection, instructions, prep order, fragrance scoring and hairstyle matching. Separate aesthetic profiles from algorithms.
- [ ] Compare outputs against baseline fixtures using seeded randomness. Test unavailable products, palette constraints, clear products, accessory substitutions and incomplete inventories.

### 4. Modularize the backend

- [x] Move HTTP handlers into Fastify routes, services and repositories. Keep endpoints, revision polling, conflict responses, host and origin checks, certificates and backup scheduling compatible.
- [ ] Verify concurrent edits, rollback, thumbnail generation, deduplication and export against isolated SQLite databases.

### 5. Establish the React design system

- [ ] Extract CSS tokens and CSS Modules. Introduce shared buttons, dialogs, cards, filters, swatches, decorative elements and virtual grids.
- [ ] Compare screenshots and test focus, sticky controls, scroll locking, touch interactions, reduced motion and read-only states.

### 6. Migrate views incrementally

- [ ] Move collection and editor, shade library, Playground, wardrobe and hairstyles one view at a time. Share state ownership explicitly between migrated and remaining views.
- [ ] Verify CRUD, bulk actions, archive and restore, looks, backups, filters and preference persistence after each conversion.

### 7. Upgrade offline support and measure performance

- [ ] Generate a Workbox precache manifest. Publish each read-only inventory snapshot only after its media is available. Keep live writes and exports network-only.
- [ ] Test upgrades, interrupted sync, airplane mode, reconnect and cache replacement. Compare against phase 0 and verify on the actual iPhone before retiring the previous worker.

### 8. Migrate persistence separately

- [ ] Evaluate Drizzle with SQLite, normalized items, shades, photo references, sets and stock, plus validated JSON for category-specific attributes.
- [ ] Rehearse migration on a copy. Verify IDs, counts, links, photo hashes, preferences, archived items, backup imports and restoration before any live cutover.
- [ ] Introduce per-item revisions and API changes only with compatible clients and tested conflict handling. Keep portable export support.

### 9. Extend styling features

- [ ] Build the Fashion Playground and outfit engine. Define shared aesthetic, occasion, season, time and availability constraints.
- [ ] Coordinate makeup, outfits, hair accessories and fragrance through the concierge. Test partial inventories, locked choices, alternatives and explanations.

## Release and rollback

Run the existing suites until equivalent TypeScript tests cover their behavior. Add type checks, production builds and browser tests to each checkpoint. Keep private data, screenshots of personal inventory, certificates and exports out of Git.

Through phase 7, retain the database schema, backup compatibility, existing ports and offline browsing. Roll back an unsuccessful phase by redeploying the last verified code and matching assets. Verify cached clients reconnect. For phase 8, preserve the pre-migration database and rehearse restoring it with the matching application version. Reconcile any later writes before restoring an older snapshot.
