/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.1 / CSS 2026.6.3)
 * File: gpn-hub/modules/mod-portal-parent-docs.js
 * Role: Companion to mod-portal-parent.js
 * - Shared Parent Portal R2 Icon Registry & 16-Badge Resolver / Detail Modal
 * - Equal-Width Horizontal Multi-Child Switcher
 * - Pure-White A4 PDF Builders (Welcome Kit EN/HI/Both, Fee Receipt, Report
 *   Card) using GPN.URLS.INSTITUTE_LOGO (gpn-logo1.jpg), IST dd-MMM-yyyy,
 *   live Admin-editable Office Hours (GPN.ui.getOfficeHours), and updated
 *   GPN.ui.renderSvgTrendChart with visible % value labels
 * - App-Only N-Cycle Fee Checkout Modal (targeted promo picker + in-page
 *   policy popups)
 * - Child Exam Wallet Top-Up Modal & Leave Notice Modal (IST date picker)
 * Rules: Zero JS-injected stylesheets, zero visual inline style attributes,
 * 4 honest button variants only (.gpn-btn / -primary / -ok / -danger).
 * Exposes: window.GPN_PORTAL_PARENT_DOCS
 * ============================================================================ */

(function (global) {
  'use strict';

  const {
    esc, formatINR, formatDateIST, todayISTStr, toast, openModal, closeModal,
    contextualPolicyLinks, printPureWhitePdf,
    imgWithFallback, r2Icon, sweepBrokenImages
  } = GPN.ui;

  const U = GPN.URLS || {};
  const FALLBACK_OFFICE_HOURS_EN = 'Mon–Sat: 8:00 AM – 10:00 PM | Sun: 10:00 AM – 8:00 PM';
  const FALLBACK_OFFICE_HOURS_HI = 'सोम–शनि: सुबह 8:00 – रात 10:00 | रवि: सुबह 10:00 – रात 8:00';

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

  const r2Ico = (fn) => (
    typeof GPN.r2IconUrl === 'function'
      ? GPN.r2IconUrl(fn)
      : ('https://assets.guidedpathnoida.in/gpn/gpn-big-merge/' + fn + '?v=' + encodeURIComponent(GPN.R2_ICON_VER || GPN.VERSION || '2026.6.1'))
  );
  const r2Bdg = (fn) => (
    typeof GPN.r2BadgeUrl === 'function'
      ? GPN.r2BadgeUrl(fn)
      : ('https://assets.guidedpathnoida.in/gpn/app-badges/' + fn + '?v=' + encodeURIComponent(GPN.R2_ICON_VER || GPN.VERSION || '2026.6.1'))
  );
  const r2Any = (u) => (typeof GPN.r2Url === 'function' ? GPN.r2Url(u) : String(u || ''));

  const ICO = {
    student: U.ICON_STUDENT_PORTAL || r2Ico('student-portal.png'),
    parent: U.ICON_PARENT_PORTAL || r2Ico('parent-portal.png'),
    batches: U.ICON_BATCHES || r2Ico('icon-batches.png'),
    attendance: U.ICON_ATTENDANCE || r2Ico('icon-attendance.png'),
    tests: U.ICON_MONTHLY_TESTS || r2Ico('icon-monthly-tests.png'),
    files: U.ICON_STUDY_FILES || r2Ico('icon-study-files.png'),
    cal: U.ICON_CLASS_SCHEDULES || r2Ico('icon-class-schedules.png'),
    toppers: U.ICON_TOPPERS || r2Ico('icon-toppers-leaderboard.png'),
    finance: U.ICON_FINANCE || r2Ico('icon-finance.png'),
    vault: U.ICON_VAULT || r2Ico('icon-vault.png'),
    print: U.ICON_PRINT || r2Ico('icon-print.png'),
    estore: U.ICON_ESTORE || r2Ico('estore-shop.png'),
    cart: U.ICON_CART || r2Ico('icon-cart.png'),
    purchases: U.ICON_PURCHASES || r2Ico('icon-purchases.png'),
    online: U.ICON_ONLINE_BOARD || r2Ico('icon-online-board.png'),
    offline: U.ICON_OFFLINE_BOARD || r2Ico('icon-offline-board.png'),
    privacy: U.ICON_INFO_PRIVACY || r2Ico('info-privacy.png'),
    star: U.BADGE_FACULTY_STAR || r2Bdg('badge-faculty-star.png'),
    ann: U.ICON_ANNOUNCEMENTS || r2Ico('icon-announcements.png')
  };

  function icoHtml(url, key, sizeCls) {
    const cls = sizeCls || 'gpn-r2-ico-sm';
    if (typeof r2Icon === 'function') return r2Icon(url, key || 'parent-portal', cls);
    return imgWithFallback(url, key || 'parent-portal', '', 'gpn-r2-ico ' + cls);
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
   * 01. 16-BADGE MASTER RESOLVER & TAP-TO-VIEW DETAIL MODAL
   * ========================================================================== */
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

  function tierClass(tier) {
    const t = String(tier || 'RARE').toUpperCase();
    if (t === 'LEGENDARY') return 'tier-legendary';
    if (t === 'MYTHIC') return 'tier-mythic';
    if (t === 'FACULTY' || t === 'SPECIAL') return 'tier-faculty';
    return 'tier-rare';
  }

  function openParentBadgeModal(badge) {
    if (!badge) return;
    const b = resolveMasterBadge(badge) || badge;
    const isHi = Boolean(GPN.i18n && GPN.i18n.getLang() === 'hi');
    const isFaculty = Boolean(b.isFacultySpecial || b.tier === 'SPECIAL');
    const html =
      '<div class="lb-badge-modal-card gpn-ta-center">' +
        imgWithFallback(b.iconUrl || ICO.star, b.filename || b.badge_key || 'badge-faculty-star', b.title, 'lb-badge-modal-img') +
        '<div class="gpn-text-lg gpn-fw-700 gpn-text-strong gpn-mt-sm">' + esc(b.title) + '</div>' +
        (b.tagline ? '<div class="gpn-text-sm gpn-fw-600 gpn-mt-xs">&ldquo;' + esc(b.tagline) + '&rdquo;</div>' : '') +
        '<div class="gpn-mt-sm">' +
          '<span class="gpn-badge ' + (b.tier === 'LEGENDARY' ? 'gpn-badge-gold' : 'gpn-badge-info') + '">' +
            esc(b.tier) + (b.tierColor ? ' &middot; ' + esc(b.tierColor) : '') +
          '</span>' +
        '</div>' +
        '<div class="lb-badge-kv gpn-mt">' +
          '<div class="lb-badge-kv-row">' +
            '<span class="lb-badge-kv-lbl">' + (isHi ? 'पात्रता' : 'Eligibility') + '</span>' +
            '<span class="lb-badge-kv-val gpn-text-cyan">' +
              (isFaculty ? 'GPN Faculty Recognition' : (isHi ? 'केवल ऑफ़लाइन सेंटर छात्र' : 'Offline Center Students Only')) +
            '</span>' +
          '</div>' +
          (b.animal
            ? '<div class="lb-badge-kv-row"><span class="lb-badge-kv-lbl">Totem</span><span class="lb-badge-kv-val">' + esc(b.animal) + '</span></div>'
            : '') +
          (b.coreQuality
            ? '<div class="lb-badge-kv-row"><span class="lb-badge-kv-lbl">Core Quality</span><span class="lb-badge-kv-val gpn-text-gold">' + esc(b.coreQuality) + '</span></div>'
            : '') +
          (b.meaning
            ? '<div class="lb-badge-kv-row gpn-stack-xs gpn-ai-start"><span class="lb-badge-kv-lbl">Meaning</span><span class="lb-badge-kv-val gpn-ta-left gpn-fw-500">' + esc(b.meaning) + '</span></div>'
            : '') +
          (b.message
            ? '<div class="lb-badge-kv-row gpn-stack-xs gpn-ai-start"><span class="lb-badge-kv-lbl">Message</span><span class="lb-badge-kv-val gpn-ta-left">&ldquo;' + esc(b.message) + '&rdquo;</span></div>'
            : '') +
        '</div>' +
      '</div>';

    openModal(b.title || 'Achievement Badge', html, { size: 'sm', centeredZoom: true });
    sweepBrokenImages(document.getElementById('gpnModalBody'));
  }

  /* ==========================================================================
   * 02. EQUAL-WIDTH HORIZONTAL MULTI-CHILD SWITCHER
   * ========================================================================== */
  function renderChildSwitcherHtml(children, activeChild) {
    if (!Array.isArray(children) || !children.length || !activeChild) return '';
    const cnt = children.length;
    const colsCls = cnt === 1 ? 'cols-1' : (cnt === 2 ? 'cols-2' : (cnt === 3 ? 'cols-3' : 'cols-many'));
    const isHi = Boolean(GPN.i18n && GPN.i18n.getLang() === 'hi');
    const lbl = cnt > 1
      ? (isHi ? 'बच्चा चुनें' : 'Select Child')
      : (isHi ? 'लिंक्ड छात्र' : 'Linked Student');

    return (
      '<section class="gpn-child-switcher-wrap gpn-no-print" aria-label="Child Switcher">' +
        '<div class="gpn-child-switcher-label">' +
          '<span>' + esc(lbl) + '</span>' +
          '<span class="gpn-text-xs gpn-muted">' + esc(cnt) + (cnt === 1 ? ' profile' : ' profiles') + '</span>' +
        '</div>' +
        '<div class="gpn-child-switcher ' + colsCls + '" role="tablist" aria-label="Linked Children">' +
          children.map((c) => {
            const isAct = c.Student_ID === activeChild.Student_ID;
            const modeTag = String(c.Mode || 'OFFLINE').toUpperCase();
            return (
              '<button type="button" role="tab" class="gpn-child-btn btnSwitchKid' + (isAct ? ' active' : '') + '"' +
                ' aria-selected="' + (isAct ? 'true' : 'false') + '"' +
                ' data-sid="' + esc(c.Student_ID) + '">' +
                '<span class="gpn-child-name">' + esc(c.Student_Name || c.Student_ID) + '</span>' +
                '<span class="gpn-child-meta">' + esc(c.Class || '-') + ' &middot; ' + esc(modeTag) + '</span>' +
              '</button>'
            );
          }).join('') +
        '</div>' +
      '</section>'
    );
  }

  function wireChildSwitcher(container, onSwitched) {
    if (!container) return;
    container.querySelectorAll('.btnSwitchKid').forEach((b) => {
      b.addEventListener('click', () => {
        const nextId = b.dataset.sid;
        if (!nextId || nextId === GPN.auth.getActiveChildId()) return;
        GPN.auth.setActiveChildId(nextId);
        if (typeof onSwitched === 'function') onSwitched(nextId);
      });
    });
  }

  /* ==========================================================================
   * 03. PURE-WHITE A4 PRINT BUILDERS (gpn-logo1.jpg & Live Office Hours)
   * ========================================================================== */
  const PRINT_DOC_CSS =
    '.doc-p{margin:0 0 8px}' +
    '.doc-p-last{margin:0}' +
    '.doc-list{margin:4px 0 0;padding-left:18px}' +
    '.doc-list li{margin-bottom:4px}' +
    '.doc-break{page-break-before:always;break-before:page}' +
    '.doc-right{text-align:right}';

  function getPrintLogo(brandLogo) {
    return brandLogo || U.INSTITUTE_LOGO || 'https://assets.guidedpathnoida.in/gpn/gpn-logo1.jpg';
  }

  function buildReceiptHtml(d) {
    const b = (d && d.brand) || {};
    const r = (d && d.receipt) || {};
    const s = (d && d.student) || {};
    const discAmt = Number(r.Discount_Amount || 0);
    const origAmt = Number(r.Original_Amount || r.Amount || 0);
    const printLogo = getPrintLogo(b.logo);
    const refundsUrl = b.refundsUrl || U.REFUNDS || 'https://my.guidedpathnoida.in/digital/#refunds';
    const liveHoursEn = getLiveOfficeHours('en', b);

    return (
      '<div class="hdr">' +
        '<div class="hdr-left">' +
          '<img src="' + esc(printLogo) + '" alt="Guided Path Noida">' +
          '<div>' +
            '<h2>' + esc(b.name || 'Guided Path Noida') + ' — Official GPN Center Fee Receipt</h2>' +
            '<div class="meta">Receipt: <strong>' + esc(r.Receipt_No || '-') + '</strong> &middot; Paid (IST): ' + esc(fmtDateSafe(r.Paid_At || todayISTStr())) + '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="box"><table><tbody>' +
        '<tr><th>Student</th><td><strong>' + esc(s.Student_Name || r.Student_Name || '-') + '</strong> (' + esc(s.Student_ID || r.Student_ID || '-') + ')</td><th>Class</th><td>' + esc(s.Class || r.Class || '-') + '</td></tr>' +
        '<tr><th>Fee Cycle</th><td>' + esc(r.Cycle_Label || '-') + ' (' + esc(r.Cycle_ID || '-') + ')</td><th>Payment Channel</th><td>' + esc(r.Method || '-') + '</td></tr>' +
        (discAmt > 0
          ? '<tr><th>Cycle Base Fee</th><td>' + formatINR(origAmt) + '</td><th>Portal Promo (' + esc(r.Promo_Code || 'OFFER') + ')</th><td>-' + formatINR(discAmt) + '</td></tr>'
          : '') +
        '<tr><th>Reference</th><td>' + esc(r.Reference || '-') + '</td><th>Net Amount Paid</th><td><strong>' + formatINR(r.Amount) + '</strong> (Full Cycle Paid)</td></tr>' +
      '</tbody></table></div>' +
      '<div class="box">' +
        '<div class="meta"><strong>Office Hours:</strong> ' + esc(liveHoursEn) + '</div>' +
        '<div class="meta"><strong>Official Refund Policy:</strong> <a href="' + esc(refundsUrl) + '">' + esc(refundsUrl) + '</a></div>' +
      '</div>'
    );
  }

  function buildReportCardHtml(d) {
    const b = (d && d.brand) || {};
    const st = (d && d.student) || {};
    const att = (d && d.attendance) || { total: 0, present: 0, pct: 0 };
    const offScores = Array.isArray(d && d.offlineScores) ? d.offlineScores : [];
    const onScores = Array.isArray(d && d.onlineScores) ? d.onlineScores : [];
    const modeUp = String(st.Mode || 'OFFLINE').toUpperCase();
    const isOnlineOnly = modeUp === 'ONLINE';
    const printLogo = getPrintLogo(b.logo);
    const liveHoursEn = getLiveOfficeHours('en', b);

    const trendPts = offScores.map((sc) => ({
      date: fmtDateSafe(sc.Date || sc.Test_Date || ''),
      label: sc.Title || sc.Test_Title || sc.Month_Label || 'Test',
      pct: Number(sc.Pct ?? sc.Percentage ?? 0),
      type: sc.Test_Type || 'MINOR'
    }));

    const renderChart = typeof GPN.ui.renderSvgTrendChart === 'function'
      ? GPN.ui.renderSvgTrendChart
      : (() => '');

    return (
      '<div class="hdr">' +
        '<div class="hdr-left">' +
          '<img src="' + esc(printLogo) + '" alt="Guided Path Noida">' +
          '<div>' +
            '<h2>' + esc(b.name || 'Guided Path Noida') + ' — Student Report Card</h2>' +
            '<div class="meta">Session ' + esc(b.session || '2026-27') + ' &middot; Generated (IST): ' + esc(fmtDateSafe((d && d.generatedAt) || todayISTStr())) + '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="box"><table><tbody>' +
        '<tr><th>Student</th><td><strong>' + esc(st.Student_Name || '-') + '</strong> (' + esc(st.Student_ID || '-') + ')</td><th>Class</th><td>' + esc(st.Class || '-') + '</td></tr>' +
        '<tr><th>Mode / Batch</th><td>' + esc(st.Mode || '-') + (!isOnlineOnly && st.Batch_Name ? ' &middot; ' + esc(st.Batch_Name) : '') + '</td>' +
        '<th>' + (isOnlineOnly ? 'Online Exams Completed' : 'Attendance') + '</th>' +
        '<td><strong>' + (isOnlineOnly ? esc(onScores.length) : (esc(att.present) + '/' + esc(att.total) + ' (' + esc(att.pct) + '%)')) + '</strong></td></tr>' +
      '</tbody></table></div>' +
      (!isOnlineOnly && trendPts.length
        ? '<div class="box"><h3>Offline Performance Trend (Minor vs. Major)</h3>' + renderChart(trendPts, { printMode: true }) + '</div>'
        : '') +
      (!isOnlineOnly && offScores.length
        ? '<div class="box"><h3>Offline Monthly Tests</h3><table><thead><tr><th>Date (IST)</th><th>Test</th><th>Type</th><th>Marks</th><th>%</th></tr></thead><tbody>' +
          offScores.map((s) =>
            '<tr><td>' + esc(fmtDateSafe(s.Date || s.Test_Date)) + '</td><td>' + esc(s.Title || s.Test_Title || '-') + '</td><td>' + esc(s.Test_Type || 'MINOR') + '</td><td>' + esc(s.Marks) + '/' + esc(s.Max) + '</td><td><strong>' + esc(s.Pct) + '%</strong></td></tr>'
          ).join('') +
          '</tbody></table></div>'
        : '') +
      (onScores.length
        ? '<div class="box"><h3>Online Exam Results</h3><table><thead><tr><th>Date (IST)</th><th>Exam</th><th>Marks</th><th>%</th></tr></thead><tbody>' +
          onScores.map((s) =>
            '<tr><td>' + esc(fmtDateSafe(s.Date || s.Test_Date)) + '</td><td>' + esc(s.Title || s.Test_Title || '-') + '</td><td>' + esc(s.Marks) + '/' + esc(s.Max) + '</td><td><strong>' + esc(s.Pct) + '%</strong></td></tr>'
          ).join('') +
          '</tbody></table></div>'
        : '') +
      '<div class="box"><div class="meta"><strong>Office Hours:</strong> ' + esc(liveHoursEn) + ' &middot; www.GuidedPathNoida.in</div></div>'
    );
  }

  function buildWelcomeKitSectionEn(stu, parentUser) {
    const modeUp = String((stu && stu.Mode) || 'OFFLINE').toUpperCase();
    const liveHoursEn = getLiveOfficeHours('en');
    return (
      '<div class="box">' +
        '<h3>Welcome to Guided Path Noida — Parent &amp; Student Welcome Kit (English)</h3>' +
        '<p class="doc-p">Dear Parent of <strong>' + esc(stu.Student_Name || 'Student') + '</strong>, welcome to the <strong>Guided Path Noida (GPN)</strong> family! Keep this official Welcome Kit handy for portal access, live class schedules, GPN Center Fees receipts, and study resources.</p>' +
        '<table><tbody>' +
          '<tr><th>Student Name</th><td><strong>' + esc(stu.Student_Name || '-') + '</strong></td><th>Student ID</th><td><strong>' + esc(stu.Student_ID || '-') + '</strong></td></tr>' +
          '<tr><th>Class &amp; Board</th><td>' + esc(stu.Class || '-') + ' (' + esc(stu.Board || 'CBSE') + ')</td><th>Mode / Batch</th><td>' + esc(modeUp) + (modeUp !== 'ONLINE' && stu.Batch_Name ? ' &middot; ' + esc(stu.Batch_Name) : '') + '</td></tr>' +
          '<tr><th>Parent ID</th><td><strong>' + esc((parentUser && parentUser.userId) || stu.Parent_ID || '-') + '</strong></td><th>Date of Joining (IST)</th><td>' + esc(fmtDateSafe(stu.Date_Of_Joining || stu.DOJ || '-')) + '</td></tr>' +
        '</tbody></table>' +
      '</div>' +
      '<div class="box">' +
        '<h4>Official Digital Links &amp; Parent Quick Start</h4>' +
        '<ul class="doc-list">' +
          '<li><strong>GPN Central HUB App (Parent &amp; Student Login):</strong> https://my.guidedpathnoida.in</li>' +
          '<li><strong>Today\'s Live Class Schedule &amp; 1-Tap Google Calendar:</strong> https://my.guidedpathnoida.in/schedule.html</li>' +
          '<li><strong>Free NCERT Notes &amp; Resources Hub:</strong> https://my.guidedpathnoida.in/resources.html</li>' +
          '<li><strong>Official Website &amp; YouTube:</strong> www.GuidedPathNoida.in &middot; YouTube @GPNPathshala</li>' +
          '<li><strong>GPN Center Fees Policy:</strong> Full monthly cycle settlement anchored to Date of Joining via online checkout or Sector 62 desk with instant official receipt.</li>' +
        '</ul>' +
      '</div>' +
      '<div class="box">' +
        '<h4>Center Address &amp; Office Hours</h4>' +
        '<p class="doc-p-last"><strong>Guided Path Noida (GPN Education Center)</strong> — Sector 62, Nawada (Near Govt. School), Noida 201301<br>' +
        '<strong>Office Hours:</strong> ' + esc(liveHoursEn) + '</p>' +
      '</div>'
    );
  }

  function buildWelcomeKitSectionHi(stu, parentUser) {
    const modeUp = String((stu && stu.Mode) || 'OFFLINE').toUpperCase();
    const liveHoursHi = getLiveOfficeHours('hi');
    return (
      '<div class="box">' +
        '<h3>गाइडेड पाथ नोएडा में आपका स्वागत है — अभिभावक एवं छात्र वेलकम किट (हिन्दी)</h3>' +
        '<p class="doc-p">प्रिय अभिभावक, <strong>' + esc(stu.Student_Name || 'छात्र') + '</strong> का <strong>गाइडेड पाथ नोएडा (GPN)</strong> परिवार में हार्दिक स्वागत है! पोर्टल लॉगिन, लाइव क्लास शेड्यूल, GPN Center Fees रसीद और निःशुल्क नोट्स के लिए इस आधिकारिक वेलकम किट को सुरक्षित रखें।</p>' +
        '<table><tbody>' +
          '<tr><th>छात्र का नाम</th><td><strong>' + esc(stu.Student_Name || '-') + '</strong></td><th>Student ID</th><td><strong>' + esc(stu.Student_ID || '-') + '</strong></td></tr>' +
          '<tr><th>कक्षा व बोर्ड</th><td>' + esc(stu.Class || '-') + ' (' + esc(stu.Board || 'CBSE') + ')</td><th>मोड / बैच</th><td>' + esc(modeUp) + (modeUp !== 'ONLINE' && stu.Batch_Name ? ' &middot; ' + esc(stu.Batch_Name) : '') + '</td></tr>' +
          '<tr><th>Parent ID</th><td><strong>' + esc((parentUser && parentUser.userId) || stu.Parent_ID || '-') + '</strong></td><th>प्रवेश तिथि (IST)</th><td>' + esc(fmtDateSafe(stu.Date_Of_Joining || stu.DOJ || '-')) + '</td></tr>' +
        '</tbody></table>' +
      '</div>' +
      '<div class="box">' +
        '<h4>आधिकारिक डिजिटल लिंक एवं अभिभावक मार्गदर्शन</h4>' +
        '<ul class="doc-list">' +
          '<li><strong>GPN Central HUB ऐप (लॉगिन व पोर्टल):</strong> https://my.guidedpathnoida.in</li>' +
          '<li><strong>आज की लाइव क्लास समय-सारणी व 1-टैप Google Calendar:</strong> https://my.guidedpathnoida.in/schedule.html</li>' +
          '<li><strong>निःशुल्क NCERT नोट्स व रिसोर्स हब:</strong> https://my.guidedpathnoida.in/resources.html</li>' +
          '<li><strong>आधिकारिक वेबसाइट व YouTube:</strong> www.GuidedPathNoida.in &middot; YouTube @GPNPathshala</li>' +
          '<li><strong>GPN Center Fees नियम:</strong> प्रवेश तिथि (DOJ) के अनुसार पूर्ण मासिक शुल्क ऑनलाइन या सेक्टर 62 कार्यालय पर जमा कर तुरंत आधिकारिक रसीद प्राप्त करें।</li>' +
        '</ul>' +
      '</div>' +
      '<div class="box">' +
        '<h4>केंद्र का पता एवं कार्यालय समय</h4>' +
        '<p class="doc-p-last"><strong>गाइडेड पाथ नोएडा (GPN Education Center)</strong> — सेक्टर 62, नवादा (सरकारी स्कूल के पास), नोएडा 201301<br>' +
        '<strong>कार्यालय समय:</strong> ' + esc(liveHoursHi) + '</p>' +
      '</div>'
    );
  }

  function openWelcomeKitModal(stu, parentUser) {
    const html =
      '<p class="gpn-muted gpn-mt-0 gpn-text-sm">Choose your preferred language for <strong>' + esc(stu.Student_Name || 'Student') + '</strong>\'s Pure-White A4 Welcome Kit PDF:</p>' +
      '<div class="gpn-stack-sm">' +
        '<div class="gpn-btn-pair">' +
          '<button type="button" class="gpn-btn gpn-btn-sm" id="btnParWkEn">English Only</button>' +
          '<button type="button" class="gpn-btn gpn-btn-sm" id="btnParWkHi">हिन्दी Only</button>' +
        '</div>' +
        '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm gpn-btn-block" id="btnParWkBoth">Bilingual (English + हिन्दी)</button>' +
      '</div>';

    openModal('Print Welcome Kit PDF', html, {
      titleHtml: icoHtml(ICO.print, 'icon-print', 'gpn-r2-ico-sm') + '<span>Print Welcome Kit PDF</span>',
      size: 'sm',
      centeredZoom: true
    });

    function launchPrint(mode) {
      closeModal(true);
      const printLogo = getPrintLogo();
      const header =
        '<div class="hdr">' +
          '<div class="hdr-left">' +
            '<img src="' + esc(printLogo) + '" alt="Guided Path Noida">' +
            '<div>' +
              '<h2>Guided Path Noida — Official Welcome Kit</h2>' +
              '<div class="meta">Student: <strong>' + esc(stu.Student_Name || '-') + '</strong> (' + esc(stu.Student_ID || '-') + ') &middot; Generated (IST): ' + esc(todayISTStr()) + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="meta doc-right">Session 2026-27<br>www.GuidedPathNoida.in</div>' +
        '</div>';

      let body = header;
      if (mode === 'en') body += buildWelcomeKitSectionEn(stu, parentUser);
      else if (mode === 'hi') body += buildWelcomeKitSectionHi(stu, parentUser);
      else body += buildWelcomeKitSectionEn(stu, parentUser) + '<div class="doc-break"></div>' + header + buildWelcomeKitSectionHi(stu, parentUser);

      printPureWhitePdf('Welcome Kit — ' + (stu.Student_ID || 'Student'), body, { extraCss: PRINT_DOC_CSS });
    }

    const bEn = document.getElementById('btnParWkEn');
    const bHi = document.getElementById('btnParWkHi');
    const bBoth = document.getElementById('btnParWkBoth');
    if (bEn) bEn.addEventListener('click', () => launchPrint('en'));
    if (bHi) bHi.addEventListener('click', () => launchPrint('hi'));
    if (bBoth) bBoth.addEventListener('click', () => launchPrint('both'));
  }

  /* ==========================================================================
   * 04. APP-ONLY FEE CHECKOUT MODAL (Parent Pay-on-Behalf + Promo Picker)
   * ========================================================================== */
  async function openFeeCheckoutModal(cycle, child, opts) {
    opts = opts || {};
    const onPaid = typeof opts === 'function' ? opts : opts.onPaid;
    const sid = child.Student_ID;
    const baseFee = Number(cycle.Cycle_Fee || cycle.amount || 0);
    let appliedCode = '';
    let netFee = baseFee;

    openModal('Pay GPN Center Fee — ' + cycle.Cycle_Label,
      '<div class="gpn-act-summary gpn-mb">' +
        '<div class="gpn-fw-700 gpn-text-strong">' + esc(child.Student_Name) + ' (' + esc(sid) + ') &middot; ' + esc(cycle.Cycle_Label) + '</div>' +
        '<div class="gpn-muted gpn-text-xs gpn-mt-xs">Cycle ID: ' + esc(cycle.Cycle_ID) + ' &middot; Due (IST): ' + esc(fmtDateSafe(cycle.Due_Date)) + '</div>' +
        '<div class="gpn-text-base gpn-mt-sm">Base Fee: <strong class="gpn-text-gold">' + formatINR(baseFee) + '</strong></div>' +
      '</div>' +

      '<div id="pfPromoAvailWrap" class="gpn-mb"><div class="gpn-muted gpn-text-xs">Checking available App-Only Fee Offers...</div></div>' +

      '<div class="gpn-field gpn-mb">' +
        '<label for="pfPromoInp">App-Only Fee Discount Code (Optional)</label>' +
        '<div class="gpn-flex">' +
          '<input class="gpn-input gpn-flex-1" id="pfPromoInp" placeholder="Enter promo code" autocomplete="off">' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnPfApplyPromo">Apply</button>' +
          '<button type="button" class="gpn-btn gpn-btn-sm gpn-hidden" id="btnPfClearPromo">Remove</button>' +
        '</div>' +
      '</div>' +

      '<div id="pfPromoResult" class="gpn-hidden gpn-mb"></div>' +
      '<div class="gpn-mb">' + contextualPolicyLinks(['fees', 'refunds']) + '</div>' +

      '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-lg gpn-btn-block" id="btnPfPayNow">' +
        icoHtml(ICO.finance, 'icon-finance', 'gpn-r2-ico-xs') +
        '<span id="pfPayLabel">Pay ' + formatINR(baseFee) + ' via Razorpay</span>' +
      '</button>',
      {
        titleHtml: icoHtml(ICO.finance, 'icon-finance', 'gpn-r2-ico-sm') + '<span>Pay GPN Center Fee</span>',
        size: 'sm',
        centeredZoom: true
      }
    );

    const promoInp = document.getElementById('pfPromoInp');
    const applyBtn = document.getElementById('btnPfApplyPromo');
    const clearBtn = document.getElementById('btnPfClearPromo');
    const resBox = document.getElementById('pfPromoResult');
    const payBtn = document.getElementById('btnPfPayNow');
    const payLbl = document.getElementById('pfPayLabel');
    const availWrap = document.getElementById('pfPromoAvailWrap');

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
      const vr = await GPN.api('fees.promos.validate', { promoCode: clean, feeCycleId: cycle.Cycle_ID, studentId: sid });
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
        '<div class="gpn-text-xs gpn-mt-xs">Cycle ' + esc(d.cycleUseNo || 1) + ' of ' + esc(d.maxCycles || 1) +
        (d.perkType && d.perkType !== 'NONE' ? ' &middot; Bonus Perk: ' + esc(d.perkType) + ' (' + esc(d.perkValue) + ')' : '') + '</div>';
      payLbl.textContent = 'Pay ' + formatINR(netFee) + ' via Razorpay';
    }

    if (promoInp) {
      promoInp.addEventListener('input', () => {
        promoInp.value = promoInp.value.toUpperCase();
      });
    }
    if (applyBtn) applyBtn.addEventListener('click', () => validateCode(promoInp.value));
    if (clearBtn) clearBtn.addEventListener('click', resetPromo);

    if (payBtn) {
      payBtn.addEventListener('click', async () => {
        closeModal(true);
        await GPN.payments.startCheckout(
          {
            flow: 'FEE',
            gpnFlow: 'FEE',
            cycleId: cycle.Cycle_ID,
            referenceId: cycle.Cycle_ID,
            beneficiaryStudentId: sid,
            promoCode: appliedCode || undefined
          },
          {
            onSuccess: () => {
              if (typeof onPaid === 'function') onPaid();
            }
          }
        );
      });
    }

    const avRes = await GPN.api('fees.promos.myAvailable', { studentId: sid }, { silentAuthRedirect: true });
    if (!availWrap || !document.contains(availWrap)) return;
    const offers = (avRes.ok && avRes.data && (avRes.data.promos || avRes.data.offers)) || [];
    const eligible = offers.filter((o) => Number(o.remainingCycles ?? o.remaining_cycles ?? 1) > 0);
    if (!eligible.length) {
      availWrap.innerHTML = '';
      return;
    }
    availWrap.innerHTML =
      '<div class="gpn-muted gpn-text-xs gpn-mb-xs">Available App-Only Offers (Tap to Apply):</div>' +
      '<div class="gpn-flex gpn-gap-sm">' +
      eligible.map((o) => {
        const code = o.code || o.Code;
        const lbl = (o.discount_type || o.discountType) === 'PERCENT'
          ? (Number(o.discount_value ?? o.discountValue) + '% OFF')
          : (formatINR(o.discount_value ?? o.discountValue) + ' OFF');
        return '<button type="button" class="gpn-btn gpn-btn-xs btnPfPickOffer" data-code="' + esc(code) + '"><strong>' + esc(code) + '</strong> &middot; ' + esc(lbl) + '</button>';
      }).join('') +
      '</div>';
    availWrap.querySelectorAll('.btnPfPickOffer').forEach((b) => {
      b.addEventListener('click', () => validateCode(b.dataset.code));
    });
  }

  /* ==========================================================================
   * 05. CHILD WALLET TOP-UP & LEAVE NOTICE MODALS
   * ========================================================================== */
  function openWalletTopUpModal(child, onSuccess) {
    const sid = child.Student_ID;
    openModal('Top Up ' + child.Student_Name + '\'s Wallet',
      '<form id="frmPWT">' +
        '<div class="gpn-field">' +
          '<label for="pwtAmt">Amount (₹10 – ₹50,000)</label>' +
          '<input class="gpn-input" type="number" min="10" max="50000" id="pwtAmt" value="200" required>' +
        '</div>' +
        '<div class="gpn-flex gpn-mt-sm">' +
          [100, 200, 500, 1000].map((v) =>
            '<button type="button" class="gpn-btn gpn-btn-xs btnParQuickW" data-v="' + v + '">₹' + v + '</button>'
          ).join('') +
        '</div>' +
        '<div class="gpn-mt-sm">' + contextualPolicyLinks(['exam-rules', 'refunds']) + '</div>' +
        '<button type="submit" class="gpn-btn gpn-btn-primary gpn-btn-block gpn-mt">Pay via Razorpay</button>' +
      '</form>',
      {
        titleHtml: icoHtml(ICO.finance, 'icon-finance', 'gpn-r2-ico-sm') + '<span>Top Up Child Wallet</span>',
        size: 'sm',
        centeredZoom: true
      }
    );

    document.querySelectorAll('.btnParQuickW').forEach((x) => {
      x.addEventListener('click', () => {
        const inp = document.getElementById('pwtAmt');
        if (inp) inp.value = x.dataset.v;
      });
    });

    const frm = document.getElementById('frmPWT');
    if (frm) {
      frm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const amt = Number(document.getElementById('pwtAmt').value || 0);
        closeModal(true);
        await GPN.payments.startCheckout(
          { flow: 'WALLET', gpnFlow: 'WALLET', studentId: sid, beneficiaryStudentId: sid, amount: amt },
          { onSuccess: () => { if (typeof onSuccess === 'function') onSuccess(); } }
        );
      });
    }
  }

  function openLeaveNoticeModal(child, onSubmitted) {
    const sid = child.Student_ID;
    openModal('Submit Leave Notice for ' + child.Student_Name,
      '<form id="frmParLv">' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label for="plFrom">From Date (dd-MMM-yyyy) *</label><input class="gpn-input" id="plFrom" data-gpn-date="1" value="' + esc(todayISTStr()) + '" required></div>' +
          '<div class="gpn-field"><label for="plTo">To Date (dd-MMM-yyyy)</label><input class="gpn-input" id="plTo" data-gpn-date="1" value="' + esc(todayISTStr()) + '"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label for="plRea">Reason *</label><textarea class="gpn-textarea" id="plRea" rows="3" required minlength="3"></textarea></div>' +
        '<button type="submit" class="gpn-btn gpn-btn-primary gpn-btn-block gpn-mt">Send Leave Notice</button>' +
      '</form>',
      {
        titleHtml: icoHtml(ICO.attendance, 'icon-attendance', 'gpn-r2-ico-sm') + '<span>Submit Leave Notice</span>',
        size: 'sm',
        centeredZoom: true
      }
    );

    if (typeof GPN.initDatePickers === 'function') {
      GPN.initDatePickers(document.getElementById('gpnModalBody'));
    }

    const frm = document.getElementById('frmParLv');
    if (frm) {
      frm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const r = await GPN.api('offline.leaves.submit', {
          studentId: sid,
          fromDate: document.getElementById('plFrom').value.trim(),
          toDate: document.getElementById('plTo').value.trim(),
          reason: document.getElementById('plRea').value.trim()
        });
        if (r.ok) {
          closeModal(true);
          toast('Leave notice submitted for ' + child.Student_Name + '!', 'ok');
          if (typeof onSubmitted === 'function') onSubmitted();
        } else {
          toast(r.error || 'Failed to submit leave notice.', 'err');
        }
      });
    }
  }

  /* ==========================================================================
   * 06. EXPORT COMPANION NAMESPACE
   * ========================================================================== */
  global.GPN_PORTAL_PARENT_DOCS = {
    ICO,
    r2Ico,
    r2Bdg,
    r2Any,
    icoHtml,
    fmtDateSafe,
    PRINT_DOC_CSS,
    resolveMasterBadge,
    tierClass,
    openParentBadgeModal,
    renderChildSwitcherHtml,
    wireChildSwitcher,
    buildReceiptHtml,
    buildReportCardHtml,
    openWelcomeKitModal,
    openFeeCheckoutModal,
    openWalletTopUpModal,
    openLeaveNoticeModal
  };
})(window);
