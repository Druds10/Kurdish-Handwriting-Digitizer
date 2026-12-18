"""Export service for downloading transcribed text as `.txt` or RTL-aware `.docx`.

Special care is taken for Kurdish (Sorani):
- `.txt` files use UTF-8 with BOM (`utf-8-sig`) so Windows Notepad opens Kurdish cleanly.
- `.docx` files inject OpenXML `<w:bidi w:val="1"/>` and `<w:rtl w:val="1"/>` tags
  for Kurdish/Arabic paragraphs so Microsoft Word renders Right-to-Left text and
  punctuation natively, while keeping English paragraphs Left-to-Right.
"""

import io
import re

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Pt, RGBColor


_RTL_CHAR_PATTERN = re.compile(r"[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]")
_LATIN_CHAR_PATTERN = re.compile(r"[A-Za-z]")


def is_rtl_paragraph(text: str) -> bool:
    """Return True if a line/paragraph is predominantly Right-to-Left (Kurdish/Arabic)."""
    rtl_count = len(_RTL_CHAR_PATTERN.findall(text))
    latin_count = len(_LATIN_CHAR_PATTERN.findall(text))
    return rtl_count > 0 and rtl_count >= latin_count


def sanitize_filename(filename: str | None, extension: str) -> str:
    """Clean a user-provided filename to safe ASCII characters with the desired extension."""
    raw = (filename or "digitized_manuscript").strip()
    # Strip any directory separators or existing extension
    raw = raw.replace("\\", "/").split("/")[-1]
    if "." in raw:
        raw = raw.rsplit(".", 1)[0]
    safe = re.sub(r"[^A-Za-z0-9_\- ]+", "", raw).strip().replace(" ", "_")
    if not safe:
        safe = "digitized_manuscript"
    ext = extension.lstrip(".")
    return f"{safe[:64]}.{ext}"


def export_to_txt(text: str) -> bytes:
    """Encode transcribed text as UTF-8 with BOM (friendly for Windows Notepad)."""
    normalized = (text or "").replace("\r\n", "\n").replace("\r", "\n").replace("\n", "\r\n")
    return normalized.encode("utf-8-sig")


def _upgrade_compatibility_mode(doc: Document) -> None:
    """Upgrade python-docx's legacy Word 2010 template (mode 14) to modern Word (mode 15)."""
    compat_tag = qn("w:compatSetting")
    for setting in doc.settings.element.findall(f".//{compat_tag}"):
        if setting.get(qn("w:name")) == "compatibilityMode":
            setting.set(qn("w:val"), "15")


def _configure_rtl_paragraph(paragraph) -> None:
    """Attach OpenXML `<w:bidi w:val="1"/>` so Word aligns and flows the paragraph Right-to-Left.

    Important OpenXML quirk:
    In Microsoft Word, setting `<w:jc w:val="right"/>` together with `<w:bidi w:val="1"/>`
    is interpreted as logical-end (the LEFT margin!). Leaving `<w:jc>` unset on a `<w:bidi/>`
    paragraph makes Word, Google Docs, and LibreOffice naturally align it to the RIGHT margin.
    """
    p_pr = paragraph._element.get_or_add_pPr()

    # Remove any explicit <w:jc> so Word uses the RTL paragraph's natural right-margin alignment
    existing_jc = p_pr.find(qn("w:jc"))
    if existing_jc is not None:
        p_pr.remove(existing_jc)

    existing_bidi = p_pr.find(qn("w:bidi"))
    if existing_bidi is not None:
        p_pr.remove(existing_bidi)

    bidi = OxmlElement("w:bidi")
    bidi.set(qn("w:val"), "1")
    # Place <w:bidi> before <w:spacing>/<w:jc> to follow OOXML CT_PPr schema order
    p_pr.insert(0, bidi)


def _configure_run_font(
    run,
    font_name: str = "Arial",
    font_size_pt: int = 12,
    rtl: bool = False,
    bold: bool = False,
) -> None:
    """Set font family, complex-script font/size (`w:szCs`), and optional `<w:rtl/>`."""
    run.font.name = font_name
    run.font.size = Pt(font_size_pt)
    if bold:
        run.bold = True

    r_pr = run._element.get_or_add_rPr()
    r_fonts = r_pr.find(qn("w:rFonts"))
    if r_fonts is None:
        r_fonts = OxmlElement("w:rFonts")
        r_pr.insert(0, r_fonts)
    r_fonts.set(qn("w:ascii"), font_name)
    r_fonts.set(qn("w:hAnsi"), font_name)
    r_fonts.set(qn("w:cs"), font_name)

    # Word uses <w:szCs> (half-points) for Kurdish/Arabic complex-script font size
    sz_cs = r_pr.find(qn("w:szCs"))
    if sz_cs is None:
        sz_cs = OxmlElement("w:szCs")
        r_pr.append(sz_cs)
    sz_cs.set(qn("w:val"), str(int(font_size_pt * 2)))

    if bold and r_pr.find(qn("w:bCs")) is None:
        b_cs = OxmlElement("w:bCs")
        r_pr.append(b_cs)

    if rtl:
        rtl_elem = OxmlElement("w:rtl")
        rtl_elem.set(qn("w:val"), "1")
        r_pr.append(rtl_elem)

        lang_elem = r_pr.find(qn("w:lang"))
        if lang_elem is None:
            lang_elem = OxmlElement("w:lang")
            r_pr.append(lang_elem)
        lang_elem.set(qn("w:bidi"), "ckb-Arab-IQ")


def export_to_docx(text: str, title: str | None = None) -> bytes:
    """Generate an RTL-aware Microsoft Word (.docx) document in memory."""
    doc = Document()
    _upgrade_compatibility_mode(doc)

    # Configure clean default document typography
    normal_style = doc.styles["Normal"]
    normal_style.font.name = "Arial"
    normal_style.font.size = Pt(12)

    if title and title.strip():
        heading_p = doc.add_paragraph()
        heading_p.paragraph_format.space_after = Pt(10)
        title_rtl = is_rtl_paragraph(title)
        if title_rtl:
            _configure_rtl_paragraph(heading_p)
        else:
            heading_p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        title_run = heading_p.add_run(title.strip())
        title_run.font.color.rgb = RGBColor(0x1E, 0x29, 0x3B)
        _configure_run_font(title_run, font_name="Arial", font_size_pt=15, rtl=title_rtl, bold=True)

    lines = (text or "").replace("\r\n", "\n").replace("\r", "\n").split("\n")
    for line in lines:
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(4)

        if not line.strip():
            # Preserve intentional blank line between paragraphs
            continue

        rtl = is_rtl_paragraph(line)
        if rtl:
            _configure_rtl_paragraph(p)
        else:
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT

        run = p.add_run(line)
        _configure_run_font(run, font_name="Arial", font_size_pt=12, rtl=rtl)

    buffer = io.BytesIO()
    doc.save(buffer)
    return buffer.getvalue()
