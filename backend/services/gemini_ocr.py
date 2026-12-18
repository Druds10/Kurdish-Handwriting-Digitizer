"""Gemini Vision API service for Kurdish (Sorani) and English OCR transcription.

Uses Google's official `google-genai` Python SDK.
"""

from dataclasses import dataclass
import re
import time

from google import genai
from google.genai import types

from backend.config import get_gemini_api_key, get_gemini_model


# Unicode ranges covering Arabic & Kurdish (Sorani) script characters
_RTL_CHAR_PATTERN = re.compile(r"[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]")
_LATIN_CHAR_PATTERN = re.compile(r"[A-Za-z]")

VALID_LANGUAGE_MODES = {"auto", "kurdish", "english", "bilingual"}

# Powerful, low-latency Gemini Vision models in priority order. If the primary model is
# temporarily busy (503/504) or rate-limited (429), we switch immediately instead of hanging.
FALLBACK_VISION_MODELS = [
    "gemini-4-hydrogen",
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
]

# Cap each individual API attempt at 15 seconds with no hidden multi-minute SDK retries
REQUEST_TIMEOUT_MS = 15_000

# Reuse HTTP/TLS connections across requests (keyed by API key + Client class for test safety)
_CLIENT_CACHE: dict[tuple[str, object], genai.Client] = {}


class GeminiOCRConfigurationError(RuntimeError):
    """Raised when GEMINI_API_KEY is missing or still set to the placeholder."""


class GeminiOCRError(RuntimeError):
    """Raised when calling the Gemini Vision API fails."""


@dataclass
class TranscriptionResult:
    """Structured OCR result returned by Gemini Vision."""

    text: str
    detected_direction: str  # "rtl" or "ltr"
    word_count: int
    char_count: int
    model_used: str
    elapsed_seconds: float = 0.0


def detect_text_direction(text: str) -> str:
    """Detect whether the text is predominantly Right-to-Left (Kurdish) or Left-to-Right (English)."""
    rtl_count = len(_RTL_CHAR_PATTERN.findall(text))
    latin_count = len(_LATIN_CHAR_PATTERN.findall(text))
    if rtl_count > 0 and rtl_count >= latin_count:
        return "rtl"
    return "ltr"


# Strict system instruction to prevent word substitution or fabricating content
_STRICT_OCR_SYSTEM_INSTRUCTION = (
    "You are an expert literal OCR transcription engine specializing in handwritten Kurdish (Sorani) and English. "
    "You must read the EXACT ink strokes and letter shapes written on the page. "
    "NEVER substitute a word with a different word, synonym, or phrase that merely fits the sentence topic "
    "(for example, never turn 'بەرگرییان' into 'ڕکابەرییانە' or 'زۆر لەمێژە' into 'ڕۆڵیان هەبووە'). "
    "Only use language context to confirm ambiguous diacritics or dots on letters whose base shapes already match the ink. "
    "If a word is truly unreadable, output [?]."
)


def build_transcription_prompt(
    language_mode: str = "auto",
    has_both_images: bool = False,
) -> str:
    """Build a strict, anti-hallucination OCR prompt for Kurdish (Sorani) and English."""
    mode = (language_mode or "auto").strip().lower()
    if mode not in VALID_LANGUAGE_MODES:
        mode = "auto"

    language_focus = {
        "auto": (
            "The page may contain Kurdish (Sorani / کوردی سۆرانی), English, or BOTH languages "
            "on the same page. Transcribe each line in the exact language written."
        ),
        "kurdish": (
            "The handwritten text is primarily in Kurdish (Sorani / کوردی سۆرانی) "
            "written in the Perso-Arabic Kurdish alphabet."
        ),
        "english": (
            "The handwritten text is primarily in English."
        ),
        "bilingual": (
            "The handwritten text contains BOTH Kurdish (Sorani / کوردی سۆرانی) "
            "and English text mixed together. Keep every Kurdish line in Kurdish and every "
            "English line in English."
        ),
    }[mode]

    image_context = (
        "You are given TWO versions of the exact same page:\n"
        "- Image 1: The ORIGINAL color photo (preserves blue/faint pen ink separately from paper grid lines).\n"
        "- Image 2: An OpenCV-enhanced version (higher contrast, may occasionally erase faint ink).\n"
        "Compare both images and read whichever is clearer for each word. Always trust Image 1 "
        "whenever Image 2 looks blank, noisy, or erased.\n\n"
        if has_both_images
        else ""
    )

    return (
        f"{image_context}"
        f"{language_focus}\n\n"
        "STRICT TRANSCRIPTION RULES:\n"
        "1. Transcribe ONLY the exact words, letters, and numbers visibly written on the page, "
        "line by line, preserving original line breaks and punctuation.\n"
        "2. Match the ACTUAL written letter shapes stroke by stroke. NEVER replace a written word "
        "with a different word, synonym, or guessed phrase just because it sounds natural in context.\n"
        "3. Use Kurdish (Sorani) / English vocabulary ONLY to disambiguate dots or diacritics on "
        "letters that are visibly present in ink (such as ڕ vs ر, ڵ vs ل, ێ vs ی, ۆ vs و, گ vs ک). "
        "If a word is genuinely unreadable, write `[?]` instead of inventing a replacement.\n"
        "4. For Kurdish (Sorani), use accurate Sorani Unicode letters "
        "(پ، چ، ژ، ڤ، گ، ڵ، ڕ، ۆ، ێ، ک، ی، ە، هـ). Do NOT convert Sorani Kurdish into Arabic or Persian.\n"
        "5. Do NOT translate, summarize, paraphrase, or add commentary.\n"
        "6. Output ONLY the transcribed text — no introductions, no explanations, "
        "no markdown code fences."
    )


def _build_model_candidates(primary_model: str) -> list[str]:
    """Return ordered unique list of models to try (primary first, then fallbacks)."""
    candidates = [primary_model]
    for fallback in FALLBACK_VISION_MODELS:
        if fallback not in candidates:
            candidates.append(fallback)
    return candidates


def _is_transient_overload(error_text: str) -> bool:
    """Return True if the Gemini error is a temporary 503/504 high-demand or timeout spike."""
    lower = error_text.lower()
    return (
        "503" in lower
        or "504" in lower
        or "unavailable" in lower
        or "deadline" in lower
        or "timed out" in lower
        or "timeout" in lower
        or "high demand" in lower
        or "overloaded" in lower
    )


def _is_fallback_worthy_error(error_text: str) -> bool:
    """Return True if trying the next model in FALLBACK_VISION_MODELS can recover from this error."""
    lower = error_text.lower()
    return (
        _is_transient_overload(error_text)
        or "429" in lower
        or "quota" in lower
        or "resource_exhausted" in lower
        or "404" in lower
        or "not found" in lower
    )


def _create_fast_client(api_key: str) -> genai.Client:
    """Return a cached Gemini client with crisp timeout and no hidden multi-minute retry loops."""
    cache_key = (api_key, genai.Client)
    cached = _CLIENT_CACHE.get(cache_key)
    if cached is not None:
        return cached

    if hasattr(types, "HttpRetryOptions"):
        http_options = types.HttpOptions(
            timeout=REQUEST_TIMEOUT_MS,
            retry_options=types.HttpRetryOptions(attempts=1),
        )
    else:
        http_options = types.HttpOptions(timeout=REQUEST_TIMEOUT_MS)

    try:
        client = genai.Client(api_key=api_key, http_options=http_options)
    except TypeError:
        # Keeps compatibility with simplified test doubles
        client = genai.Client(api_key=api_key)

    _CLIENT_CACHE[cache_key] = client
    return client


def transcribe_image(
    image_bytes: bytes,
    mime_type: str = "image/png",
    language_mode: str = "auto",
    model: str | None = None,
    original_image_bytes: bytes | None = None,
    original_mime_type: str = "image/jpeg",
) -> TranscriptionResult:
    """Send image(s) to the Gemini Vision API and return literal transcribed text + metadata.

    When `original_image_bytes` is provided alongside the OpenCV-enhanced `image_bytes`,
    both are sent to Gemini so faint blue/pencil ink is never lost to aggressive thresholding.
    """
    api_key = get_gemini_api_key()
    if not api_key:
        raise GeminiOCRConfigurationError(
            "GEMINI_API_KEY is not configured yet. Copy `.env.example` to `.env`, "
            "paste your free API key from https://aistudio.google.com/apikey, "
            "and restart the server."
        )

    started_at = time.perf_counter()
    selected_model = (model or get_gemini_model()).strip()
    has_both_images = bool(original_image_bytes)
    prompt = build_transcription_prompt(language_mode, has_both_images=has_both_images)
    candidates = _build_model_candidates(selected_model)

    # Send Original color image first + OpenCV enhanced image second when both are available
    contents: list[object] = []
    if original_image_bytes:
        contents.append(types.Part.from_bytes(data=original_image_bytes, mime_type=original_mime_type))
    contents.append(types.Part.from_bytes(data=image_bytes, mime_type=mime_type))
    contents.append(prompt)

    client = _create_fast_client(api_key)
    response = None
    used_model = selected_model
    last_error: Exception | None = None

    config_kwargs: dict[str, object] = {
        "system_instruction": _STRICT_OCR_SYSTEM_INSTRUCTION,
        "temperature": 0.0,  # Strictly deterministic — prevents substituting different words
        "max_output_tokens": 8192,
    }

    for candidate in candidates:
        try:
            response = client.models.generate_content(
                model=candidate,
                contents=contents,
                config=types.GenerateContentConfig(**config_kwargs),
            )
            if not (response.text or "").strip():
                last_error = RuntimeError(f"Model '{candidate}' returned empty text.")
                response = None
                continue
            used_model = candidate
            break
        except Exception as exc:
            last_error = exc
            err_msg = str(exc)
            lower_err = err_msg.lower()

            if "api_key_invalid" in lower_err or "api key not valid" in lower_err or "401" in lower_err:
                raise GeminiOCRError(
                    "Your GEMINI_API_KEY appears to be invalid. Double-check the key in `.env` "
                    "from Google AI Studio and restart the server."
                ) from exc

            # Automatically switch to the next healthy model on overload, timeout, quota, or retired model
            if _is_fallback_worthy_error(err_msg):
                continue

            raise GeminiOCRError(f"Gemini Vision API request failed: {err_msg}") from exc

    if response is None:
        last_msg = str(last_error or "").lower()
        if "429" in last_msg or "quota" in last_msg or "resource_exhausted" in last_msg:
            raise GeminiOCRError(
                "Gemini API rate limit or free-tier quota was temporarily reached. "
                "Please wait a moment and try again."
            ) from last_error
        if "404" in last_msg or "not found" in last_msg:
            raise GeminiOCRError(
                f"Gemini model '{selected_model}' was not found or is unavailable for your key. "
                "Try setting GEMINI_MODEL=gemini-4-hydrogen in your `.env` file."
            ) from last_error
        raise GeminiOCRError(
            "Gemini Vision models are temporarily busy due to high demand. "
            "Please wait a few seconds and click Digitize Handwriting again."
        ) from last_error

    extracted_text = (response.text or "").strip()
    words = [w for w in extracted_text.split() if w]
    elapsed = round(time.perf_counter() - started_at, 2)

    return TranscriptionResult(
        text=extracted_text,
        detected_direction=detect_text_direction(extracted_text),
        word_count=len(words),
        char_count=len(extracted_text),
        model_used=used_model,
        elapsed_seconds=elapsed,
    )
