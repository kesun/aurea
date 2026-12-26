# Auréa migrations, compatibility and cleanup

## Open work

Track all deferred cleanup here, including work that needs no database change. For each entry, record what remains, why it still exists, and how to verify that it can be removed. Close the entry when the cleanup and verification are complete.

### Browser Lookbooks

Each browser profile and installed app can have its own `aurea-lookbook` list. Open each one while connected with editing enabled. The importer merges saved entries by ID and skips exact name-and-look duplicates. It keeps the original key until a shared library response confirms the entries. Do not clear browser data before verification.

Remove the importer in `src/client/features/sync.ts` after every device and browser used to save looks has connected, the local keys are gone, and a fresh export contains the expected looks. Version 2 backups that predate Lookbook omit that field. Keep omission support while those backups are needed, then require the field on backup import.

## Completed Windows migration

The authoritative inventory moved from revision 530 (schema 1, Git `fcc8c1f`) to revision 531 (schema 2, Git `d2cfb00`). The stopped database was backed up and the changes rehearsed on a copy. Both inventories passed integrity and foreign key checks. All 245 products, 437 shades and 382 original photo hashes were preserved. The live result matched the rehearsal and the JSON export passed the import parser with all records and photos intact.

- Eight lace scrunchies now use Scrunchie, Elastic attachment, Lace decoration and their original Jumbo or Oversized size. Quantities and existing attributes were preserved. Only current accessory types and catalogue IDs are accepted. Retired hairstyle 38’s flags were discarded by request.
- Material names remain comma-separated. Review found no ambiguous values. Commas delimit tags and spaces within names are preserved. Editing, suggestions and JSON round trips covered multiword names.
- Selected aesthetics retain full strength unless a partial value is present in `aestheticWeights`. Mixed and full strengths passed sync, offline reload and import checks.
- The obsolete shell deletion and one-time transfer procedure were retired. The active photo cache remains. Desktop and mobile browser tests passed, and the installed phone passed the connected, offline and reconnect checks.

## Before changing inventory formats

1. Finish syncing all devices, stop the server, record the Git revision and create a separate, verified backup of the current inventory. Record inventory counts and checksums of the original photos.
2. Rehearse on a copy, then migrate the data and all callers together and remove obsolete compatibility code in the same change.
3. Compare inventory counts and original photo checksums with the backup. Verify editing, offline browsing, automatic synchronization and conflict detection on the PC and installed phone.

## Installed phone

After upgrading, reopen the installed app on home Wi-Fi until **Connected · Synced**. Reopen in airplane mode and check browsing, search, photos, Playground and read-only controls. Reconnect and confirm synchronization. Keep website data intact so the app can reuse cached photos.

## Recovery

Stop the server with `npm stop`. Preserve the current database separately and reconcile later edits before restoring. Verify the selected snapshot with `npm run verify:inventory -- <file>` using the matching checkout. Copy it to `Data/inventory.sqlite`, run `npm run verify:inventory`, restart with `npm start` and let each device sync.

- For schema 2, use a current verified snapshot. The first verified post-migration copy is `Backups/post-cleanup-r531-v2.sqlite`.
- For rollback, pair `Backups/stopped-fcc8c1f-r530.sqlite` with Git `fcc8c1f` and run `npm ci` before verification. Schema 1 databases and exports containing retired values require the previous code.

## Architecture

- `src/client/main.tsx` mounts the React tree inside the query provider. `App.tsx` connects the app to browser lifecycle events.
- `src/client/views` and `src/client/components` render the interface and handle interactions. Shared state lives in typed Zustand stores under `src/client/stores`. Local state and refs manage transient interactions such as sampling a photo.
- `src/client/features` contains feature logic, including filters, photo detection, Playground choices and synchronization. Test these modules directly with Vitest and exercise the rendered views through Playwright.
- `src/shared` defines the Zod inventory and import contracts. `src/domain` and `src/engines` hold category rules, colour science, photography, styling, fragrance and hairstyle matching.
- `src/server` holds Fastify routes, SQLite schema, queries and transactions, thumbnails and local networking. Vite builds the shell and Workbox worker from local sources and `assets/`.
- Personal illustrated hairstyle guides live outside the bundle in ignored `references/hair/`. Back up those documents separately. The in-app catalogue uses the packaged illustrations.

## Storage and concurrency

The server initializes schema 2 only on a new file. Existing files must match SQLite `user_version`. Increment this number for future incompatible changes and provide an explicit upgrade plan. `record_state` holds the collection revision. Products and shades have permanent IDs. Photos use ordered positions, with −1 for the exterior and 0 onward for interior photos. White balance belongs to each interior photo.

A new server generation on every start invalidates stale writers and forces a full refresh even when a restored revision is lower. Protocol 4 writes require the current generation. A single in-place edit uses `PUT /library/:id` with the item revision and base collection revision. A matching base receives just the edited product and new revision. A client behind other edits receives the full library. Other operations use `PUT /library` with the collection revision. A stale write returns HTTP 409. Never retry it automatically.

Run `npm run typecheck`, `npm run lint`, `npm run build`, `npm test` and `npm run test:e2e` for local verification. The isolated browser tests rehearse a cache upgrade and offline reconnect. Check an actual installed phone separately during deployment.
