/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.5.16 — Mobile-Safe Welcome Kit)
 * File: gpn-hub/modules/mod-welcome-kit.js
 * Dedicated 3-Way Language Selector Modal & Pure-White A4 Welcome Kit PDF
 * (English Only | हिन्दी Only | Bilingual English + हिन्दी)
 *
 * v2026.5.16 Fixes:
 * - Fixed narrow-mobile mid-word wrapping on the 4-column Student/Admission
 *   and Portal Credentials tables (removed global overflow-wrap: anywhere;
 *   IDs/codes/phones locked with white-space: nowrap; URL breaking isolated
 *   strictly to a.wk-url).
 * - Added responsive stacked card-row layout at screen <= 640px so Android
 *   phones display clean Label | Value rows with zero mid-word splitting and
 *   zero clipping, while @media print & tablet/desktop retain the exact crisp
 *   1-page Pure-White A4 publication tables.
 * - Added absolute fallback logo onerror handler for isolated print windows.
 * - Preserved Option A 2px-stroke inline SVG, 3-way language modal,
 *   window.GPN_WELCOME_KIT, and window.GPN_ADMIN_PDF (buildStudentReportCardHtml
 *   preserved intact).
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
      '@page{size:A4 portrait;margin:10mm;}' +
      'html,body{background:#FFFFFF !important;color:#111827 !important;margin:0;padding:0;width:100%;box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact;}' +
      '.wk-doc{width:100%;max-width:780px;margin:0 auto;box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Noto Sans Devanagari",Arial,sans-serif;color:#111827;}' +
      '.wk-doc *{box-sizing:border-box;}' +
      '.wk-doc .hdr{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-bottom:9px;margin-bottom:10px;border-bottom:2px solid #0A192F;flex-wrap:nowrap;}' +
      '.wk-doc .hdr-left{display:flex;align-items:center;gap:11px;min-width:0;flex:1 1 auto;}' +
      '.wk-doc .hdr-left img{width:52px;height:52px;min-width:52px;border-radius:50%;object-fit:cover;border:1.5px solid #0A192F;flex-shrink:0;background:#FFFFFF;}' +
      '.wk-doc .hdr h2{margin:0 0 2px;font-size:17.5px;font-weight:800;color:#0A192F;line-height:1.2;}' +
      '.wk-doc .hdr-right{text-align:right;font-size:10.8px;line-height:1.48;flex-shrink:0;}' +
      '.wk-doc .hdr-right a{color:#0A192F;font-weight:600;text-decoration:underline;}' +
      '.wk-doc .box{border:1px solid #CBD5E1;border-radius:6px;padding:9px 11px;margin-bottom:9px;background:#FFFFFF;page-break-inside:avoid;break-inside:avoid;}' +
      '.wk-doc h3{margin:0 0 7px;font-size:13px;font-weight:800;color:#0A192F;line-height:1.3;}' +
      '.wk-doc .meta{font-size:10.4px;color:#475569;line-height:1.4;margin-top:2px;}' +
      '.wk-doc table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:11px;line-height:1.38;background:#FFFFFF;}' +
      '.wk-doc th,.wk-doc td{border:1px solid #CBD5E1;padding:5px 7px;text-align:left;vertical-align:top;background:#FFFFFF;color:#111827;word-break:normal;overflow-wrap:break-word;hyphens:none;}' +
      '.wk-doc th{background:#F1F5F9 !important;color:#0A192F !important;font-weight:700;}' +
      '.wk-doc .wk-nowrap{white-space:nowrap;font-variant-numeric:tabular-nums;}' +
      '.wk-doc .wk-id{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-weight:800;white-space:nowrap;color:#0A192F;font-size:11px;}' +
      '.wk-doc .wk-code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-weight:800;white-space:nowrap;color:#0A192F;font-size:11px;background:#F1F5F9;border:1px solid #CBD5E1;border-radius:3px;padding:1px 5px;display:inline-block;}' +
      '.wk-doc a{color:#0369A1;text-decoration:underline;}' +
      '.wk-doc a.wk-url{overflow-wrap:anywhere;word-break:break-all;font-size:10.5px;line-height:1.35;}' +
      '.wk-doc .wk-val{display:block;min-width:0;}' +
      '.wk-doc ol,.wk-doc ul{margin:7px 0 0;padding-left:18px;font-size:11px;line-height:1.44;color:#111827;}' +
      '.wk-doc li{margin-bottom:3px;}' +
      '.wk-doc .wk-links-row{margin-bottom:4px;font-size:10.6px;color:#334155;line-height:1.48;}' +
      '.wk-doc .wk-links-row strong{color:#0A192F;}' +
      '.wk-doc .wk-links-row a{color:#0A192F;}' +
      '.wk-tbl-wrap{width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch;}' +
      /* Clean Stacked Rows on Narrow Mobile Screens — Zero Mid-Word Splitting */
      '@media screen and (max-width:640px){' +
        '.wk-doc{padding:8px 10px;}' +
        '.wk-doc .hdr{flex-wrap:wrap;}' +
        '.wk-doc .hdr-right{text-align:left;width:100%;padding-top:4px;}' +
        '.wk-tbl-wrap{overflow-x:visible;}' +
        '.wk-doc table.wk-profile-tbl,.wk-doc table.wk-profile-tbl tbody{display:block;width:100%;}' +
        '.wk-doc table.wk-profile-tbl tr{display:grid;grid-template-columns:40% 60%;border:1px solid #CBD5E1;border-radius:5px;overflow:hidden;margin-bottom:6px;background:#FFFFFF;}' +
        '.wk-doc table.wk-profile-tbl tr:last-child{margin-bottom:0;}' +
        '.wk-doc table.wk-profile-tbl th,.wk-doc table.wk-profile-tbl td{display:block;width:100% !important;border:none;border-bottom:1px solid #E2E8F0;padding:6px 8px;font-size:11.5px;}' +
        '.wk-doc table.wk-profile-tbl th{background:#F1F5F9 !important;border-right:1px solid #E2E8F0;}' +
        '.wk-doc table.wk-profile-tbl tr > :nth-last-child(-n+2){border-bottom:none;}' +
        '.wk-doc table.wk-creds-tbl{display:block;width:100%;border:none;}' +
        '.wk-doc table.wk-creds-tbl colgroup,.wk-doc table.wk-creds-tbl thead{display:none;}' +
        '.wk-doc table.wk-creds-tbl tbody{display:block;width:100%;}' +
        '.wk-doc table.wk-creds-tbl tr{display:block;border:1px solid #CBD5E1;border-radius:5px;margin-bottom:8px;overflow:hidden;background:#FFFFFF;}' +
        '.wk-doc table.wk-creds-tbl tr:last-child{margin-bottom:0;}' +
        '.wk-doc table.wk-creds-tbl td{display:grid;grid-template-columns:38% 62%;gap:8px;width:100% !important;border:none;border-bottom:1px solid #E2E8F0;padding:6.5px 9px;align-items:start;font-size:11.5px;}' +
        '.wk-doc table.wk-creds-tbl td:last-child{border-bottom:none;}' +
        '.wk-doc table.wk-creds-tbl td::before{content:attr(data-label);font-weight:700;color:#0A192F;font-size:11px;line-height:1.35;}' +
        '.wk-doc table.wk-creds-tbl td.wk-acct-cell{display:block;background:#F1F5F9 !important;color:#0A192F;font-size:12px;font-weight:800;padding:6px 9px;}' +
        '.wk-doc table.wk-creds-tbl td.wk-acct-cell::before{content:none;display:none;}' +
      '}' +
      /* Locked Pure-White 4-Column A4 Publication Layout */
      '@media print{' +
        '.wk-doc{max-width:none !important;width:100% !important;margin:0 !important;padding:0 !important;}' +
        '.wk-doc .hdr{flex-wrap:nowrap !important;}' +
        '.wk-doc .hdr-right{text-align:right !important;width:auto !important;padding-top:0 !important;}' +
        '.wk-tbl-wrap{overflow:visible !important;}' +
        '.wk-doc table.wk-profile-tbl,.wk-doc table.wk-creds-tbl{display:table !important;width:100% !important;table-layout:fixed !important;border-collapse:collapse !important;}' +
        '.wk-doc table.wk-creds-tbl colgroup{display:table-column-group !important;}' +
        '.wk-doc table.wk-creds-tbl thead{display:table-header-group !important;}' +
        '.wk-doc table.wk-profile-tbl tbody,.wk-doc table.wk-creds-tbl tbody{display:table-row-group !important;}' +
        '.wk-doc table.wk-profile-tbl tr,.wk-doc table.wk-creds-tbl tr{display:table-row !important;border:none !important;border-radius:0 !important;margin:0 !important;}' +
        '.wk-doc table.wk-profile-tbl th,.wk-doc table.wk-profile-tbl td,.wk-doc table.wk-creds-tbl th,.wk-doc table.wk-creds-tbl td{display:table-cell !important;width:auto !important;border:1px solid #CBD5E1 !important;padding:5px 6.5px !important;background:#FFFFFF !important;font-size:10.8px !important;}' +
        '.wk-doc table.wk-profile-tbl th,.wk-doc table.wk-creds-tbl th{background:#F1F5F9 !important;color:#0A192F !important;}' +
        '.wk-doc table.wk-creds-tbl td.wk-acct-cell{background:#FFFFFF !important;font-size:10.8px !important;}' +
        '.wk-doc table.wk-creds-tbl td::before{content:none !important;display:none !important;}' +
        '.wk-doc table.wk-profile-tbl th.wk-col-lbl{width:21% !important;}' +
        '.wk-doc table.wk-profile-tbl td.wk-col-val{width:29% !important;}' +
      '}' +
    '</style>';

  /* ==========================================================================
   * PUBLIC BUILDER (Exact Clean 1-Page A4 Structure — 3-Way: BOTH | HI | EN)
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
    const parentPhone = st.Parent_Phone || (pr && pr.Parent_Phone) || '-';

    const batchLine = batches.length
      ? batches.map((bt) => {
          const name = bt.Batch_Name || bt.batch_name || '';
          const days = bt.Days_Schedule || bt.days_schedule || '';
          const timing = bt.Timing || bt.timing || '';
          const extra = [days, timing].filter(Boolean).join(', ');
          return esc(name) + (extra ? ' (' + esc(extra) + ')' : '');
        }).filter(Boolean).join(' • ')
      : (st.Batch_Name ? esc(st.Batch_Name) : '');

    /* 1. Single Crisp Header (Absolute Fallback Icon for Isolated Print Windows) */
    const header =
      '<div class="hdr">' +
        '<div class="hdr-left">' +
          '<img src="' + esc(logoUrl) + '" alt="Guided Path Noida" onerror="if(!this.dataset.fbLocal){this.dataset.fbLocal=\'1\';this.src=\'https://my.guidedpathnoida.in/assets/icons/icon-192.png\';}">' +
          '<div>' +
            '<h2>' + esc(b.name || 'Guided Path Noida') + '</h2>' +
            '<div class="meta">' + esc(b.address || 'Sector 62, Nawada, Noida, Uttar Pradesh — 201301') + ' • Session ' + esc(b.session || '2026-27') + '</div>' +
            '<div class="meta">Issued: <span class="wk-nowrap">' + esc(b.issuedDate || todayISTStr()) + '</span> • Official Student &amp; Parent Welcome Kit</div>' +
          '</div>' +
        '</div>' +
        '<div class="hdr-right">' +
          '<div><strong>Portal:</strong> <a href="' + esc(portalUrl) + '">' + esc(portalUrl) + '</a></div>' +
          '<div><strong>YouTube:</strong> <a href="' + esc(ytUrl) + '">@GPNPathshala</a></div>' +
        '</div>' +
      '</div>';

    /* 2. Student & Admission Details Table (Responsive Stacked on Mobile / Fixed 4-Col on A4) */
    const profileTbl =
      '<div class="box">' +
        '<h3>Student &amp; Admission Details</h3>' +
        '<div class="wk-tbl-wrap"><table class="wk-profile-tbl"><tbody>' +
          '<tr>' +
            '<th class="wk-col-lbl" style="width:21%">Student ID</th>' +
            '<td class="wk-col-val" style="width:29%"><span class="wk-id">' + esc(st.Student_ID || '-') + '</span></td>' +
            '<th class="wk-col-lbl" style="width:21%">Student Name</th>' +
            '<td class="wk-col-val" style="width:29%"><strong>' + esc(st.Student_Name || '-') + '</strong></td>' +
          '</tr>' +
          '<tr>' +
            '<th>Class / Board</th><td>' + esc(st.Class || '-') + ' (' + esc(st.Board || 'CBSE') + ')</td>' +
            '<th>Coaching Mode</th><td><strong class="wk-nowrap">' + esc(st.Mode || 'OFFLINE') + '</strong></td>' +
          '</tr>' +
          '<tr>' +
            '<th>Father / Guardian</th><td>' + esc(st.Father_Name || '-') + '</td>' +
            '<th>Date of Joining</th><td><span class="wk-nowrap">' + esc(dojStr) + '</span></td>' +
          '</tr>' +
          '<tr>' +
            '<th>Parent Mobile</th><td><span class="wk-nowrap">' + esc(parentPhone) + '</span></td>' +
            '<th>GPN Center Fees</th><td>' + (isOnline ? 'Online Mode (Per-Test / Bundle)' : ('<span class="wk-nowrap">' + formatINR(st.Monthly_Fee || 0) + ' / month</span>')) + '</td>' +
          '</tr>' +
          '<tr><th>School</th><td colspan="3">' + esc(st.School_Name || '-') + '</td></tr>' +
        '</tbody></table></div>' +
        (batchLine ? '<div class="meta" style="margin-top:6px"><strong>Assigned Batch(es):</strong> ' + batchLine + '</div>' : '') +
      '</div>';

    /* 3. English Portal Credentials & First-Time Steps (Balanced Widths + Mobile Stacked Rows) */
    const enSection = showEn ? (
      '<div class="box">' +
        '<h3>Portal Login Credentials &amp; First-Time Steps (English)</h3>' +
        '<div class="wk-tbl-wrap"><table class="wk-creds-tbl">' +
          '<colgroup><col style="width:17%"><col style="width:36%"><col style="width:19%"><col style="width:28%"></colgroup>' +
          '<thead><tr><th>Account</th><th>Login URL</th><th>Login ID</th><th>One-Time Onboarding Code</th></tr></thead>' +
          '<tbody>' +
            '<tr>' +
              '<td class="wk-acct-cell"><strong>Student Portal</strong></td>' +
              '<td data-label="Login URL"><div class="wk-val"><a class="wk-url" href="' + esc(stuLoginUrl) + '">' + esc(stuLoginUrl) + '</a></div></td>' +
              '<td data-label="Login ID"><div class="wk-val"><span class="wk-id">' + esc(lg.studentId || st.Student_ID || '-') + '</span></div></td>' +
              '<td data-label="One-Time Code"><div class="wk-val">' +
                (lg.studentTempPassword
                  ? '<span class="wk-code">' + esc(lg.studentTempPassword) + '</span><div class="meta">Auto-wiped after first password change</div>'
                  : '<span class="meta">' + esc(lg.studentPasswordStatus || 'Already changed by user') + '</span>') +
              '</div></td>' +
            '</tr>' +
            (pr ? (
              '<tr>' +
                '<td class="wk-acct-cell"><strong>Parent Portal</strong></td>' +
                '<td data-label="Login URL"><div class="wk-val"><a class="wk-url" href="' + esc(parLoginUrl) + '">' + esc(parLoginUrl) + '</a></div></td>' +
                '<td data-label="Login ID"><div class="wk-val"><span class="wk-id">' + esc(pr.Parent_ID || '-') + '</span>' + (pr.Parent_Phone ? '<div class="meta wk-nowrap">or ' + esc(pr.Parent_Phone) + '</div>' : '') + '</div></td>' +
                '<td data-label="One-Time Code"><div class="wk-val">' +
                  (lg.parentTempPassword
                    ? '<span class="wk-code">' + esc(lg.parentTempPassword) + '</span><div class="meta">Auto-wiped after first password change</div>'
                    : '<span class="meta">' + esc(lg.parentPasswordStatus || 'Already changed by user') + '</span>') +
                '</div></td>' +
              '</tr>'
            ) : '') +
          '</tbody>' +
        '</table></div>' +
        '<ol>' +
          '<li>Open <strong>' + esc(portalUrl) + '</strong> on mobile or computer and tap Student or Parent.</li>' +
          '<li>Sign in with your ID and the one-time onboarding code above. Immediately set your personal 8+ character password.</li>' +
          '<li><strong>GPN Center Fees Policy:</strong> ' + esc(pol.feePolicy || ('Monthly GPN Center Fees are strictly anchored to your Date of Joining (' + dojStr + '). Due date is Day 10 of each cycle. Full cycle payment only — partial payments are not accepted.')) + '</li>' +
          '<li><strong>Online Exams:</strong> ' + esc(pol.examPolicy || ('Dual-window exam tokens are non-refundable once unlocked, missed, or expired. See full policy: ' + (pol.refundsUrl || (portalBase + '/digital/#refunds')))) + '</li>' +
        '</ol>' +
      '</div>'
    ) : '';

    /* 4. Compact Hindi Section (Clean Bullets Directly Below — Zero Redundant Table) */
    const hiSection = showHi ? (
      '<div class="box">' +
        '<h3>पोर्टल लॉगिन विवरण और दिशा-निर्देश (हिन्दी)</h3>' +
        '<p style="margin:0 0 6px;font-size:11px;line-height:1.45">गाइडेड पाथ नोएडा (Guided Path Noida) परिवार में आपका हार्दिक स्वागत है। छात्र और अभिभावक नीचे दिए गए विवरण से अपना पोर्टल लॉगिन कर सकते हैं:</p>' +
        '<ul>' +
          '<li><strong>Student Portal:</strong> Student ID <span class="wk-id">' + esc(lg.studentId || st.Student_ID || '-') + '</span>' +
            (lg.studentTempPassword ? ' | वन-टाइम कोड: <span class="wk-code">' + esc(lg.studentTempPassword) + '</span>' : ' (व्यक्तिगत पासवर्ड सक्रिय है)') + '</li>' +
          (pr ? (
            '<li><strong>Parent Portal:</strong> Parent ID <span class="wk-id">' + esc(pr.Parent_ID || '-') + '</span>' +
              (pr.Parent_Phone ? ' (या मोबाइल <span class="wk-nowrap">' + esc(pr.Parent_Phone) + '</span>)' : '') +
              (lg.parentTempPassword ? ' | वन-टाइम कोड: <span class="wk-code">' + esc(lg.parentTempPassword) + '</span>' : ' (व्यक्तिगत पासवर्ड सक्रिय है)') + '</li>'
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
        '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm gpn-act-full" id="btnAdmWkBoth" style="gap:8px">' + SVG_PRINT + '<span>Bilingual (English + हिन्दी)</span></button>' +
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
