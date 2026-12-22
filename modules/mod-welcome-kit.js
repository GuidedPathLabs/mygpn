/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.5.12 — Clean A4 Welcome Kit)
 * File: gpn-hub/modules/mod-welcome-kit.js
 * Dedicated 3-Way Language Selector Modal & Pure-White A4 Welcome Kit PDF
 * (English Only | हिन्दी Only | Bilingual English + हिन्दी)
 *
 * v2026.5.12 Fixes:
 *   - Restored exact clean 1-page A4 publication layout (single crisp header,
 *     single Student & Admission Details table, compact English credentials +
 *     steps, compact Hindi bullets directly below with zero redundant tables
 *     and zero forced page breaks).
 *   - Added strict scoped print/screen CSS (table-layout: fixed, word-break,
 *     full A4 width) so Android Print / Save PDF never overflows or crushes
 *     into a narrow left column.
 *   - Switched small modal icon to crisp 2px-stroke inline SVG (Option A).
 *   - Shared by Admin Students & Overview PDF Hub via window.GPN_WELCOME_KIT
 *     and window.GPN_ADMIN_PDF (preserving buildStudentReportCardHtml intact).
 * ============================================================================ */

(function () {
  'use strict';

  const {
    esc, formatINR, todayISTStr, toast, openModal, closeModal, printPureWhitePdf
  } = GPN.ui;

  const SVG_PRINT =
    '<svg class="gpn-svg-ico" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<polyline points="6 9 6 2 18 2 18 9"/>' +
      '<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>' +
      '<rect x="6" y="14" width="12" height="8"/>' +
    '</svg>';

  const PRINT_CSS =
    '<style>' +
      '@page{size:A4 portrait;margin:11mm;}' +
      'html,body{background:#FFFFFF !important;color:#111827 !important;margin:0;padding:0;width:100%;box-sizing:border-box;}' +
      '.wk-doc{width:100%;max-width:780px;margin:0 auto;box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Noto Sans Devanagari",Arial,sans-serif;color:#111827;}' +
      '.wk-doc *{box-sizing:border-box;}' +
      '.wk-doc .hdr{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-bottom:10px;margin-bottom:11px;border-bottom:2px solid #0A192F;flex-wrap:nowrap;}' +
      '.wk-doc .hdr-left{display:flex;align-items:center;gap:11px;min-width:0;flex:1 1 auto;}' +
      '.wk-doc .hdr-left img{width:54px;height:54px;min-width:54px;border-radius:50%;object-fit:cover;border:1.5px solid #0A192F;flex-shrink:0;}' +
      '.wk-doc .hdr h2{margin:0 0 3px;font-size:18px;font-weight:800;color:#0A192F;line-height:1.2;}' +
      '.wk-doc .hdr-right{text-align:right;font-size:11px;line-height:1.5;flex-shrink:0;}' +
      '.wk-doc .hdr-right a{color:#0A192F;font-weight:600;text-decoration:underline;}' +
      '.wk-doc .box{border:1px solid #CBD5E1;border-radius:6px;padding:10px 12px;margin-bottom:10px;background:#FFFFFF;page-break-inside:avoid;break-inside:avoid;}' +
      '.wk-doc h3{margin:0 0 7px;font-size:13.5px;font-weight:800;color:#0A192F;line-height:1.3;}' +
      '.wk-doc .meta{font-size:11px;color:#475569;line-height:1.45;}' +
      '.wk-doc table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:11.5px;background:#FFFFFF;}' +
      '.wk-doc th,.wk-doc td{border:1px solid #CBD5E1;padding:5.5px 7px;text-align:left;vertical-align:top;background:#FFFFFF;color:#111827;word-wrap:break-word;overflow-wrap:anywhere;}' +
      '.wk-doc th{background:#F8FAFC !important;color:#0A192F !important;font-weight:700;}' +
      '.wk-doc a{color:#0369A1;text-decoration:underline;overflow-wrap:anywhere;word-break:break-word;}' +
      '.wk-doc ol,.wk-doc ul{margin:7px 0 0;padding-left:18px;font-size:11.5px;line-height:1.48;color:#111827;}' +
      '.wk-doc li{margin-bottom:3px;}' +
      '.wk-doc .wk-links-row{margin-bottom:5px;font-size:11px;color:#334155;line-height:1.5;}' +
      '.wk-doc .wk-links-row strong{color:#0A192F;}' +
      '.wk-doc .wk-links-row a{color:#0A192F;}' +
      '.wk-tbl-wrap{width:100%;overflow-x:auto;}' +
      '@media screen and (max-width:560px){' +
        '.wk-doc .hdr{flex-wrap:wrap;}' +
        '.wk-doc .hdr-right{text-align:left;width:100%;padding-top:4px;}' +
      '}' +
      '@media print{' +
        '.wk-doc{max-width:none !important;width:100% !important;margin:0 !important;}' +
        '.wk-doc .hdr{flex-wrap:nowrap !important;}' +
        '.wk-doc .hdr-right{text-align:right !important;width:auto !important;}' +
        '.wk-tbl-wrap{overflow:visible !important;}' +
      '}' +
    '</style>';

  /* ==========================================================================
   * PUBLIC BUILDER (Exact Clean A4 Structure — 3-Way: BOTH | HI | EN)
   * ========================================================================== */
  function buildWelcomeKitHtml(d, langMode) {
    const mode = String(langMode || 'BOTH').toUpperCase();
    const showEn = mode === 'BOTH' || mode === 'EN';
    const showHi = mode === 'BOTH' || mode === 'HI';

    const b = (d && d.brand) || {};
    const st = (d && d.student) || {};
    const pr = (d && d.parent) || null;
    const lg = (d && d.loginGuide) || {};
    const pol = (d && d.policies) || {};
    const batches = Array.isArray(d && d.batches) ? d.batches : [];
    const contacts = Array.isArray(d && d.supportContacts) ? d.supportContacts : [];

    const logoUrl = b.logo || (GPN.URLS && GPN.URLS.LOGO) || 'https://assets.guidedpathnoida.in/gpn/gpn-logo1.jpg';
    const portalUrl = b.portalUrl || (GPN.URLS && GPN.URLS.PORTAL) || 'https://my.guidedpathnoida.in/';
    const portalBase = String(portalUrl).replace(/\/+$/, '');
    const scheduleUrl = portalBase + '/schedule.html';
    const resourcesUrl = portalBase + '/resources.html';
    const estoreUrl = b.estoreUrl || (portalBase + '/estore.html');
    const ytUrl = b.youtube || (GPN.URLS && GPN.URLS.YOUTUBE) || 'https://youtube.com/@GPNPathshala';
    const webUrl = b.website || (GPN.URLS && GPN.URLS.WEBSITE) || 'https://www.guidedpathnoida.in';

    const stuLoginUrl = lg.studentLoginUrl || (portalBase + '/login.html?role=student');
    const parLoginUrl = lg.parentLoginUrl || (portalBase + '/login.html?role=parent');
    const isOnline = String(st.Mode || '').toUpperCase() === 'ONLINE';
    const dojStr = st.DOJ || st.Date_Of_Joining || '-';

    const batchLine = batches.length
      ? batches.map((bt) => {
          const name = bt.Batch_Name || bt.batch_name || '';
          const days = bt.Days_Schedule || bt.days_schedule || '';
          const timing = bt.Timing || bt.timing || '';
          const extra = [days, timing].filter(Boolean).join(', ');
          return esc(name) + (extra ? ' (' + esc(extra) + ')' : '');
        }).filter(Boolean).join(' • ')
      : (st.Batch_Name ? esc(st.Batch_Name) : '');

    /* 1. Single Crisp Header (Matches Original Clean Layout) */
    const header =
      '<div class="hdr">' +
        '<div class="hdr-left">' +
          '<img src="' + esc(logoUrl) + '" alt="Guided Path Noida">' +
          '<div>' +
            '<h2>' + esc(b.name || 'Guided Path Noida') + '</h2>' +
            '<div class="meta">' + esc(b.address || 'Sector 62, Noida, Uttar Pradesh') + ' • Session ' + esc(b.session || '2026-27') + '</div>' +
            '<div class="meta">Issued: ' + esc(b.issuedDate || todayISTStr()) + ' • Official Student &amp; Parent Welcome Kit</div>' +
          '</div>' +
        '</div>' +
        '<div class="hdr-right">' +
          '<div><strong>Portal:</strong> <a href="' + esc(portalUrl) + '">' + esc(portalUrl) + '</a></div>' +
          '<div><strong>YouTube:</strong> <a href="' + esc(ytUrl) + '">@GPNPathshala</a></div>' +
        '</div>' +
      '</div>';

    /* 2. Single Compact Student & Admission Details Table */
    const profileTbl =
      '<div class="box">' +
        '<h3>Student &amp; Admission Details</h3>' +
        '<div class="wk-tbl-wrap"><table><tbody>' +
          '<tr>' +
            '<th style="width:22%">Student ID</th><td style="width:28%"><strong>' + esc(st.Student_ID || '-') + '</strong></td>' +
            '<th style="width:22%">Student Name</th><td style="width:28%"><strong>' + esc(st.Student_Name || '-') + '</strong></td>' +
          '</tr>' +
          '<tr>' +
            '<th>Class / Board</th><td>' + esc(st.Class || '-') + ' (' + esc(st.Board || 'CBSE') + ')</td>' +
            '<th>Coaching Mode</th><td>' + esc(st.Mode || 'OFFLINE') + '</td>' +
          '</tr>' +
          '<tr>' +
            '<th>Father / Guardian</th><td>' + esc(st.Father_Name || '-') + '</td>' +
            '<th>Date of Joining</th><td>' + esc(dojStr) + '</td>' +
          '</tr>' +
          '<tr>' +
            '<th>Parent Mobile</th><td>' + esc(st.Parent_Phone || (pr && pr.Parent_Phone) || '-') + '</td>' +
            '<th>GPN Center Fees</th><td>' + (isOnline ? 'Online Mode (Per-Test / Bundle)' : (formatINR(st.Monthly_Fee || 0) + ' / month')) + '</td>' +
          '</tr>' +
          '<tr><th>School</th><td colspan="3">' + esc(st.School_Name || '-') + '</td></tr>' +
        '</tbody></table></div>' +
        (batchLine ? '<div class="meta" style="margin-top:6px"><strong>Assigned Batch(es):</strong> ' + batchLine + '</div>' : '') +
      '</div>';

    /* 3. English Portal Credentials & First-Time Steps */
    const enSection = showEn ? (
      '<div class="box">' +
        '<h3>Portal Login Credentials &amp; First-Time Steps (English)</h3>' +
        '<div class="wk-tbl-wrap"><table>' +
          '<colgroup><col style="width:17%"><col style="width:39%"><col style="width:15%"><col style="width:29%"></colgroup>' +
          '<thead><tr><th>Account</th><th>Login URL</th><th>Login ID</th><th>One-Time Onboarding Code</th></tr></thead>' +
          '<tbody>' +
            '<tr>' +
              '<td><strong>Student Portal</strong></td>' +
              '<td><a href="' + esc(stuLoginUrl) + '">' + esc(stuLoginUrl) + '</a></td>' +
              '<td><strong>' + esc(lg.studentId || st.Student_ID || '-') + '</strong></td>' +
              '<td>' +
                (lg.studentTempPassword
                  ? '<strong>' + esc(lg.studentTempPassword) + '</strong><div class="meta">Auto-wiped after first password change</div>'
                  : '<span class="meta">' + esc(lg.studentPasswordStatus || 'Already changed by user') + '</span>') +
              '</td>' +
            '</tr>' +
            (pr ? (
              '<tr>' +
                '<td><strong>Parent Portal</strong></td>' +
                '<td><a href="' + esc(parLoginUrl) + '">' + esc(parLoginUrl) + '</a></td>' +
                '<td><strong>' + esc(pr.Parent_ID || '-') + '</strong>' + (pr.Parent_Phone ? '<div class="meta">or ' + esc(pr.Parent_Phone) + '</div>' : '') + '</td>' +
                '<td>' +
                  (lg.parentTempPassword
                    ? '<strong>' + esc(lg.parentTempPassword) + '</strong><div class="meta">Auto-wiped after first password change</div>'
                    : '<span class="meta">' + esc(lg.parentPasswordStatus || 'Already changed by user') + '</span>') +
                '</td>' +
              '</tr>'
            ) : '') +
          '</tbody>' +
        '</table></div>' +
        '<ol>' +
          '<li>Open <strong>' + esc(portalUrl) + '</strong> on mobile or computer and tap Student or Parent.</li>' +
          '<li>Sign in with your ID and the one-time onboarding code above. Immediately set your personal 8+ character password.</li>' +
          '<li><strong>GPN Center Fees Policy:</strong> ' + esc(pol.feePolicy || ('Monthly GPN Center Fees are strictly anchored to your Date of Joining (' + dojStr + '). Due date is Day 10 of each cycle. Full cycle payment only — partial payments are not accepted.')) + '</li>' +
          '<li><strong>Online Exams:</strong> ' + esc(pol.examPolicy || 'Dual-window exam tokens are non-refundable once unlocked, missed, or expired. See full policy: ' + (pol.refundsUrl || (portalBase + '/digital/#refunds'))) + '</li>' +
        '</ol>' +
      '</div>'
    ) : '';

    /* 4. Compact Hindi Section (Clean Bullets Directly Below — Zero Redundant Table) */
    const hiSection = showHi ? (
      '<div class="box">' +
        '<h3>पोर्टल लॉगिन विवरण और दिशा-निर्देश (हिन्दी)</h3>' +
        '<p style="margin:0 0 6px;font-size:11.5px;line-height:1.45">गाइडेड पाथ नोएडा (Guided Path Noida) परिवार में आपका हार्दिक स्वागत है। छात्र और अभिभावक नीचे दिए गए विवरण से अपना पोर्टल लॉगिन कर सकते हैं:</p>' +
        '<ul>' +
          '<li><strong>Student Portal:</strong> Student ID <strong>' + esc(lg.studentId || st.Student_ID || '-') + '</strong>' +
            (lg.studentTempPassword ? ' | वन-टाइम कोड: <strong>' + esc(lg.studentTempPassword) + '</strong>' : ' (व्यक्तिगत पासवर्ड सक्रिय है)') + '</li>' +
          (pr ? (
            '<li><strong>Parent Portal:</strong> Parent ID <strong>' + esc(pr.Parent_ID || '-') + '</strong>' +
              (pr.Parent_Phone ? ' (या मोबाइल ' + esc(pr.Parent_Phone) + ')' : '') +
              (lg.parentTempPassword ? ' | वन-टाइम कोड: <strong>' + esc(lg.parentTempPassword) + '</strong>' : ' (व्यक्तिगत पासवर्ड सक्रिय है)') + '</li>'
          ) : '') +
          '<li>पहली बार लॉगिन करने पर कम से कम 8 अक्षरों का अपना नया निजी पासवर्ड बनाना अनिवार्य है। पासवर्ड बदलते ही यह अस्थायी कोड स्वतः समाप्त हो जाएगा।</li>' +
          '<li><strong>GPN Center Fees नियम:</strong> मासिक फीस छात्र के Date of Joining (DOJ) से जुड़ी होती है। देय तिथि हर चक्र के दिन 10 को होती है तथा पूरे माह की पूर्ण फीस एक साथ जमा करनी होती है।</li>' +
          '<li><strong>ऑनलाइन परीक्षा नियम:</strong> ऑनलाइन टेस्ट के टोकन समाप्त या छूट जाने पर कोई ऑटो-रिफंड नहीं मिलता।</li>' +
        '</ul>' +
      '</div>'
    ) : '';

    /* 5. Compact Official Links, Center Address, Office Hours & Faculty Support */
    const linksBox =
      '<div class="box">' +
        '<h3>Official Links &amp; Faculty Support</h3>' +
        '<div class="wk-links-row">' +
          '<strong>Policies &amp; Info Hub:</strong> ' +
          '<a href="' + esc(pol.feesUrl || (GPN.URLS && GPN.URLS.FEES) || (portalBase + '/digital/#fees')) + '">Fee Guide</a> • ' +
          '<a href="' + esc(pol.refundsUrl || (GPN.URLS && GPN.URLS.REFUNDS) || (portalBase + '/digital/#refunds')) + '">Refund Policy</a> • ' +
          '<a href="' + esc(pol.examRulesUrl || (GPN.URLS && GPN.URLS.EXAM_RULES) || (portalBase + '/digital/#exam-rules')) + '">Online Exam Rules</a> • ' +
          '<a href="' + esc(pol.privacyUrl || (GPN.URLS && GPN.URLS.PRIVACY) || (portalBase + '/digital/#privacy')) + '">Privacy Policy</a> • ' +
          '<a href="' + esc(pol.contactUrl || (GPN.URLS && GPN.URLS.CONTACT) || (portalBase + '/digital/#contact')) + '">Contact &amp; Locate</a>' +
        '</div>' +
        '<div class="wk-links-row">' +
          '<strong>Study Resources:</strong> ' +
          '<a href="' + esc(scheduleUrl) + '">Live Class Schedule</a> • ' +
          '<a href="' + esc(resourcesUrl) + '">Free Resources Hub</a> • ' +
          '<a href="' + esc(webUrl) + '">www.GuidedPathNoida.in</a> • ' +
          '<a href="' + esc(ytUrl) + '">YouTube (@GPNPathshala)</a> • ' +
          '<a href="' + esc(estoreUrl) + '">GPN Study E-Store</a>' +
        '</div>' +
        '<div class="wk-links-row">' +
          '<strong>Center &amp; Office Hours:</strong> Sector 62, Nawada (Near Govt. School), Noida 201301 | Mon–Sat: 8:00 AM – 10:00 PM | Sun: 10:00 AM – 8:00 PM' +
        '</div>' +
        (contacts.length
          ? '<div class="wk-links-row" style="margin-bottom:0"><strong>Support Contacts:</strong> ' +
              contacts.map((c) => esc(c.fullName || c.displayName) + (c.email ? ' (' + esc(c.email) + ')' : '')).join(' | ') +
            '</div>'
          : '') +
      '</div>';

    return PRINT_CSS + '<div class="wk-doc">' + header + profileTbl + enSection + hiSection + linksBox + '</div>';
  }

  /* ==========================================================================
   * 3-WAY LANGUAGE SELECTOR MODAL (English Only | हिन्दी Only | Bilingual)
   * ========================================================================== */
  function openWelcomeKitModal(studentId, studentName, prefetchedData) {
    const sid = String(studentId || '').trim();
    if (!sid) {
      toast('Student ID is required to generate Welcome Kit PDF.', 'warn');
      return;
    }

    const html =
      '<p class="gpn-muted" style="margin:0 0 12px;font-size:0.86rem">' +
        'Generate the official Pure-White A4 Welcome Kit PDF for <strong>' + esc(studentName || sid) + ' (' + esc(sid) + ')</strong>. ' +
        'Includes Student &amp; Parent login IDs, unused one-time onboarding codes (or "Already changed by user"), live links, and Sector 62 office details.' +
      '</p>' +
      '<div class="gpn-act-grid">' +
        '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnAdmWkEn">English Only</button>' +
        '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnAdmWkHi">हिन्दी Only</button>' +
        '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" style="grid-column:1/-1" id="btnAdmWkBoth">' + SVG_PRINT + '<span>Bilingual (English + हिन्दी)</span></button>' +
      '</div>' +
      '<div id="admWkStatus" class="gpn-muted gpn-mt-sm" style="font-size:0.78rem;text-align:center;min-height:18px"></div>';

    openModal('Print Welcome Kit PDF — ' + sid, html, {
      titleHtml: SVG_PRINT + '<span>Print Welcome Kit PDF (' + esc(sid) + ')</span>',
      size: 'sm',
      centeredZoom: true
    });

    let busy = false;
    const btns = [
      document.getElementById('btnAdmWkEn'),
      document.getElementById('btnAdmWkHi'),
      document.getElementById('btnAdmWkBoth')
    ].filter(Boolean);
    const statusEl = document.getElementById('admWkStatus');

    async function launch(mode) {
      if (busy) return;
      busy = true;
      btns.forEach((b) => { b.disabled = true; });
      if (statusEl) statusEl.textContent = 'Preparing Pure-White A4 Welcome Kit PDF...';

      let data = prefetchedData || null;
      if (!data) {
        const res = await GPN.api('reports.welcomeKit', { studentId: sid });
        if (!res || !res.ok || !res.data) {
          busy = false;
          btns.forEach((b) => { b.disabled = false; });
          if (statusEl) statusEl.textContent = '';
          toast((res && res.error) || 'Could not load Welcome Kit details.', 'err');
          return;
        }
        data = res.data;
      }

      closeModal(true);
      const suffix = mode === 'EN' ? 'EN' : (mode === 'HI' ? 'HI' : 'Bilingual');
      printPureWhitePdf('Welcome Kit — ' + sid + ' (' + suffix + ')', buildWelcomeKitHtml(data, mode));
    }

    const bEn = document.getElementById('btnAdmWkEn');
    const bHi = document.getElementById('btnAdmWkHi');
    const bBoth = document.getElementById('btnAdmWkBoth');
    if (bEn) bEn.addEventListener('click', () => launch('EN'));
    if (bHi) bHi.addEventListener('click', () => launch('HI'));
    if (bBoth) bBoth.addEventListener('click', () => launch('BOTH'));
  }

  /* Register dedicated namespace + safely upgrade GPN_ADMIN_PDF without losing Report Card builder */
  window.GPN_WELCOME_KIT = {
    openWelcomeKitModal,
    buildWelcomeKitHtml
  };
  window.GPN_ADMIN_PDF = Object.assign(window.GPN_ADMIN_PDF || {}, {
    openWelcomeKitModal,
    buildWelcomeKitHtml
  });
})();
