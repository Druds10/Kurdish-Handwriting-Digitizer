/**
 * Frontend logic for AI-Powered Kurdish & English Handwriting & Manuscript Digitizer.
 * Handles drag-and-drop upload, clipboard paste, live webcam paper capture,
 * OpenCV live preview, Gemini Vision digitization, side-by-side viewer controls,
 * RTL/LTR toggling, copy, and .txt/.docx downloads.
 */

const i18n = window.AppI18n;
const t = (key, vars = null) => i18n.t(key, vars);

const state = {
  selectedFile: null,
  isPdf: false,
  isExtractingPdf: false,
  pdfPages: [], // [{ pageNumber, width, height, originalUrl, enhancedUrl, steps, imageInfo, file, text }]
  currentPageIndex: 0,
  maxPdfPages: 15,
  originalImageUrl: null,
  enhancedImageUrl: null,
  activeImageTab: "original", // "original" | "enhanced"
  zoom: 1.0,
  isProcessing: false,
  geminiConfigured: false,
  healthStatus: "checking", // "checking" | "ready" | "key_needed" | "offline"
  geminiModel: "",
  lastSteps: null,
  lastImageInfo: null,
  lastModelTag: null, // { model, totalSecs, pageCount }
  copyFeedbackActive: false,
};

// State for the Webcam Paper Scanner modal
const cameraState = {
  isOpen: false,
  stream: null,
  isStreaming: false,
  isReviewing: false,
  cropToFrame: true,
  isFlipped: false,
  timerEnabled: false,
  countdownInterval: null,
  selectedDeviceId: "",
  capturedBlob: null,
  capturedPreviewUrl: null,
  statusDotClass: "dot",
  statusMode: "starting", // "starting" | "live" | "captured" | "unavailable" | "error"
  statusDims: null, // { w, h }
  messageState: null, // { titleKey, bodyKey, rawBody, showRetry, localhostUrl, showFallback }
};

// DOM Elements
const els = {
  langToggleBtn: document.getElementById("langToggleBtn"),
  apiStatusBadge: document.getElementById("apiStatusBadge"),
  apiStatusDot: document.getElementById("apiStatusDot"),
  apiStatusText: document.getElementById("apiStatusText"),
  apiKeyBanner: document.getElementById("apiKeyBanner"),
  dismissBannerBtn: document.getElementById("dismissBannerBtn"),

  dropZone: document.getElementById("dropZone"),
  fileInput: document.getElementById("fileInput"),
  dropZoneTitle: document.getElementById("dropZoneTitle"),
  dropZoneSubtitle: document.getElementById("dropZoneSubtitle"),
  pasteImageBtn: document.getElementById("pasteImageBtn"),
  openCameraBtn: document.getElementById("openCameraBtn"),

  cameraModal: document.getElementById("cameraModal"),
  closeCameraBtn: document.getElementById("closeCameraBtn"),
  cameraLiveDot: document.getElementById("cameraLiveDot"),
  cameraStatusText: document.getElementById("cameraStatusText"),
  cameraVideo: document.getElementById("cameraVideo"),
  cameraPreviewImg: document.getElementById("cameraPreviewImg"),
  cameraCanvas: document.getElementById("cameraCanvas"),
  cameraGuideOverlay: document.getElementById("cameraGuideOverlay"),
  cameraFrameGuide: document.getElementById("cameraFrameGuide"),
  cameraGuideHint: document.getElementById("cameraGuideHint"),
  cameraCountdown: document.getElementById("cameraCountdown"),
  cameraCountdownNum: document.getElementById("cameraCountdownNum"),
  cameraFlash: document.getElementById("cameraFlash"),
  cameraMessageOverlay: document.getElementById("cameraMessageOverlay"),
  cameraMessageTitle: document.getElementById("cameraMessageTitle"),
  cameraMessageBody: document.getElementById("cameraMessageBody"),
  cameraRetryBtn: document.getElementById("cameraRetryBtn"),
  cameraLocalhostLink: document.getElementById("cameraLocalhostLink"),
  cameraFallbackBtn: document.getElementById("cameraFallbackBtn"),
  cameraFallbackInput: document.getElementById("cameraFallbackInput"),
  cameraLiveControls: document.getElementById("cameraLiveControls"),
  cameraSelect: document.getElementById("cameraSelect"),
  cameraCropBtn: document.getElementById("cameraCropBtn"),
  cameraFlipBtn: document.getElementById("cameraFlipBtn"),
  cameraTimerBtn: document.getElementById("cameraTimerBtn"),
  capturePhotoBtn: document.getElementById("capturePhotoBtn"),
  captureBtnLabel: document.getElementById("captureBtnLabel"),
  cameraReviewControls: document.getElementById("cameraReviewControls"),
  retakePhotoBtn: document.getElementById("retakePhotoBtn"),
  rotatePhotoBtn: document.getElementById("rotatePhotoBtn"),
  usePhotoBtn: document.getElementById("usePhotoBtn"),
  useAndDigitizeBtn: document.getElementById("useAndDigitizeBtn"),

  languageMode: document.getElementById("languageMode"),
  enhanceMode: document.getElementById("enhanceMode"),
  toggleAdvancedBtn: document.getElementById("toggleAdvancedBtn"),
  advancedPanel: document.getElementById("advancedPanel"),
  advancedChevron: document.getElementById("advancedChevron"),
  denoiseSlider: document.getElementById("denoiseSlider"),
  denoiseValue: document.getElementById("denoiseValue"),
  blockSizeSlider: document.getElementById("blockSizeSlider"),
  blockSizeValue: document.getElementById("blockSizeValue"),
  thresholdCSlider: document.getElementById("thresholdCSlider"),
  thresholdCValue: document.getElementById("thresholdCValue"),

  previewEnhanceBtn: document.getElementById("previewEnhanceBtn"),
  digitizeBtn: document.getElementById("digitizeBtn"),
  digitizeSpinner: document.getElementById("digitizeSpinner"),
  digitizeIcon: document.getElementById("digitizeIcon"),
  digitizeBtnLabel: document.getElementById("digitizeBtnLabel"),

  errorAlert: document.getElementById("errorAlert"),
  errorAlertText: document.getElementById("errorAlertText"),
  closeErrorBtn: document.getElementById("closeErrorBtn"),

  tabOriginal: document.getElementById("tabOriginal"),
  tabEnhanced: document.getElementById("tabEnhanced"),
  pdfPageBar: document.getElementById("pdfPageBar"),
  pdfPrevPageBtn: document.getElementById("pdfPrevPageBtn"),
  pdfNextPageBtn: document.getElementById("pdfNextPageBtn"),
  pdfPageLabel: document.getElementById("pdfPageLabel"),
  pdfProgressWrap: document.getElementById("pdfProgressWrap"),
  pdfProgressFill: document.getElementById("pdfProgressFill"),
  zoomOutBtn: document.getElementById("zoomOutBtn"),
  zoomInBtn: document.getElementById("zoomInBtn"),
  zoomResetBtn: document.getElementById("zoomResetBtn"),
  zoomLabel: document.getElementById("zoomLabel"),
  imagePlaceholder: document.getElementById("imagePlaceholder"),
  previewImage: document.getElementById("previewImage"),
  pipelineMetaLabel: document.getElementById("pipelineMetaLabel"),
  pipelineBadges: document.getElementById("pipelineBadges"),

  modelTag: document.getElementById("modelTag"),
  dirAutoBtn: document.getElementById("dirAutoBtn"),
  dirRtlBtn: document.getElementById("dirRtlBtn"),
  dirLtrBtn: document.getElementById("dirLtrBtn"),
  extractedText: document.getElementById("extractedText"),
  wordCount: document.getElementById("wordCount"),
  charCount: document.getElementById("charCount"),
  copyBtn: document.getElementById("copyBtn"),
  copyBtnLabel: document.getElementById("copyBtnLabel"),
  downloadTxtBtn: document.getElementById("downloadTxtBtn"),
  downloadDocxBtn: document.getElementById("downloadDocxBtn"),
  clearTextBtn: document.getElementById("clearTextBtn"),

  toast: document.getElementById("toast"),
};

let toastTimer = null;

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("toast-visible");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.classList.remove("toast-visible");
  }, 2400);
}

function showError(message) {
  els.errorAlertText.textContent = message;
  els.errorAlert.classList.remove("hidden");
}

function hideError() {
  els.errorAlert.classList.add("hidden");
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// ---------------------------------------------------------------------------
// Bilingual UI Helpers (English <-> Kurdish Sorani)
// ---------------------------------------------------------------------------
function formatPageCountLabel(count) {
  return count === 1 ? t("pageCountOne") : t("pageCountMany", { count });
}

function renderHealthStatus() {
  if (state.healthStatus === "ready") {
    els.apiStatusDot.className = "dot dot-ok shrink-0";
    els.apiStatusText.textContent = t("statusReady", { model: state.geminiModel });
  } else if (state.healthStatus === "key_needed") {
    els.apiStatusDot.className = "dot dot-warn shrink-0";
    els.apiStatusText.textContent = t("statusApiKeyNeeded");
  } else if (state.healthStatus === "offline") {
    els.apiStatusDot.className = "dot dot-err shrink-0";
    els.apiStatusText.textContent = t("statusOffline");
  } else {
    els.apiStatusDot.className = "dot shrink-0";
    els.apiStatusText.textContent = t("statusChecking");
  }
}

function renderDropZoneText() {
  if (state.isExtractingPdf && state.selectedFile) {
    els.dropZoneTitle.innerHTML = `<em dir="ltr">${escapeHtml(state.selectedFile.name)}</em>`;
    els.dropZoneSubtitle.textContent = t("dropZoneSubtitlePdfLoading", {
      size: formatBytes(state.selectedFile.size),
    });
    return;
  }

  if (!state.selectedFile) {
    els.dropZoneTitle.innerHTML = t("dropZoneTitleHtml");
    els.dropZoneSubtitle.textContent = t("dropZoneSubtitleDefault", {
      max: state.maxPdfPages,
    });
    return;
  }

  els.dropZoneTitle.innerHTML = `<em dir="ltr">${escapeHtml(state.selectedFile.name)}</em>`;
  if (state.isPdf && state.pdfPages.length > 0) {
    els.dropZoneSubtitle.textContent = t("dropZoneSubtitlePdfLoaded", {
      countLabel: formatPageCountLabel(state.pdfPages.length),
      size: formatBytes(state.selectedFile.size),
    });
  } else {
    els.dropZoneSubtitle.textContent = t("dropZoneSubtitleImage", {
      size: formatBytes(state.selectedFile.size),
    });
  }
}

function renderModelTag() {
  if (!state.lastModelTag || !state.lastModelTag.model) {
    els.modelTag.classList.add("hidden");
    return;
  }

  const { model, totalSecs, pageCount } = state.lastModelTag;
  if (pageCount && pageCount > 0) {
    els.modelTag.textContent =
      pageCount === 1
        ? t("modelTagPdfOne", { model, secs: totalSecs })
        : t("modelTagPdfMany", { model, total: pageCount, secs: totalSecs });
  } else {
    els.modelTag.textContent = t("modelTagSingle", { model, secs: totalSecs });
  }
  els.modelTag.classList.remove("hidden");
}

function renderPipelineArea() {
  if (state.isPdf && state.pdfPages.length > 0) {
    const page = state.pdfPages[state.currentPageIndex];
    if (page && page.steps && page.steps.length) {
      renderPipelineSteps(page.steps, page.imageInfo);
      return;
    }
    els.pipelineBadges.innerHTML = "";
    els.pipelineMetaLabel.textContent = t("pipelineMetaPdfReady", {
      num: page ? page.pageNumber : 1,
      total: state.pdfPages.length,
    });
    els.pipelineMetaLabel.classList.remove("hidden");
    return;
  }

  if (state.lastSteps && state.lastSteps.length) {
    renderPipelineSteps(state.lastSteps, state.lastImageInfo);
    return;
  }

  els.pipelineBadges.innerHTML = "";
  els.pipelineMetaLabel.textContent = state.selectedFile
    ? t("pipelineMetaReady")
    : t("pipelineMetaDefault");
  els.pipelineMetaLabel.classList.remove("hidden");
}

function renderCameraStatus() {
  els.cameraLiveDot.className = cameraState.statusDotClass;
  const dims = cameraState.statusDims;
  if (cameraState.statusMode === "live") {
    els.cameraStatusText.textContent =
      dims && dims.w && dims.h
        ? t("cameraStatusLiveDims", { w: dims.w, h: dims.h })
        : t("cameraStatusLive");
  } else if (cameraState.statusMode === "captured") {
    els.cameraStatusText.textContent = t("cameraStatusCaptured", {
      w: dims ? dims.w : 0,
      h: dims ? dims.h : 0,
    });
  } else if (cameraState.statusMode === "unavailable") {
    els.cameraStatusText.textContent = t("cameraStatusUnavailable");
  } else if (cameraState.statusMode === "error") {
    els.cameraStatusText.textContent = t("cameraStatusError");
  } else {
    els.cameraStatusText.textContent = t("cameraStatusStarting");
  }
}

function renderCameraDynamicUi() {
  renderCameraStatus();
  els.cameraGuideHint.textContent = cameraState.cropToFrame
    ? t("cameraGuideCropOn")
    : t("cameraGuideCropOff");

  if (!cameraState.countdownInterval) {
    els.captureBtnLabel.textContent = t("cameraCaptureBtn");
  }

  if (cameraState.messageState) {
    const { titleKey, bodyKey, rawBody, localhostUrl } = cameraState.messageState;
    els.cameraMessageTitle.textContent = t(titleKey);
    els.cameraMessageBody.textContent = rawBody || t(bodyKey);
    if (localhostUrl) {
      els.cameraLocalhostLink.textContent = t("cameraOpenUrlBtn", { url: localhostUrl });
    }
  }
}

function applyUiLanguage(lang, { announce = false } = {}) {
  i18n.applyLanguageToDom(lang);

  renderHealthStatus();
  renderDropZoneText();
  renderPipelineArea();
  renderModelTag();
  updateTextStats();
  renderCameraDynamicUi();

  if (!state.isProcessing) {
    els.digitizeBtnLabel.textContent = getDefaultDigitizeLabel();
  }
  els.copyBtnLabel.textContent = state.copyFeedbackActive ? t("copiedBtn") : t("copyTextBtn");

  if (announce) {
    showToast(t("langSwitchedToast"));
  }
}

// ---------------------------------------------------------------------------
// Backend Health Check
// ---------------------------------------------------------------------------
async function checkBackendHealth() {
  try {
    const res = await fetch("/api/health");
    if (!res.ok) throw new Error("Health endpoint returned an error.");
    const data = await res.json();
    state.geminiConfigured = Boolean(data.gemini_configured);
    state.geminiModel = data.gemini_model || "";
    if (data.max_pdf_pages) {
      state.maxPdfPages = Number(data.max_pdf_pages);
      if (!state.selectedFile) {
        renderDropZoneText();
      }
    }

    // Status dot colours are defined in styles.css (.dot-ok / .dot-warn / .dot-err)
    if (state.geminiConfigured) {
      state.healthStatus = "ready";
      els.apiKeyBanner.classList.add("hidden");
    } else {
      state.healthStatus = "key_needed";
      els.apiKeyBanner.classList.remove("hidden");
    }
    renderHealthStatus();
  } catch {
    state.healthStatus = "offline";
    renderHealthStatus();
  }
}

// ---------------------------------------------------------------------------
// File Upload (Images & Multi-Page PDFs) & Image Viewer
// ---------------------------------------------------------------------------
function isSupportedImageFile(file) {
  if (!file) return false;
  return (
    (file.type && file.type.startsWith("image/")) ||
    /\.(jpe?g|jfif|png|webp|bmp|tiff?|heic|heif)$/i.test(file.name || "")
  );
}

function isSupportedPdfFile(file) {
  if (!file) return false;
  return (
    (file.type && file.type.toLowerCase() === "application/pdf") ||
    /\.pdf$/i.test(file.name || "")
  );
}

function dataUrlToFile(dataUrl, filename) {
  const [header, base64Body] = dataUrl.split(",");
  const mimeMatch = header.match(/data:([^;]+);base64/i);
  const mimeType = mimeMatch ? mimeMatch[1] : "image/jpeg";
  const binary = atob(base64Body);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new File([bytes], filename, { type: mimeType });
}

function getDefaultDigitizeLabel() {
  if (state.isPdf && state.pdfPages.length > 0) {
    const count = state.pdfPages.length;
    return count === 1 ? t("digitizePdfOne") : t("digitizePdfMany", { count });
  }
  return t("digitizeBtnDefault");
}

function getActivePageFile() {
  if (state.isPdf && state.pdfPages.length > 0) {
    return state.pdfPages[state.currentPageIndex]?.file || null;
  }
  return state.selectedFile;
}

function resetPdfState() {
  state.isPdf = false;
  state.pdfPages = [];
  state.currentPageIndex = 0;
  els.pdfPageBar.classList.add("hidden");
  els.pdfPageBar.classList.remove("flex");
  els.pdfProgressWrap.classList.add("hidden");
  els.pdfProgressFill.style.width = "0%";
}

function updatePdfNavButtons() {
  const total = state.pdfPages.length;
  const current = state.currentPageIndex;
  els.pdfPageLabel.textContent = `${current + 1} / ${total}`;
  els.pdfPrevPageBtn.disabled = state.isProcessing || current <= 0;
  els.pdfNextPageBtn.disabled = state.isProcessing || current >= total - 1;
}

function showPdfPage(index) {
  if (!state.isPdf || !state.pdfPages.length) return;
  const clamped = Math.max(0, Math.min(state.pdfPages.length - 1, index));
  state.currentPageIndex = clamped;

  const page = state.pdfPages[clamped];
  state.originalImageUrl = page.originalUrl;
  state.enhancedImageUrl = page.enhancedUrl;

  els.tabEnhanced.disabled = !page.enhancedUrl;
  const nextTab = state.activeImageTab === "enhanced" && page.enhancedUrl ? "enhanced" : "original";
  setActiveImageTab(nextTab);
  updatePdfNavButtons();
  renderPipelineArea();
}

async function handleSelectedPdf(file) {
  if (state.isProcessing) return;
  hideError();

  // Show loading feedback while the backend renders PDF pages into crisp images
  state.isProcessing = true;
  state.isExtractingPdf = true;
  const previousFile = state.selectedFile;
  state.selectedFile = file;
  els.previewEnhanceBtn.disabled = true;
  els.digitizeBtn.disabled = true;
  els.digitizeSpinner.classList.remove("hidden");
  els.digitizeIcon.classList.add("hidden");
  els.digitizeBtnLabel.textContent = t("readingPdfPages");
  renderDropZoneText();

  try {
    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch("/api/pdf-pages", {
      method: "POST",
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.detail || t("errPdfRead"));
    }

    const baseName = file.name.replace(/\.[^.]+$/, "") || "pdf_document";
    const pages = (data.pages || []).map((p) => ({
      pageNumber: p.page_number,
      width: p.width,
      height: p.height,
      originalUrl: p.image_data_url,
      enhancedUrl: null,
      steps: null,
      imageInfo: null,
      file: dataUrlToFile(p.image_data_url, `${baseName}_page_${p.page_number}.jpg`),
      text: "",
      digitized: false,
    }));

    if (!pages.length) {
      throw new Error(t("errPdfEmpty"));
    }

    if (state.originalImageUrl && !state.isPdf) {
      URL.revokeObjectURL(state.originalImageUrl);
    }

    state.selectedFile = file;
    state.isExtractingPdf = false;
    state.isPdf = true;
    state.pdfPages = pages;
    state.currentPageIndex = 0;
    state.lastSteps = null;
    state.lastImageInfo = null;
    state.zoom = 1.0;

    const countLabel = formatPageCountLabel(pages.length);
    renderDropZoneText();

    if (pages.length > 1) {
      els.pdfPageBar.classList.remove("hidden");
      els.pdfPageBar.classList.add("flex");
    } else {
      els.pdfPageBar.classList.add("hidden");
      els.pdfPageBar.classList.remove("flex");
    }

    els.zoomInBtn.disabled = false;
    els.zoomOutBtn.disabled = false;
    els.zoomResetBtn.disabled = false;

    state.isProcessing = false;
    showPdfPage(0);
    updateZoom();
    showToast(t("toastPdfLoaded", { countLabel }));
  } catch (err) {
    state.isExtractingPdf = false;
    state.selectedFile = previousFile;
    showError(err.message || t("errPdfLoad"));
    renderDropZoneText();
  } finally {
    state.isExtractingPdf = false;
    setLoadingState(false, getDefaultDigitizeLabel());
  }
}

function isHeicFile(file) {
  if (!file) return false;
  const type = (file.type || "").toLowerCase();
  return type === "image/heic" || type === "image/heif" || /\.(heic|heif)$/i.test(file.name || "");
}

async function loadHeicOriginalPreview(file) {
  try {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("enhance_mode", "none");
    const res = await fetch("/api/preview-enhance", { method: "POST", body: formData });
    if (!res.ok) return;
    const data = await res.json();
    if (state.selectedFile === file && data.enhanced_image) {
      state.originalImageUrl = data.enhanced_image;
      if (state.activeImageTab === "original") {
        setActiveImageTab("original");
      }
    }
  } catch {
    // Ignore preview errors; digitization will still work via backend
  }
}

function handleSelectedFile(file) {
  if (!file || state.isProcessing) return;
  hideError();

  if (isSupportedPdfFile(file)) {
    handleSelectedPdf(file);
    return;
  }

  if (!isSupportedImageFile(file)) {
    showError(t("errInvalidFile"));
    return;
  }

  if (state.originalImageUrl && !state.isPdf && state.originalImageUrl.startsWith("blob:")) {
    URL.revokeObjectURL(state.originalImageUrl);
  }
  resetPdfState();

  state.selectedFile = file;
  const heic = isHeicFile(file);
  state.originalImageUrl = heic ? null : URL.createObjectURL(file);
  state.enhancedImageUrl = null;
  state.lastSteps = null;
  state.lastImageInfo = null;
  state.zoom = 1.0;

  renderDropZoneText();

  els.previewEnhanceBtn.disabled = false;
  els.digitizeBtn.disabled = false;
  els.digitizeBtnLabel.textContent = getDefaultDigitizeLabel();
  els.tabEnhanced.disabled = true;
  els.zoomInBtn.disabled = false;
  els.zoomOutBtn.disabled = false;
  els.zoomResetBtn.disabled = false;

  renderPipelineArea();
  setActiveImageTab("original");
  updateZoom();

  if (heic) {
    loadHeicOriginalPreview(file);
  }
}

function escapeHtml(str) {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function setActiveImageTab(tab) {
  state.activeImageTab = tab;

  const isOriginal = tab === "original";
  els.tabOriginal.classList.toggle("active", isOriginal);
  els.tabEnhanced.classList.toggle("active", !isOriginal);

  const targetSrc = isOriginal ? state.originalImageUrl : state.enhancedImageUrl;
  if (targetSrc) {
    els.previewImage.src = targetSrc;
    els.previewImage.classList.remove("hidden");
    els.imagePlaceholder.classList.add("hidden");
  } else {
    els.previewImage.classList.add("hidden");
    els.imagePlaceholder.classList.remove("hidden");
  }
}

function updateZoom() {
  els.zoomLabel.textContent = `${Math.round(state.zoom * 100)}%`;
  els.previewImage.style.transform = `scale(${state.zoom})`;
  els.previewImage.style.transformOrigin = "center center";
}

function renderPipelineSteps(steps, imageInfo) {
  els.pipelineMetaLabel.classList.add("hidden");
  els.pipelineBadges.innerHTML = "";

  if (imageInfo) {
    const dimBadge = document.createElement("span");
    dimBadge.className = "tag-mono";
    dimBadge.setAttribute("dir", "ltr");
    dimBadge.textContent = `${imageInfo.processed_width}×${imageInfo.processed_height}px`;
    els.pipelineBadges.appendChild(dimBadge);
  }

  for (const step of steps || []) {
    const badge = document.createElement("span");
    badge.className = "tag-step";
    badge.textContent = i18n.translatePipelineStep(step);
    els.pipelineBadges.appendChild(badge);
  }
}

function buildImageFormData(includeLanguage = false, fileOverride = null) {
  const formData = new FormData();
  formData.append("file", fileOverride || getActivePageFile());
  formData.append("enhance_mode", els.enhanceMode.value);
  formData.append("denoise_strength", els.denoiseSlider.value);
  formData.append("block_size", els.blockSizeSlider.value);
  formData.append("threshold_c", els.thresholdCSlider.value);
  if (includeLanguage) {
    formData.append("language_mode", els.languageMode.value);
  }
  return formData;
}

function setLoadingState(loading, label = getDefaultDigitizeLabel()) {
  state.isProcessing = loading;
  const hasReadyInput = state.isPdf ? state.pdfPages.length > 0 : Boolean(state.selectedFile);
  els.digitizeBtn.disabled = loading || !hasReadyInput;
  els.previewEnhanceBtn.disabled = loading || !hasReadyInput;
  els.digitizeSpinner.classList.toggle("hidden", !loading);
  els.digitizeIcon.classList.toggle("hidden", loading);
  els.digitizeBtnLabel.textContent = label;
  if (state.isPdf && state.pdfPages.length > 0) {
    updatePdfNavButtons();
  }
}

function detectDirectionFromText(text) {
  const rtlMatches = (text || "").match(/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/g) || [];
  const latinMatches = (text || "").match(/[A-Za-z]/g) || [];
  if (rtlMatches.length > 0 && rtlMatches.length >= latinMatches.length) {
    return "rtl";
  }
  if (latinMatches.length > 0) {
    return "ltr";
  }
  return "auto";
}

function formatCombinedPdfText() {
  const completed = state.pdfPages.filter((p) => p.text !== null && p.text !== undefined && p.digitized);
  if (state.pdfPages.length === 1) {
    return completed[0] ? completed[0].text : "";
  }
  return completed
    .map((p) => `--- Page ${p.pageNumber} ---\n${p.text}`)
    .join("\n\n");
}

// ---------------------------------------------------------------------------
// API Calls: Preview OpenCV & Digitize Handwriting (Single Image or PDF)
// ---------------------------------------------------------------------------
async function previewOpenCVEnhancement() {
  const activeFile = getActivePageFile();
  if (!activeFile || state.isProcessing) return;
  hideError();
  setLoadingState(true, t("enhancingOpenCv"));

  try {
    const res = await fetch("/api/preview-enhance", {
      method: "POST",
      body: buildImageFormData(false, activeFile),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.detail || t("errOpenCvFailed"));
    }

    if (state.isPdf && state.pdfPages[state.currentPageIndex]) {
      const page = state.pdfPages[state.currentPageIndex];
      page.enhancedUrl = data.enhanced_image;
      page.steps = data.steps_applied;
      page.imageInfo = data.image_info;
    } else {
      state.lastSteps = data.steps_applied;
      state.lastImageInfo = data.image_info;
    }

    state.enhancedImageUrl = data.enhanced_image;
    els.tabEnhanced.disabled = false;
    setActiveImageTab("enhanced");
    renderPipelineSteps(data.steps_applied, data.image_info);
    showToast(
      state.isPdf
        ? t("toastOpenCvPageUpdated", { num: state.currentPageIndex + 1 })
        : t("toastOpenCvUpdated")
    );
  } catch (err) {
    showError(err.message || t("errOpenCvGeneric"));
  } finally {
    setLoadingState(false, getDefaultDigitizeLabel());
  }
}

async function digitizePdfPages() {
  const total = state.pdfPages.length;
  if (!total || state.isProcessing) return;
  hideError();

  // Reset per-page results for a clean run
  for (const page of state.pdfPages) {
    page.text = "";
    page.digitized = false;
  }
  els.extractedText.value = "";
  updateTextStats();

  els.pdfProgressWrap.classList.remove("hidden");
  els.pdfProgressFill.style.width = "4%";

  const startedAt = performance.now();
  let activePageNum = 1;
  setLoadingState(true, t("digitizingPdfPage", { current: 1, total, secs: "0.0" }));
  const timerInterval = setInterval(() => {
    const secs = ((performance.now() - startedAt) / 1000).toFixed(1);
    els.digitizeBtnLabel.textContent = t("digitizingPdfPage", {
      current: activePageNum,
      total,
      secs,
    });
  }, 100);

  let lastModel = "";
  let completedCount = 0;

  try {
    for (let i = 0; i < total; i += 1) {
      const page = state.pdfPages[i];
      activePageNum = page.pageNumber;
      showPdfPage(i);

      const res = await fetch("/api/digitize", {
        method: "POST",
        body: buildImageFormData(true, page.file),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          t("errDigitizePage", {
            num: page.pageNumber,
            detail: data.detail || t("errDigitizePageFallback"),
          })
        );
      }

      page.enhancedUrl = data.enhanced_image;
      page.steps = data.steps_applied;
      page.imageInfo = data.image_info;
      page.text = data.text || "";
      page.digitized = true;
      completedCount += 1;
      lastModel = data.model_used || lastModel;

      // Refresh left-pane metadata & enable Enhanced tab for this page immediately
      showPdfPage(i);

      const combinedText = formatCombinedPdfText();
      els.extractedText.value = combinedText;
      updateTextStats();
      setTextDirection(detectDirectionFromText(combinedText));

      const pct = Math.round((completedCount / total) * 100);
      els.pdfProgressFill.style.width = `${pct}%`;
    }

    const totalSecs = ((performance.now() - startedAt) / 1000).toFixed(1);
    if (lastModel) {
      state.lastModelTag = { model: lastModel, totalSecs, pageCount: total };
      renderModelTag();
    }
    showToast(
      total === 1
        ? t("toastPdfDigitizedOne", { secs: totalSecs })
        : t("toastPdfDigitizedMany", { total, secs: totalSecs })
    );
  } catch (err) {
    const partialNote =
      completedCount > 0 ? t("errDigitizePdfPartial", { count: completedCount }) : "";
    showError((err.message || t("errDigitizePdfGeneric")) + partialNote);
  } finally {
    clearInterval(timerInterval);
    setLoadingState(false, getDefaultDigitizeLabel());
    setTimeout(() => {
      if (!state.isProcessing) {
        els.pdfProgressWrap.classList.add("hidden");
        els.pdfProgressFill.style.width = "0%";
      }
    }, 500);
  }
}

async function digitizeHandwriting() {
  if (state.isPdf) {
    await digitizePdfPages();
    return;
  }

  if (!state.selectedFile || state.isProcessing) return;
  hideError();
  const startedAt = performance.now();
  setLoadingState(true, t("enhancingTranscribing", { secs: "0.0" }));
  const timerInterval = setInterval(() => {
    const secs = ((performance.now() - startedAt) / 1000).toFixed(1);
    els.digitizeBtnLabel.textContent = t("enhancingTranscribing", { secs });
  }, 100);

  try {
    const res = await fetch("/api/digitize", {
      method: "POST",
      body: buildImageFormData(true),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.detail || t("errDigitizeFailed"));
    }

    const totalSecs = ((performance.now() - startedAt) / 1000).toFixed(1);
    state.enhancedImageUrl = data.enhanced_image;
    state.lastSteps = data.steps_applied;
    state.lastImageInfo = data.image_info;
    els.tabEnhanced.disabled = false;
    renderPipelineSteps(data.steps_applied, data.image_info);

    els.extractedText.value = data.text || "";
    updateTextStats();

    if (data.detected_direction === "rtl") {
      setTextDirection("rtl");
    } else if (data.detected_direction === "ltr") {
      setTextDirection("ltr");
    } else {
      setTextDirection("auto");
    }

    if (data.model_used) {
      state.lastModelTag = { model: data.model_used, totalSecs, pageCount: 0 };
      renderModelTag();
    }

    showToast(t("toastTranscribed", { secs: totalSecs }));
  } catch (err) {
    showError(err.message || t("errDigitizeGeneric"));
  } finally {
    clearInterval(timerInterval);
    setLoadingState(false, getDefaultDigitizeLabel());
  }
}

// ---------------------------------------------------------------------------
// Extracted Text Editor Controls & Exports
// ---------------------------------------------------------------------------
function setTextDirection(dir) {
  els.extractedText.setAttribute("dir", dir);
  els.extractedText.style.textAlign = dir === "rtl" ? "right" : dir === "ltr" ? "left" : "";

  els.dirAutoBtn.classList.toggle("active", dir === "auto");
  els.dirRtlBtn.classList.toggle("active", dir === "rtl");
  els.dirLtrBtn.classList.toggle("active", dir === "ltr");
}

function updateTextStats() {
  const text = els.extractedText.value;
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const chars = text.length;

  els.wordCount.textContent =
    words === 1 ? t("wordSingular", { count: words }) : t("wordPlural", { count: words });
  els.charCount.textContent =
    chars === 1 ? t("charSingular", { count: chars }) : t("charPlural", { count: chars });

  const hasText = trimmed.length > 0;
  els.copyBtn.disabled = !hasText;
  els.downloadTxtBtn.disabled = !hasText;
  els.downloadDocxBtn.disabled = !hasText;
  els.clearTextBtn.disabled = !hasText;
}

async function copyExtractedText() {
  const text = els.extractedText.value;
  if (!text.trim()) return;

  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // Fallback for older browsers / restricted clipboard contexts
    els.extractedText.select();
    document.execCommand("copy");
  }

  state.copyFeedbackActive = true;
  els.copyBtnLabel.textContent = t("copiedBtn");
  showToast(t("toastCopied"));
  setTimeout(() => {
    state.copyFeedbackActive = false;
    els.copyBtnLabel.textContent = t("copyTextBtn");
  }, 1800);
}

async function downloadExport(format) {
  const text = els.extractedText.value;
  if (!text.trim()) return;
  hideError();

  const baseName = state.selectedFile
    ? state.selectedFile.name.replace(/\.[^.]+$/, "") + "_digitized"
    : "digitized_manuscript";

  try {
    const res = await fetch(`/api/export/${format}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        filename: baseName,
      }),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.detail || t("errExportFailed", { format }));
    }

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${baseName}.${format}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    showToast(t("toastDownloaded", { filename: `${baseName}.${format}` }));
  } catch (err) {
    showError(err.message || t("errDownloadFailed", { format }));
  }
}

// ---------------------------------------------------------------------------
// Clipboard Paste (Paste Photo Button & Global Ctrl+V)
// ---------------------------------------------------------------------------
function createTimestampedImageFile(blob, prefix, mimeType = "") {
  const normalizedType = (mimeType || blob.type || "image/png").toLowerCase();
  const extByMime = {
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/bmp": "bmp",
    "image/tiff": "tiff",
  };
  const ext = extByMime[normalizedType] || "png";
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const stamp =
    `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_` +
    `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;

  return new File([blob], `${prefix}_${stamp}.${ext}`, { type: normalizedType });
}

/**
 * Some apps (Word, OneNote, web pages) place an <img src="data:image/..."> inside text/html.
 * Convert an embedded base64 data URL into a standard File object when found.
 */
function extractDataUrlImageFromHtml(html) {
  if (!html) return null;
  const match = html.match(/src=["'](data:(image\/[a-z0-9.+-]+);base64,([^"']+))["']/i);
  if (!match) return null;

  try {
    const mimeType = match[2].toLowerCase();
    const binary = atob(match[3]);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mimeType });
    return createTimestampedImageFile(blob, "clipboard_photo", mimeType);
  } catch {
    return null;
  }
}

async function pasteImageFromClipboard() {
  hideError();

  // Direct button reading requires a secure context (localhost / 127.0.0.1 / HTTPS)
  if (!navigator.clipboard || typeof navigator.clipboard.read !== "function") {
    const msg = !window.isSecureContext
      ? t("errClipboardSecure", { port: window.location.port || "8000" })
      : t("errClipboardBlocked");
    showError(msg);
    showToast(t("toastPressCtrlV"));
    return;
  }

  const labelEl = els.pasteImageBtn.querySelector("span");
  els.pasteImageBtn.disabled = true;
  if (labelEl) labelEl.textContent = t("pastingBtn");

  try {
    const clipboardItems = await navigator.clipboard.read();
    const preferredTypes = ["image/png", "image/jpeg", "image/webp", "image/bmp", "image/tiff"];

    for (const item of clipboardItems) {
      const chosenType =
        preferredTypes.find((type) => item.types.includes(type)) ||
        item.types.find((type) => type.startsWith("image/"));

      if (chosenType) {
        const blob = await item.getType(chosenType);
        const file = createTimestampedImageFile(blob, "clipboard_photo", chosenType);
        handleSelectedFile(file);
        showToast(t("toastPhotoPasted"));
        return;
      }

      if (item.types.includes("text/html")) {
        const htmlBlob = await item.getType("text/html");
        const htmlText = await htmlBlob.text();
        const embeddedFile = extractDataUrlImageFromHtml(htmlText);
        if (embeddedFile) {
          handleSelectedFile(embeddedFile);
          showToast(t("toastPhotoPasted"));
          return;
        }
      }
    }

    // Note: Files copied via Ctrl+C in Windows File Explorer are only exposed to Ctrl+V paste events,
    // not to navigator.clipboard.read(). Tell the user clearly so they can press Ctrl+V immediately.
    showError(t("errClipboardNoScreenshot"));
    showToast(t("toastTipCtrlV"));
  } catch (err) {
    console.error("Clipboard paste failed:", err);
    if (err && err.name === "NotAllowedError") {
      showError(t("errClipboardPermission"));
      showToast(t("toastClipboardBlocked"));
    } else {
      showError(t("errClipboardGeneric"));
      showToast(t("toastPressCtrlV"));
    }
  } finally {
    els.pasteImageBtn.disabled = false;
    if (labelEl) labelEl.textContent = t("pastePhotoBtn");
  }
}

function handleGlobalPaste(event) {
  // Don't interrupt while the webcam scanner modal is open
  if (cameraState.isOpen) return;

  const clipboardData = event.clipboardData || window.clipboardData;
  if (!clipboardData) return;

  // If the user is pasting plain text inside the extracted-text editor, let normal paste run
  const isEditingText = document.activeElement === els.extractedText;
  const plainText = clipboardData.getData("text/plain");
  if (isEditingText && plainText) return;

  // 1) Check clipboardData.files (covers files copied via Ctrl+C in Windows File Explorer)
  let pastedFile = null;
  if (clipboardData.files && clipboardData.files.length > 0) {
    pastedFile = Array.from(clipboardData.files).find((f) => isSupportedImageFile(f)) || null;
  }

  // 2) Check clipboardData.items (covers screenshots / Snipping Tool / browser "Copy Image")
  if (!pastedFile && clipboardData.items) {
    for (const item of clipboardData.items) {
      if (item.kind === "file") {
        const candidate = item.getAsFile();
        if (candidate && isSupportedImageFile(candidate)) {
          pastedFile = candidate;
          break;
        }
      }
    }
  }

  // 3) Fallback: embedded base64 <img> inside pasted HTML
  if (!pastedFile) {
    const html = clipboardData.getData("text/html");
    pastedFile = extractDataUrlImageFromHtml(html);
  }

  if (!pastedFile) {
    // Only inform the user if they pressed Ctrl+V outside any text input
    const activeTag = document.activeElement?.tagName;
    if (activeTag !== "INPUT" && activeTag !== "TEXTAREA") {
      showToast(t("toastNoImageInClipboard"));
    }
    return;
  }

  event.preventDefault();
  // Give generic browser screenshot names ("image.png") a clear timestamped filename
  const isGenericName = !pastedFile.name || /^image\.\w+$/i.test(pastedFile.name);
  const readyFile = isGenericName
    ? createTimestampedImageFile(pastedFile, "clipboard_photo", pastedFile.type)
    : pastedFile;

  handleSelectedFile(readyFile);
  showToast(t("toastPhotoPasted"));
}

// ---------------------------------------------------------------------------
// Webcam Paper Scanner Modal
// ---------------------------------------------------------------------------
function setCameraStatus(dotClass, mode, dims = null) {
  cameraState.statusDotClass = dotClass;
  cameraState.statusMode = mode;
  cameraState.statusDims = dims;
  renderCameraStatus();
}

function showCameraMessage(
  titleKey,
  bodyKey,
  { rawBody = "", showRetry = false, localhostUrl = "", showFallback = false } = {}
) {
  cameraState.messageState = {
    titleKey,
    bodyKey,
    rawBody,
    showRetry,
    localhostUrl,
    showFallback,
  };
  els.cameraMessageTitle.textContent = t(titleKey);
  els.cameraMessageBody.textContent = rawBody || t(bodyKey);
  els.cameraRetryBtn.classList.toggle("hidden", !showRetry);
  els.cameraFallbackBtn.classList.toggle("hidden", !showFallback);

  if (localhostUrl) {
    els.cameraLocalhostLink.href = localhostUrl;
    els.cameraLocalhostLink.textContent = t("cameraOpenUrlBtn", { url: localhostUrl });
    els.cameraLocalhostLink.classList.remove("hidden");
  } else {
    els.cameraLocalhostLink.classList.add("hidden");
  }

  els.cameraMessageOverlay.classList.remove("hidden");
  els.cameraMessageOverlay.classList.add("flex");
}

function hideCameraMessage() {
  cameraState.messageState = null;
  els.cameraMessageOverlay.classList.add("hidden");
  els.cameraMessageOverlay.classList.remove("flex");
}

function clearCapturedPreview() {
  if (cameraState.capturedPreviewUrl) {
    URL.revokeObjectURL(cameraState.capturedPreviewUrl);
    cameraState.capturedPreviewUrl = null;
  }
  cameraState.capturedBlob = null;
  els.cameraPreviewImg.removeAttribute("src");
}

function cancelCameraCountdown() {
  if (cameraState.countdownInterval) {
    clearInterval(cameraState.countdownInterval);
    cameraState.countdownInterval = null;
  }
  els.cameraCountdown.classList.add("hidden");
  els.cameraCountdown.classList.remove("flex");
  els.captureBtnLabel.textContent = t("cameraCaptureBtn");
}

function stopCameraStream() {
  if (cameraState.stream) {
    for (const track of cameraState.stream.getTracks()) {
      track.stop();
    }
    cameraState.stream = null;
  }
  els.cameraVideo.srcObject = null;
  cameraState.isStreaming = false;
  els.capturePhotoBtn.disabled = true;
}

function showCameraLiveUI() {
  cameraState.isReviewing = false;
  els.cameraVideo.classList.remove("hidden");
  els.cameraPreviewImg.classList.add("hidden");

  els.cameraGuideOverlay.classList.remove("hidden");
  els.cameraGuideOverlay.classList.add("flex");

  els.cameraLiveControls.classList.remove("hidden");
  els.cameraLiveControls.classList.add("flex");
  els.cameraReviewControls.classList.add("hidden");
  els.cameraReviewControls.classList.remove("flex");
}

function showCameraReviewUI(width, height) {
  cameraState.isReviewing = true;
  els.cameraVideo.pause();
  els.cameraVideo.classList.add("hidden");
  els.cameraGuideOverlay.classList.add("hidden");
  els.cameraGuideOverlay.classList.remove("flex");
  els.cameraPreviewImg.classList.remove("hidden");

  els.cameraLiveControls.classList.add("hidden");
  els.cameraLiveControls.classList.remove("flex");
  els.cameraReviewControls.classList.remove("hidden");
  els.cameraReviewControls.classList.add("flex");

  setCameraStatus("dot dot-ok", "captured", { w: width, h: height });
}

/**
 * Wait briefly for the webcam video element to report non-zero frame dimensions.
 * Uses a timeout guard so odd Windows camera drivers can never hang indefinitely.
 */
function waitForVideoFrames(videoEl, timeoutMs = 3500) {
  if (videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearInterval(pollId);
      clearTimeout(timerId);
      videoEl.removeEventListener("loadedmetadata", onReady);
      videoEl.removeEventListener("playing", onReady);
      resolve();
    };
    const onReady = () => {
      if (videoEl.videoWidth > 0) finish();
    };
    videoEl.addEventListener("loadedmetadata", onReady);
    videoEl.addEventListener("playing", onReady);
    const pollId = setInterval(() => {
      if (videoEl.videoWidth > 0) finish();
    }, 80);
    const timerId = setTimeout(finish, timeoutMs);
  });
}

async function populateCameraDevices(activeDeviceId = "") {
  if (!navigator.mediaDevices || typeof navigator.mediaDevices.enumerateDevices !== "function") {
    return;
  }

  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const cameras = devices.filter((d) => d.kind === "videoinput");

    if (cameras.length < 2) {
      els.cameraSelect.classList.add("hidden");
      return;
    }

    els.cameraSelect.innerHTML = "";
    cameras.forEach((cam, index) => {
      const option = document.createElement("option");
      option.value = cam.deviceId;
      option.textContent = cam.label || t("cameraDeviceDefault", { num: index + 1 });
      els.cameraSelect.appendChild(option);
    });

    if (activeDeviceId && cameras.some((c) => c.deviceId === activeDeviceId)) {
      els.cameraSelect.value = activeDeviceId;
      cameraState.selectedDeviceId = activeDeviceId;
    }

    els.cameraSelect.classList.remove("hidden");
  } catch {
    els.cameraSelect.classList.add("hidden");
  }
}

async function requestCameraWithFallbacks(deviceId = "") {
  const isMobile = navigator.maxTouchPoints > 0 && /Mobi|Android/i.test(navigator.userAgent);

  // Try crisp HD first for sharp Kurdish letters, then gracefully step down for older webcams
  const attempts = deviceId
    ? [
        { deviceId: { exact: deviceId }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } },
        { deviceId: { exact: deviceId } },
        true,
      ]
    : isMobile
      ? [
          { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
          { facingMode: { ideal: "environment" } },
          true,
        ]
      : [
          { width: { ideal: 1920 }, height: { ideal: 1080 } },
          { width: { ideal: 1280 }, height: { ideal: 720 } },
          true,
        ];

  let lastError = null;
  for (const videoConstraint of attempts) {
    try {
      return await navigator.mediaDevices.getUserMedia({
        video: videoConstraint,
        audio: false,
      });
    } catch (err) {
      lastError = err;
      const errName = err ? err.name : "";
      // Stop immediately for permission denial or no camera hardware
      if (
        errName === "NotAllowedError" ||
        errName === "PermissionDeniedError" ||
        errName === "NotFoundError" ||
        errName === "DevicesNotFoundError"
      ) {
        throw err;
      }
      // For OverconstrainedError, AbortError, NotReadableError, etc., try the simpler constraint
    }
  }
  throw lastError || new Error("Could not access webcam.");
}

async function startCameraStream(deviceId = "") {
  cancelCameraCountdown();
  stopCameraStream();
  clearCapturedPreview();

  els.cameraVideo.classList.remove("hidden");
  els.cameraPreviewImg.classList.add("hidden");
  els.cameraGuideOverlay.classList.add("hidden");
  els.cameraGuideOverlay.classList.remove("flex");
  els.cameraLiveControls.classList.remove("hidden");
  els.cameraLiveControls.classList.add("flex");
  els.cameraReviewControls.classList.add("hidden");
  els.cameraReviewControls.classList.remove("flex");

  setCameraStatus("dot", "starting");
  showCameraMessage("cameraConnectingTitle", "cameraConnectingBody");

  if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
    setCameraStatus("dot dot-err", "unavailable");
    const isNonLocalHttp =
      window.location.protocol === "http:" &&
      window.location.hostname !== "localhost" &&
      window.location.hostname !== "127.0.0.1";
    const localhostUrl = isNonLocalHttp
      ? `http://127.0.0.1:${window.location.port || "8000"}${window.location.pathname}`
      : "";

    showCameraMessage("cameraSecureTitle", "cameraSecureBody", {
      localhostUrl,
      showFallback: true,
    });
    return;
  }

  try {
    const stream = await requestCameraWithFallbacks(deviceId);

    // If the user closed the modal while the browser permission dialog was open, stop immediately
    if (!cameraState.isOpen) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }

    cameraState.stream = stream;
    els.cameraVideo.srcObject = stream;

    // Start playback FIRST (some Windows webcams do not emit metadata until play() is called)
    await els.cameraVideo.play().catch((playErr) => {
      console.warn("Video play() warning:", playErr);
    });
    await waitForVideoFrames(els.cameraVideo);

    if (!cameraState.isOpen) {
      stopCameraStream();
      return;
    }

    cameraState.isStreaming = true;
    hideCameraMessage();
    showCameraLiveUI();
    els.capturePhotoBtn.disabled = false;

    const w = els.cameraVideo.videoWidth;
    const h = els.cameraVideo.videoHeight;
    setCameraStatus("dot dot-live", "live", w && h ? { w, h } : null);

    const activeTrack = stream.getVideoTracks()[0];
    const activeDeviceId = activeTrack?.getSettings?.().deviceId || deviceId;
    await populateCameraDevices(activeDeviceId);
  } catch (err) {
    console.error("Webcam startup error:", err);
    stopCameraStream();
    setCameraStatus("dot dot-err", "error");

    if (err && (err.name === "NotAllowedError" || err.name === "PermissionDeniedError")) {
      showCameraMessage("cameraDeniedTitle", "cameraDeniedBody", {
        showRetry: true,
        showFallback: true,
      });
    } else if (err && (err.name === "NotFoundError" || err.name === "DevicesNotFoundError")) {
      showCameraMessage("cameraNotFoundTitle", "cameraNotFoundBody", {
        showRetry: true,
        showFallback: true,
      });
    } else if (err && (err.name === "NotReadableError" || err.name === "TrackStartError")) {
      showCameraMessage("cameraBusyTitle", "cameraBusyBody", {
        showRetry: true,
        showFallback: true,
      });
    } else {
      showCameraMessage("cameraGenericErrTitle", "cameraGenericErrBody", {
        rawBody: err && err.message ? err.message : "",
        showRetry: true,
        showFallback: true,
      });
    }
  }
}

function openCameraModal() {
  hideError();
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
  cameraState.isOpen = true;
  els.cameraModal.classList.remove("hidden");
  els.cameraModal.classList.add("flex");
  document.body.style.overflow = "hidden";
  startCameraStream(cameraState.selectedDeviceId);
}

function closeCameraModal() {
  cancelCameraCountdown();
  stopCameraStream();
  clearCapturedPreview();
  cameraState.isOpen = false;
  cameraState.isReviewing = false;
  els.cameraModal.classList.add("hidden");
  els.cameraModal.classList.remove("flex");
  document.body.style.overflow = "";
}

function playShutterFlash() {
  els.cameraFlash.classList.remove("camera-flash-active");
  // Force reflow so rapid retakes replay the flash animation cleanly
  void els.cameraFlash.offsetWidth;
  els.cameraFlash.classList.add("camera-flash-active");
}

function canvasToJpegBlob(canvas, quality = 0.94) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error(t("errCameraEncode")));
      },
      "image/jpeg",
      quality
    );
  });
}

async function syncPreviewFromCanvas() {
  const blob = await canvasToJpegBlob(els.cameraCanvas, 0.94);
  if (cameraState.capturedPreviewUrl) {
    URL.revokeObjectURL(cameraState.capturedPreviewUrl);
  }
  cameraState.capturedBlob = blob;
  cameraState.capturedPreviewUrl = URL.createObjectURL(blob);
  els.cameraPreviewImg.src = cameraState.capturedPreviewUrl;
}

/**
 * Map the visible paper framing box (#cameraFrameGuide) to exact source video pixel coordinates,
 * accounting for `object-contain` letterboxing so only the paper inside the corners is saved.
 */
function getGuideCropRect(videoWidth, videoHeight) {
  const full = { x: 0, y: 0, w: videoWidth, h: videoHeight };
  if (
    !cameraState.cropToFrame ||
    typeof els.cameraVideo.getBoundingClientRect !== "function" ||
    typeof els.cameraFrameGuide.getBoundingClientRect !== "function"
  ) {
    return full;
  }

  const stageRect = els.cameraVideo.getBoundingClientRect();
  const guideRect = els.cameraFrameGuide.getBoundingClientRect();
  if (!stageRect.width || !stageRect.height || !guideRect.width || !guideRect.height) {
    return full;
  }

  const videoAspect = videoWidth / videoHeight;
  const stageAspect = stageRect.width / stageRect.height;

  let renderW;
  let renderH;
  let offsetX;
  let offsetY;

  if (videoAspect > stageAspect) {
    renderW = stageRect.width;
    renderH = stageRect.width / videoAspect;
    offsetX = stageRect.left;
    offsetY = stageRect.top + (stageRect.height - renderH) / 2;
  } else {
    renderH = stageRect.height;
    renderW = stageRect.height * videoAspect;
    offsetX = stageRect.left + (stageRect.width - renderW) / 2;
    offsetY = stageRect.top;
  }

  const relLeft = Math.max(0, Math.min(1, (guideRect.left - offsetX) / renderW));
  const relTop = Math.max(0, Math.min(1, (guideRect.top - offsetY) / renderH));
  const relRight = Math.max(0, Math.min(1, (guideRect.right - offsetX) / renderW));
  const relBottom = Math.max(0, Math.min(1, (guideRect.bottom - offsetY) / renderH));

  const cropW = Math.round((relRight - relLeft) * videoWidth);
  const cropH = Math.round((relBottom - relTop) * videoHeight);
  if (cropW < 100 || cropH < 100) {
    return full;
  }

  return {
    x: Math.round(relLeft * videoWidth),
    y: Math.round(relTop * videoHeight),
    w: cropW,
    h: cropH,
  };
}

async function captureCurrentFrame() {
  if (!cameraState.isStreaming || cameraState.isReviewing) return;

  const width = els.cameraVideo.videoWidth;
  const height = els.cameraVideo.videoHeight;
  if (!width || !height) {
    showToast(t("toastCameraWarmingUp"));
    return;
  }

  // First render the full frame (with horizontal flip applied if enabled)
  const fullCanvas = document.createElement("canvas");
  fullCanvas.width = width;
  fullCanvas.height = height;
  const fullCtx = fullCanvas.getContext("2d");

  fullCtx.save();
  if (cameraState.isFlipped) {
    // Match the flipped preview so captured handwriting reads the exact same way
    fullCtx.translate(width, 0);
    fullCtx.scale(-1, 1);
  }
  fullCtx.drawImage(els.cameraVideo, 0, 0, width, height);
  fullCtx.restore();

  // Crop to the paper guide rectangle when Crop to Frame is active (removes hands & background)
  const crop = getGuideCropRect(width, height);
  els.cameraCanvas.width = crop.w;
  els.cameraCanvas.height = crop.h;
  const outCtx = els.cameraCanvas.getContext("2d");
  outCtx.drawImage(fullCanvas, crop.x, crop.y, crop.w, crop.h, 0, 0, crop.w, crop.h);

  playShutterFlash();

  try {
    await syncPreviewFromCanvas();
    showCameraReviewUI(crop.w, crop.h);
  } catch (err) {
    showError(err.message || t("errCameraCapture"));
  }
}

function triggerCaptureFlow() {
  if (!cameraState.isStreaming || cameraState.isReviewing) return;

  // Clicking Capture again during a countdown cancels it cleanly
  if (cameraState.countdownInterval) {
    cancelCameraCountdown();
    return;
  }

  if (!cameraState.timerEnabled) {
    captureCurrentFrame();
    return;
  }

  // 3-second hands-free countdown so the user can hold the paper steady with both hands
  let secondsLeft = 3;
  els.cameraCountdownNum.textContent = String(secondsLeft);
  els.cameraCountdown.classList.remove("hidden");
  els.cameraCountdown.classList.add("flex");
  els.captureBtnLabel.textContent = t("cameraCancelCountdown", { secs: secondsLeft });

  cameraState.countdownInterval = setInterval(() => {
    secondsLeft -= 1;
    if (secondsLeft <= 0) {
      cancelCameraCountdown();
      captureCurrentFrame();
      return;
    }
    els.cameraCountdownNum.textContent = String(secondsLeft);
    els.captureBtnLabel.textContent = t("cameraCancelCountdown", { secs: secondsLeft });
  }, 1000);
}

async function rotateCapturedPhoto() {
  if (!cameraState.isReviewing) return;

  const oldW = els.cameraCanvas.width;
  const oldH = els.cameraCanvas.height;
  if (!oldW || !oldH) return;

  // Copy current frame to a temporary canvas, then draw rotated 90 degrees clockwise
  const tempCanvas = document.createElement("canvas");
  tempCanvas.width = oldW;
  tempCanvas.height = oldH;
  tempCanvas.getContext("2d").drawImage(els.cameraCanvas, 0, 0);

  els.cameraCanvas.width = oldH;
  els.cameraCanvas.height = oldW;
  const ctx = els.cameraCanvas.getContext("2d");
  ctx.save();
  ctx.translate(oldH / 2, oldW / 2);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(tempCanvas, -oldW / 2, -oldH / 2);
  ctx.restore();

  els.rotatePhotoBtn.disabled = true;
  els.usePhotoBtn.disabled = true;
  els.useAndDigitizeBtn.disabled = true;

  try {
    await syncPreviewFromCanvas();
    setCameraStatus("dot dot-ok", "captured", { w: oldH, h: oldW });
  } finally {
    els.rotatePhotoBtn.disabled = false;
    els.usePhotoBtn.disabled = false;
    els.useAndDigitizeBtn.disabled = false;
  }
}

function retakePhoto() {
  clearCapturedPreview();
  showCameraLiveUI();
  els.cameraVideo.play().catch(() => {});
  const w = els.cameraVideo.videoWidth;
  const h = els.cameraVideo.videoHeight;
  setCameraStatus("dot dot-live", "live", w && h ? { w, h } : null);
}

function applyCapturedPhoto(shouldDigitizeNow = false) {
  const blob = cameraState.capturedBlob;
  if (!blob) return;

  const file = createTimestampedImageFile(blob, "webcam_paper", "image/jpeg");
  closeCameraModal();
  handleSelectedFile(file);
  showToast(t("toastCameraCaptured"));

  if (shouldDigitizeNow) {
    digitizeHandwriting();
  }
}

// ---------------------------------------------------------------------------
// Event Listeners
// ---------------------------------------------------------------------------
els.langToggleBtn.addEventListener("click", () => {
  const nextLang = i18n.isKurdish() ? "en" : "ckb";
  applyUiLanguage(nextLang, { announce: true });
});

els.dismissBannerBtn.addEventListener("click", () => {
  els.apiKeyBanner.classList.add("hidden");
});

els.closeErrorBtn.addEventListener("click", hideError);

// Drag & Drop + File Picker + Clipboard Paste + Webcam Scanner
els.dropZone.addEventListener("click", () => els.fileInput.click());
els.dropZone.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    els.fileInput.click();
  }
});
els.fileInput.addEventListener("change", (e) => {
  if (e.target.files && e.target.files[0]) {
    handleSelectedFile(e.target.files[0]);
  }
  e.target.value = "";
});

els.pasteImageBtn.addEventListener("click", pasteImageFromClipboard);
document.addEventListener("paste", handleGlobalPaste);

els.openCameraBtn.addEventListener("click", openCameraModal);
els.closeCameraBtn.addEventListener("click", closeCameraModal);
els.cameraRetryBtn.addEventListener("click", () => startCameraStream(cameraState.selectedDeviceId));
els.cameraFallbackBtn.addEventListener("click", () => els.cameraFallbackInput.click());
els.cameraFallbackInput.addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (file) {
    closeCameraModal();
    handleSelectedFile(file);
    showToast(t("toastPhotoLoaded"));
  }
  e.target.value = "";
});
els.cameraModal.addEventListener("click", (e) => {
  // Close when clicking the dark backdrop outside the modal card
  if (e.target === els.cameraModal) {
    closeCameraModal();
  }
});

els.cameraSelect.addEventListener("change", () => {
  cameraState.selectedDeviceId = els.cameraSelect.value;
  startCameraStream(cameraState.selectedDeviceId);
});

els.cameraCropBtn.addEventListener("click", () => {
  cameraState.cropToFrame = !cameraState.cropToFrame;
  els.cameraCropBtn.classList.toggle("btn-toggle-active", cameraState.cropToFrame);
  els.cameraCropBtn.setAttribute("aria-pressed", String(cameraState.cropToFrame));
  els.cameraFrameGuide.classList.toggle("opacity-30", !cameraState.cropToFrame);
  els.cameraGuideHint.textContent = cameraState.cropToFrame
    ? t("cameraGuideCropOn")
    : t("cameraGuideCropOff");
});

els.cameraFlipBtn.addEventListener("click", () => {
  cameraState.isFlipped = !cameraState.isFlipped;
  els.cameraVideo.classList.toggle("camera-flipped", cameraState.isFlipped);
  els.cameraFlipBtn.classList.toggle("btn-toggle-active", cameraState.isFlipped);
  els.cameraFlipBtn.setAttribute("aria-pressed", String(cameraState.isFlipped));
});

els.cameraTimerBtn.addEventListener("click", () => {
  cameraState.timerEnabled = !cameraState.timerEnabled;
  els.cameraTimerBtn.classList.toggle("btn-toggle-active", cameraState.timerEnabled);
  els.cameraTimerBtn.setAttribute("aria-pressed", String(cameraState.timerEnabled));
});

els.capturePhotoBtn.addEventListener("click", triggerCaptureFlow);
els.retakePhotoBtn.addEventListener("click", retakePhoto);
els.rotatePhotoBtn.addEventListener("click", rotateCapturedPhoto);
els.usePhotoBtn.addEventListener("click", () => applyCapturedPhoto(false));
els.useAndDigitizeBtn.addEventListener("click", () => applyCapturedPhoto(true));

window.addEventListener("keydown", (e) => {
  if (!cameraState.isOpen) return;

  if (e.key === "Escape") {
    e.preventDefault();
    closeCameraModal();
    return;
  }

  // Allow pressing Spacebar to snap the paper when live and not focused on a control
  if (e.code === "Space" && cameraState.isStreaming && !cameraState.isReviewing) {
    const activeTag = document.activeElement?.tagName;
    if (activeTag !== "BUTTON" && activeTag !== "SELECT" && activeTag !== "INPUT" && activeTag !== "TEXTAREA") {
      e.preventDefault();
      triggerCaptureFlow();
    }
  }
});

window.addEventListener("beforeunload", stopCameraStream);

["dragenter", "dragover"].forEach((evt) => {
  els.dropZone.addEventListener(evt, (e) => {
    e.preventDefault();
    e.stopPropagation();
    els.dropZone.classList.add("dropzone-active");
  });
});

["dragleave", "drop"].forEach((evt) => {
  els.dropZone.addEventListener(evt, (e) => {
    e.preventDefault();
    e.stopPropagation();
    els.dropZone.classList.remove("dropzone-active");
  });
});

els.dropZone.addEventListener("drop", (e) => {
  const file = e.dataTransfer?.files?.[0];
  if (file) handleSelectedFile(file);
});

// Advanced OpenCV Sliders
els.toggleAdvancedBtn.addEventListener("click", () => {
  const isHidden = els.advancedPanel.classList.contains("hidden");
  els.advancedPanel.classList.toggle("hidden", !isHidden);
  els.advancedPanel.classList.toggle("grid", isHidden);
  els.advancedChevron.style.transform = isHidden ? "rotate(180deg)" : "rotate(0deg)";
});

els.denoiseSlider.addEventListener("input", () => {
  els.denoiseValue.textContent = els.denoiseSlider.value;
});
els.blockSizeSlider.addEventListener("input", () => {
  els.blockSizeValue.textContent = els.blockSizeSlider.value;
});
els.thresholdCSlider.addEventListener("input", () => {
  els.thresholdCValue.textContent = els.thresholdCSlider.value;
});

// Action Buttons
els.previewEnhanceBtn.addEventListener("click", previewOpenCVEnhancement);
els.digitizeBtn.addEventListener("click", digitizeHandwriting);

// Image Viewer Tabs, PDF Page Navigation & Zoom
els.tabOriginal.addEventListener("click", () => setActiveImageTab("original"));
els.tabEnhanced.addEventListener("click", () => {
  if (state.enhancedImageUrl) setActiveImageTab("enhanced");
});
els.pdfPrevPageBtn.addEventListener("click", () => {
  if (state.isPdf && !state.isProcessing) {
    showPdfPage(state.currentPageIndex - 1);
  }
});
els.pdfNextPageBtn.addEventListener("click", () => {
  if (state.isPdf && !state.isProcessing) {
    showPdfPage(state.currentPageIndex + 1);
  }
});

els.zoomInBtn.addEventListener("click", () => {
  state.zoom = Math.min(3.0, +(state.zoom + 0.25).toFixed(2));
  updateZoom();
});
els.zoomOutBtn.addEventListener("click", () => {
  state.zoom = Math.max(0.5, +(state.zoom - 0.25).toFixed(2));
  updateZoom();
});
els.zoomResetBtn.addEventListener("click", () => {
  state.zoom = 1.0;
  updateZoom();
});

// Text Direction, Stats, Copy, Export, Clear
els.dirAutoBtn.addEventListener("click", () => setTextDirection("auto"));
els.dirRtlBtn.addEventListener("click", () => setTextDirection("rtl"));
els.dirLtrBtn.addEventListener("click", () => setTextDirection("ltr"));

els.extractedText.addEventListener("input", updateTextStats);
els.copyBtn.addEventListener("click", copyExtractedText);
els.downloadTxtBtn.addEventListener("click", () => downloadExport("txt"));
els.downloadDocxBtn.addEventListener("click", () => downloadExport("docx"));
els.clearTextBtn.addEventListener("click", () => {
  els.extractedText.value = "";
  state.lastModelTag = null;
  renderModelTag();
  updateTextStats();
});

// Initialize on load (apply saved UI language first, then check backend)
applyUiLanguage(i18n.getLang(), { announce: false });
checkBackendHealth();
