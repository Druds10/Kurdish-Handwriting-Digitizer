"""Application configuration loader.

Reads settings from the local `.env` file so sensitive values like your
GEMINI_API_KEY stay outside your source code.
"""

from pathlib import Path
import os
from dotenv import load_dotenv

# Project root folder (d:\Kurdish-Handwriting-Digitizer)
BASE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = BASE_DIR / "frontend"

# Load variables from .env if present (does not overwrite existing OS env vars)
load_dotenv(BASE_DIR / ".env", override=False)

# File upload & image processing limits
MAX_UPLOAD_MB = 15
MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024
MAX_PDF_UPLOAD_MB = 25
MAX_PDF_UPLOAD_BYTES = MAX_PDF_UPLOAD_MB * 1024 * 1024
MAX_PDF_PAGES = 15
PDF_RENDER_SCALE = 2.0
MAX_IMAGE_DIMENSION = 1280
ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".jfif", ".png", ".webp", ".bmp", ".tif", ".tiff", ".heic", ".heif"}
ALLOWED_PDF_EXTENSIONS = {".pdf"}
ALLOWED_UPLOAD_EXTENSIONS = ALLOWED_IMAGE_EXTENSIONS | ALLOWED_PDF_EXTENSIONS

# Placeholder string shipped in .env.example so we can detect unconfigured keys
_PLACEHOLDER_KEYS = {
    "",
    "paste_your_gemini_api_key_here",
    "your_gemini_api_key_here",
    "your_actual_key_here",
}


def get_gemini_api_key() -> str:
    """Return the configured Gemini API key, or an empty string if unset."""
    key = os.getenv("GEMINI_API_KEY", "").strip()
    if key in _PLACEHOLDER_KEYS:
        return ""
    return key


def is_gemini_configured() -> bool:
    """Return True if a real (non-placeholder) Gemini API key is set."""
    return bool(get_gemini_api_key())


def get_gemini_model() -> str:
    """Return the Gemini model ID to use for Vision OCR."""
    return os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip() or "gemini-3.5-flash-lite"
