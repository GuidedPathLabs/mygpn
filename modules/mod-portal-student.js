/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.5.5 — Step E-7 Student Portal)
 * File: gpn-hub/modules/mod-portal-student.js
 * Module: portal-student
 * Mode-Aware Student Portal (OFFLINE | ONLINE | BOTH):
 * - Sections: home | academics | toppers | hubs | vault
 * - 1-Tap "Add to My Google Calendar" (?cid=) & Apple/Outlook (.ics)
 * - Live 3D Achievement Badges (offline.badges.liveBoard) + Self Coupon Visibility
 * - Pure-White A4 Welcome Kit PDF with 3-Way Language Selector (EN / HI / Both)
 * - Full Custom R2 Icon Sweep & Sleek Full-Width Rows (Zero Generic Emojis)
 * ============================================================================ */

(function () {
  'use strict';

  const {
    esc, formatINR, todayISTStr, statusBadge, toast, openModal, closeModal,
    helpIcon, contextualPolicyLinks, renderSvgTrendChart, printPureWhitePdf,
    imgWithFallback, r2Icon, sweepBrokenImages, loading, empty, skeletonCards, skeletonRows
  } = GPN.ui;

  const R2_BASE = 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/';
  const R2_TOP = 'https://assets.guidedpathnoida.in/gpn/app-top-bar-icons/';
  const R2_BADGE = 'https://assets.guidedpathnoida.in/gpn/app-badges/';

  const ICO = {
    student: R2_BASE + 'student-portal.png',
    batches: R2_BASE + 'icon-batches.png',
    attendance: R2_BASE + 'icon-attendance.png',
    tests: R2_BASE + 'icon-monthly-tests.png',
    files: R2_BASE + 'icon-study-files.png',
    cal: R2_BASE + 'icon-class-schedules.png',
    toppers: R2_BASE + 'icon-toppers-leaderboard.png',
    finance: R2_BASE + 'icon-finance.png',
    vault: R2_BASE + 'icon-vault.png',
    print: R2_BASE + 'icon-print.png',
    profile: R2_BASE + 'icon-profile.png',
    estore: R2_BASE + 'estore-shop.png',
    purchases: R2_BASE + 'icon-purchases.png',
    online: R2_BASE + 'icon-online-board.png',
    offline: R2_BASE + 'icon-offline-board.png',
    privacy: R2_BASE + 'info-privacy.png',
    web: R2_TOP + 'nav-website.png',
    star: R2_BADGE + 'badge-faculty-star.png',
    ann: R2_BASE + 'icon-announcements.png'
  };

  function getModes(user, studentObj) {
    const m = String((studentObj && studentObj.Mode) || '').toUpperCase();
    if (m === 'BOTH') return { hasOffline: true, hasOnline: true };
    if (m === 'ONLINE') return { hasOffline: false, hasOnline: true };
    if (m === 'OFFLINE') {
      const toggle = String((studentObj && studentObj.Online_Access_Toggle) || '').toUpperCase() === 'TRUE';
      return { hasOffline: true, hasOnline: toggle };
    }
    const arr = Array.isArray(user && user.modes) ? user.modes.map((x) => String(x).toUpperCase()) : [];
    const hasOffline = arr.includes('OFFLINE') || !arr.includes('ONLINE');
    const hasOnline = arr.includes('ONLINE');
    return { hasOffline, hasOnline };
  }

  function tierClass(tier) {
    const t = String(tier || 'RARE').toUpperCase();
    if (t === 'LEGENDARY') return 'tier-legendary';
    if (t === 'MYTHIC') return 'tier-mythic';
    if (t === 'FACULTY' || t === 'SPECIAL') return 'tier-faculty';
    return 'tier-rare';
  }

  function buildReceiptHtml(d) {
    const b = d.brand || {};
    const r = d.receipt || {};
    const s = d.student || {};
    return (
      '<div class="hdr"><div class="hdr-left"><img src="' + esc(b.logo || GPN.URLS.LOGO) + '" alt="GPN">' +
      '<div><h2>' + esc(b.name || 'Guided Path Noida') + ' — Official Fee Receipt</h2>' +
      '<div class="meta">Receipt: <strong>' + esc(r.Receipt_No) + '</strong> &middot; Paid: ' + esc(r.Paid_At || '') + '</div></div></div></div>' +
      '<div class="box"><table><tbody>' +
      '<tr><th>Student</th><td><strong>' + esc(s.Student_Name || r.Student_Name) + '</strong> (' + esc(s.Student_ID || r.Student_ID) + ')</td><th>Class</th><td>' + esc(s.Class || r.Class || '-') + '</td></tr>' +
      '<tr><th>Fee Cycle</th><td>' + esc(r.Cycle_Label) + '</td><th>Amount Paid</th><td><strong>' + formatINR(r.Amount) + '</strong> (' + esc(r.Method || '-') + ')</td></tr>' +
      '</tbody></table></div>' +
      '<div class="box"><div class="meta">Official Refund Policy: <a href="' + esc(b.refundsUrl || GPN.URLS.REFUNDS) + '">' + esc(b.refundsUrl || GPN.URLS.REFUNDS) + '</a></div></div>'
    );
  }

  function buildReportCardHtml(d) {
    const b = d.brand || {};
    const st = d.student || {};
    const att = d.attendance || { total: 0, present: 0, pct: 0 };
    const offScores = Array.isArray(d.offlineScores) ? d.offlineScores : [];
    const onScores = Array.isArray(d.onlineScores) ? d.onlineScores : [];
    const trendPts = offScores.concat(onScores).map((sc) => ({
      label: sc.Date || sc.Month_Label || sc.Title,
      pct: Number(sc.Pct || 0),
      type: sc.Test_Type || 'MINOR'
    }));
    return (
      '<div class="hdr"><div class="hdr-left"><img src="' + esc(b.logo || GPN.URLS.LOGO) + '" alt="GPN">' +
      '<div><h2>' + esc(b.name || 'Guided Path Noida') + ' — Academic Report Card</h2>' +
      '<div class="meta">Session ' + esc(b.session || '2026-27') + ' &middot; Generated: ' + esc(d.generatedAt || todayISTStr()) + '</div></div></div></div>' +
      '<div class="box"><table><tbody>' +
      '<tr><th>Student</th><td><strong>' + esc(st.Student_Name) + '</strong> (' + esc(st.Student_ID) + ')</td><th>Class</th><td>' + esc(st.Class) + ' (' + esc(st.Board || 'CBSE') + ')</td></tr>' +
      '<tr><th>Mode / Batch</th><td>' + esc(st.Mode) + (st.Batch_Name ? ' &middot; ' + esc(st.Batch_Name) : '') + '</td><th>Attendance</th><td><strong>' + esc(att.present) + '/' + esc(att.total) + ' (' + esc(att.pct) + '%)</strong></td></tr>' +
      '</tbody></table></div>' +
      '<div class="box"><h3>Minor vs. Major Performance Trend</h3>' + renderSvgTrendChart(trendPts, { printMode: true }) + '</div>' +
      (offScores.length
        ? '<div class="box"><h3>Offline Center Monthly Tests</h3><table><thead><tr><th>Date</th><th>Test</th><th>Type</th><th>Marks</th><th>%</th></tr></thead><tbody>' +
          offScores.map((s) => '<tr><td>' + esc(s.Date) + '</td><td>' + esc(s.Title) + '</td><td>' + esc(s.Test_Type) + '</td><td>' + esc(s.Marks) + '/' + esc(s.Max) + '</td><td><strong>' + esc(s.Pct) + '%</strong></td></tr>').join('') +
          '</tbody></table></div>'
        : '') +
      (onScores.length
        ? '<div class="box"><h3>Online Exam Results</h3><table><thead><tr><th>Date</th><th>Exam</th><th>Type</th><th>Marks</th><th>%</th></tr></thead><tbody>' +
          onScores.map((s) => '<tr><td>' + esc(s.Date) + '</td><td>' + esc(s.Title) + '</td><td>' + esc(s.Test_Type) + '</td><td>' + esc(s.Marks) + '/' + esc(s.Max) + '</td><td><strong>' + esc(s.Pct) + '%</strong></td></tr>').join('') +
          '</tbody></table></div>'
        : '')
    );
  }

  /* ==========================================================================
   * P0 WELCOME KIT PDF BUILDER (Pure-White A4 — EN / HI / BOTH Selector)
   * Privacy-Safe: Authenticated Portal Print Only, Zero Temp Password Exposure
   * ========================================================================== */
  function buildWelcomeKitSectionEn(stu) {
    return (
      '<div class="box">' +
        '<h3>Welcome to Guided Path Noida — Student Onboarding Guide (English)</h3>' +
        '<p style="margin:0 0 8px">Dear <strong>' + esc(stu.Student_Name || 'Student') + '</strong>, welcome to the <strong>Guided Path Noida (GPN)</strong> family! Keep this official Welcome Kit handy for your portal login, live class schedule, GPN Center Fees receipts, and study resources.</p>' +
        '<table><tbody>' +
          '<tr><th>Student Name</th><td><strong>' + esc(stu.Student_Name || '-') + '</strong></td><th>Student ID</th><td><strong>' + esc(stu.Student_ID || '-') + '</strong></td></tr>' +
          '<tr><th>Class &amp; Board</th><td>' + esc(stu.Class || '-') + ' (' + esc(stu.Board || 'CBSE') + ')</td><th>Mode / Batch</th><td>' + esc(stu.Mode || 'OFFLINE') + (stu.Batch_Name ? ' &middot; ' + esc(stu.Batch_Name) : '') + '</td></tr>' +
          '<tr><th>Date of Joining</th><td>' + esc(stu.Date_Of_Joining || stu.DOJ || '-') + '</td><th>Login Security</th><td>Use your personal password set on first sign-in (never share it)</td></tr>' +
        '</tbody></table>' +
      '</div>' +
      '<div class="box">' +
        '<h4>Official Digital Links &amp; Quick Start</h4>' +
        '<ul style="margin:4px 0 0;padding-left:18px">' +
          '<li><strong>GPN Central HUB App (Login &amp; Portal):</strong> https://my.guidedpathnoida.in</li>' +
          '<li><strong>Today\'s Live Class Schedule &amp; 1-Tap Google Calendar:</strong> https://my.guidedpathnoida.in/schedule.html</li>' +
          '<li><strong>Free NCERT Notes &amp; Resources Hub:</strong> https://my.guidedpathnoida.in/resources.html</li>' +
          '<li><strong>Official Website &amp; YouTube:</strong> www.GuidedPathNoida.in &middot; YouTube @GPNPathshala</li>' +
          '<li><strong>GPN Center Fees Policy:</strong> Full monthly cycle settlement anchored to DOJ via Razorpay or Sector 62 desk with instant official receipt.</li>' +
        '</ul>' +
      '</div>' +
      '<div class="box">' +
        '<h4>Center Address &amp; Office Hours</h4>' +
        '<p style="margin:0"><strong>Guided Path Noida (GPN Education Center)</strong> — Sector 62, Nawada (Near Govt. School), Noida 201301<br>' +
        '<strong>Office Hours:</strong> Mon&ndash;Sat: 8:00 AM &ndash; 10:00 PM | Sun: 10:00 AM &ndash; 8:00 PM</p>' +
      '</div>'
    );
  }

  function buildWelcomeKitSectionHi(stu) {
    return (
      '<div class="box">' +
        '<h3>गाइडेड पाथ नोएडा में आपका स्वागत है — छात्र वेलकम किट (हिन्दी)</h3>' +
        '<p style="margin:0 0 8px">प्रिय <strong>' + esc(stu.Student_Name || 'छात्र') + '</strong>, <strong>गाइडेड पाथ नोएडा (GPN)</strong> परिवार में आपका हार्दिक स्वागत है! अपने पोर्टल लॉगिन, लाइव क्लास शेड्यूल, GPN Center Fees रसीद और निःशुल्क नोट्स के लिए इस आधिकारिक वेलकम किट को सुरक्षित रखें।</p>' +
        '<table><tbody>' +
          '<tr><th>छात्र का नाम</th><td><strong>' + esc(stu.Student_Name || '-') + '</strong></td><th>Student ID</th><td><strong>' + esc(stu.Student_ID || '-') + '</strong></td></tr>' +
          '<tr><th>कक्षा व बोर्ड</th><td>' + esc(stu.Class || '-') + ' (' + esc(stu.Board || 'CBSE') + ')</td><th>मोड / बैच</th><td>' + esc(stu.Mode || 'OFFLINE') + (stu.Batch_Name ? ' &middot; ' + esc(stu.Batch_Name) : '') + '</td></tr>' +
          '<tr><th>प्रवेश तिथि (DOJ)</th><td>' + esc(stu.Date_Of_Joining || stu.DOJ || '-') + '</td><th>लॉगिन सुरक्षा</th><td>अपने व्यक्तिगत पासवर्ड का उपयोग करें (इसे किसी से साझा न करें)</td></tr>' +
        '</tbody></table>' +
      '</div>' +
      '<div class="box">' +
        '<h4>आधिकारिक डिजिटल लिंक एवं त्वरित मार्गदर्शन</h4>' +
        '<ul style="margin:4px 0 0;padding-left:18px">' +
          '<li><strong>GPN Central HUB ऐप (लॉगिन व पोर्टल):</strong> https://my.guidedpathnoida.in</li>' +
          '<li><strong>आज की लाइव क्लास समय-सारणी व 1-टैप Google Calendar:</strong> https://my.guidedpathnoida.in/schedule.html</li>' +
          '<li><strong>निःशुल्क NCERT नोट्स व रिसोर्स हब:</strong> https://my.guidedpathnoida.in/resources.html</li>' +
          '<li><strong>आधिकारिक वेबसाइट व YouTube:</strong> www.GuidedPathNoida.in &middot; YouTube @GPNPathshala</li>' +
          '<li><strong>GPN Center Fees नियम:</strong> प्रवेश तिथि (DOJ) के अनुसार पूर्ण मासिक शुल्क Razorpay या सेक्टर 62 कार्यालय पर जमा कर तुरंत आधिकारिक रसीद प्राप्त करें।</li>' +
        '</ul>' +
      '</div>' +
      '<div class="box">' +
        '<h4>केंद्र का पता एवं कार्यालय समय</h4>' +
        '<p style="margin:0"><strong>गाइडेड पाथ नोएडा (GPN Education Center)</strong> — सेक्टर 62, नवादा (सरकारी स्कूल के पास), नोएडा 201301<br>' +
        '<strong>कार्यालय समय:</strong> सोम&ndash;शनि: सुबह 8:00 &ndash; रात 10:00 | रविवार: सुबह 10:00 &ndash; रात 8:00</p>' +
      '</div>'
    );
  }

  function openWelcomeKitModal(stu) {
    const html =
      '<p class="gpn-muted" style="margin-top:0;font-size:0.86rem">Choose your preferred language for the Pure-White A4 Student Welcome Kit PDF:</p>' +
      '<div class="gpn-act-grid">' +
        '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnWkEn">English Only</button>' +
        '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnWkHi">हिन्दी Only</button>' +
        '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" style="grid-column:1/-1" id="btnWkBoth">Bilingual (English + हिन्दी)</button>' +
      '</div>';

    openModal('Print Student Welcome Kit PDF', html, {
      titleHtml: r2Icon(ICO.print, 'icon-print', 'gpn-r2-ico-sm') + '<span>Print Student Welcome Kit PDF</span>',
      size: 'sm',
      centeredZoom: true
    });

    function launchPrint(mode) {
      closeModal(true);
      const header =
        '<div class="hdr"><div class="hdr-left"><img src="' + esc(GPN.URLS.LOGO) + '" alt="GPN">' +
        '<div><h2>Guided Path Noida — Official Welcome Kit</h2>' +
        '<div class="meta">Student: <strong>' + esc(stu.Student_Name || '-') + '</strong> (' + esc(stu.Student_ID || '-') + ') &middot; Generated: ' + esc(todayISTStr()) + '</div></div></div>' +
        '<div class="meta">Session 2026-27<br>www.GuidedPathNoida.in</div></div>';

      let body = header;
      if (mode === 'en') body += buildWelcomeKitSectionEn(stu);
      else if (mode === 'hi') body += buildWelcomeKitSectionHi(stu);
      else body += buildWelcomeKitSectionEn(stu) + '<div style="page-break-before:always"></div>' + header + buildWelcomeKitSectionHi(stu);

      printPureWhitePdf('Welcome Kit — ' + (stu.Student_ID || 'Student'), body);
    }

    document.getElementById('btnWkEn').addEventListener('click', () => launchPrint('en'));
    document.getElementById('btnWkHi').addEventListener('click', () => launchPrint('hi'));
    document.getElementById('btnWkBoth').addEventListener('click', () => launchPrint('both'));
  }

  /* ==========================================================================
   * ENTRY POINT (Called by portal.html with { section })
   * ========================================================================== */
  async function render(container, user, opts) {
    const section = (opts && opts.section) || 'home';
    const sid = user.userId;
    container.innerHTML = skeletonCards(3);

    if (section === 'home') return renderHome(container, user, sid);
    if (section === 'academics') return renderAcademics(container, user, sid);
    if (section === 'toppers') return renderToppers(container, user, sid);
    if (section === 'hubs') return renderHubs(container);
    if (section === 'vault') return renderVault(container, user, sid);
    return renderHome(container, user, sid);
  }

  /* ==========================================================================
   * 1. FIVE-ZONE STUDENT APP HOME
   * ========================================================================== */
  async function renderHome(el, user, sid) {
    const initModes = getModes(user, null);
    const [stRes, notesRes, offRes, onRes, feeRes, lbRes] = await Promise.all([
      GPN.api('master.students.get', { studentId: sid }),
      GPN.api('master.parentNotes.list', { studentId: sid }),
      initModes.hasOffline ? GPN.api('offline.portalSummary', { studentId: sid }) : Promise.resolve({ ok: false }),
      initModes.hasOnline ? GPN.api('online.portalSummary', { studentId: sid }) : Promise.resolve({ ok: false }),
      initModes.hasOffline ? GPN.api('fees.portalSummary', { studentId: sid }) : Promise.resolve({ ok: false }),
      initModes.hasOffline ? GPN.api('offline.badges.liveBoard', { view: 'MONTHLY', className: 'ALL', limit: 100 }, { silentAuthRedirect: true }) : Promise.resolve({ ok: false })
    ]);

    if (!stRes.ok) { el.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(stRes.error) + '</div>'; return; }
    const stu = (stRes.data && stRes.data.student) || {};
    const modes = getModes(user, stu);
    const notes = (notesRes.ok && notesRes.data && notesRes.data.notes) || [];
    const unreadNotes = notes.filter((n) => String(n.Status).toUpperCase() !== 'SEEN');
    const off = (offRes.ok && offRes.data) || null;
    const on = (onRes.ok && onRes.data) || null;
    const fee = (feeRes.ok && feeRes.data) || null;

    /* Find self row on 3D Badge Live Board for earned badges & claimable coupons */
    const lbRows = (lbRes && lbRes.ok && lbRes.data && Array.isArray(lbRes.data.leaderboard)) ? lbRes.data.leaderboard : [];
    const myLbRow = lbRows.find((r) => String(r.student_id || r.Student_ID || '').toUpperCase() === String(sid).toUpperCase());
    const myBadges = (myLbRow && Array.isArray(myLbRow.badges)) ? myLbRow.badges : [];
    const myRewards = (myLbRow && Array.isArray(myLbRow.rewards || myLbRow.claimable_rewards)) ? (myLbRow.rewards || myLbRow.claimable_rewards) : [];

    const trendPts = [];
    if (modes.hasOffline && off && Array.isArray(off.offlineScores)) {
      off.offlineScores.filter((x) => String(x.Absent_Flag).toUpperCase() !== 'TRUE').forEach((sc) => {
        trendPts.push({ label: sc.Test_Date || sc.Month_Label || sc.Test_Title, pct: Number(sc.Percentage || 0), type: sc.Test_Type || 'MINOR' });
      });
    }
    if (modes.hasOnline && on && Array.isArray(on.results)) {
      on.results.slice().reverse().forEach((r) => {
        trendPts.push({ label: r.Test_Date || r.Test_Title, pct: Number(r.Percentage || 0), type: r.Test_Type || 'MINOR' });
      });
    }

    const urgentHtml = [];
    if (modes.hasOnline && on && on.inactivityWarning) {
      urgentHtml.push('<div class="gpn-alert gpn-alert-warn"><strong>Account Activity Reminder:</strong> ' + esc(on.inactivityWarning.message) + '</div>');
    }
    if (modes.hasOnline && on && (on.examWindows || []).length) {
      const nextWin = on.examWindows[0];
      urgentHtml.push(
        '<div class="gpn-alert gpn-between" style="border-color:rgba(34,211,238,0.5)">' +
        '<span><strong>Upcoming Online Exam:</strong> ' + esc(nextWin.Title) + ' &middot; ' + esc(nextWin.Date) + ' (' + esc(nextWin.Start_Time) + '&ndash;' + esc(nextWin.End_Time) + ' IST)</span>' +
        '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnJumpExamHome">Open Exams &raquo;</button></div>'
      );
    }
    if (modes.hasOffline && fee && Number(fee.unpaidTotal) > 0) {
      urgentHtml.push(
        '<div class="gpn-alert gpn-alert-warn gpn-between">' +
        '<span><strong>Pending GPN Center Fees:</strong> ' + formatINR(fee.unpaidTotal) + '</span>' +
        '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnJumpFeeHome">View &amp; Pay &raquo;</button></div>'
      );
    }

    const myBadgeStripHtml = myBadges.length
      ? '<div class="gpn-badge-strip" style="margin-top:10px">' +
        myBadges.map((b) =>
          '<span class="gpn-badge-chip ' + tierClass(b.tier) + '">' +
            imgWithFallback(b.icon_url || (R2_BADGE + 'badge-faculty-star.png'), b.badge_key || 'badge-faculty-star', b.title || '', 'gpn-r2-ico gpn-r2-ico-xs') +
            '<span>' + esc(b.title || b.badge_key) + '</span>' +
          '</span>'
        ).join('') +
        '</div>'
      : '';

    const myRewardStripHtml = myRewards.length
      ? '<div class="gpn-badge-strip" style="margin-top:8px">' +
        myRewards.map((rw) => {
          const code = rw.coupon_code || rw.couponCode || '';
          const lbl = rw.reward_label || rw.label || 'Unlocked Reward Coupon';
          return '<span class="gpn-coupon-chip">' + esc(lbl) + (code ? ': <strong>' + esc(code) + '</strong>' : '') + '</span>';
        }).join('') +
        '</div>'
      : '';

    el.innerHTML =
      '<div class="gpn-card gpn-card-gold gpn-mb">' +
        '<div class="gpn-between" style="flex-wrap:wrap;gap:8px">' +
          '<div style="display:flex;align-items:center;gap:10px;min-width:0">' +
            r2Icon(ICO.student, 'student-portal', 'gpn-r2-ico-lg gpn-r2-ico-gold') +
            '<div style="min-width:0">' +
              '<h2 style="margin:0;font-size:1.16rem;color:var(--gpn-amber-bright)">Namaste, ' + esc(stu.Student_Name || user.displayName) + '!</h2>' +
              '<div class="gpn-muted" style="margin-top:2px;font-size:0.82rem">' + esc(stu.Student_ID) + ' &middot; ' + esc(stu.Class) + ' &middot; ' + esc(stu.Mode) + (stu.Batch_Name && modes.hasOffline ? ' &middot; ' + esc(stu.Batch_Name) : '') + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="gpn-flex">' + statusBadge(stu.Student_Status) + helpIcon('student-login') + '</div>' +
        '</div>' +
        myBadgeStripHtml +
        myRewardStripHtml +
        (unreadNotes.length
          ? unreadNotes.slice(0, 2).map((n) =>
              '<div class="gpn-alert gpn-alert-ok gpn-between gpn-mt-sm" style="margin-bottom:0">' +
                '<div><strong>Note from Parent:</strong> ' + esc(n.Message_Text) + '<div class="gpn-muted" style="font-size:0.74rem">' + esc(n.Sent_At) + '</div></div>' +
                '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm btnSeenNote" data-id="' + esc(n.Note_ID) + '">Mark Seen</button>' +
              '</div>'
            ).join('')
          : '') +
      '</div>' +

      urgentHtml.join('') +

      '<div class="gpn-grid gpn-grid-3 gpn-mb">' +
        (modes.hasOffline && off
          ? '<div class="gpn-kpi"><div class="gpn-kpi-label">Class Attendance</div><div class="gpn-kpi-value">' + esc(off.attendance.percentage) + '%</div><div class="gpn-kpi-sub">' + esc(off.attendance.presentDays) + ' / ' + esc(off.attendance.totalDays) + ' classes</div></div>'
          : '') +
        (modes.hasOnline && on
          ? '<div class="gpn-kpi"><div class="gpn-kpi-label">Exam Wallet</div><div class="gpn-kpi-value" style="color:var(--gpn-amber-bright)">' + formatINR(on.walletBalance) + '</div><div class="gpn-kpi-sub">' + esc(on.walletStatus) + ' &middot; ' + (on.enrolments || []).length + ' programme(s)</div></div>'
          : '') +
        '<div class="gpn-kpi"><div class="gpn-kpi-label">Published Tests</div><div class="gpn-kpi-value">' + esc(trendPts.length) + '</div><div class="gpn-kpi-sub">' + (trendPts.length ? 'Latest: ' + Math.round(trendPts[trendPts.length - 1].pct) + '%' : 'Upcoming tests') + '</div></div>' +
      '</div>' +

      '<div class="gpn-card gpn-mb">' +
        '<div class="gpn-card-header"><h3 class="gpn-card-title">' + r2Icon(ICO.tests, 'icon-monthly-tests', 'gpn-r2-ico-sm') + '<span>Performance Trend (Minor vs. Major)</span></h3></div>' +
        renderSvgTrendChart(trendPts) +
      '</div>' +

      '<div class="gpn-card">' +
        '<h3 class="gpn-card-title" style="margin-bottom:10px">' + r2Icon(ICO.star, 'badge-faculty-star', 'gpn-r2-ico-sm') + '<span>Quick Access</span></h3>' +
        '<div class="gpn-grid gpn-grid-3">' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" data-go="academics">' + r2Icon(modes.hasOffline ? ICO.batches : ICO.online, 'icon-batches', 'gpn-r2-ico-xs') + '<span>' + (modes.hasOffline ? 'Coaching &amp; Schedule' : 'Online Exams') + '</span></button>' +
          '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" data-go="toppers">' + r2Icon(ICO.toppers, 'icon-toppers-leaderboard', 'gpn-r2-ico-xs') + '<span>Hall of Excellence</span></button>' +
          '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" data-go="vault">' + r2Icon(ICO.vault, 'icon-vault', 'gpn-r2-ico-xs') + '<span>Receipts &amp; Vault</span></button>' +
          '<a class="gpn-btn gpn-btn-outline gpn-btn-sm" href="./schedule.html">' + r2Icon(ICO.cal, 'icon-class-schedules', 'gpn-r2-ico-xs') + '<span>Live Schedule</span></a>' +
          '<a class="gpn-btn gpn-btn-outline gpn-btn-sm" href="./estore.html">' + r2Icon(ICO.estore, 'estore-shop', 'gpn-r2-ico-xs') + '<span>GPN E-Store</span></a>' +
          '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnStuProfQuick">' + r2Icon(ICO.profile, 'icon-profile', 'gpn-r2-ico-xs') + '<span>My Profile</span></button>' +
        '</div>' +
      '</div>';

    sweepBrokenImages(el);

    el.querySelectorAll('.btnSeenNote').forEach((b) => {
      b.addEventListener('click', async () => {
        const r = await GPN.api('master.parentNotes.markSeen', { noteId: b.dataset.id });
        if (r.ok) { toast('Marked as Seen!', 'ok'); renderHome(el, user, sid); }
      });
    });
    el.querySelectorAll('[data-go]').forEach((b) => {
      b.addEventListener('click', () => { if (window.GPN_PORTAL) window.GPN_PORTAL.openSection(b.dataset.go); });
    });
    const jEx = el.querySelector('#btnJumpExamHome');
    if (jEx) jEx.addEventListener('click', () => window.GPN_PORTAL.openSection('academics'));
    const jFee = el.querySelector('#btnJumpFeeHome');
    if (jFee) jFee.addEventListener('click', () => window.GPN_PORTAL.openSection('vault'));
    el.querySelector('#btnStuProfQuick').addEventListener('click', () => GPN.openProfileModal());
  }

  /* ==========================================================================
   * 2. ACADEMICS: MODE-ISOLATED OFFLINE COACHING & ONLINE EXAMS
   * ========================================================================== */
  async function renderAcademics(el, user, sid) {
    const stRes = await GPN.api('master.students.get', { studentId: sid });
    const stu = (stRes.ok && stRes.data && stRes.data.student) || {};
    const modes = getModes(user, stu);

    let sub = modes.hasOffline ? 'offline' : 'online';
    el.innerHTML =
      (modes.hasOffline && modes.hasOnline
        ? '<div class="gpn-tabs">' +
          '<button type="button" class="gpn-tab-btn active" data-sub="offline">' + r2Icon(ICO.batches, 'icon-batches', 'gpn-r2-ico-xs') + '<span>Offline Coaching</span></button>' +
          '<button type="button" class="gpn-tab-btn" data-sub="online">' + r2Icon(ICO.online, 'icon-online-board', 'gpn-r2-ico-xs') + '<span>Online Exams &amp; Wallet</span></button>' +
          '</div>'
        : '') +
      '<div id="acadBody">' + skeletonCards(3) + '</div>';

    sweepBrokenImages(el);

    const bodyEl = el.querySelector('#acadBody');
    el.querySelectorAll('[data-sub]').forEach((b) => {
      b.addEventListener('click', () => {
        sub = b.dataset.sub;
        el.querySelectorAll('[data-sub]').forEach((x) => x.classList.toggle('active', x === b));
        loadSub();
      });
    });

    function loadSub() {
      if (sub === 'offline' && modes.hasOffline) return renderOfflineAcademics(bodyEl, sid);
      if (sub === 'online' && modes.hasOnline) return renderOnlineAcademics(bodyEl, user, sid);
      bodyEl.innerHTML = empty('No academic section enabled for your account.');
    }
    loadSub();
  }

  /* ---- 2A. OFFLINE COACHING (+ 1-TAP ADD TO MY GOOGLE CALENDAR / .ICS) ---- */
  async function renderOfflineAcademics(el, sid) {
    el.innerHTML = skeletonCards(3);
    const [offRes, calRes, pubCalRes] = await Promise.all([
      GPN.api('offline.portalSummary', { studentId: sid }),
      GPN.api('offline.calendars.events', { daysAhead: 14 }, { silentAuthRedirect: true }),
      GPN.api('offline.calendars.publicList', {}, { silentAuthRedirect: true })
    ]);
    if (!offRes.ok) { el.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(offRes.error) + '</div>'; return; }
    const d = offRes.data || {};
    const events = (calRes.ok && calRes.data && calRes.data.events) || [];
    const pubCals = (pubCalRes && pubCalRes.ok && pubCalRes.data && Array.isArray(pubCalRes.data.calendars)) ? pubCalRes.data.calendars : [];

    const addCalCardHtml = pubCals.length
      ? '<div class="gpn-card gpn-mb">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + r2Icon(ICO.cal, 'icon-class-schedules', 'gpn-r2-ico-sm gpn-r2-ico-gold') + '<span>1-Tap Add to My Calendar (Auto Reminders)</span></h3>' +
            '<a class="gpn-btn gpn-btn-outline gpn-btn-xs" href="./schedule.html">Full Schedule</a>' +
          '</div>' +
          '<p class="gpn-muted" style="margin:0 0 10px;font-size:0.81rem">Subscribe once to your teacher\'s calendar — all batch timing updates and extra classes sync automatically with phone reminders.</p>' +
          '<div class="gpn-row-list">' +
          pubCals.map((c) => {
            const gUrl = c.googleSubscribeUrl || c.google_subscribe_url || '';
            const iUrl = c.icsUrl || c.ics_url || '';
            const isGold = String(c.calendar_id || c.Calendar_ID || '').toUpperCase() === 'CL0001' || String(c.title || c.Title || '').toLowerCase().includes('rishu');
            return (
              '<div class="gpn-row ' + (isGold ? 'is-gold' : 'is-cyan') + '">' +
                '<div class="gpn-row-main">' +
                  '<div class="gpn-row-body">' +
                    '<div class="gpn-row-title">' + esc(c.title || c.Title || 'Faculty Schedule') + '</div>' +
                    '<div class="gpn-row-meta"><span>' + esc(c.subtitle || c.Subtitle || 'Live IST Class Calendar') + '</span></div>' +
                    '<div class="gpn-flex gpn-mt-sm" style="gap:7px">' +
                      (gUrl ? '<a class="gpn-btn ' + (isGold ? 'gpn-btn-gold' : 'gpn-btn-primary') + ' gpn-btn-xs" href="' + esc(gUrl) + '" target="_blank" rel="noopener noreferrer">' + r2Icon(ICO.cal, 'icon-class-schedules', 'gpn-r2-ico-xs') + '<span>Add to Google Calendar</span></a>' : '') +
                      (iUrl ? '<a class="gpn-btn gpn-btn-outline gpn-btn-xs" href="' + esc(iUrl) + '" target="_blank" rel="noopener noreferrer">Apple / Outlook (.ics)</a>' : '') +
                    '</div>' +
                  '</div>' +
                '</div>' +
              '</div>'
            );
          }).join('') +
          '</div>' +
        '</div>'
      : '';

    el.innerHTML =
      addCalCardHtml +

      '<div class="gpn-card gpn-card-gold gpn-mb">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + r2Icon(ICO.cal, 'icon-class-schedules', 'gpn-r2-ico-sm') + '<span>Upcoming Live Class Schedule</span></h3>' +
          '<a class="gpn-btn gpn-btn-outline gpn-btn-xs" href="./schedule.html">Today IST</a>' +
        '</div>' +
        (events.length
          ? '<div class="gpn-row-list">' +
            events.slice(0, 12).map((ev) =>
              '<div class="gpn-cal-slot" style="--slot-clr:' + esc(ev.color || '#38BDF8') + '">' +
                '<div class="gpn-cal-slot-title">' + esc(ev.title) + '</div>' +
                '<div class="gpn-cal-slot-time">' + esc(ev.dateIst) + ' &middot; ' + esc(ev.startTimeIst) + (ev.endTimeIst ? ' &ndash; ' + esc(ev.endTimeIst) : '') + '</div>' +
                '<div class="gpn-muted" style="font-size:0.75rem">' + esc(ev.teacherName || ev.calendarTitle) + '</div>' +
              '</div>'
            ).join('') + '</div>'
          : ((d.batches || []).length
            ? '<div class="gpn-row-list">' + d.batches.map((b) => '<div class="gpn-row is-cyan"><div class="gpn-row-body"><div class="gpn-row-title">' + esc(b.Batch_Name) + '</div><div class="gpn-row-meta"><span>' + esc(b.Days_Schedule) + '</span><span class="gpn-row-dot">&middot;</span><span>' + esc(b.Timing || '-') + '</span></div></div></div>').join('') + '</div>'
            : empty('No scheduled classes found.'))) +
      '</div>' +

      '<div class="gpn-card gpn-mb">' +
        '<h3 class="gpn-card-title" style="margin-bottom:10px">' + r2Icon(ICO.tests, 'icon-monthly-tests', 'gpn-r2-ico-sm') + '<span>Offline Monthly 5-Test Scores (' + (d.offlineScores || []).length + ')</span></h3>' +
        ((d.offlineScores || []).length
          ? '<div class="gpn-row-list">' +
            d.offlineScores.slice().reverse().map((s) => {
              const abs = String(s.Absent_Flag).toUpperCase() === 'TRUE';
              return (
                '<div class="gpn-row ' + (abs ? 'is-err' : (String(s.Test_Type).toUpperCase() === 'MAJOR' ? 'is-gold' : 'is-cyan')) + '">' +
                  '<div class="gpn-row-main">' +
                    '<div class="gpn-row-body">' +
                      '<div class="gpn-row-head"><span class="gpn-row-title">' + esc(s.Test_Title) + '</span>' + statusBadge(s.Test_Type) + '</div>' +
                      '<div class="gpn-row-meta"><span>' + esc(s.Test_Date || s.Month_Label) + '</span><span class="gpn-row-dot">&middot;</span><span>' + (abs ? 'ABSENT' : esc(s.Marks_Obtained) + '/' + esc(s.Max_Marks)) + '</span></div>' +
                    '</div>' +
                    '<div class="gpn-row-right">' + (abs ? '<span class="gpn-badge gpn-badge-err">ABS</span>' : '<span class="gpn-row-metric">' + esc(s.Percentage) + '%</span>') + '</div>' +
                  '</div>' +
                '</div>'
              );
            }).join('') + '</div>'
          : empty('No offline monthly test scores published yet.')) +
      '</div>' +

      '<div class="gpn-card gpn-mb">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + r2Icon(ICO.attendance, 'icon-attendance', 'gpn-r2-ico-sm') + '<span>Attendance (' + esc(d.attendance.percentage) + '%) &amp; Leave Notice</span></h3>' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnSubLeave">+ Leave Notice</button>' +
        '</div>' +
        ((d.attendance.recent || []).length
          ? '<div class="gpn-flex" style="flex-wrap:wrap;gap:6px">' +
            d.attendance.recent.slice(0, 20).map((a) => '<span class="gpn-badge ' + (a.Status === 'PRESENT' ? 'gpn-badge-ok' : a.Status === 'ABSENT' ? 'gpn-badge-err' : 'gpn-badge-warn') + '">' + esc(a.Date) + ': ' + esc(a.Status) + '</span>').join('') +
            '</div>'
          : empty('No attendance records yet.')) +
        ((d.leaveRequests || []).length
          ? '<div class="gpn-mt-sm" style="font-size:0.82rem"><strong>Recent Leave Notices:</strong> ' +
            d.leaveRequests.slice(0, 5).map((lv) => esc(lv.From_Date) + ' (' + esc(lv.Status) + ')').join(' &middot; ') + '</div>'
          : '') +
      '</div>' +

      '<div class="gpn-card">' +
        '<h3 class="gpn-card-title" style="margin-bottom:10px">' + r2Icon(ICO.files, 'icon-study-files', 'gpn-r2-ico-sm') + '<span>GPN Study Files (' + (d.studyFiles || []).length + ')</span></h3>' +
        ((d.studyFiles || []).length
          ? '<div class="gpn-row-list">' +
            d.studyFiles.map((f) =>
              '<div class="gpn-row is-cyan">' +
                '<div class="gpn-row-main">' +
                  '<div class="gpn-row-body">' +
                    '<div class="gpn-row-title">' + esc(f.Title) + '</div>' +
                    '<div class="gpn-row-meta"><span>' + esc(f.Subject || f.Category) + '</span><span class="gpn-row-dot">&middot;</span><span>' + esc(f.Class || 'All Classes') + '</span></div>' +
                    '<div class="gpn-flex gpn-mt-sm" style="gap:7px">' +
                      '<a class="gpn-btn gpn-btn-outline gpn-btn-xs btnTrackSf" data-fid="' + esc(f.File_ID) + '" href="' + esc(f.View_URL) + '" target="_blank" rel="noopener noreferrer">View</a>' +
                      '<a class="gpn-btn gpn-btn-gold gpn-btn-xs btnTrackSf" data-fid="' + esc(f.File_ID) + '" href="' + esc(f.Download_URL) + '" target="_blank" rel="noopener noreferrer">Download</a>' +
                    '</div>' +
                  '</div>' +
                '</div>' +
              '</div>'
            ).join('') + '</div>'
          : empty('No study files uploaded for your class yet.')) +
      '</div>';

    sweepBrokenImages(el);

    el.querySelectorAll('.btnTrackSf').forEach((a) => {
      a.addEventListener('click', () => { GPN.api('offline.files.trackView', { fileId: a.dataset.fid }, { silentAuthRedirect: true }); });
    });

    el.querySelector('#btnSubLeave').addEventListener('click', () => {
      const batchId = (d.batches && d.batches[0] && d.batches[0].Batch_ID) || '';
      openModal('Submit Leave Notice',
        '<form id="frmLv">' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label>From Date (dd-MMM-yyyy) *</label><input class="gpn-input" id="lvFrom" value="' + esc(todayISTStr()) + '" required></div>' +
          '<div class="gpn-field"><label>To Date (dd-MMM-yyyy)</label><input class="gpn-input" id="lvTo" value="' + esc(todayISTStr()) + '"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Reason *</label><textarea class="gpn-textarea" id="lvRea" rows="3" required minlength="3" placeholder="e.g. School exam / Family function / Fever"></textarea></div>' +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Send Leave Notice</button></form>',
        { titleHtml: r2Icon(ICO.attendance, 'icon-attendance', 'gpn-r2-ico-sm') + '<span>Submit Leave Notice</span>', size: 'sm', centeredZoom: true }
      );
      document.getElementById('frmLv').addEventListener('submit', async (e) => {
        e.preventDefault();
        const r = await GPN.api('offline.leaves.submit', {
          studentId: sid,
          batchId,
          fromDate: document.getElementById('lvFrom').value.trim(),
          toDate: document.getElementById('lvTo').value.trim(),
          reason: document.getElementById('lvRea').value.trim()
        });
        if (r.ok) { closeModal(true); toast('Leave notice submitted!', 'ok'); renderOfflineAcademics(el, sid); }
        else toast(r.error || 'Failed.', 'err');
      });
    });
  }

  /* ---- 2B. ONLINE EXAMS, WALLET (RAZORPAY ONLY), PRIVATE R2 MATERIAL & REQUEST BOX ---- */
  async function renderOnlineAcademics(el, user, sid) {
    el.innerHTML = skeletonCards(3);
    const res = await GPN.api('online.portalSummary', { studentId: sid });
    if (!res.ok) { el.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error) + '</div>'; return; }
    const d = res.data || {};
    const attByTest = {};
    (d.attempts || []).forEach((a) => { attByTest[a.Test_ID] = a; });

    el.innerHTML =
      '<div class="gpn-card gpn-card-gold gpn-mb">' +
        '<div class="gpn-between" style="flex-wrap:wrap;gap:10px">' +
          '<div>' +
            '<div class="gpn-muted">Online Exam Wallet ' + helpIcon('wallet') + '</div>' +
            '<div style="font-size:1.65rem;font-weight:800;color:var(--gpn-amber-bright)">' + formatINR(d.walletBalance) + ' ' + statusBadge(d.walletStatus) + '</div>' +
            '<div class="gpn-muted" style="font-size:0.78rem">Active Programmes: ' + ((d.enrolments || []).map((e) => esc(e.Programme_Name) + ' (' + esc(e.Billing_Type) + ')').join(', ') || 'Open Class Access') + '</div>' +
          '</div>' +
          '<div class="gpn-flex">' +
            '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnTopupWal">' + r2Icon(ICO.finance, 'icon-finance', 'gpn-r2-ico-xs') + '<span>Top Up via Razorpay</span></button>' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnReqProg">Request Programme</button>' +
          '</div>' +
        '</div>' +
        (d.walletStatus === 'HELD' ? '<div class="gpn-alert gpn-alert-err gpn-mt-sm">Wallet On Hold — Please contact Guided Path Noida office before attempting paid exams.</div>' : '') +
        '<div class="gpn-mt-sm">' + contextualPolicyLinks(['exam-rules', 'refunds']) + '</div>' +
      '</div>' +

      '<div class="gpn-card gpn-mb">' +
        '<h3 class="gpn-card-title" style="margin-bottom:10px">' + r2Icon(ICO.online, 'icon-online-board', 'gpn-r2-ico-sm') + '<span>Available Online Assessments (' + (d.tests || []).length + ')</span></h3>' +
        ((d.tests || []).length
          ? '<div class="gpn-row-list">' +
            d.tests.map((t) => {
              const att = attByTest[t.Test_ID];
              const isOpen = String(t.Status).toUpperCase() === 'AVAILABLE';
              const priceLbl = t.Prepaid_Included ? 'PREPAID INCLUDED (₹0)' : (Number(t.Effective_Price) > 0 ? formatINR(t.Effective_Price) : 'FREE');
              const alreadySub = att && ['SUBMITTED', 'EVALUATED', 'PUBLISHED'].includes(String(att.Status).toUpperCase());
              const inProg = att && String(att.Status).toUpperCase() === 'ISSUED';
              return (
                '<div class="gpn-row ' + (isOpen && !alreadySub ? 'is-gold' : 'is-cyan') + '">' +
                  '<div class="gpn-row-main">' +
                    '<div class="gpn-row-body">' +
                      '<div class="gpn-row-head"><span class="gpn-row-title">' + esc(t.Title) + '</span>' + statusBadge(alreadySub ? att.Status : t.Status) + '</div>' +
                      '<div class="gpn-row-meta"><span>' + esc(t.Test_ID) + '</span><span class="gpn-row-dot">&middot;</span><span>' + esc(t.Test_Type || 'MINOR') + '</span><span class="gpn-row-dot">&middot;</span><span>' + esc(t.Total_Marks) + ' marks</span><span class="gpn-row-dot">&middot;</span><span>' + esc(t.Duration_Min) + ' min</span><span class="gpn-row-dot">&middot;</span><span><strong>' + esc(priceLbl) + '</strong></span></div>' +
                      '<div class="gpn-mt-sm">' +
                        (isOpen && !alreadySub
                          ? '<button type="button" class="gpn-btn ' + (inProg ? 'gpn-btn-warn' : 'gpn-btn-gold') + ' gpn-btn-xs btnEnterExam" data-tid="' + esc(t.Test_ID) + '">' + (inProg ? 'Resume Exam Room' : 'Enter Exam Room &raquo;') + '</button>'
                          : '<span class="gpn-muted" style="font-size:0.78rem">' + (alreadySub ? 'Submitted (' + esc(att.Status) + ')' : 'Window currently ' + esc(t.Status)) + '</span>') +
                      '</div>' +
                    '</div>' +
                  '</div>' +
                '</div>'
              );
            }).join('') + '</div>'
          : empty('No online exams available for your enrolled programmes yet.')) +
      '</div>' +

      '<div class="gpn-card gpn-mb">' +
        '<h3 class="gpn-card-title" style="margin-bottom:10px">' + r2Icon(ICO.privacy, 'info-privacy', 'gpn-r2-ico-sm') + '<span>Online Study Material (' + (d.studyMaterials || []).length + ')</span></h3>' +
        ((d.studyMaterials || []).length
          ? '<div class="gpn-row-list">' +
            d.studyMaterials.map((m) =>
              '<div class="gpn-row is-cyan">' +
                '<div class="gpn-row-body">' +
                  '<div class="gpn-row-title">' + esc(m.Title) + '</div>' +
                  '<div class="gpn-row-meta"><span>' + esc(m.Subject || m.Category) + (m.Description ? ' — ' + esc(m.Description) : '') + '</span></div>' +
                  '<div class="gpn-flex gpn-mt-sm" style="gap:7px">' +
                    (m.Has_Private_File ? '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-xs btnDlOnlineMat" data-mid="' + esc(m.Material_ID) + '">Secure Download</button>' : '') +
                    (m.Demo_View_URL ? '<a class="gpn-btn gpn-btn-outline gpn-btn-xs" href="' + esc(m.Demo_View_URL) + '" target="_blank" rel="noopener noreferrer">Free Preview</a>' : '') +
                  '</div>' +
                '</div>' +
              '</div>'
            ).join('') + '</div>'
          : empty('No online study material unlocked yet.')) +
      '</div>' +

      '<div class="gpn-card">' +
        '<h3 class="gpn-card-title" style="margin-bottom:10px">' + r2Icon(ICO.tests, 'icon-monthly-tests', 'gpn-r2-ico-sm') + '<span>Published Online Results (' + (d.results || []).length + ')</span></h3>' +
        ((d.results || []).length
          ? '<div class="gpn-row-list">' +
            d.results.map((r) =>
              '<div class="gpn-row is-gold">' +
                '<div class="gpn-row-main">' +
                  '<div class="gpn-row-body">' +
                    '<div class="gpn-row-head"><span class="gpn-row-title">' + esc(r.Test_Title) + '</span>' + statusBadge(r.Test_Type) + '</div>' +
                    '<div class="gpn-row-meta"><span>' + esc(r.Test_Date) + '</span><span class="gpn-row-dot">&middot;</span><span>' + esc(r.Marks_Obtained) + '/' + esc(r.Max_Marks) + '</span></div>' +
                  '</div>' +
                  '<div class="gpn-row-right"><span class="gpn-row-metric">' + esc(r.Percentage) + '%</span></div>' +
                '</div>' +
              '</div>'
            ).join('') + '</div>'
          : empty('No published online results yet.')) +
      '</div>';

    sweepBrokenImages(el);

    el.querySelector('#btnTopupWal').addEventListener('click', () => {
      openModal('Top Up Online Exam Wallet',
        '<form id="frmWalTop">' +
          '<div class="gpn-field"><label>Amount (INR, ₹10 – ₹50,000)</label><input class="gpn-input" type="number" min="10" max="50000" id="wtAmt" value="200" required></div>' +
          '<div class="gpn-flex gpn-mt-sm">' +
            [100, 200, 500, 1000].map((v) => '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnQuickW" data-v="' + v + '">₹' + v + '</button>').join('') +
          '</div>' +
          '<div class="gpn-mt-sm">' + contextualPolicyLinks(['exam-rules', 'refunds']) + '</div>' +
          '<button type="submit" class="gpn-btn gpn-btn-gold gpn-btn-block gpn-mt">Proceed to Razorpay Checkout</button>' +
        '</form>',
        { titleHtml: r2Icon(ICO.finance, 'icon-finance', 'gpn-r2-ico-sm') + '<span>Top Up Online Exam Wallet</span>', size: 'sm', centeredZoom: true }
      );
      document.querySelectorAll('.btnQuickW').forEach((b) => b.addEventListener('click', () => { document.getElementById('wtAmt').value = b.dataset.v; }));
      document.getElementById('frmWalTop').addEventListener('submit', async (e) => {
        e.preventDefault();
        const amt = Number(document.getElementById('wtAmt').value || 0);
        closeModal(true);
        await GPN.payments.startCheckout(
          { flow: 'WALLET', gpnFlow: 'WALLET', studentId: sid, beneficiaryStudentId: sid, amount: amt },
          { onSuccess: () => renderOnlineAcademics(el, user, sid) }
        );
      });
    });

    el.querySelectorAll('.btnEnterExam').forEach((b) => {
      b.addEventListener('click', () => {
        const test = (d.tests || []).find((x) => x.Test_ID === b.dataset.tid);
        if (!test) return;
        if (window.GPN_PORTAL && typeof window.GPN_PORTAL.openExamRoom === 'function') {
          window.GPN_PORTAL.openExamRoom({
            test,
            existingAttempt: attByTest[test.Test_ID] || null,
            policyNotice: d.policyNotice,
            refundsUrl: d.refundsUrl
          });
        }
      });
    });

    el.querySelectorAll('.btnDlOnlineMat').forEach((b) => {
      b.addEventListener('click', async () => {
        b.disabled = true;
        const sr = await GPN.api('online.material.signUrl', { materialId: b.dataset.mid, studentId: sid });
        b.disabled = false;
        if (sr.ok && sr.data && sr.data.url) {
          window.open(sr.data.url, '_blank', 'noopener');
          toast('Secure download link ready (expires in ' + Math.round((sr.data.expiresInSeconds || 600) / 60) + ' min).', 'ok');
        } else {
          toast(sr.error || 'Could not generate download link.', 'err');
        }
      });
    });

    el.querySelector('#btnReqProg').addEventListener('click', () => {
      openModal('Request Programme / Material',
        '<form id="frmPrReq">' +
          '<div class="gpn-field"><label>Request Type</label><select class="gpn-select" id="prqType"><option value="PROGRAMME">Enrol in Online Programme</option><option value="MATERIAL">Request Study Material</option><option value="TEST">Request Specific Chapter Test</option></select></div>' +
          '<div class="gpn-field gpn-mt-sm"><label>Subject / Topic</label><input class="gpn-input" id="prqSub" placeholder="e.g. Class 10 Maths Board Test Series"></div>' +
          '<div class="gpn-field gpn-mt-sm"><label>Message *</label><textarea class="gpn-textarea" id="prqMsg" rows="3" required minlength="4" placeholder="Tell GPN faculty what you need..."></textarea></div>' +
          '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Submit Request</button>' +
        '</form>',
        { titleHtml: r2Icon(ICO.online, 'icon-online-board', 'gpn-r2-ico-sm') + '<span>Request Programme / Material</span>', size: 'sm', centeredZoom: true }
      );
      document.getElementById('frmPrReq').addEventListener('submit', async (e) => {
        e.preventDefault();
        const r = await GPN.api('online.requests.submit', {
          studentId: sid,
          requestType: document.getElementById('prqType').value,
          subject: document.getElementById('prqSub').value.trim(),
          message: document.getElementById('prqMsg').value.trim()
        });
        if (r.ok) { closeModal(true); toast('Request ' + r.data.Request_ID + ' sent to GPN Faculty!', 'ok'); }
        else toast(r.error || 'Failed.', 'err');
      });
    });
  }

  /* ==========================================================================
   * 3. DUAL-BOARD HALL OF EXCELLENCE (LIVE 3D BADGES + SELF COUPON REWARDS)
   * ========================================================================== */
  async function renderToppers(el, user, sid) {
    const stRes = await GPN.api('master.students.get', { studentId: sid });
    const stu = (stRes.ok && stRes.data && stRes.data.student) || {};
    const modes = getModes(user, stu);
    let board = modes.hasOffline ? 'offline' : 'online';

    el.innerHTML =
      '<div class="gpn-card gpn-card-gold">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + r2Icon(ICO.toppers, 'icon-toppers-leaderboard', 'gpn-r2-ico-sm gpn-r2-ico-gold') + '<span>GPN Hall of Excellence</span>' + helpIcon('leaderboard') + '</h3>' +
          '<a class="gpn-btn gpn-btn-outline gpn-btn-xs" href="./leaderboard.html" target="_blank" rel="noopener noreferrer">Full Board</a>' +
        '</div>' +
        (modes.hasOffline && modes.hasOnline
          ? '<div class="gpn-tabs">' +
            '<button type="button" class="gpn-tab-btn active" data-bd="offline">' + r2Icon(ICO.offline, 'icon-offline-board', 'gpn-r2-ico-xs') + '<span>Offline Center Board</span></button>' +
            '<button type="button" class="gpn-tab-btn" data-bd="online">' + r2Icon(ICO.online, 'icon-online-board', 'gpn-r2-ico-xs') + '<span>Online Exams Board</span></button>' +
            '</div>'
          : '') +
        '<div id="topWrap">' + skeletonRows(4) + '</div>' +
      '</div>';

    sweepBrokenImages(el);

    async function loadBoard() {
      const wrap = el.querySelector('#topWrap');
      wrap.innerHTML = skeletonRows(4);
      let r;
      if (board === 'offline') {
        r = await GPN.api('offline.badges.liveBoard', { view: 'MONTHLY', className: stu.Class || 'ALL', limit: 30 }, { silentAuthRedirect: true });
        if (!r || !r.ok) r = await GPN.api('offline.leaderboard', { className: stu.Class || 'ALL', limit: 30 });
      } else {
        r = await GPN.api('online.leaderboard', { className: stu.Class || 'ALL', limit: 30 });
      }
      if (!r || !r.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc((r && r.error) || 'Could not load board.') + '</div>'; return; }
      const rows = (r.data && r.data.leaderboard) || [];
      if (!rows.length) { wrap.innerHTML = empty((r.data && r.data.emptyMessage) || 'Upcoming Test Results'); return; }

      wrap.innerHTML =
        '<div class="gpn-row-list">' +
        rows.map((x) => {
          const xSid = String(x.student_id || x.Student_ID || '');
          const isMe = xSid.toUpperCase() === String(sid).toUpperCase();
          const rk = Number(x.rank ?? x.Rank ?? 0);
          const nm = x.display_name || x.Display_Name || x.Student_Name || 'Student';
          const cls = x.class_name || x.Class || '';
          const cnt = x.tests_count ?? x.Tests_Count ?? 1;
          const pct = Number(x.score_percent ?? x.Avg_Percentage ?? 0).toFixed(1);
          const badges = Array.isArray(x.badges) ? x.badges : (Array.isArray(x.Auto_Badges) ? x.Auto_Badges.map((t) => ({ title: t, tier: 'RARE', icon_url: ICO.star })) : []);
          const rewards = isMe && Array.isArray(x.rewards || x.claimable_rewards) ? (x.rewards || x.claimable_rewards) : [];

          return (
            '<div class="gpn-row ' + (isMe || rk === 1 ? 'is-gold' : 'is-cyan') + '">' +
              '<div class="gpn-row-main">' +
                '<div class="gpn-row-body">' +
                  '<div class="gpn-row-head">' +
                    '<span class="gpn-badge ' + (rk === 1 ? 'gpn-badge-gold' : 'gpn-badge-info') + '">#' + esc(rk) + '</span>' +
                    '<span class="gpn-row-title">' + esc(nm) + (isMe ? ' (You)' : '') + '</span>' +
                  '</div>' +
                  '<div class="gpn-row-meta"><span>' + esc(cls) + '</span><span class="gpn-row-dot">&middot;</span><span>' + esc(cnt) + ' Test(s)</span></div>' +
                  (badges.length
                    ? '<div class="gpn-badge-strip">' +
                      badges.map((b) =>
                        '<span class="gpn-badge-chip ' + tierClass(b.tier) + '">' +
                          imgWithFallback(b.icon_url || ICO.star, b.badge_key || 'badge-faculty-star', b.title || '', 'gpn-r2-ico gpn-r2-ico-xs') +
                          '<span>' + esc(b.title || b) + '</span>' +
                        '</span>'
                      ).join('') +
                      '</div>'
                    : '') +
                  (rewards.length
                    ? '<div class="gpn-badge-strip">' +
                      rewards.map((rw) => '<span class="gpn-coupon-chip">' + esc(rw.reward_label || 'Reward') + (rw.coupon_code ? ': <strong>' + esc(rw.coupon_code) + '</strong>' : '') + '</span>').join('') +
                      '</div>'
                    : '') +
                '</div>' +
                '<div class="gpn-row-right"><span class="gpn-row-metric">' + esc(pct) + '%</span></div>' +
              '</div>' +
            '</div>'
          );
        }).join('') +
        '</div>';

      sweepBrokenImages(wrap);
    }

    el.querySelectorAll('[data-bd]').forEach((b) => {
      b.addEventListener('click', () => {
        board = b.dataset.bd;
        el.querySelectorAll('[data-bd]').forEach((x) => x.classList.toggle('active', x === b));
        loadBoard();
      });
    });
    loadBoard();
  }

  /* ==========================================================================
   * 4. GPN HUBS & CHANNELS
   * ========================================================================== */
  async function renderHubs(el) {
    el.innerHTML = skeletonCards(2);
    const r = await GPN.api('promos.hubs.list');
    const hubs = ((r.ok && r.data && r.data.hubs) || []).filter((h) => String(h.Status || 'ACTIVE').toUpperCase() === 'ACTIVE');
    hubs.sort((a, b) => (Number(a.Display_Order) || 99) - (Number(b.Display_Order) || 99));

    el.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + r2Icon(ICO.files, 'icon-study-files', 'gpn-r2-ico-sm') + '<span>Guided Path Noida Hubs &amp; Resources</span></h3>' +
          '<a class="gpn-btn gpn-btn-outline gpn-btn-xs" href="./resources.html">Open Full Hub</a>' +
        '</div>' +
        (hubs.length
          ? '<div class="gpn-row-list">' +
            hubs.map((h) =>
              '<a class="gpn-row is-cyan is-clickable" href="' + esc(h.URL) + '" target="_blank" rel="noopener noreferrer" style="text-decoration:none">' +
                '<div class="gpn-row-main">' +
                  '<div class="gpn-row-left">' +
                    imgWithFallback(h.Icon_URL || ICO.files, h.Platform || 'icon-study-files', h.Title, 'gpn-r2-ico gpn-r2-ico-lg') +
                    '<div class="gpn-row-body">' +
                      '<div class="gpn-row-title">' + esc(GPN.i18n.getLang() === 'hi' && h.Title_HI ? h.Title_HI : h.Title) + '</div>' +
                      '<div class="gpn-row-meta"><span>' + esc(h.Subtitle || 'Free CBSE/NCERT Study Resource') + '</span></div>' +
                    '</div>' +
                  '</div>' +
                  '<span class="gpn-portal-arrow" aria-hidden="true">&rsaquo;</span>' +
                '</div>' +
              '</a>'
            ).join('') + '</div>'
          : empty('Official hubs coming soon.')) +
      '</div>';
    sweepBrokenImages(el);
  }

  /* ==========================================================================
   * 5. RECEIPTS, FEES, WELCOME KIT PDF (EN/HI/BOTH) & PURE-WHITE REPORT VAULT
   * ========================================================================== */
  async function renderVault(el, user, sid) {
    el.innerHTML = skeletonCards(3);
    const stRes = await GPN.api('master.students.get', { studentId: sid });
    const stu = (stRes.ok && stRes.data && stRes.data.student) || {};
    const modes = getModes(user, stu);

    const [feeRes, purRes] = await Promise.all([
      modes.hasOffline ? GPN.api('fees.portalSummary', { studentId: sid }) : Promise.resolve({ ok: false }),
      GPN.api('estore.myPurchases', { studentId: sid })
    ]);
    const fee = (feeRes.ok && feeRes.data) || { cycles: [], receipts: [], unpaidTotal: 0 };
    const purchases = (purRes.ok && purRes.data && purRes.data.purchases) || [];

    el.innerHTML =
      '<div class="gpn-card gpn-card-gold gpn-mb">' +
        '<div class="gpn-between" style="flex-wrap:wrap;gap:10px">' +
          '<div>' +
            '<h3 class="gpn-card-title">' + r2Icon(ICO.vault, 'icon-vault', 'gpn-r2-ico-sm gpn-r2-ico-gold') + '<span>Receipts &amp; Academic Report Vault</span></h3>' +
            '<div class="gpn-muted" style="font-size:0.82rem;margin-top:2px">Print official Pure-White A4 Welcome Kits, Report Cards, Fee Receipts, and E-Store Downloads.</div>' +
          '</div>' +
          '<div class="gpn-flex">' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnPrintStuWk">' + r2Icon(ICO.print, 'icon-print', 'gpn-r2-ico-xs') + '<span>Welcome Kit PDF</span></button>' +
            '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnPrintStuRc">' + r2Icon(ICO.print, 'icon-print', 'gpn-r2-ico-xs') + '<span>Report Card PDF</span></button>' +
          '</div>' +
        '</div>' +
      '</div>' +

      (modes.hasOffline
        ? '<div class="gpn-card gpn-mb">' +
            '<div class="gpn-card-header">' +
              '<h3 class="gpn-card-title">' + r2Icon(ICO.finance, 'icon-finance', 'gpn-r2-ico-sm') + '<span>GPN Center Fee Cycles</span>' + helpIcon('fees') + '</h3>' +
              '<span class="gpn-badge ' + (fee.unpaidTotal > 0 ? 'gpn-badge-warn' : 'gpn-badge-ok') + '">Pending: ' + formatINR(fee.unpaidTotal) + '</span>' +
            '</div>' +
            '<div class="gpn-mb">' + contextualPolicyLinks(['fees', 'refunds']) + '</div>' +
            ((fee.cycles || []).length
              ? '<div class="gpn-row-list">' +
                fee.cycles.map((c) => {
                  const paid = String(c.Payment_Status).toUpperCase() === 'PAID';
                  const unpaid = String(c.Payment_Status).toUpperCase() === 'UNPAID';
                  return (
                    '<div class="gpn-row ' + (paid ? 'is-ok' : (unpaid ? 'is-gold' : 'is-cyan')) + '">' +
                      '<div class="gpn-row-main">' +
                        '<div class="gpn-row-body">' +
                          '<div class="gpn-row-head"><span class="gpn-row-title">' + esc(c.Cycle_Label) + '</span>' + statusBadge(c.Payment_Status) + '</div>' +
                          '<div class="gpn-row-meta"><span>Due: ' + esc(c.Due_Date) + '</span><span class="gpn-row-dot">&middot;</span><span><strong>' + formatINR(c.Cycle_Fee) + '</strong></span></div>' +
                        '</div>' +
                        '<div class="gpn-row-right">' +
                          (paid && c.Receipt_No
                            ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnStuRcp" data-rcp="' + esc(c.Receipt_No) + '">' + r2Icon(ICO.print, 'icon-print', 'gpn-r2-ico-xs') + '<span>Receipt</span></button>'
                            : (unpaid ? '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-xs btnStuPayFee" data-cid="' + esc(c.Cycle_ID) + '">Pay Full Fee</button>' : '')) +
                        '</div>' +
                      '</div>' +
                    '</div>'
                  );
                }).join('') + '</div>'
              : empty('No fee cycles generated yet.')) +
          '</div>'
        : '') +

      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + r2Icon(ICO.purchases, 'icon-purchases', 'gpn-r2-ico-sm') + '<span>My E-Store Purchases (' + purchases.length + ')</span></h3>' +
          '<a class="gpn-btn gpn-btn-outline gpn-btn-xs" href="./estore.html#purchases">Open E-Store &raquo;</a>' +
        '</div>' +
        (purchases.length
          ? '<div class="gpn-row-list">' +
            purchases.map((o) =>
              '<div class="gpn-row is-cyan">' +
                '<div class="gpn-row-body">' +
                  '<div class="gpn-between"><strong>' + esc(o.Order_ID) + ' &middot; ' + esc(o.Order_Date) + '</strong><strong>' + formatINR(o.Amount_Paid) + '</strong></div>' +
                  (o.Items || []).map((it) =>
                    '<div class="gpn-between gpn-mt-sm" style="font-size:0.83rem"><span>' + esc(it.name) + '</span>' +
                    (it.hasDownload ? '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-xs btnStuDl" data-oid="' + esc(o.Order_ID) + '" data-pid="' + esc(it.productId) + '">Download</button>' : '<span class="gpn-muted">' + esc(it.productType) + '</span>') +
                    '</div>'
                  ).join('') +
                '</div>' +
              '</div>'
            ).join('') + '</div>'
          : empty('No E-Store purchases yet.')) +
      '</div>';

    sweepBrokenImages(el);

    el.querySelector('#btnPrintStuWk').addEventListener('click', () => openWelcomeKitModal(stu));

    el.querySelector('#btnPrintStuRc').addEventListener('click', async () => {
      const r = await GPN.api('reports.studentCard', { studentId: sid, sessionLabel: 'ALL' });
      if (!r.ok) { toast(r.error || 'Could not build report card.', 'err'); return; }
      printPureWhitePdf('Report Card — ' + sid, buildReportCardHtml(r.data));
    });

    el.querySelectorAll('.btnStuRcp').forEach((b) => {
      b.addEventListener('click', async () => {
        const r = await GPN.api('reports.feeReceipt', { receiptNo: b.dataset.rcp });
        if (!r.ok) { toast(r.error || 'Receipt not found.', 'err'); return; }
        printPureWhitePdf('Receipt — ' + b.dataset.rcp, buildReceiptHtml(r.data));
      });
    });

    el.querySelectorAll('.btnStuPayFee').forEach((b) => {
      b.addEventListener('click', async () => {
        await GPN.payments.startCheckout(
          { flow: 'FEE', gpnFlow: 'FEE', cycleId: b.dataset.cid },
          { onSuccess: () => renderVault(el, user, sid) }
        );
      });
    });

    el.querySelectorAll('.btnStuDl').forEach((b) => {
      b.addEventListener('click', async () => {
        b.disabled = true;
        const r = await GPN.api('estore.download.signUrl', { orderId: b.dataset.oid, productId: b.dataset.pid });
        b.disabled = false;
        if (r.ok && r.data.url) window.open(r.data.url, '_blank', 'noopener');
        else toast(r.error || 'Download failed.', 'err');
      });
    });
  }

  window.GPN_MODULES = window.GPN_MODULES || {};
  window.GPN_MODULES['portal-student'] = { render };
})();
