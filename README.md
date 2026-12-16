# Veloura at home

1. Connect the computer and iPhone to the same trusted home network. Double-click Start Veloura.cmd. If a previous launcher is running, close it first.
2. On Windows open http://127.0.0.1:4782 in your browser. On iPhone open the Phone address printed in the window in Safari. Anyone who can reach Veloura on your network can view and edit your collection while it runs.
3. Wait for "Connected · Stored on computer". Add a product, take photos, tap each pan on the open photo and save. Other connected screens refresh within about four seconds when no editor is open.
4. Keep Windows awake and the launcher running. Close it when leaving your trusted network. The server uses HTTP without encryption and listens on private IPv4 interfaces, including any private VPN interfaces. Do not forward the port. If Windows prompts, allow only private networks. If the phone address changes, use the new address shown on startup.

## Moving earlier products

If Veloura finds an older collection at the same browser address, use Copy earlier browser products once. This appends products. For a collection saved by opening index.html directly, open that file in the original browser and export under Backups. Import into an empty shared collection first. Import replaces all shared products. Keep your original export.

## Storage

Data/inventory.sqlite contains products and compressed photos. Daily snapshots in Backups are taken at startup, hourly or before a save, once per UTC date when a saved database exists. These snapshots accumulate on the same disk. Periodically export a JSON backup to a separate drive. To restore a SQLite snapshot, stop Veloura, move the existing database to a safe location and copy the snapshot to Data/inventory.sqlite before restarting.

If another device saved while you were editing, note your changes, close the editor and reopen the product to apply them again. No offline edits are queued.

## White balance

Place a neutral matte grey card in the same light as the open palette. In the editor select Set white balance, tap the reference in the photo, then choose Apply balance. Save the product. Reset balance restores the uncorrected samples. A white patch may also work if it is evenly lit and retains detail. A reference improves colour consistency but cannot compensate for different lighting across the palette.

Earlier Petal versions did not track manual edits to photo samples. For older palettes, check any customized swatches after applying calibration and before saving.
New open-product photos are scanned locally for the Lumina card. Keep it flat beside the palette with the entire printed grid visible. Check the preview ring sits inside the large grey square. Use Show original to compare, then Apply balance. For saved photos choose Find Lumina card. If detection fails, use Manual balance on the large grey square. The coloured patches verify the layout only.

## Scanning a palette

Open a tier and apply or cancel the white balance preview first. Auto-detect pans looks for separate colour regions and skips the recognized Lumina card. Review the numbered points, drag to reposition, tap to add a missing pan, or select a swatch to resize or remove it. Grid works best on straight, evenly spaced layouts. Enter the number of rows and columns and tap the centres of the top-left and bottom-right pans. Rerunning detection replaces pending points only. Accept the shades and save the product. The finish starts as Unknown. Repeat on each tier.
After the first refresh, connected tabs check for UI updates every four seconds. Reload waits while a dialog is open or a save is running. The launcher uses Node watch mode to restart the server when serve.cjs changes. Use Stop Veloura.cmd to stop a background instance.
