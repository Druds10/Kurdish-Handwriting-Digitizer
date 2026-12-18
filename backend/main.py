"""Main FastAPI application for the Kurdish & English Handwriting Digitizer.

Run locally with:
    python -m uvicorn backend.main:app --reload
"""

from pathlib import Path
import io
import time

import cv2
from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from backend.config import (
    ALLOWED_IMAGE_EXTENSIONS,
    ALLOWED_UPLOAD_EXTENSIONS,
    FRONTEND_DIR,
    MAX_PDF_PAGES,
    MAX_PDF_UPLOAD_BYTES,
    MAX_PDF_UPLOAD_MB,
    MAX_UPLOAD_BYTES,
    MAX_UPLOAD_MB,
    get_gemini_model,
    is_gemini_configured,
)
from backend.services.exporter import export_to_docx, export_to_txt, sanitize_filename
from backend.services.gemini_ocr import (
    GeminiOCRConfigurationError,
    GeminiOCRError,
    detect_text_direction,
    transcribe_image,
)
from backend.services.image_processor import enhance_image
from backend.services.pdf_processor import is_pdf_file, render_pdf_pages


app = FastAPI(
    title="AI-Powered Kurdish & English Handwriting & Manuscript Digitizer",
    description=(
        "Upload handwritten Kurdish (Sorani) or English notes and manuscripts, "
        "enhance them with OpenCV, transcribe with Gemini Vision, and export to .txt or .docx."
    ),
    version="1.0.0",
)

# Serve frontend CSS/JS assets at /static
if FRONTEND_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(FRONTEND_DIR)), name="static")


@app.middleware("http")
async def disable_frontend_cache(request: Request, call_next):
    """Prevent browsers from serving stale cached HTML/CSS/JS during local use."""
    response = await call_next(request)
    if request.url.path.startswith("/static/vendor/"):
        response.headers["Cache-Control"] = "public, max-age=86400"
    elif request.url.path == "/" or request.url.path.startswith("/static/"):
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
        response.headers["Pragma"] = "no-cache"
    return response


class ExportRequest(BaseModel):
    """JSON payload accepted by the .txt and .docx download endpoints."""

    text: str = Field(..., description="Extracted (and optionally edited) text to export.")
    filename: str = Field(
        default="digitized_manuscript",
        description="Base filename without extension.",
    )
    title: str | None = Field(
        default=None,
        description="Optional heading added at the top of exported .docx files.",
    )


async def _read_and_validate_upload(
    upload: UploadFile,
    *,
    allow_pdf: bool = True,
    require_pdf: bool = False,
) -> tuple[bytes, bool]:
    """Validate uploaded image or PDF file type and size before processing.

    Returns `(raw_bytes, is_pdf)`.
    """
    filename = upload.filename or ""
    ext = Path(filename).suffix.lower()
    content_type = (upload.content_type or "").lower()

    data = await upload.read()
    if not data:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    pdf_detected = is_pdf_file(filename=filename, content_type=content_type, data=data)

    if require_pdf and not pdf_detected:
        raise HTTPException(
            status_code=400,
            detail="Please upload a valid PDF (.pdf) file.",
        )

    if pdf_detected:
        if not allow_pdf:
            raise HTTPException(
                status_code=400,
                detail="PDF files are not supported on this endpoint. Please upload an image file.",
            )
        if len(data) > MAX_PDF_UPLOAD_BYTES:
            raise HTTPException(
                status_code=413,
                detail=f"PDF is too large. Maximum allowed PDF size is {MAX_PDF_UPLOAD_MB} MB.",
            )
        return data, True

    allowed_exts = ALLOWED_UPLOAD_EXTENSIONS if allow_pdf else ALLOWED_IMAGE_EXTENSIONS
    if ext and ext not in allowed_exts and not content_type.startswith("image/"):
        supported_label = "JPG, PNG, WebP, BMP, TIFF, or PDF" if allow_pdf else "JPG, PNG, WebP, BMP, or TIFF"
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Please upload a {supported_label} file.",
        )

    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"Image is too large. Maximum allowed size is {MAX_UPLOAD_MB} MB.",
        )

    return data, False


@app.get("/", include_in_schema=False)
async def serve_index():
    """Serve the main single-page web application."""
    index_path = FRONTEND_DIR / "index.html"
    if not index_path.exists():
        raise HTTPException(status_code=404, detail="Frontend index.html not found.")
    return FileResponse(index_path)


@app.get("/api/health")
async def health_check():
    """Health & configuration check used by the UI status badge."""
    return {
        "status": "ok",
        "opencv_version": cv2.__version__,
        "gemini_configured": is_gemini_configured(),
        "gemini_model": get_gemini_model(),
        "max_upload_mb": MAX_UPLOAD_MB,
        "pdf_supported": True,
        "max_pdf_pages": MAX_PDF_PAGES,
        "max_pdf_upload_mb": MAX_PDF_UPLOAD_MB,
    }


@app.post("/api/pdf-pages")
async def extract_pdf_pages(file: UploadFile = File(...)):
    """Render an uploaded PDF (up to MAX_PDF_PAGES) into page images for preview & digitization."""
    raw_bytes, _ = await _read_and_validate_upload(file, allow_pdf=True, require_pdf=True)
    try:
        rendered_pages = render_pdf_pages(raw_bytes, max_pages=MAX_PDF_PAGES)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return {
        "filename": file.filename or "document.pdf",
        "page_count": len(rendered_pages),
        "max_pdf_pages": MAX_PDF_PAGES,
        "pages": [
            {
                "page_number": page.page_number,
                "width": page.width,
                "height": page.height,
                "image_data_url": page.image_data_url,
            }
            for page in rendered_pages
        ],
    }


@app.post("/api/preview-enhance")
async def preview_enhance(
    file: UploadFile = File(...),
    enhance_mode: str = Form("adaptive"),
    denoise_strength: int = Form(10),
    block_size: int = Form(21),
    threshold_c: int = Form(10),
    page: int = Form(1),
):
    """Run only the OpenCV preprocessing pipeline on an image or a PDF page."""
    raw_bytes, is_pdf = await _read_and_validate_upload(file, allow_pdf=True)
    image_bytes = raw_bytes

    if is_pdf:
        try:
            rendered = render_pdf_pages(raw_bytes, max_pages=MAX_PDF_PAGES, page_number=page)
            image_bytes = rendered[0].image_bytes
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc

    try:
        processed = enhance_image(
            image_bytes,
            mode=enhance_mode,
            denoise_strength=denoise_strength,
            block_size=block_size,
            threshold_c=threshold_c,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return {
        "enhanced_image": processed.preview_data_url,
        "steps_applied": processed.steps_applied,
        "mode": processed.mode,
        "image_info": {
            "original_width": processed.original_width,
            "original_height": processed.original_height,
            "processed_width": processed.processed_width,
            "processed_height": processed.processed_height,
        },
    }


def _digitize_single_page_bytes(
    image_bytes: bytes,
    *,
    language_mode: str,
    enhance_mode: str,
    denoise_strength: int,
    block_size: int,
    threshold_c: int,
):
    """Run OpenCV enhancement + Gemini Vision OCR on one page image."""
    try:
        processed = enhance_image(
            image_bytes,
            mode=enhance_mode,
            denoise_strength=denoise_strength,
            block_size=block_size,
            threshold_c=threshold_c,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    try:
        if processed.mode == "adaptive" and processed.original_image_bytes:
            # Adaptive binarization is tiny as PNG; also pass the clean color copy so faint ink is never lost
            ocr = transcribe_image(
                image_bytes=processed.image_bytes,
                mime_type=processed.mime_type,
                language_mode=language_mode,
                original_image_bytes=processed.original_image_bytes,
                original_mime_type=processed.original_mime_type,
            )
        elif processed.original_image_bytes:
            # In Soft Contrast (manuscript) or Original mode, send one compact color JPEG for minimum latency
            ocr = transcribe_image(
                image_bytes=processed.original_image_bytes,
                mime_type=processed.original_mime_type,
                language_mode=language_mode,
            )
        else:
            ocr = transcribe_image(
                image_bytes=processed.image_bytes,
                mime_type=processed.mime_type,
                language_mode=language_mode,
            )
    except GeminiOCRConfigurationError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except GeminiOCRError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    return processed, ocr


@app.post("/api/digitize")
async def digitize_handwriting(
    file: UploadFile = File(...),
    language_mode: str = Form("auto"),
    enhance_mode: str = Form("adaptive"),
    denoise_strength: int = Form(10),
    block_size: int = Form(21),
    threshold_c: int = Form(10),
):
    """Enhance an uploaded handwriting image or multi-page PDF and transcribe via Gemini Vision."""
    raw_bytes, is_pdf = await _read_and_validate_upload(file, allow_pdf=True)

    if not is_pdf:
        processed, ocr = _digitize_single_page_bytes(
            raw_bytes,
            language_mode=language_mode,
            enhance_mode=enhance_mode,
            denoise_strength=denoise_strength,
            block_size=block_size,
            threshold_c=threshold_c,
        )
        return {
            "text": ocr.text,
            "detected_direction": ocr.detected_direction,
            "word_count": ocr.word_count,
            "char_count": ocr.char_count,
            "model_used": ocr.model_used,
            "elapsed_seconds": ocr.elapsed_seconds,
            "enhanced_image": processed.preview_data_url,
            "steps_applied": processed.steps_applied,
            "enhance_mode": processed.mode,
            "image_info": {
                "original_width": processed.original_width,
                "original_height": processed.original_height,
                "processed_width": processed.processed_width,
                "processed_height": processed.processed_height,
            },
        }

    # Multi-page PDF digitization (also works directly from /docs Swagger UI)
    started_at = time.perf_counter()
    try:
        rendered_pages = render_pdf_pages(raw_bytes, max_pages=MAX_PDF_PAGES)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    page_results = []
    text_sections: list[str] = []
    first_processed = None
    last_model = get_gemini_model()

    for page in rendered_pages:
        processed, ocr = _digitize_single_page_bytes(
            page.image_bytes,
            language_mode=language_mode,
            enhance_mode=enhance_mode,
            denoise_strength=denoise_strength,
            block_size=block_size,
            threshold_c=threshold_c,
        )
        if first_processed is None:
            first_processed = processed
        last_model = ocr.model_used

        if len(rendered_pages) > 1:
            text_sections.append(f"--- Page {page.page_number} ---\n{ocr.text}")
        else:
            text_sections.append(ocr.text)

        page_results.append(
            {
                "page_number": page.page_number,
                "text": ocr.text,
                "word_count": ocr.word_count,
                "char_count": ocr.char_count,
                "enhanced_image": processed.preview_data_url,
                "steps_applied": processed.steps_applied,
                "image_info": {
                    "original_width": processed.original_width,
                    "original_height": processed.original_height,
                    "processed_width": processed.processed_width,
                    "processed_height": processed.processed_height,
                },
            }
        )

    combined_text = "\n\n".join(text_sections).strip()
    total_words = len([w for w in combined_text.split() if w])
    total_elapsed = round(time.perf_counter() - started_at, 2)

    return {
        "text": combined_text,
        "detected_direction": detect_text_direction(combined_text),
        "word_count": total_words,
        "char_count": len(combined_text),
        "model_used": last_model,
        "elapsed_seconds": total_elapsed,
        "page_count": len(rendered_pages),
        "pages": page_results,
        "enhanced_image": first_processed.preview_data_url,
        "steps_applied": first_processed.steps_applied,
        "enhance_mode": first_processed.mode,
        "image_info": {
            "original_width": first_processed.original_width,
            "original_height": first_processed.original_height,
            "processed_width": first_processed.processed_width,
            "processed_height": first_processed.processed_height,
        },
    }


@app.post("/api/export/txt")
async def download_txt(payload: ExportRequest):
    """Download transcribed text as a UTF-8 `.txt` file."""
    if not payload.text.strip():
        raise HTTPException(status_code=400, detail="There is no text to export.")

    content_bytes = export_to_txt(payload.text)
    safe_name = sanitize_filename(payload.filename, "txt")
    return StreamingResponse(
        io.BytesIO(content_bytes),
        media_type="text/plain; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{safe_name}"'},
    )


@app.post("/api/export/docx")
async def download_docx(payload: ExportRequest):
    """Download transcribed text as an RTL-aware `.docx` Microsoft Word document."""
    if not payload.text.strip():
        raise HTTPException(status_code=400, detail="There is no text to export.")

    content_bytes = export_to_docx(payload.text, title=payload.title)
    safe_name = sanitize_filename(payload.filename, "docx")
    return StreamingResponse(
        io.BytesIO(content_bytes),
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": f'attachment; filename="{safe_name}"'},
    )
