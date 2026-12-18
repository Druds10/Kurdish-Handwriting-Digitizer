/**
 * Bilingual UI translations (English & Kurdish Sorani) for the Handwriting Digitizer.
 *
 * Beginner-friendly design:
 * - All user-facing English ("en") and Kurdish Sorani ("ckb") strings live here in one place.
 * - HTML elements use `data-i18n`, `data-i18n-html`, `data-i18n-placeholder`,
 *   `data-i18n-title`, and `data-i18n-aria-label` attributes so switching languages
 *   updates the entire page automatically (including RTL layout and Kurdish fonts).
 */

(function initI18n(global) {
  const STORAGE_KEY = "khd_ui_lang";
  const SUPPORTED_LANGS = ["en", "ckb"];

  const TRANSLATIONS = {
    en: {
      // Document & Navigation
      pageTitle: "AI-Powered Kurdish & English Handwriting & Manuscript Digitizer",
      navStudio: "Studio",
      navHow: "How it works",
      navApiDocs: "API Docs",
      brandSubtitle: "DIGITIZER",
      langToggleLabel: "کوردی",
      langToggleTitle: "Switch website language to Kurdish (Sorani)",
      langToggleAria: "Switch website language to Kurdish (Sorani)",
      langSwitchedToast: "Language switched to English",

      // Backend health status
      statusChecking: "Checking backend...",
      statusReady: "Ready · {model}",
      statusApiKeyNeeded: "API key needed",
      statusOffline: "Backend offline",

      // Hero
      heroEyebrow: "Kurdish & English Handwriting Digitizer",
      heroHeadlineHtml:
        'Handwritten, <em class="marker font-normal">not forgotten</em>.<br />The calm side of digitizing.',
      heroDescHtml:
        'Upload a page of Sorani Kurdish or English handwriting. We gently clean it with OpenCV, ' +
        'read it with Gemini Vision, and hand it back as editable text.' +
        '<span class="font-kurdish block pt-1 text-ink" dir="rtl">دەستنووسی کوردی و ئینگلیزی</span>',
      heroCtaStart: "Begin a manuscript",
      heroCtaHow: "How it works",
      letterCaptionVe: "Ve",
      letterCaptionLam: "Heavy Lam",
      letterCaptionRe: "Rolled Re",
      letterCaptionE: "Long Ê",
      letterCaptionO: "Long O",

      // Studio Header & API Banner
      studioHeadlineHtml: 'Bring a page, <em class="marker">leave with text</em>.',
      studioEyebrow: "The Studio",
      apiBannerEyebrow: "A small setup step",
      apiBannerTitle: "Add a Gemini API key to enable AI transcription.",
      apiBannerBodyHtml:
        'You can test <strong class="text-ink">OpenCV Image Enhancement</strong> right now. ' +
        'To enable transcription: 1) get a free key at ' +
        '<a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" class="text-ink underline underline-offset-2">Google AI Studio</a>, ' +
        '2) copy <code class="tag-mono" dir="ltr">.env.example</code> to <code class="tag-mono" dir="ltr">.env</code> ' +
        'and paste your key into <code class="tag-mono" dir="ltr">GEMINI_API_KEY</code>, ' +
        '3) restart the FastAPI server.',
      dismissBannerAria: "Dismiss banner",

      // Upload & Controls
      step01Label: "01 — Upload a page or PDF",
      dropZoneAria: "Upload handwriting image or PDF",
      dropZoneTitleHtml:
        'Drop an image or PDF here, or <em class="underline decoration-1 underline-offset-4">browse</em>',
      dropZoneSubtitleDefault: "JPG, PNG, WebP, or PDF (up to {max} pages) · Ctrl+V to paste",
      dropZoneSubtitleImage: "{size} — Click or drop another image or PDF to replace",
      dropZoneSubtitlePdfLoading: "{size} — Extracting pages...",
      dropZoneSubtitlePdfLoaded: "{countLabel} · {size} — Click or drop another image or PDF",
      pastePhotoBtn: "Paste Photo",
      pastePhotoTitle: "Paste a copied photo or screenshot from your clipboard (Ctrl+V)",
      pastingBtn: "Pasting...",
      scanCameraBtn: "Scan with Camera",
      scanCameraTitle: "Open webcam to capture a handwritten paper live",

      step02Label: "02 — Language",
      langOptAuto: "Auto-Detect (Kurdish & English)",
      langOptKurdish: "Kurdish — Sorani (کوردی سۆرانی)",
      langOptEnglish: "English",
      langOptBilingual: "Bilingual (Mixed Kurdish & English)",

      step03Label: "03 — Preprocessing",
      enhanceOptManuscript: "Soft Contrast (Best for Webcam, Blue Ink & Grid Paper)",
      enhanceOptAdaptive: "High-Contrast B&W (Grayscale + Denoise + Threshold)",
      enhanceOptNone: "None (Send Original Color Photo Only)",

      advancedToggleHtml:
        'Fine-tune OpenCV parameters <span class="text-muted">(optional)</span>',
      denoiseLabel: "Denoising",
      blockSizeLabel: "Block Size",
      thresholdCLabel: "Threshold C",

      previewOpenCvBtn: "Preview OpenCV",
      digitizeBtnDefault: "Digitize Handwriting",
      digitizePdfOne: "Digitize PDF (1 page)",
      digitizePdfMany: "Digitize PDF ({count} pages)",
      readingPdfPages: "Reading PDF pages...",
      enhancingOpenCv: "Enhancing with OpenCV...",
      enhancingTranscribing: "Enhancing & Transcribing... ({secs}s)",
      digitizingPdfPage: "Digitizing page {current} of {total}... ({secs}s)",

      closeErrorAria: "Close error",

      // Image Viewer Pane
      tabOriginal: "Original",
      tabEnhanced: "Enhanced",
      pdfPrevTitle: "Previous PDF page",
      pdfNextTitle: "Next PDF page",
      zoomOutTitle: "Zoom out",
      zoomInTitle: "Zoom in",
      zoomResetBtn: "Reset",
      zoomResetTitle: "Reset zoom",
      noPageTitle: "No page yet.",
      noPageDesc:
        "Upload a handwritten Kurdish or English page above to inspect it side-by-side.",
      previewImgAlt: "Uploaded document preview",
      pipelineMetaDefault: "OpenCV steps will appear here after preprocessing.",
      pipelineMetaReady: "Ready — click Preview OpenCV or Digitize Handwriting.",
      pipelineMetaPdfReady:
        "Page {num} of {total} ready — click Preview OpenCV or Digitize PDF.",

      // Extracted Text Pane
      extractedTextHeading: "Extracted text",
      dirAutoBtn: "Auto",
      dirRtlBtn: "RTL کوردی",
      dirLtrBtn: "LTR EN",
      extractedPlaceholder:
        "Your digitized Kurdish (Sorani) or English text will appear here. You can also edit or proofread it directly before copying or downloading...",
      wordSingular: "{count} word",
      wordPlural: "{count} words",
      charSingular: "{count} char",
      charPlural: "{count} chars",
      copyTextBtn: "Copy Text",
      copiedBtn: "Copied!",
      clearBtn: "Clear",
      modelTagSingle: "{model} • {secs}s",
      modelTagPdfOne: "{model} • 1 page • {secs}s",
      modelTagPdfMany: "{model} • {total} pages • {secs}s",
      pageCountOne: "1 page",
      pageCountMany: "{count} pages",

      // How it works & Footer
      howEyebrow: "How it works",
      howHeadlineHtml: 'Three quiet steps, <em class="marker">one clean page</em>.',
      howStep1Num: "i.",
      howStep1Title: "Clean",
      howStep1Desc:
        "OpenCV converts to grayscale, removes grain, and evens out lighting so the ink stands clearly on the page.",
      howStep2Num: "ii.",
      howStep2Title: "Read",
      howStep2DescHtml:
        'Gemini Vision transcribes the page, carefully preserving Sorani letters ' +
        '<span class="font-kurdish text-ink" dir="rtl">پ، چ، ژ، ڤ، گ، ڵ، ڕ، ۆ، ێ</span>.',
      howStep3Num: "iii.",
      howStep3Title: "Keep",
      howStep3DescHtml:
        'Proofread, copy, or download as UTF-8 <code class="tag-mono" dir="ltr">.txt</code> ' +
        'or a right-to-left aware <code class="tag-mono" dir="ltr">.docx</code>.',
      footerLeftHtml:
        'OpenCV Enhancement &middot; Gemini Vision OCR &middot; <span class="font-kurdish">کوردی سۆرانی</span> &amp; English',
      footerDocsLinkHtml: "Interactive API Docs &rarr;",

      // Webcam Paper Scanner Modal
      cameraModalTitle: "Scan Handwritten Paper",
      cameraCloseAria: "Close camera",
      cameraStatusStarting: "Starting camera...",
      cameraStatusLiveDims: "Live · {w}×{h}",
      cameraStatusLive: "Live",
      cameraStatusCaptured: "Captured · {w}×{h}",
      cameraStatusUnavailable: "Camera unavailable",
      cameraStatusError: "Camera error",
      cameraPreviewAlt: "Captured paper preview",
      cameraGuideCropOn: "Only the paper inside corners will be saved · Press Space",
      cameraGuideCropOff: "Full camera view will be captured · Press Space",
      cameraConnectingTitle: "Connecting to webcam...",
      cameraConnectingBody: "Please allow camera permission in your browser when prompted.",
      cameraRetryBtn: "Try Again",
      cameraLocalhostBtnDefault: "Open via 127.0.0.1",
      cameraOpenUrlBtn: "Open {url}",
      cameraFallbackBtn: "Choose / Capture Photo",
      cameraSelectAria: "Choose camera device",
      cameraDeviceDefault: "Camera {num}",
      cameraCropBtn: "Crop to Frame",
      cameraCropTitle:
        "Automatically crop photo to the paper guide box so background & hands are trimmed out",
      cameraFlipBtn: "Flip",
      cameraFlipTitle: "Flip image horizontally if your webcam mirrors text backwards",
      cameraTimerBtn: "3s Timer",
      cameraTimerTitle:
        "3-second hands-free timer so you can hold the paper steady with both hands",
      cameraCaptureBtn: "Capture Paper",
      cameraCancelCountdown: "Cancel ({secs}s)",
      cameraRetakeBtn: "Retake",
      cameraRotateBtn: "Rotate 90°",
      cameraRotateTitle: "Rotate photo 90 degrees clockwise",
      cameraUsePhotoBtn: "Use Photo",
      cameraUseDigitizeBtn: "Use & Digitize",
      cameraSecureTitle: "Webcam requires a secure address",
      cameraSecureBody:
        "Browsers block live webcam access unless the page is opened via http://127.0.0.1:8000, http://localhost:8000, or HTTPS (not 0.0.0.0 or a LAN IP).",
      cameraDeniedTitle: "Camera permission denied",
      cameraDeniedBody:
        "Click the camera icon in your browser's address bar (or Windows Settings → Privacy → Camera) to allow webcam access, then click Try Again.",
      cameraNotFoundTitle: "No webcam detected",
      cameraNotFoundBody:
        "No camera was found on this device. Connect a webcam or USB camera and click Try Again, or choose a photo below.",
      cameraBusyTitle: "Camera is busy",
      cameraBusyBody:
        "Another application (like Zoom, Teams, Camera app, or OBS) is using your webcam. Close it and click Try Again.",
      cameraGenericErrTitle: "Could not start webcam",
      cameraGenericErrBody: "Please check your webcam connection and permissions.",

      // Toasts & Errors
      errInvalidFile:
        "Please select a valid image (JPG, PNG, WebP, BMP, TIFF) or PDF file.",
      errPdfRead: "Could not read PDF file.",
      errPdfEmpty: "This PDF has no readable pages.",
      errPdfLoad: "Could not load PDF file.",
      toastPdfLoaded: "Loaded PDF ({countLabel}) — ready to digitize!",
      errOpenCvFailed: "OpenCV enhancement failed.",
      errOpenCvGeneric: "Could not enhance image.",
      toastOpenCvPageUpdated: "OpenCV preview updated (Page {num})",
      toastOpenCvUpdated: "OpenCV enhancement preview updated",
      errDigitizePage: "Page {num}: {detail}",
      errDigitizePageFallback: "Failed to digitize page.",
      errDigitizePdfPartial: " (Pages 1–{count} were saved in the editor below.)",
      errDigitizePdfGeneric: "An error occurred while digitizing the PDF.",
      toastPdfDigitizedOne: "Digitized 1 page in {secs}s!",
      toastPdfDigitizedMany: "Digitized all {total} pages in {secs}s!",
      errDigitizeFailed: "Failed to digitize handwriting.",
      errDigitizeGeneric: "An error occurred while transcribing.",
      toastTranscribed: "Transcribed in {secs}s!",
      toastCopied: "Copied text to clipboard",
      errExportFailed: "Failed to export .{format} file.",
      errDownloadFailed: "Could not download .{format} file.",
      toastDownloaded: "Downloaded {filename}",

      errClipboardSecure:
        "Clipboard button requires localhost (http://127.0.0.1:{port}). You can still press Ctrl+V anywhere on the page to paste.",
      errClipboardBlocked:
        "Your browser blocks direct clipboard button reading. Press Ctrl+V (or Cmd+V) anywhere on the page to paste your photo instead.",
      toastPressCtrlV: "Press Ctrl+V on the page to paste",
      toastPhotoPasted: "Photo pasted from clipboard!",
      errClipboardNoScreenshot:
        "No copied screenshot found for the Paste button. If you copied an image file in File Explorer, press Ctrl+V right now on this page — or take a screenshot (Win+Shift+S) / right-click → Copy Image.",
      toastTipCtrlV: "Tip: Press Ctrl+V for copied files!",
      errClipboardPermission:
        "Clipboard permission was blocked. Click the lock/site icon in your address bar to allow Clipboard, or simply press Ctrl+V anywhere on this page.",
      toastClipboardBlocked: "Clipboard blocked — press Ctrl+V instead",
      errClipboardGeneric:
        "Could not read an image via the Paste button (copied files from File Explorer require Ctrl+V). Press Ctrl+V anywhere on this page to paste your photo.",
      toastNoImageInClipboard:
        "No image in clipboard — copy a photo or screenshot first",

      toastCameraWarmingUp: "Camera is still warming up — try clicking Capture again",
      errCameraEncode: "Could not encode captured photo.",
      errCameraCapture: "Could not capture image from webcam.",
      toastCameraCaptured: "Paper photo captured from webcam!",
      toastPhotoLoaded: "Photo loaded!",
    },

    ckb: {
      // Document & Navigation
      pageTitle: "دیجیتاڵکەری زیرەکی دەستنووس و بەڵگەنامەی کوردی و ئینگلیزی",
      navStudio: "ستۆدیۆ",
      navHow: "چۆن کاردەکات",
      navApiDocs: "بەڵگەنامەی API",
      brandSubtitle: "دیجیتاڵکەر",
      langToggleLabel: "English",
      langToggleTitle: "گۆڕینی زمانی وێبسایت بۆ ئینگلیزی",
      langToggleAria: "گۆڕینی زمانی وێبسایت بۆ ئینگلیزی",
      langSwitchedToast: "زمان گۆڕدرا بۆ کوردی (سۆرانی)",

      // Backend health status
      statusChecking: "پشکنینی سێرڤەر...",
      statusReady: "ئامادەیە · {model}",
      statusApiKeyNeeded: "کلیلی API پێویستە",
      statusOffline: "سێرڤەر ناچالاکە",

      // Hero
      heroEyebrow: "دیجیتاڵکەری دەستنووسی کوردی و ئینگلیزی",
      heroHeadlineHtml:
        'دەستنووسەکان، <em class="marker font-normal">لەبیر نەکراون</em>.<br />بە ئارامی بیانگۆڕە بۆ دەق.',
      heroDescHtml:
        'لاپەڕەیەک لە دەستنووسی کوردی سۆرانی یان ئینگلیزی باربکە. ئێمە بە نەرمی بە OpenCV پاکی دەکەینەوە، ' +
        'بە Gemini Vision دەیخوێنینەوە و وەک دەقێکی ئامادە بۆ دەستکاریکردن پێت دەدەینەوە.' +
        '<span class="block pt-1 text-ink" dir="ltr">Kurdish &amp; English Handwriting</span>',
      heroCtaStart: "دەستپێکردن",
      heroCtaHow: "چۆن کاردەکات",
      letterCaptionVe: "ڤێ",
      letterCaptionLam: "لامی قورس",
      letterCaptionRe: "ڕێی قورس",
      letterCaptionE: "ێی درێژ",
      letterCaptionO: "ۆی درێژ",

      // Studio Header & API Banner
      studioHeadlineHtml: 'لاپەڕەیەک بهێنە، <em class="marker">دەقەکەی وەربگرە</em>.',
      studioEyebrow: "ستۆدیۆ",
      apiBannerEyebrow: "هەنگاوێکی بچووکی ڕێکخستن",
      apiBannerTitle: "کلیلی Gemini API زیاد بکە بۆ چالاککردنی خوێندنەوەی زیرەک.",
      apiBannerBodyHtml:
        'ئێستا دەتوانیت <strong class="text-ink">باشترکردنی وێنە بە OpenCV</strong> تاقیبکەیتەوە. ' +
        'بۆ چالاککردنی گۆڕین بۆ دەق: ١) کلیلێکی خۆڕایی لە ' +
        '<a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" class="text-ink underline underline-offset-2">Google AI Studio</a> وەربگرە، ' +
        '٢) فایلی <code class="tag-mono" dir="ltr">.env.example</code> کۆپی بکە بۆ <code class="tag-mono" dir="ltr">.env</code> ' +
        'و کلیلەکەت لە <code class="tag-mono" dir="ltr">GEMINI_API_KEY</code> دابنێ، ' +
        '٣) سێرڤەری FastAPI دابگیرسێنەرەوە.',
      dismissBannerAria: "داخستنی ئاگاداری",

      // Upload & Controls
      step01Label: "٠١ — وێنەیەک یان PDF باربکە",
      dropZoneAria: "وێنەی دەستنووس یان فایلی PDF باربکە",
      dropZoneTitleHtml:
        'وێنە یان PDF لێرە دابنێ، یان <em class="underline decoration-1 underline-offset-4">هەڵیبژێرە</em>',
      dropZoneSubtitleDefault: "JPG، PNG، WebP، یان PDF (تا {max} لاپەڕە) · Ctrl+V بۆ لکاندن",
      dropZoneSubtitleImage: "{size} — کرتە بکە یان وێنە و PDFـێکی تر دابنێ بۆ گۆڕین",
      dropZoneSubtitlePdfLoading: "{size} — دەرهێنانی لاپەڕەکان...",
      dropZoneSubtitlePdfLoaded: "{countLabel} · {size} — کرتە بکە یان وێنە و PDFـێکی تر دابنێ",
      pastePhotoBtn: "لکاندنی وێنە",
      pastePhotoTitle: "وێنەیەکی کۆپیکراو لە کلیپبۆردەوە بلکێنە (Ctrl+V)",
      pastingBtn: "لکاندن...",
      scanCameraBtn: "سکان بە کامێرا",
      scanCameraTitle: "کامێرا بکەرەوە بۆ وێنەگرتنی ڕاستەوخۆی کاغەزی دەستنووس",

      step02Label: "٠٢ — زمانی دەستنووس",
      langOptAuto: "دیاریکردنی خۆکار (کوردی و ئینگلیزی)",
      langOptKurdish: "کوردی — سۆرانی",
      langOptEnglish: "ئینگلیزی (English)",
      langOptBilingual: "دووزمانە (تێکەڵەی کوردی و ئینگلیزی)",

      step03Label: "٠٣ — باشترکردنی وێنە",
      enhanceOptManuscript: "ڕووناکی نەرم (باشترین بۆ کامێرا، قەڵەمی شین و کاغەزی خەتدار)",
      enhanceOptAdaptive: "ڕەش و سپی تیژ (خۆڵەمێشی + لابردنی ژاوەژاو + جیاکردنەوە)",
      enhanceOptNone: "هیچ (تەنها وێنە ڕەسەنە ڕەنگاوڕەنگەکە بنێرە)",

      advancedToggleHtml:
        'وردەکاری ڕێکخستنەکانی OpenCV <span class="text-muted">(ئارەزوومەندانە)</span>',
      denoiseLabel: "لابردنی ژاوەژاو",
      blockSizeLabel: "قەبارەی بلۆک",
      thresholdCLabel: "ئاستی جیاکردنەوە (C)",

      previewOpenCvBtn: "پێشبینینی OpenCV",
      digitizeBtnDefault: "گۆڕین بۆ دەق",
      digitizePdfOne: "گۆڕینی PDF بۆ دەق (1 لاپەڕە)",
      digitizePdfMany: "گۆڕینی PDF بۆ دەق ({count} لاپەڕە)",
      readingPdfPages: "خوێندنەوەی لاپەڕەکانی PDF...",
      enhancingOpenCv: "باشترکردن بە OpenCV...",
      enhancingTranscribing: "باشترکردن و گۆڕین بۆ دەق... ({secs} چرکە)",
      digitizingPdfPage: "گۆڕینی لاپەڕەی {current} لە {total}... ({secs} چرکە)",

      closeErrorAria: "داخستنی هەڵە",

      // Image Viewer Pane
      tabOriginal: "ڕەسەن",
      tabEnhanced: "باشترکراو",
      pdfPrevTitle: "لاپەڕەی پێشووی PDF",
      pdfNextTitle: "لاپەڕەی داهاتووی PDF",
      zoomOutTitle: "بچووککردنەوە",
      zoomInTitle: "گەورەکردنەوە",
      zoomResetBtn: "سەرەتا",
      zoomResetTitle: "گەڕاندنەوەی قەبارە",
      noPageTitle: "هیچ لاپەڕەیەک نییە.",
      noPageDesc:
        "لە سەرەوە وێنەیەکی دەستنووسی کوردی یان ئینگلیزی باربکە بۆ بینینی بە تەنیشت یەکەوە.",
      previewImgAlt: "پێشبینینی بەڵگەنامەی بارکراو",
      pipelineMetaDefault: "هەنگاوەکانی OpenCV لێرە دەردەکەون دوای پرۆسێسکردن.",
      pipelineMetaReady: "ئامادەیە — کرتە لە پێشبینینی OpenCV یان گۆڕین بۆ دەق بکە.",
      pipelineMetaPdfReady:
        "لاپەڕەی {num} لە {total} ئامادەیە — کرتە لە پێشبینینی OpenCV یان گۆڕینی PDF بکە.",

      // Extracted Text Pane
      extractedTextHeading: "دەقی دەرهێنراو",
      dirAutoBtn: "خۆکار",
      dirRtlBtn: "کوردی RTL",
      dirLtrBtn: "ئینگلیزی LTR",
      extractedPlaceholder:
        "دەقە دیجیتاڵکراوە کوردی (سۆرانی) یان ئینگلیزییەکەت لێرە دەردەکەوێت. دەتوانیت ڕاستەوخۆ دەستکاری بکەیت و پێداچوونەوەی بۆ بکەیت پێش کۆپیکردن یان داگرتن...",
      wordSingular: "{count} وشە",
      wordPlural: "{count} وشە",
      charSingular: "{count} پیت",
      charPlural: "{count} پیت",
      copyTextBtn: "کۆپیکردنی دەق",
      copiedBtn: "کۆپی کرا!",
      clearBtn: "سڕینەوە",
      modelTagSingle: "{model} • {secs} چرکە",
      modelTagPdfOne: "{model} • 1 لاپەڕە • {secs} چرکە",
      modelTagPdfMany: "{model} • {total} لاپەڕە • {secs} چرکە",
      pageCountOne: "1 لاپەڕە",
      pageCountMany: "{count} لاپەڕە",

      // How it works & Footer
      howEyebrow: "چۆن کاردەکات",
      howHeadlineHtml: 'سێ هەنگاوی سادە، <em class="marker">دەقێکی پاک و ورد</em>.',
      howStep1Num: "١.",
      howStep1Title: "پاککردنەوە",
      howStep1Desc:
        "بە OpenCV وێنەکە دەکرێتە خۆڵەمێشی، خاڵ و ژاوەژاو لادەبات و ڕووناکی ڕێکدەخات تا مەرەکەبەکە بە ڕوونی دەربکەوێت.",
      howStep2Num: "٢.",
      howStep2Title: "خوێندنەوە",
      howStep2DescHtml:
        'تەکنەلۆژیای Gemini Vision لاپەڕەکە دەخوێنێتەوە و بە وردی پیتە تایبەتەکانی کوردی سۆرانی ' +
        '<span class="font-kurdish text-ink">پ، چ، ژ، ڤ، گ، ڵ، ڕ، ۆ، ێ</span> دەپارێزێت.',
      howStep3Num: "٣.",
      howStep3Title: "پاشەکەوتکردن",
      howStep3DescHtml:
        'پێداچوونەوەی بۆ بکە، کۆپی بکە، یان وەک <code class="tag-mono" dir="ltr">.txt</code> بە UTF-8 ' +
        'یان فایلی Word <code class="tag-mono" dir="ltr">.docx</code> بە پشتگیری ڕاست-بۆ-چەپ دایبگرە.',
      footerLeftHtml:
        'باشترکردنی OpenCV &middot; خوێندنەوەی Gemini Vision &middot; کوردی سۆرانی و ئینگلیزی',
      footerDocsLinkHtml: "بەڵگەنامەی کارلێکەری API &larr;",

      // Webcam Paper Scanner Modal
      cameraModalTitle: "سکانکردنی کاغەزی دەستنووس",
      cameraCloseAria: "داخستنی کامێرا",
      cameraStatusStarting: "کردنەوەی کامێرا...",
      cameraStatusLiveDims: "ڕاستەوخۆ · {w}×{h}",
      cameraStatusLive: "ڕاستەوخۆ",
      cameraStatusCaptured: "وێنەگیرا · {w}×{h}",
      cameraStatusUnavailable: "کامێرا بەردەست نییە",
      cameraStatusError: "هەڵەی کامێرا",
      cameraPreviewAlt: "پێشبینینی کاغەزی وێنەگیراو",
      cameraGuideCropOn: "تەنها کاغەزی ناو چوارچێوەکە پاشەکەوت دەکرێت · پەنجە بە Space بنێ",
      cameraGuideCropOff: "تەواوی دیمەنی کامێراکە وێنەدەگیرێت · پەنجە بە Space بنێ",
      cameraConnectingTitle: "پەیوەستبوون بە کامێراوە...",
      cameraConnectingBody: "تکایە ڕێگە بە بەکارهێنانی کامێرا بدە لە وێبگەڕەکەتدا کاتێک داوات لێدەکرێت.",
      cameraRetryBtn: "هەوڵدانەوە",
      cameraLocalhostBtnDefault: "کردنەوە بە 127.0.0.1",
      cameraOpenUrlBtn: "کردنەوەی {url}",
      cameraFallbackBtn: "هەڵبژاردن یان گرتنی وێنە",
      cameraSelectAria: "ئامێری کامێرا هەڵبژێرە",
      cameraDeviceDefault: "کامێرا {num}",
      cameraCropBtn: "بڕین بەپێی چوارچێوە",
      cameraCropTitle:
        "بە شێوەی خۆکار وێنەکە بەپێی چوارچێوەی کاغەزەکە دەبڕێت تا دەست و پاشبنەما لاببرێن",
      cameraFlipBtn: "هەڵگەڕاندنەوە",
      cameraFlipTitle: "وێنەکە بە ئاسۆیی هەڵدەگەڕێنێتەوە ئەگەر کامێراکەت نووسینەکان پێچەوانە پیشان بدات",
      cameraTimerBtn: "کاتژمێری ٣ چرکە",
      cameraTimerTitle:
        "کاتژمێری ٣ چرکەیی بۆ ئەوەی بتوانیت بە هەردوو دەست کاغەزەکە بە جێگیری ڕابگریت",
      cameraCaptureBtn: "وێنەگرتنی کاغەز",
      cameraCancelCountdown: "هەڵوەشاندنەوە ({secs}چ)",
      cameraRetakeBtn: "دووبارە وێنەگرتن",
      cameraRotateBtn: "سووڕاندن ٩٠°",
      cameraRotateTitle: "سووڕاندنی وێنەکە بە گۆشەی ٩٠ پلە بە ئاڕاستەی کاتژمێر",
      cameraUsePhotoBtn: "بەکارهێنانی وێنە",
      cameraUseDigitizeBtn: "بەکارهێنان و گۆڕین بۆ دەق",
      cameraSecureTitle: "کامێرا پێویستی بە ناونیشانێکی پارێزراوە",
      cameraSecureBody:
        "وێبگەڕەکان ڕێگە بە کامێرای ڕاستەوخۆ نادەن مەگەر پەڕەکە لە ڕێگەی http://127.0.0.1:8000 یان http://localhost:8000 یان HTTPS بکرێتەوە.",
      cameraDeniedTitle: "مۆڵەتی کامێرا ڕەتکرایەوە",
      cameraDeniedBody:
        "کرتە لە ئایکۆنی کامێرا لە سەرەوەی وێبگەڕەکە بکە (یان ڕێکخستنەکانی Windows ← Privacy ← Camera) بۆ ڕێگەپێدان بە کامێرا، پاشان کرتە لە هەوڵدانەوە بکە.",
      cameraNotFoundTitle: "هیچ کامێرایەک نەدۆزرایەوە",
      cameraNotFoundBody:
        "هیچ کامێرایەک لەسەر ئەم ئامێرە نەدۆزرایەوە. کامێرایەک پەیوەست بکە و کرتە لە هەوڵدانەوە بکە، یان وێنەیەک لە خوارەوە هەڵبژێرە.",
      cameraBusyTitle: "کامێرا سەرقاڵە",
      cameraBusyBody:
        "بەرنامەیەکی تر (وەک Zoom، Teams، Camera یان OBS) کامێراکە بەکاردەهێنێت. دایبخە و کرتە لە هەوڵدانەوە بکە.",
      cameraGenericErrTitle: "نەتوانرا کامێرا بکرێتەوە",
      cameraGenericErrBody: "تکایە پەیوەستبوون و مۆڵەتەکانی کامێراکەت بپشکنە.",

      // Toasts & Errors
      errInvalidFile:
        "تکایە وێنەیەکی دروست (JPG، PNG، WebP، BMP، TIFF) یان فایلی PDF هەڵبژێرە.",
      errPdfRead: "نەتوانرا فایلی PDF بخوێندرێتەوە.",
      errPdfEmpty: "ئەم فایلی PDFـە هیچ لاپەڕەیەکی خوێندراوەی تێدا نییە.",
      errPdfLoad: "نەتوانرا فایلی PDF باربکرێت.",
      toastPdfLoaded: "فایلی PDF بارکرا ({countLabel}) — ئامادەیە بۆ گۆڕین بۆ دەق!",
      errOpenCvFailed: "باشترکردنی OpenCV سەرکەوتوو نەبوو.",
      errOpenCvGeneric: "نەتوانرا وێنەکە باشتر بکرێت.",
      toastOpenCvPageUpdated: "پێشبینینی OpenCV نوێکرایەوە (لاپەڕەی {num})",
      toastOpenCvUpdated: "پێشبینینی باشترکردنی OpenCV نوێکرایەوە",
      errDigitizePage: "لاپەڕەی {num}: {detail}",
      errDigitizePageFallback: "نەتوانرا لاپەڕەکە بگۆڕدرێت بۆ دەق.",
      errDigitizePdfPartial: " (لاپەڕەکانی 1–{count} لە دەستکاریکەرەکەی خوارەوەدا پاشەکەوت کران.)",
      errDigitizePdfGeneric: "هەڵەیەک ڕوویدا لە کاتی گۆڕینی فایلی PDF.",
      toastPdfDigitizedOne: "1 لاپەڕە لە ماوەی {secs} چرکەدا گۆڕدرا بۆ دەق!",
      toastPdfDigitizedMany: "هەموو {total} لاپەڕەکە لە ماوەی {secs} چرکەدا گۆڕدران بۆ دەق!",
      errDigitizeFailed: "نەتوانرا دەستنووسەکە بگۆڕدرێت بۆ دەق.",
      errDigitizeGeneric: "هەڵەیەک ڕوویدا لە کاتی گۆڕین بۆ دەق.",
      toastTranscribed: "لە ماوەی {secs} چرکەدا گۆڕدرا بۆ دەق!",
      toastCopied: "دەقەکە کۆپی کرا بۆ کلیپبۆرد",
      errExportFailed: "نەتوانرا فایلی .{format} هەناردە بکرێت.",
      errDownloadFailed: "نەتوانرا فایلی .{format} دابگیرێت.",
      toastDownloaded: "داگیرا: {filename}",

      errClipboardSecure:
        "دوگمەی لکاندن پێویستی بە localhost هەیە (http://127.0.0.1:{port}). هێشتا دەتوانیت لە هەر شوێنێکی پەڕەکە پەنجە بە Ctrl+V بنێیت بۆ لکاندن.",
      errClipboardBlocked:
        "وێبگەڕەکەت ڕێگە بە خوێندنەوەی ڕاستەوخۆی کلیپبۆرد نادات. لەجیاتی ئەوە لە هەر شوێنێکی پەڕەکە پەنجە بە Ctrl+V (یان Cmd+V) بنێ بۆ لکاندنی وێنەکەت.",
      toastPressCtrlV: "پەنجە بە Ctrl+V بنێ لەسەر پەڕەکە بۆ لکاندن",
      toastPhotoPasted: "وێنەکە لە کلیپبۆردەوە لکێندرا!",
      errClipboardNoScreenshot:
        "هیچ وێنەیەکی کۆپیکراو نەدۆزرایەوە بۆ دوگمەی لکاندن. ئەگەر فایلێکی وێنەت لە File Explorer کۆپی کردووە، ئێستا لەسەر ئەم پەڕەیە پەنجە بە Ctrl+V بنێ — یان سکرینشۆت بگرە (Win+Shift+S).",
      toastTipCtrlV: "ئامۆژگاری: بۆ فایلی کۆپیکراو پەنجە بە Ctrl+V بنێ!",
      errClipboardPermission:
        "مۆڵەتی کلیپبۆرد ڕاگیراوە. کرتە لە ئایکۆنی قفڵ لە سەرەوەی وێبگەڕەکە بکە بۆ ڕێگەپێدان، یان تەنها پەنجە بە Ctrl+V بنێ لە هەر شوێنێکی پەڕەکە.",
      toastClipboardBlocked: "کلیپبۆرد ڕاگیراوە — لەجیاتی ئەوە پەنجە بە Ctrl+V بنێ",
      errClipboardGeneric:
        "نەتوانرا وێنە لە ڕێگەی دوگمەی لکاندنەوە بخوێندرێتەوە (فایلەکانی File Explorer پێویستیان بە Ctrl+V هەیە). لە هەر شوێنێکی پەڕەکە پەنجە بە Ctrl+V بنێ.",
      toastNoImageInClipboard:
        "هیچ وێنەیەک لە کلیپبۆرددا نییە — سەرەتا وێنەیەک یان سکرینشۆتێک کۆپی بکە",

      toastCameraWarmingUp: "کامێرا هێشتا ئامادە دەبێت — دووبارە کرتە لە وێنەگرتن بکە",
      errCameraEncode: "نەتوانرا وێنە گیراوەکە ئامادە بکرێت.",
      errCameraCapture: "نەتوانرا وێنە لە کامێراوە بگیرێت.",
      toastCameraCaptured: "وێنەی کاغەزەکە بە کامێرا گیرا!",
      toastPhotoLoaded: "وێنەکە بارکرا!",
    },
  };

  let currentLang = "en";

  function loadSavedLang() {
    try {
      const saved = global.localStorage?.getItem(STORAGE_KEY);
      if (saved && SUPPORTED_LANGS.includes(saved)) {
        return saved;
      }
    } catch {
      // Ignore storage errors in private / restricted browsing modes
    }
    return "en";
  }

  function saveLang(lang) {
    try {
      global.localStorage?.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors
    }
  }

  /**
   * Look up a translation key for the active language and replace `{placeholder}` tokens.
   */
  function t(key, vars = null) {
    const dict = TRANSLATIONS[currentLang] || TRANSLATIONS.en;
    let template = dict[key] ?? TRANSLATIONS.en[key] ?? key;
    if (vars && typeof template === "string") {
      for (const [varKey, value] of Object.entries(vars)) {
        template = template.replaceAll(`{${varKey}}`, String(value));
      }
    }
    return template;
  }

  /**
   * Translate backend OpenCV step descriptions into Kurdish Sorani when Kurdish UI is active.
   */
  function translatePipelineStep(step) {
    if (currentLang !== "ckb" || !step) return step;

    if (step === "Grayscale conversion") {
      return "گۆڕین بۆ خۆڵەمێشی";
    }
    if (step === "Original image (OpenCV enhancement skipped)") {
      return "وێنەی ڕەسەن (باشترکردنی OpenCV تێپەڕێندرا)";
    }
    if (step === "CLAHE soft contrast enhancement (aged manuscript mode)") {
      return "باشترکردنی نەرمی ڕووناکی CLAHE (دۆخی دەستنووس)";
    }

    const resizedMatch = step.match(/^Resized \((\d+x\d+)\s*->\s*(\d+x\d+)\)$/);
    if (resizedMatch) {
      return `گۆڕینی قەبارە (${resizedMatch[1]} ← ${resizedMatch[2]})`;
    }

    const denoiseMatch = step.match(/^Bilateral denoising \(strength=(\d+)\)$/);
    if (denoiseMatch) {
      return `لابردنی ژاوەژاو (هێز=${denoiseMatch[1]})`;
    }

    const threshMatch = step.match(
      /^Adaptive Gaussian thresholding \(block=(\d+),\s*C=(-?\d+)\)$/
    );
    if (threshMatch) {
      return `جیاکردنەوەی گۆسی گونجاو (بلۆک=${threshMatch[1]}، C=${threshMatch[2]})`;
    }

    return step;
  }

  /**
   * Apply the chosen UI language ("en" or "ckb") to the document direction, title,
   * and all declarative `data-i18n*` elements in the DOM.
   */
  function applyLanguageToDom(lang) {
    currentLang = SUPPORTED_LANGS.includes(lang) ? lang : "en";

    // The page LAYOUT always stays left-to-right so Kurdish looks exactly like English
    // (same positions). Kurdish text itself is shaped right-to-left by CSS (see styles.css).
    document.documentElement.lang = currentLang;
    document.documentElement.dir = "ltr";
    document.title = t("pageTitle");

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (key) el.textContent = t(key);
    });

    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      const key = el.getAttribute("data-i18n-html");
      if (key) el.innerHTML = t(key);
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const key = el.getAttribute("data-i18n-placeholder");
      if (key) el.setAttribute("placeholder", t(key));
    });

    document.querySelectorAll("[data-i18n-title]").forEach((el) => {
      const key = el.getAttribute("data-i18n-title");
      if (key) el.setAttribute("title", t(key));
    });

    document.querySelectorAll("[data-i18n-aria-label]").forEach((el) => {
      const key = el.getAttribute("data-i18n-aria-label");
      if (key) el.setAttribute("aria-label", t(key));
    });

    document.querySelectorAll("[data-i18n-alt]").forEach((el) => {
      const key = el.getAttribute("data-i18n-alt");
      if (key) el.setAttribute("alt", t(key));
    });

    saveLang(currentLang);
    return currentLang;
  }

  currentLang = loadSavedLang();

  global.AppI18n = {
    getLang: () => currentLang,
    isKurdish: () => currentLang === "ckb",
    t,
    translatePipelineStep,
    applyLanguageToDom,
    toggleLang: () => applyLanguageToDom(currentLang === "en" ? "ckb" : "en"),
  };
})(window);
