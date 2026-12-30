/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.1 / CSS 2026.6.3)
 * File: gpn-hub/modules/mod-admin-overview-pdf.js
 * Role: PDF Hub & Logs Companion for mod-admin-overview.js
 * - Shared Pure-White A4 Print Builders (Welcome Kit fallback, Student Report
 *   Card, and window.GPN_ADMIN_PDF export using INSTITUTE_LOGO gpn-logo1.jpg
 *   and live Admin-editable Office Hours via GPN.ui.getOfficeHours)
 * - Tab 2: Official Pure-White A4 PDF Hub (Welcome Kit, Report Card, Fee
 *   Summary, Attendance Register with IST date pickers, E-Store Sales)
 * - Tab 4: User Error Reports & System Activity Audit Log with readable
 *   .gpn-col-desc Description/Details columns (zero mid-word wrapping) and
 *   nowrap table action buttons
 * Rules: Zero JS-injected stylesheets, zero visual inline style attributes,
 * 4 honest button variants only (.gpn-btn / -primary / -ok / -danger).
 * Exposes: window.GPN_ADMIN_OVERVIEW_PDF & window.GPN_ADMIN_PDF
 * ============================================================================ */

(function (global) {
  'use strict';

  const {
    esc, formatINR, formatDateIST, todayISTStr, statusBadge, classOptionsHtml,
    toast, openModal, closeModal, confirm: confirmDialog,
    printPureWhitePdf, loading, empty, skeletonCards
  } = GPN.ui;

  const U = GPN.URLS || {};
  const FALLBACK_OFFICE_HOURS_EN = 'Mon–Sat: 8:00 AM – 10:00 PM | Sun: 10:00 AM – 8:00 PM';
  const FALLBACK_OFFICE_HOURS_HI = 'सोम–शनि: सुबह 8:00 – रात 10:00 | रवि: सुबह 10:00 – रात 8:00';
  const PRINT_PORTRAIT_CSS =
    '@page{size:A4 portrait;margin:11mm;}' +
    'table{width:100%;border-collapse:collapse;table-layout:fixed;}' +
    'th,td{word-wrap:break-word;overflow-wrap:break-word;}' +
    '.doc-right{text-align:right;font-size:11px;}' +
    '.doc-hi-note{margin:0;font-size:12px;}';

  function svgIco(name, cls) {
    const M = global.GPN_ADMIN_OVERVIEW_MAINT;
    if (M && typeof M.svgIco === 'function') return M.svgIco(name, cls);
    return '';
  }

  function getPrintLogo(brandLogo) {
    return brandLogo || U.INSTITUTE_LOGO || U.LOGO || 'https://assets.guidedpathnoida.in/gpn/gpn-logo1.jpg';
  }

  function getLiveOfficeHours(lang, brand) {
    const isHi = String(lang || 'en').toLowerCase() === 'hi';
    if (brand && typeof brand === 'object') {
      if (
        typeof GPN.ui.setOfficeHours === 'function' &&
        (brand.officeHoursEn || brand.officeHoursHi || brand.OFFICE_HOURS_EN || brand.OFFICE_HOURS_HI || brand.officeHours)
      ) {
        GPN.ui.setOfficeHours(brand);
      }
      const nested = (brand.officeHours && typeof brand.officeHours === 'object') ? brand.officeHours : null;
      const direct = isHi
        ? (brand.officeHoursHi || brand.OFFICE_HOURS_HI || (nested && (nested.hi || nested.HI)))
        : (brand.officeHoursEn || brand.OFFICE_HOURS_EN || (typeof brand.officeHours === 'string' ? brand.officeHours : (nested && (nested.en || nested.EN))));
      if (direct && String(direct).trim()) return String(direct).trim();
    }
    if (typeof GPN.ui.getOfficeHours === 'function') {
      return GPN.ui.getOfficeHours(isHi ? 'hi' : 'en');
    }
    return isHi
      ? (GPN.OFFICE_HOURS_HI || FALLBACK_OFFICE_HOURS_HI)
      : (GPN.OFFICE_HOURS || FALLBACK_OFFICE_HOURS_EN);
  }

  function formatRoleLabel(roleRaw) {
    const raw = String(roleRaw || '').trim();
    if (!raw) return '';
    if (raw.toUpperCase() === 'SUPER_ADMIN') return 'Super Admin';
    if (GPN.ui && typeof GPN.ui.humanLabel === 'function') return GPN.ui.humanLabel(raw);
    return raw.toLowerCase().replace(/_/g, ' ').replace(/\b[a-z]/g, (c) => c.toUpperCase());
  }

  function fmtDateSafe(val) {
    if (!val || val === '-') return '-';
    if (typeof formatDateIST === 'function') {
      const f = formatDateIST(val);
      if (f) return f;
    }
    return String(val);
  }

  /* ==========================================================================
   * 01. PURE-WHITE A4 WELCOME KIT FALLBACK & STUDENT REPORT CARD BUILDERS
   * ========================================================================== */
  function buildWelcomeKitHtml(d, langMode) {
    if (global.GPN_WELCOME_KIT && typeof global.GPN_WELCOME_KIT.buildWelcomeKitHtml === 'function') {
      return global.GPN_WELCOME_KIT.buildWelcomeKitHtml(d, langMode);
    }
    const mode = String(langMode || 'BOTH').toUpperCase();
    const showEn = mode === 'BOTH' || mode === 'EN';
    const showHi = mode === 'BOTH' || mode === 'HI';
    const b = (d && d.brand) || {};
    const st = (d && d.student) || {};
    const pr = (d && d.parent) || null;
    const lg = (d && d.loginGuide) || {};
    const pol = (d && d.policies) || {};
    const portalUrl = b.portalUrl || U.PORTAL || 'https://my.guidedpathnoida.in/';
    const portalBase = String(portalUrl).replace(/\/+$/, '');
    const dojStr = fmtDateSafe(st.DOJ || '-');
    const liveHoursEn = getLiveOfficeHours('en', b);

    return (
      '<div class="hdr"><div class="hdr-left"><img src="' + esc(getPrintLogo(b.logo)) + '" alt="Guided Path Noida">' +
        '<div><h2>' + esc(b.name || 'Guided Path Noida') + '</h2>' +
        '<div class="meta">' + esc(b.address || 'Sector 62, Noida, Uttar Pradesh') + ' &middot; Session ' + esc(b.session || '2026-27') + '</div>' +
        '<div class="meta">Issued (IST): ' + esc(fmtDateSafe(b.issuedDate || todayISTStr())) + ' &middot; Official Student &amp; Parent Welcome Kit</div></div></div>' +
        '<div class="doc-right"><div><strong>Portal:</strong> <a href="' + esc(portalUrl) + '">' + esc(portalUrl) + '</a></div>' +
        '<div><strong>YouTube:</strong> <a href="' + esc(b.youtube || U.YOUTUBE) + '">@GPNPathshala</a></div></div></div>' +
      '<div class="box"><h3>Student &amp; Admission Details</h3><table><tbody>' +
        '<tr><th>Student ID</th><td><strong>' + esc(st.Student_ID || '-') + '</strong></td><th>Student Name</th><td><strong>' + esc(st.Student_Name || '-') + '</strong></td></tr>' +
        '<tr><th>Class / Board</th><td>' + esc(st.Class || '-') + ' (' + esc(st.Board || 'CBSE') + ')</td><th>Coaching Mode</th><td>' + esc(st.Mode || 'OFFLINE') + '</td></tr>' +
        '<tr><th>Father / Guardian</th><td>' + esc(st.Father_Name || '-') + '</td><th>Date of Joining (IST)</th><td>' + esc(dojStr) + '</td></tr>' +
        '<tr><th>Parent Mobile</th><td>' + esc(st.Parent_Phone || '-') + '</td><th>GPN Center Fees</th><td>' + (String(st.Mode || '').toUpperCase() === 'ONLINE' ? 'Online Mode (Per-Test / Bundle)' : (formatINR(st.Monthly_Fee || 0) + ' / month')) + '</td></tr>' +
        '<tr><th>School</th><td colspan="3">' + esc(st.School_Name || '-') + '</td></tr>' +
      '</tbody></table></div>' +
      (showEn
        ? '<div class="box"><h3>Portal Login Credentials (English)</h3><table><tbody>' +
            '<tr><th>Student ID</th><td><strong>' + esc(lg.studentId || st.Student_ID || '-') + '</strong></td><th>One-Time Code</th><td>' + esc(lg.studentTempPassword || lg.studentPasswordStatus || 'Already changed by user') + '</td></tr>' +
            (pr ? '<tr><th>Parent ID</th><td><strong>' + esc(pr.Parent_ID || '-') + '</strong></td><th>One-Time Code</th><td>' + esc(lg.parentTempPassword || lg.parentPasswordStatus || 'Already changed by user') + '</td></tr>' : '') +
          '</tbody></table></div>'
        : '') +
      (showHi
        ? '<div class="box"><h3>पोर्टल लॉगिन विवरण (हिन्दी)</h3><p class="doc-hi-note">Student ID: <strong>' + esc(lg.studentId || st.Student_ID || '-') + '</strong>' + (pr ? ' | Parent ID: <strong>' + esc(pr.Parent_ID || '-') + '</strong>' : '') + ' — पहली बार लॉगिन पर अपना 8+ अक्षरों का नया निजी पासवर्ड सेट करें।</p></div>'
        : '') +
      '<div class="box"><div class="meta"><strong>Official Links:</strong> <a href="' + esc(portalBase + '/schedule.html') + '">Live Schedule</a> &middot; <a href="' + esc(portalBase + '/resources.html') + '">Resources Hub</a> &middot; <a href="' + esc(pol.refundsUrl || U.REFUNDS) + '">Refund Policy</a> &middot; Sector 62, Noida | ' + esc(liveHoursEn) + '</div></div>'
    );
  }

  async function openWelcomeKitModal(studentId, studentName) {
    if (global.GPN_WELCOME_KIT && typeof global.GPN_WELCOME_KIT.openWelcomeKitModal === 'function') {
      return global.GPN_WELCOME_KIT.openWelcomeKitModal(studentId, studentName);
    }
    const html =
      '<p class="gpn-muted gpn-mt-0 gpn-mb gpn-text-sm">Generate a clean Pure-White A4 Welcome Kit PDF for <strong>' + esc(studentName || studentId) + ' (' + esc(studentId) + ')</strong>.</p>' +
      '<div class="gpn-stack-sm">' +
        '<div class="gpn-btn-pair">' +
          '<button type="button" class="gpn-btn gpn-btn-sm" id="btnOvWkEn">English Only</button>' +
          '<button type="button" class="gpn-btn gpn-btn-sm" id="btnOvWkHi">हिन्दी Only</button>' +
        '</div>' +
        '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm gpn-btn-block" id="btnOvWkBoth">' + svgIco('print', 'gpn-svg-ico-sm') + '<span>Bilingual (English + हिन्दी)</span></button>' +
      '</div>';

    openModal('Print Welcome Kit PDF — ' + studentId, html, {
      titleHtml: svgIco('print', 'gpn-svg-ico-sm') + '<span>Print Welcome Kit PDF (' + esc(studentId) + ')</span>',
      size: 'sm',
      centeredZoom: true
    });

    const run = async (lang) => {
      const res = await GPN.api('reports.welcomeKit', { studentId });
      if (!res.ok) { toast(res.error || 'Could not generate Welcome Kit.', 'err'); return; }
      closeModal(true);
      printPureWhitePdf('Welcome Kit — ' + studentId, buildWelcomeKitHtml(res.data, lang), { extraCss: PRINT_PORTRAIT_CSS });
    };
    const bEn = document.getElementById('btnOvWkEn');
    const bHi = document.getElementById('btnOvWkHi');
    const bBoth = document.getElementById('btnOvWkBoth');
    if (bEn) bEn.addEventListener('click', () => run('EN'));
    if (bHi) bHi.addEventListener('click', () => run('HI'));
    if (bBoth) bBoth.addEventListener('click', () => run('BOTH'));
  }

  function buildStudentReportCardHtml(d) {
    const b = (d && d.brand) || {};
    const st = (d && d.student) || {};
    const att = (d && d.attendance) || { total: 0, present: 0, pct: 0 };
    const offScores = Array.isArray(d && d.offlineScores) ? d.offlineScores : [];
    const onScores = Array.isArray(d && d.onlineScores) ? d.onlineScores : [];
    const remarks = Array.isArray(d && d.remarks) ? d.remarks : [];
    const isOnlineOnly = String(st.Mode || 'OFFLINE').toUpperCase() === 'ONLINE';
    const liveHoursEn = getLiveOfficeHours('en', b);
    const renderChart = typeof GPN.ui.renderSvgTrendChart === 'function'
      ? GPN.ui.renderSvgTrendChart
      : (() => '');

    const trendPts = offScores.map((sc) => ({
      date: fmtDateSafe(sc.Date || sc.Test_Date || ''),
      label: sc.Title || sc.Month_Label || 'Test',
      pct: Number(sc.Pct || 0),
      type: sc.Test_Type || 'MINOR'
    }));

    return (
      '<div class="hdr"><div class="hdr-left"><img src="' + esc(getPrintLogo(b.logo)) + '" alt="Guided Path Noida">' +
        '<div><h2>' + esc(b.name || 'Guided Path Noida') + ' — Academic Report Card</h2>' +
        '<div class="meta">Session: ' + esc(b.session || '2026-27') + ' &middot; Generated (IST): ' + esc(fmtDateSafe((d && d.generatedAt) || todayISTStr())) + '</div>' +
      '</div></div></div>' +
      '<div class="box"><table><tbody>' +
        '<tr><th>Student Name</th><td><strong>' + esc(st.Student_Name || '-') + '</strong></td><th>Student ID</th><td><strong>' + esc(st.Student_ID || '-') + '</strong></td></tr>' +
        '<tr><th>Class / Board</th><td>' + esc(st.Class || '-') + ' (' + esc(st.Board || 'CBSE') + ')</td><th>Mode / Batch</th><td>' + esc(st.Mode || '-') + (!isOnlineOnly && st.Batch_Name ? ' &middot; ' + esc(st.Batch_Name) : '') + '</td></tr>' +
        '<tr><th>Father / Guardian</th><td>' + esc(st.Father_Name || '-') + '</td><th>' + (isOnlineOnly ? 'Online Exams' : 'Attendance') + '</th><td><strong>' + (isOnlineOnly ? esc(onScores.length) : (esc(att.present) + '/' + esc(att.total) + ' (' + esc(att.pct) + '%)')) + '</strong></td></tr>' +
      '</tbody></table></div>' +
      (!isOnlineOnly && trendPts.length
        ? '<div class="box"><h3>Offline Performance Trend (Minor vs. Major Tests)</h3>' + renderChart(trendPts, { printMode: true }) + '</div>'
        : '') +
      (!isOnlineOnly
        ? '<div class="box"><h3>Offline Center Monthly 5-Test Scores (' + offScores.length + ')</h3>' +
          (offScores.length
            ? '<table><thead><tr><th>Date (IST)</th><th>Month</th><th>Test</th><th>Type</th><th>Marks</th><th>%</th></tr></thead><tbody>' +
              offScores.map((s) => '<tr><td>' + esc(fmtDateSafe(s.Date)) + '</td><td>' + esc(s.Month_Label || '-') + '</td><td>' + esc(s.Title) + '</td><td>' + esc(s.Test_Type) + '</td><td>' + esc(s.Marks) + '/' + esc(s.Max) + '</td><td><strong>' + esc(s.Pct) + '%</strong></td></tr>').join('') +
              '</tbody></table>'
            : '<div class="meta">No offline test scores recorded for this session.</div>') +
          '</div>'
        : '') +
      '<div class="box"><h3>Online Assessment Results (' + onScores.length + ')</h3>' +
        (onScores.length
          ? '<table><thead><tr><th>Date (IST)</th><th>Assessment</th><th>Type</th><th>Marks</th><th>%</th></tr></thead><tbody>' +
            onScores.map((s) => '<tr><td>' + esc(fmtDateSafe(s.Date)) + '</td><td>' + esc(s.Title) + '</td><td>' + esc(s.Test_Type) + '</td><td>' + esc(s.Marks) + '/' + esc(s.Max) + '</td><td><strong>' + esc(s.Pct) + '%</strong></td></tr>').join('') +
            '</tbody></table>'
          : '<div class="meta">No published online exam results for this session.</div>') +
      '</div>' +
      (remarks.length
        ? '<div class="box"><h3>Faculty Badges &amp; Remarks</h3><ul>' +
          remarks.slice(0, 12).map((r) => '<li><strong>' + esc(r.Title) + '</strong> (' + esc(r.Type) + '): ' + esc(r.Message || '') + '</li>').join('') +
          '</ul></div>'
        : '') +
      '<div class="box"><div class="meta"><strong>Office Hours:</strong> ' + esc(liveHoursEn) + ' &middot; www.GuidedPathNoida.in</div></div>'
    );
  }

  /* Never overwrite mod-welcome-kit.js if already loaded */
  global.GPN_ADMIN_PDF = Object.assign(global.GPN_ADMIN_PDF || {}, {
    openWelcomeKitModal: (global.GPN_WELCOME_KIT && global.GPN_WELCOME_KIT.openWelcomeKitModal) || openWelcomeKitModal,
    buildWelcomeKitHtml: (global.GPN_WELCOME_KIT && global.GPN_WELCOME_KIT.buildWelcomeKitHtml) || buildWelcomeKitHtml,
    buildStudentReportCardHtml
  });

  /* ==========================================================================
   * 02. TAB 2: OFFICIAL PURE-WHITE A4 PDF HUB
   * ========================================================================== */
  async function renderPdfHub(el) {
    el.innerHTML = skeletonCards(3);
    const [stRes, bRes, admRes] = await Promise.all([
      GPN.api('master.students.list', { status: 'ACTIVE' }),
      GPN.api('offline.batches.list', { status: 'ALL' }),
      GPN.api('master.admins.list')
    ]);

    const students = (stRes.ok && stRes.data && stRes.data.students) || [];
    const batches = (bRes.ok && bRes.data && bRes.data.batches) || [];
    const admins = ((admRes.ok && admRes.data && admRes.data.admins) || []).filter((a) => String(a.Admin_Status).toUpperCase() === 'ACTIVE');

    const stuOpts = students.map((s) =>
      '<option value="' + esc(s.Student_ID) + '">' + esc(s.Student_ID) + ' — ' + esc(s.Student_Name) + ' (' + esc(s.Class) + ')</option>'
    ).join('');

    el.innerHTML =
      '<div class="gpn-card gpn-mb">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + svgIco('print') + '<span>Official Pure-White A4 PDF Hub</span></h3>' +
          '<span class="gpn-badge gpn-badge-gold">Zero Dark Ink Waste</span>' +
        '</div>' +
        '<p class="gpn-muted gpn-mt-0">All documents render on clean Pure-White A4 layouts with Institute Logo branding, clickable policy links, and Hindi Devanagari support.</p>' +
      '</div>' +

      '<div class="gpn-grid gpn-grid-2">' +

        '<div class="gpn-card">' +
          '<h4 class="gpn-card-title gpn-mb-sm">1. 3-Way Bilingual Welcome Kit PDF</h4>' +
          '<p class="gpn-muted gpn-mt-0">Admin-only clean A4 onboarding kit with auto-wiping one-time codes for Student &amp; Parent.</p>' +
          '<div class="gpn-field"><label for="pdfWkStu">Select Student</label><select class="gpn-select" id="pdfWkStu">' + (stuOpts || '<option value="">No active students</option>') + '</select></div>' +
          '<div class="gpn-field gpn-mt-sm"><label for="pdfWkLang">Language Mode</label><select class="gpn-select" id="pdfWkLang"><option value="BOTH">Both हिन्दी + English</option><option value="HI">हिन्दी Only</option><option value="EN">English Only</option></select></div>' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-mt" id="btnPdfWk">' + svgIco('print', 'gpn-svg-ico-xs') + '<span>Print Welcome Kit PDF</span></button>' +
        '</div>' +

        '<div class="gpn-card">' +
          '<h4 class="gpn-card-title gpn-mb-sm">2. Dual-Board Student Report Card PDF</h4>' +
          '<p class="gpn-muted gpn-mt-0">Offline Monthly 5-Tests + Online Exams + Pure-SVG Minor/Major trend chart.</p>' +
          '<div class="gpn-field"><label for="pdfRcStu">Select Student</label><select class="gpn-select" id="pdfRcStu">' + (stuOpts || '<option value="">No active students</option>') + '</select></div>' +
          '<div class="gpn-field gpn-mt-sm"><label for="pdfRcSess">Session Filter (Optional)</label><input class="gpn-input" id="pdfRcSess" placeholder="ALL or 2026-27" value="ALL"></div>' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-mt" id="btnPdfRc">' + svgIco('print', 'gpn-svg-ico-xs') + '<span>Print Report Card PDF</span></button>' +
        '</div>' +

        '<div class="gpn-card">' +
          '<h4 class="gpn-card-title gpn-mb-sm">3. GPN Center Fee &amp; Overdue Summary PDF</h4>' +
          '<p class="gpn-muted gpn-mt-0">Filtered collection or overdue roster with live digital/#refunds link.</p>' +
          '<div class="gpn-form-row">' +
            '<div class="gpn-field"><label for="pdfFeeSt">Status</label><select class="gpn-select" id="pdfFeeSt"><option value="OVERDUE">OVERDUE</option><option value="UNPAID">UNPAID</option><option value="PAID">PAID</option><option value="ALL">ALL</option></select></div>' +
            '<div class="gpn-field"><label for="pdfFeeCls">Class</label><select class="gpn-select" id="pdfFeeCls">' + classOptionsHtml('ALL', { includeAll: true }) + '</select></div>' +
          '</div>' +
          '<div class="gpn-form-row gpn-mt-sm">' +
            '<div class="gpn-field"><label for="pdfFeeT">Faculty</label><select class="gpn-select" id="pdfFeeT"><option value="ALL">All Faculty</option>' + admins.map((a) => '<option value="' + esc(a.Admin_ID) + '">' + esc(a.Display_Name) + '</option>').join('') + '</select></div>' +
            '<div class="gpn-field"><label for="pdfFeeB">Batch</label><select class="gpn-select" id="pdfFeeB"><option value="ALL">All Batches</option>' + batches.map((b) => '<option value="' + esc(b.Batch_Name) + '">' + esc(b.Batch_Name) + '</option>').join('') + '</select></div>' +
          '</div>' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-mt" id="btnPdfFee">' + svgIco('print', 'gpn-svg-ico-xs') + '<span>Print Fee Summary PDF</span></button>' +
        '</div>' +

        '<div class="gpn-card">' +
          '<h4 class="gpn-card-title gpn-mb-sm">4. Attendance Register &amp; E-Store Sales PDFs</h4>' +
          '<div class="gpn-field"><label for="pdfAttBatch">Offline Batch</label><select class="gpn-select" id="pdfAttBatch"><option value="ALL">All Batches</option>' + batches.map((b) => '<option value="' + esc(b.Batch_ID) + '">' + esc(b.Batch_Name) + ' (' + esc(b.Class) + ')</option>').join('') + '</select></div>' +
          '<div class="gpn-form-row gpn-mt-sm">' +
            '<div class="gpn-field"><label for="pdfAttFrom">From Date (dd-MMM-yyyy)</label><input class="gpn-input" id="pdfAttFrom" data-gpn-date="1" placeholder="01-Dec-2026"></div>' +
            '<div class="gpn-field"><label for="pdfAttTo">To Date (dd-MMM-yyyy)</label><input class="gpn-input" id="pdfAttTo" data-gpn-date="1" placeholder="' + esc(todayISTStr()) + '"></div>' +
          '</div>' +
          '<div class="gpn-flex gpn-mt">' +
            '<button type="button" class="gpn-btn gpn-btn-primary" id="btnPdfAtt">' + svgIco('print', 'gpn-svg-ico-xs') + '<span>Attendance Register PDF</span></button>' +
            '<button type="button" class="gpn-btn" id="btnPdfEst">' + svgIco('print', 'gpn-svg-ico-xs') + '<span>E-Store Sales PDF</span></button>' +
          '</div>' +
        '</div>' +

      '</div>';

    if (typeof GPN.initDatePickers === 'function') GPN.initDatePickers(el);

    el.querySelector('#btnPdfWk').addEventListener('click', async () => {
      const sid = el.querySelector('#pdfWkStu').value;
      if (!sid) { toast('Select a student first.', 'warn'); return; }
      const res = await GPN.api('reports.welcomeKit', { studentId: sid });
      if (!res.ok) { toast(res.error || 'Failed to build Welcome Kit.', 'err'); return; }
      const builder = (global.GPN_WELCOME_KIT && global.GPN_WELCOME_KIT.buildWelcomeKitHtml) || buildWelcomeKitHtml;
      printPureWhitePdf('Welcome Kit — ' + sid, builder(res.data, el.querySelector('#pdfWkLang').value), { extraCss: PRINT_PORTRAIT_CSS });
    });

    el.querySelector('#btnPdfRc').addEventListener('click', async () => {
      const sid = el.querySelector('#pdfRcStu').value;
      if (!sid) { toast('Select a student first.', 'warn'); return; }
      const res = await GPN.api('reports.studentCard', { studentId: sid, sessionLabel: el.querySelector('#pdfRcSess').value.trim() || 'ALL' });
      if (!res.ok) { toast(res.error || 'Failed to build Report Card.', 'err'); return; }
      printPureWhitePdf('Report Card — ' + sid, buildStudentReportCardHtml(res.data), { extraCss: PRINT_PORTRAIT_CSS });
    });

    el.querySelector('#btnPdfFee').addEventListener('click', async () => {
      const res = await GPN.api('reports.feeSummary', {
        status: el.querySelector('#pdfFeeSt').value,
        className: el.querySelector('#pdfFeeCls').value,
        teacherId: el.querySelector('#pdfFeeT').value,
        batchName: el.querySelector('#pdfFeeB').value
      });
      if (!res.ok) { toast(res.error || 'Failed to load Fee Summary.', 'err'); return; }
      const fd = res.data || {};
      const list = fd.cycles || [];
      const tot = fd.totals || {};
      const html =
        '<div class="hdr"><div class="hdr-left"><img src="' + esc(getPrintLogo()) + '" alt="Guided Path Noida">' +
          '<div><h2>Guided Path Noida — GPN Center Fee Summary</h2>' +
          '<div class="meta">Session ' + esc(fd.session || '2026-27') + ' &middot; Generated (IST): ' + esc(fmtDateSafe(fd.generatedAt || todayISTStr())) + '</div></div></div></div>' +
        '<div class="box"><strong>Paid:</strong> ' + formatINR(tot.paidSum) + ' (' + (tot.paidCount || 0) + ' cycles) &nbsp;|&nbsp; <strong>Unpaid:</strong> ' + formatINR(tot.unpaidSum) + ' (' + (tot.unpaidCount || 0) + ' cycles)' +
          '<div class="meta">Refund Policy: <a href="' + esc(fd.refundsUrl || U.REFUNDS) + '">' + esc(fd.refundsUrl || U.REFUNDS) + '</a></div></div>' +
        '<table><thead><tr><th>Cycle</th><th>Student</th><th>Due Date (IST)</th><th>Fee</th><th>Status</th><th>Receipt / Ref</th></tr></thead><tbody>' +
          list.map((c) => '<tr><td>' + esc(c.Cycle_Label) + '</td><td><strong>' + esc(c.Student_Name) + '</strong> (' + esc(c.Student_ID) + ')</td><td>' + esc(fmtDateSafe(c.Due_Date)) + '</td><td>' + formatINR(c.Cycle_Fee) + '</td><td>' + esc(c.Payment_Status) + '</td><td>' + esc(c.Receipt_No || c.Payment_Method || '-') + '</td></tr>').join('') +
        '</tbody></table>';
      printPureWhitePdf('GPN Center Fee Summary', html, { extraCss: PRINT_PORTRAIT_CSS });
    });

    el.querySelector('#btnPdfAtt').addEventListener('click', async () => {
      const res = await GPN.api('reports.attendanceSummary', {
        batchId: el.querySelector('#pdfAttBatch').value,
        dateFrom: el.querySelector('#pdfAttFrom').value.trim(),
        dateTo: el.querySelector('#pdfAttTo').value.trim()
      });
      if (!res.ok) { toast(res.error || 'Failed to load Attendance.', 'err'); return; }
      const ad = res.data || {};
      const t = ad.totals || {};
      const list = ad.attendance || [];
      const html =
        '<div class="hdr"><div class="hdr-left"><img src="' + esc(getPrintLogo()) + '" alt="Guided Path Noida">' +
          '<div><h2>Guided Path Noida — Offline Attendance Register</h2>' +
          '<div class="meta">Session ' + esc(ad.session || '2026-27') + ' &middot; Generated (IST): ' + esc(fmtDateSafe(ad.generatedAt || todayISTStr())) + '</div></div></div></div>' +
        '<div class="box">Total: <strong>' + (t.total || 0) + '</strong> &middot; Present: <strong>' + (t.present || 0) + '</strong> &middot; Absent: <strong>' + (t.absent || 0) + '</strong> &middot; Late: <strong>' + (t.late || 0) + '</strong> &middot; Leave: <strong>' + (t.leave || 0) + '</strong></div>' +
        '<table><thead><tr><th>Date (IST)</th><th>Batch</th><th>Student ID</th><th>Status</th><th>Remarks</th></tr></thead><tbody>' +
          list.slice(0, 400).map((r) => '<tr><td>' + esc(fmtDateSafe(r.Date)) + '</td><td>' + esc(r.Batch_ID) + '</td><td>' + esc(r.Student_ID) + '</td><td><strong>' + esc(r.Status) + '</strong></td><td>' + esc(r.Remarks || '-') + '</td></tr>').join('') +
        '</tbody></table>';
      printPureWhitePdf('GPN Attendance Register', html, { extraCss: PRINT_PORTRAIT_CSS });
    });

    el.querySelector('#btnPdfEst').addEventListener('click', async () => {
      const res = await GPN.api('reports.estoreSales', {});
      if (!res.ok) { toast(res.error || 'Failed to load E-Store sales.', 'err'); return; }
      const ed = res.data || {};
      const list = ed.orders || [];
      const html =
        '<div class="hdr"><div class="hdr-left"><img src="' + esc(getPrintLogo()) + '" alt="Guided Path Noida">' +
          '<div><h2>Guided Path Noida — E-Store Paid Sales Report</h2>' +
          '<div class="meta">Orders: ' + ((ed.totals && ed.totals.orderCount) || 0) + ' &middot; Total Revenue: ' + formatINR((ed.totals && ed.totals.totalRevenue) || 0) + '</div></div></div></div>' +
        '<table><thead><tr><th>Order ID</th><th>Date (IST)</th><th>Buyer</th><th>Product</th><th>Amount</th><th>Method</th></tr></thead><tbody>' +
          list.map((o) => '<tr><td>' + esc(o.Order_ID) + '</td><td>' + esc(fmtDateSafe(o.Order_Date)) + '</td><td>' + esc(o.Customer_Name) + ' (' + esc(o.Buyer_ID) + ')</td><td>' + esc(o.Product_Name) + '</td><td><strong>' + formatINR(o.Amount_Paid) + '</strong></td><td>' + esc(o.Method || o.Order_Source) + '</td></tr>').join('') +
        '</tbody></table>';
      printPureWhitePdf('GPN E-Store Sales Report', html, { extraCss: PRINT_PORTRAIT_CSS });
    });
  }

  /* ==========================================================================
   * 03. TAB 4: USER ERROR REPORTS & SYSTEM ACTIVITY AUDIT LOG
   * ========================================================================== */
  async function renderErrorsAndActivity(el, isSuper) {
    el.innerHTML =
      '<div class="gpn-card gpn-mb">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + svgIco('alert') + '<span>User Error Reports</span></h3>' +
          '<div class="gpn-flex">' +
            '<select class="gpn-select" id="errFilterSt"><option value="OPEN">OPEN</option><option value="RESOLVED">RESOLVED</option><option value="ALL">ALL</option></select>' +
            (isSuper ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm" id="btnPurgeErr">' + svgIco('trash', 'gpn-svg-ico-xs') + '<span>Purge Resolved</span></button>' : '') +
            (isSuper ? '<button type="button" class="gpn-btn gpn-btn-sm" id="btnArch90">' + svgIco('archive', 'gpn-svg-ico-xs') + '<span>Archive &gt;90d Logs</span></button>' : '') +
          '</div>' +
        '</div>' +
        '<div id="errListWrap">' + loading('Loading error reports...') + '</div>' +
      '</div>' +

      '<div class="gpn-card">' +
        '<div class="gpn-card-header"><h3 class="gpn-card-title">' + svgIco('clipboard') + '<span>System Activity Audit Log (PostgreSQL gpn_central)</span></h3></div>' +
        '<div class="gpn-filter-bar gpn-mb">' +
          '<input class="gpn-input gpn-flex-1" id="actSearch" placeholder="Search action, actor ID, details...">' +
          '<input class="gpn-input" id="actActor" placeholder="Actor ID (e.g. T0001)">' +
          '<select class="gpn-select" id="actLimit"><option value="50">Last 50</option><option value="100" selected>Last 100</option><option value="250">Last 250</option></select>' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnActLoad">Filter</button>' +
        '</div>' +
        '<div id="actListWrap">' + loading('Loading activity log...') + '</div>' +
      '</div>';

    async function loadErrors() {
      const wrap = el.querySelector('#errListWrap');
      const res = await GPN.api('master.errors.list', { status: el.querySelector('#errFilterSt').value });
      if (!res.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error) + '</div>'; return; }
      const list = (res.data && res.data.errorReports) || [];
      if (!list.length) { wrap.innerHTML = empty('No error reports in this view.'); return; }

      wrap.innerHTML =
        '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>ID &amp; Time</th><th>User</th><th>Page / Section</th><th class="gpn-col-desc">Description</th><th>Status</th><th class="gpn-col-actions">Action</th></tr></thead><tbody>' +
        list.map((r) => {
          const isOpen = String(r.Status || 'OPEN').toUpperCase() === 'OPEN';
          return (
            '<tr>' +
              '<td><strong>' + esc(r.Report_ID) + '</strong><div class="gpn-muted gpn-text-xs">' + esc(r.Reported_At) + '</div></td>' +
              '<td>' + esc(r.User_ID || 'Guest') + '<div class="gpn-muted gpn-text-xs">' + esc(formatRoleLabel(r.User_Role)) + '</div></td>' +
              '<td>' + esc(r.Page || '-') + '<div class="gpn-muted gpn-text-xs">' + esc(r.Tab_Module || '') + '</div></td>' +
              '<td class="gpn-col-desc">' + esc(r.Description) + '</td>' +
              '<td>' + statusBadge(r.Status) + (r.Resolved_At ? '<div class="gpn-muted gpn-text-xs">' + esc(r.Resolved_By) + ' &middot; ' + esc(r.Resolved_At) + '</div>' : '') + '</td>' +
              '<td class="gpn-col-actions"><div class="gpn-table-actions">' +
                '<button type="button" class="gpn-btn ' + (isOpen ? 'gpn-btn-ok' : '') + ' gpn-btn-xs btnResErr" data-id="' + esc(r.Report_ID) + '" data-next="' + (isOpen ? 'RESOLVED' : 'OPEN') + '">' + (isOpen ? 'Resolve' : 'Reopen') + '</button>' +
                (isSuper ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnDelErr" data-id="' + esc(r.Report_ID) + '">Delete</button>' : '') +
              '</div></td>' +
            '</tr>'
          );
        }).join('') +
        '</tbody></table></div>';

      wrap.querySelectorAll('.btnResErr').forEach((b) => {
        b.addEventListener('click', async () => {
          const r = await GPN.api('master.errors.resolve', { reportId: b.dataset.id, status: b.dataset.next });
          if (r.ok) { toast('Report ' + b.dataset.id + ' -> ' + b.dataset.next, 'ok'); loadErrors(); }
          else toast(r.error || 'Failed.', 'err');
        });
      });

      wrap.querySelectorAll('.btnDelErr').forEach((b) => {
        b.addEventListener('click', async () => {
          const r = await GPN.api('master.errors.purgeResolved', { reportId: b.dataset.id });
          if (r.ok) { toast('Deleted ' + b.dataset.id, 'ok'); loadErrors(); }
          else toast(r.error || 'Delete failed.', 'err');
        });
      });
    }

    async function loadActivity() {
      const wrap = el.querySelector('#actListWrap');
      const res = await GPN.api('master.activity.list', {
        search: el.querySelector('#actSearch').value.trim(),
        actorId: el.querySelector('#actActor').value.trim() || 'ALL',
        limit: Number(el.querySelector('#actLimit').value) || 100
      });
      if (!res.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error) + '</div>'; return; }
      const list = (res.data && res.data.activity) || [];
      if (!list.length) { wrap.innerHTML = empty('No activity log entries match your filter.'); return; }

      wrap.innerHTML =
        '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Timestamp (IST)</th><th>Actor</th><th>Action</th><th class="gpn-col-desc">Details</th></tr></thead><tbody>' +
        list.map((a) =>
          '<tr><td class="gpn-nowrap">' + esc(a.Timestamp) + '</td><td><strong>' + esc(a.User_ID) + '</strong> <span class="gpn-muted">(' + esc(formatRoleLabel(a.Role)) + ')</span></td><td><code>' + esc(a.Action) + '</code></td><td class="gpn-col-desc">' + esc(a.Details) + '</td></tr>'
        ).join('') +
        '</tbody></table></div>';
    }

    el.querySelector('#errFilterSt').addEventListener('change', loadErrors);
    el.querySelector('#btnActLoad').addEventListener('click', loadActivity);
    el.querySelector('#actSearch').addEventListener('keydown', (e) => { if (e.key === 'Enter') loadActivity(); });

    const btnPurge = el.querySelector('#btnPurgeErr');
    if (btnPurge) {
      btnPurge.addEventListener('click', async () => {
        const ok = await confirmDialog('Purge All Resolved Reports?', 'Permanently delete every RESOLVED error report row?', { danger: true });
        if (!ok) return;
        const r = await GPN.api('master.errors.purgeResolved', {});
        if (r.ok) { toast('Purged ' + (r.data.deletedCount || 0) + ' resolved report(s).', 'ok'); loadErrors(); }
        else toast(r.error || 'Purge failed.', 'err');
      });
    }

    const btnArch = el.querySelector('#btnArch90');
    if (btnArch) {
      btnArch.addEventListener('click', async () => {
        const ok = await confirmDialog('Archive Logs Older Than 90 Days?', 'Archives 90+ day old Activity, Resolved Errors, and VPS PostgreSQL webhook_log rows out of active gpn_central tables into a Cloudflare R2 Encrypted Vault snapshot.');
        if (!ok) return;
        const r = await GPN.api('maintenance.logs.archiveNow', {});
        if (r.ok) { toast('Archived ' + (r.data.totalArchived || 0) + ' old log rows.', 'ok'); loadErrors(); loadActivity(); }
        else toast(r.error || 'Archive failed.', 'err');
      });
    }

    loadErrors();
    loadActivity();
  }

  /* ==========================================================================
   * 04. EXPORT COMPANION NAMESPACE
   * ========================================================================== */
  global.GPN_ADMIN_OVERVIEW_PDF = {
    PRINT_PORTRAIT_CSS,
    buildWelcomeKitHtml,
    openWelcomeKitModal,
    buildStudentReportCardHtml,
    renderPdfHub,
    renderErrorsAndActivity
  };
})(window);
