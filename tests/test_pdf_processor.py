"""Unit tests for the PDF-to-image rendering service."""

import io

from PIL import Image
import pytest

from backend.services.pdf_processor import is_pdf_file, render_pdf_pages


def _make_sample_pdf_bytes(num_pages: int = 5) -> bytes:
    """Create a real multi-page PDF in memory using Pillow."""
    pages = [
        Image.new("RGB", (320, 440), color=(250 - i * 5, 248, 240))
        for i in range(num_pages)
    ]
    buf = io.BytesIO()
    pages[0].save(buf, format="PDF", save_all=True, append_images=pages[1:])
    return buf.getvalue()


def test_is_pdf_file_detection():
    assert is_pdf_file(filename="book_sample.pdf") is True
    assert is_pdf_file(filename="BOOK.PDF") is True
    assert is_pdf_file(content_type="application/pdf") is True
    assert is_pdf_file(data=b"%PDF-1.4\n...") is True
    assert is_pdf_file(filename="note.png", content_type="image/png", data=b"\x89PNG") is False


def test_render_five_page_pdf():
    pdf_bytes = _make_sample_pdf_bytes(num_pages=5)
    rendered = render_pdf_pages(pdf_bytes, max_pages=15, scale=1.5)

    assert len(rendered) == 5
    for idx, page in enumerate(rendered, start=1):
        assert page.page_number == idx
        assert page.width > 0
        assert page.height > 0
        assert page.mime_type == "image/jpeg"
        assert page.image_data_url.startswith("data:image/jpeg;base64,")
        assert len(page.image_bytes) > 100


def test_render_single_requested_page():
    pdf_bytes = _make_sample_pdf_bytes(num_pages=5)
    rendered = render_pdf_pages(pdf_bytes, max_pages=15, page_number=3)

    assert len(rendered) == 1
    assert rendered[0].page_number == 3


def test_render_pdf_rejects_empty_invalid_and_too_many_pages():
    with pytest.raises(ValueError, match="empty"):
        render_pdf_pages(b"")

    with pytest.raises(ValueError, match="Could not open PDF"):
        render_pdf_pages(b"definitely-not-a-pdf")

    pdf_bytes = _make_sample_pdf_bytes(num_pages=6)
    with pytest.raises(ValueError, match="up to 5 pages"):
        render_pdf_pages(pdf_bytes, max_pages=5)

    with pytest.raises(ValueError, match="out of range"):
        render_pdf_pages(pdf_bytes, max_pages=10, page_number=9)
