/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.5.19 — 16 Gaming Badges,
 * Central R2_ICON_VER & Institute Logo Print Separation)
 * File: gpn-hub/modules/mod-portal-student.js
 * Module: portal-student
 * Mode-Aware Student Portal (OFFLINE | ONLINE | BOTH):
 * - Sections: home | academics | toppers | hubs | vault
 * - 1-Tap "Add to My Google Calendar" (?cid=) & Apple/Outlook (.ics)
 * - Live 16 GPN Gaming Achievement Badges (Offline-Only) + Tap-to-View Details
 *   & Self Coupon Visibility via GPN.enrichEarnedBadge() / core-registry.js
 * - Step B App-Only N-Cycle Fee Discount Code Picker + Live Validator on Pay Full Fee
 * - Online Exam Room Integration (ISSUED/IN_PROGRESS/UNLOCKED resume + windowId)
 * - Pure-White A4 Welcome Kit PDF (EN / HI / Both), Report Card & Receipt PDF
 *   using GPN.URLS.INSTITUTE_LOGO (gpn-logo1.jpg) per Branding Separation Rule
 * - Prominent Glossy #0A192F R2 Icon Tiles (24px–54px) & In-Memory SWR Cache
 * ============================================================================ */

(function () {
  'use strict';

  const {
    esc, formatINR, todayISTStr, statusBadge, toast, openModal, closeModal,
    helpIcon, contextualPolicyLinks, renderSvgTrendChart, printPureWhitePdf,
    imgWithFallback, sweepBrokenImages, loading, empty, skeletonCards, skeletonRows
  } = GPN.ui;

  const r2Ico = (fn) => (typeof GPN.r2IconUrl === 'function' ? GPN.r2IconUrl(fn) : ('https://assets.guidedpathnoida.in/gpn/gpn-big-merge/' + fn + '?v=' + encodeURIComponent(GPN.R2_ICON_VER || GPN.VERSION || '2026.5.19')));
  const r2Bdg = (fn) => (typeof GPN.r2BadgeUrl === 'function' ? GPN.r2BadgeUrl(fn) : ('https://assets.guidedpathnoida.in/gpn/app-badges/' + fn + '?v=' + encodeURIComponent(GPN.R2_ICON_VER || GPN.VERSION || '2026.5.19')));
  const r2Any = (u) => (typeof GPN.r2Url === 'function' ? GPN.r2Url(u) : String(u || ''));

  const ICO = {
    student: GPN.URLS.ICON_STUDENT_PORTAL || r2Ico('student-portal.png'),
    batches: GPN.URLS.ICON_BATCHES || r2Ico('icon-batches.png'),
    attendance: GPN.URLS.ICON_ATTENDANCE || r2Ico('icon-attendance.png'),
    tests: GPN.URLS.ICON_MONTHLY_TESTS || r2Ico('icon-monthly-tests.png'),
    files: GPN.URLS.ICON_STUDY_FILES || r2Ico('icon-study-files.png'),
    cal: GPN.URLS.ICON_CLASS_SCHEDULES || r2Ico('icon-class-schedules.png'),
    toppers: GPN.URLS.ICON_TOPPERS || r2Ico('icon-toppers-leaderboard.png'),
    finance: GPN.URLS.ICON_FINANCE || r2Ico('icon-finance.png'),
    vault: GPN.URLS.ICON_VAULT || r2Ico('icon-vault.png'),
    print: GPN.URLS.ICON_PRINT || r2Ico('icon-print.png'),
    profile: GPN.URLS.ICON_PROFILE || r2Ico('icon-profile.png'),
    estore: GPN.URLS.ICON_ESTORE || r2Ico('estore-shop.png'),
    purchases: GPN.URLS.ICON_PURCHASES || r2Ico('icon-purchases.png'),
    online: GPN.URLS.ICON_ONLINE_BOARD || r2Ico('icon-online-board.png'),
    offline: GPN.URLS.ICON_OFFLINE_BOARD || r2Ico('icon-offline-board.png'),
    privacy: GPN.URLS.ICON_INFO_PRIVACY || r2Ico('info-privacy.png'),
    star: GPN.URLS.BADGE_FACULTY_STAR || r2Bdg('badge-faculty-star.png'),
    ann: GPN.URLS.ICON_ANNOUNCEMENTS || r2Ico('icon-announcements.png')
  };

  /* Legacy VPS snake_case badge_key -> Master 16-Badge Registry bridge */
  const LEGACY_BADGE_KEY_MAP = {
    consistent_learner: 'RARE_CONSISTENT',
    streak_10_days: 'RARE_STREAK10',
    comeback_champ: 'RARE_COMEBACK',
    notes_explorer: 'RARE_NOTES',
    top3_streak_2: 'MYTHIC_STREAK2',
    udaan_achiever: 'MYTHIC_UDAAN',
    warrior_5_tests: 'MYTHIC_WARRIOR5',
    senior_mentor: 'MYTHIC_SENIOR',
    hattrick_rank1: 'LEGEND_HATTRICK',
    major_topper: 'LEGEND_MAJOR',
    centurion_100: 'LEGEND_CENTURION',
    session_veteran: 'LEGEND_VETERAN',
    faculty_star: 'FACULTY_STAR'
  };

  function resolveMasterBadge(raw) {
    if (!raw) return null;
    if (typeof raw === 'string') {
      const low = raw.trim().toLowerCase();
      const mapped = LEGACY_BADGE_KEY_MAP[low] || raw.trim();
      const meta = typeof GPN.getBadgeMeta === 'function' ? GPN.getBadgeMeta(mapped) : null;
      return meta
        ? Object.assign({}, meta)
        : { badge_key: mapped, title: raw, shortTitle: raw, tier: 'RARE', iconUrl: ICO.star };
    }
    const rawKey = String(raw.badge_key || raw.badgeKey || raw.key || raw.id || '').trim();
    const mapped = LEGACY_BADGE_KEY_MAP[rawKey.toLowerCase()] || rawKey;
    const enriched = typeof GPN.enrichEarnedBadge === 'function'
      ? GPN.enrichEarnedBadge(Object.assign({}, raw, { badge_key: mapped || rawKey }))
      : raw;
    return Object.assign({}, enriched, {
      badge_key: (enriched && enriched.badge_key) || mapped || 'badge',
      title: (enriched && enriched.title) || raw.title || mapped,
      shortTitle: (enriched && (enriched.shortTitle || enriched.title)) || raw.title || mapped,
      tier: String((enriched && enriched.tier) || raw.tier || 'RARE').toUpperCase(),
      iconUrl: (enriched && (enriched.iconUrl || enriched.icon_url)) || (raw.icon_url ? r2Any(raw.icon_url) : ICO.star)
    });
  }

  function openStudentBadgeModal(badge) {
    if (!badge) return;
    const b = resolveMasterBadge(badge) || badge;
    const isHi = GPN.i18n && GPN.i18n.getLang() === 'hi';
    const isFaculty = Boolean(b.isFacultySpecial || b.tier === 'SPECIAL');
    const html =
      '<div class="lb-badge-modal-card" style="text-align:center">' +
        imgWithFallback(b.iconUrl || ICO.star, b.filename || b.badge_key || 'badge-faculty-star', b.title, 'lb-badge-modal-img') +
        '<div style="font-family:var(--gpn-font-display);font-size:1.12rem;font-weight:800;color:#FFFFFF;margin-top:8px">' + esc(b.title) + '</div>' +
        (b.tagline ? '<div style="font-size:0.84rem;font-weight:600;color:#E2ECF9;margin-top:3px">&ldquo;' + esc(b.tagline) + '&rdquo;</div>' : '') +
        '<div class="gpn-mt-sm"><span class="gpn-badge ' + (b.tier === 'LEGENDARY' ? 'gpn-badge-gold' : 'gpn-badge-info') + '">' + esc(b.tier) + (b.tierColor ? ' · ' + esc(b.tierColor) : '') + '</span></div>' +
        '<div class="lb-badge-kv gpn-mt">' +
          '<div class="lb-badge-kv-row"><span class="lb-badge-kv-lbl">' + (isHi ? 'पात्रता' : 'Eligibility') + '</span><span class="lb-badge-kv-val" style="color:var(--gpn-cyan-bright)">' + (isFaculty ? 'GPN Faculty Recognition' : (isHi ? 'केवल ऑफ़लाइन सेंटर छात्र' : 'Offline Center Students Only')) + '</span></div>' +
          (b.animal ? '<div class="lb-badge-kv-row"><span class="lb-badge-kv-lbl">Totem</span><span class="lb-badge-kv-val">' + esc(b.animal) + '</span></div>' : '') +
          (b.coreQuality ? '<div class="lb-badge-kv-row"><span class="lb-badge-kv-lbl">Core Quality</span><span class="lb-badge-kv-val" style="color:var(--gpn-amber-bright)">' + esc(b.coreQuality) + '</span></div>' : '') +
          (b.meaning ? '<div class="lb-badge-kv-row" style="flex-direction:column;align-items:flex-start;gap:4px"><span class="lb-badge-kv-lbl">Meaning</span><span class="lb-badge-kv-val" style="text-align:left;font-weight:500;color:#DCE7F7">' + esc(b.meaning) + '</span></div>' : '') +
          (b.message ? '<div class="lb-badge-kv-row" style="flex-direction:column;align-items:flex-start;gap:4px"><span class="lb-badge-kv-lbl">Message</span><span class="lb-badge-kv-val" style="text-align:left;font-style:italic;color:#E2ECF9">&ldquo;' + esc(b.message) + '&rdquo;</span></div>' : '') +
        '</div>' +
      '</div>';
    openModal(b.title || 'Achievement Badge', html, { size: 'sm', centeredZoom: true });
    sweepBrokenImages(document.getElementById('gpnModalBody'));
  }

  /* Prominent Glossy R2 Tile Helper (Sized for Crisp Detail Visibility) */
  function tileIco(url, key, px, extraCls) {
    const s = Number(px || 28);
    const rad = Math.max(5, Math.round(s * 0.22));
    return (
      '<img class="gpn-r2-ico' + (extraCls ? ' ' + extraCls : '') + '"' +
      ' src="' + esc(url) + '"' +
      ' data-fallback-key="' + esc(key || 'student-portal') + '"' +
      ' alt="" loading="lazy"' +
      ' style="width:' + s + 'px;height:' + s + 'px;min-width:' + s + 'px;border-radius:' + rad + 'px;object-fit:cover;flex-shrink:0;vertical-align:middle">'
    );
  }

  /* ==========================================================================
   * IN-MEMORY STALE-WHILE-REVALIDATE CACHE (90s TTL + Write Invalidation)
   * ========================================================================== */
  const CACHE_TTL_MS = 90000;
  const _cache = Object.create(null);
  let _renderToken = 0;

  function getCached(key) {
    const item = _cache[key];
    if (!item || (Date.now() - item.ts) > CACHE_TTL_MS) return null;
    return item.data;
  }

  function setCached(key, data) {
    _cache[key] = { data, ts: Date.now() };
  }

  function invalidateCache(keys) {
    if (!keys) {
      Object.keys(_cache).forEach((k) => { delete _cache[k]; });
      return;
    }
    (Array.isArray(keys) ? keys : [keys]).forEach((k) => { delete _cache[k]; });
  }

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

  /* ==========================================================================
   * PURE-WHITE OFFICIAL FEE RECEIPT & ACADEMIC REPORT CARD HTML BUILDERS
   * Branding Separation: Printed A4 documents strictly use INSTITUTE_LOGO (gpn-logo1.jpg)
   * ========================================================================== */
  function buildReceiptHtml(d) {
    const b = d.brand || {};
    const r = d.receipt || {};
    const s = d.student || {};
    const discAmt = Number(r.Discount_Amount || 0);
    const origAmt = Number(r.Original_Amount || r.Amount || 0);
    const printLogo = b.logo || GPN.URLS.INSTITUTE_LOGO || 'https://assets.guidedpathnoida.in/gpn/gpn-logo1.jpg';
    return (
      '<div class="hdr"><div class="hdr-left"><img src="' + esc(printLogo) + '" alt="GPN">' +
      '<div><h2>' + esc(b.name || 'Guided Path Noida') + ' — Official Fee Receipt</h2>' +
      '<div class="meta">Receipt: <strong>' + esc(r.Receipt_No) + '</strong> &middot; Paid: ' + esc(r.Paid_At || '') + '</div></div></div></div>' +
      '<div class="box"><table><tbody>' +
      '<tr><th>Student</th><td><strong>' + esc(s.Student_Name || r.Student_Name) + '</strong> (' + esc(s.Student_ID || r.Student_ID) + ')</td><th>Class</th><td>' + esc(s.Class || r.Class || '-') + '</td></tr>' +
      '<tr><th>Fee Cycle</th><td>' + esc(r.Cycle_Label) + ' (' + esc(r.Cycle_ID || '-') + ')</td><th>Payment Channel</th><td>' + esc(r.Method || '-') + '</td></tr>' +
      (discAmt > 0
        ? '<tr><th>Cycle Base Fee</th><td>' + formatINR(origAmt) + '</td><th>Portal Promo (' + esc(r.Promo_Code || 'OFFER') + ')</th><td>-' + formatINR(discAmt) + '</td></tr>'
        : '') +
      '<tr><th>Reference</th><td>' + esc(r.Reference || '-') + '</td><th>Net Amount Paid</th><td><strong>' + formatINR(r.Amount) + '</strong> (Full Cycle Paid)</td></tr>' +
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
    const printLogo = b.logo || GPN.URLS.INSTITUTE_LOGO || 'https://assets.guidedpathnoida.in/gpn/gpn-logo1.jpg';
    return (
      '<div class="hdr"><div class="hdr-left"><img src="' + esc(printLogo) + '" alt="GPN">' +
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
      titleHtml: tileIco(ICO.print, 'icon-print', 30) + '<span>Print Student Welcome Kit PDF</span>',
      size: 'sm',
      centeredZoom: true
    });

    function launchPrint(mode) {
      closeModal(true);
      const printLogo = GPN.URLS.INSTITUTE_LOGO || 'https://assets.guidedpathnoida.in/gpn/gpn-logo1.jpg';
      const header =
        '<div class="hdr"><div class="hdr-left"><img src="' + esc(printLogo) + '" alt="GPN">' +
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
   * STEP B APP-ONLY FEE CHECKOUT MODAL (Promo Picker + Live Server Validation)
   * ========================================================================== */
  async function openFeeCheckoutModal(cycle, sid, onPaid) {
    const baseFee = Number(cycle.Cycle_Fee || cycle.amount || 0);
    let appliedCode = '';
    let netFee = baseFee;

    openModal('Pay GPN Center Fee — ' + cycle.Cycle_Label,
      '<div class="gpn-act-summary gpn-mb">' +
        '<div style="font-weight:800;color:#FFF">' + esc(cycle.Cycle_Label) + ' (' + esc(cycle.Cycle_ID) + ')</div>' +
        '<div class="gpn-muted" style="font-size:0.8rem;margin-top:3px">Due: ' + esc(cycle.Due_Date) + ' &middot; Full Monthly Cycle Settlement</div>' +
        '<div style="margin-top:6px;font-size:0.9rem">Base Fee: <strong style="color:var(--gpn-amber-bright)">' + formatINR(baseFee) + '</strong></div>' +
      '</div>' +

      '<div id="sfPromoAvailWrap" class="gpn-mb"><div class="gpn-muted" style="font-size:0.78rem">Checking available App-Only Fee Offers...</div></div>' +

      '<div class="gpn-field gpn-mb">' +
        '<label>App-Only Fee Discount Code (Optional)</label>' +
        '<div class="gpn-flex">' +
          '<input class="gpn-input" id="sfPromoInp" placeholder="Enter promo code" style="text-transform:uppercase;flex:1">' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnSfApplyPromo">Apply</button>' +
          '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm gpn-hidden" id="btnSfClearPromo">Remove</button>' +
        '</div>' +
      '</div>' +

      '<div id="sfPromoResult" class="gpn-hidden gpn-mb"></div>' +
      '<div class="gpn-mb">' + contextualPolicyLinks(['fees', 'refunds']) + '</div>' +

      '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-lg gpn-btn-block" id="btnSfPayNow">' +
        tileIco(ICO.finance, 'icon-finance', 24) + '<span id="sfPayLabel">Pay ' + formatINR(baseFee) + ' via Razorpay</span>' +
      '</button>',
      { titleHtml: tileIco(ICO.finance, 'icon-finance', 30) + '<span>Pay GPN Center Fee</span>', size: 'sm', centeredZoom: true }
    );

    const promoInp = document.getElementById('sfPromoInp');
    const applyBtn = document.getElementById('btnSfApplyPromo');
    const clearBtn = document.getElementById('btnSfClearPromo');
    const resBox = document.getElementById('sfPromoResult');
    const payBtn = document.getElementById('btnSfPayNow');
    const payLbl = document.getElementById('sfPayLabel');
    const availWrap = document.getElementById('sfPromoAvailWrap');

    function resetPromo() {
      appliedCode = '';
      netFee = baseFee;
      if (promoInp) promoInp.value = '';
      if (clearBtn) clearBtn.classList.add('gpn-hidden');
      if (resBox) { resBox.className = 'gpn-hidden gpn-mb'; resBox.innerHTML = ''; }
      if (payLbl) payLbl.textContent = 'Pay ' + formatINR(baseFee) + ' via Razorpay';
    }

    async function validateCode(code) {
      const clean = String(code || '').trim().toUpperCase();
      if (!clean) { resetPromo(); return; }
      applyBtn.disabled = true;
      applyBtn.textContent = '...';
      const vr = await GPN.api('fees.promos.validate', { promoCode: clean, feeCycleId: cycle.Cycle_ID });
      applyBtn.disabled = false;
      applyBtn.textContent = 'Apply';
      if (!vr.ok) {
        appliedCode = '';
        netFee = baseFee;
        resBox.className = 'gpn-alert gpn-alert-err gpn-mb';
        resBox.textContent = vr.error || 'Promo code is not eligible for this cycle.';
        payLbl.textContent = 'Pay ' + formatINR(baseFee) + ' via Razorpay';
        clearBtn.classList.add('gpn-hidden');
        return;
      }
      const d = vr.data || {};
      appliedCode = d.code || clean;
      netFee = Number(d.netAmount ?? baseFee);
      promoInp.value = appliedCode;
      clearBtn.classList.remove('gpn-hidden');
      resBox.className = 'gpn-alert gpn-alert-ok gpn-mb';
      resBox.innerHTML =
        '<strong>' + esc(appliedCode) + ' Applied!</strong> Saved <strong>' + formatINR(d.discountAmount || 0) + '</strong>' +
        ' &middot; Net Payable: <strong>' + formatINR(netFee) + '</strong>' +
        '<div style="font-size:0.76rem;margin-top:3px">Cycle ' + esc(d.cycleUseNo || 1) + ' of ' + esc(d.maxCycles || 1) +
        (d.perkType && d.perkType !== 'NONE' ? ' &middot; Bonus Perk: ' + esc(d.perkType) + ' (' + esc(d.perkValue) + ')' : '') + '</div>';
      payLbl.textContent = 'Pay ' + formatINR(netFee) + ' via Razorpay';
    }

    applyBtn.addEventListener('click', () => validateCode(promoInp.value));
    clearBtn.addEventListener('click', resetPromo);

    payBtn.addEventListener('click', async () => {
      closeModal(true);
      await GPN.payments.startCheckout(
        {
          flow: 'FEE',
          gpnFlow: 'FEE',
          cycleId: cycle.Cycle_ID,
          referenceId: cycle.Cycle_ID,
          promoCode: appliedCode || undefined
        },
        {
          onSuccess: () => {
            invalidateCache();
            if (onPaid) onPaid();
          }
        }
      );
    });

    const avRes = await GPN.api('fees.promos.myAvailable', { studentId: sid }, { silentAuthRedirect: true });
    if (!document.contains(availWrap)) return;
    const offers = (avRes.ok && avRes.data && (avRes.data.promos || avRes.data.offers)) || [];
    const eligible = offers.filter((o) => Number(o.remainingCycles ?? o.remaining_cycles ?? 1) > 0);
    if (!eligible.length) {
      availWrap.innerHTML = '';
      return;
    }
    availWrap.innerHTML =
      '<div class="gpn-muted" style="font-size:0.76rem;margin-bottom:5px">Available App-Only Offers (Tap to Apply):</div>' +
      '<div class="gpn-flex" style="flex-wrap:wrap;gap:6px">' +
      eligible.map((o) => {
        const code = o.code || o.Code;
        const lbl = (o.discount_type || o.discountType) === 'PERCENT'
          ? (Number(o.discount_value ?? o.discountValue) + '% OFF')
          : (formatINR(o.discount_value ?? o.discountValue) + ' OFF');
        return '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnPickOffer" data-code="' + esc(code) + '"><strong>' + esc(code) + '</strong> &middot; ' + esc(lbl) + '</button>';
      }).join('') +
      '</div>';
    availWrap.querySelectorAll('.btnPickOffer').forEach((b) => {
      b.addEventListener('click', () => validateCode(b.dataset.code));
    });
  }

  /* ==========================================================================
   * ENTRY POINT (Called by portal.html with { section })
   * ========================================================================== */
  async function render(container, user, opts) {
    const section = (opts && opts.section) || 'home';
    const sid = user.userId;
    _renderToken++;
    const tok = _renderToken;
    const ctx = { tok, getToken: () => _renderToken, forceRefresh: Boolean(opts && opts.forceRefresh) };

    if (section === 'home') return renderHome(container, user, sid, ctx);
    if (section === 'academics') return renderAcademics(container, user, sid, ctx);
    if (section === 'toppers') return renderToppers(container, user, sid, ctx);
    if (section === 'hubs') return renderHubs(container, ctx);
    if (section === 'vault') return renderVault(container, user, sid, ctx);
    return renderHome(container, user, sid, ctx);
  }

  /* ==========================================================================
   * 1. FIVE-ZONE STUDENT APP HOME
   * ========================================================================== */
  async function renderHome(el, user, sid, ctx) {
    const cacheKey = 'home_' + sid;
    const cached = !ctx.forceRefresh ? getCached(cacheKey) : null;

    function paint(bundle) {
      const stu = bundle.stu || {};
      const modes = getModes(user, stu);
      const notes = bundle.notes || [];
      const unreadNotes = notes.filter((n) => String(n.Status).toUpperCase() !== 'SEEN');
      const off = bundle.off || null;
      const on = bundle.on || null;
      const fee = bundle.fee || null;
      const lbRows = bundle.lbRows || [];

      const myLbRow = lbRows.find((r) => String(r.student_id || r.Student_ID || '').toUpperCase() === String(sid).toUpperCase());
      const myBadges = (modes.hasOffline && myLbRow && Array.isArray(myLbRow.badges))
        ? myLbRow.badges.map((b) => resolveMasterBadge(b)).filter(Boolean)
        : [];
      const myRewards = (modes.hasOffline && myLbRow && Array.isArray(myLbRow.rewards || myLbRow.claimable_rewards))
        ? (myLbRow.rewards || myLbRow.claimable_rewards)
        : [];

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
          '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnJumpExamHome">Open Exams &raquo;</button>' +
          '</div>'
        );
      }
      if (modes.hasOffline && fee && Number(fee.unpaidTotal) > 0) {
        urgentHtml.push(
          '<div class="gpn-alert gpn-alert-warn gpn-between">' +
          '<span><strong>Pending GPN Center Fees:</strong> ' + formatINR(fee.unpaidTotal) + '</span>' +
          '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnJumpFeeHome">View &amp; Pay &raquo;</button>' +
          '</div>'
        );
      }

      const myBadgeStripHtml = myBadges.length
        ? '<div class="gpn-badge-strip" style="margin-top:10px">' +
          myBadges.map((b, idx) =>
            '<button type="button" class="gpn-badge-chip ' + tierClass(b.tier) + ' btnStuBadgeTap" data-bidx="' + idx + '" style="cursor:pointer" title="Tap for badge details">' +
            tileIco(b.iconUrl || ICO.star, b.filename || b.badge_key || 'badge-faculty-star', 24) +
            '<span>' + esc(b.shortTitle || b.title) + '</span>' +
            '</button>'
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

      const attObj = (off && off.attendance) || { percentage: 0, presentDays: 0, totalDays: 0 };

      el.innerHTML =
        '<div id="stuPushPromptHost"></div>' +

        '<div class="gpn-card gpn-card-gold gpn-mb">' +
          '<div class="gpn-between" style="flex-wrap:wrap;gap:10px">' +
            '<div style="display:flex;align-items:center;gap:12px;min-width:0">' +
              tileIco(ICO.student, 'student-portal', 54) +
              '<div style="min-width:0">' +
                '<h2 style="margin:0;font-size:1.18rem;color:var(--gpn-amber-bright)">Namaste, ' + esc(stu.Student_Name || user.displayName) + '!</h2>' +
                '<div class="gpn-muted" style="margin-top:3px;font-size:0.83rem">' + esc(stu.Student_ID || sid) + ' &middot; ' + esc(stu.Class || '-') + ' &middot; ' + esc(stu.Mode || 'ONLINE') + (stu.Batch_Name && modes.hasOffline ? ' &middot; ' + esc(stu.Batch_Name) : '') + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="gpn-flex">' + statusBadge(stu.Student_Status || 'ACTIVE') + helpIcon('student-login') + '</div>' +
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
            ? '<div class="gpn-kpi"><div class="gpn-kpi-label">Class Attendance</div><div class="gpn-kpi-value">' + esc(attObj.percentage) + '%</div><div class="gpn-kpi-sub">' + esc(attObj.presentDays) + ' / ' + esc(attObj.totalDays) + ' classes</div></div>'
            : '') +
          (modes.hasOnline && on
            ? '<div class="gpn-kpi"><div class="gpn-kpi-label">Exam Wallet</div><div class="gpn-kpi-value" style="color:var(--gpn-amber-bright)">' + formatINR(on.walletBalance) + '</div><div class="gpn-kpi-sub">' + esc(on.walletStatus) + ' &middot; ' + (on.enrolments || []).length + ' programme(s)</div></div>'
            : '') +
          '<div class="gpn-kpi"><div class="gpn-kpi-label">Published Tests</div><div class="gpn-kpi-value">' + esc(trendPts.length) + '</div><div class="gpn-kpi-sub">' + (trendPts.length ? 'Latest: ' + Math.round(trendPts[trendPts.length - 1].pct) + '%' : 'Upcoming tests') + '</div></div>' +
        '</div>' +

        '<div class="gpn-card gpn-mb">' +
          '<div class="gpn-card-header"><h3 class="gpn-card-title">' + tileIco(ICO.tests, 'icon-monthly-tests', 34) + '<span>Performance Trend (Minor vs. Major)</span></h3></div>' +
          renderSvgTrendChart(trendPts) +
        '</div>' +

        '<div class="gpn-card">' +
          '<h3 class="gpn-card-title" style="margin-bottom:12px">' + tileIco(ICO.star, 'badge-faculty-star', 34) + '<span>Quick Access</span></h3>' +
          '<div class="gpn-grid gpn-grid-3">' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" data-go="academics">' + tileIco(modes.hasOffline ? ICO.batches : ICO.online, 'icon-batches', 28) + '<span>' + (modes.hasOffline ? 'Coaching &amp; Schedule' : 'Online Exams') + '</span></button>' +
            '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" data-go="toppers">' + tileIco(ICO.toppers, 'icon-toppers-leaderboard', 28) + '<span>Hall of Excellence</span></button>' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" data-go="vault">' + tileIco(ICO.vault, 'icon-vault', 28) + '<span>Receipts &amp; Vault</span></button>' +
            '<a class="gpn-btn gpn-btn-outline gpn-btn-sm" href="./schedule.html">' + tileIco(ICO.cal, 'icon-class-schedules', 28) + '<span>Live Schedule</span></a>' +
            '<a class="gpn-btn gpn-btn-outline gpn-btn-sm" href="./estore.html">' + tileIco(ICO.estore, 'estore-shop', 28) + '<span>GPN E-Store</span></a>' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnStuProfQuick">' + tileIco(ICO.profile, 'icon-profile', 28) + '<span>My Profile</span></button>' +
          '</div>' +
        '</div>';

      sweepBrokenImages(el);

      if (GPN.push && typeof GPN.push.renderPromptBar === 'function') {
        GPN.push.renderPromptBar(el.querySelector('#stuPushPromptHost'));
      }

      el.querySelectorAll('.btnStuBadgeTap').forEach((b) => {
        b.addEventListener('click', () => {
          const item = myBadges[Number(b.dataset.bidx)];
          if (item) openStudentBadgeModal(item);
        });
      });

      el.querySelectorAll('.btnSeenNote').forEach((b) => {
        b.addEventListener('click', async () => {
          const r = await GPN.api('master.parentNotes.markSeen', { noteId: b.dataset.id });
          if (r.ok) {
            toast('Marked as Seen!', 'ok');
            invalidateCache(cacheKey);
            renderHome(el, user, sid, { ...ctx, forceRefresh: true });
          }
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

    if (cached) paint(cached);
    else el.innerHTML = skeletonCards(3);

    const stRes = await GPN.api('master.students.get', { studentId: sid });
    if (ctx.tok !== ctx.getToken()) return;
    if (!stRes.ok) { el.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(stRes.error) + '</div>'; return; }
    const stu = (stRes.data && stRes.data.student) || {};
    const modes = getModes(user, stu);

    const [notesRes, offRes, onRes, feeRes, lbRes] = await Promise.all([
      GPN.api('master.parentNotes.list', { studentId: sid }),
      modes.hasOffline ? GPN.api('offline.portalSummary', { studentId: sid }) : Promise.resolve({ ok: false }),
      modes.hasOnline ? GPN.api('online.portalSummary', { studentId: sid }) : Promise.resolve({ ok: false }),
      modes.hasOffline ? GPN.api('fees.portalSummary', { studentId: sid }) : Promise.resolve({ ok: false }),
      modes.hasOffline ? GPN.api('offline.badges.liveBoard', { view: 'MONTHLY', className: 'ALL', limit: 100 }, { silentAuthRedirect: true }) : Promise.resolve({ ok: false })
    ]);
    if (ctx.tok !== ctx.getToken()) return;

    const fresh = {
      stu,
      notes: (notesRes.ok && notesRes.data && notesRes.data.notes) || [],
      off: (offRes.ok && offRes.data) || null,
      on: (onRes.ok && onRes.data) || null,
      fee: (feeRes.ok && feeRes.data) || null,
      lbRows: (lbRes && lbRes.ok && lbRes.data && Array.isArray(lbRes.data.leaderboard)) ? lbRes.data.leaderboard : []
    };
    setCached(cacheKey, fresh);
    setCached('stu_' + sid, stu);
    paint(fresh);
  }

  /* ==========================================================================
   * 2. ACADEMICS: MODE-ISOLATED OFFLINE COACHING & ONLINE EXAMS
   * ========================================================================== */
  async function renderAcademics(el, user, sid, ctx) {
    let stu = getCached('stu_' + sid);
    if (!stu) {
      el.innerHTML = skeletonCards(3);
      const stRes = await GPN.api('master.students.get', { studentId: sid });
      if (ctx.tok !== ctx.getToken()) return;
      stu = (stRes.ok && stRes.data && stRes.data.student) || {};
      setCached('stu_' + sid, stu);
    }
    const modes = getModes(user, stu);

    let sub = modes.hasOffline ? 'offline' : 'online';
    el.innerHTML =
      (modes.hasOffline && modes.hasOnline
        ? '<div class="gpn-tabs">' +
          '<button type="button" class="gpn-tab-btn active" data-sub="offline">' + tileIco(ICO.batches, 'icon-batches', 26) + '<span>Offline Coaching</span></button>' +
          '<button type="button" class="gpn-tab-btn" data-sub="online">' + tileIco(ICO.online, 'icon-online-board', 26) + '<span>Online Exams &amp; Wallet</span></button>' +
          '</div>'
        : '') +
      '<div id="acadBody">' + skeletonCards(3) + '</div>';

    sweepBrokenImages(el);

    const bodyEl = el.querySelector('#acadBody');
    el.querySelectorAll('[data-sub]').forEach((b) => {
      b.addEventListener('click', () => {
        if (sub === b.dataset.sub) return;
        sub = b.dataset.sub;
        el.querySelectorAll('[data-sub]').forEach((x) => x.classList.toggle('active', x === b));
        loadSub(false);
      });
    });

    function loadSub(force) {
      const subCtx = { ...ctx, forceRefresh: Boolean(force) };
      if (sub === 'offline' && modes.hasOffline) return renderOfflineAcademics(bodyEl, sid, subCtx);
      if (sub === 'online' && modes.hasOnline) return renderOnlineAcademics(bodyEl, user, sid, subCtx);
      bodyEl.innerHTML = empty('No academic section enabled for your account.');
    }
    loadSub(ctx.forceRefresh);
  }

  /* ---- 2A. OFFLINE COACHING (+ 1-TAP ADD TO MY GOOGLE CALENDAR / .ICS) ---- */
  async function renderOfflineAcademics(el, sid, ctx) {
    const cacheKey = 'acad_off_' + sid;
    const cached = !ctx.forceRefresh ? getCached(cacheKey) : null;

    function paint(bundle) {
      const d = bundle.d || {};
      const events = bundle.events || [];
      const pubCals = bundle.pubCals || [];
      const att = d.attendance || { percentage: 0, recent: [] };

      const addCalCardHtml = pubCals.length
        ? '<div class="gpn-card gpn-mb">' +
            '<div class="gpn-card-header">' +
              '<h3 class="gpn-card-title">' + tileIco(ICO.cal, 'icon-class-schedules', 34) + '<span>1-Tap Add to My Calendar (Auto Reminders)</span></h3>' +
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
                        (gUrl ? '<a class="gpn-btn ' + (isGold ? 'gpn-btn-gold' : 'gpn-btn-primary') + ' gpn-btn-xs" href="' + esc(gUrl) + '" target="_blank" rel="noopener noreferrer">' + tileIco(ICO.cal, 'icon-class-schedules', 22) + '<span>Add to Google Calendar</span></a>' : '') +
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
            '<h3 class="gpn-card-title">' + tileIco(ICO.cal, 'icon-class-schedules', 34) + '<span>Upcoming Live Class Schedule</span></h3>' +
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
          '<h3 class="gpn-card-title" style="margin-bottom:10px">' + tileIco(ICO.tests, 'icon-monthly-tests', 34) + '<span>Offline Monthly 5-Test Scores (' + (d.offlineScores || []).length + ')</span></h3>' +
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
            '<h3 class="gpn-card-title">' + tileIco(ICO.attendance, 'icon-attendance', 34) + '<span>Attendance (' + esc(att.percentage) + '%) &amp; Leave Notice</span></h3>' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnSubLeave">+ Leave Notice</button>' +
          '</div>' +
          ((att.recent || []).length
            ? '<div class="gpn-flex" style="flex-wrap:wrap;gap:6px">' +
              att.recent.slice(0, 20).map((a) => '<span class="gpn-badge ' + (a.Status === 'PRESENT' ? 'gpn-badge-ok' : a.Status === 'ABSENT' ? 'gpn-badge-err' : 'gpn-badge-warn') + '">' + esc(a.Date) + ': ' + esc(a.Status) + '</span>').join('') +
              '</div>'
            : empty('No attendance records yet.')) +
          ((d.leaveRequests || []).length
            ? '<div class="gpn-mt-sm" style="font-size:0.82rem"><strong>Recent Leave Notices:</strong> ' +
              d.leaveRequests.slice(0, 5).map((lv) => esc(lv.From_Date) + ' (' + esc(lv.Status) + ')').join(' &middot; ') + '</div>'
            : '') +
        '</div>' +

        '<div class="gpn-card">' +
          '<h3 class="gpn-card-title" style="margin-bottom:10px">' + tileIco(ICO.files, 'icon-study-files', 34) + '<span>GPN Study Files (' + (d.studyFiles || []).length + ')</span></h3>' +
          ((d.studyFiles || []).length
            ? '<div class="gpn-row-list">' +
              d.studyFiles.map((f) =>
                '<div class="gpn-row is-cyan">' +
                  '<div class="gpn-row-main">' +
                    '<div class="gpn-row-body">' +
                      '<div class="gpn-row-title">' + esc(f.Title) + '</div>' +
                      '<div class="gpn-row-meta"><span>' + esc(f.Subject || f.Category) + '</span><span class="gpn-row-dot">&middot;</span><span>' + esc(f.Class || 'All Classes') + '</span></div>' +
                      '<div class="gpn-flex gpn-mt-sm" style="gap:7px">' +
                        (f.View_URL ? '<a class="gpn-btn gpn-btn-outline gpn-btn-xs btnTrackSf" data-fid="' + esc(f.File_ID) + '" href="' + esc(f.View_URL) + '" target="_blank" rel="noopener noreferrer">View</a>' : '') +
                        (f.Download_URL ? '<a class="gpn-btn gpn-btn-gold gpn-btn-xs btnTrackSf" data-fid="' + esc(f.File_ID) + '" href="' + esc(f.Download_URL) + '" target="_blank" rel="noopener noreferrer">Download</a>' : '') +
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
          '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Send Leave Notice</button>' +
          '</form>',
          { titleHtml: tileIco(ICO.attendance, 'icon-attendance', 30) + '<span>Submit Leave Notice</span>', size: 'sm', centeredZoom: true }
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
          if (r.ok) {
            closeModal(true);
            toast('Leave notice submitted!', 'ok');
            invalidateCache(cacheKey);
            renderOfflineAcademics(el, sid, { ...ctx, forceRefresh: true });
          } else {
            toast(r.error || 'Failed.', 'err');
          }
        });
      });
    }

    if (cached) paint(cached);
    else el.innerHTML = skeletonCards(3);

    const [offRes, calRes, pubCalRes] = await Promise.all([
      GPN.api('offline.portalSummary', { studentId: sid }),
      GPN.api('offline.calendars.events', { daysAhead: 14 }, { silentAuthRedirect: true }),
      GPN.api('offline.calendars.publicList', {}, { silentAuthRedirect: true })
    ]);
    if (ctx.tok !== ctx.getToken()) return;
    if (!offRes.ok) { el.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(offRes.error) + '</div>'; return; }

    const fresh = {
      d: offRes.data || {},
      events: (calRes.ok && calRes.data && calRes.data.events) || [],
      pubCals: (pubCalRes && pubCalRes.ok && pubCalRes.data && Array.isArray(pubCalRes.data.calendars)) ? pubCalRes.data.calendars : []
    };
    setCached(cacheKey, fresh);
    paint(fresh);
  }

  /* ---- 2B. ONLINE EXAMS, WALLET (RAZORPAY ONLY), PRIVATE R2 MATERIAL & REQUEST BOX ---- */
  async function renderOnlineAcademics(el, user, sid, ctx) {
    const cacheKey = 'acad_on_' + sid;
    const cached = !ctx.forceRefresh ? getCached(cacheKey) : null;

    function paint(d) {
      const attByTest = {};
      (d.attempts || []).forEach((a) => {
        if (!attByTest[a.Test_ID]) attByTest[a.Test_ID] = a;
      });
      const winByTest = {};
      (d.examWindows || []).forEach((w) => {
        if (!winByTest[w.Test_ID]) winByTest[w.Test_ID] = w;
      });

      el.innerHTML =
        '<div class="gpn-card gpn-card-gold gpn-mb">' +
          '<div class="gpn-between" style="flex-wrap:wrap;gap:10px">' +
            '<div style="display:flex;align-items:center;gap:12px">' +
              tileIco(ICO.finance, 'icon-finance', 44) +
              '<div>' +
                '<div class="gpn-muted">Online Exam Wallet ' + helpIcon('wallet') + '</div>' +
                '<div style="font-size:1.55rem;font-weight:800;color:var(--gpn-amber-bright)">' + formatINR(d.walletBalance) + ' ' + statusBadge(d.walletStatus) + '</div>' +
                '<div class="gpn-muted" style="font-size:0.78rem">Active Programmes: ' + ((d.enrolments || []).map((e) => esc(e.Programme_Name) + ' (' + esc(GPN.ui.humanLabel ? GPN.ui.humanLabel(e.Billing_Type) : e.Billing_Type) + ')').join(', ') || 'Open Class Access') + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="gpn-flex">' +
              '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnTopupWal">' + tileIco(ICO.finance, 'icon-finance', 24) + '<span>Top Up via Razorpay</span></button>' +
              '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnReqProg">Request Programme</button>' +
            '</div>' +
          '</div>' +
          (d.walletStatus === 'HELD' ? '<div class="gpn-alert gpn-alert-err gpn-mt-sm">Wallet On Hold — Please contact Guided Path Noida office before attempting paid exams.</div>' : '') +
          '<div class="gpn-mt-sm">' + contextualPolicyLinks(['exam-rules', 'refunds']) + '</div>' +
        '</div>' +

        ((d.examWindows || []).length
          ? '<div class="gpn-card gpn-mb">' +
              '<h3 class="gpn-card-title" style="margin-bottom:10px">' + tileIco(ICO.cal, 'icon-class-schedules', 34) + '<span>Scheduled Exam Windows (' + d.examWindows.length + ')</span></h3>' +
              '<div class="gpn-row-list">' +
              d.examWindows.map((w) =>
                '<div class="gpn-row is-gold">' +
                  '<div class="gpn-row-main">' +
                    '<div class="gpn-row-body">' +
                      '<div class="gpn-row-head"><span class="gpn-row-title">' + esc(w.Title || w.Test_ID) + '</span><span class="gpn-badge gpn-badge-gold">' + esc(w.Window_ID) + '</span>' + statusBadge(w.Status || 'OPEN') + '</div>' +
                      '<div class="gpn-row-meta"><span>' + esc(w.Date) + '</span><span class="gpn-row-dot">&middot;</span><span>' + esc(w.Start_Time) + ' &ndash; ' + esc(w.End_Time) + ' IST</span></div>' +
                    '</div>' +
                  '</div>' +
                '</div>'
              ).join('') +
              '</div>' +
            '</div>'
          : '') +

        '<div class="gpn-card gpn-mb">' +
          '<h3 class="gpn-card-title" style="margin-bottom:10px">' + tileIco(ICO.online, 'icon-online-board', 34) + '<span>Available Online Assessments (' + (d.tests || []).length + ')</span></h3>' +
          ((d.tests || []).length
            ? '<div class="gpn-row-list">' +
              d.tests.map((t) => {
                const att = attByTest[t.Test_ID];
                const attSt = att ? String(att.Status || '').toUpperCase() : '';
                const isOpen = ['AVAILABLE', 'ACTIVE', 'OPEN'].includes(String(t.Status || '').toUpperCase());
                const priceLbl = t.Prepaid_Included ? 'PREPAID INCLUDED (INR 0)' : (Number(t.Effective_Price) > 0 ? formatINR(t.Effective_Price) : 'FREE');
                const alreadySub = ['SUBMITTED', 'EVALUATED', 'PUBLISHED'].includes(attSt);
                const inProg = ['ISSUED', 'IN_PROGRESS', 'UNLOCKED'].includes(attSt);
                const win = winByTest[t.Test_ID];
                return (
                  '<div class="gpn-row ' + (isOpen && !alreadySub ? 'is-gold' : 'is-cyan') + '">' +
                    '<div class="gpn-row-main">' +
                      '<div class="gpn-row-body">' +
                        '<div class="gpn-row-head"><span class="gpn-row-title">' + esc(t.Title) + '</span>' + statusBadge(alreadySub ? attSt : t.Status) + '</div>' +
                        '<div class="gpn-row-meta"><span>' + esc(t.Test_ID) + '</span><span class="gpn-row-dot">&middot;</span><span>' + esc(t.Test_Type || 'MINOR') + '</span><span class="gpn-row-dot">&middot;</span><span>' + esc(t.Total_Marks) + ' marks</span><span class="gpn-row-dot">&middot;</span><span>' + esc(t.Duration_Min) + ' min</span><span class="gpn-row-dot">&middot;</span><span><strong>' + esc(priceLbl) + '</strong></span></div>' +
                        '<div class="gpn-mt-sm">' +
                          (isOpen && !alreadySub
                            ? '<button type="button" class="gpn-btn ' + (inProg ? 'gpn-btn-warn' : 'gpn-btn-gold') + ' gpn-btn-xs btnEnterExam" data-tid="' + esc(t.Test_ID) + '" data-wid="' + esc((win && win.Window_ID) || '') + '">' + (inProg ? 'Resume Exam Room' : 'Enter Exam Room &raquo;') + '</button>'
                            : '<span class="gpn-muted" style="font-size:0.78rem">' + (alreadySub ? 'Submitted (' + esc(attSt) + ')' : 'Window currently ' + esc(t.Status)) + '</span>') +
                        '</div>' +
                      '</div>' +
                    '</div>' +
                  '</div>'
                );
              }).join('') + '</div>'
            : empty('No online exams available for your enrolled programmes yet.')) +
        '</div>' +

        '<div class="gpn-card gpn-mb">' +
          '<h3 class="gpn-card-title" style="margin-bottom:10px">' + tileIco(ICO.privacy, 'info-privacy', 34) + '<span>Online Study Material (' + (d.studyMaterials || []).length + ')</span></h3>' +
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
          '<h3 class="gpn-card-title" style="margin-bottom:10px">' + tileIco(ICO.tests, 'icon-monthly-tests', 34) + '<span>Published Online Results (' + (d.results || []).length + ')</span></h3>' +
          ((d.results || []).length
            ? '<div class="gpn-row-list">' +
              d.results.map((r) =>
                '<div class="gpn-row is-gold">' +
                  '<div class="gpn-row-main">' +
                    '<div class="gpn-row-body">' +
                      '<div class="gpn-row-head"><span class="gpn-row-title">' + esc(r.Test_Title) + '</span>' + statusBadge(r.Test_Type) + '</div>' +
                      '<div class="gpn-row-meta"><span>' + esc(r.Test_Date) + '</span><span class="gpn-row-dot">&middot;</span><span>' + esc(r.Marks_Obtained) + '/' + esc(r.Max_Marks) + '</span>' + (r.Remarks ? '<span class="gpn-row-dot">&middot;</span><span>' + esc(r.Remarks) + '</span>' : '') + '</div>' +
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
          '<div class="gpn-field"><label>Amount (INR 10 – INR 50,000)</label><input class="gpn-input" type="number" min="10" max="50000" id="wtAmt" value="200" required></div>' +
          '<div class="gpn-flex gpn-mt-sm">' +
          [100, 200, 500, 1000].map((v) => '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnQuickW" data-v="' + v + '">INR ' + v + '</button>').join('') +
          '</div>' +
          '<div class="gpn-mt-sm">' + contextualPolicyLinks(['exam-rules', 'refunds']) + '</div>' +
          '<button type="submit" class="gpn-btn gpn-btn-gold gpn-btn-block gpn-mt">Proceed to Razorpay Checkout</button>' +
          '</form>',
          { titleHtml: tileIco(ICO.finance, 'icon-finance', 30) + '<span>Top Up Online Exam Wallet</span>', size: 'sm', centeredZoom: true }
        );
        document.querySelectorAll('.btnQuickW').forEach((b) => b.addEventListener('click', () => { document.getElementById('wtAmt').value = b.dataset.v; }));
        document.getElementById('frmWalTop').addEventListener('submit', async (e) => {
          e.preventDefault();
          const amt = Number(document.getElementById('wtAmt').value || 0);
          closeModal(true);
          await GPN.payments.startCheckout(
            { flow: 'WALLET', gpnFlow: 'WALLET', studentId: sid, beneficiaryStudentId: sid, amount: amt },
            {
              onSuccess: () => {
                invalidateCache();
                renderOnlineAcademics(el, user, sid, { ...ctx, forceRefresh: true });
              }
            }
          );
        });
      });

      el.querySelectorAll('.btnEnterExam').forEach((b) => {
        b.addEventListener('click', () => {
          const test = (d.tests || []).find((x) => x.Test_ID === b.dataset.tid);
          if (!test) return;
          if (window.GPN_PORTAL && typeof window.GPN_PORTAL.openExamRoom === 'function') {
            invalidateCache();
            window.GPN_PORTAL.openExamRoom({
              test,
              windowId: b.dataset.wid || undefined,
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
          { titleHtml: tileIco(ICO.online, 'icon-online-board', 30) + '<span>Request Programme / Material</span>', size: 'sm', centeredZoom: true }
        );
        document.getElementById('frmPrReq').addEventListener('submit', async (e) => {
          e.preventDefault();
          const r = await GPN.api('online.requests.submit', {
            studentId: sid,
            requestType: document.getElementById('prqType').value,
            subject: document.getElementById('prqSub').value.trim(),
            message: document.getElementById('prqMsg').value.trim()
          });
          if (r.ok) { closeModal(true); toast('Request ' + (r.data.Request_ID || '') + ' sent to GPN Faculty!', 'ok'); }
          else toast(r.error || 'Failed.', 'err');
        });
      });
    }

    if (cached) paint(cached);
    else el.innerHTML = skeletonCards(3);

    const res = await GPN.api('online.portalSummary', { studentId: sid });
    if (ctx.tok !== ctx.getToken()) return;
    if (!res.ok) { el.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error) + '</div>'; return; }
    const fresh = res.data || {};
    setCached(cacheKey, fresh);
    paint(fresh);
  }

  /* ==========================================================================
   * 3. DUAL-BOARD HALL OF EXCELLENCE (OFFLINE-ONLY 16 BADGES + ONLINE PURE MERIT)
   * ========================================================================== */
  async function renderToppers(el, user, sid, ctx) {
    let stu = getCached('stu_' + sid);
    if (!stu) {
      el.innerHTML = skeletonRows(4);
      const stRes = await GPN.api('master.students.get', { studentId: sid });
      if (ctx.tok !== ctx.getToken()) return;
      stu = (stRes.ok && stRes.data && stRes.data.student) || {};
      setCached('stu_' + sid, stu);
    }
    const modes = getModes(user, stu);
    let board = modes.hasOffline ? 'offline' : 'online';

    el.innerHTML =
      '<div class="gpn-card gpn-card-gold">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + tileIco(ICO.toppers, 'icon-toppers-leaderboard', 34) + '<span>GPN Hall of Excellence</span>' + helpIcon('leaderboard') + '</h3>' +
          '<a class="gpn-btn gpn-btn-outline gpn-btn-xs" href="./leaderboard.html" target="_blank" rel="noopener noreferrer">Full Board</a>' +
        '</div>' +
        (modes.hasOffline && modes.hasOnline
          ? '<div class="gpn-tabs">' +
            '<button type="button" class="gpn-tab-btn active" data-bd="offline">' + tileIco(ICO.offline, 'icon-offline-board', 26) + '<span>Offline Center Board</span></button>' +
            '<button type="button" class="gpn-tab-btn" data-bd="online">' + tileIco(ICO.online, 'icon-online-board', 26) + '<span>Online Exams Board</span></button>' +
            '</div>'
          : '') +
        '<div id="topClarity" class="gpn-muted" style="font-size:0.79rem;margin-bottom:10px"></div>' +
        '<div id="topWrap">' + skeletonRows(4) + '</div>' +
      '</div>';

    sweepBrokenImages(el);

    async function loadBoard() {
      const wrap = el.querySelector('#topWrap');
      const clar = el.querySelector('#topClarity');
      if (!wrap) return;
      if (clar) {
        clar.textContent = board === 'offline'
          ? 'Offline Center Merit (Monthly 5-Tests). 3D Gaming Achievement Badges are exclusively for Offline Center students — tap any badge for details.'
          : 'Online Exams Merit (Programme & Online Assessments). Ranked strictly by pure marks; 3D Achievement Badges are for Offline Center students only.';
      }
      wrap.innerHTML = skeletonRows(4);
      let r;
      if (board === 'offline') {
        r = await GPN.api('offline.badges.liveBoard', { view: 'MONTHLY', className: stu.Class || 'ALL', limit: 30 }, { silentAuthRedirect: true });
        if (!r || !r.ok) r = await GPN.api('offline.leaderboard', { className: stu.Class || 'ALL', limit: 30 });
      } else {
        r = await GPN.api('online.leaderboard', { className: stu.Class || 'ALL', limit: 30 });
      }
      if (ctx.tok !== ctx.getToken()) return;
      if (!r || !r.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc((r && r.error) || 'Could not load board.') + '</div>'; return; }
      const rows = (r.data && r.data.leaderboard) || [];
      if (!rows.length) { wrap.innerHTML = empty((r.data && r.data.emptyMessage) || 'Upcoming Test Results'); return; }

      const tapBadgePool = [];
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
          const rawBadges = board === 'offline'
            ? (Array.isArray(x.badges) ? x.badges : (Array.isArray(x.Auto_Badges) ? x.Auto_Badges : []))
            : [];
          const badges = rawBadges.map((b) => resolveMasterBadge(b)).filter(Boolean);
          const rewards = (board === 'offline' && isMe && Array.isArray(x.rewards || x.claimable_rewards)) ? (x.rewards || x.claimable_rewards) : [];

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
                      badges.map((b) => {
                        const idx = tapBadgePool.push(b) - 1;
                        return (
                          '<button type="button" class="gpn-badge-chip ' + tierClass(b.tier) + ' btnTopBadgeTap" data-tbidx="' + idx + '" style="cursor:pointer" title="Tap for badge details">' +
                          tileIco(b.iconUrl || ICO.star, b.filename || b.badge_key || 'badge-faculty-star', 22) +
                          '<span>' + esc(b.shortTitle || b.title) + '</span>' +
                          '</button>'
                        );
                      }).join('') +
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
      wrap.querySelectorAll('.btnTopBadgeTap').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = tapBadgePool[Number(btn.dataset.tbidx)];
          if (item) openStudentBadgeModal(item);
        });
      });
    }

    el.querySelectorAll('[data-bd]').forEach((b) => {
      b.addEventListener('click', () => {
        if (board === b.dataset.bd) return;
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
  async function renderHubs(el, ctx) {
    const cacheKey = 'hubs_list';
    const cached = !ctx.forceRefresh ? getCached(cacheKey) : null;

    function paint(hubs) {
      el.innerHTML =
        '<div class="gpn-card">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + tileIco(ICO.files, 'icon-study-files', 34) + '<span>Guided Path Noida Hubs &amp; Resources</span></h3>' +
            '<a class="gpn-btn gpn-btn-outline gpn-btn-xs" href="./resources.html">Open Full Hub</a>' +
          '</div>' +
          (hubs.length
            ? '<div class="gpn-row-list">' +
              hubs.map((h) =>
                '<a class="gpn-row is-cyan is-clickable" href="' + esc(h.URL) + '" target="_blank" rel="noopener noreferrer" style="text-decoration:none">' +
                  '<div class="gpn-row-main">' +
                    '<div class="gpn-row-left" style="display:flex;align-items:center;gap:12px">' +
                      tileIco(h.Icon_URL ? r2Any(h.Icon_URL) : ICO.files, h.Platform || 'icon-study-files', 44) +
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

    if (cached) paint(cached);
    else el.innerHTML = skeletonCards(2);

    const r = await GPN.api('promos.hubs.list');
    if (ctx.tok !== ctx.getToken()) return;
    const hubs = ((r.ok && r.data && r.data.hubs) || []).filter((h) => String(h.Status || 'ACTIVE').toUpperCase() === 'ACTIVE');
    hubs.sort((a, b) => (Number(a.Display_Order) || 99) - (Number(b.Display_Order) || 99));
    setCached(cacheKey, hubs);
    paint(hubs);
  }

  /* ==========================================================================
   * 5. RECEIPTS, FEES (WITH STEP B PROMOS), WELCOME KIT PDF & REPORT VAULT
   * ========================================================================== */
  async function renderVault(el, user, sid, ctx) {
    const cacheKey = 'vault_' + sid;
    const cached = !ctx.forceRefresh ? getCached(cacheKey) : null;

    function paint(bundle) {
      const stu = bundle.stu || {};
      const modes = getModes(user, stu);
      const fee = bundle.fee || { cycles: [], receipts: [], unpaidTotal: 0 };
      const purchases = bundle.purchases || [];

      el.innerHTML =
        '<div class="gpn-card gpn-card-gold gpn-mb">' +
          '<div class="gpn-between" style="flex-wrap:wrap;gap:10px">' +
            '<div style="display:flex;align-items:center;gap:12px">' +
              tileIco(ICO.vault, 'icon-vault', 44) +
              '<div>' +
                '<h3 class="gpn-card-title" style="margin:0">Receipts &amp; Academic Report Vault</h3>' +
                '<div class="gpn-muted" style="font-size:0.82rem;margin-top:2px">Print official Pure-White A4 Welcome Kits, Report Cards, Fee Receipts, and E-Store Downloads.</div>' +
              '</div>' +
            '</div>' +
            '<div class="gpn-flex">' +
              '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnPrintStuWk">' + tileIco(ICO.print, 'icon-print', 24) + '<span>Welcome Kit PDF</span></button>' +
              '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnPrintStuRc">' + tileIco(ICO.print, 'icon-print', 24) + '<span>Report Card PDF</span></button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        (modes.hasOffline
          ? '<div class="gpn-card gpn-mb">' +
              '<div class="gpn-card-header">' +
                '<h3 class="gpn-card-title">' + tileIco(ICO.finance, 'icon-finance', 34) + '<span>GPN Center Fee Cycles</span>' + helpIcon('fees') + '</h3>' +
                '<span class="gpn-badge ' + (fee.unpaidTotal > 0 ? 'gpn-badge-warn' : 'gpn-badge-ok') + '">Pending: ' + formatINR(fee.unpaidTotal) + '</span>' +
              '</div>' +
              '<div class="gpn-mb">' + contextualPolicyLinks(['fees', 'refunds']) + '</div>' +
              ((fee.cycles || []).length
                ? '<div class="gpn-row-list">' +
                  fee.cycles.map((c) => {
                    const st = String(c.Payment_Status || '').toUpperCase();
                    const paid = st === 'PAID';
                    const unpaid = st === 'UNPAID';
                    return (
                      '<div class="gpn-row ' + (paid ? 'is-ok' : (unpaid ? 'is-gold' : 'is-cyan')) + '">' +
                        '<div class="gpn-row-main">' +
                          '<div class="gpn-row-body">' +
                            '<div class="gpn-row-head"><span class="gpn-row-title">' + esc(c.Cycle_Label) + '</span>' + statusBadge(st) + (c.Promo_Code ? '<span class="gpn-badge gpn-badge-gold">' + esc(c.Promo_Code) + '</span>' : '') + '</div>' +
                            '<div class="gpn-row-meta"><span>Due: ' + esc(c.Due_Date) + '</span><span class="gpn-row-dot">&middot;</span><span><strong>' + formatINR(paid ? (c.Paid_Amount || c.Cycle_Fee) : c.Cycle_Fee) + '</strong></span></div>' +
                          '</div>' +
                          '<div class="gpn-row-right">' +
                            (paid && c.Receipt_No
                              ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnStuRcp" data-rcp="' + esc(c.Receipt_No) + '">' + tileIco(ICO.print, 'icon-print', 22) + '<span>Receipt</span></button>'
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
            '<h3 class="gpn-card-title">' + tileIco(ICO.purchases, 'icon-purchases', 34) + '<span>My E-Store Purchases (' + purchases.length + ')</span></h3>' +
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
        b.addEventListener('click', () => {
          const cyc = (fee.cycles || []).find((x) => x.Cycle_ID === b.dataset.cid);
          if (!cyc) return;
          openFeeCheckoutModal(cyc, sid, () => renderVault(el, user, sid, { ...ctx, forceRefresh: true }));
        });
      });

      el.querySelectorAll('.btnStuDl').forEach((b) => {
        b.addEventListener('click', async () => {
          b.disabled = true;
          const r = await GPN.api('estore.download.signUrl', { orderId: b.dataset.oid, productId: b.dataset.pid });
          b.disabled = false;
          if (r.ok && r.data && r.data.url) window.open(r.data.url, '_blank', 'noopener');
          else toast(r.error || 'Download failed.', 'err');
        });
      });
    }

    if (cached) paint(cached);
    else el.innerHTML = skeletonCards(3);

    const stRes = await GPN.api('master.students.get', { studentId: sid });
    if (ctx.tok !== ctx.getToken()) return;
    const stu = (stRes.ok && stRes.data && stRes.data.student) || {};
    const modes = getModes(user, stu);

    const [feeRes, purRes] = await Promise.all([
      modes.hasOffline ? GPN.api('fees.portalSummary', { studentId: sid }) : Promise.resolve({ ok: false }),
      GPN.api('estore.myPurchases', { studentId: sid })
    ]);
    if (ctx.tok !== ctx.getToken()) return;

    const fresh = {
      stu,
      fee: (feeRes.ok && feeRes.data) || { cycles: [], receipts: [], unpaidTotal: 0 },
      purchases: (purRes.ok && purRes.data && purRes.data.purchases) || []
    };
    setCached(cacheKey, fresh);
    setCached('stu_' + sid, stu);
    paint(fresh);
  }

  window.GPN_MODULES = window.GPN_MODULES || {};
  window.GPN_MODULES['portal-student'] = { render };
})();
