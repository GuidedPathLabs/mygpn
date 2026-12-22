/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.5.15 — Step F Exam Room)
 * File: gpn-hub/modules/mod-portal-exam.js
 * Module: portal-exam
 * Dedicated Distraction-Free Embedded Online Exam Room:
 * - Mandatory NO AUTO-REFUND Policy Gate (PREPAID_BUNDLE 0-INR aware)
 * - 6-Char Submission Code (attempt.Token) + 0.1ms Auto-Prefilled Google Form
 * - Live Server-Synced Countdown Timer (60s sync) + Tab Close Blocker
 * - Sequential 1-Photo-at-a-Time Single-Canvas Compressor (max 15 pages, 1400px, q=0.72)
 *   + Page Preview/Reorder/Delete + Pure-JS PDF 1.4 /DCTDecode Stitcher (<= 6 MB cap)
 * - Secure GPN Server Upload (online.tests.uploadAnswer) + Explicit Final Submit
 * - Option A 2px-stroke inline SVGs, 4px brick UI, zero generic emojis or diagonal arrows
 * ============================================================================ */

(function () {
  'use strict';

  const {
    esc, formatINR, statusBadge, contextualPolicyLinks, toast,
    confirm: confirmDialog, loading
  } = GPN.ui;

  const MAX_PAGES = 15;
  const MAX_EDGE_PX = 1400;
  const JPEG_QUALITY = 0.72;
  const MAX_PDF_BYTES = 6 * 1024 * 1024; // 6 MB strict pre-upload cap

  /* Option A: Crisp 2px-Stroke Inline Vector Icons */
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
    back: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>'
  };

  function svgIco(name, cls) {
    const p = SVG_PATHS[name] || SVG_PATHS.edit;
    return '<svg class="gpn-svg-ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }

  let _timerInterval = null;
  let _syncInterval = null;
  let _beforeUnloadHandler = null;

  function clearRoomGuards() {
    if (_timerInterval) { clearInterval(_timerInterval); _timerInterval = null; }
    if (_syncInterval) { clearInterval(_syncInterval); _syncInterval = null; }
    if (_beforeUnloadHandler) {
      window.removeEventListener('beforeunload', _beforeUnloadHandler);
      _beforeUnloadHandler = null;
    }
    window.GPN_EXAM_ACTIVE = false;
  }

  function formatMMSS(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return h > 0 ? (pad(h) + ':' + pad(m) + ':' + pad(r)) : (pad(m) + ':' + pad(r));
  }

  /* ==========================================================================
   * SEQUENTIAL 1-PHOTO-AT-A-TIME COMPRESSION (Single Reused Canvas — Zero OOM)
   * ========================================================================== */
  let _sharedCanvas = null;
  function getSharedCanvas() {
    if (!_sharedCanvas) _sharedCanvas = document.createElement('canvas');
    return _sharedCanvas;
  }

  function compressSinglePhotoToJpeg(file) {
    return new Promise((resolve, reject) => {
      const objUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          const longest = Math.max(w, h);
          if (longest > MAX_EDGE_PX) {
            const scale = MAX_EDGE_PX / longest;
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

          const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
          const b64 = dataUrl.split(',')[1];
          const bin = atob(b64);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);

          // Lightweight thumbnail for preview strip
          const tw = 110;
          const th = Math.max(60, Math.round((h / w) * tw));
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
    const offsets = [0]; // Object 0 = free

    function pushBytes(arr) {
      chunks.push(arr);
      offset += arr.length;
    }
    function pushStr(str) { pushBytes(enc(str)); }

    pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

    // Object numbering:
    // 1 = Catalog, 2 = Pages
    // Per page i (0..N-1):
    //   imgObj  = 3 + i*3
    //   contObj = 4 + i*3
    //   pageObj = 5 + i*3
    const N = pages.length;
    const pageObjNums = [];
    for (let i = 0; i < N; i++) pageObjNums.push(5 + i * 3);

    // Obj 1: Catalog
    offsets[1] = offset;
    pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    // Obj 2: Pages
    offsets[2] = offset;
    pushStr('2 0 obj\n<< /Type /Pages /Count ' + N + ' /Kids [' + pageObjNums.map((n) => n + ' 0 R').join(' ') + '] >>\nendobj\n');

    // A4 points: 595.28 x 841.89
    const A4_W = 595.28, A4_H = 841.89;

    for (let i = 0; i < N; i++) {
      const pg = pages[i];
      const imgNum = 3 + i * 3;
      const contNum = 4 + i * 3;
      const pageNum = 5 + i * 3;

      // Fit image proportionally inside A4 with clean margin
      const landscape = pg.width > pg.height;
      const pw = landscape ? A4_H : A4_W;
      const ph = landscape ? A4_W : A4_H;
      const margin = 12;
      const scale = Math.min((pw - margin * 2) / pg.width, (ph - margin * 2) / pg.height);
      const dw = (pg.width * scale).toFixed(2);
      const dh = (pg.height * scale).toFixed(2);
      const dx = ((pw - Number(dw)) / 2).toFixed(2);
      const dy = ((ph - Number(dh)) / 2).toFixed(2);

      // Image XObject
      offsets[imgNum] = offset;
      pushStr(
        imgNum + ' 0 obj\n' +
        '<< /Type /XObject /Subtype /Image /Width ' + pg.width + ' /Height ' + pg.height +
        ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + pg.bytes.length + ' >>\nstream\n'
      );
      pushBytes(pg.bytes);
      pushStr('\nendstream\nendobj\n');

      // Content Stream
      const drawCmd = 'q\n' + dw + ' 0 0 ' + dh + ' ' + dx + ' ' + dy + ' cm\n/Im0 Do\nQ\n';
      offsets[contNum] = offset;
      pushStr(contNum + ' 0 obj\n<< /Length ' + drawCmd.length + ' >>\nstream\n' + drawCmd + 'endstream\nendobj\n');

      // Page Object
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

  function uint8ToBase64(bytes) {
    let bin = '';
    const step = 0x8000;
    for (let i = 0; i < bytes.length; i += step) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
    }
    return btoa(bin);
  }

  function readFileAsBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Could not read selected file.'));
      reader.readAsDataURL(file);
    });
  }

  /* ==========================================================================
   * ENTRY POINT (Called by portal.html -> GPN_PORTAL.openExamRoom)
   * ========================================================================== */
  async function render(container, user, ctx) {
    clearRoomGuards();
    ctx = ctx || {};
    const test = ctx.test || {};
    const onExit = typeof ctx.onExit === 'function' ? ctx.onExit : () => {};

    if (!test.Test_ID) {
      container.innerHTML =
        '<div class="gpn-card"><div class="gpn-alert gpn-alert-err">Exam details missing.</div>' +
        '<button type="button" class="gpn-btn gpn-btn-outline" id="btnExBack">' + svgIco('back', 'gpn-svg-ico-xs') + '<span>Return to Portal</span></button></div>';
      container.querySelector('#btnExBack').addEventListener('click', onExit);
      return;
    }

    const exStatus = ctx.existingAttempt ? String(ctx.existingAttempt.Status || '').toUpperCase() : '';
    const isResume = ['ISSUED', 'IN_PROGRESS', 'UNLOCKED'].includes(exStatus);
    if (isResume) {
      container.innerHTML = '<div class="gpn-card">' + loading('Resuming your active exam session...') + '</div>';
      const r = await GPN.api('online.tests.start', {
        testId: test.Test_ID,
        windowId: ctx.windowId || undefined,
        acceptedNoRefundPolicy: true
      });
      if (!r.ok) {
        container.innerHTML =
          '<div class="gpn-card">' +
            '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>' +
            '<button type="button" class="gpn-btn gpn-btn-outline" id="btnExErrBack">' + svgIco('back', 'gpn-svg-ico-xs') + '<span>Back to Portal</span></button>' +
          '</div>';
        container.querySelector('#btnExErrBack').addEventListener('click', onExit);
        return;
      }
      toast('Active exam session resumed cleanly.', 'ok');
      return renderActiveExamRoom(container, user, r.data, onExit);
    }

    // Mandatory Pre-Exam NO AUTO-REFUND Policy Gate
    const effPrice = Number(test.Effective_Price ?? test.Price ?? 0);
    const priceLabel = test.Prepaid_Included
      ? 'PREPAID BUNDLE (INR 0 Charged)'
      : (effPrice > 0 ? formatINR(effPrice) + ' (Deducted from Exam Wallet)' : 'FREE (INR 0)');

    container.innerHTML =
      '<div class="gpn-card gpn-card-gold" style="max-width:680px;margin:14px auto">' +
        '<div class="gpn-between gpn-mb">' +
          '<h2 class="gpn-card-title" style="font-size:1.12rem">' + svgIco('edit') + '<span>Online Exam Briefing</span></h2>' +
          '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnBriefBack">' + svgIco('back', 'gpn-svg-ico-xs') + '<span>Cancel</span></button>' +
        '</div>' +

        '<div class="gpn-act-summary gpn-mb">' +
          '<div style="font-size:1.02rem;font-weight:800;color:var(--gpn-amber-bright)">' + esc(test.Title) + '</div>' +
          '<div class="gpn-muted" style="margin-top:4px;font-size:0.82rem">' +
            'Test ID: ' + esc(test.Test_ID) + ' &middot; Max Marks: ' + esc(test.Total_Marks) +
            ' &middot; Duration: ' + esc(test.Duration_Min) + ' min &middot; Mode: ' + esc(test.Exam_Mode) +
          '</div>' +
          '<div style="margin-top:6px;font-size:0.86rem"><strong>Exam Fee:</strong> ' + esc(priceLabel) + '</div>' +
        '</div>' +

        '<div class="gpn-alert gpn-alert-warn" style="display:flex;align-items:flex-start;gap:8px">' +
          svgIco('alert', 'gpn-svg-ico-sm') +
          '<div><strong>Strict No Auto-Refund Policy:</strong> ' +
            esc(ctx.policyNotice || 'Once unlocked, your 6-character exam token starts counting down immediately. Expired, missed, or unused exam tokens are strictly non-refundable.') +
          '</div>' +
        '</div>' +

        '<div class="gpn-mb">' + contextualPolicyLinks(['exam-rules', 'refunds']) + '</div>' +

        '<label class="gpn-flex gpn-mb" style="cursor:pointer;font-weight:700;align-items:flex-start">' +
          '<input type="checkbox" id="chkAcceptPolicy" style="margin-top:3px"> ' +
          '<span>I understand the exam timing rules and accept the strict NO AUTO-REFUND policy.</span>' +
        '</label>' +

        '<div id="startErrBox" class="gpn-hidden gpn-mb"></div>' +

        '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-lg gpn-btn-block" id="btnStartNow" disabled>' +
          svgIco('lock', 'gpn-svg-ico-xs') + '<span>Unlock Exam &amp; Start Timer</span>' +
        '</button>' +
      '</div>';

    container.querySelector('#btnBriefBack').addEventListener('click', onExit);
    const chk = container.querySelector('#chkAcceptPolicy');
    const startBtn = container.querySelector('#btnStartNow');
    chk.addEventListener('change', () => { startBtn.disabled = !chk.checked; });

    startBtn.addEventListener('click', async () => {
      startBtn.disabled = true;
      startBtn.textContent = 'Unlocking Exam Token...';
      const r = await GPN.api('online.tests.start', {
        testId: test.Test_ID,
        windowId: ctx.windowId || undefined,
        acceptedNoRefundPolicy: true
      });
      if (!r.ok) {
        startBtn.disabled = false;
        startBtn.innerHTML = svgIco('lock', 'gpn-svg-ico-xs') + '<span>Unlock Exam &amp; Start Timer</span>';
        const errEl = container.querySelector('#startErrBox');
        errEl.className = 'gpn-alert gpn-alert-err gpn-mb';
        errEl.textContent = r.error || 'Could not start exam.';
        return;
      }
      renderActiveExamRoom(container, user, r.data, onExit);
    });
  }

  /* ==========================================================================
   * ACTIVE DISTRACTION-FREE EXAM ROOM
   * ========================================================================== */
  function renderActiveExamRoom(el, user, sessionData, onExit) {
    const attemptId = sessionData.Attempt_ID;
    const tokenCode = sessionData.code;
    const mode = String(sessionData.Exam_Mode || 'GOOGLE_FORM').toUpperCase();
    const needsUpload = mode === 'EMBEDDED_UPLOAD' || mode === 'HYBRID';
    const hasForm = Boolean(sessionData.formUrl);
    let remainingSec = Number(sessionData.remainingSeconds || 0);
    let uploadedName = sessionData.uploadedFileName || '';
    let capturedPages = []; // [{ width, height, bytes, thumbUrl, name }]

    // Activate tab-close & back-button guard while attempt is active
    window.GPN_EXAM_ACTIVE = true;
    _beforeUnloadHandler = (e) => {
      e.preventDefault();
      e.returnValue = 'Your Guided Path Noida Online Exam is currently in progress.';
    };
    window.addEventListener('beforeunload', _beforeUnloadHandler);

    el.innerHTML =
      '<div class="gpn-card gpn-card-gold gpn-mb">' +
        '<div class="gpn-between" style="flex-wrap:wrap;gap:10px">' +
          '<div style="min-width:0">' +
            '<div style="font-weight:800;font-size:1.08rem;color:var(--gpn-amber-bright);display:flex;align-items:center;gap:7px">' +
              svgIco('edit') + '<span>' + esc(sessionData.Test_Title || sessionData.Test_ID) + '</span>' +
            '</div>' +
            '<div class="gpn-muted" style="font-size:0.8rem;margin-top:3px">' +
              esc(user.displayName) + ' (' + esc(user.userId) + ') &middot; Attempt: ' + esc(attemptId) +
              ' &middot; Expires: ' + esc(sessionData.expiresAt) +
            '</div>' +
          '</div>' +
          '<div class="gpn-flex" style="flex-wrap:wrap">' +
            '<div style="padding:7px 13px;border-radius:4px;background:#071324;border:1px solid var(--gpn-amber-rim);text-align:center">' +
              '<div style="font-size:0.66rem;color:var(--gpn-muted);text-transform:uppercase;letter-spacing:0.05em">Time Left</div>' +
              '<div id="exTimerVal" style="font-size:1.2rem;font-weight:800;color:var(--gpn-amber-bright)">' + esc(formatMMSS(remainingSec)) + '</div>' +
            '</div>' +
            '<div style="padding:7px 13px;border-radius:4px;background:#071324;border:1px solid rgba(56,189,248,0.55);text-align:center">' +
              '<div style="font-size:0.66rem;color:var(--gpn-muted);text-transform:uppercase;letter-spacing:0.05em">Submission Code</div>' +
              '<div class="gpn-flex" style="gap:6px">' +
                '<strong id="exCodeVal" style="font-size:1.12rem;color:var(--gpn-cyan-bright);letter-spacing:0.12em">' + esc(tokenCode) + '</strong>' +
                '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs" id="btnCopyCode">' + svgIco('copy', 'gpn-svg-ico-xs') + '<span>Copy</span></button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div id="exExpiredNotice" class="gpn-alert gpn-alert-err gpn-hidden gpn-mb"></div>' +

      // Question Paper Viewer (if configured)
      (sessionData.questionPaperUrl
        ? '<div class="gpn-card gpn-mb">' +
            '<div class="gpn-card-header">' +
              '<h3 class="gpn-card-title">' + svgIco('file') + '<span>Question Paper</span></h3>' +
              '<a class="gpn-btn gpn-btn-primary gpn-btn-sm" href="' + esc(sessionData.questionPaperUrl) + '" target="_blank" rel="noopener noreferrer">' + svgIco('link', 'gpn-svg-ico-xs') + '<span>Open Fullscreen</span></a>' +
            '</div>' +
            '<iframe src="' + esc(sessionData.questionPaperUrl) + '" style="width:100%;height:420px;border:1px solid var(--gpn-border-soft);border-radius:4px;background:#FFF" title="Question Paper"></iframe>' +
          '</div>'
        : '') +

      // Google Form Auto-Prefill Panel (0.1ms prefill with Submission Code = attempt.Token)
      (hasForm
        ? '<div class="gpn-card gpn-mb">' +
            '<div class="gpn-card-header">' +
              '<h3 class="gpn-card-title">' + svgIco('link') + '<span>Online Response Form (Auto-Prefilled)</span></h3>' +
              '<a class="gpn-btn gpn-btn-gold gpn-btn-sm" href="' + esc(sessionData.formUrl) + '" target="_blank" rel="noopener noreferrer"><span>Open Prefilled Form &raquo;</span></a>' +
            '</div>' +
            '<p class="gpn-muted" style="margin-top:0">Your Student Name, Student ID (<strong>' + esc(user.userId) + '</strong>), and Submission Code (<strong>' + esc(tokenCode) + '</strong>) are pre-filled automatically. Keep those identity fields intact before submitting your form, then tap <strong>Final Submit Exam</strong> below.</p>' +
          '</div>'
        : '') +

      // Subjective Answer Sheet Upload + Sequential 15-Photo Single-Canvas PDF Stitcher
      (needsUpload
        ? '<div class="gpn-card gpn-mb">' +
            '<h3 class="gpn-card-title" style="margin-bottom:6px">' + svgIco('camera') + '<span>Subjective Answer Sheet Upload (Private GPN Server)</span></h3>' +
            '<p class="gpn-muted" style="margin-top:0">Capture up to <strong>15 answer-sheet photos</strong> sequentially (auto-compressed &amp; stitched into one &le; 6 MB PDF on your device) OR upload an existing PDF/image directly.</p>' +

            '<div id="upDoneBanner" class="' + (uploadedName ? 'gpn-alert gpn-alert-ok gpn-mb' : 'gpn-hidden') + '">' +
              (uploadedName ? 'Uploaded Answer Sheet: <strong>' + esc(uploadedName) + '</strong> (You may re-upload to replace before clicking Final Submit).' : '') +
            '</div>' +

            '<div class="gpn-grid gpn-grid-2 gpn-mb">' +
              '<div class="gpn-card" style="padding:12px;margin:0">' +
                '<strong>Option A — Camera / Photo Pages (Up to 15)</strong>' +
                '<div class="gpn-muted" style="font-size:0.78rem;margin:4px 0 8px">1-by-1 safe compression for Android phones &amp; tablets.</div>' +
                '<input type="file" id="inpCameraPages" accept="image/*" multiple class="gpn-input">' +
              '</div>' +
              '<div class="gpn-card" style="padding:12px;margin:0">' +
                '<strong>Option B — Direct PDF / Single Image</strong>' +
                '<div class="gpn-muted" style="font-size:0.78rem;margin:4px 0 8px">Upload an existing PDF, JPG, PNG, or WEBP (&le; 6 MB).</div>' +
                '<input type="file" id="inpDirectFile" accept="application/pdf,image/jpeg,image/png,image/webp" class="gpn-input">' +
              '</div>' +
            '</div>' +

            '<div id="stitchStatus" class="gpn-muted gpn-mb" style="font-size:0.82rem"></div>' +
            '<div id="pageStripWrap" class="gpn-grid gpn-grid-4 gpn-mb"></div>' +
            '<div class="gpn-flex">' +
              '<button type="button" class="gpn-btn gpn-btn-primary gpn-hidden" id="btnStitchUpload">' + svgIco('upload', 'gpn-svg-ico-xs') + '<span>Stitch PDF &amp; Upload Answer Sheet</span></button>' +
              '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm gpn-hidden" id="btnClearPages">Clear Pages</button>' +
            '</div>' +
          '</div>'
        : '') +

      // Explicit Final Submit Box
      '<div class="gpn-card gpn-card-gold">' +
        '<h3 class="gpn-card-title" style="margin-bottom:8px">' + svgIco('checkCircle') + '<span>Explicit Final Submission</span></h3>' +
        '<div class="gpn-field"><label>Optional Note for Evaluator</label><input class="gpn-input" id="exFinalNote" placeholder="e.g. Attempted all sections cleanly"></div>' +
        '<div class="gpn-flex gpn-mt" style="justify-content:space-between;flex-wrap:wrap">' +
          '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-lg" id="btnFinalSubmit">' + svgIco('check', 'gpn-svg-ico-xs') + '<span>Final Submit Exam</span></button>' +
          '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnPauseExit">Exit Room (Timer Keeps Running)</button>' +
        '</div>' +
      '</div>';

    // Copy 6-char Submission Code
    el.querySelector('#btnCopyCode').addEventListener('click', () => {
      if (navigator.clipboard) navigator.clipboard.writeText(tokenCode).catch(() => {});
      toast('Submission Code copied: ' + tokenCode, 'ok');
    });

    function markExpiredUI(msg) {
      clearRoomGuards();
      const box = el.querySelector('#exExpiredNotice');
      if (box) {
        box.className = 'gpn-alert gpn-alert-err gpn-mb';
        box.textContent = msg || 'Exam window timer has expired (strict No Auto-Refund policy). Contact Guided Path Noida faculty if you need assistance.';
      }
    }

    // Countdown Timer + 60s Server Sync
    const timerEl = el.querySelector('#exTimerVal');
    _timerInterval = setInterval(() => {
      if (!document.contains(el)) { clearRoomGuards(); return; }
      remainingSec = Math.max(0, remainingSec - 1);
      if (timerEl) {
        timerEl.textContent = formatMMSS(remainingSec);
        if (remainingSec <= 300) timerEl.style.color = '#FCA5A5';
      }
      if (remainingSec <= 0) {
        markExpiredUI('Exam window timer has reached 00:00. Please submit immediately if within network grace period.');
        toast('Exam window timer has expired.', 'warn');
      }
    }, 1000);

    _syncInterval = setInterval(async () => {
      if (!document.contains(el)) { clearRoomGuards(); return; }
      const vr = await GPN.api('online.tests.validateToken', { attemptId }, { silentAuthRedirect: true });
      if (vr.ok && vr.data) {
        remainingSec = Number(vr.data.remainingSeconds || 0);
        if (vr.data.expired) {
          markExpiredUI('Exam token expired on server (strict No Auto-Refund policy).');
          toast('Exam token expired on server.', 'warn');
        }
      }
    }, 60000);

    // Upload Handlers (Option A: Sequential Photo Stitcher; Option B: Direct File)
    if (needsUpload) {
      const stripWrap = el.querySelector('#pageStripWrap');
      const statusEl = el.querySelector('#stitchStatus');
      const stitchBtn = el.querySelector('#btnStitchUpload');
      const clearBtn = el.querySelector('#btnClearPages');
      const doneBanner = el.querySelector('#upDoneBanner');

      function drawPageStrip() {
        const totalKb = Math.round(capturedPages.reduce((s, p) => s + p.bytes.length, 0) / 1024);
        stitchBtn.classList.toggle('gpn-hidden', capturedPages.length === 0);
        clearBtn.classList.toggle('gpn-hidden', capturedPages.length === 0);
        statusEl.innerHTML = capturedPages.length
          ? '<strong>' + capturedPages.length + ' / ' + MAX_PAGES + '</strong> page(s) ready &middot; Estimated PDF size: <strong>' + (totalKb >= 1024 ? (totalKb / 1024).toFixed(2) + ' MB' : totalKb + ' KB') + '</strong> (Limit: 6.00 MB)'
          : '';

        stripWrap.innerHTML = capturedPages.map((pg, idx) =>
          '<div class="gpn-card" style="padding:8px;margin:0;text-align:center">' +
            '<img src="' + pg.thumbUrl + '" alt="Page ' + (idx + 1) + '" style="width:100%;height:110px;object-fit:contain;border-radius:4px;background:#FFF">' +
            '<div style="font-size:0.75rem;font-weight:800;margin:4px 0">Page ' + (idx + 1) + ' (' + Math.round(pg.bytes.length / 1024) + ' KB)</div>' +
            '<div class="gpn-flex" style="justify-content:center;gap:4px">' +
              '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs pgUp" data-i="' + idx + '"' + (idx === 0 ? ' disabled' : '') + '>Up</button>' +
              '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs pgDn" data-i="' + idx + '"' + (idx === capturedPages.length - 1 ? ' disabled' : '') + '>Dn</button>' +
              '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs pgRm" data-i="' + idx + '">X</button>' +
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

      // Sequential 1-by-1 compression loop (never parallel!)
      el.querySelector('#inpCameraPages').addEventListener('change', async (e) => {
        const files = Array.from(e.target.files || []);
        e.target.value = '';
        if (!files.length) return;
        for (let i = 0; i < files.length; i++) {
          if (capturedPages.length >= MAX_PAGES) {
            toast('Maximum ' + MAX_PAGES + ' pages allowed per answer sheet.', 'warn');
            break;
          }
          statusEl.textContent = 'Compressing photo ' + (i + 1) + ' of ' + files.length + ' sequentially...';
          try {
            const compressed = await compressSinglePhotoToJpeg(files[i]);
            capturedPages.push(compressed);
          } catch (err) {
            toast(err.message || 'Skipped unreadable photo.', 'err');
          }
        }
        drawPageStrip();
      });

      clearBtn.addEventListener('click', () => { capturedPages = []; drawPageStrip(); });

      stitchBtn.addEventListener('click', async () => {
        if (!capturedPages.length) return;
        stitchBtn.disabled = true;
        stitchBtn.textContent = 'Stitching PDF...';
        try {
          const pdfBytes = stitchJpegsToPdfBytes(capturedPages);
          if (pdfBytes.length > MAX_PDF_BYTES) {
            stitchBtn.disabled = false;
            stitchBtn.innerHTML = svgIco('upload', 'gpn-svg-ico-xs') + '<span>Stitch PDF &amp; Upload Answer Sheet</span>';
            toast('Stitched PDF is ' + (pdfBytes.length / 1048576).toFixed(2) + ' MB (max 6.00 MB). Remove extra pages and retry.', 'err');
            return;
          }
          stitchBtn.textContent = 'Uploading ' + (pdfBytes.length / 1048576).toFixed(2) + ' MB PDF...';
          const b64 = uint8ToBase64(pdfBytes);
          const fname = user.userId + '_' + sessionData.Test_ID + '_' + capturedPages.length + 'pages.pdf';
          const ur = await GPN.api('online.tests.uploadAnswer', {
            attemptId,
            fileName: fname,
            mimeType: 'application/pdf',
            base64Data: b64
          });
          stitchBtn.disabled = false;
          stitchBtn.innerHTML = svgIco('upload', 'gpn-svg-ico-xs') + '<span>Stitch PDF &amp; Upload Answer Sheet</span>';
          if (!ur.ok) { toast(ur.error || 'Upload failed.', 'err'); return; }
          uploadedName = ur.data.File_Name || fname;
          doneBanner.className = 'gpn-alert gpn-alert-ok gpn-mb';
          doneBanner.innerHTML = 'Stitched PDF Uploaded: <strong>' + esc(uploadedName) + '</strong> (' + esc(ur.data.Uploaded_At) + '). Tap <strong>Final Submit Exam</strong> below when ready.';
          toast('Answer sheet PDF uploaded cleanly!', 'ok');
        } catch (err) {
          stitchBtn.disabled = false;
          stitchBtn.innerHTML = svgIco('upload', 'gpn-svg-ico-xs') + '<span>Stitch PDF &amp; Upload Answer Sheet</span>';
          toast(err.message || 'Stitching failed.', 'err');
        }
      });

      // Option B: Direct File Upload
      el.querySelector('#inpDirectFile').addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        e.target.value = '';
        if (!file) return;
        if (file.size > MAX_PDF_BYTES) {
          toast('File exceeds 6.00 MB limit (' + (file.size / 1048576).toFixed(2) + ' MB).', 'err');
          return;
        }
        statusEl.textContent = 'Uploading ' + file.name + ' securely...';
        try {
          const b64 = await readFileAsBase64(file);
          const ur = await GPN.api('online.tests.uploadAnswer', {
            attemptId,
            fileName: file.name,
            mimeType: file.type || 'application/pdf',
            base64Data: b64
          });
          statusEl.textContent = '';
          if (!ur.ok) { toast(ur.error || 'Upload failed.', 'err'); return; }
          uploadedName = ur.data.File_Name || file.name;
          doneBanner.className = 'gpn-alert gpn-alert-ok gpn-mb';
          doneBanner.innerHTML = 'Uploaded Answer Sheet: <strong>' + esc(uploadedName) + '</strong> (' + esc(ur.data.Uploaded_At) + ').';
          toast('Answer sheet uploaded cleanly!', 'ok');
        } catch (err) {
          statusEl.textContent = '';
          toast(err.message || 'Upload error.', 'err');
        }
      });
    }

    // Explicit Final Submit
    el.querySelector('#btnFinalSubmit').addEventListener('click', async () => {
      if (mode === 'EMBEDDED_UPLOAD' && !uploadedName) {
        toast('Please upload your stitched PDF or answer sheet before clicking Final Submit.', 'warn');
        return;
      }
      const ok = await confirmDialog(
        'Confirm Final Exam Submission?',
        'Once submitted, you cannot edit or re-upload answers for this attempt.',
        { okText: 'Yes, Final Submit' }
      );
      if (!ok) return;

      const btn = el.querySelector('#btnFinalSubmit');
      btn.disabled = true;
      btn.textContent = 'Submitting...';
      const r = await GPN.api('online.tests.finalSubmit', {
        attemptId,
        studentNotes: el.querySelector('#exFinalNote').value.trim()
      });
      if (!r.ok) {
        btn.disabled = false;
        btn.innerHTML = svgIco('check', 'gpn-svg-ico-xs') + '<span>Final Submit Exam</span>';
        toast(r.error || 'Submission failed.', 'err');
        return;
      }
      clearRoomGuards();
      el.innerHTML =
        '<div class="gpn-card gpn-card-gold" style="max-width:560px;margin:24px auto;text-align:center">' +
          '<div style="color:var(--gpn-ok);display:flex;justify-content:center;margin-bottom:8px">' +
            '<svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + SVG_PATHS.checkCircle + '</svg>' +
          '</div>' +
          '<h2 style="color:var(--gpn-amber-bright);margin:6px 0">Exam Submitted Successfully!</h2>' +
          '<p class="gpn-muted">Attempt <strong>' + esc(r.data.Attempt_ID) + '</strong> recorded at <strong>' + esc(r.data.Submitted_At) + '</strong>. Results will appear in your portal once evaluated and published by Guided Path Noida faculty.</p>' +
          '<button type="button" class="gpn-btn gpn-btn-gold gpn-mt" id="btnDoneExit">' + svgIco('back', 'gpn-svg-ico-xs') + '<span>Return to Student Portal</span></button>' +
        '</div>';
      el.querySelector('#btnDoneExit').addEventListener('click', onExit);
    });

    el.querySelector('#btnPauseExit').addEventListener('click', async () => {
      const ok = await confirmDialog('Leave Exam Room?', 'Your exam countdown timer will keep running on the server. You can resume before expiry.');
      if (!ok) return;
      clearRoomGuards();
      onExit();
    });
  }

  window.GPN_MODULES = window.GPN_MODULES || {};
  window.GPN_MODULES['portal-exam'] = { render };
})();
