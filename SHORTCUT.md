# Send a label from Shortcuts to Auréa

This uses the existing iPhone shortcut that displays original OCR, an English translation and a final JSON object. It sends one JPEG and one text report per item to the home computer. No extra app or cloud service is needed.

## Pair once

1. Start the updated server. On the computer open [Auréa](http://127.0.0.1:4782/) and go to **Backups → iPhone Shortcut → Generate code**.
2. With the phone on home Wi-Fi, open the trusted HTTPS version of Auréa used for offline browsing. Check that it is connected and view-only mode is off.
3. Open **Backups → iPhone Shortcut**. Enter the eight digits within five minutes and tap **Pair Shortcut**. A new pairing replaces the old token. The code works once, with up to five attempts.
4. Note the **Capture URL**. Tap **Copy Authorization**. Paste this value directly into the Shortcut header below. It already includes the word Bearer and a space. Keep it private. If you close the dialog before copying, generate a new code and pair again.

## Edit the existing Shortcut

Open **Shortcuts**, duplicate the working shortcut and edit the copy. Keep the image selection, OCR, translation and on-device model actions. When processing multiple photos, put these actions **inside Repeat with Each**, using the current Repeat Item for the image.

1. Find the **Text** action that feeds Quick Look. Keep its three headings on separate lines as shown below. The bracketed parts represent existing output variables. Insert them with the variable picker. Do not type the brackets.

```text
ORIGINAL TEXT
[OriginalText]

ENGLISH TRANSLATION
[EnglishText]

FINAL JSON
[Model response]
```

2. Replace the final Quick Look with **Set Variable**. Name it **Report** and set its input to the complete Text result. Leave the model response as text, including any Markdown fences.
3. Add **Resize Image**. Tap its input and select the original photo used by OCR. Set width to 1400 and height to Auto. For an unusually small image you can omit resizing. The server limits input to 25 megapixels and 9 MiB of JPEG data.
4. Add **Convert Image** with the resized image as input. Select JPEG, about 85% quality, Preserve Metadata off.
5. Add **Base64 Encode** with the converted JPEG as input. Set line breaks to None. Add **Set Variable** and name the result **EncodedPhoto**.
6. Add **URL** with the Capture URL from the phone. It ends in `/api/capture`.
7. Add **Get Contents of URL**. Expand its options and set Method to **POST**. Under Headers, add **Authorization** and paste the complete copied value. Choose **JSON** for Request Body. Add exactly two fields of type **Text**.

   | Key | Select this variable |
   |---|---|
   | report | Report |
   | photo | EncodedPhoto |

8. Add **Get Dictionary Value** for the key **message** from the Contents of URL response. Add **Show Result** or **Show Notification** with that value. Do not hard-code a success message.
9. Run it with one label and allow access to your home address when prompted. Close Backups in Auréa and open **Inbox** under Beauty or Fashion. Review the draft and use **Finish item**. A makeup label is saved as the exterior. Add a swatch or interior photo for colour sampling.

## What gets saved

Auréa stores a resized JPEG and the original three-section report with the item, including in backups and synced offline copies. Use **iPhone label** in the editor to check the source. An unreadable model object can still produce a draft. Check the collection, product type and shade before finishing. Quantities require an explicit unit in the original OCR. Grams are displayed with the source. Fragrance volume can fill the ml field.

The same uploaded JPEG bytes are recognized across retries while the draft or finished item remains. A different photo of the same product can create a separate draft. A failed network request is not queued automatically. Keep the photo in Photos and retry on home Wi-Fi. Avoid sharing the configured Shortcut or including the Authorization value in screenshots, prompts or reports.

## Troubleshooting

- **No pairing controls** — restart the updated server, reload both devices, check view-only mode and use the computer's loopback address to generate the code.
- **Connection error** — open the Capture URL's base HTTPS address on the phone and verify the home Wi-Fi and certificate. Do not bypass a certificate warning or switch to HTTP.
- **Unauthorized** — check the pasted header includes Bearer exactly once. Pair again if needed.
- **Missing headings** — send the entire Text block instead of just the model response.
- **Photo error** — confirm the image action receives the photo variable and Base64 Encode receives the JPEG.
- **Lost or shared Shortcut** — use **Backups → iPhone Shortcut → Revoke access** on the computer. The token is specific to capture. The existing home network access rules for other Auréa features are unchanged.
