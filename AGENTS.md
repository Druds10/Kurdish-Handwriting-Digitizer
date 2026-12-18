# AGENTS.md — Beginner-Friendly Project Guide

Welcome to **AI-Powered Kurdish & English Handwriting and Manuscript Digitizer**!
This guide explains how the project works in simple terms — both for **you** (as a beginner) and for any **AI coding assistant** helping you extend this project.

---

## 1. What This App Does (In Plain English)

1. You open the website in your browser and upload a photo or scan of handwritten **Kurdish (Sorani)** or **English** text.
2. Our **Python (FastAPI)** backend receives the image and cleans it up using **OpenCV**:
   - Converts it to **grayscale** (removes paper discoloration and lighting tints).
   - **Denoises** it (removes camera grain and dust speckles).
   - Applies **adaptive thresholding** (turns uneven lighting into crisp black text on a bright background) — or soft contrast enhancement for faded historical manuscripts.
3. The backend sends the enhanced image to the **Google Gemini Vision API** with a specialized prompt tuned for **Kurdish (Sorani)** letters (`پ، چ، ژ، ڤ، گ، ڵ، ڕ، ۆ، ێ، هـ، ی`) and **English**.
4. The website shows the **Original / Enhanced image side-by-side** with the **extracted text**, so you can proofread, **Copy**, or download as **`.txt`** or **`.docx`** (Word document with proper Right-to-Left formatting for Kurdish!).

---

## 2. Project Folder Map

```text
Kurdish-Handwriting-Digitizer/
├── AGENTS.md                       # You are here! Beginner instructions & rules
├── README.md                       # Full college project documentation
├── requirements.txt                # List of Python libraries the project needs
├── .env.example                    # Safe template showing required settings
├── .env                            # YOUR secret API key (create this locally; never share!)
├── backend/
│   ├── config.py                   # Reads your API key & settings from .env
│   ├── main.py                     # FastAPI web server (API routes + serves the website)
│   └── services/
│       ├── image_processor.py      # OpenCV grayscale, denoising, thresholding pipeline
│       ├── gemini_ocr.py           # Talks to Google Gemini Vision API
│       └── exporter.py             # Creates UTF-8 .txt and RTL-aware .docx downloads
├── frontend/
│   ├── index.html                  # Main webpage layout (HTML + Tailwind CSS)
│   ├── styles.css                  # Extra styling & Kurdish font/RTL helpers
│   └── app.js                      # Frontend logic (upload, zoom, preview, copy, download)
└── tests/
    ├── test_image_processor.py     # Tests the OpenCV image pipeline
    ├── test_exporter.py            # Tests .txt and Kurdish RTL .docx exports
    └── test_api.py                 # Tests all FastAPI endpoints
```

---

## 3. First-Time Setup (Windows PowerShell)

Open a terminal inside `d:\Kurdish-Handwriting-Digitizer` and run these commands one by one:

### Step A: Get a Free Gemini API Key
1. Go to [Google AI Studio](https://aistudio.google.com/apikey) and sign in with your Google account.
2. Click **Create API key** and copy the key.
3. Make a copy of `.env.example` named `.env`:
   ```powershell
   Copy-Item .env.example .env
   ```
4. Open `.env` in any editor and replace `paste_your_gemini_api_key_here` with your real key:
   ```env
   GEMINI_API_KEY=AIzaSy...your_real_key...
   GEMINI_MODEL=gemini-3.1-flash-lite
   ```

### Step B: Create Virtual Environment & Install Packages
*(Skip this if `.venv` already exists!)*
```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

### Step C: Start the Web Application
```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --reload
```
Now open your browser and visit:
- **Web App:** `http://127.0.0.1:8000`
- **Interactive API Docs (great for demos!):** `http://127.0.0.1:8000/docs`

Press `Ctrl + C` in the terminal whenever you want to stop the server.

---

## 4. Running Automated Tests

Run all tests anytime you change code to make sure nothing broke:
```powershell
.\.venv\Scripts\python.exe -m pytest -v
```
*(Tests mock the Gemini API call, so they run offline, instantaneously, and use zero API quota!)*

---

## 5. Rules for Beginners & AI Coding Assistants

- **Never commit `.env` or paste your real `GEMINI_API_KEY` into code.** It is listed in `.gitignore` for safety.
- **Keep code beginner-friendly:** Prefer clear variable names, short functions, and helpful comments explaining *why* each OpenCV or API step exists.
- **Always use the official `google-genai` SDK** (`from google import genai`), **not** the deprecated `google-generativeai` library.
- **Protect Kurdish (Sorani) text quality:**
  - Always encode text as **UTF-8** (`utf-8-sig` for `.txt` downloads so Windows Notepad renders Kurdish cleanly).
  - Always preserve **Right-to-Left (`w:bidi` and `w:rtl`)** XML tags when generating `.docx` paragraphs containing Kurdish/Arabic script.
  - Keep the Gemini OCR prompt explicit about preserving Sorani letters (`پ، چ، ژ، ڤ، گ، ڵ، ڕ، ۆ، ێ، هـ، ی`) and not converting Kurdish into Arabic or Persian.
- **No frontend build tools needed:** The frontend intentionally uses Tailwind CSS via CDN and vanilla JavaScript so beginners can edit `frontend/index.html`, `styles.css`, or `app.js` and simply refresh the browser.
- **Always run `.\.venv\Scripts\python.exe -m pytest -v`** after making backend changes.
