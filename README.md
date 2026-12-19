# Auréa at home

## Local startup on macOS and Windows

With Node.js 24 or newer, run `npm ci` once and `npm start` from the repository root. Open http://127.0.0.1:4782/ and keep the terminal open. Press Ctrl+C or run `npm stop` in a second terminal from the same checkout. Both platforms use the same build, server and Data folder. The stop command uses a local socket or named pipe scoped to this checkout.

### Network access

**Unconfigured installations now listen only on localhost, including on Windows.** Windows installations with a saved network profile still enable phone access automatically on the matching network. Set `AUREA_LAN=0` to force local-only access even with a saved profile.

For phone access on trusted Wi-Fi without a profile, use `AUREA_LAN=1 npm start` on macOS. In Windows Command Prompt, run `set "AUREA_LAN=1"` and then `npm start` in the same window. This enables unencrypted HTTP on all private IPv4 interfaces present at startup. **Anyone who can reach the app can read and edit the collection.** Stop the server before changing networks. Never forward these ports.

The server looks for `home.json` in `~/Library/Application Support/Aurea` on macOS and `%LOCALAPPDATA%\Aurea` on Windows. Set `AUREA_CONFIG_DIR` to an absolute path to override this location. Keep it outside the repository.

For manually configured HTTPS on either platform, place `{"address":"192.168.1.4"}` in `home.json` using your own private IPv4 address. Supply a matching `server.key` and `server.pem` in the same directory. The optional public certificate `Aurea.cer` is available for download if present. Start with `AUREA_LAN=1`. This enables HTTP on port 4782 and HTTPS on 4783 for that address only, in addition to localhost. The server checks the address every 30 seconds. An address alone cannot identify a trusted network. Keep existing Windows profile settings intact.

## Windows startup

The Windows installer creates a minimized sign-in shortcut in the current user's Startup folder. **For an older shortcut**, close the old watcher window and rerun `Install-Aurea.ps1` with the same address on the saved home network. This updates the shortcut and preserves matching certificates. The server checks the saved Windows network profile and address every 30 seconds.

Use `Start Aurea.cmd` and `Stop Aurea.cmd` for manual control. Remove `Aurea.lnk` from `shell:startup` to disable automatic startup.

## Set up iPhone offline browsing

1. On your PC, open %LOCALAPPDATA%\Aurea. The home.json file lists the home address and certificate expiry date. Reserve this address for your PC in your router if possible. The phone's copy is tied to the exact HTTPS address.
2. Transfer only Aurea.cer to your iPhone, or download it via Safari on home Wi-Fi from http://YOUR-PC-IP:4782/Aurea.cer. Never share server.key. In Settings, tap Profile Downloaded. Check the Aurea Home Offline certificate details against the SHA-256 fingerprint printed by the installer or by running `Get-FileHash "$env:LOCALAPPDATA\Aurea\Aurea.cer"` on the PC. Do not trust a different certificate.
3. Install the verified profile. Under Settings → General → About → Certificate Trust Settings, enable full trust for Aurea Home Offline. The installer discards the root signing key after creating the server certificate. Remove this profile when retiring the app or replacing the certificate.
4. In Safari open https://YOUR-PC-IP:4783/ without certificate warnings. Choose Share → Add to Home Screen and enable Open as Web App if available. Launch from the new icon while connected. Keep the app open until **Connected · Synced**. Test by reopening in airplane mode. A regular secure browser tab can opt in under Backups → Save for offline browsing. Each separate browser or installation needs its own download.
5. Offline mode is view only. Browsing, search, photos and Playground use the last complete local copy. Opening the app while connected refreshes it automatically. The master inventory and backups remain on the PC. Clearing website data or iOS reclaiming storage can remove downloaded copies. Reopen on home Wi-Fi to download again.

For a fresh installation use PowerShell 7 with `.\Install-Aurea.ps1 -Address YOUR-PC-IP` on your trusted home network and restart the server. For a new address or certificate, remove the old iPhone trust profile, move the existing local Aurea configuration folder to a private location, then repeat setup. Do not remove the inventory in Data.

## Moving earlier products

The computer's SQLite database is the only writable collection. The browser cache used for offline browsing is independent of earlier browser-only collections.

If an older collection exists at the same browser address, use **Copy earlier browser products** once to append its products. Repeating the copy can create duplicates.

Opening `index.html` directly in the original browser lets you view and export an earlier file-based collection. With no earlier data, the file opens the local server. To recover file-based data, use **Backups** to export a JSON file. Keep the original export. Importing JSON replaces the computer's entire inventory and hairstyle preferences. Only import into an empty collection or when deliberately restoring a full backup.

## Collection thumbnails

On a fresh installation, run `npm ci` in this folder before starting the app to install the application and build dependencies, including Sharp for local image resizing. The computer creates 400 px and 600 px JPEG previews for grid photos, preserving aspect ratio. Data/thumbnails.sqlite is a rebuildable cache. It is excluded from backups and exports. Editors and colour sampling use the stored originals.

## Storage

Auréa uses relational tables for products, shades, sets, stock and photo links. The photos table holds the original stored JPEGs. Each successful save updates the relational tables and a compatibility snapshot in the same transaction. New installations use this layout automatically. Earlier databases remain readable. See [MIGRATION.md](MIGRATION.md) for the copy and recovery procedure.

Single-product edits use product revisions. If another device edited the same product, reopen it before trying again. Bulk changes, imports, preference changes, additions and deletions check the collection revision. Offline copies are read-only.


Data/inventory.sqlite contains products and compressed photos. Daily snapshots in Backups are taken at startup, hourly or before a save, once per UTC date when a saved database exists. These snapshots accumulate on the same disk. Periodically export a JSON backup to a separate drive. To restore a SQLite snapshot, stop the Auréa server, move the existing database to a safe location and copy the snapshot to Data/inventory.sqlite before restarting.

If another device saved while you were editing, note your changes, close the editor and reopen the product to apply them again. No offline edits are queued.

## White balance

Place a neutral matte grey card in the same light as the open palette. In the editor select Set white balance, tap the reference in the photo, then choose Apply balance. Save the product. Reset balance restores the uncorrected samples. A white patch may also work if it is evenly lit and retains detail. A reference improves colour consistency but cannot compensate for different lighting across the palette.

Earlier versions did not track manual edits to photo samples. For older palettes, check any customized swatches after applying calibration and before saving.
New open-product photos are scanned locally for the Lumina card. Keep it flat beside the palette with the entire printed grid visible. Check the preview ring sits inside the large grey square. Use Show original to compare, then Apply balance. For saved photos choose Find Lumina card. If detection fails, use Manual balance on the large grey square. The coloured patches verify the layout only.

## Scanning a palette

Open a tier and apply or cancel the white balance preview first. Auto-detect pans looks for separate colour regions and skips the recognized Lumina card. Review the numbered points, drag to reposition, tap to add a missing pan, or select a swatch to resize or remove it. Grid works best on straight, evenly spaced layouts. Enter the number of rows and columns and tap the centres of the top-left and bottom-right pans. Rerunning detection replaces pending points only. Accept the shades and save the product. The finish starts as Unknown. Repeat on each tier.
After the first refresh, connected tabs check for UI updates every four seconds. Reload waits while a dialog is open or a save is running. Use Ctrl+C to exit the development watcher started by `npm run dev`.

## Development

Use Node.js 24 or newer and run `npm ci` from the repository root. Windows launchers still use `serve.cjs`. The launcher builds missing or outdated client files before serving. Use `npm run dev` for server restarts and browser rebuilds. Stop any existing instance on the same port first. Set `AUREA_WATCH=0` to disable the client file watcher.

- `src/client` contains React views, shared controls, design tokens, Zustand stores, the TanStack Query client and typed feature modules. React owns the collection, product editor, photo review, wardrobe and Playground. Components use refs for canvas drawing, native dialogs and grid measurements.
- `src/domain` and `src/engines` hold the styling, colour and photography rules. The browser and server share Zod validation in `src/shared`.
- `src/server` contains Fastify routes, SQLite storage, Drizzle table definitions and thumbnail generation. Keep private inventory files outside the build.
- Vite builds the client, artwork from `assets/` and the Workbox worker from `src/worker` into `dist/`. Run `npm run build` before opening the standalone recovery page on a fresh checkout.

Run `npm run typecheck`, `npm run lint`, `npm run build`, `npm test` and `npm run test:e2e` before release. Playwright uses Chrome with synthetic data and a separate test server. Its phone viewport checks layout and does not replace testing on iOS.
