"""Unit tests for UTF-8 .txt and RTL-aware .docx document export."""

import io

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn

from backend.services.exporter import (
    export_to_docx,
    export_to_txt,
    is_rtl_paragraph,
    sanitize_filename,
)


KURDISH_SORANI_SAMPLE = "سڵاو، چۆنی؟ ئەمە تاقیکردنەوەی پیتەکانی پ، چ، ژ، ڤ، گ، ڵ، ڕ، ۆ، ێ."
ENGLISH_SAMPLE = "This is an English line from a handwritten manuscript."


def test_is_rtl_paragraph_detection():
    assert is_rtl_paragraph(KURDISH_SORANI_SAMPLE) is True
    assert is_rtl_paragraph(ENGLISH_SAMPLE) is False
    assert is_rtl_paragraph("   ") is False


def test_export_to_txt_preserves_sorani_utf8_with_bom():
    text = f"{KURDISH_SORANI_SAMPLE}\n{ENGLISH_SAMPLE}"
    raw_bytes = export_to_txt(text)

    # Starts with UTF-8 BOM for Windows Notepad compatibility
    assert raw_bytes.startswith(b"\xef\xbb\xbf")
    decoded = raw_bytes.decode("utf-8-sig")
    assert KURDISH_SORANI_SAMPLE in decoded
    assert ENGLISH_SAMPLE in decoded


def test_export_to_docx_sets_rtl_xml_for_kurdish_and_ltr_for_english():
    text = f"{KURDISH_SORANI_SAMPLE}\n\n{ENGLISH_SAMPLE}"
    docx_bytes = export_to_docx(text, title="Manuscript Transcription")

    doc = Document(io.BytesIO(docx_bytes))
    non_empty = [p for p in doc.paragraphs if p.text.strip()]
    assert len(non_empty) == 3  # Title + Kurdish line + English line

    kurdish_p = non_empty[1]
    english_p = non_empty[2]

    assert kurdish_p.text == KURDISH_SORANI_SAMPLE
    # In Word OOXML, <w:bidi w:val="1"/> with NO <w:jc w:val="right"/> aligns natively to the right margin
    # (setting w:jc="right" alongside w:bidi causes Word to flip the paragraph to the LEFT margin!)
    assert kurdish_p.alignment is None

    # Verify OpenXML <w:bidi w:val="1"/> on paragraph, <w:rtl w:val="1"/> and <w:szCs> on run
    bidi_elements = kurdish_p._element.findall(f".//{qn('w:bidi')}")
    rtl_elements = kurdish_p._element.findall(f".//{qn('w:rtl')}")
    sz_cs_elements = kurdish_p._element.findall(f".//{qn('w:szCs')}")
    assert len(bidi_elements) == 1
    assert bidi_elements[0].get(qn("w:val")) == "1"
    assert len(rtl_elements) == 1
    assert rtl_elements[0].get(qn("w:val")) == "1"
    assert len(sz_cs_elements) == 1
    assert sz_cs_elements[0].get(qn("w:val")) == "24"

    # English paragraph should remain Left-to-Right without bidi/rtl tags
    assert english_p.text == ENGLISH_SAMPLE
    assert english_p.alignment == WD_ALIGN_PARAGRAPH.LEFT
    assert len(english_p._element.findall(f".//{qn('w:bidi')}")) == 0


def test_sanitize_filename():
    assert sanitize_filename("../../secret/my notes!.png", "docx") == "my_notes.docx"
    assert sanitize_filename("", "txt") == "digitized_manuscript.txt"
