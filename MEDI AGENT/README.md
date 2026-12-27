# MediVault × MediAgent

MediAgent reads a sample medical record and proposes reminders or updates to a VitaKey emergency QR card. You review the source and decide which suggestions to approve. The light and dark themes use the same layout.

**Demo only. Use fictional records and contact details.** The prototype has no patient database, built-in authentication or medical validation. Anyone who scans a VitaKey can read the fields shared on it.

## Run locally

Extract the ZIP, open a terminal in the folder containing `index.html` and start the included local server with Python 3.9 or later.

On Windows, run

```powershell
py serve.py
```

On macOS or Linux, run

```sh
python3 serve.py
```

Open [the local demo](http://127.0.0.1:8000/) in a recent browser. Press Ctrl+C in the terminal to stop the server. Use HTTP so the browser can load JavaScript modules and workers. No npm install, API key or build step is needed.

## Try the demo

1. Select **Try MediAgent** to review the sample discharge summary.
2. Open **View source** to check the instructions. Approve the two reminders and leave the allergy unchecked.
3. Inspect **Reminders** and **VitaKey**. The allergy stays pending until you explicitly select and approve it.
4. Use **Upload** to try a sample prescription or a fictional file. Check the extracted text before saving.
5. Use **Reset demo** or refresh the page to restore the sample data.

## Add to a repository

The extracted folder contains the editable source. For a new static site, commit its contents with `index.html` at the repository root. To keep an existing site intact, put the contents in a separate folder such as `mediagent/`. Keep the files together so the local fonts, PDF workers and OCR engine load correctly.

For static hosting, serve the directory containing `index.html` over HTTPS with JavaScript MIME types for `.js` and `.mjs`, and `application/wasm` for `.wasm`. The Python server is for local development only. This export does not carry over the private hosted site's access controls.

## Code guide

| Files | Purpose |
| --- | --- |
| `index.html`, `app.js` | App entry point, user interface, records, approvals, QR cards and calendar export |
| `flow.js`, `flow.css` | Landing page, interactive diagram, timeline and walkthrough |
| `style.css`, `design.css` | Shared styles, themes and responsive layouts |
| `agent.js`, `intent.js` | Sample data, rule-based extraction and a small local text classifier |
| `assistant.js` | Keyword-based questions about records, schedules and VitaKey |
| `reader.js`, `readpdf.mjs` | PDF text extraction and printed English OCR |

## Limits

- The reader accepts PDF, TXT, PNG, JPG, JPEG and WebP files up to 10 MB. It processes up to five PDF pages and 60,000 characters. OCR and extraction can miss details.
- The app uses browser-side logic. Optional voice input may send audio to the browser's speech service. No hosted language model is connected.
- Records, reminders and profile edits are temporary. Theme preference is stored locally. To receive alerts outside the demo, import the exported calendar file.
- Changes to your QR card do not alter previously downloaded copies.

The bundled third-party libraries, model data, icons and fonts include their accompanying license and notice files. Keep these files with any redistributed copy.
