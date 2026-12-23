# Auréa migrations, compatibility and cleanup

## Open work

Track all deferred cleanup here, including work that needs no database change. For each entry, record what remains, why it still exists, and how to verify that it can be removed. Close the entry when the cleanup and verification are complete.

### Inventory and compatibility on Windows

The Windows PC holds the authoritative inventory. Defer destructive conversions and removal of support for existing records until the inventory has been reviewed there.

- [ ] **Material tags.** The editor splits the stored `material` string on commas, preserving spaces inside names. Review ambiguous values before deciding whether to store a list. If converting, update the editor, bulk edits, suggestions, search, cards and styling together. Remove comma parsing from storage reads and verify that multiword materials survive editing and export.
- [ ] **Retired hairstyle preferences.** The 18 replaced styles keep their old preference keys in storage and exports so Windows records and backups remain readable. New styles use IDs 73–90 and start with no flags. After backing up the Windows inventory, review flags for `retiredHairIds`, transfer any desired preferences and remove retired keys. Remove the validation exception after checking backup imports, sync and offline reload.
- [ ] **Hair accessory types.** Older records can use names in `previousAccessories` in `src/domain/hairAccessories.ts`. Check photos and Attachment for ambiguous pieces such as bows. Record the fastening mechanism, Size and Decoration without losing existing details. Once no old types remain, remove the mapping, validation exception, editor option and hairstyle matching branch. Update fixtures and verify kit matches, quantities and saved items.
- [ ] **Aesthetic sliders.** Update the Windows app and refresh installed clients before sharing items with intermediate positions. Older validators reject `aestheticWeights`. Verify that checked items reopen at full strength and mixed positions survive sync, offline reload and export/import. The current format stores selected names in `aesthetics` and only partial strengths in `aestheticWeights`. Full strength intentionally has no weight entry. No conversion is required. If consolidating these fields later, preserve that meaning in the conversion and update filters and recommendations together.

### Other cleanup

- [ ] **Old offline shell.** The activation handler in `src/worker/worker.ts` deletes `aurea-shell-1` for older installations. Once all supported devices have upgraded, retire that deletion and the corresponding old-shell setup and assertion in `tests/e2e/app.spec.ts`. Keep the active `aurea-photos-1` cache. Verify offline browsing, photo reuse and reconnect on an installed phone.
- [ ] **Historical transfer instructions.** Once the Windows transfer and rollback checks are confirmed complete, retire the revision 297 procedure below. Keep current recovery instructions. This documentation cleanup does not require deleting any backups.

## Before changing inventory formats

1. Finish syncing all devices, stop the server, record the Git revision and create a separate, verified backup of the current inventory. Record inventory counts and checksums of the original photos.
2. Rehearse on a copy, then migrate the data and all callers together and remove obsolete compatibility code in the same change.
3. Compare inventory counts and original photo checksums with the backup. Verify editing, offline browsing, automatic synchronization and conflict detection on the PC and installed phone.

## Historical one-time Windows transfer

The revision 297 transfer below is historical. Do not replace the current Windows inventory with that file.

The application and SQLite file must be updated together. Keep the original PC database and the previous Git revision until the new installation and phone have been checked. The Windows transfer file is private and excluded from Git.

1. Finish edits on every device. Confirm the PC still matches the source copy. The prepared file was built from revision 296. If the PC has changed, pause before replacing anything.
2. Stop the PC server. Close the old minimized watcher window if present. Confirm that the app is no longer serving on port 4782. Do not replace a database with an active journal or WAL.
3. Record the previous Git revision with `git rev-parse HEAD`. Update the repository to the matching release and run `npm ci` with Node.js 24 or newer.
4. Copy `windows-r297.sqlite` into `Backups` on the PC. From the repository root run `npm run verify:inventory -- Backups/windows-r297.sqlite`. Expect schema 1, revision 297, 192 products, 419 shades and 356 photos.
5. Move the old `Data/inventory.sqlite` to a unique backup location. Copy the verified file to `Data/inventory.sqlite`. Keep the existing home configuration, certificates and phone URL. Thumbnails are rebuildable.
6. Run `npm run verify:inventory`, then `npm run startup:windows` to refresh the sign-in shortcut. Open `shell:startup` with Win+R and double-click `Aurea.lnk` to start it immediately. Use only one server instance.
7. Check the collection, photos and Playground at http://127.0.0.1:4782/. Export a new version 2 backup.

## Installed phone

Open the existing Home Screen icon on home Wi-Fi. Close and reopen it if the previous interface is still visible. Keep it open until **Connected · Synced**. The first upgrade requires a connection to the PC. The new worker removes the old shell cache and reuses existing photos. A complete version 2 inventory replaces the old offline snapshot only after the required images are available.

Reopen in airplane mode and check browsing, search, photos, Playground and read-only controls. Reconnect and check a new inventory change. Keep the app installed and retain its website data during the upgrade.

## Recovery

For a current snapshot, stop the server, verify the snapshot with `npm run verify:inventory -- <file>`, preserve the existing database separately and copy the verified file to `Data/inventory.sqlite`. Restart and let each device sync. For rollback to the old layout restore the old code and database together, then reinstall the matching dependencies. Reconcile any later edits first. There is no automatic historical converter.

## Architecture

- `src/client/main.tsx` mounts the React tree inside the query provider. `App.tsx` connects the app to browser lifecycle events.
- `src/client/views` and `src/client/components` render the interface and handle interactions. Shared state lives in typed Zustand stores under `src/client/stores`. Local state and refs manage transient interactions such as sampling a photo.
- `src/client/features` contains feature logic, including filters, photo detection, Playground choices and synchronization. Test these modules directly with Vitest and exercise the rendered views through Playwright.
- `src/shared` defines the Zod inventory and import contracts. `src/domain` and `src/engines` hold category rules, colour science, photography, styling, fragrance and hairstyle matching.
- `src/server` holds Fastify routes, Drizzle schema and queries, SQLite transactions, thumbnails and local networking. Vite builds the shell and Workbox worker from local sources and `assets/`.
- Personal illustrated hairstyle guides live outside the bundle in ignored `references/hair/`. Back up those documents separately. The in-app catalogue uses the packaged illustrations.

## Storage and concurrency

The server initializes schema 1 only on a new file. Existing files must match SQLite `user_version`. Increment this number for future incompatible changes and provide an explicit upgrade plan. `record_state` holds the collection revision. Products and shades have permanent IDs. Photos use ordered positions, with −1 for the exterior and 0 onward for interior photos. White balance belongs to each interior photo.

A new server generation on every start invalidates stale writers and forces a full refresh even when a restored revision is lower. Protocol 2 writes require the current generation. A single in-place edit uses `PUT /library/:id` with the item revision. Other operations use `PUT /library` with the collection revision. A stale write returns HTTP 409. Never retry it automatically.

Run `npm run typecheck`, `npm run lint`, `npm run build`, `npm test` and `npm run test:e2e` for local verification. The isolated browser tests rehearse a cache upgrade and offline reconnect. Check an actual installed phone separately during deployment.
