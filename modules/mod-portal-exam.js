/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.3.2 — Phase 4)
 * Module: portal-exam (mod-portal-exam.js)
 * Dedicated Distraction-Free Embedded Online Exam Room:
 * - Mandatory NO AUTO-REFUND Policy Gate (PREPAID_BUNDLE ₹0 aware)
 * - 6-Char Submission Code (attempt.Token) + 0.1ms Auto-Prefilled Google Form
 * - Live Server-Synced Countdown Timer + Tab Close Blocker
 * - Sequential 1-Photo-at-a-Time Single-Canvas Compressor (max 15 pages, 1400px, q=0.72)
 *   + Page Preview/Reorder/Delete + Pure-JS PDF 1.4 /DCTDecode Stitcher (<= 6 MB cap)
 * - Private Drive Upload (online.tests.uploadAnswer) + Explicit Final Submit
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

          // Tiny thumbnail for preview strip
          const tw = 110;
          const th = Math.max(60, Math.round((h / w) * tw));
          canvas.width = tw;
          canvas.height = th;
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

      // Fit image proportionally inside A4 with small margin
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
      reader.onerror = () => reject(new Error('Could not read file.'));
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
        '<button type="button" class="gpn-btn gpn-btn-outline" id="btnExBack">← Return to Portal</button></div>';
      container.querySelector('#btnExBack').addEventListener('click', onExit);
      return;
    }

    const isResume = ctx.existingAttempt && String(ctx.existingAttempt.Status).toUpperCase() === 'ISSUED';
    if (isResume) {
      container.innerHTML = '<div class="gpn-card">' + loading('Resuming your active exam session...') + '</div>';
      const r = await GPN.api('online.tests.start', { testId: test.Test_ID, acceptedNoRefundPolicy: true });
      if (!r.ok) {
        container.innerHTML = '<div class="gpn-card"><div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div><button type="button" class="gpn-btn gpn-btn-outline" id="btnExErrBack">← Back</button></div>';
        container.querySelector('#btnExErrBack').addEventListener('click', onExit);
        return;
      }
      return renderActiveExamRoom(container, user, r.data, onExit);
    }

    // Mandatory Pre-Exam NO AUTO-REFUND Policy Gate
    const priceLabel = test.Prepaid_Included
      ? 'PREPAID BUNDLE (₹0 Charged)'
      : (Number(test.Effective_Price ?? test.Price ?? 0) > 0 ? formatINR(test.Effective_Price ?? test.Price) + ' (Deducted from Exam Wallet)' : 'FREE (₹0)');

    container.innerHTML =
      '<div class="gpn-card gpn-card-gold" style="max-width:680px;margin:16px auto">' +
      '<div class="gpn-between gpn-mb">' +
      '<h2 class="gpn-card-title" style="font-size:1.18rem">📝 Online Exam Briefing</h2>' +
      '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnBriefBack">← Cancel</button>' +
      '</div>' +
      '<div class="gpn-alert">' +
      '<div style="font-size:1.05rem;font-weight:800;color:var(--gpn-gold)">' + esc(test.Title) + '</div>' +
      '<div class="gpn-muted" style="margin-top:4px">Test ID: ' + esc(test.Test_ID) + ' • Max Marks: ' + esc(test.Total_Marks) + ' • Duration: ' + esc(test.Duration_Min) + ' min • Mode: ' + esc(test.Exam_Mode) + '</div>' +
      '<div style="margin-top:6px"><strong>Exam Fee:</strong> ' + esc(priceLabel) + '</div>' +
      '</div>' +

      '<div class="gpn-alert gpn-alert-warn">' +
      '<strong>Strict No Auto-Refund Policy:</strong> ' +
      esc(ctx.policyNotice || 'Once unlocked, your 6-character exam token starts counting down immediately. Expired, missed, or unused exam tokens are strictly non-refundable.') +
      '</div>' +

      '<div class="gpn-mb">' + contextualPolicyLinks(['exam-rules', 'refunds']) + '</div>' +

      '<label class="gpn-flex gpn-mb" style="cursor:pointer;font-weight:700">' +
      '<input type="checkbox" id="chkAcceptPolicy"> I understand the exam timing rules and accept the strict NO AUTO-REFUND policy.' +
      '</label>' +

      '<div id="startErrBox" class="gpn-hidden gpn-mb"></div>' +

      '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-lg gpn-btn-block" id="btnStartNow" disabled>🚀 Unlock Exam &amp; Start Timer</button>' +
      '</div>';

    container.querySelector('#btnBriefBack').addEventListener('click', onExit);
    const chk = container.querySelector('#chkAcceptPolicy');
    const startBtn = container.querySelector('#btnStartNow');
    chk.addEventListener('change', () => { startBtn.disabled = !chk.checked; });

    startBtn.addEventListener('click', async () => {
      startBtn.disabled = true;
      startBtn.textContent = 'Unlocking Exam Token...';
      const r = await GPN.api('online.tests.start', { testId: test.Test_ID, acceptedNoRefundPolicy: true });
      if (!r.ok) {
        startBtn.disabled = false;
        startBtn.textContent = '🚀 Unlock Exam & Start Timer';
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

    // Activate tab-close blocker while attempt is ISSUED
    _beforeUnloadHandler = (e) => {
      e.preventDefault();
      e.returnValue = 'Your GPN Online Exam is currently in progress.';
    };
    window.addEventListener('beforeunload', _beforeUnloadHandler);

    el.innerHTML =
      '<div class="gpn-card gpn-card-gold gpn-mb">' +
      '<div class="gpn-between" style="flex-wrap:wrap;gap:10px">' +
      '<div>' +
      '<div style="font-weight:800;font-size:1.1rem;color:var(--gpn-gold)">📝 ' + esc(sessionData.Test_Title || sessionData.Test_ID) + '</div>' +
      '<div class="gpn-muted" style="font-size:0.8rem">' + esc(user.displayName) + ' (' + esc(user.userId) + ') • Attempt: ' + esc(attemptId) + ' • Expires: ' + esc(sessionData.expiresAt) + '</div>' +
      '</div>' +
      '<div class="gpn-flex">' +
      '<div style="padding:8px 14px;border-radius:12px;background:#071324;border:1px solid var(--gpn-gold);text-align:center">' +
      '<div style="font-size:0.68rem;color:var(--gpn-muted);text-transform:uppercase">Time Left</div>' +
      '<div id="exTimerVal" style="font-size:1.25rem;font-weight:800;color:var(--gpn-gold)">' + esc(formatMMSS(remainingSec)) + '</div>' +
      '</div>' +
      '<div style="padding:8px 14px;border-radius:12px;background:#071324;border:1px solid var(--gpn-cyan);text-align:center">' +
      '<div style="font-size:0.68rem;color:var(--gpn-muted);text-transform:uppercase">Submission Code</div>' +
      '<div class="gpn-flex" style="gap:6px"><strong id="exCodeVal" style="font-size:1.15rem;color:var(--gpn-cyan);letter-spacing:0.12em">' + esc(tokenCode) + '</strong>' +
      '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs" id="btnCopyCode">Copy</button></div>' +
      '</div>' +
      '</div></div></div>' +

      // Question Paper Viewer (if configured)
      (sessionData.questionPaperUrl
        ? '<div class="gpn-card gpn-mb">' +
          '<div class="gpn-card-header"><h3 class="gpn-card-title">📄 Question Paper</h3>' +
          '<a class="gpn-btn gpn-btn-primary gpn-btn-sm" href="' + esc(sessionData.questionPaperUrl) + '" target="_blank" rel="noopener noreferrer">Open Fullscreen ↗</a></div>' +
          '<iframe src="' + esc(sessionData.questionPaperUrl) + '" style="width:100%;height:420px;border:1px solid var(--gpn-border-soft);border-radius:10px;background:#FFF" title="Question Paper"></iframe>' +
          '</div>'
        : '') +

      // Google Form Auto-Prefill Panel (0.1ms prefill with Submission Code = attempt.Token)
      (hasForm
        ? '<div class="gpn-card gpn-mb">' +
          '<div class="gpn-card-header"><h3 class="gpn-card-title">⚡ Online Response Form (Auto-Prefilled)</h3>' +
          '<a class="gpn-btn gpn-btn-gold gpn-btn-sm" href="' + esc(sessionData.formUrl) + '" target="_blank" rel="noopener noreferrer">Open Prefilled Form ↗</a></div>' +
          '<p class="gpn-muted" style="margin-top:0">Your Student Name, Student ID (<strong>' + esc(user.userId) + '</strong>), and Submission Code (<strong>' + esc(tokenCode) + '</strong>) are pre-filled automatically. Do not edit those fields before submitting.</p>' +
          '</div>'
        : '') +

      // Subjective Answer Sheet Upload + On-Phone Sequential 15-Photo PDF Stitcher
      (needsUpload
        ? '<div class="gpn-card gpn-mb">' +
          '<h3 class="gpn-card-title" style="margin-bottom:6px">📸 Subjective Answer Sheet Upload (Private Drive)</h3>' +
          '<p class="gpn-muted" style="margin-top:0">Capture up to <strong>15 answer-sheet photos</strong> sequentially (auto-compressed &amp; stitched into a single &le; 6 MB PDF on your phone) OR upload a ready PDF/image directly.</p>' +

          '<div id="upDoneBanner" class="' + (uploadedName ? 'gpn-alert gpn-alert-ok gpn-mb' : 'gpn-hidden') + '">' +
          (uploadedName ? '✅ Uploaded Answer Sheet: <strong>' + esc(uploadedName) + '</strong> (You may re-upload to replace before clicking Final Submit).' : '') +
          '</div>' +

          '<div class="gpn-grid gpn-grid-2 gpn-mb">' +
          '<div class="gpn-card" style="padding:12px;margin:0">' +
          '<strong>Option A — Camera / Photo Pages (Up to 15)</strong>' +
          '<div class="gpn-muted" style="font-size:0.78rem;margin:4px 0 8px">1-by-1 safe compression for low-RAM Android &amp; iPad.</div>' +
          '<input type="file" id="inpCameraPages" accept="image/*" multiple class="gpn-input">' +
          '</div>' +
          '<div class="gpn-card" style="padding:12px;margin:0">' +
          '<strong>Option B — Direct PDF / Single Image</strong>' +
          '<div class="gpn-muted" style="font-size:0.78rem;margin:4px 0 8px">Upload an existing PDF, JPG, PNG, or WEBP (&le; 6 MB).</div>' +
          '<input type="file" id="inpDirectFile" accept="application/pdf,image/jpeg,image/png,image/webp" class="gpn-input">' +
          '</div></div>' +

          '<div id="stitchStatus" class="gpn-muted gpn-mb" style="font-size:0.82rem"></div>' +
          '<div id="pageStripWrap" class="gpn-grid gpn-grid-4 gpn-mb"></div>' +
          '<div class="gpn-flex">' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-hidden" id="btnStitchUpload">📄 Stitch PDF &amp; Upload to GPN Drive</button>' +
          '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm gpn-hidden" id="btnClearPages">Clear Pages</button>' +
          '</div></div>'
        : '') +

      // Explicit Final Submit Box
      '<div class="gpn-card gpn-card-gold">' +
      '<h3 class="gpn-card-title" style="margin-bottom:8px">✅ Explicit Final Submission</h3>' +
      '<div class="gpn-field"><label>Optional Note for Evaluator</label><input class="gpn-input" id="exFinalNote" placeholder="e.g. Attempted all sections cleanly"></div>' +
      '<div class="gpn-flex gpn-mt" style="justify-content:space-between;flex-wrap:wrap">' +
      '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-lg" id="btnFinalSubmit">✅ Final Submit Exam</button>' +
      '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnPauseExit">Exit Room (Timer Keeps Running)</button>' +
      '</div></div>';

    // Copy 6-char Submission Code
    el.querySelector('#btnCopyCode').addEventListener('click', () => {
      if (navigator.clipboard) navigator.clipboard.writeText(tokenCode).catch(() => {});
      toast('Submission Code copied: ' + tokenCode, 'ok');
    });

    // Countdown Timer + 60s Server Sync
    const timerEl = el.querySelector('#exTimerVal');
    _timerInterval = setInterval(() => {
      remainingSec = Math.max(0, remainingSec - 1);
      if (timerEl) {
        timerEl.textContent = formatMMSS(remainingSec);
        if (remainingSec <= 300) timerEl.style.color = '#FCA5A5';
      }
      if (remainingSec <= 0) {
        clearRoomGuards();
        toast('Exam window timer has expired.', 'warn');
      }
    }, 1000);

    _syncInterval = setInterval(async () => {
      const vr = await GPN.api('online.tests.validateToken', { attemptId }, { silentAuthRedirect: true });
      if (vr.ok && vr.data) {
        remainingSec = Number(vr.data.remainingSeconds || 0);
        if (vr.data.expired) {
          clearRoomGuards();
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
          ? '📸 <strong>' + capturedPages.length + ' / ' + MAX_PAGES + '</strong> page(s) ready • Estimated PDF size: <strong>' + (totalKb >= 1024 ? (totalKb / 1024).toFixed(2) + ' MB' : totalKb + ' KB') + '</strong> (Limit: 6.00 MB)'
          : '';

        stripWrap.innerHTML = capturedPages.map((pg, idx) =>
          '<div class="gpn-card" style="padding:8px;margin:0;text-align:center">' +
          '<img src="' + pg.thumbUrl + '" alt="Page ' + (idx + 1) + '" style="width:100%;height:110px;object-fit:contain;border-radius:6px;background:#FFF">' +
          '<div style="font-size:0.75rem;font-weight:800;margin:4px 0">Page ' + (idx + 1) + ' (' + Math.round(pg.bytes.length / 1024) + ' KB)</div>' +
          '<div class="gpn-flex" style="justify-content:center;gap:4px">' +
          '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs pgUp" data-i="' + idx + '"' + (idx === 0 ? ' disabled' : '') + '>↑</button>' +
          '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs pgDn" data-i="' + idx + '"' + (idx === capturedPages.length - 1 ? ' disabled' : '') + '>↓</button>' +
          '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs pgRm" data-i="' + idx + '">✕</button>' +
          '</div></div>'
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
            stitchBtn.textContent = '📄 Stitch PDF & Upload to GPN Drive';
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
          stitchBtn.textContent = '📄 Stitch PDF & Upload to GPN Drive';
          if (!ur.ok) { toast(ur.error || 'Upload failed.', 'err'); return; }
          uploadedName = ur.data.File_Name || fname;
          doneBanner.className = 'gpn-alert gpn-alert-ok gpn-mb';
          doneBanner.innerHTML = '✅ Stitched PDF Uploaded: <strong>' + esc(uploadedName) + '</strong> (' + esc(ur.data.Uploaded_At) + '). Click <strong>Final Submit Exam</strong> below when ready!';
          toast('Answer sheet PDF uploaded cleanly!', 'ok');
        } catch (err) {
          stitchBtn.disabled = false;
          stitchBtn.textContent = '📄 Stitch PDF & Upload to GPN Drive';
          toast(err.message || 'Stitching failed.', 'err');
        }
      });

      // Option B: Direct File Upload
      el.querySelector('#inpDirectFile').addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        e.target.value = '';
        if (!file) return;
        if (file.size > MAX_PDF_BYTES) {
          toast('File exceeds 6 MB limit (' + (file.size / 1048576).toFixed(2) + ' MB).', 'err');
          return;
        }
        statusEl.textContent = 'Uploading ' + file.name + ' to private GPN Drive...';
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
          doneBanner.innerHTML = '✅ Uploaded Answer Sheet: <strong>' + esc(uploadedName) + '</strong> (' + esc(ur.data.Uploaded_At) + ').';
          toast('File uploaded cleanly!', 'ok');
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
        btn.textContent = '✅ Final Submit Exam';
        toast(r.error || 'Submission failed.', 'err');
        return;
      }
      clearRoomGuards();
      el.innerHTML =
        '<div class="gpn-card gpn-card-gold" style="max-width:560px;margin:24px auto;text-align:center">' +
        '<div style="font-size:2.4rem">🎉</div>' +
        '<h2 style="color:var(--gpn-gold);margin:8px 0">Exam Submitted Successfully!</h2>' +
        '<p class="gpn-muted">Attempt <strong>' + esc(r.data.Attempt_ID) + '</strong> recorded at <strong>' + esc(r.data.Submitted_At) + '</strong>. Results will appear in your portal once evaluated and published by GPN faculty.</p>' +
        '<button type="button" class="gpn-btn gpn-btn-gold gpn-mt" id="btnDoneExit">← Return to Student Portal</button>' +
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
