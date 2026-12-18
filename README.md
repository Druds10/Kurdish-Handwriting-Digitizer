# AI-Powered Kurdish & English Handwriting and Manuscript Digitizer

A modern, beginner-friendly college AI web application that enhances handwritten notes and historical manuscript images with **OpenCV** and transcribes **Kurdish (Sorani - کوردی سۆرانی)** and **English** text accurately using the **Google Gemini Vision API**.

---

## Key Features

- **5 Ways to Bring a Page In:**
  - **Drag & Drop** or **Browse** from File Explorer (`JPG`, `PNG`, `WebP`, `BMP`, `TIFF`).
  - **Multi-Page PDF Uploads:** Upload scanned or handwritten `.pdf` documents (up to 15 pages, 25 MB max), browse pages in the viewer, and digitize the entire document cleanly.
  - **Paste Photo from Clipboard:** Click **Paste Photo** or press `Ctrl+V` anywhere on the page to paste screenshots or copied images directly.
  - **Live Webcam Paper Scanner:** Capture a handwritten page live with your webcam — includes document framing guides, automatic **Crop to Frame**, multi-camera selector, horizontal flip, 3-second hands-free timer, 90° rotation, and one-click **Use & Digitize**.
- **OpenCV Image Enhancement Pipeline:**
  - **Grayscale Conversion:** Removes background paper yellowing and color noise.
  - **Edge-Preserving Bilateral Denoising:** Smooths camera grain and paper speckles quickly (`cv2.bilateralFilter`) while keeping thin pen strokes sharp.
  - **Soft Contrast Mode (CLAHE — default):** Gentle local contrast enhancement ideal for webcam photos, blue ink, grid paper, and faint historical manuscripts.
  - **High-Contrast B&W Mode (Adaptive Gaussian Thresholding):** Handles uneven lighting and page shadows for crisp black-and-white text separation, with fine-tunable sliders.
  - **Live Enhancement Preview:** Toggle between **Original** and **Enhanced (OpenCV)** images right in the browser before or after transcription.
- **Kurdish (Sorani) & English AI Transcription:**
  - Uses Google's official `google-genai` Python SDK (`gemini-3.1-flash-lite` by default for fast transcription, with automatic fallback if a model is busy).
  - **Dual-Image Cross-Checking:** Sends both the original color image and the OpenCV-enhanced image to Gemini so faint pencil/blue ink is never lost to thresholding.
  - **Strict Anti-Hallucination Rules:** Uses `temperature=0.0` and literal OCR instructions (`[?]` for unreadable words) so the model transcribes only visible handwriting.
  - Specialized Sorani Kurdish prompt prevents auto-correction into Arabic or Persian and preserves Sorani characters (`پ، چ، ژ، ڤ، گ، ڵ، ڕ، ۆ، ێ، ک، ی، ە، هـ`).
  - Supports **Auto-Detect**, **Kurdish (Sorani)**, **English**, and **Bilingual (Mixed)** modes.
- **Bilingual Side-by-Side Workspace:**
  - Instant **English / Kurdish (Sorani)** website interface toggle (`کوردی` / `EN`) with full RTL/LTR layout support.
  - Left pane: Original / Enhanced image viewer with zoom controls (`+`, `-`, Reset) and PDF page navigation.
  - Right pane: Editable transcription box with automatic RTL/LTR direction detection, manual RTL/LTR toggle, and live word/character counter.
- **One-Click Copy & Export:**
  - **Copy Text** button with instant feedback.
  - **Download `.txt`** (UTF-8 with BOM so Windows Notepad displays Sorani Kurdish properly).
  - **Download `.docx`** (Microsoft Word document with automatic OpenXML `<w:bidi>` / `<w:rtl>` formatting for Kurdish paragraphs and LTR formatting for English paragraphs).

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Backend** | Python 3, FastAPI, Uvicorn |
| **Image Preprocessing** | OpenCV (`opencv-python-headless`), NumPy |
| **PDF Rendering** | `pypdfium2` (PDFium), Pillow (`PIL`) |
| **AI Vision OCR** | Google Gemini Vision API (`google-genai` SDK) |
| **Document Export** | `python-docx` (RTL-aware Word export), UTF-8 `.txt` |
| **Frontend** | HTML5, Tailwind CSS (CDN), Vanilla JavaScript (`app.js`, `i18n.js`), Hanken Grotesk, Caveat & Noto Arabic fonts |
| **Testing** | Pytest, FastAPI `TestClient` (`httpx`) |

---

## Quick Start (Windows PowerShell)

1. **Create your `.env` file** from the example template:
   ```powershell
   Copy-Item .env.example .env
   ```
   Open `.env` and add your free API key from [Google AI Studio](https://aistudio.google.com/apikey):
   ```env
   GEMINI_API_KEY=your_actual_key_here
   GEMINI_MODEL=gemini-3.1-flash-lite
   ```

2. **Create a virtual environment and install dependencies:**
   ```powershell
   python -m venv .venv
   .\.venv\Scripts\python.exe -m pip install -r requirements.txt
   ```

3. **Run the web server:**
   ```powershell
   .\.venv\Scripts\python.exe -m uvicorn backend.main:app --reload
   ```

4. **Open the application:**
   - Web UI: [http://127.0.0.1:8000](http://127.0.0.1:8000)
   - FastAPI Interactive Docs: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/` | Serves the web application UI |
| `GET` | `/api/health` | Returns backend status, OpenCV status, model name, PDF limits, and whether `GEMINI_API_KEY` is configured |
| `POST` | `/api/pdf-pages` | Renders an uploaded multi-page PDF (up to 15 pages) into preview images |
| `POST` | `/api/preview-enhance` | Runs OpenCV enhancement only on an image or PDF page and returns a Base64 PNG preview |
| `POST` | `/api/digitize` | Runs OpenCV enhancement + Gemini Vision OCR on an image or multi-page PDF and returns transcribed text + enhanced preview |
| `POST` | `/api/export/txt` | Downloads extracted text as a UTF-8 `.txt` file |
| `POST` | `/api/export/docx` | Downloads extracted text as an RTL-aware `.docx` Word document |

---

## Running Tests

```powershell
.\.venv\Scripts\python.exe -m pytest -v
```

---

## Troubleshooting

- **"GEMINI_API_KEY is not configured":** Make sure you copied `.env.example` to `.env` (not `.env.txt`), pasted your real key without quotes, and restarted Uvicorn.
- **Kurdish letters look disconnected in Notepad:** Use the **Download `.txt`** button in the app — it includes a UTF-8 BOM (`utf-8-sig`) so Windows Notepad opens Kurdish cleanly.
- **Faint pencil or old yellowed paper looks too blank after thresholding:** Switch the OpenCV preset from **High-Contrast B&W** to **Soft Contrast (CLAHE)** or **None (Original Color Photo Only)** to compare.
