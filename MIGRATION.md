# Auréa migration and maintenance

The reference baseline is commit `23fe81c`. The migration retains the Windows launcher, PC and phone URLs, portable exports, local artwork and offline browsing.

## Architecture

- `src/client/shell.tsx` mounts the React application and Query provider. `src/client/features/mount.ts` attaches typed interactions after the shell exists.
- `src/client/components` holds the shared dialog header, autocomplete field, collection and archive results, shade groups and Playground preparation panels. Zustand stores publish their view models. `styles/tokens.css` defines shared colours, gradients and materials.
- `src/client/features` separates editor, wardrobe, photo sampling, detection, filters, virtual grid, Playground, archive, gestures and synchronization. The session object holds working state for the native handlers. Canvas, card measurements, form rows and some generated markup still use DOM APIs. Keep ownership of a given subtree in one place.
- `src/shared` defines the Zod inventory and import contracts. `src/domain` and `src/engines` hold category rules, colour science, photography, styling, fragrance and hairstyle matching.
- `src/server` holds Fastify routes, Drizzle schema and queries, SQLite transactions, thumbnails and local networking. Vite builds the shell and Workbox worker from local sources and `assets/`.
- Personal illustrated hairstyle guides live outside the bundle in ignored `references/hair/`. Back up those documents separately. The in-app catalogue uses the packaged illustrations.

## Storage and concurrency

Products have an ordered position, a revision and category attributes. Stock, set names, shade positions and finish, and photo associations are separate records. Position -1 means the exterior, 0 the first interior and positive positions additional interiors. Photos remain content-addressed. The server verifies a lossless reconstruction before committing. A whole-collection JSON snapshot and the hair preferences remain available for compatibility.

A connected client sends a single changed item with its previous revision to `PUT /library/:id` when the item ID, order and preferences are stable. The server validates the resulting inventory and rejects a stale item with HTTP 409. Other changes use the revision on `PUT /library`. Never automatically retry a conflict. A disconnected client publishes its local snapshot only after all referenced media is available.

## Verification and recovery

Run from the repository root with the Node version described in README.

1. Run `npm run typecheck`, `npm run lint`, `npm run build`, `npm test` and `npm run test:e2e`. The server tests use disposable directories. Chrome checks the desktop and 430 × 932 layouts against synthetic baselines, including offline images, archive restoration and concurrent editing.
2. For an older installation, stop the server and retain the original SQLite database and a portable export. `node scripts/migrate-copy.mjs` reads the current database and emits a newly verified SQLite copy in Backups. It never activates the copy.
3. Run `node scripts/verify-migration.mjs <copy>` to check original photo hashes, item reconstruction, preferences and portable import. On an inventory containing at least two products with IDs, `node scripts/check-cutover.mjs <copy>` also rehearses conflicting and independent changes on an isolated duplicate.
4. Before activating, ensure the live database has not changed since copying. With the server stopped and no pending SQLite journals, retain the complete old database and put the verified copy at `Data/inventory.sqlite`. Restart and check the revision, inventory, photos and phone connection.
5. To roll back, stop the app and save the latest database separately. Reconcile later edits before restoring a matching database and code version. Rebuild with the corresponding lockfile. Avoid opening the converted file with an older writer that only updates the compatibility snapshot.

The December cutover verified 192 products, 419 shades and 356 original photos at revision 275. The PC verified the phone HTTPS listener using the configured certificate. Physical Safari testing of an installed copy and its cache upgrade remains a separate device check.

Fashion Playground and the cross-collection style concierge are future product features outside this migration.
