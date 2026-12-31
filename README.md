# Auréa at home

## Local startup on macOS and Windows

With Node.js 24 or newer, run `npm ci` once and `npm start` from the repository root. Open http://127.0.0.1:4782/ and keep the terminal open. Press Ctrl+C or run `npm stop` in a second terminal from the same checkout. Both platforms use the same build, server and Data folder. The stop command uses a local socket or named pipe scoped to this checkout.

### Network access

**Unconfigured installations now listen only on localhost, including on Windows.** Windows installations with a saved network profile still enable phone access automatically on the matching network. Set `AUREA_LAN=0` to force local-only access even with a saved profile.

For phone access on trusted Wi-Fi without a profile, use `AUREA_LAN=1 npm start` on macOS. In Windows Command Prompt, run `set "AUREA_LAN=1"` and then `npm start` in the same window. This enables unencrypted HTTP on all private IPv4 interfaces present at startup. **Anyone who can reach the app can read and edit the collection.** Stop the server before changing networks. Never forward these ports.

The server looks for `home.json` in `~/Library/Application Support/Aurea` on macOS and `%LOCALAPPDATA%\Aurea` on Windows. Set `AUREA_CONFIG_DIR` to an absolute path to override this location. Keep it outside the repository.

For manually configured HTTPS on either platform, place `{"address":"192.168.1.4"}` in `home.json` using your own private IPv4 address. Supply a matching `server.key` and `server.pem` in the same directory. The optional public certificate `Aurea.cer` is available for download if present. Start with `AUREA_LAN=1`. This enables HTTP on port 4782 and HTTPS on 4783 for that address only, in addition to localhost. The server checks the address every 30 seconds. An address alone cannot identify a trusted network. Keep existing Windows profile settings intact.

## Windows startup

The Windows installer creates a minimized sign-in shortcut in the current user's Startup folder. To create or refresh only the shortcut, close any old watcher window and run `npm run startup:windows` from Git Bash or Command Prompt. This uses the built-in Windows PowerShell and leaves certificates and network settings untouched. The server checks the saved Windows network profile and address every 30 seconds.

Use `Start Aurea.cmd` and `Stop Aurea.cmd` for manual control. Remove `Aurea.lnk` from `shell:startup` to disable automatic startup.

## Set up iPhone offline browsing

1. On your PC, open %LOCALAPPDATA%\Aurea. The home.json file lists the home address and certificate expiry date. Reserve this address for your PC in your router if possible. The phone's copy is tied to the exact HTTPS address.
2. Transfer only Aurea.cer to your iPhone, or download it via Safari on home Wi-Fi from http://YOUR-PC-IP:4782/Aurea.cer. Never share server.key. In Settings, tap Profile Downloaded. Check the Aurea Home Offline certificate details against the SHA-256 fingerprint printed by the installer or by running `Get-FileHash "$env:LOCALAPPDATA\Aurea\Aurea.cer"` on the PC. Do not trust a different certificate.
3. Install the verified profile. Under Settings → General → About → Certificate Trust Settings, enable full trust for Aurea Home Offline. The installer discards the root signing key after creating the server certificate. Remove this profile when retiring the app or replacing the certificate.
4. In Safari open https://YOUR-PC-IP:4783/ without certificate warnings. Choose Share → Add to Home Screen and enable Open as Web App if available. Launch from the new icon while connected. Keep the app open until **Connected · Synced**. Test by reopening in airplane mode. A regular secure browser tab can opt in under Backups → Save for offline browsing. Each separate browser or installation needs its own download.
5. Offline mode is view only. Browsing, search, photos and Playground use the last complete local copy. Opening the app while connected refreshes it automatically. The master inventory and backups remain on the PC. Clearing website data or iOS reclaiming storage can remove downloaded copies. Reopen on home Wi-Fi to download again.

For a fresh installation use PowerShell 7 with `.\Install-Aurea.ps1 -Address YOUR-PC-IP` on your trusted home network and restart the server. For a new address or certificate, remove the old iPhone trust profile, move the existing local Aurea configuration folder to a private location, then repeat setup. Do not remove the inventory in Data.

## Capture now and finish later

For iPhone label scans, [pair an Apple Shortcut](SHORTCUT.md) to send its photo, OCR, translation and model output directly to the shared inbox.

In Beauty or Fashion, open Add and choose **Save to inbox** after entering details or attaching a photo. For a batch, **Inbox & next** saves the current group of photos as one shared draft. Closing a batch only pauses the remaining queue in the current tab. Reloading clears that queue.

Open **Inbox** below the collection filters on a connected device to update a draft or finish it. Finishing runs the regular item checks and moves the draft into the collection. Drafts stay out of counts and recommendations. They are included in backups and viewable in a synced offline copy. If a device reports a conflict, keep a note of your unsaved edits, close the editor and reopen the synced draft.

**Read a label or paste a description** accepts pasted text, the selected item photo or a separate label image. English recognition runs on the computer hosting Auréa with locally installed Tesseract language data. A separate scan is not added to the item. Review the text, deselect unwanted suggestions and apply the selected fields before saving. Unapplied text is temporary.

## Updating an existing installation

This release requires a matching schema 2 database. See [recovery and phone refresh instructions](MIGRATION.md) for existing installations. A new installation with no database starts empty.

## Collection thumbnails

On a fresh installation, run `npm ci` in this folder before starting the app to install the application and build dependencies, including Sharp for local image resizing. The computer creates 400 px and 600 px JPEG previews for grid photos, preserving aspect ratio. Data/thumbnails.sqlite is a rebuildable cache. It is excluded from backups and exports. Editors and colour sampling use the stored originals.

## Storage

Auréa stores products, shades, wardrobe sets, stock, photo links, original JPEGs and hairstyle preferences in `Data/inventory.sqlite`. Run `npm run verify:inventory` to check the database and original photo hashes without making changes.

The server creates a daily `Backups/YYYY-MM-DD-v2.sqlite` snapshot on startup, hourly or before a save, at most once per UTC date when saved data exists. Copy backups to a separate drive. The Backups menu also exports a portable version 2 JSON file with embedded JPEGs. Import replaces both collections and hairstyle preferences. Historical JSON and unversioned SQLite files are unsupported.

Single-product edits check the product revision. Bulk changes, imports, preference changes, additions and deletions check the collection revision. If another device changed the same data or the server restarted, note any unsaved edits, close the editor and reopen the refreshed product. Offline copies are read-only.

## White balance

Place a neutral matte grey card in the same light as the open palette. In the editor select Set white balance, tap the reference in the photo, then choose Apply balance. Save the product. Reset balance restores the uncorrected samples. A white patch may also work if it is evenly lit and retains detail. A reference improves colour consistency but cannot compensate for different lighting across the palette.

Manual colours are preserved when applying or resetting white balance.
New open-product photos are scanned locally for the Lumina card. Keep it flat beside the palette with the entire printed grid visible. Check the preview ring sits inside the large grey square. Use Show original to compare, then Apply balance. For saved photos choose Find Lumina card. If detection fails, use Manual balance on the large grey square. The coloured patches verify the layout only.

## Scanning a palette

Open a tier and apply or cancel the white balance preview first. Auto-detect pans looks for separate colour regions and skips the recognized Lumina card. Review the numbered points, drag to reposition, tap to add a missing pan, or select a swatch to resize or remove it. Grid works best on straight, evenly spaced layouts. Enter the number of rows and columns and tap the centres of the top-left and bottom-right pans. Rerunning detection replaces pending points only. Accept the shades and save the product. The finish starts as Unknown. Repeat on each tier.
After the first refresh, connected tabs check for UI updates every four seconds. Reload waits while a dialog is open or a save is running. Use Ctrl+C to exit the development watcher started by `npm run dev`.

## Development

Use Node.js 24 or newer and run `npm ci` from the repository root. Windows launchers still use `serve.cjs`. The launcher builds missing or outdated client files before serving. Use `npm run dev` for server restarts and browser rebuilds. Stop any existing instance on the same port first. Set `AUREA_WATCH=0` to disable the client file watcher.

- `src/client` contains React views, shared controls, design tokens, Zustand stores and typed feature modules. React owns the collection, product editor, photo review, wardrobe and Playground. Components use refs for canvas drawing, native dialogs and grid measurements.
- `src/domain` and `src/engines` hold the styling, colour and photography rules. The browser and server share Zod validation in `src/shared`.
- `src/server` contains Fastify routes, SQLite storage and thumbnail generation. Keep private inventory files outside the build.
- Vite builds the client, artwork from `assets/` and the Workbox worker from `src/worker` into `dist/`.

Run `npm run typecheck`, `npm run lint`, `npm run build`, `npm test` and `npm run test:e2e` before release. Playwright uses Chrome with synthetic data and a separate test server. Its phone viewport checks layout and does not replace testing on iOS.

Playwright screenshot baselines stay local to each checkout and platform. After building, run `npm run test:e2e:baselines` once before the first E2E run. This creates or refreshes desktop and phone screenshots for tests tagged `@visual`. Add that tag to any new test that uses `toHaveScreenshot`.

Normal runs compare against local baselines and fail on missing or changed screenshots. Review differences in `test-results/` before accepting intentional changes with `npm run test:e2e:baselines`. Append `-- --project=phone` or `-- --project=desktop` to limit the refresh to one viewport.
## Shared Lookbook

Save a look in Atelier while connected to the computer. Saved looks, names and deletions sync with the library. Studio drafts stay on the device. Offline copies allow browsing and opening saved looks in Studio. Reconnect to save, rename or delete.

Old browser lists are no longer imported. Looks use the current inventory photos. Deleted or unavailable pieces may be missing when a look opens.

Lookbook is included in SQLite backups and JSON exports. Restoring a JSON export with Lookbook replaces the saved list. An older export without that field leaves saved looks in place.
