"""PDF-to-image rendering service for multi-page manuscript and document uploads.

Uses `pypdfium2` (Google's PDFium rendering engine) to turn each page of an
uploaded PDF into a crisp RGB image so the exact same OpenCV + Gemini Vision
pipeline can enhance and transcribe every page cleanly.
"""

from dataclasses import dataclass
from pathlib import Path
import base64
import io

from PIL import Image
import pypdfium2 as pdfium

from backend.config import (
    ALLOWED_PDF_EXTENSIONS,
    MAX_IMAGE_DIMENSION,
    MAX_PDF_PAGES,
    PDF_RENDER_SCALE,
)


@dataclass
class RenderedPdfPage:
    """Single rendered PDF page ready for browser preview and OpenCV/OCR."""

    page_number: int
    width: int
    height: int
    image_bytes: bytes
    mime_type: str
    image_data_url: str


def is_pdf_file(
    filename: str = "",
    content_type: str = "",
    data: bytes | None = None,
) -> bool:
    """Return True if the uploaded file is a PDF (by extension, MIME, or magic header)."""
    ext = Path(filename or "").suffix.lower()
    if ext in ALLOWED_PDF_EXTENSIONS:
        return True
    if (content_type or "").lower().strip() == "application/pdf":
        return True
    if data and data.lstrip().startswith(b"%PDF-"):
        return True
    return False


def _to_rgb_image(pil_image: Image.Image) -> Image.Image:
    """Flatten transparency onto white paper and ensure an RGB Pillow image."""
    if pil_image.mode == "RGB":
        return pil_image
    if pil_image.mode in ("RGBA", "LA"):
        white_bg = Image.new("RGB", pil_image.size, (255, 255, 255))
        alpha = pil_image.split()[-1]
        white_bg.paste(pil_image.convert("RGB"), mask=alpha)
        return white_bg
    return pil_image.convert("RGB")


def _render_single_page(pdf_doc: pdfium.PdfDocument, page_index: int, scale: float) -> RenderedPdfPage:
    """Render one 0-based page index from an open PdfDocument into JPEG bytes + data URL."""
    page = pdf_doc[page_index]
    bitmap = None
    try:
        bitmap = page.render(scale=scale)
        pil_image = _to_rgb_image(bitmap.to_pil())
    finally:
        if bitmap is not None:
            bitmap.close()
        page.close()

    # Keep unusually huge poster-sized PDF pages within MAX_IMAGE_DIMENSION
    width, height = pil_image.size
    longest = max(width, height)
    if longest > MAX_IMAGE_DIMENSION:
        ratio = MAX_IMAGE_DIMENSION / float(longest)
        new_size = (max(1, int(round(width * ratio))), max(1, int(round(height * ratio))))
        pil_image = pil_image.resize(new_size, Image.Resampling.LANCZOS)
        width, height = pil_image.size

    buffer = io.BytesIO()
    pil_image.save(buffer, format="JPEG", quality=92)
    jpeg_bytes = buffer.getvalue()
    b64_str = base64.b64encode(jpeg_bytes).decode("ascii")

    return RenderedPdfPage(
        page_number=page_index + 1,
        width=width,
        height=height,
        image_bytes=jpeg_bytes,
        mime_type="image/jpeg",
        image_data_url=f"data:image/jpeg;base64,{b64_str}",
    )


def render_pdf_pages(
    pdf_bytes: bytes,
    max_pages: int = MAX_PDF_PAGES,
    scale: float = PDF_RENDER_SCALE,
    page_number: int | None = None,
) -> list[RenderedPdfPage]:
    """Render all pages (or one specific 1-based page) of a PDF into JPEG images.

    Args:
        pdf_bytes: Raw bytes of the uploaded `.pdf` file.
        max_pages: Safety limit on how many pages a single PDF may contain.
        scale: Render zoom factor (2.0 ≈ 144 DPI — crisp handwriting without huge files).
        page_number: Optional 1-based page number to render only that single page.

    Returns:
        List of `RenderedPdfPage` objects ordered from first to last.
    """
    if not pdf_bytes:
        raise ValueError("Uploaded PDF file is empty.")

    try:
        pdf_doc = pdfium.PdfDocument(pdf_bytes)
    except Exception as exc:
        raise ValueError(
            "Could not open PDF file. Please make sure it is a valid, non-password-protected PDF."
        ) from exc

    try:
        total_pages = len(pdf_doc)
        if total_pages == 0:
            raise ValueError("The uploaded PDF contains no pages.")

        if total_pages > max_pages:
            raise ValueError(
                f"This PDF has {total_pages} pages. Please upload a PDF with up to {max_pages} pages."
            )

        if page_number is not None:
            if page_number < 1 or page_number > total_pages:
                raise ValueError(
                    f"Requested page {page_number} is out of range (PDF has {total_pages} pages)."
                )
            return [_render_single_page(pdf_doc, page_number - 1, scale=scale)]

        return [
            _render_single_page(pdf_doc, idx, scale=scale)
            for idx in range(total_pages)
        ]
    finally:
        pdf_doc.close()
