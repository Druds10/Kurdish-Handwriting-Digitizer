"""Unit tests for the OpenCV image enhancement pipeline."""

import cv2
import numpy as np
import pytest

from backend.services.image_processor import enhance_image


def _make_sample_handwriting_png(width: int = 400, height: int = 200) -> bytes:
    """Create a synthetic noisy handwritten-like image in memory."""
    img = np.full((height, width, 3), 235, dtype=np.uint8)
    # Add subtle uneven background gradient (simulating paper lighting)
    gradient = np.linspace(0, 30, width, dtype=np.uint8)
    img[:, :, 0] = np.clip(img[:, :, 0] - gradient, 0, 255)
    # Draw simulated ink text strokes
    cv2.putText(img, "Kurdish & English", (30, 110), cv2.FONT_HERSHEY_SIMPLEX, 1.0, (25, 25, 25), 2)
    ok, buf = cv2.imencode(".png", img)
    assert ok
    return buf.tobytes()


def test_enhance_adaptive_pipeline():
    raw = _make_sample_handwriting_png()
    result = enhance_image(raw, mode="adaptive", denoise_strength=8, block_size=20, threshold_c=10)

    assert result.mime_type == "image/png"
    assert result.preview_data_url.startswith("data:image/png;base64,")
    assert result.original_width == 400
    assert result.original_height == 200
    assert result.processed_width == 400
    assert result.processed_height == 200
    assert any("Grayscale" in s for s in result.steps_applied)
    assert any("denoising" in s.lower() for s in result.steps_applied)
    # Even block_size=20 must be coerced to odd 21
    assert any("block=21" in s for s in result.steps_applied)

    decoded = cv2.imdecode(np.frombuffer(result.image_bytes, np.uint8), cv2.IMREAD_UNCHANGED)
    assert decoded is not None
    # Adaptive thresholding produces a 2D binary image (values 0 and 255)
    assert decoded.ndim == 2
    assert set(np.unique(decoded)).issubset({0, 255})


def test_enhance_manuscript_mode():
    raw = _make_sample_handwriting_png()
    result = enhance_image(raw, mode="manuscript", denoise_strength=6)

    assert result.mode == "manuscript"
    assert any("CLAHE" in s for s in result.steps_applied)
    assert len(result.image_bytes) > 0


def test_enhance_none_mode_preserves_color():
    raw = _make_sample_handwriting_png()
    result = enhance_image(raw, mode="none")

    assert result.mode == "none"
    decoded = cv2.imdecode(np.frombuffer(result.image_bytes, np.uint8), cv2.IMREAD_UNCHANGED)
    assert decoded is not None
    assert decoded.ndim == 3


def test_enhance_rejects_invalid_bytes_and_mode():
    with pytest.raises(ValueError, match="empty"):
        enhance_image(b"")

    with pytest.raises(ValueError, match="Could not decode"):
        enhance_image(b"not-a-valid-image-file")

    raw = _make_sample_handwriting_png()
    with pytest.raises(ValueError, match="Unsupported enhance mode"):
        enhance_image(raw, mode="invalid_mode")
