/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.5.11 — Step E-7)
 * File: gpn-hub/modules/mod-welcome-kit.js
 * Dedicated 3-Way Language Selector Modal & Pure-White A4 Welcome Kit PDF
 * (English Only | हिन्दी Only | Bilingual English + हिन्दी)
 * Shared by Admin Students & Overview PDF Hub via window.GPN_WELCOME_KIT
 * and window.GPN_ADMIN_PDF (preserving buildStudentReportCardHtml intact).
 * ============================================================================ */

(function () {
  'use strict';

  const {
    esc, formatINR, todayISTStr, toast, openModal, closeModal, printPureWhitePdf
  } = GPN.ui;

  const R2_BASE = 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/';
  const ICO_PRINT = R2_BASE + 'icon-print.png';

  function iconHtml(url, fallbackKey, cls) {
    if (typeof GPN.ui.r2Icon === 'function') {
      return GPN.ui.r2Icon(url, fallbackKey, cls);
    }
    return '<img class="gpn-r2-ico ' + esc(cls || 'gpn-r2-ico-sm') + '" src="' + esc(url) + '" alt="">';
  }

  function formatBatchSummary(st, batches) {
    if (Array.isArray(batches) && batches.length) {
      return batches.map((bt) => {
        const name = bt.Batch_Name || bt.batch_name || '';
        const days = bt.Days_Schedule || bt.days_schedule || '';
        const timing = bt.Timing || bt.timing || '';
        const extra = [days, timing].filter(Boolean).join(', ');
        return esc(name) + (extra ? ' (' + esc(extra) + ')' : '');
      }).filter(Boolean).join(' &middot; ');
    }
    const single = (st && (st.Batch_Name || st.batch_name)) || '';
    return single ? esc(single) : '';
  }

  function buildHeaderHtml(d, isHindi) {
    const b = (d && d.brand) || {};
    const st = (d && d.student) || {};
    const logoUrl = b.logo || (GPN.URLS && GPN.URLS.LOGO) || 'https://assets.guidedpathnoida.in/gpn/gpn-logo1.jpg';
    const portalUrl = b.portalUrl || (GPN.URLS && GPN.URLS.PORTAL) || 'https://my.guidedpathnoida.in/';
    const ytUrl = b.youtube || (GPN.URLS && GPN.URLS.YOUTUBE) || 'https://youtube.com/@GPNPathshala';
    const session = b.session || '2026-27';
    const issued = b.issuedDate || todayISTStr();

    return (
      '<div class="hdr">' +
        '<div class="hdr-left">' +
          '<img src="' + esc(logoUrl) + '" alt="Guided Path Noida">' +
          '<div>' +
            '<h2>' + (isHindi ? 'गाइडेड पाथ नोएडा — आधिकारिक वेलकम किट' : (esc(b.name || 'Guided Path Noida') + ' — Official Welcome Kit')) + '</h2>' +
            '<div class="meta">' +
              (isHindi
                ? ('सेक्टर 62, नोएडा, उत्तर प्रदेश &middot; सत्र ' + esc(session) + ' &middot; जारी तिथि: ' + esc(issued))
                : (esc(b.address || 'Sector 62, Noida, Uttar Pradesh') + ' &middot; Session ' + esc(session) + ' &middot; Issued: ' + esc(issued))) +
            '</div>' +
            '<div class="meta">' +
              (isHindi ? 'छात्र: ' : 'Student: ') +
              '<strong>' + esc(st.Student_Name || '-') + '</strong> (' + esc(st.Student_ID || '-') + ')' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div style="text-align:right;font-size:11.5px">' +
          '<div><strong>' + (isHindi ? 'पोर्टल:' : 'Portal:') + '</strong> <a href="' + esc(portalUrl) + '">my.guidedpathnoida.in</a></div>' +
          '<div><strong>' + (isHindi ? 'वेबसाइट:' : 'Website:') + '</strong> <a href="https://www.guidedpathnoida.in">www.GuidedPathNoida.in</a></div>' +
          '<div><strong>YouTube:</strong> <a href="' + esc(ytUrl) + '">@GPNPathshala</a></div>' +
        '</div>' +
      '</div>'
    );
  }

  function buildEnglishSection(d) {
    const b = (d && d.brand) || {};
    const st = (d && d.student) || {};
    const pr = (d && d.parent) || null;
    const lg = (d && d.loginGuide) || {};
    const pol = (d && d.policies) || {};
    const batches = Array.isArray(d && d.batches) ? d.batches : [];
    const batchLine = formatBatchSummary(st, batches);
    const isOnline = String(st.Mode || '').toUpperCase() === 'ONLINE';

    const portalBase = String(b.portalUrl || (GPN.URLS && GPN.URLS.PORTAL) || 'https://my.guidedpathnoida.in/').replace(/\/+$/, '');
    const stuLoginUrl = lg.studentLoginUrl || (portalBase + '/login.html?role=student');
    const parLoginUrl = lg.parentLoginUrl || (portalBase + '/login.html?role=parent');
    const scheduleUrl = portalBase + '/schedule.html';
    const resourcesUrl = portalBase + '/resources.html';
    const estoreUrl = b.estoreUrl || (portalBase + '/estore.html');
    const ytUrl = b.youtube || (GPN.URLS && GPN.URLS.YOUTUBE) || 'https://youtube.com/@GPNPathshala';
    const webUrl = b.website || (GPN.URLS && GPN.URLS.WEBSITE) || 'https://www.guidedpathnoida.in';

    const stuCodeHtml = lg.studentTempPassword
      ? '<strong>' + esc(lg.studentTempPassword) + '</strong><div class="meta">One-time code (auto-wiped after first password change)</div>'
      : '<span class="meta">' + esc(lg.studentPasswordStatus || 'Already changed by user') + '</span>';

    const parCodeHtml = lg.parentTempPassword
      ? '<strong>' + esc(lg.parentTempPassword) + '</strong><div class="meta">One-time code (auto-wiped after first password change)</div>'
      : '<span class="meta">' + esc(lg.parentPasswordStatus || 'Already changed by user') + '</span>';

    return (
      '<div class="box">' +
        '<h3>Student &amp; Admission Summary</h3>' +
        '<table><tbody>' +
          '<tr><th style="width:22%">Student ID</th><td><strong>' + esc(st.Student_ID || '-') + '</strong></td><th style="width:22%">Student Name</th><td><strong>' + esc(st.Student_Name || '-') + '</strong></td></tr>' +
          '<tr><th>Class / Board</th><td>' + esc(st.Class || '-') + ' (' + esc(st.Board || 'CBSE') + ')</td><th>Coaching Mode</th><td>' + esc(st.Mode || 'OFFLINE') + '</td></tr>' +
          '<tr><th>Father / Guardian</th><td>' + esc(st.Father_Name || '-') + (pr && pr.Parent_ID ? ' (' + esc(pr.Parent_ID) + ')' : '') + '</td><th>Date of Joining</th><td>' + esc(st.DOJ || st.Date_Of_Joining || '-') + '</td></tr>' +
          '<tr><th>Parent Mobile</th><td>' + esc(st.Parent_Phone || (pr && pr.Parent_Phone) || '-') + '</td><th>GPN Center Fees</th><td>' + (isOnline ? 'Online Mode (Per-Test / Bundle)' : (formatINR(st.Monthly_Fee || 0) + ' / month')) + '</td></tr>' +
          '<tr><th>School</th><td colspan="3">' + esc(st.School_Name || '-') + '</td></tr>' +
          (batchLine ? '<tr><th>Assigned Batch</th><td colspan="3">' + batchLine + '</td></tr>' : '') +
        '</tbody></table>' +
      '</div>' +

      '<div class="box">' +
        '<h3>Portal Login Credentials &amp; First-Time Steps (English)</h3>' +
        '<table><thead><tr><th>Account</th><th>Login Link</th><th>Login ID</th><th>One-Time Onboarding Code</th></tr></thead><tbody>' +
          '<tr>' +
            '<td><strong>Student Portal</strong></td>' +
            '<td><a href="' + esc(stuLoginUrl) + '">' + esc(stuLoginUrl) + '</a></td>' +
            '<td><strong>' + esc(lg.studentId || st.Student_ID || '-') + '</strong></td>' +
            '<td>' + stuCodeHtml + '</td>' +
          '</tr>' +
          (pr
            ? '<tr>' +
                '<td><strong>Parent Portal</strong></td>' +
                '<td><a href="' + esc(parLoginUrl) + '">' + esc(parLoginUrl) + '</a></td>' +
                '<td><strong>' + esc(pr.Parent_ID || '-') + '</strong>' + (pr.Parent_Phone ? '<div class="meta">or ' + esc(pr.Parent_Phone) + '</div>' : '') + '</td>' +
                '<td>' + parCodeHtml + '</td>' +
              '</tr>'
            : '') +
        '</tbody></table>' +
        '<ol style="margin:7px 0 0;padding-left:18px;font-size:12px;line-height:1.48">' +
          '<li>Open <strong>' + esc(portalBase) + '</strong> on mobile, tablet, or computer and tap <strong>Student Portal</strong> or <strong>Parent Portal</strong>.</li>' +
          '<li>Sign in with your ID and the one-time onboarding code above (if still unused), then immediately set your personal 8+ character password.</li>' +
          '<li><strong>GPN Center Fees Policy:</strong> ' + esc(pol.feePolicy || 'Monthly GPN Center Fees are anchored to the student Date of Joining (DOJ). Full monthly cycle settlement only via Razorpay or Sector 62 office desk with instant receipt.') + '</li>' +
          '<li><strong>Online Exams Policy:</strong> ' + esc(pol.examPolicy || 'Dual-window online exam tokens are strictly non-refundable once unlocked or expired.') + '</li>' +
        '</ol>' +
      '</div>' +

      '<div class="box">' +
        '<h3>Official GPN Digital Links &amp; Center Details</h3>' +
        '<ul style="margin:4px 0 8px;padding-left:18px;font-size:12px;line-height:1.48">' +
          '<li><strong>GPN Central HUB App (Login &amp; Portals):</strong> <a href="' + esc(portalBase + '/') + '">' + esc(portalBase + '/') + '</a></li>' +
          '<li><strong>Today\'s Live Class Schedule &amp; 1-Tap Google Calendar:</strong> <a href="' + esc(scheduleUrl) + '">' + esc(scheduleUrl) + '</a></li>' +
          '<li><strong>Free NCERT Notes &amp; Study Resources Hub:</strong> <a href="' + esc(resourcesUrl) + '">' + esc(resourcesUrl) + '</a></li>' +
          '<li><strong>GPN Study E-Store:</strong> <a href="' + esc(estoreUrl) + '">' + esc(estoreUrl) + '</a></li>' +
          '<li><strong>Official Website &amp; YouTube:</strong> <a href="' + esc(webUrl) + '">www.GuidedPathNoida.in</a> &middot; <a href="' + esc(ytUrl) + '">YouTube @GPNPathshala</a></li>' +
        '</ul>' +
        '<div class="meta" style="margin-bottom:6px">' +
          '<strong>Policies &amp; Info Hub:</strong> ' +
          '<a href="' + esc(pol.feesUrl || (GPN.URLS && GPN.URLS.FEES) || (portalBase + '/digital/#fees')) + '">Fee Guide</a> &middot; ' +
          '<a href="' + esc(pol.refundsUrl || (GPN.URLS && GPN.URLS.REFUNDS) || (portalBase + '/digital/#refunds')) + '">Refund Policy</a> &middot; ' +
          '<a href="' + esc(pol.examRulesUrl || (GPN.URLS && GPN.URLS.EXAM_RULES) || (portalBase + '/digital/#exam-rules')) + '">Online Exam Rules</a> &middot; ' +
          '<a href="' + esc(pol.privacyUrl || (GPN.URLS && GPN.URLS.PRIVACY) || (portalBase + '/digital/#privacy')) + '">Privacy Policy</a> &middot; ' +
          '<a href="' + esc(pol.contactUrl || (GPN.URLS && GPN.URLS.CONTACT) || (portalBase + '/digital/#contact')) + '">Contact &amp; Locate</a>' +
        '</div>' +
        '<div style="font-size:12px;color:#334155">' +
          '<strong>Guided Path Noida (GPN Education Center)</strong> — Sector 62, Nawada (Near Govt. School), Noida 201301<br>' +
          '<strong>Office Hours:</strong> Mon&ndash;Sat: 8:00 AM &ndash; 10:00 PM | Sun: 10:00 AM &ndash; 8:00 PM' +
        '</div>' +
      '</div>'
    );
  }

  function buildHindiSection(d) {
    const b = (d && d.brand) || {};
    const st = (d && d.student) || {};
    const pr = (d && d.parent) || null;
    const lg = (d && d.loginGuide) || {};
    const pol = (d && d.policies) || {};
    const batches = Array.isArray(d && d.batches) ? d.batches : [];
    const batchLine = formatBatchSummary(st, batches);
    const isOnline = String(st.Mode || '').toUpperCase() === 'ONLINE';

    const portalBase = String(b.portalUrl || (GPN.URLS && GPN.URLS.PORTAL) || 'https://my.guidedpathnoida.in/').replace(/\/+$/, '');
    const stuLoginUrl = lg.studentLoginUrl || (portalBase + '/login.html?role=student');
    const parLoginUrl = lg.parentLoginUrl || (portalBase + '/login.html?role=parent');
    const scheduleUrl = portalBase + '/schedule.html';
    const resourcesUrl = portalBase + '/resources.html';
    const estoreUrl = b.estoreUrl || (portalBase + '/estore.html');
    const ytUrl = b.youtube || (GPN.URLS && GPN.URLS.YOUTUBE) || 'https://youtube.com/@GPNPathshala';
    const webUrl = b.website || (GPN.URLS && GPN.URLS.WEBSITE) || 'https://www.guidedpathnoida.in';

    const stuCodeHi = lg.studentTempPassword
      ? '<strong>' + esc(lg.studentTempPassword) + '</strong><div class="meta">वन-टाइम कोड (पासवर्ड बदलते ही स्वतः समाप्त)</div>'
      : '<span class="meta">उपयोगकर्ता द्वारा बदला जा चुका है (निजी पासवर्ड सक्रिय)</span>';

    const parCodeHi = lg.parentTempPassword
      ? '<strong>' + esc(lg.parentTempPassword) + '</strong><div class="meta">वन-टाइम कोड (पासवर्ड बदलते ही स्वतः समाप्त)</div>'
      : '<span class="meta">उपयोगकर्ता द्वारा बदला जा चुका है (निजी पासवर्ड सक्रिय)</span>';

    return (
      '<div class="box">' +
        '<h3>छात्र एवं प्रवेश विवरण (हिन्दी)</h3>' +
        '<p style="margin:0 0 8px;font-size:12.5px">प्रिय <strong>' + esc(st.Student_Name || 'छात्र') + '</strong>, <strong>गाइडेड पाथ नोएडा (Guided Path Noida)</strong> परिवार में आपका हार्दिक स्वागत है! अपने पोर्टल लॉगिन, लाइव क्लास समय-सारणी, GPN Center Fees रसीद और निःशुल्क नोट्स के लिए इस आधिकारिक वेलकम किट को सुरक्षित रखें।</p>' +
        '<table><tbody>' +
          '<tr><th style="width:22%">Student ID</th><td><strong>' + esc(st.Student_ID || '-') + '</strong></td><th style="width:22%">छात्र का नाम</th><td><strong>' + esc(st.Student_Name || '-') + '</strong></td></tr>' +
          '<tr><th>कक्षा व बोर्ड</th><td>' + esc(st.Class || '-') + ' (' + esc(st.Board || 'CBSE') + ')</td><th>कोचिंग मोड</th><td>' + esc(st.Mode || 'OFFLINE') + '</td></tr>' +
          '<tr><th>पिता / अभिभावक</th><td>' + esc(st.Father_Name || '-') + (pr && pr.Parent_ID ? ' (' + esc(pr.Parent_ID) + ')' : '') + '</td><th>प्रवेश तिथि (DOJ)</th><td>' + esc(st.DOJ || st.Date_Of_Joining || '-') + '</td></tr>' +
          '<tr><th>अभिभावक मोबाइल</th><td>' + esc(st.Parent_Phone || (pr && pr.Parent_Phone) || '-') + '</td><th>GPN Center Fees</th><td>' + (isOnline ? 'ऑनलाइन मोड (Per-Test / Bundle)' : (formatINR(st.Monthly_Fee || 0) + ' / माह')) + '</td></tr>' +
          '<tr><th>विद्यालय (School)</th><td colspan="3">' + esc(st.School_Name || '-') + '</td></tr>' +
          (batchLine ? '<tr><th>आवंटित बैच</th><td colspan="3">' + batchLine + '</td></tr>' : '') +
        '</tbody></table>' +
      '</div>' +

      '<div class="box">' +
        '<h3>पोर्टल लॉगिन विवरण और दिशा-निर्देश</h3>' +
        '<table><thead><tr><th>खाता</th><th>लॉगिन लिंक</th><th>लॉगिन ID</th><th>वन-टाइम कोड</th></tr></thead><tbody>' +
          '<tr>' +
            '<td><strong>Student Portal</strong></td>' +
            '<td><a href="' + esc(stuLoginUrl) + '">' + esc(stuLoginUrl) + '</a></td>' +
            '<td><strong>' + esc(lg.studentId || st.Student_ID || '-') + '</strong></td>' +
            '<td>' + stuCodeHi + '</td>' +
          '</tr>' +
          (pr
            ? '<tr>' +
                '<td><strong>Parent Portal</strong></td>' +
                '<td><a href="' + esc(parLoginUrl) + '">' + esc(parLoginUrl) + '</a></td>' +
                '<td><strong>' + esc(pr.Parent_ID || '-') + '</strong>' + (pr.Parent_Phone ? '<div class="meta">या ' + esc(pr.Parent_Phone) + '</div>' : '') + '</td>' +
                '<td>' + parCodeHi + '</td>' +
              '</tr>'
            : '') +
        '</tbody></table>' +
        '<ol style="margin:7px 0 0;padding-left:18px;font-size:12px;line-height:1.5">' +
          '<li>मोबाइल या कंप्यूटर पर <strong>' + esc(portalBase) + '</strong> खोलें और <strong>Student Portal</strong> या <strong>Parent Portal</strong> चुनें।</li>' +
          '<li>ऊपर दिए गए ID और वन-टाइम कोड से लॉगिन करें तथा तुरंत कम से कम 8 अक्षरों का अपना निजी पासवर्ड बनाएं। पासवर्ड बदलते ही यह अस्थायी कोड स्वतः समाप्त हो जाएगा।</li>' +
          '<li><strong>GPN Center Fees नियम:</strong> मासिक फीस छात्र के प्रवेश तिथि (DOJ) से जुड़ी होती है। पूरे माह की पूर्ण फीस Razorpay या सेक्टर 62 कार्यालय पर जमा कर तुरंत आधिकारिक रसीद प्राप्त करें।</li>' +
          '<li><strong>ऑनलाइन परीक्षा नियम:</strong> ऑनलाइन टेस्ट के ड्यूल-विंडो टोकन अनलॉक या समाप्त हो जाने के बाद कोई ऑटो-रिफंड नहीं मिलता।</li>' +
        '</ol>' +
      '</div>' +

      '<div class="box">' +
        '<h3>आधिकारिक डिजिटल लिंक, पता एवं कार्यालय समय</h3>' +
        '<ul style="margin:4px 0 8px;padding-left:18px;font-size:12px;line-height:1.5">' +
          '<li><strong>GPN Central HUB ऐप (लॉगिन व पोर्टल):</strong> <a href="' + esc(portalBase + '/') + '">' + esc(portalBase + '/') + '</a></li>' +
          '<li><strong>आज की लाइव क्लास समय-सारणी व 1-टैप Google Calendar:</strong> <a href="' + esc(scheduleUrl) + '">' + esc(scheduleUrl) + '</a></li>' +
          '<li><strong>निःशुल्क NCERT नोट्स व स्टडी रिसोर्स हब:</strong> <a href="' + esc(resourcesUrl) + '">' + esc(resourcesUrl) + '</a></li>' +
          '<li><strong>GPN Study E-Store:</strong> <a href="' + esc(estoreUrl) + '">' + esc(estoreUrl) + '</a></li>' +
          '<li><strong>आधिकारिक वेबसाइट व YouTube:</strong> <a href="' + esc(webUrl) + '">www.GuidedPathNoida.in</a> &middot; <a href="' + esc(ytUrl) + '">YouTube @GPNPathshala</a></li>' +
        '</ul>' +
        '<div class="meta" style="margin-bottom:6px">' +
          '<strong>नीतियाँ एवं नियम:</strong> ' +
          '<a href="' + esc(pol.feesUrl || (GPN.URLS && GPN.URLS.FEES) || (portalBase + '/digital/#fees')) + '">फीस गाइड</a> &middot; ' +
          '<a href="' + esc(pol.refundsUrl || (GPN.URLS && GPN.URLS.REFUNDS) || (portalBase + '/digital/#refunds')) + '">रिफंड नीति</a> &middot; ' +
          '<a href="' + esc(pol.examRulesUrl || (GPN.URLS && GPN.URLS.EXAM_RULES) || (portalBase + '/digital/#exam-rules')) + '">ऑनलाइन परीक्षा नियम</a> &middot; ' +
          '<a href="' + esc(pol.privacyUrl || (GPN.URLS && GPN.URLS.PRIVACY) || (portalBase + '/digital/#privacy')) + '">गोपनीयता नीति</a>' +
        '</div>' +
        '<div style="font-size:12px;color:#334155">' +
          '<strong>गाइडेड पाथ नोएडा (GPN Education Center)</strong> — सेक्टर 62, नवादा (सरकारी स्कूल के पास), नोएडा 201301<br>' +
          '<strong>कार्यालय समय:</strong> सोम&ndash;शनि: सुबह 8:00 &ndash; रात 10:00 | रविवार: सुबह 10:00 &ndash; रात 8:00' +
        '</div>' +
      '</div>'
    );
  }

  /* ==========================================================================
   * PUBLIC BUILDER (3-Way Mode: EN | HI | BOTH)
   * ========================================================================== */
  function buildWelcomeKitHtml(d, langMode) {
    const mode = String(langMode || 'BOTH').toUpperCase();
    if (mode === 'EN') {
      return buildHeaderHtml(d, false) + buildEnglishSection(d);
    }
    if (mode === 'HI') {
      return buildHeaderHtml(d, true) + buildHindiSection(d);
    }
    return (
      buildHeaderHtml(d, false) +
      buildEnglishSection(d) +
      '<div style="page-break-before:always"></div>' +
      buildHeaderHtml(d, true) +
      buildHindiSection(d)
    );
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
      '<p class="gpn-muted" style="margin:0 0 10px;font-size:0.86rem">' +
        'Generate the official Pure-White A4 Welcome Kit PDF for <strong>' + esc(studentName || sid) + ' (' + esc(sid) + ')</strong>. ' +
        'Includes Student &amp; Parent login IDs, unused one-time onboarding codes (or "Already changed by user"), live schedule &amp; resources links, and Sector 62 office details.' +
      '</p>' +
      '<div class="gpn-act-grid">' +
        '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnAdmWkEn">English Only</button>' +
        '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnAdmWkHi">हिन्दी Only</button>' +
        '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" style="grid-column:1/-1" id="btnAdmWkBoth">Bilingual (English + हिन्दी)</button>' +
      '</div>' +
      '<div id="admWkStatus" class="gpn-muted gpn-mt-sm" style="font-size:0.78rem;text-align:center;min-height:18px"></div>';

    openModal('Print Welcome Kit PDF — ' + sid, html, {
      titleHtml: iconHtml(ICO_PRINT, 'icon-print', 'gpn-r2-ico-sm') + '<span>Print Welcome Kit PDF (' + esc(sid) + ')</span>',
      size: 'sm',
      centeredZoom: true
    });

    if (typeof GPN.ui.sweepBrokenImages === 'function') {
      const mEl = document.getElementById('gpnModal');
      if (mEl) GPN.ui.sweepBrokenImages(mEl);
    }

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
