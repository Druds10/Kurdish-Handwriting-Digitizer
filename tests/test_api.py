"""Integration tests for FastAPI endpoints (with Gemini Vision mocked)."""

import io

import cv2
import numpy as np
from fastapi.testclient import TestClient
from PIL import Image

from backend.main import app
from backend.services.gemini_ocr import GeminiOCRConfigurationError, TranscriptionResult


client = TestClient(app)


def _sample_png_bytes() -> bytes:
    img = np.full((180, 360, 3), 245, dtype=np.uint8)
    cv2.putText(img, "Hello World", (40, 100), cv2.FONT_HERSHEY_SIMPLEX, 1.0, (20, 20, 20), 2)
    ok, buf = cv2.imencode(".png", img)
    assert ok
    return buf.tobytes()


def _sample_pdf_bytes(num_pages: int = 5) -> bytes:
    pages = [
        Image.new("RGB", (300, 420), color=(248, 246, 240))
        for _ in range(num_pages)
    ]
    buf = io.BytesIO()
    pages[0].save(buf, format="PDF", save_all=True, append_images=pages[1:])
    return buf.getvalue()


def test_index_and_health_endpoints():
    home_res = client.get("/")
    assert home_res.status_code == 200
    assert "Kurdish &amp; English Handwriting &amp; Manuscript Digitizer" in home_res.text
    assert 'id="studio"' in home_res.text
    # The marketing sections were removed: only the studio remains
    assert "<header" not in home_res.text
    assert "<footer" not in home_res.text
    assert 'id="langToggleBtn"' in home_res.text
    assert "/static/vendor/tailwindcss.js" in home_res.text
    assert "cdn.tailwindcss.com" not in home_res.text
    assert "/static/i18n.js" in home_res.text

    tw_res = client.get("/static/vendor/tailwindcss.js")
    assert tw_res.status_code == 200
    assert len(tw_res.content) > 100_000
    assert 'id="pasteImageBtn"' in home_res.text
    assert 'id="openCameraBtn"' in home_res.text
    assert 'id="cameraModal"' in home_res.text
    assert 'id="pdfPageBar"' in home_res.text
    assert "application/pdf" in home_res.text

    i18n_res = client.get("/static/i18n.js")
    assert i18n_res.status_code == 200
    assert "ckb:" in i18n_res.text
    assert "کوردی" in i18n_res.text

    health_res = client.get("/api/health")
    assert health_res.status_code == 200
    data = health_res.json()
    assert data["status"] == "ok"
    assert "opencv_version" in data
    assert "gemini_configured" in data
    assert "gemini_model" in data
    assert data["pdf_supported"] is True
    assert data["max_pdf_pages"] >= 5


def test_preview_enhance_endpoint():
    res = client.post(
        "/api/preview-enhance",
        files={"file": ("notes.png", _sample_png_bytes(), "image/png")},
        data={"enhance_mode": "adaptive", "denoise_strength": "8", "block_size": "21", "threshold_c": "10"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["enhanced_image"].startswith("data:image/png;base64,")
    assert body["mode"] == "adaptive"
    assert len(body["steps_applied"]) >= 2


def test_digitize_endpoint_with_mocked_gemini(monkeypatch):
    def fake_transcribe(
        image_bytes,
        mime_type="image/png",
        language_mode="auto",
        model=None,
        original_image_bytes=None,
        original_mime_type="image/jpeg",
    ):
        assert len(image_bytes) > 0
        assert mime_type == "image/png"
        # When OpenCV enhancement is active, the clean color original is also sent
        assert original_image_bytes is not None and len(original_image_bytes) > 0
        assert original_mime_type == "image/jpeg"
        return TranscriptionResult(
            text="سڵاو کوردستان\nHello Kurdistan",
            detected_direction="rtl",
            word_count=4,
            char_count=28,
            model_used="gemini-3.8-flash",
        )

    monkeypatch.setattr("backend.main.transcribe_image", fake_transcribe)

    res = client.post(
        "/api/digitize",
        files={"file": ("handwriting.png", _sample_png_bytes(), "image/png")},
        data={"language_mode": "bilingual", "enhance_mode": "adaptive"},
    )
    assert res.status_code == 200
    body = res.json()
    assert "سڵاو کوردستان" in body["text"]
    assert body["detected_direction"] == "rtl"
    assert body["model_used"] == "gemini-3.8-flash"
    assert body["enhanced_image"].startswith("data:image/png;base64,")


def test_digitize_returns_503_when_api_key_missing(monkeypatch):
    def fake_missing_key(*args, **kwargs):
        raise GeminiOCRConfigurationError("GEMINI_API_KEY is not configured yet.")

    monkeypatch.setattr("backend.main.transcribe_image", fake_missing_key)

    res = client.post(
        "/api/digitize",
        files={"file": ("handwriting.png", _sample_png_bytes(), "image/png")},
    )
    assert res.status_code == 503
    assert "GEMINI_API_KEY" in res.json()["detail"]


def test_export_txt_and_docx_endpoints():
    payload = {
        "text": "ئەمە دەستنووسێکی کوردییە.\nThis is an English note.",
        "filename": "college_notes",
    }

    txt_res = client.post("/api/export/txt", json=payload)
    assert txt_res.status_code == 200
    assert "college_notes.txt" in txt_res.headers["content-disposition"]
    assert "ئەمە دەستنووسێکی کوردییە." in txt_res.content.decode("utf-8-sig")

    docx_res = client.post("/api/export/docx", json=payload)
    assert docx_res.status_code == 200
    assert "college_notes.docx" in docx_res.headers["content-disposition"]
    # DOCX files are ZIP archives starting with PK\x03\x04
    assert docx_res.content.startswith(b"PK\x03\x04")


def test_gemini_fallback_on_503_overload(monkeypatch):
    from backend.services import gemini_ocr

    tried_models = []

    class FakeModels:
        def generate_content(self, model, contents, config):
            tried_models.append(model)
            assert config.temperature == 0.0
            assert config.system_instruction
            if model == "gemini-3.5-flash-lite":
                raise RuntimeError("503 UNAVAILABLE: This model is currently experiencing high demand.")

            class FakeResp:
                text = "سڵاو کوردستان.\nHello Ranya!"

            return FakeResp()

    class FakeClient:
        def __init__(self, api_key, **kwargs):
            self.models = FakeModels()

    monkeypatch.setattr(gemini_ocr, "get_gemini_api_key", lambda: "fake-test-key")
    monkeypatch.setattr(gemini_ocr.genai, "Client", FakeClient)

    result = gemini_ocr.transcribe_image(_sample_png_bytes(), model="gemini-3.5-flash-lite")
    assert tried_models == ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"]
    assert result.model_used == "gemini-3.1-flash-lite"
    assert "سڵاو کوردستان." in result.text


def test_gemini_fallback_on_quota_or_404(monkeypatch):
    from backend.services import gemini_ocr

    tried_models = []

    class FakeModels:
        def generate_content(self, model, contents, config):
            tried_models.append(model)
            if model == "gemini-4-neon":
                raise RuntimeError("429 RESOURCE_EXHAUSTED: quota exceeded for this model.")
            if model == "gemini-3.5-flash-lite":
                raise RuntimeError("504 DEADLINE_EXCEEDED: timed out.")

            class FakeResp:
                text = "سڵاو کوردستان."

            return FakeResp()

    class FakeClient:
        def __init__(self, api_key, **kwargs):
            self.models = FakeModels()

    monkeypatch.setattr(gemini_ocr, "get_gemini_api_key", lambda: "fake-test-key")
    monkeypatch.setattr(gemini_ocr.genai, "Client", FakeClient)

    result = gemini_ocr.transcribe_image(_sample_png_bytes(), model="gemini-4-neon")
    assert tried_models == ["gemini-4-neon", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"]
    assert result.model_used == "gemini-3.1-flash-lite"
    assert "سڵاو کوردستان." in result.text


def test_pdf_pages_and_preview_endpoints():
    pdf_bytes = _sample_pdf_bytes(num_pages=5)

    pages_res = client.post(
        "/api/pdf-pages",
        files={"file": ("demo_5_pages.pdf", pdf_bytes, "application/pdf")},
    )
    assert pages_res.status_code == 200
    body = pages_res.json()
    assert body["page_count"] == 5
    assert len(body["pages"]) == 5
    assert body["pages"][0]["page_number"] == 1
    assert body["pages"][4]["page_number"] == 5
    assert body["pages"][0]["image_data_url"].startswith("data:image/jpeg;base64,")

    # Preview OpenCV enhancement directly on page 2 of a PDF
    preview_res = client.post(
        "/api/preview-enhance",
        files={"file": ("demo_5_pages.pdf", pdf_bytes, "application/pdf")},
        data={"enhance_mode": "manuscript", "page": "2"},
    )
    assert preview_res.status_code == 200
    assert preview_res.json()["enhanced_image"].startswith("data:image/png;base64,")

    # Non-PDF uploaded to /api/pdf-pages should fail cleanly with 400
    bad_res = client.post(
        "/api/pdf-pages",
        files={"file": ("not_a_pdf.png", _sample_png_bytes(), "image/png")},
    )
    assert bad_res.status_code == 400


def test_digitize_five_page_pdf_and_export(monkeypatch):
    call_counter = {"count": 0}

    def fake_transcribe(*args, **kwargs):
        call_counter["count"] += 1
        page_num = call_counter["count"]
        text = f"ئەمە لاپەڕەی {page_num}ـە لە دەستنووسی کوردی."
        return TranscriptionResult(
            text=text,
            detected_direction="rtl",
            word_count=len(text.split()),
            char_count=len(text),
            model_used="gemini-3.1-flash-lite",
        )

    monkeypatch.setattr("backend.main.transcribe_image", fake_transcribe)

    res = client.post(
        "/api/digitize",
        files={"file": ("kurdish_demo_5pages.pdf", _sample_pdf_bytes(5), "application/pdf")},
        data={"language_mode": "kurdish", "enhance_mode": "manuscript"},
    )
    assert res.status_code == 200
    body = res.json()
    assert call_counter["count"] == 5
    assert body["page_count"] == 5
    assert len(body["pages"]) == 5
    assert body["detected_direction"] == "rtl"
    assert "--- Page 1 ---" in body["text"]
    assert "--- Page 5 ---" in body["text"]
    assert "ئەمە لاپەڕەی 5ـە" in body["text"]

    # Confirm the combined 5-page Kurdish text downloads cleanly as .docx
    docx_res = client.post(
        "/api/export/docx",
        json={"text": body["text"], "filename": "kurdish_demo_5pages_digitized"},
    )
    assert docx_res.status_code == 200
    assert docx_res.content.startswith(b"PK\x03\x04")


def test_pdf_rejects_too_many_pages(monkeypatch):
    monkeypatch.setattr("backend.main.MAX_PDF_PAGES", 3)
    res = client.post(
        "/api/pdf-pages",
        files={"file": ("too_big.pdf", _sample_pdf_bytes(5), "application/pdf")},
    )
    assert res.status_code == 400
    assert "up to 3 pages" in res.json()["detail"]
