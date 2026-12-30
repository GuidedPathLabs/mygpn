/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/pages/page-admission-docs.js
 * Role: Companion for Offline Admission Form (admission.html)
 *   - In-Page Digital Policy/Course Preview Modal (clean #gpnDigitalContent
 *     extraction, stripped standalone header chrome, live bilingual EN/HI
 *     switching, live Office Hours sync, zero page leave / zero form loss)
 *   - IST dd-MMM-yyyy Date Formatter
 *   - Pure-White A4 Admission Application Slip PDF Builder (gpn-logo1.jpg)
 *     including Standard/Premium Batch Tier, quoted Monthly GPN Center Fee,
 *     and live Admin-Editable Center Office Hours
 * Requires: assets/gpn-boot.js + CORE_SCRIPTS (window.GPN)
 * Exposes: window.GPN_ADM_DOCS (consumed by pages/page-admission.js)
 * Rules: Zero injected stylesheets, zero inline styling, 4 honest button
 *        variants only, strictly < 25 KB.
 * ============================================================================ */

(function (global) {
  'use strict';

  const GPN = global.GPN;
  if (!GPN || !GPN.ui) return;

  const {
    esc, formatINR, printPureWhitePdf, todayISTStr,
    openModal, closeModal, loading, r2Icon, sweepBrokenImages
  } = GPN.ui;

  const $ = (id) => document.getElementById(id);

  const WA_ICO = typeof GPN.r2SocialUrl === 'function'
    ? GPN.r2SocialUrl('whatsapp.png')
    : 'https://assets.guidedpathnoida.in/social/whatsapp.png';

  const PRINT_ICO = (GPN.URLS && GPN.URLS.ICON_PRINT) ||
    (typeof GPN.r2IconUrl === 'function' ? GPN.r2IconUrl('icon-print.png') : '');

  const DEFAULT_CATALOGUE_URL = (GPN.URLS && GPN.URLS.WHATSAPP_CATALOGUE) || 'https://wa.me/c/919599411511';
  const DEFAULT_OH_EN = 'Mon–Sat: 8:00 AM – 10:00 PM | Sun: 10:00 AM – 8:00 PM';
  const DEFAULT_OH_HI = 'सोम–शनि: सुबह 8:00 – रात 10:00 | रवि: सुबह 10:00 – रात 8:00';

  const PREVIEW_TITLES = {
    courses: { en: 'Courses & Batches', hi: 'कोर्स और बैच विवरण' },
    fees: { en: 'GPN Center Fee Guide', hi: 'फीस भुगतान गाइड' },
    refunds: { en: 'Refund & Cancellation Policy', hi: 'रिफंड और रद्दीकरण नीति' },
    privacy: { en: 'Privacy Policy', hi: 'गोपनीयता नीति' },
    contact: { en: 'Contact & Directions', hi: 'संपर्क और दिशा-निर्देश' }
  };

  function getLang() {
    return (GPN.i18n && typeof GPN.i18n.getLang === 'function' && GPN.i18n.getLang() === 'hi') ? 'hi' : 'en';
  }

  function getLiveOfficeHours(lang) {
    if (typeof GPN.ui.getOfficeHours === 'function') {
      return GPN.ui.getOfficeHours(lang);
    }
    const wantHi = lang ? (lang === 'hi') : (getLang() === 'hi');
    return wantHi
      ? (GPN.OFFICE_HOURS_HI || DEFAULT_OH_HI)
      : (GPN.OFFICE_HOURS || DEFAULT_OH_EN);
  }

  function splitOfficeHours(raw) {
    if (typeof GPN.ui.formatOfficeHoursParts === 'function') {
      return GPN.ui.formatOfficeHoursParts(raw);
    }
    return String(raw || '').split(/\s*\|\s*|\r?\n/).map((x) => x.trim()).filter(Boolean);
  }

  function renderOfficeHoursListItems(parts) {
    return parts.map((p) => {
      const idx = p.indexOf(':');
      return idx > 0
        ? '<li><strong>' + esc(p.slice(0, idx + 1)) + '</strong> ' + esc(p.slice(idx + 1).trim()) + '</li>'
        : '<li>' + esc(p) + '</li>';
    }).join('');
  }

  function syncPreviewOfficeHoursAndLang(root) {
    if (!root) return;
    const lang = getLang();

    if (typeof GPN.hydrateAssets === 'function') GPN.hydrateAssets(root);
    if (GPN.i18n && typeof GPN.i18n.applyI18nToDom === 'function') {
      GPN.i18n.applyI18nToDom(root);
    }

    root.querySelectorAll('[data-lang-block]').forEach((el) => {
      const blk = el.getAttribute('data-lang-block');
      if (blk) el.classList.toggle('gpn-hidden', blk !== lang);
    });

    if (typeof GPN.ui.hydrateOfficeHours === 'function') {
      GPN.ui.hydrateOfficeHours(root);
    }

    const enParts = splitOfficeHours(getLiveOfficeHours('en'));
    const hiParts = splitOfficeHours(getLiveOfficeHours('hi'));

    root.querySelectorAll('ul.gpn-arrow-list').forEach((ul) => {
      if (ul.hasAttribute('data-gpn-office-hours')) return;
      const txt = String(ul.textContent || '');
      const isEnOh = /Mon[–\-]Sat:/i.test(txt) && /Sun(?:day)?:/i.test(txt) && ul.children.length <= 3;
      const isHiOh = /सोम[–\-]शनि:/i.test(txt) && /रवि(?:वार)?:/i.test(txt) && ul.children.length <= 3;
      if (isEnOh && enParts.length) {
        ul.innerHTML = renderOfficeHoursListItems(enParts);
      } else if (isHiOh && hiParts.length) {
        ul.innerHTML = renderOfficeHoursListItems(hiParts);
      }
    });
  }

  /* ==========================================================================
   * 01. IST DATE FORMATTER (YYYY-MM-DD -> dd-MMM-yyyy)
   * ========================================================================== */
  function formatIsoToIstDisplay(iso) {
    const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return iso || '-';
    const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return m[3] + '-' + MON[Number(m[2]) - 1] + '-' + m[1];
  }

  function formatBatchTierLabel(rawTier) {
    return String(rawTier || '').trim().toUpperCase() === 'PREMIUM'
      ? 'Premium Batch (Max 12 Students)'
      : 'Standard Batch (20–25 Students)';
  }

  /* ==========================================================================
   * 02. IN-PAGE DIGITAL PREVIEW MODAL (ZERO PAGE LEAVE / ZERO FORM LOSS)
   * ========================================================================== */
  async function openDigitalPreviewModal(channel, catalogueUrl) {
    const safeCh = String(channel || '').toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (!safeCh) return;
    const hi = getLang() === 'hi';
    const catUrl = catalogueUrl || DEFAULT_CATALOGUE_URL;
    const titleMeta = PREVIEW_TITLES[safeCh];
    const title = titleMeta ? (hi ? titleMeta.hi : titleMeta.en) : (hi ? 'गाइडेड पाथ नोएडा जानकारी' : 'Guided Path Noida Info');

    openModal(title, loading(hi ? 'जानकारी लोड हो रही है...' : ('Loading ' + title + '...')), {
      size: 'lg',
      centeredZoom: true,
      footerHtml:
        '<a class="gpn-btn gpn-btn-ok gpn-btn-sm" href="' + esc(catUrl) + '" target="_blank" rel="noopener noreferrer">' +
          r2Icon(WA_ICO, 'whatsapp', 'gpn-r2-ico-xs') + '<span>' + (hi ? 'व्हाट्सएप फीस कैटलॉग' : 'Fee Catalogue') + '</span>' +
        '</a>' +
        '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnPrevBackToForm">' +
          (hi ? 'बंद करें' : 'Close') +
        '</button>'
    });

    const wireCloseBtn = () => {
      const backBtn = $('btnPrevBackToForm');
      if (backBtn) backBtn.addEventListener('click', () => closeModal(true));
    };
    wireCloseBtn();

    try {
      const ver = encodeURIComponent(GPN.VERSION || '2026.6.0');
      const resp = await fetch('./digital/' + safeCh + '.html?v=' + ver, { cache: 'no-cache' });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const rawHtml = await resp.text();
      const doc = new DOMParser().parseFromString(rawHtml, 'text/html');
      const root = doc.querySelector('#gpnDigitalContent, main.gpn-digital-article, main') || doc.body;
      root.querySelectorAll(
        'script, style, #gpnTopbarSlot, header, footer, nav, .gpn-no-print,' +
        '.gpn-topbar-wrap, .gpn-topbar, .gpn-install-tray, .gpn-back-bar, .gpn-standalone-backbar,' +
        '.dh-back-row, .dh-stage-head, .dh-stage-actions, .dh-stage-foot'
      ).forEach((n) => n.remove());
      root.querySelectorAll('a[data-i18n="back_hub"], a[data-i18n="back_home"]').forEach((a) => a.remove());

      const body = $('gpnModalBody');
      if (!body) return;
      body.innerHTML = '<div class="adm-preview-scroll gpn-policy-modal-content">' + root.innerHTML + '</div>';
      syncPreviewOfficeHoursAndLang(body);
      if (typeof GPN.hydrateDynamicSocials === 'function') GPN.hydrateDynamicSocials(body);
      sweepBrokenImages(body);
    } catch (err) {
      const body = $('gpnModalBody');
      if (!body) return;
      const liveHours = getLiveOfficeHours(hi ? 'hi' : 'en');
      const fallbackBody = safeCh === 'fees'
        ? '<div class="gpn-card gpn-m-0"><strong>GPN Center Fee Guide (Offline Coaching)</strong>' +
            '<ul class="gpn-arrow-list gpn-mt-sm gpn-text-sm">' +
              '<li>Anchored to student Date of Joining (DOJ) with 10-day IST comfort window.</li>' +
              '<li>Full monthly cycle settlement only (zero partial installments).</li>' +
              '<li>Standard (20–25 students) and Premium (max 12 students) batch tiers available.</li>' +
              '<li>Online-only accounts have &#8377;0 GPN Center Fee.</li>' +
            '</ul></div>'
        : '<div class="gpn-card gpn-m-0"><strong>Courses &amp; Center Information</strong>' +
            '<ul class="gpn-arrow-list gpn-mt-sm gpn-text-sm">' +
              '<li>Classes: Nursery – Class 12 (CBSE, UP Board, ICSE, NIOS).</li>' +
              '<li>Office Hours: ' + esc(liveHours) + '.</li>' +
              '<li>Sector 62, Nawada (Near Govt. School), Noida 201301.</li>' +
            '</ul></div>';
      body.innerHTML = fallbackBody;
      sweepBrokenImages(body);
    }
  }

  /* ==========================================================================
   * 03. PURE-WHITE A4 ADMISSION APPLICATION SLIP PDF (INSTITUTE LOGO gpn-logo1)
   * ========================================================================== */
  const SLIP_PRINT_CSS =
    '.slip-status{text-align:right;font-size:12px;}' +
    '.slip-note{font-size:11.5px;color:#475569;}' +
    '.slip-note-gap{margin-top:5px;}';

  function buildAdmissionSlipHtml(appId, submittedAt, sessionLabel, data) {
    const logoUrl = (GPN.URLS && GPN.URLS.INSTITUTE_LOGO) || 'https://assets.guidedpathnoida.in/gpn/gpn-logo1.jpg';
    const portalUrl = (GPN.URLS && GPN.URLS.PORTAL) || 'https://my.guidedpathnoida.in/';
    const refundUrl = (GPN.URLS && GPN.URLS.REFUNDS) || 'https://my.guidedpathnoida.in/digital/#refunds';
    const liveHoursEn = getLiveOfficeHours('en');

    const batchTier = String(data.batchTier || data.batch_tier || 'STANDARD').trim().toUpperCase();
    const quotedFee = Number(data.quotedMonthlyFee ?? data.quoted_monthly_fee ?? 0) || 0;
    const feeDisplay = quotedFee > 0
      ? ('<strong>' + esc(typeof formatINR === 'function' ? formatINR(quotedFee) : ('₹' + quotedFee)) + ' / month</strong>')
      : 'To be confirmed at Sector 62 center desk';

    const reqTag = data.isOnlineUpgrade
      ? 'Upgrade Existing Online Student to Offline + Online (BOTH)'
      : (data.isSiblingClaim ? 'Sibling Admission (Existing GPN Family)' : '');

    return (
      '<div class="hdr">' +
        '<div class="hdr-left">' +
          '<img src="' + esc(logoUrl) + '" alt="Guided Path Noida">' +
          '<div>' +
            '<h2>Guided Path Noida — Admission Application Slip</h2>' +
            '<div class="meta">Sector 62, Noida, Uttar Pradesh' + (sessionLabel ? (' • Session ' + esc(sessionLabel)) : '') + '</div>' +
            '<div class="meta">Application ID: <strong>' + esc(appId) + '</strong> &nbsp;•&nbsp; Submitted: <strong>' + esc(submittedAt || todayISTStr()) + '</strong></div>' +
          '</div>' +
        '</div>' +
        '<div class="slip-status">' +
          '<div><strong>Status:</strong> PENDING VERIFICATION</div>' +
          '<div><strong>Portal:</strong> ' + esc(portalUrl) + '</div>' +
        '</div>' +
      '</div>' +

      '<div class="box">' +
        '<h3>1. Personal Information</h3>' +
        '<table><tbody>' +
          '<tr><th>Student Name</th><td><strong>' + esc(data.studentName) + '</strong></td><th>Sex / DOB</th><td>' + esc(data.gender) + ' • ' + esc(formatIsoToIstDisplay(data.dob)) + '</td></tr>' +
          '<tr><th>Father / Guardian</th><td>' + esc(data.fatherName) + '</td><th>Mother Name</th><td>' + esc(data.motherName) + '</td></tr>' +
          '<tr><th>Father Occupation</th><td colspan="3">' + esc(data.fatherOccupation || '-') + '</td></tr>' +
        '</tbody></table>' +
      '</div>' +

      '<div class="box">' +
        '<h3>2. Academic Information &amp; Batch Tier</h3>' +
        '<table><tbody>' +
          '<tr><th>Class</th><td><strong>' + esc(data.className) + '</strong></td><th>Board</th><td>' + esc(data.board) + '</td></tr>' +
          '<tr><th>Batch Tier</th><td><strong>' + esc(formatBatchTierLabel(batchTier)) + '</strong></td><th>Monthly GPN Center Fee</th><td>' + feeDisplay + '</td></tr>' +
          '<tr><th>School Name</th><td>' + esc(data.schoolName) + '</td><th>Language Preference</th><td>' + esc(data.languagePref) + '</td></tr>' +
          (reqTag ? '<tr><th>Application Type</th><td colspan="3"><strong>' + esc(reqTag) + '</strong></td></tr>' : '') +
        '</tbody></table>' +
      '</div>' +

      '<div class="box">' +
        '<h3>3. Communication Details</h3>' +
        '<table><tbody>' +
          '<tr><th>Mobile</th><td>' + esc(data.parentPhone) + '</td><th>WhatsApp</th><td>' + esc(data.parentWhatsapp || data.parentPhone) + '</td></tr>' +
          '<tr><th>Email</th><td colspan="3">' + esc(data.parentEmail) + '</td></tr>' +
          '<tr><th>Current Address</th><td colspan="3">' + esc(data.currentAddress) + '</td></tr>' +
          (data.queries ? '<tr><th>Queries</th><td colspan="3">' + esc(data.queries) + '</td></tr>' : '') +
        '</tbody></table>' +
      '</div>' +

      '<div class="box slip-note">' +
        '<div><strong>Office Hours:</strong> ' + esc(liveHoursEn) + '</div>' +
        '<div class="slip-note-gap"><strong>Fee &amp; Refund Policy:</strong> <a href="' + esc(refundUrl) + '">' + esc(refundUrl) + '</a></div>' +
        '<div class="slip-note-gap">Please share Application ID <strong>' + esc(appId) + '</strong> at the Sector 62 Noida center desk to complete batch allotment and receive your Student &amp; Parent Welcome Kit.</div>' +
      '</div>'
    );
  }

  function printAdmissionSlip(appId, submittedAt, sessionLabel, data) {
    const html = buildAdmissionSlipHtml(appId, submittedAt, sessionLabel, data);
    printPureWhitePdf('GPN Admission Application — ' + appId, html, { extraCss: SLIP_PRINT_CSS });
  }

  global.GPN_ADM_DOCS = {
    WA_ICO,
    PRINT_ICO,
    DEFAULT_CATALOGUE_URL,
    formatIsoToIstDisplay,
    openDigitalPreviewModal,
    buildAdmissionSlipHtml,
    printAdmissionSlip
  };
})(window);
