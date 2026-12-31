/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.1 / CSS 2026.6.3)
 * File: gpn-hub/modules/mod-portal-exam.js
 * Module: portal-exam [Handoff 52 Batch 4 — World-Class Exam Room]
 *  - Mode 1: Custom Form (Interactive Fields: Radio MCQ, Checkboxes, TF,
 *            One-Word, Subjective Textarea, Per-Question Upload + 15s Auto-Save)
 *  - Mode 2: R2 PDF Paper (PDF.js Canvas Book-Flip Reader, Burned-In Dynamic
 *            Student Watermark, Copy/Select/Print Block, Instant Blur on App
 *            Switch, Sequential Multi-Photo PDF Stitcher or Single PDF Upload)
 *  - Mode 3: Google Form (Backup Option + 6-Char Token + Hybrid Upload)
 *  - Ambient Edge Lighting CSS state classes (calm focus -> amber -> red alert)
 *  - Crisp Scannable Exam Briefing Rule Blocks & Fixed Format Display
 *  - Accurate IST Auto-Save Clock (Intl Asia/Kolkata) & Sticky Header Padding
 *  - Persistent Proctoring Warning Modal/Banner (stays until acknowledged) +
 *    Permanent Red Flagged Header Badge after 3 strikes (NEVER stops test)
 *  - Scroll-to-top (window.scrollTo(0, 0)) on every exam-state transition
 *  - Full Bilingual EN / हिन्दी Coverage across Briefing, Room, Upload & Submit
 * ============================================================================ */

(function () {
  'use strict';

  const {
    esc, formatINR, contextualPolicyLinks, toast,
    confirm: confirmDialog, loading
  } = GPN.ui;

  const isHindi = () => Boolean(GPN.i18n && typeof GPN.i18n.getLang === 'function' && GPN.i18n.getLang() === 'hi');

  const humanLabel = typeof GPN.ui.humanLabel === 'function'
    ? GPN.ui.humanLabel
    : (v) => String(v || '-').replace(/_/g, ' ');

  const PDFJS_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
  const PDFJS_WORKER = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

  const SVG_PATHS = {
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    checkCircle: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    back: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
    book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>'
  };

  function svgIco(name, cls) {
    const p = SVG_PATHS[name] || SVG_PATHS.edit;
    return '<svg class="gpn-svg-ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }

  function resetScrollTop() {
    try { window.scrollTo({ top: 0, left: 0, behavior: 'auto' }); }
    catch (e) { try { window.scrollTo(0, 0); } catch (_) {} }
  }

  function formatIstHHMM(dateInput) {
    const d = dateInput ? new Date(dateInput) : new Date();
    const safeDate = isNaN(d.getTime()) ? new Date() : d;
    try {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).formatToParts(safeDate);
      const hh = (parts.find((x) => x.type === 'hour') || {}).value || '00';
      const mm = (parts.find((x) => x.type === 'minute') || {}).value || '00';
      return hh + ':' + mm + ' IST';
    } catch (e) {
      const ist = new Date(safeDate.getTime() + (330 + safeDate.getTimezoneOffset()) * 60000);
      return String(ist.getHours()).padStart(2, '0') + ':' + String(ist.getMinutes()).padStart(2, '0') + ' IST';
    }
  }

  function formatExamModeLabel(rawMode, hi) {
    const m = String(rawMode || '').trim().toUpperCase();
    if (m === 'PDF_BOOK_UPLOAD' || m === 'EMBEDDED_UPLOAD') return hi ? 'PDF पेपर और उत्तर अपलोड' : 'PDF Paper & Upload';
    if (m === 'GOOGLE_FORM') return hi ? 'गूगल फॉर्म' : 'Google Form';
    if (m === 'HYBRID') return hi ? 'हाइब्रिड परीक्षा' : 'Hybrid Exam';
    return hi ? 'इंटरैक्टिव फ़ील्ड्स' : 'Interactive Fields';
  }

  let _timerInterval = null;
  let _syncInterval = null;
  let _autosaveInterval = null;
  let _beforeUnloadHandler = null;
  let _visHandler = null;
  let _blurHandler = null;
  let _focusHandler = null;
  let _keyGuardHandler = null;
  let _ctxGuardHandler = null;
  let _pickerGraceUntil = 0;

  function pauseProctorForPicker(ms) {
    _pickerGraceUntil = Math.max(_pickerGraceUntil, Date.now() + (ms || 45000));
  }

  function removeProctorModal() {
    const old = document.getElementById('gpnProctorModalBackdrop');
    if (old) old.remove();
  }

  function syncAmbientLighting(remainingSec, unfairCount, unfairReported) {
    if (!document.body || !document.body.classList.contains('exam-room-active')) return;
    const isAlert = Boolean(unfairReported || unfairCount >= 3 || (remainingSec > 0 && remainingSec <= 120));
    const isWarn = !isAlert && Boolean(unfairCount > 0 || (remainingSec > 0 && remainingSec <= 300));
    document.body.classList.toggle('exam-ambient-alert', isAlert);
    document.body.classList.toggle('exam-ambient-warn', isWarn);
  }

  function clearRoomGuards() {
    if (_timerInterval) { clearInterval(_timerInterval); _timerInterval = null; }
    if (_syncInterval) { clearInterval(_syncInterval); _syncInterval = null; }
    if (_autosaveInterval) { clearInterval(_autosaveInterval); _autosaveInterval = null; }
    if (_beforeUnloadHandler) { window.removeEventListener('beforeunload', _beforeUnloadHandler); _beforeUnloadHandler = null; }
    if (_visHandler) { document.removeEventListener('visibilitychange', _visHandler); _visHandler = null; }
    if (_blurHandler) { window.removeEventListener('blur', _blurHandler); _blurHandler = null; }
    if (_focusHandler) { window.removeEventListener('focus', _focusHandler); _focusHandler = null; }
    if (_keyGuardHandler) { document.removeEventListener('keydown', _keyGuardHandler, true); _keyGuardHandler = null; }
    if (_ctxGuardHandler) { document.removeEventListener('contextmenu', _ctxGuardHandler, true); _ctxGuardHandler = null; }
    removeProctorModal();
    _pickerGraceUntil = 0;
    window.GPN_EXAM_ACTIVE = false;
    document.body.classList.remove('exam-room-active', 'exam-ambient-warn', 'exam-ambient-alert');
    if (GPN.pwa && typeof GPN.pwa.syncUI === 'function') GPN.pwa.syncUI();
    if (window.GPN_NAV && typeof window.GPN_NAV.syncVisibility === 'function') window.GPN_NAV.syncVisibility();
  }

  function formatMMSS(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return h > 0 ? (pad(h) + ':' + pad(m) + ':' + pad(r)) : (pad(m) + ':' + pad(r));
  }

  function fmtSize(bytes) {
    const b = Number(bytes || 0);
    if (b <= 0) return '0 KB';
    if (b < 1048576) return Math.max(1, Math.round(b / 1024)) + ' KB';
    return (b / 1048576).toFixed(2) + ' MB';
  }

  function seededShuffle(arr, seedStr) {
    const out = arr.slice();
    let h = 2166136261;
    const s = String(seedStr || 'gpn');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    for (let i = out.length - 1; i > 0; i--) {
      h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
      const j = h % (i + 1);
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function getUploadTierConfig(maxMb) {
    const mb = Number(maxMb || 6);
    if (mb >= 24) return { maxMb: 24, maxBytes: 24 * 1048576, maxPages: 36, maxEdge: 2200, quality: 0.86, label: 'Ultra HD (24 MB)' };
    if (mb >= 18) return { maxMb: 18, maxBytes: 18 * 1048576, maxPages: 30, maxEdge: 2100, quality: 0.84, label: 'HD Diagrams (18 MB)' };
    if (mb >= 12) return { maxMb: 12, maxBytes: 12 * 1048576, maxPages: 24, maxEdge: 1800, quality: 0.80, label: 'High Detail (12 MB)' };
    return { maxMb: 6, maxBytes: 6 * 1048576, maxPages: 15, maxEdge: 1400, quality: 0.72, label: 'Standard 4G (6 MB)' };
  }

  /* ==========================================================================
   * SEQUENTIAL 1-PHOTO-AT-A-TIME COMPRESSION (Single Reused Canvas — Zero OOM)
   * ========================================================================== */
  let _sharedCanvas = null;
  function getSharedCanvas() {
    if (!_sharedCanvas) _sharedCanvas = document.createElement('canvas');
    return _sharedCanvas;
  }

  function compressSinglePhotoToJpeg(file, tierCfg) {
    const maxEdge = (tierCfg && tierCfg.maxEdge) || 1400;
    const quality = (tierCfg && tierCfg.quality) || 0.72;
    return new Promise((resolve, reject) => {
      const objUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          const longest = Math.max(w, h);
          if (longest > maxEdge) {
            const scale = maxEdge / longest;
            w = Math.max(1, Math.round(w * scale));
            h = Math.max(1, Math.round(h * scale));
          }
          const canvas = getSharedCanvas();
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          URL.revokeObjectURL(objUrl);

          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          const b64 = dataUrl.split(',')[1];
          const bin = atob(b64);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);

          const tw = 110;
          const th = Math.max(64, Math.round((h / w) * tw));
          canvas.width = tw;
          canvas.height = th;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, tw, th);
          ctx.drawImage(img, 0, 0, tw, th);
          const thumbUrl = canvas.toDataURL('image/jpeg', 0.55);

          resolve({ width: w, height: h, bytes, thumbUrl, name: file.name || 'page.jpg' });
        } catch (err) {
          URL.revokeObjectURL(objUrl);
          reject(err);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        reject(new Error('Could not decode photo: ' + (file.name || 'image')));
      };
      img.src = objUrl;
    });
  }

  /* ==========================================================================
   * PURE-JS PDF 1.4 /DCTDecode MULTI-PAGE STITCHER (Zero External Libraries)
   * ========================================================================== */
  function stitchJpegsToPdfBytes(pages) {
    const enc = (str) => {
      const out = new Uint8Array(str.length);
      for (let i = 0; i < str.length; i++) out[i] = str.charCodeAt(i) & 0xFF;
      return out;
    };

    const chunks = [];
    let offset = 0;
    const offsets = [0];

    function pushBytes(arr) { chunks.push(arr); offset += arr.length; }
    function pushStr(str) { pushBytes(enc(str)); }

    pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

    const N = pages.length;
    const pageObjNums = [];
    for (let i = 0; i < N; i++) pageObjNums.push(5 + i * 3);

    offsets[1] = offset;
    pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    offsets[2] = offset;
    pushStr('2 0 obj\n<< /Type /Pages /Count ' + N + ' /Kids [' + pageObjNums.map((n) => n + ' 0 R').join(' ') + '] >>\nendobj\n');

    const A4_W = 595.28, A4_H = 841.89;

    for (let i = 0; i < N; i++) {
      const pg = pages[i];
      const imgNum = 3 + i * 3;
      const contNum = 4 + i * 3;
      const pageNum = 5 + i * 3;

      const landscape = pg.width > pg.height;
      const pw = landscape ? A4_H : A4_W;
      const ph = landscape ? A4_W : A4_H;
      const margin = 12;
      const scale = Math.min((pw - margin * 2) / pg.width, (ph - margin * 2) / pg.height);
      const dw = (pg.width * scale).toFixed(2);
      const dh = (pg.height * scale).toFixed(2);
      const dx = ((pw - Number(dw)) / 2).toFixed(2);
      const dy = ((ph - Number(dh)) / 2).toFixed(2);

      offsets[imgNum] = offset;
      pushStr(
        imgNum + ' 0 obj\n' +
        '<< /Type /XObject /Subtype /Image /Width ' + pg.width + ' /Height ' + pg.height +
        ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + pg.bytes.length + ' >>\nstream\n'
      );
      pushBytes(pg.bytes);
      pushStr('\nendstream\nendobj\n');

      const drawCmd = 'q\n' + dw + ' 0 0 ' + dh + ' ' + dx + ' ' + dy + ' cm\n/Im0 Do\nQ\n';
      offsets[contNum] = offset;
      pushStr(contNum + ' 0 obj\n<< /Length ' + drawCmd.length + ' >>\nstream\n' + drawCmd + 'endstream\nendobj\n');

      offsets[pageNum] = offset;
      pushStr(
        pageNum + ' 0 obj\n' +
        '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pw.toFixed(2) + ' ' + ph.toFixed(2) + ']' +
        ' /Resources << /XObject << /Im0 ' + imgNum + ' 0 R >> >> /Contents ' + contNum + ' 0 R >>\nendobj\n'
      );
    }

    const totalObjs = 2 + N * 3;
    const xrefPos = offset;
    pushStr('xref\n0 ' + (totalObjs + 1) + '\n0000000000 65535 f \n');
    for (let k = 1; k <= totalObjs; k++) {
      pushStr(String(offsets[k]).padStart(10, '0') + ' 00000 n \n');
    }
    pushStr('trailer\n<< /Size ' + (totalObjs + 1) + ' /Root 1 0 R >>\nstartxref\n' + xrefPos + '\n%%EOF');

    const combined = new Uint8Array(offset);
    let ptr = 0;
    chunks.forEach((c) => { combined.set(c, ptr); ptr += c.length; });
    return combined;
  }

  /* ==========================================================================
   * ON-DEMAND PDF.JS LOADER & BOOK-FLIP WATERMARKED CANVAS READER
   * ========================================================================== */
  let _pdfjsPromise = null;
  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (!_pdfjsPromise) {
      _pdfjsPromise = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = PDFJS_CDN;
        s.async = true;
        s.onload = () => {
          if (window.pdfjsLib) {
            window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
            resolve(window.pdfjsLib);
          } else {
            reject(new Error('PDF viewer engine unavailable.'));
          }
        };
        s.onerror = () => reject(new Error('Could not load PDF book-flip engine.'));
        document.head.appendChild(s);
      });
    }
    return _pdfjsPromise;
  }

  function paintDynamicWatermark(canvas, watermarkText) {
    if (!canvas || !watermarkText) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.fillStyle = 'rgba(10, 25, 47, 0.11)';
    ctx.font = '700 ' + Math.max(14, Math.round(canvas.width / 28)) + 'px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const stepX = Math.max(240, Math.round(canvas.width * 0.55));
    const stepY = Math.max(170, Math.round(canvas.height * 0.24));
    for (let y = 80; y < canvas.height + 120; y += stepY) {
      for (let x = 80; x < canvas.width + 120; x += stepX) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(-0.42);
        ctx.fillText(watermarkText, 0, 0);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  async function mountBookFlipPaper(hostEl, paperUrl, watermarkText) {
    if (!hostEl) return;
    const hi = isHindi();
    hostEl.innerHTML =
      '<div class="gpn-book-wrap">' +
        '<div class="gpn-book-toolbar">' +
          '<div style="display:flex;align-items:center;gap:7px">' +
            svgIco('book', 'gpn-svg-ico-sm') +
            '<strong style="color:var(--gpn-cyan-bright);font-size:0.9rem">' + (hi ? 'प्रश्न पत्र' : 'Question Paper') + '</strong>' +
            '<span class="gpn-muted" id="bkPageCounter" style="font-size:0.8rem">' + (hi ? 'लोड हो रहा है...' : 'Loading...') + '</span>' +
          '</div>' +
          '<div class="gpn-flex">' +
            '<button type="button" class="gpn-btn gpn-btn-xs" id="bkZoomOut">-</button>' +
            '<span id="bkZoomLbl" class="gpn-muted" style="font-size:0.78rem;min-width:40px;text-align:center">100%</span>' +
            '<button type="button" class="gpn-btn gpn-btn-xs" id="bkZoomIn">+</button>' +
            '<button type="button" class="gpn-btn gpn-btn-xs" id="bkPrev" disabled>&laquo; ' + (hi ? 'पिछला' : 'Prev') + '</button>' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs" id="bkNext" disabled>' + (hi ? 'अगला' : 'Next') + ' &raquo;</button>' +
          '</div>' +
        '</div>' +
        '<div class="gpn-book-stage" id="bkStage">' +
          '<div class="gpn-book-page" id="bkPageBox"><canvas id="bkCanvas"></canvas></div>' +
        '</div>' +
        '<div class="gpn-muted" style="font-size:0.74rem;margin-top:6px;text-align:center">' +
          (hi ? 'पृष्ठ पलटने के लिए बाएँ/दाएँ स्वाइप करें या पिछला/अगला दबाएँ · सुरक्षित वॉटरमार्क दृश्य' : 'Swipe left/right or tap Prev/Next to flip pages · Protected watermarked exam view') +
        '</div>' +
      '</div>';

    const canvas = hostEl.querySelector('#bkCanvas');
    const pageBox = hostEl.querySelector('#bkPageBox');
    const stage = hostEl.querySelector('#bkStage');
    const counter = hostEl.querySelector('#bkPageCounter');
    const prevBtn = hostEl.querySelector('#bkPrev');
    const nextBtn = hostEl.querySelector('#bkNext');
    const zoomLbl = hostEl.querySelector('#bkZoomLbl');

    let pdfDoc = null;
    let imgFallback = null;
    let curPage = 1;
    let totalPages = 1;
    let zoomFactor = 1.0;
    let rendering = false;

    async function renderCurrentPage(dir) {
      if (rendering) return;
      rendering = true;
      try {
        pageBox.classList.remove('is-flip-next', 'is-flip-prev');
        void pageBox.offsetWidth;
        if (dir === 'next') pageBox.classList.add('is-flip-next');
        if (dir === 'prev') pageBox.classList.add('is-flip-prev');

        const stageW = Math.max(280, Math.min(760, (stage.clientWidth || 340) - 24));
        const dpr = Math.min(2, window.devicePixelRatio || 1);

        if (pdfDoc) {
          const page = await pdfDoc.getPage(curPage);
          const unscaled = page.getViewport({ scale: 1 });
          const fitScale = (stageW / unscaled.width) * zoomFactor;
          const viewport = page.getViewport({ scale: fitScale * dpr });
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          canvas.style.width = Math.floor(viewport.width / dpr) + 'px';
          canvas.style.height = Math.floor(viewport.height / dpr) + 'px';
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport }).promise;
          paintDynamicWatermark(canvas, watermarkText);
        } else if (imgFallback) {
          const fitScale = (stageW / imgFallback.naturalWidth) * zoomFactor;
          const dw = Math.max(100, Math.round(imgFallback.naturalWidth * fitScale));
          const dh = Math.max(100, Math.round(imgFallback.naturalHeight * fitScale));
          canvas.width = Math.round(dw * dpr);
          canvas.height = Math.round(dh * dpr);
          canvas.style.width = dw + 'px';
          canvas.style.height = dh + 'px';
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(imgFallback, 0, 0, canvas.width, canvas.height);
          paintDynamicWatermark(canvas, watermarkText);
        }

        counter.textContent = (hi ? 'पृष्ठ ' : 'Page ') + curPage + (hi ? ' / ' : ' of ') + totalPages;
        zoomLbl.textContent = Math.round(zoomFactor * 100) + '%';
        prevBtn.disabled = curPage <= 1;
        nextBtn.disabled = curPage >= totalPages;
      } catch (err) {
        counter.textContent = hi ? 'रेंडर त्रुटि' : 'Render error';
      }
      rendering = false;
    }

    prevBtn.addEventListener('click', () => { if (curPage > 1) { curPage--; renderCurrentPage('prev'); } });
    nextBtn.addEventListener('click', () => { if (curPage < totalPages) { curPage++; renderCurrentPage('next'); } });
    hostEl.querySelector('#bkZoomIn').addEventListener('click', () => {
      zoomFactor = Math.min(2.0, Math.round((zoomFactor + 0.2) * 10) / 10);
      renderCurrentPage('');
    });
    hostEl.querySelector('#bkZoomOut').addEventListener('click', () => {
      zoomFactor = Math.max(0.6, Math.round((zoomFactor - 0.2) * 10) / 10);
      renderCurrentPage('');
    });

    let touchStartX = 0;
    stage.addEventListener('touchstart', (ev) => {
      if (ev.touches && ev.touches.length === 1) touchStartX = ev.touches[0].clientX;
    }, { passive: true });
    stage.addEventListener('touchend', (ev) => {
      if (!touchStartX || !ev.changedTouches || !ev.changedTouches.length) return;
      const dx = ev.changedTouches[0].clientX - touchStartX;
      touchStartX = 0;
      if (Math.abs(dx) < 55) return;
      if (dx < 0 && curPage < totalPages) { curPage++; renderCurrentPage('next'); }
      else if (dx > 0 && curPage > 1) { curPage--; renderCurrentPage('prev'); }
    }, { passive: true });

    try {
      const resp = await fetch(paperUrl);
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const cType = String(resp.headers.get('content-type') || '').toLowerCase();
      const arrBuf = await resp.arrayBuffer();

      if (cType.indexOf('image/') >= 0 || /\.(png|jpe?g|webp)(\?|$)/i.test(paperUrl)) {
        const blob = new Blob([arrBuf], { type: cType || 'image/png' });
        const imgUrl = URL.createObjectURL(blob);
        imgFallback = await new Promise((resolve, reject) => {
          const im = new Image();
          im.onload = () => { URL.revokeObjectURL(imgUrl); resolve(im); };
          im.onerror = () => { URL.revokeObjectURL(imgUrl); reject(new Error('Image load failed')); };
          im.src = imgUrl;
        });
        totalPages = 1;
        await renderCurrentPage('');
      } else {
        const pdfjs = await loadPdfJs();
        pdfDoc = await pdfjs.getDocument({ data: new Uint8Array(arrBuf) }).promise;
        totalPages = pdfDoc.numPages || 1;
        await renderCurrentPage('');
      }
    } catch (err) {
      stage.innerHTML = '<div class="gpn-alert gpn-alert-err" style="margin:12px">' +
        (hi ? 'सुरक्षित प्रश्न पत्र लोड नहीं हो सका (' : 'Could not render protected question paper (') +
        esc(err.message) + ').</div>';
    }
  }

  /* ==========================================================================
   * PERSISTENT PROCTORING ACKNOWLEDGMENT MODAL (STAYS UNTIL ACKNOWLEDGED)
   * ========================================================================== */
  function showPersistentProctorModal(count, reported, serverWarning) {
    removeProctorModal();
    const hi = isHindi();
    const title = reported
      ? (hi ? 'अंतिम चेतावनी — एडमिन को रिपोर्ट किया गया' : 'FINAL NOTICE — FLAGGED FOR ADMIN REVIEW')
      : (hi ? ('प्रॉक्टरिंग चेतावनी ' + count + ' / 3') : ('Proctoring Warning ' + count + ' of 3'));

    const fallbackMsg = reported
      ? (hi
          ? 'आपने परीक्षा स्क्रीन ' + count + ' बार छोड़ी है (3 चेतावनियों की सीमा पार)। आपकी गतिविधि एडमिन समीक्षा के लिए स्थायी रूप से फ़्लैग कर दी गई है। आपकी परीक्षा रोकी नहीं जाएगी — कृपया परीक्षा जारी रखें और सबमिट करें।'
          : 'You left the exam screen ' + count + ' times (exceeded 3 warnings). Your attempt is now permanently flagged for Admin review. Your exam will NOT be terminated — please stay on screen and submit cleanly.')
      : (hi
          ? 'परीक्षा स्क्रीन या ऐप बदलना रिकॉर्ड किया जा रहा है (' + count + '/3 चेतावनी)। 3 से अधिक बार स्क्रीन छोड़ने पर एडमिन को रिपोर्ट किया जाएगा। कैमरा/फ़ाइल पिकर का उपयोग पूरी तरह सुरक्षित है।'
          : 'Leaving the exam screen or switching apps is monitored (Warning ' + count + ' of 3). Exceeding 3 switches flags your attempt for Admin review. Using the camera or file picker for answer sheets never triggers a warning.');

    const msgText = hi ? fallbackMsg : (serverWarning || fallbackMsg);

    const bd = document.createElement('div');
    bd.id = 'gpnProctorModalBackdrop';
    bd.className = 'gpn-proctor-modal-backdrop';
    bd.innerHTML =
      '<div class="gpn-proctor-modal' + (reported ? ' is-reported' : '') + '" role="alertdialog" aria-modal="true">' +
        '<h3 class="gpn-proctor-modal-title">' + svgIco('alert', 'gpn-svg-ico-md') + '<span>' + esc(title) + '</span></h3>' +
        '<p class="gpn-proctor-modal-msg">' + esc(msgText) + '</p>' +
        '<div style="display:flex;justify-content:flex-end">' +
          '<button type="button" class="gpn-btn ' + (reported ? 'gpn-btn-danger' : 'gpn-btn-primary') + ' gpn-btn-sm" id="btnAckProctorModal">' +
            esc(hi ? 'मैं समझ गया — परीक्षा जारी रखें' : 'I Understand — Resume Exam') +
          '</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(bd);
    const ackBtn = bd.querySelector('#btnAckProctorModal');
    if (ackBtn) {
      ackBtn.addEventListener('click', () => removeProctorModal());
      setTimeout(() => { try { ackBtn.focus(); } catch (e) {} }, 40);
    }
  }

  /* ==========================================================================
   * ENTRY POINT — CRISP SCANNABLE EXAM BRIEFING (EN + HI)
   * ========================================================================== */
  async function render(container, user, ctx) {
    clearRoomGuards();
    resetScrollTop();

    ctx = ctx || {};
    const test = ctx.test || {};
    const onExit = typeof ctx.onExit === 'function'
      ? () => { resetScrollTop(); ctx.onExit(); }
      : () => {};
    const tid = test.Test_ID || test.testId;
    const hi = isHindi();

    if (!tid) {
      container.innerHTML =
        '<div class="gpn-card"><div class="gpn-alert gpn-alert-err">' + (hi ? 'परीक्षा विवरण उपलब्ध नहीं है।' : 'Exam details missing.') + '</div>' +
        '<button type="button" class="gpn-btn" id="btnExBack">' + svgIco('back', 'gpn-svg-ico-xs') + '<span>' + (hi ? 'पोर्टल पर वापस जाएँ' : 'Return to Portal') + '</span></button></div>';
      container.querySelector('#btnExBack').addEventListener('click', onExit);
      return;
    }

    async function launchAndHydrate(startData) {
      resetScrollTop();
      container.innerHTML = '<div class="gpn-card">' + loading(hi ? 'सुरक्षित GPN परीक्षा कक्ष खुल रहा है...' : 'Opening secure GPN Exam Room...') + '</div>';
      let paper = null;
      try {
        const pr = await GPN.api('online.tests.getPaper', { attemptId: startData.Attempt_ID || startData.attemptId }, { silentAuthRedirect: true });
        if (pr && pr.ok && pr.data) paper = pr.data;
      } catch (e) {}
      renderActiveExamRoom(container, user, startData, paper, onExit);
    }

    const exStatus = ctx.existingAttempt ? String(ctx.existingAttempt.Status || ctx.existingAttempt.status || '').toUpperCase() : '';
    const isResume = ['ISSUED', 'IN_PROGRESS', 'UNLOCKED'].includes(exStatus);
    if (isResume) {
      container.innerHTML = '<div class="gpn-card">' + loading(hi ? 'आपका सक्रिय परीक्षा सत्र पुनः शुरू हो रहा है...' : 'Resuming your active exam session...') + '</div>';
      const r = await GPN.api('online.tests.start', {
        testId: tid,
        windowId: ctx.windowId || undefined,
        acceptedNoRefundPolicy: true
      });
      if (!r.ok) {
        container.innerHTML =
          '<div class="gpn-card">' +
            '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>' +
            '<button type="button" class="gpn-btn" id="btnExErrBack">' + svgIco('back', 'gpn-svg-ico-xs') + '<span>' + (hi ? 'पोर्टल पर वापस जाएँ' : 'Back to Portal') + '</span></button>' +
          '</div>';
        container.querySelector('#btnExErrBack').addEventListener('click', onExit);
        return;
      }
      toast(hi ? 'सक्रिय परीक्षा सत्र पुनः प्रारंभ हो गया।' : 'Active exam session resumed cleanly.', 'ok');
      return launchAndHydrate(r.data);
    }

    const effPrice = Number(test.Effective_Price ?? test.Price ?? test.price ?? 0);
    const isFree = Boolean(test.isPublicFree || effPrice <= 0);
    const priceLabel = test.Prepaid_Included
      ? (hi ? 'प्रीपेड पैक (₹0)' : 'Prepaid Bundle (₹0)')
      : (isFree ? (hi ? 'निःशुल्क (₹0)' : 'Free (₹0)') : (formatINR(effPrice) + (hi ? ' (वॉलेट से)' : ' (Exam Wallet)')));

    const modeRaw = String(test.Exam_Mode || test.examMode || test.exam_mode || 'CUSTOM_FIELDS').trim().toUpperCase();
    const formatLbl = formatExamModeLabel(modeRaw, hi);
    const maxMarks = test.Total_Marks ?? test.Max_Marks ?? test.maxMarks ?? 20;
    const durMins = test.Duration_Min ?? test.Duration_Mins ?? test.durationMins ?? 45;
    const maxMb = Number(test.maxUploadMb || 6);
    const customInstr = (test.examSettings && test.examSettings.instructions) || '';

    const rulesList = [
      {
        num: '1',
        warn: false,
        title: hi ? 'स्वतः सेव (Auto-Save) सुरक्षित' : 'Continuous Auto-Save',
        desc: hi
          ? 'आपके उत्तर लगातार सेव होते रहते हैं। यदि इंटरनेट बंद हो जाए तो पुनः जुड़कर परीक्षा वहीं से जारी रखें।'
          : 'Answers save automatically while you work. If internet drops, reconnect and resume seamlessly.'
      },
      {
        num: '2',
        warn: false,
        title: hi ? 'स्क्रीन पर बने रहें (3-स्ट्राइक मॉनिटर)' : 'Stay on Exam Screen (3-Strike Monitor)',
        desc: hi
          ? 'ऐप या टैब बदलना रिकॉर्ड होता है (3 चेतावनियाँ, फिर एडमिन समीक्षा हेतु फ़्लैग — परीक्षा बंद नहीं होगी)।'
          : 'Switching apps or tabs is tracked (3 warnings, then flagged for Admin review — exam is never stopped).'
      },
      {
        num: '3',
        warn: false,
        title: hi ? 'कैमरा व PDF अपलोड पूर्णतः सुरक्षित' : 'Camera & PDF Upload Always Safe',
        desc: hi
          ? ('हस्तलिखित उत्तर पुस्तिका के लिए कैमरा या फ़ाइल चुनने पर कोई चेतावनी नहीं आती (सीमा: ' + maxMb + ' MB)।')
          : ('Opening your camera or file picker to upload handwritten sheets never triggers a warning (limit: ' + maxMb + ' MB).')
      },
      {
        num: '4',
        warn: true,
        title: hi ? 'सख्त नो ऑटो-रिफंड नीति' : 'Strict No Auto-Refund Policy',
        desc: hi
          ? 'परीक्षा अनलॉक होते ही टाइमर तुरंत शुरू हो जाएगा। समय समाप्त या छूटे हुए प्रयास का स्वतः रिफंड नहीं होता।'
          : (ctx.policyNotice || 'Once unlocked, your countdown timer starts immediately. Expired, missed, or unused attempts are strictly non-refundable.')
      }
    ];

    container.innerHTML =
      '<div class="gpn-exam-shell">' +
        '<div class="gpn-briefing-card">' +
          '<div class="gpn-briefing-head">' +
            '<div class="gpn-between gpn-gap-sm">' +
              '<div class="gpn-minw-0">' +
                '<div class="gpn-badge gpn-badge-info">' + svgIco('shield', 'gpn-svg-ico-xs') + ' ' + esc(hi ? 'ऑनलाइन परीक्षा निर्देश' : 'ONLINE EXAM BRIEFING') + '</div>' +
                '<h2 class="gpn-briefing-title">' + esc(test.Title || test.title) + '</h2>' +
                '<div class="gpn-muted gpn-text-xs">' + esc(tid) + (test.Class || test.className ? (' · ' + esc(test.Class || test.className)) : '') + '</div>' +
              '</div>' +
              '<button type="button" class="gpn-btn gpn-btn-sm" id="btnBriefBack">' + svgIco('back', 'gpn-svg-ico-xs') + '<span>' + (hi ? 'वापस' : 'Cancel') + '</span></button>' +
            '</div>' +
          '</div>' +

          '<div class="gpn-briefing-meta-grid">' +
            '<div class="gpn-briefing-meta-tile">' +
              '<div class="gpn-briefing-meta-lbl">' + (hi ? 'अधिकतम अंक' : 'Max Marks') + '</div>' +
              '<div class="gpn-briefing-meta-val">' + esc(maxMarks) + '</div>' +
            '</div>' +
            '<div class="gpn-briefing-meta-tile">' +
              '<div class="gpn-briefing-meta-lbl">' + (hi ? 'अवधि' : 'Duration') + '</div>' +
              '<div class="gpn-briefing-meta-val">' + esc(durMins) + ' ' + (hi ? 'मिनट' : 'min') + '</div>' +
            '</div>' +
            '<div class="gpn-briefing-meta-tile">' +
              '<div class="gpn-briefing-meta-lbl">' + (hi ? 'प्रारूप (Format)' : 'Format') + '</div>' +
              '<div class="gpn-briefing-meta-val">' + esc(formatLbl) + '</div>' +
            '</div>' +
            '<div class="gpn-briefing-meta-tile">' +
              '<div class="gpn-briefing-meta-lbl">' + (hi ? 'परीक्षा शुल्क' : 'Exam Fee') + '</div>' +
              '<div class="gpn-briefing-meta-val">' + esc(priceLabel) + '</div>' +
            '</div>' +
          '</div>' +

          '<div class="gpn-briefing-rules">' +
            rulesList.map((r) =>
              '<div class="gpn-briefing-rule' + (r.warn ? ' is-warn' : '') + '">' +
                '<div class="gpn-briefing-rule-num">' + esc(r.num) + '</div>' +
                '<div class="gpn-minw-0">' +
                  '<div class="gpn-briefing-rule-title">' + esc(r.title) + '</div>' +
                  '<div class="gpn-briefing-rule-desc">' + esc(r.desc) + '</div>' +
                '</div>' +
              '</div>'
            ).join('') +
          '</div>' +

          (customInstr
            ? '<div class="gpn-alert gpn-mb"><strong>' + (hi ? 'शिक्षक का विशेष निर्देश:' : 'Teacher Note:') + '</strong> ' + esc(customInstr) + '</div>'
            : '') +

          '<div class="gpn-mb">' + contextualPolicyLinks(['exam-rules', 'refunds']) + '</div>' +

          '<label class="gpn-briefing-consent">' +
            '<input type="checkbox" id="chkAcceptPolicy">' +
            '<span>' + (hi ? 'मैंने सभी परीक्षा नियम पढ़ लिए हैं और सख्त नो ऑटो-रिफंड नीति को स्वीकार करता/करती हूँ।' : 'I have read all exam rules above and accept the strict No Auto-Refund policy.') + '</span>' +
          '</label>' +

          '<div id="startErrBox" class="gpn-hidden gpn-mb"></div>' +

          '<div class="gpn-briefing-cta-row">' +
            '<span class="gpn-muted gpn-text-xs">' + (hi ? 'शुरू करने पर उल्टी गिनती तुरंत चालू होगी' : 'Countdown starts immediately once unlocked') + '</span>' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-lg" id="btnStartNow" disabled>' +
              svgIco('lock', 'gpn-svg-ico-xs') + '<span>' + (hi ? 'परीक्षा शुरू करें और टाइमर चालू करें' : 'Start Exam & Countdown Timer') + '</span>' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    container.querySelector('#btnBriefBack').addEventListener('click', onExit);
    const chk = container.querySelector('#chkAcceptPolicy');
    const startBtn = container.querySelector('#btnStartNow');
    chk.addEventListener('change', () => { startBtn.disabled = !chk.checked; });

    startBtn.addEventListener('click', async () => {
      startBtn.disabled = true;
      startBtn.textContent = hi ? 'परीक्षा शुरू हो रही है...' : 'Starting Exam...';
      const r = await GPN.api('online.tests.start', {
        testId: tid,
        windowId: ctx.windowId || undefined,
        acceptedNoRefundPolicy: true
      });
      if (!r.ok) {
        startBtn.disabled = false;
        startBtn.innerHTML = svgIco('lock', 'gpn-svg-ico-xs') + '<span>' + (hi ? 'परीक्षा शुरू करें और टाइमर चालू करें' : 'Start Exam & Countdown Timer') + '</span>';
        const errEl = container.querySelector('#startErrBox');
        errEl.className = 'gpn-alert gpn-alert-err gpn-mb';
        errEl.textContent = r.error || (hi ? 'परीक्षा शुरू नहीं हो सकी।' : 'Could not start exam.');
        return;
      }
      launchAndHydrate(r.data);
    });
  }

  /* ==========================================================================
   * ACTIVE 3-MODE DISTRACTION-FREE EXAM ROOM (AMBIENT LIGHTING + FULL HI)
   * ========================================================================== */
  function renderActiveExamRoom(el, user, sessionData, paperData, onExit) {
    resetScrollTop();
    const hi = isHindi();
    const p = paperData || {};
    const attemptId = p.attemptId || sessionData.Attempt_ID;
    const testId = p.testId || sessionData.Test_ID;
    const tokenCode = p.tokenCode || sessionData.code || '';
    const title = p.title || sessionData.Test_Title || testId;
    let mode = String(p.examMode || sessionData.Exam_Mode || sessionData.examMode || 'CUSTOM_FIELDS').toUpperCase();
    if (mode === 'EMBEDDED_UPLOAD') mode = 'PDF_BOOK_UPLOAD';

    const settings = (p.examSettings && typeof p.examSettings === 'object') ? p.examSettings : {};
    const tierCfg = getUploadTierConfig(p.maxUploadMb || 6);
    const rawQuestions = Array.isArray(p.questions) ? p.questions : [];
    const questions = settings.shuffleQuestions
      ? seededShuffle(rawQuestions, attemptId + ':q')
      : rawQuestions.slice();

    const isCustomFields = mode === 'CUSTOM_FIELDS';
    const isPdfBook = mode === 'PDF_BOOK_UPLOAD';
    const isGoogleForm = mode === 'GOOGLE_FORM' || mode === 'HYBRID';
    const showCombinedUploader = isPdfBook || mode === 'HYBRID' || (isCustomFields && Boolean(settings.allowCombinedPdfUpload));

    let remainingSec = Number(sessionData.remainingSeconds || 0);
    if (!remainingSec && p.expiresAt && p.serverNow) {
      remainingSec = Math.max(0, Math.floor((new Date(p.expiresAt).getTime() - new Date(p.serverNow).getTime()) / 1000));
    }

    const answers = Object.assign({}, (p.savedAnswers && typeof p.savedAnswers === 'object') ? p.savedAnswers : {});
    const qUploadsMap = {};
    (Array.isArray(p.questionUploads) ? p.questionUploads : []).forEach((u) => {
      qUploadsMap[Number(u.question_no)] = { fileName: u.file_name, fileSize: Number(u.file_size || 0) };
    });

    let uploadedCombinedName = p.answerFileName || sessionData.uploadedFileName || '';
    let uploadedCombinedSize = Number(p.answerFileSize || 0);
    let capturedPages = [];
    let answersDirty = false;
    let autosaveDebounce = null;
    let unfairCount = Number(p.unfairMeansCount || 0);
    let unfairReported = Boolean(p.unfairMeansReported || unfairCount >= 3);
    let lastSwitchMs = 0;

    // Activate Exam Room Guards, Ambient Lighting & Hide Floating Back Button
    window.GPN_EXAM_ACTIVE = true;
    document.body.classList.add('exam-room-active');
    syncAmbientLighting(remainingSec, unfairCount, unfairReported);
    if (GPN.pwa && typeof GPN.pwa.syncUI === 'function') GPN.pwa.syncUI();
    if (window.GPN_NAV && typeof window.GPN_NAV.syncVisibility === 'function') window.GPN_NAV.syncVisibility();

    _beforeUnloadHandler = (e) => {
      e.preventDefault();
      e.returnValue = 'Your Guided Path Noida Online Exam is currently in progress.';
    };
    window.addEventListener('beforeunload', _beforeUnloadHandler);

    _ctxGuardHandler = (e) => {
      if (e.target && e.target.closest('input, textarea')) return;
      e.preventDefault();
    };
    document.addEventListener('contextmenu', _ctxGuardHandler, true);

    _keyGuardHandler = (e) => {
      const k = String(e.key || '').toLowerCase();
      if ((e.ctrlKey || e.metaKey) && (k === 'p' || k === 's' || k === 'c' || k === 'u')) {
        if (e.target && e.target.closest('input, textarea') && k === 'c') return;
        e.preventDefault();
        toast(hi ? 'सक्रिय परीक्षा के दौरान कॉपी और प्रिंट प्रतिबंधित हैं।' : 'Copy & print are disabled during an active exam.', 'warn');
      }
    };
    document.addEventListener('keydown', _keyGuardHandler, true);

    function renderFlagBadgeHtml() {
      if (!(unfairReported || unfairCount >= 3)) return '';
      return '<span class="gpn-exam-flagged-badge" id="exFlagBadge">' +
        svgIco('alert', 'gpn-svg-ico-xs') + ' ' +
        esc(hi ? ('फ़्लैग्ड (' + unfairCount + ')') : ('FLAGGED (' + unfairCount + ')')) +
      '</span>';
    }

    function renderUnfairBannerContent(customText) {
      if (unfairCount <= 0) return '';
      const msg = customText || (unfairReported
        ? (hi
            ? 'एडमिन समीक्षा हेतु फ़्लैग किया गया (' + unfairCount + ' बार स्क्रीन बदली गई)। आप सामान्य रूप से परीक्षा जारी रखकर सबमिट कर सकते हैं।'
            : 'Attempt flagged for Admin review (' + unfairCount + ' screen switches). You may continue and submit your test normally.')
        : (hi
            ? 'चेतावनी ' + unfairCount + ' / 3: ऐप या स्क्रीन बदलना रिकॉर्ड हो रहा है। कृपया परीक्षा स्क्रीन पर बने रहें।'
            : 'Warning ' + unfairCount + ' of 3: Switching apps or leaving the exam screen is tracked. Please stay inside this exam.'));

      return '<span>' + svgIco('alert', 'gpn-svg-ico-xs') + ' ' + esc(msg) + '</span>' +
        (!unfairReported
          ? '<button type="button" class="gpn-btn gpn-btn-xs" id="btnAckWarnBar">' + esc(hi ? 'समझ गया' : 'Acknowledge') + '</button>'
          : '');
    }

    el.innerHTML =
      '<div class="gpn-exam-shell">' +
        '<div class="gpn-exam-topbar">' +
          '<div style="min-width:0;flex:1 1 200px">' +
            '<div style="font-weight:800;font-size:1rem;color:#FFF;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(title) + '</div>' +
            '<div class="gpn-exam-topbar-meta">' +
              '<span>' + esc(user.displayName) + ' (' + esc(user.userId) + ')</span>' +
              '<span>&middot;</span>' +
              '<span id="exAutoSaveLbl" class="gpn-txt-ok">' + (hi ? 'ऑटो-सेव सक्रिय' : 'Auto-save active') + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="gpn-flex gpn-gap-sm" style="align-items:center">' +
            '<span id="exFlagHost">' + renderFlagBadgeHtml() + '</span>' +
            '<div class="gpn-exam-timer' + (remainingSec <= 300 ? ' is-low' : '') + '" id="exTimerBox">' +
              svgIco('clock', 'gpn-svg-ico-xs') +
              '<span id="exTimerVal">' + esc(formatMMSS(remainingSec)) + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="gpn-exam-body-pad">' +
          '<div id="exUnfairBar" class="' + (unfairCount > 0 ? ('gpn-exam-warn-bar' + (unfairReported ? ' is-reported' : '')) : 'gpn-hidden') + '">' +
            renderUnfairBannerContent('') +
          '</div>' +

          '<div id="exExpiredNotice" class="gpn-alert gpn-alert-err gpn-hidden gpn-mb"></div>' +

          /* MODE 2: BOOK-FLIP CANVAS QUESTION PAPER READER */
          (isPdfBook || (p.questionPaperUrl && !isCustomFields)
            ? '<div id="exBookPaperHost"></div>'
            : '') +

          /* MODE 1: INTERACTIVE CUSTOM FIELDS QUESTIONS */
          (isCustomFields
            ? '<div id="exInteractiveWrap">' +
                (questions.length
                  ? questions.map((q, idx) => renderInteractiveQuestionHtml(q, idx, answers, qUploadsMap, attemptId, settings, tierCfg, hi)).join('')
                  : '<div class="gpn-alert gpn-alert-warn">' + (hi ? 'इस परीक्षा में कोई इंटरैक्टिव प्रश्न नहीं मिला।' : 'No interactive questions found on this test.') + '</div>') +
              '</div>'
            : '') +

          /* MODE 3: GOOGLE FORM BACKUP */
          (isGoogleForm && (p.formUrl || sessionData.formUrl)
            ? '<div class="gpn-card gpn-mb">' +
                '<div class="gpn-card-header">' +
                  '<h3 class="gpn-card-title">' + svgIco('link') + '<span>' + (hi ? 'गूगल फॉर्म परीक्षा (बैकअप मोड)' : 'Google Form Exam (Backup Mode)') + '</span></h3>' +
                  '<a class="gpn-btn gpn-btn-primary gpn-btn-sm" href="' + esc(sessionData.formUrl || p.formUrl) + '" target="_blank" rel="noopener noreferrer">' + (hi ? 'परीक्षा फॉर्म खोलें »' : 'Open Exam Form »') + '</a>' +
                '</div>' +
                '<div class="gpn-between gpn-mb" style="padding:8px 11px;border-radius:4px;background:#061224;border:1px solid rgba(56,189,248,0.34)">' +
                  '<span class="gpn-muted" style="font-size:0.82rem">' + (hi ? 'सबमिशन कोड:' : 'Submission Code:') + ' <strong style="color:var(--gpn-cyan-bright);letter-spacing:0.12em">' + esc(tokenCode) + '</strong></span>' +
                  '<button type="button" class="gpn-btn gpn-btn-xs" id="btnCopyCode">' + svgIco('copy', 'gpn-svg-ico-xs') + '<span>' + (hi ? 'कॉपी' : 'Copy') + '</span></button>' +
                '</div>' +
                '<p class="gpn-muted" style="margin:0;font-size:0.82rem">' + (hi ? 'पहले अपना गूगल फॉर्म सबमिट करें, फिर यहाँ लौटकर नीचे <strong>अंतिम परीक्षा सबमिट करें</strong> दबाएँ।' : 'Submit your Google Form first, then return here and tap <strong>Final Submit Exam</strong> below.') + '</p>' +
              '</div>'
            : '') +

          /* COMBINED ANSWER SHEET UPLOADER */
          (showCombinedUploader
            ? '<div class="gpn-card gpn-mb">' +
                '<div class="gpn-card-header">' +
                  '<h3 class="gpn-card-title">' + svgIco('camera') + '<span>' + (hi ? 'उत्तर पुस्तिका अपलोड करें (फ़ोटो या PDF)' : 'Upload Answer Sheet (Photo Pages or PDF)') + '</span></h3>' +
                  '<span class="gpn-txt-info" style="font-size:0.78rem;font-weight:700">' + (hi ? 'सीमा: ' : 'Limit: ') + esc(tierCfg.label) + '</span>' +
                '</div>' +
                '<div class="gpn-muted" style="font-size:0.82rem;margin-bottom:10px">' +
                  (hi
                    ? ('<strong>आसान 3 चरण:</strong> 1) उत्तर पृष्ठों की फ़ोटो लें (अधिकतम ' + esc(tierCfg.maxPages) + ' पृष्ठ) या 1 PDF चुनें &rarr; 2) पृष्ठ क्रम जाँचें &rarr; 3) <strong>संयुक्त PDF बनाएँ व अपलोड करें</strong> दबाएँ।')
                    : ('<strong>Easy 3 Steps:</strong> 1) Take photos of your answer pages (up to ' + esc(tierCfg.maxPages) + ' pages) OR pick 1 PDF &rarr; 2) Check page order &rarr; 3) Tap <strong>Assemble &amp; Upload PDF</strong>.')) +
                '</div>' +

                '<div id="upDoneBanner" class="' + (uploadedCombinedName ? 'gpn-alert gpn-alert-ok gpn-mb' : 'gpn-hidden') + '">' +
                  (uploadedCombinedName
                    ? ((hi ? 'अपलोड की गई उत्तर PDF: ' : 'Uploaded Answer PDF: ') + '<strong>' + esc(uploadedCombinedName) + '</strong> (' + fmtSize(uploadedCombinedSize) + ') — ' + (hi ? 'अंतिम सबमिट के लिए तैयार।' : 'ready for Final Submit.'))
                    : '') +
                '</div>' +

                '<div class="gpn-upload-zone">' +
                  '<div class="gpn-form-row">' +
                    '<div class="gpn-field">' +
                      '<label>' + (hi ? 'विकल्प 1: उत्तर पृष्ठों की फ़ोटो लें / चुनें (बहु-पृष्ठ)' : 'Option 1: Click / Pick Answer Photos (Multi-Page)') + '</label>' +
                      '<input type="file" id="inpCameraPages" accept="image/*" multiple class="gpn-input">' +
                    '</div>' +
                    '<div class="gpn-field">' +
                      '<label>' + (hi ? ('विकल्प 2: सीधे एकल PDF / छवि चुनें (&le; ' + esc(tierCfg.maxMb) + ' MB)') : ('Option 2: Direct Single PDF / Image (&le; ' + esc(tierCfg.maxMb) + ' MB)')) + '</label>' +
                      '<input type="file" id="inpDirectFile" accept="application/pdf,image/jpeg,image/png" class="gpn-input">' +
                    '</div>' +
                  '</div>' +

                  '<div id="stitchStatus" class="gpn-muted gpn-mt-sm" style="font-size:0.81rem"></div>' +
                  '<div id="upProgWrap" class="gpn-hidden">' +
                    '<div class="gpn-upload-progress"><div class="gpn-upload-progress-fill" id="upProgFill"></div></div>' +
                    '<div class="gpn-muted" id="upProgTxt" style="font-size:0.76rem">' + (hi ? 'अपलोड हो रहा है 0%...' : 'Uploading 0%...') + '</div>' +
                  '</div>' +

                  '<div id="pageStripWrap" class="gpn-page-strip"></div>' +

                  '<div class="gpn-flex gpn-mt">' +
                    '<button type="button" class="gpn-btn gpn-btn-primary gpn-hidden" id="btnStitchUpload">' + svgIco('upload', 'gpn-svg-ico-xs') + '<span>' + (hi ? 'संयुक्त PDF बनाएँ व अपलोड करें' : 'Assemble Combined PDF & Upload') + '</span></button>' +
                    '<button type="button" class="gpn-btn gpn-btn-sm gpn-hidden" id="btnClearPages">' + (hi ? 'पृष्ठ हटाएँ' : 'Clear Pages') + '</button>' +
                  '</div>' +
                '</div>' +
              '</div>'
            : '') +

          /* EXPLICIT FINAL SUBMIT BOX */
          '<div class="gpn-card is-spotlight">' +
            '<h3 class="gpn-card-title" style="margin-bottom:8px">' + svgIco('checkCircle') + '<span>' + (hi ? 'परीक्षा समाप्त करें और सबमिट करें' : 'Finish & Submit Exam') + '</span></h3>' +
            '<div class="gpn-field"><label>' + (hi ? 'शिक्षक के लिए वैकल्पिक टिप्पणी' : 'Optional Note for Your Teacher') + '</label><input class="gpn-input" id="exFinalNote" placeholder="' + esc(hi ? 'जैसे: सभी प्रश्न स्पष्ट रूप से हल किए गए हैं' : 'e.g. Attempted all questions cleanly') + '"></div>' +
            '<div class="gpn-flex gpn-mt" style="justify-content:space-between;flex-wrap:wrap">' +
              '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-lg" id="btnFinalSubmit">' + svgIco('check', 'gpn-svg-ico-xs') + '<span>' + (hi ? 'अंतिम परीक्षा सबमिट करें »' : 'Final Submit Exam »') + '</span></button>' +
              '<button type="button" class="gpn-btn gpn-btn-sm" id="btnPauseExit">' + (hi ? 'कक्ष से बाहर निकलें (टाइमर चलता रहेगा)' : 'Exit Room (Timer Keeps Running)') + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    /* 1. Mount Book-Flip Canvas Reader if R2 PDF Paper is configured */
    const bookHost = el.querySelector('#exBookPaperHost');
    if (bookHost) {
      const streamUrl = (GPN.examApi && GPN.examApi.paperUrl)
        ? GPN.examApi.paperUrl(testId)
        : (p.questionPaperUrl || sessionData.questionPaperUrl || '');
      const wmText = user.userId + ' · ' + (user.displayName || 'GPN Student') + ' · ' + GPN.ui.todayISTStr();
      mountBookFlipPaper(bookHost, streamUrl, wmText);
    }

    /* 2. Copy Code Button (Google Form mode) */
    const copyBtn = el.querySelector('#btnCopyCode');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        if (navigator.clipboard) navigator.clipboard.writeText(tokenCode).catch(() => {});
        toast((hi ? 'सबमिशन कोड कॉपी हो गया: ' : 'Submission Code copied: ') + tokenCode, 'ok');
      });
    }

    /* 3. Accurate IST Auto-Save Clock (Zero Timezone Offset Bug) */
    const autoSaveLbl = el.querySelector('#exAutoSaveLbl');
    async function flushAutosave() {
      if (!isCustomFields || !answersDirty) return;
      answersDirty = false;
      if (autoSaveLbl) autoSaveLbl.textContent = hi ? 'सेव हो रहा है...' : 'Saving...';
      const sr = await GPN.api('online.tests.autosave', { attemptId, answers }, { silentAuthRedirect: true });
      if (autoSaveLbl) {
        if (sr && sr.ok) {
          const istStamp = formatIstHHMM(new Date());
          autoSaveLbl.textContent = (hi ? 'ऑटो-सेव · ' : 'Auto-saved · ') + istStamp;
        } else {
          autoSaveLbl.textContent = hi ? 'ऑटो-सेव पुनः प्रयास होगा' : 'Will retry auto-save';
        }
      }
      if (!sr || !sr.ok) answersDirty = true;
    }

    function markDirty() {
      answersDirty = true;
      if (autosaveDebounce) clearTimeout(autosaveDebounce);
      autosaveDebounce = setTimeout(flushAutosave, 2500);
    }

    if (isCustomFields) {
      _autosaveInterval = setInterval(flushAutosave, 15000);
      wireInteractiveInputs(el, attemptId, answers, tierCfg, markDirty, hi);
    }

    /* 4. Persistent Proctoring Warning Banner/Modal + Permanent Red Flagged Header Badge */
    const unfairBar = el.querySelector('#exUnfairBar');
    const flagHost = el.querySelector('#exFlagHost');

    function wireWarnBarAck() {
      const ackBtn = unfairBar && unfairBar.querySelector('#btnAckWarnBar');
      if (ackBtn) {
        ackBtn.addEventListener('click', () => {
          if (!unfairReported) unfairBar.classList.add('gpn-hidden');
        });
      }
    }
    wireWarnBarAck();

    async function recordAppSwitch(eventType) {
      if (!window.GPN_EXAM_ACTIVE || !document.contains(el)) return;
      const now = Date.now();
      if (now < _pickerGraceUntil) return;
      if (now - lastSwitchMs < 2000) return;
      lastSwitchMs = now;

      const rr = await GPN.api('online.tests.logUnfairMeans', { attemptId, eventType }, { silentAuthRedirect: true });
      if (rr && rr.ok && rr.data && !rr.data.ignored) {
        unfairCount = Number(rr.data.count || (unfairCount + 1));
        unfairReported = Boolean(rr.data.reported || unfairCount >= 3);

        if (flagHost) flagHost.innerHTML = renderFlagBadgeHtml();
        if (unfairBar) {
          unfairBar.className = 'gpn-exam-warn-bar' + (unfairReported ? ' is-reported' : '');
          unfairBar.innerHTML = renderUnfairBannerContent(hi ? '' : (rr.data.warning || ''));
          wireWarnBarAck();
        }
        syncAmbientLighting(remainingSec, unfairCount, unfairReported);
        showPersistentProctorModal(unfairCount, unfairReported, rr.data.warning || '');
      }
    }

    _visHandler = () => {
      const stage = el.querySelector('#bkStage');
      if (document.hidden) {
        if (stage) stage.classList.add('is-blurred');
        recordAppSwitch('TAB_OR_APP_SWITCH');
      } else {
        if (stage) stage.classList.remove('is-blurred');
        if (_pickerGraceUntil > Date.now()) {
          _pickerGraceUntil = Date.now() + 2500;
        }
      }
    };
    _blurHandler = () => {
      const stage = el.querySelector('#bkStage');
      if (stage) stage.classList.add('is-blurred');
    };
    _focusHandler = () => {
      const stage = el.querySelector('#bkStage');
      if (stage) stage.classList.remove('is-blurred');
    };
    document.addEventListener('visibilitychange', _visHandler);
    window.addEventListener('blur', _blurHandler);
    window.addEventListener('focus', _focusHandler);

    /* 5. Server-Synced Live Countdown Timer + Ambient Edge Lighting Transitions */
    const timerVal = el.querySelector('#exTimerVal');
    const timerBox = el.querySelector('#exTimerBox');

    async function doFinalSubmit(autoTriggered) {
      if (autosaveDebounce) clearTimeout(autosaveDebounce);
      const btn = el.querySelector('#btnFinalSubmit');
      if (btn) {
        btn.disabled = true;
        btn.textContent = autoTriggered
          ? (hi ? 'समय समाप्त — सबमिट हो रहा है...' : 'Time Up — Submitting...')
          : (hi ? 'परीक्षा सबमिट हो रही है...' : 'Submitting Exam...');
      }

      const r = await GPN.api('online.tests.finalSubmit', {
        attemptId,
        answers: isCustomFields ? answers : undefined,
        studentNotes: (el.querySelector('#exFinalNote') && el.querySelector('#exFinalNote').value.trim()) || ''
      });
      if (!r.ok) {
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = svgIco('check', 'gpn-svg-ico-xs') + '<span>' + (hi ? 'अंतिम परीक्षा सबमिट करें »' : 'Final Submit Exam »') + '</span>';
        }
        toast(r.error || (hi ? 'सबमिशन विफल रहा। कृपया पुनः प्रयास करें।' : 'Submission failed. Please retry.'), 'err');
        return;
      }

      clearRoomGuards();
      resetScrollTop();
      const res = r.data || {};
      const showScore = Boolean(res.showScoreNow && res.score);
      const isPending = Boolean(res.pendingEvaluation);

      el.innerHTML =
        '<div class="gpn-card is-spotlight" style="max-width:580px;margin:22px auto;text-align:center">' +
          '<div style="color:var(--gpn-ok);display:flex;justify-content:center;margin-bottom:8px">' +
            '<svg viewBox="0 0 24 24" width="46" height="46" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + SVG_PATHS.checkCircle + '</svg>' +
          '</div>' +
          '<h2 style="color:var(--gpn-cyan-bright);margin:6px 0">' + (hi ? 'परीक्षा सफलतापूर्वक सबमिट हो गई!' : 'Exam Submitted Successfully!') + '</h2>' +
          (showScore
            ? '<div class="gpn-act-summary" style="margin:14px 0;text-align:center">' +
                '<div class="gpn-muted" style="font-size:0.8rem">' + (hi ? 'त्वरित ऑटो-जाँचे गए अंतिम अंक' : 'Instant Auto-Checked Final Score') + '</div>' +
                '<div style="font-size:1.75rem;font-weight:800;color:var(--gpn-gold);margin:4px 0">' + esc(res.score.marksObtained) + ' / ' + esc(res.score.maxMarks) + '</div>' +
                '<div class="gpn-txt-ok" style="font-weight:700">' + esc(res.score.percentage) + '%</div>' +
              '</div>'
            : '<div class="gpn-alert gpn-mt" style="text-align:left">' +
                (isPending
                  ? (hi
                      ? '<strong>शिक्षक मूल्यांकन लंबित है:</strong> आपके उत्तर सुरक्षित रूप से सबमिट हो गए हैं। गाइडेड पाथ नोएडा के शिक्षक द्वारा जाँच पूर्ण होते ही आपके डैशबोर्ड व रिपोर्ट कार्ड में अंतिम अंक दिखाई देंगे।'
                      : '<strong>Waiting for Teacher Evaluation:</strong> Your answers have been safely submitted. Final total marks will appear on your Dashboard and Report Card once Guided Path Noida faculty completes checking.')
                  : esc(res.message || (hi ? 'आपका सबमिशन सुरक्षित रूप से दर्ज हो गया है।' : 'Your submission is recorded cleanly.'))) +
              '</div>') +
          '<p class="gpn-muted" style="font-size:0.82rem">' + (hi ? 'प्रयास ID: ' : 'Attempt ID: ') + '<strong>' + esc(attemptId) + '</strong></p>' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-mt" id="btnDoneExit">' + svgIco('back', 'gpn-svg-ico-xs') + '<span>' + (hi ? 'छात्र पोर्टल पर वापस जाएँ' : 'Return to Student Portal') + '</span></button>' +
        '</div>';
      el.querySelector('#btnDoneExit').addEventListener('click', onExit);
    }

    _timerInterval = setInterval(() => {
      if (!document.contains(el)) { clearRoomGuards(); return; }
      remainingSec = Math.max(0, remainingSec - 1);
      if (timerVal) timerVal.textContent = formatMMSS(remainingSec);
      if (timerBox) timerBox.classList.toggle('is-low', remainingSec <= 300);
      syncAmbientLighting(remainingSec, unfairCount, unfairReported);

      if (remainingSec <= 0) {
        clearInterval(_timerInterval);
        _timerInterval = null;
        if (isCustomFields) {
          toast(hi ? 'समय समाप्त! आपके सेव किए गए उत्तर ऑटो-सबमिट हो रहे हैं...' : 'Time is up! Auto-submitting your saved answers...', 'warn');
          doFinalSubmit(true);
        } else {
          const box = el.querySelector('#exExpiredNotice');
          if (box) {
            box.className = 'gpn-alert gpn-alert-err gpn-mb';
            box.textContent = hi
              ? 'परीक्षा टाइमर 00:00 पर पहुँच गया है। कृपया तुरंत सबमिट करें।'
              : 'Exam timer reached 00:00. Please submit immediately within the network grace window.';
          }
          toast(hi ? 'परीक्षा टाइमर 00:00 पर पहुँच गया है।' : 'Exam timer reached 00:00.', 'warn');
        }
      }
    }, 1000);

    _syncInterval = setInterval(async () => {
      if (!document.contains(el)) { clearRoomGuards(); return; }
      const vr = await GPN.api('online.tests.validateToken', { attemptId }, { silentAuthRedirect: true });
      if (vr && vr.ok && vr.data) {
        remainingSec = Number(vr.data.remainingSeconds || 0);
      }
    }, 60000);

    /* 6. Combined Answer Sheet Uploader (Multi-Photo Stitcher + Direct PDF Binary Streaming) */
    if (showCombinedUploader) {
      const stripWrap = el.querySelector('#pageStripWrap');
      const statusEl = el.querySelector('#stitchStatus');
      const stitchBtn = el.querySelector('#btnStitchUpload');
      const clearBtn = el.querySelector('#btnClearPages');
      const doneBanner = el.querySelector('#upDoneBanner');
      const progWrap = el.querySelector('#upProgWrap');
      const progFill = el.querySelector('#upProgFill');
      const progTxt = el.querySelector('#upProgTxt');
      const camInp = el.querySelector('#inpCameraPages');
      const dirInp = el.querySelector('#inpDirectFile');

      [camInp, dirInp].forEach((inp) => {
        if (!inp) return;
        inp.addEventListener('click', () => pauseProctorForPicker(60000));
        inp.addEventListener('focus', () => pauseProctorForPicker(60000));
      });

      function setProg(pct, label) {
        progWrap.classList.remove('gpn-hidden');
        progFill.style.width = Math.min(100, Math.max(0, pct)) + '%';
        progTxt.textContent = label || ((hi ? 'अपलोड हो रहा है ' : 'Uploading ') + pct + '%...');
      }
      function hideProg() {
        progWrap.classList.add('gpn-hidden');
        progFill.style.width = '0%';
      }

      function drawPageStrip() {
        const totalBytes = capturedPages.reduce((s, pg) => s + pg.bytes.length, 0);
        stitchBtn.classList.toggle('gpn-hidden', capturedPages.length === 0);
        clearBtn.classList.toggle('gpn-hidden', capturedPages.length === 0);
        statusEl.innerHTML = capturedPages.length
          ? '<strong>' + capturedPages.length + ' / ' + tierCfg.maxPages + '</strong> ' + (hi ? 'पृष्ठ तैयार · अनुमानित PDF: ' : 'page(s) ready &middot; Estimated PDF: ') + '<strong>' + fmtSize(totalBytes) + '</strong> (' + (hi ? 'सीमा: ' : 'Limit: ') + tierCfg.maxMb + ' MB)'
          : '';

        stripWrap.innerHTML = capturedPages.map((pg, idx) =>
          '<div class="gpn-page-thumb">' +
            '<img src="' + pg.thumbUrl + '" alt="Page ' + (idx + 1) + '">' +
            '<div style="font-size:0.72rem;font-weight:700;margin-top:3px">' + (hi ? 'पृष्ठ ' : 'Pg ') + (idx + 1) + ' (' + Math.round(pg.bytes.length / 1024) + ' KB)</div>' +
            '<div class="gpn-page-thumb-bar">' +
              '<button type="button" class="gpn-btn pgUp" data-i="' + idx + '"' + (idx === 0 ? ' disabled' : '') + '>&larr;</button>' +
              '<button type="button" class="gpn-btn pgDn" data-i="' + idx + '"' + (idx === capturedPages.length - 1 ? ' disabled' : '') + '>&rarr;</button>' +
              '<button type="button" class="gpn-btn gpn-btn-danger pgRm" data-i="' + idx + '">X</button>' +
            '</div>' +
          '</div>'
        ).join('');

        stripWrap.querySelectorAll('.pgUp').forEach((b) => b.addEventListener('click', () => {
          const i = Number(b.dataset.i);
          if (i > 0) { const tmp = capturedPages[i - 1]; capturedPages[i - 1] = capturedPages[i]; capturedPages[i] = tmp; drawPageStrip(); }
        }));
        stripWrap.querySelectorAll('.pgDn').forEach((b) => b.addEventListener('click', () => {
          const i = Number(b.dataset.i);
          if (i < capturedPages.length - 1) { const tmp = capturedPages[i + 1]; capturedPages[i + 1] = capturedPages[i]; capturedPages[i] = tmp; drawPageStrip(); }
        }));
        stripWrap.querySelectorAll('.pgRm').forEach((b) => b.addEventListener('click', () => {
          capturedPages.splice(Number(b.dataset.i), 1);
          drawPageStrip();
        }));
      }

      camInp.addEventListener('change', async (e) => {
        pauseProctorForPicker(4000);
        const files = Array.from(e.target.files || []);
        e.target.value = '';
        if (!files.length) return;
        for (let i = 0; i < files.length; i++) {
          if (capturedPages.length >= tierCfg.maxPages) {
            toast(hi ? ('अधिकतम ' + tierCfg.maxPages + ' पृष्ठ अनुमत हैं।') : ('Maximum ' + tierCfg.maxPages + ' pages allowed for this exam.'), 'warn');
            break;
          }
          statusEl.textContent = (hi ? 'फ़ोटो संपीड़ित हो रही है ' : 'Compressing photo ') + (i + 1) + ' / ' + files.length + '...';
          try {
            const compressed = await compressSinglePhotoToJpeg(files[i], tierCfg);
            capturedPages.push(compressed);
          } catch (err) {
            toast(err.message || (hi ? 'अपठनीय फ़ोटो छोड़ी गई।' : 'Skipped unreadable photo.'), 'err');
          }
        }
        drawPageStrip();
      });

      clearBtn.addEventListener('click', () => { capturedPages = []; drawPageStrip(); });

      stitchBtn.addEventListener('click', async () => {
        if (!capturedPages.length) return;
        stitchBtn.disabled = true;
        stitchBtn.textContent = hi ? 'संयुक्त PDF बन रही है...' : 'Assembling Combined PDF...';
        try {
          const pdfBytes = stitchJpegsToPdfBytes(capturedPages);
          if (pdfBytes.length > tierCfg.maxBytes) {
            stitchBtn.disabled = false;
            stitchBtn.innerHTML = svgIco('upload', 'gpn-svg-ico-xs') + '<span>' + (hi ? 'संयुक्त PDF बनाएँ व अपलोड करें' : 'Assemble Combined PDF & Upload') + '</span>';
            toast((hi ? 'PDF का आकार ' : 'Combined PDF is ') + fmtSize(pdfBytes.length) + ' (' + (hi ? 'सीमा ' : 'limit ') + tierCfg.maxMb + ' MB).', 'err');
            return;
          }
          const pdfBlob = new Blob([pdfBytes], { type: 'application/pdf' });
          const fname = user.userId + '_' + testId + '_' + capturedPages.length + 'pages.pdf';
          setProg(5, (hi ? 'PDF अपलोड हो रही है ' : 'Uploading ') + fmtSize(pdfBytes.length) + '...');
          const ur = await GPN.examApi.uploadBinary(pdfBlob, {
            attemptId,
            fileName: fname,
            onProgress: (pct) => setProg(pct, (hi ? 'PDF अपलोड हो रही है — ' : 'Uploading PDF — ') + pct + '%')
          });
          hideProg();
          stitchBtn.disabled = false;
          stitchBtn.innerHTML = svgIco('upload', 'gpn-svg-ico-xs') + '<span>' + (hi ? 'संयुक्त PDF बनाएँ व अपलोड करें' : 'Assemble Combined PDF & Upload') + '</span>';
          if (!ur || !ur.ok) {
            toast((ur && ur.error) || (hi ? 'अपलोड विफल — कृपया पुनः प्रयास करें।' : 'Upload failed — please tap Assemble & Upload to retry.'), 'err');
            return;
          }
          uploadedCombinedName = (ur.data && ur.data.fileName) || fname;
          uploadedCombinedSize = (ur.data && ur.data.fileSize) || pdfBytes.length;
          doneBanner.className = 'gpn-alert gpn-alert-ok gpn-mb';
          doneBanner.innerHTML = (hi ? 'संयुक्त PDF अपलोड हो गई: ' : 'Combined PDF Uploaded: ') + '<strong>' + esc(uploadedCombinedName) + '</strong> (' + fmtSize(uploadedCombinedSize) + '). ' + (hi ? 'तैयार होने पर नीचे <strong>अंतिम परीक्षा सबमिट करें</strong> दबाएँ।' : 'Tap <strong>Final Submit Exam</strong> below when ready.');
          toast(hi ? 'उत्तर पुस्तिका PDF सफलतापूर्वक अपलोड हो गई!' : 'Combined answer PDF uploaded cleanly!', 'ok');
        } catch (err) {
          hideProg();
          stitchBtn.disabled = false;
          stitchBtn.innerHTML = svgIco('upload', 'gpn-svg-ico-xs') + '<span>' + (hi ? 'संयुक्त PDF बनाएँ व अपलोड करें' : 'Assemble Combined PDF & Upload') + '</span>';
          toast(err.message || (hi ? 'PDF निर्माण विफल रहा।' : 'PDF assembly failed.'), 'err');
        }
      });

      dirInp.addEventListener('change', async (e) => {
        pauseProctorForPicker(4000);
        const file = e.target.files && e.target.files[0];
        e.target.value = '';
        if (!file) return;
        if (file.size > tierCfg.maxBytes) {
          toast((hi ? 'फ़ाइल का आकार ' : 'File is ') + fmtSize(file.size) + ' — ' + (hi ? ('अधिकतम सीमा ' + tierCfg.maxMb + ' MB से अधिक है।') : ('exceeds this exam\'s ' + tierCfg.maxMb + ' MB limit.')), 'err');
          return;
        }
        setProg(5, (hi ? 'अपलोड हो रहा है ' : 'Uploading ') + file.name + '...');
        const ur = await GPN.examApi.uploadBinary(file, {
          attemptId,
          fileName: file.name,
          onProgress: (pct) => setProg(pct, (hi ? 'अपलोड हो रहा है ' : 'Uploading ') + file.name + ' — ' + pct + '%')
        });
        hideProg();
        if (!ur || !ur.ok) {
          toast((ur && ur.error) || (hi ? 'अपलोड विफल रहा। पुनः प्रयास करें।' : 'Upload failed. Please retry.'), 'err');
          return;
        }
        uploadedCombinedName = (ur.data && ur.data.fileName) || file.name;
        uploadedCombinedSize = (ur.data && ur.data.fileSize) || file.size;
        doneBanner.className = 'gpn-alert gpn-alert-ok gpn-mb';
        doneBanner.innerHTML = (hi ? 'उत्तर पुस्तिका अपलोड हो गई: ' : 'Uploaded Answer Sheet: ') + '<strong>' + esc(uploadedCombinedName) + '</strong> (' + fmtSize(uploadedCombinedSize) + ').';
        toast(hi ? 'उत्तर पुस्तिका सफलतापूर्वक अपलोड हो गई!' : 'Answer sheet uploaded cleanly!', 'ok');
      });
    }

    /* 7. Final Submit & Pause Exit Buttons */
    el.querySelector('#btnFinalSubmit').addEventListener('click', async () => {
      if (isPdfBook && !uploadedCombinedName) {
        toast(hi ? 'कृपया अंतिम सबमिट से पहले अपनी उत्तर पुस्तिका PDF या फ़ोटो अपलोड करें।' : 'Please upload your stitched answer PDF or photo sheet before clicking Final Submit.', 'warn');
        return;
      }
      pauseProctorForPicker(5000);
      const ok = await confirmDialog(
        hi ? 'अंतिम परीक्षा सबमिशन की पुष्टि करें?' : 'Confirm Final Exam Submission?',
        hi ? 'सबमिट करने के बाद आप इस प्रयास के उत्तर बदल या पुनः अपलोड नहीं कर सकेंगे।' : 'Once submitted, you cannot edit or re-upload answers for this attempt.',
        { okText: hi ? 'हाँ, अंतिम सबमिट करें' : 'Yes, Final Submit' }
      );
      if (!ok) return;
      await doFinalSubmit(false);
    });

    el.querySelector('#btnPauseExit').addEventListener('click', async () => {
      pauseProctorForPicker(5000);
      const ok = await confirmDialog(
        hi ? 'परीक्षा कक्ष से बाहर निकलें?' : 'Leave Exam Room?',
        hi ? 'सर्वर पर आपका उल्टी गिनती टाइमर चलता रहेगा। समय समाप्त होने से पहले आप वापस आ सकते हैं।' : 'Your countdown timer will keep running on the server. You can resume before expiry.'
      );
      if (!ok) return;
      if (isCustomFields && answersDirty) await flushAutosave();
      clearRoomGuards();
      onExit();
    });
  }

  /* ==========================================================================
   * INTERACTIVE CUSTOM FIELDS RENDERER & INPUT WIRING
   * ========================================================================== */
  function renderInteractiveQuestionHtml(q, idx, answers, qUploadsMap, attemptId, settings, tierCfg, hi) {
    const qKey = String(q.qNo);
    const saved = answers[qKey];
    const type = String(q.type || 'MCQ').toUpperCase();
    let opts = Array.isArray(q.options) ? q.options.slice() : [];
    if (type === 'TF' && !opts.length) opts = ['True', 'False'];
    if (settings.shuffleOptions && (type === 'MCQ' || type === 'CHECKBOX') && opts.length > 1) {
      opts = seededShuffle(opts, attemptId + ':opt:' + qKey);
    }

    let controlHtml = '';
    if (type === 'MCQ' || type === 'TF') {
      controlHtml =
        '<div class="gpn-exam-opts">' +
          opts.map((opt) => {
            const checked = String(saved || '') === opt;
            return (
              '<label class="gpn-exam-opt' + (checked ? ' is-selected' : '') + '">' +
                '<input type="radio" name="gpn_q_' + esc(qKey) + '" class="exRadioInp" data-q="' + esc(qKey) + '" value="' + esc(opt) + '"' + (checked ? ' checked' : '') + '>' +
                '<span>' + esc(opt) + '</span>' +
              '</label>'
            );
          }).join('') +
        '</div>';
    } else if (type === 'CHECKBOX') {
      const selArr = Array.isArray(saved) ? saved.map(String) : [];
      controlHtml =
        '<div class="gpn-exam-opts">' +
          opts.map((opt) => {
            const checked = selArr.includes(opt);
            return (
              '<label class="gpn-exam-opt' + (checked ? ' is-selected' : '') + '">' +
                '<input type="checkbox" class="exChkInp" data-q="' + esc(qKey) + '" value="' + esc(opt) + '"' + (checked ? ' checked' : '') + '>' +
                '<span>' + esc(opt) + '</span>' +
              '</label>'
            );
          }).join('') +
        '</div>';
    } else if (type === 'ONE_WORD') {
      controlHtml =
        '<input class="gpn-input exTextInp" data-q="' + esc(qKey) + '" value="' + esc(saved || '') + '" placeholder="' + esc(hi ? 'अपना संक्षिप्त उत्तर यहाँ लिखें' : 'Type your short answer here') + '">';
    } else if (type === 'UPLOAD') {
      const existing = qUploadsMap[Number(q.qNo)];
      controlHtml =
        '<div class="gpn-upload-zone" data-qup-wrap="' + esc(qKey) + '">' +
          '<div class="gpn-muted" style="font-size:0.79rem;margin-bottom:6px">' + (hi ? ('अपने हस्तलिखित उत्तर की फ़ोटो या PDF संलग्न करें (&le; ' + esc(tierCfg.maxMb) + ' MB):') : ('Attach photo or PDF of your handwritten solution (&le; ' + esc(tierCfg.maxMb) + ' MB):')) + '</div>' +
          '<input type="file" class="gpn-input exQUploadInp" data-q="' + esc(qKey) + '" accept="application/pdf,image/jpeg,image/png">' +
          '<div class="exQUploadStatus gpn-mt-sm" style="font-size:0.8rem">' +
            (existing ? ('<span class="gpn-txt-ok">' + (hi ? 'संलग्न: ' : 'Attached: ') + '<strong>' + esc(existing.fileName) + '</strong> (' + fmtSize(existing.fileSize) + ')</span>') : '') +
          '</div>' +
        '</div>';
    } else {
      controlHtml =
        '<textarea class="gpn-textarea exTextInp" rows="4" data-q="' + esc(qKey) + '" placeholder="' + esc(hi ? 'अपना उत्तर यहाँ स्पष्ट रूप से लिखें...' : 'Write your answer clearly here...') + '">' + esc(saved || '') + '</textarea>';
    }

    return (
      '<div class="gpn-exam-qcard">' +
        '<div class="gpn-exam-qhead">' +
          '<span class="gpn-txt-info" style="font-weight:800;font-size:0.8rem">' + (hi ? 'प्रश्न ' : 'Question ') + (idx + 1) + ' &middot; ' + esc(humanLabel(type)) + '</span>' +
          '<span class="gpn-txt-gold" style="font-weight:700;font-size:0.8rem">' + esc(q.marks) + ' ' + (hi ? 'अंक' : ('Mark' + (Number(q.marks) === 1 ? '' : 's'))) + '</span>' +
        '</div>' +
        '<div class="gpn-exam-qtext">' + esc(q.text) + '</div>' +
        (q.diagramUrl ? '<img class="gpn-exam-qimg" src="' + esc(q.diagramUrl) + '" alt="Question Diagram">' : '') +
        controlHtml +
      '</div>'
    );
  }

  function wireInteractiveInputs(el, attemptId, answers, tierCfg, markDirty, hi) {
    el.querySelectorAll('.exRadioInp').forEach((inp) => {
      inp.addEventListener('change', () => {
        const qk = inp.dataset.q;
        answers[qk] = inp.value;
        const card = inp.closest('.gpn-exam-qcard');
        if (card) {
          card.querySelectorAll('.gpn-exam-opt').forEach((lbl) => lbl.classList.remove('is-selected'));
          const myLbl = inp.closest('.gpn-exam-opt');
          if (myLbl) myLbl.classList.add('is-selected');
        }
        markDirty();
      });
    });

    el.querySelectorAll('.exChkInp').forEach((inp) => {
      inp.addEventListener('change', () => {
        const qk = inp.dataset.q;
        const card = inp.closest('.gpn-exam-qcard');
        const picked = [];
        if (card) {
          card.querySelectorAll('.exChkInp').forEach((cb) => {
            const lbl = cb.closest('.gpn-exam-opt');
            if (lbl) lbl.classList.toggle('is-selected', cb.checked);
            if (cb.checked) picked.push(cb.value);
          });
        }
        answers[qk] = picked;
        markDirty();
      });
    });

    el.querySelectorAll('.exTextInp').forEach((inp) => {
      inp.addEventListener('input', () => {
        answers[inp.dataset.q] = inp.value;
        markDirty();
      });
    });

    el.querySelectorAll('.exQUploadInp').forEach((inp) => {
      inp.addEventListener('click', () => pauseProctorForPicker(60000));
      inp.addEventListener('focus', () => pauseProctorForPicker(60000));
      inp.addEventListener('change', async (e) => {
        pauseProctorForPicker(4000);
        const file = e.target.files && e.target.files[0];
        e.target.value = '';
        if (!file) return;
        const qk = inp.dataset.q;
        const wrap = inp.closest('[data-qup-wrap]');
        const stEl = wrap && wrap.querySelector('.exQUploadStatus');
        if (file.size > tierCfg.maxBytes) {
          toast((hi ? 'फ़ाइल का आकार अधिकतम सीमा ' : 'File exceeds ') + tierCfg.maxMb + (hi ? ' MB से अधिक है।' : ' MB limit.'), 'err');
          return;
        }
        if (stEl) stEl.textContent = (hi ? 'अपलोड हो रहा है ' : 'Uploading ') + file.name + '...';
        const ur = await GPN.examApi.uploadBinary(file, {
          attemptId,
          questionNo: Number(qk),
          fileName: file.name,
          onProgress: (pct) => { if (stEl) stEl.textContent = (hi ? 'अपलोड हो रहा है ' : 'Uploading ') + file.name + ' — ' + pct + '%'; }
        });
        if (ur && ur.ok) {
          answers[qk] = '[Uploaded: ' + ((ur.data && ur.data.fileName) || file.name) + ']';
          if (stEl) stEl.innerHTML = '<span class="gpn-txt-ok">' + (hi ? 'संलग्न: ' : 'Attached: ') + '<strong>' + esc((ur.data && ur.data.fileName) || file.name) + '</strong> (' + fmtSize((ur.data && ur.data.fileSize) || file.size) + ')</span>';
          markDirty();
          toast((hi ? 'प्रश्न ' + qk + ' के लिए अपलोड हो गया!' : 'Uploaded for Question ' + qk + '!'), 'ok');
        } else {
          if (stEl) stEl.innerHTML = '<span class="gpn-txt-err">' + (hi ? 'अपलोड विफल — पुनः प्रयास करें।' : 'Upload failed — please retry.') + '</span>';
          toast((ur && ur.error) || (hi ? 'अपलोड विफल रहा।' : 'Upload failed.'), 'err');
        }
      });
    });
  }

  window.GPN_MODULES = window.GPN_MODULES || {};
  window.GPN_MODULES['portal-exam'] = { render };
})();
