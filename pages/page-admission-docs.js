/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/pages/page-admission-docs.js
 * Role: Pass 4B (File 4A) — Companion for Offline Admission Form (admission.html)
 *       - In-Page Digital Policy/Course Preview Modal (zero page leave / zero form loss)
 *       - IST dd-MMM-yyyy Date Formatter
 *       - Pure-White A4 Admission Application Slip PDF Builder (gpn-logo1.jpg)
 * Requires: assets/gpn-boot.js + CORE_SCRIPTS (window.GPN)
 * Exposes: window.GPN_ADM_DOCS (consumed by pages/page-admission.js)
 * Rules: Zero injected stylesheets, zero inline styling, 4 honest button
 *        variants only (OBS-21 P0), real Pass 1 CSS classes, strictly < 25 KB.
 * ============================================================================ */

(function (global) {
  'use strict';

  const GPN = global.GPN;
  if (!GPN || !GPN.ui) return;

  const {
    esc, printPureWhitePdf, todayISTStr,
    openModal, closeModal, loading, r2Icon, sweepBrokenImages
  } = GPN.ui;

  const $ = (id) => document.getElementById(id);

  const WA_ICO = typeof GPN.r2SocialUrl === 'function'
    ? GPN.r2SocialUrl('whatsapp.png')
    : 'https://assets.guidedpathnoida.in/social/whatsapp.png';

  const PRINT_ICO = (GPN.URLS && GPN.URLS.ICON_PRINT) ||
    (typeof GPN.r2IconUrl === 'function' ? GPN.r2IconUrl('icon-print.png') : '');

  const DEFAULT_CATALOGUE_URL = (GPN.URLS && GPN.URLS.WHATSAPP_CATALOGUE) || 'https://wa.me/c/919599411511';

  const PREVIEW_TITLES = {
    courses: 'Courses & Batches',
    fees: 'GPN Center Fee Guide',
    refunds: 'Refund & Cancellation Policy',
    privacy: 'Privacy Policy',
    contact: 'Contact & Directions'
  };

  /* ==========================================================================
   * 01. IST DATE FORMATTER (YYYY-MM-DD -> dd-MMM-yyyy)
   * ========================================================================== */
  function formatIsoToIstDisplay(iso) {
    const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return iso || '-';
    const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return m[3] + '-' + MON[Number(m[2]) - 1] + '-' + m[1];
  }

  /* ==========================================================================
   * 02. IN-PAGE DIGITAL PREVIEW MODAL (ZERO PAGE LEAVE / ZERO FORM LOSS)
   * ========================================================================== */
  async function openDigitalPreviewModal(channel, catalogueUrl) {
    const safeCh = String(channel || '').toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (!safeCh) return;
    const catUrl = catalogueUrl || DEFAULT_CATALOGUE_URL;
    const title = PREVIEW_TITLES[safeCh] || 'Guided Path Noida Info';
    openModal(title, loading('Loading ' + title + '...'), { size: 'lg' });

    const footHtml =
      '<hr class="gpn-divider">' +
      '<div class="gpn-between">' +
        '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnPrevBackToForm">&laquo; Back to Admission Form</button>' +
        '<a class="gpn-btn gpn-btn-sm" href="' + esc(catUrl) + '" target="_blank" rel="noopener noreferrer">' +
          r2Icon(WA_ICO, 'whatsapp', 'gpn-r2-ico-xs') + '<span>WhatsApp Fee Catalogue</span>' +
        '</a>' +
      '</div>';

    try {
      const resp = await fetch('./digital/' + safeCh + '.html', { cache: 'no-cache' });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const rawHtml = await resp.text();
      const doc = new DOMParser().parseFromString(rawHtml, 'text/html');
      doc.querySelectorAll('script, style, #gpnTopbarSlot, footer, .gpn-no-print').forEach((n) => n.remove());
      const inner = (doc.querySelector('main') || doc.body).innerHTML;
      const body = $('gpnModalBody');
      if (!body) return;
      body.innerHTML = '<div class="adm-preview-scroll">' + inner + '</div>' + footHtml;
      sweepBrokenImages(body);
      const backBtn = $('btnPrevBackToForm');
      if (backBtn) backBtn.addEventListener('click', () => closeModal(true));
    } catch (err) {
      const body = $('gpnModalBody');
      if (!body) return;
      const fallbackBody = safeCh === 'fees'
        ? '<div class="gpn-card gpn-m-0"><strong>GPN Center Fee Guide (Offline Coaching)</strong>' +
            '<ul class="gpn-arrow-list gpn-mt-sm gpn-text-sm">' +
              '<li>Anchored to student Date of Joining (DOJ) with 10-day IST grace period.</li>' +
              '<li>Full monthly cycle settlement only (zero partial installments).</li>' +
              '<li>Online-only accounts have &#8377;0 GPN Center Fee.</li>' +
              '<li>Use WhatsApp Fee Catalogue for class-wise enquiries.</li>' +
            '</ul></div>'
        : '<div class="gpn-card gpn-m-0"><strong>Courses &amp; Batches</strong>' +
            '<ul class="gpn-arrow-list gpn-mt-sm gpn-text-sm">' +
              '<li>Classes: Nursery – Class 12 (CBSE, UP Board, ICSE, NIOS).</li>' +
              '<li>Office Hours: Mon–Sat 8:00 AM – 10:00 PM | Sun 10:00 AM – 8:00 PM.</li>' +
              '<li>Sector 62, Noida center.</li>' +
            '</ul></div>';
      body.innerHTML = fallbackBody + footHtml;
      sweepBrokenImages(body);
      const b = $('btnPrevBackToForm');
      if (b) b.addEventListener('click', () => closeModal(true));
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
        '<h3>2. Academic Information</h3>' +
        '<table><tbody>' +
          '<tr><th>Class</th><td><strong>' + esc(data.className) + '</strong></td><th>Board</th><td>' + esc(data.board) + '</td></tr>' +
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
        '<div><strong>Office Hours:</strong> Mon–Sat: 8:00 AM – 10:00 PM &nbsp;|&nbsp; Sun: 10:00 AM – 8:00 PM</div>' +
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
