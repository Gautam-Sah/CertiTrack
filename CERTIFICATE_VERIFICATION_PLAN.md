# Certificate Verification Plan

## Goal
Add a faculty-only manual verification flow that checks whether a submitted certificate is original or fake by comparing the uploaded certificate against its proof source.

## Current Behavior
- Faculty can click `Verify` on the certificate details page.
- The backend opens the uploaded certificate or proof link using Puppeteer.
- QR decoding and OCR are already wired into the backend verifier.
- Verification results are stored on the certificate record.
- Students do not see verification results.

## Intended Verification Flow
1. Faculty opens a certificate.
2. Faculty clicks `Verify`.
3. Backend resolves the proof source:
   - `qr_attached`: decode QR from the uploaded certificate, get the URL, then open it.
   - `link`: open the proof URL directly.
   - `no_online_proof`: mark as manual review only.
4. Backend extracts text from:
   - the uploaded certificate
   - the proof page/document
5. Backend compares:
   - student name
   - certificate name/title
   - issuer
   - issue date
6. Backend stores:
   - verification status
   - matching score
   - matched fields
   - mismatched fields
   - summary / notes
7. Faculty sees the result and can still approve/reject manually.

## Tech Used
- `puppeteer` for browser-based proof opening
- `tesseract.js` for OCR
- `sharp` for image processing
- `jsqr` for QR decoding
- `axios` was removed from the verifier path in favor of native `fetch`

## Current Issues
### 1. QR extraction from PDFs is still unreliable
- The sample PDF `samples/HCI_result_adityakamath.pdf` does contain a QR code.
- Puppeteer can open the PDF at full desktop width.
- The current screenshot-based QR scan still returns:
  - `status: inconclusive`
  - `QR code could not be decoded from the certificate`
- This suggests the current capture path is not isolating the QR area well enough.

### 2. PDF viewer rendering is not ideal for QR scanning
- Opening the PDF in the browser viewer is visually correct, but the QR is small in the rendered page.
- Scanning the full-page screenshot is not enough for reliable QR extraction.
- Likely next step: extract the PDF page image directly instead of relying only on the browser screenshot.

### 3. `pdf-parse` API shape differs from the simple function call pattern
- The installed version exposes a `PDFParse` class.
- Direct `require('pdf-parse')(buffer)` is not the right shape here.
- Text extraction from sample PDFs worked after switching to `new PDFParse(new Uint8Array(...))`.

### 4. Matching is conservative right now
- The sample verification returned:
  - `score: 42`
  - matched: `Student Name`
  - mismatched: `Certificate Name`, `Issued By`, `Issue Date`
- This is usable, but the field matching logic needs refinement for real certificate layouts.

## Proposed Fixes
1. Replace screenshot-only QR scanning with direct PDF page image extraction.
2. If the proof source is a PDF, render the page at a high DPI and scan the rendered image.
3. Improve OCR preprocessing before comparing fields.
4. Add field-specific matching rules for NPTEL-style certificates and similar layouts.
5. Keep the faculty-only result display and manual override behavior unchanged.

## Verification Status Fields
- `verificationStatus`
- `verificationScore`
- `verificationMethod`
- `verificationSummary`
- `verificationNotes`
- `verifiedAt`
- `matchedFields`
- `mismatchedFields`

## Acceptance Criteria
- Faculty can manually verify a certificate.
- Proof source opens through Puppeteer.
- QR or proof link is resolved successfully.
- The verifier returns a score and field-level mismatch list.
- Students do not see verification internals.
- The verifier works on the sample PDFs in `samples/`.

