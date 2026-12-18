"""OpenCV image enhancement pipeline for handwritten notes and manuscripts.

Steps applied (depending on selected preset):
1. Safe decode & proportional resize (keeps denoising fast on high-res phone photos).
2. Grayscale conversion (removes colored paper tints and lighting casts).
3. Edge-preserving Bilateral Denoising (reduces camera grain while keeping pen strokes crisp).
4. Adaptive Gaussian Thresholding or CLAHE Soft Contrast (aged manuscripts, blue ink & grid paper).
"""

from dataclasses import dataclass
import base64
import io
import cv2
import numpy as np
from PIL import Image, ImageOps

try:
    import pillow_heif

    pillow_heif.register_heif_opener()
except ImportError:
    pass

from backend.config import MAX_IMAGE_DIMENSION


VALID_ENHANCE_MODES = {"adaptive", "manuscript", "none"}


@dataclass
class ProcessedImageResult:
    """Container for the enhanced image bytes, browser preview, and pipeline metadata."""

    image_bytes: bytes
    mime_type: str
    preview_data_url: str
    original_width: int
    original_height: int
    processed_width: int
    processed_height: int
    steps_applied: list[str]
    mode: str
    original_image_bytes: bytes = b""
    original_mime_type: str = "image/jpeg"


def _clamp(value: int, low: int, high: int) -> int:
    return max(low, min(high, value))


def _ensure_odd(value: int, minimum: int = 3) -> int:
    """OpenCV adaptiveThreshold requires an odd blockSize >= 3."""
    value = max(minimum, value)
    return value if value % 2 == 1 else value + 1


def _decode_image_bytes(image_bytes: bytes) -> np.ndarray | None:
    """Decode raw image bytes into a BGR OpenCV array (with Pillow/HEIC fallback)."""
    np_buffer = np.frombuffer(image_bytes, dtype=np.uint8)
    image = cv2.imdecode(np_buffer, cv2.IMREAD_COLOR)
    if image is not None:
        return image

    # Fallback to Pillow (handles HEIC/HEIF and other formats OpenCV cannot decode directly)
    try:
        with Image.open(io.BytesIO(image_bytes)) as pil_img:
            pil_img = ImageOps.exif_transpose(pil_img).convert("RGB")
            return cv2.cvtColor(np.array(pil_img), cv2.COLOR_RGB2BGR)
    except Exception:
        return None


def enhance_image(
    image_bytes: bytes,
    mode: str = "adaptive",
    denoise_strength: int = 10,
    block_size: int = 21,
    threshold_c: int = 10,
) -> ProcessedImageResult:
    """Run OpenCV preprocessing on raw uploaded image bytes.

    Args:
        image_bytes: Raw file bytes (JPG, PNG, WebP, BMP, etc.).
        mode:
            - "adaptive": Grayscale -> Denoising -> Adaptive Gaussian Thresholding.
            - "manuscript": Grayscale -> Denoising -> CLAHE Soft Contrast (great for faded ink).
            - "none": Skip OpenCV enhancement and pass the original image through.
        denoise_strength: Strength for edge-preserving `cv2.bilateralFilter` (0 disables denoising).
        block_size: Neighborhood window size for adaptive thresholding (forced odd, 3..99).
        threshold_c: Constant subtracted from weighted local mean (-20..40).

    Returns:
        ProcessedImageResult with PNG bytes, Base64 data URL, and metadata.
    """
    if not image_bytes:
        raise ValueError("Uploaded file is empty.")

    normalized_mode = (mode or "adaptive").strip().lower()
    if normalized_mode not in VALID_ENHANCE_MODES:
        raise ValueError(
            f"Unsupported enhance mode '{mode}'. Choose from: {', '.join(sorted(VALID_ENHANCE_MODES))}."
        )

    # Decode raw bytes safely (works even with non-ASCII / Kurdish filenames and HEIC photos)
    image = _decode_image_bytes(image_bytes)
    if image is None:
        raise ValueError("Could not decode image. Please upload a valid JPG, PNG, WebP, BMP, TIFF, or HEIC file.")

    orig_h, orig_w = image.shape[:2]
    steps: list[str] = []

    # Resize very large photos proportionally so denoising stays fast (< 1 second)
    longest_side = max(orig_h, orig_w)
    if longest_side > MAX_IMAGE_DIMENSION:
        scale = MAX_IMAGE_DIMENSION / float(longest_side)
        new_w = max(1, int(round(orig_w * scale)))
        new_h = max(1, int(round(orig_h * scale)))
        image = cv2.resize(image, (new_w, new_h), interpolation=cv2.INTER_AREA)
        steps.append(f"Resized ({orig_w}x{orig_h} -> {new_w}x{new_h})")

    # Keep a clean, compact color copy (already safely resized) so Gemini can cross-check faint ink
    ok_orig, encoded_orig = cv2.imencode(
        ".jpg",
        image,
        [cv2.IMWRITE_JPEG_QUALITY, 85],
    )
    original_jpeg_bytes = encoded_orig.tobytes() if ok_orig else b""

    clean_denoise = _clamp(int(denoise_strength), 0, 30)
    clean_block = _ensure_odd(_clamp(int(block_size), 3, 99))
    clean_c = _clamp(int(threshold_c), -20, 40)

    if normalized_mode == "none":
        processed = image
        steps.append("Original image (OpenCV enhancement skipped)")
    else:
        # Step 1: Convert to Grayscale
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        steps.append("Grayscale conversion")

        # Step 2: Fast edge-preserving denoising (removes paper grain in ~0.1s while keeping pen strokes sharp)
        if clean_denoise > 0:
            sigma = float(clean_denoise * 4)
            denoised = cv2.bilateralFilter(gray, d=7, sigmaColor=sigma, sigmaSpace=sigma)
            steps.append(f"Bilateral denoising (strength={clean_denoise})")
        else:
            denoised = gray

        # Step 3: Thresholding or Soft Contrast Enhancement
        if normalized_mode == "adaptive":
            processed = cv2.adaptiveThreshold(
                denoised,
                255,
                cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
                cv2.THRESH_BINARY,
                clean_block,
                clean_c,
            )
            steps.append(
                f"Adaptive Gaussian thresholding (block={clean_block}, C={clean_c})"
            )
        else:
            # "manuscript" preset: gentle contrast boost that preserves faint pencil/ink
            clahe = cv2.createCLAHE(clipLimit=2.2, tileGridSize=(8, 8))
            processed = clahe.apply(denoised)
            steps.append("CLAHE soft contrast enhancement (aged manuscript mode)")

    proc_h, proc_w = processed.shape[:2]

    # Encode output as lossless PNG with balanced compression for crisp text edges and fast upload
    ok, encoded_png = cv2.imencode(".png", processed, [cv2.IMWRITE_PNG_COMPRESSION, 6])
    if not ok:
        raise RuntimeError("Failed to encode enhanced image to PNG.")

    png_bytes = encoded_png.tobytes()
    b64_str = base64.b64encode(png_bytes).decode("ascii")
    preview_data_url = f"data:image/png;base64,{b64_str}"

    return ProcessedImageResult(
        image_bytes=png_bytes,
        mime_type="image/png",
        preview_data_url=preview_data_url,
        original_width=orig_w,
        original_height=orig_h,
        processed_width=proc_w,
        processed_height=proc_h,
        steps_applied=steps,
        mode=normalized_mode,
        original_image_bytes=original_jpeg_bytes,
        original_mime_type="image/jpeg",
    )
