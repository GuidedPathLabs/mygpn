/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.5.19 — 16 Gaming Badges,
 * Central R2_ICON_VER & Institute Logo Print Separation)
 * File: gpn-hub/modules/mod-portal-parent.js
 * Module: portal-parent
 * Parent Executive Portal:
 * - Named 3D Multi-Child Switcher Tabs (persisted in GPN.auth.setActiveChildId)
 * - 1-Tap "Add to My Google Calendar" (?cid=) & Apple/Outlook (.ics) + Live Slots
 * - Live 16 GPN Gaming Achievement Badges (Offline-Only) + Tap-to-View Details
 *   & Claimable Child Reward Coupons via GPN.enrichEarnedBadge() / core-registry.js
 * - Step B App-Only N-Cycle Fee Discount Code Picker + Live Validator on Pay Fee
 * - Save-for-Parent E-Store Cart Pay-on-Behalf (Razorpay + Child Exam Wallet)
 * - Bilingual Encouraging Note Presets (EN/HI) with Live Seen Tracking
 * - Pure-White A4 Welcome Kit PDF (EN / HI / Both), Report Card & Receipt PDF
 *   using GPN.URLS.INSTITUTE_LOGO (gpn-logo1.jpg) per Branding Separation Rule
 * - Prominent Glossy #0A192F R2 Icon Tiles (24px–54px) & In-Memory SWR Cache (90s TTL)
 * - Sections: home | fees-cart | toppers | hubs | vault
 * ============================================================================ */

(function () {
  'use strict';

  const {
    esc, formatINR, todayISTStr, statusBadge, toast, openModal, closeModal,
    helpIcon, contextualPolicyLinks, renderSvgTrendChart, printPureWhitePdf,
    imgWithFallback, sweepBrokenImages, empty, skeletonCards, skeletonRows
  } = GPN.ui;

  const r2Ico = (fn) => (typeof GPN.r2IconUrl === 'function' ? GPN.r2IconUrl(fn) : ('https://assets.guidedpathnoida.in/gpn/gpn-big-merge/' + fn + '?v=' + encodeURIComponent(GPN.R2_ICON_VER || GPN.VERSION || '2026.5.19')));
  const r2Bdg = (fn) => (typeof GPN.r2BadgeUrl === 'function' ? GPN.r2BadgeUrl(fn) : ('https://assets.guidedpathnoida.in/gpn/app-badges/' + fn + '?v=' + encodeURIComponent(GPN.R2_ICON_VER || GPN.VERSION || '2026.5.19')));
  const r2Any = (u) => (typeof GPN.r2Url === 'function' ? GPN.r2Url(u) : String(u || ''));

  const ICO = {
    student: GPN.URLS.ICON_STUDENT_PORTAL || r2Ico('student-portal.png'),
    parent: GPN.URLS.ICON_PARENT_PORTAL || r2Ico('parent-portal.png'),
    batches: GPN.URLS.ICON_BATCHES || r2Ico('icon-batches.png'),
    attendance: GPN.URLS.ICON_ATTENDANCE || r2Ico('icon-attendance.png'),
    tests: GPN.URLS.ICON_MONTHLY_TESTS || r2Ico('icon-monthly-tests.png'),
    files: GPN.URLS.ICON_STUDY_FILES || r2Ico('icon-study-files.png'),
    cal: GPN.URLS.ICON_CLASS_SCHEDULES || r2Ico('icon-class-schedules.png'),
    toppers: GPN.URLS.ICON_TOPPERS || r2Ico('icon-toppers-leaderboard.png'),
    finance: GPN.URLS.ICON_FINANCE || r2Ico('icon-finance.png'),
    vault: GPN.URLS.ICON_VAULT || r2Ico('icon-vault.png'),
    print: GPN.URLS.ICON_PRINT || r2Ico('icon-print.png'),
    estore: GPN.URLS.ICON_ESTORE || r2Ico('estore-shop.png'),
    cart: GPN.URLS.ICON_CART || r2Ico('icon-cart.png'),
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

  function openParentBadgeModal(badge) {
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
      ' data-fallback-key="' + esc(key || 'parent-portal') + '"' +
      ' alt="" loading="lazy"' +
      ' style="width:' + s + 'px;height:' + s + 'px;min-width:' + s + 'px;border-radius:' + rad + 'px;object-fit:cover;flex-shrink:0;vertical-align:middle">'
    );
  }

  /* ==========================================================================
   * IN-MEMORY STALE-WHILE-REVALIDATE CACHE (90s TTL + Write Invalidation)
   * ========================================================================== */
  const CACHE_TTL_MS = 90000;
  const _cache = Object.create(null);
  let _childCache = null;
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

  async function resolveChildren(user, force) {
    const ids = Array.isArray(user && user.linkedStudentIds) ? user.linkedStudentIds : [];
    if (!ids.length) return [];
    if (!force && _childCache && _childCache.parentId === user.userId && (Date.now() - _childCache.ts) <= CACHE_TTL_MS) {
      return _childCache.list;
    }
    const results = await Promise.all(ids.map((id) => GPN.api('master.students.get', { studentId: id })));
    const list = results
      .filter((r) => r.ok && r.data && r.data.student)
      .map((r) => r.data.student);
    _childCache = { parentId: user.userId, list, ts: Date.now() };
    return list;
  }

  function getActiveChild(children) {
    if (!children.length) return null;
    const saved = GPN.auth.getActiveChildId();
    const found = children.find((c) => c.Student_ID === saved) || children[0];
    GPN.auth.setActiveChildId(found.Student_ID);
    return found;
  }

  function childModes(stu) {
    const m = String((stu && stu.Mode) || 'OFFLINE').toUpperCase();
    const hasOffline = m === 'OFFLINE' || m === 'BOTH';
    const hasOnline = m === 'ONLINE' || m === 'BOTH' || String((stu && stu.Online_Access_Toggle) || '').toUpperCase() === 'TRUE';
    return { hasOffline, hasOnline };
  }

  function tierClass(tier) {
    const t = String(tier || 'RARE').toUpperCase();
    if (t === 'LEGENDARY') return 'tier-legendary';
    if (t === 'MYTHIC') return 'tier-mythic';
    if (t === 'FACULTY' || t === 'SPECIAL') return 'tier-faculty';
    return 'tier-rare';
  }

  function renderChildSwitcherHtml(children, activeChild) {
    if (!children.length) return '';
    return (
      '<div class="gpn-flex gpn-mb" style="flex-wrap:wrap;gap:8px">' +
      children.map((c) => {
        const isAct = c.Student_ID === activeChild.Student_ID;
        return (
          '<button type="button" class="gpn-btn ' + (isAct ? 'gpn-btn-gold' : 'gpn-btn-outline') + ' gpn-btn-sm btnSwitchKid" data-sid="' + esc(c.Student_ID) + '">' +
          tileIco(ICO.student, 'student-portal', 26) +
          '<span>' + esc(c.Student_Name) + ' &middot; ' + esc(c.Class) + '</span>' +
          '</button>'
        );
      }).join('') +
      '</div>'
    );
  }

  function wireChildSwitcher(container, onSwitched) {
    container.querySelectorAll('.btnSwitchKid').forEach((b) => {
      b.addEventListener('click', () => {
        GPN.auth.setActiveChildId(b.dataset.sid);
        onSwitched();
      });
    });
  }

  /* ==========================================================================
   * PURE-WHITE OFFICIAL FEE RECEIPT (PROMO-AWARE) & REPORT CARD HTML BUILDERS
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
      '<div><h2>' + esc(b.name || 'Guided Path Noida') + ' — Student Report Card</h2>' +
      '<div class="meta">Session ' + esc(b.session || '2026-27') + ' &middot; Generated: ' + esc(d.generatedAt || todayISTStr()) + '</div></div></div></div>' +
      '<div class="box"><table><tbody>' +
      '<tr><th>Student</th><td><strong>' + esc(st.Student_Name) + '</strong> (' + esc(st.Student_ID) + ')</td><th>Class</th><td>' + esc(st.Class) + '</td></tr>' +
      '<tr><th>Mode / Batch</th><td>' + esc(st.Mode) + (st.Batch_Name ? ' &middot; ' + esc(st.Batch_Name) : '') + '</td><th>Attendance</th><td><strong>' + esc(att.present) + '/' + esc(att.total) + ' (' + esc(att.pct) + '%)</strong></td></tr>' +
      '</tbody></table></div>' +
      '<div class="box"><h3>Performance Trend (Minor vs. Major)</h3>' + renderSvgTrendChart(trendPts, { printMode: true }) + '</div>' +
      (offScores.length
        ? '<div class="box"><h3>Offline Monthly Tests</h3><table><thead><tr><th>Date</th><th>Test</th><th>Marks</th><th>%</th></tr></thead><tbody>' +
          offScores.map((s) => '<tr><td>' + esc(s.Date) + '</td><td>' + esc(s.Title) + '</td><td>' + esc(s.Marks) + '/' + esc(s.Max) + '</td><td><strong>' + esc(s.Pct) + '%</strong></td></tr>').join('') +
          '</tbody></table></div>'
        : '') +
      (onScores.length
        ? '<div class="box"><h3>Online Exam Results</h3><table><thead><tr><th>Date</th><th>Exam</th><th>Marks</th><th>%</th></tr></thead><tbody>' +
          onScores.map((s) => '<tr><td>' + esc(s.Date) + '</td><td>' + esc(s.Title) + '</td><td>' + esc(s.Marks) + '/' + esc(s.Max) + '</td><td><strong>' + esc(s.Pct) + '%</strong></td></tr>').join('') +
          '</tbody></table></div>'
        : '')
    );
  }

  /* ==========================================================================
   * P0 WELCOME KIT PDF BUILDER (Pure-White A4 — EN / HI / BOTH Selector)
   * ========================================================================== */
  function buildWelcomeKitSectionEn(stu, parentUser) {
    return (
      '<div class="box">' +
      '<h3>Welcome to Guided Path Noida — Parent &amp; Student Welcome Kit (English)</h3>' +
      '<p style="margin:0 0 8px">Dear Parent of <strong>' + esc(stu.Student_Name || 'Student') + '</strong>, welcome to the <strong>Guided Path Noida (GPN)</strong> family! Keep this official Welcome Kit handy for portal access, live class schedules, GPN Center Fees receipts, and study resources.</p>' +
      '<table><tbody>' +
      '<tr><th>Student Name</th><td><strong>' + esc(stu.Student_Name || '-') + '</strong></td><th>Student ID</th><td><strong>' + esc(stu.Student_ID || '-') + '</strong></td></tr>' +
      '<tr><th>Class &amp; Board</th><td>' + esc(stu.Class || '-') + ' (' + esc(stu.Board || 'CBSE') + ')</td><th>Mode / Batch</th><td>' + esc(stu.Mode || 'OFFLINE') + (stu.Batch_Name ? ' &middot; ' + esc(stu.Batch_Name) : '') + '</td></tr>' +
      '<tr><th>Parent ID</th><td><strong>' + esc((parentUser && parentUser.userId) || stu.Parent_ID || '-') + '</strong></td><th>Date of Joining</th><td>' + esc(stu.Date_Of_Joining || stu.DOJ || '-') + '</td></tr>' +
      '</tbody></table>' +
      '</div>' +
      '<div class="box">' +
      '<h4>Official Digital Links &amp; Parent Quick Start</h4>' +
      '<ul style="margin:4px 0 0;padding-left:18px">' +
      '<li><strong>GPN Central HUB App (Parent &amp; Student Login):</strong> https://my.guidedpathnoida.in</li>' +
      '<li><strong>Today\'s Live Class Schedule &amp; 1-Tap Google Calendar:</strong> https://my.guidedpathnoida.in/schedule.html</li>' +
      '<li><strong>Free NCERT Notes &amp; Resources Hub:</strong> https://my.guidedpathnoida.in/resources.html</li>' +
      '<li><strong>Official Website &amp; YouTube:</strong> www.GuidedPathNoida.in &middot; YouTube @GPNPathshala</li>' +
      '<li><strong>GPN Center Fees Policy:</strong> Full monthly cycle settlement anchored to DOJ via online checkout or Sector 62 desk with instant official receipt.</li>' +
      '</ul>' +
      '</div>' +
      '<div class="box">' +
      '<h4>Center Address &amp; Office Hours</h4>' +
      '<p style="margin:0"><strong>Guided Path Noida (GPN Education Center)</strong> — Sector 62, Nawada (Near Govt. School), Noida 201301<br>' +
      '<strong>Office Hours:</strong> Mon&ndash;Sat: 8:00 AM &ndash; 10:00 PM | Sun: 10:00 AM &ndash; 8:00 PM</p>' +
      '</div>'
    );
  }

  function buildWelcomeKitSectionHi(stu, parentUser) {
    return (
      '<div class="box">' +
      '<h3>गाइडेड पाथ नोएडा में आपका स्वागत है — अभिभावक एवं छात्र वेलकम किट (हिन्दी)</h3>' +
      '<p style="margin:0 0 8px">प्रिय अभिभावक, <strong>' + esc(stu.Student_Name || 'छात्र') + '</strong> का <strong>गाइडेड पाथ नोएडा (GPN)</strong> परिवार में हार्दिक स्वागत है! पोर्टल लॉगिन, लाइव क्लास शेड्यूल, GPN Center Fees रसीद और निःशुल्क नोट्स के लिए इस आधिकारिक वेलकम किट को सुरक्षित रखें।</p>' +
      '<table><tbody>' +
      '<tr><th>छात्र का नाम</th><td><strong>' + esc(stu.Student_Name || '-') + '</strong></td><th>Student ID</th><td><strong>' + esc(stu.Student_ID || '-') + '</strong></td></tr>' +
      '<tr><th>कक्षा व बोर्ड</th><td>' + esc(stu.Class || '-') + ' (' + esc(stu.Board || 'CBSE') + ')</td><th>मोड / बैच</th><td>' + esc(stu.Mode || 'OFFLINE') + (stu.Batch_Name ? ' &middot; ' + esc(stu.Batch_Name) : '') + '</td></tr>' +
      '<tr><th>Parent ID</th><td><strong>' + esc((parentUser && parentUser.userId) || stu.Parent_ID || '-') + '</strong></td><th>प्रवेश तिथि (DOJ)</th><td>' + esc(stu.Date_Of_Joining || stu.DOJ || '-') + '</td></tr>' +
      '</tbody></table>' +
      '</div>' +
      '<div class="box">' +
      '<h4>आधिकारिक डिजिटल लिंक एवं अभिभावक मार्गदर्शन</h4>' +
      '<ul style="margin:4px 0 0;padding-left:18px">' +
      '<li><strong>GPN Central HUB ऐप (लॉगिन व पोर्टल):</strong> https://my.guidedpathnoida.in</li>' +
      '<li><strong>आज की लाइव क्लास समय-सारणी व 1-टैप Google Calendar:</strong> https://my.guidedpathnoida.in/schedule.html</li>' +
      '<li><strong>निःशुल्क NCERT नोट्स व रिसोर्स हब:</strong> https://my.guidedpathnoida.in/resources.html</li>' +
      '<li><strong>आधिकारिक वेबसाइट व YouTube:</strong> www.GuidedPathNoida.in &middot; YouTube @GPNPathshala</li>' +
      '<li><strong>GPN Center Fees नियम:</strong> प्रवेश तिथि (DOJ) के अनुसार पूर्ण मासिक शुल्क ऑनलाइन या सेक्टर 62 कार्यालय पर जमा कर तुरंत आधिकारिक रसीद प्राप्त करें।</li>' +
      '</ul>' +
      '</div>' +
      '<div class="box">' +
      '<h4>केंद्र का पता एवं कार्यालय समय</h4>' +
      '<p style="margin:0"><strong>गाइडेड पाथ नोएडा (GPN Education Center)</strong> — सेक्टर 62, नवादा (सरकारी स्कूल के पास), नोएडा 201301<br>' +
      '<strong>कार्यालय समय:</strong> सोम&ndash;शनि: सुबह 8:00 &ndash; रात 10:00 | रविवार: सुबह 10:00 &ndash; रात 8:00</p>' +
      '</div>'
    );
  }

  function openWelcomeKitModal(stu, parentUser) {
    const html =
      '<p class="gpn-muted" style="margin-top:0;font-size:0.86rem">Choose your preferred language for <strong>' + esc(stu.Student_Name || 'Student') + '</strong>\'s Pure-White A4 Welcome Kit PDF:</p>' +
      '<div class="gpn-act-grid">' +
      '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnParWkEn">English Only</button>' +
      '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnParWkHi">हिन्दी Only</button>' +
      '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" style="grid-column:1/-1" id="btnParWkBoth">Bilingual (English + हिन्दी)</button>' +
      '</div>';

    openModal('Print Welcome Kit PDF', html, {
      titleHtml: tileIco(ICO.print, 'icon-print', 30) + '<span>Print Welcome Kit PDF</span>',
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
      if (mode === 'en') body += buildWelcomeKitSectionEn(stu, parentUser);
      else if (mode === 'hi') body += buildWelcomeKitSectionHi(stu, parentUser);
      else body += buildWelcomeKitSectionEn(stu, parentUser) + '<div style="page-break-before:always"></div>' + header + buildWelcomeKitSectionHi(stu, parentUser);

      printPureWhitePdf('Welcome Kit — ' + (stu.Student_ID || 'Student'), body);
    }

    document.getElementById('btnParWkEn').addEventListener('click', () => launchPrint('en'));
    document.getElementById('btnParWkHi').addEventListener('click', () => launchPrint('hi'));
    document.getElementById('btnParWkBoth').addEventListener('click', () => launchPrint('both'));
  }

  /* ==========================================================================
   * STEP B APP-ONLY FEE CHECKOUT MODAL (Parent Pay-on-Behalf + Promo Picker)
   * ========================================================================== */
  async function openFeeCheckoutModal(cycle, child, onPaid) {
    const sid = child.Student_ID;
    const baseFee = Number(cycle.Cycle_Fee || cycle.amount || 0);
    let appliedCode = '';
    let netFee = baseFee;

    openModal('Pay GPN Center Fee — ' + cycle.Cycle_Label,
      '<div class="gpn-act-summary gpn-mb">' +
        '<div style="font-weight:800;color:#FFF">' + esc(child.Student_Name) + ' (' + esc(sid) + ') &middot; ' + esc(cycle.Cycle_Label) + '</div>' +
        '<div class="gpn-muted" style="font-size:0.8rem;margin-top:3px">Cycle ID: ' + esc(cycle.Cycle_ID) + ' &middot; Due: ' + esc(cycle.Due_Date) + '</div>' +
        '<div style="margin-top:6px;font-size:0.9rem">Base Fee: <strong style="color:var(--gpn-amber-bright)">' + formatINR(baseFee) + '</strong></div>' +
      '</div>' +

      '<div id="pfPromoAvailWrap" class="gpn-mb"><div class="gpn-muted" style="font-size:0.78rem">Checking available App-Only Fee Offers...</div></div>' +

      '<div class="gpn-field gpn-mb">' +
        '<label>App-Only Fee Discount Code (Optional)</label>' +
        '<div class="gpn-flex">' +
          '<input class="gpn-input" id="pfPromoInp" placeholder="Enter promo code" style="text-transform:uppercase;flex:1">' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnPfApplyPromo">Apply</button>' +
          '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm gpn-hidden" id="btnPfClearPromo">Remove</button>' +
        '</div>' +
      '</div>' +

      '<div id="pfPromoResult" class="gpn-hidden gpn-mb"></div>' +
      '<div class="gpn-mb">' + contextualPolicyLinks(['fees', 'refunds']) + '</div>' +

      '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-lg gpn-btn-block" id="btnPfPayNow">' +
        tileIco(ICO.finance, 'icon-finance', 24) + '<span id="pfPayLabel">Pay ' + formatINR(baseFee) + ' via Razorpay</span>' +
      '</button>',
      { titleHtml: tileIco(ICO.finance, 'icon-finance', 30) + '<span>Pay GPN Center Fee</span>', size: 'sm', centeredZoom: true }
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
          beneficiaryStudentId: sid,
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
        return '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnPfPickOffer" data-code="' + esc(code) + '"><strong>' + esc(code) + '</strong> &middot; ' + esc(lbl) + '</button>';
      }).join('') +
      '</div>';
    availWrap.querySelectorAll('.btnPfPickOffer').forEach((b) => {
      b.addEventListener('click', () => validateCode(b.dataset.code));
    });
  }

  /* ==========================================================================
   * ENTRY POINT
   * ========================================================================== */
  async function render(container, user, opts) {
    const section = (opts && opts.section) || 'home';
    const forceRefresh = Boolean(opts && opts.forceRefresh);
    _renderToken++;
    const tok = _renderToken;
    const ctx = { tok, getToken: () => _renderToken, forceRefresh };

    const children = await resolveChildren(user, forceRefresh);
    if (ctx.tok !== ctx.getToken()) return;
    if (!children.length) {
      container.innerHTML = empty('No student profiles are linked to your Parent account yet. Please contact Guided Path Noida.');
      return;
    }
    const child = getActiveChild(children);
    const reload = (force) => render(container, user, { ...(opts || {}), forceRefresh: Boolean(force) });

    if (section === 'home') return renderChildOverview(container, user, children, child, reload, ctx);
    if (section === 'fees-cart') return renderFeesAndCart(container, user, children, child, reload, ctx);
    if (section === 'toppers') return renderToppers(container, children, child, reload, ctx);
    if (section === 'hubs') return renderHubs(container, children, child, reload, ctx);
    if (section === 'vault') return renderVault(container, user, children, child, reload, ctx);
    return renderChildOverview(container, user, children, child, reload, ctx);
  }

  /* ==========================================================================
   * 1. CHILD OVERVIEW + 16 GAMING BADGES + 1-TAP CALENDAR + TREND + NOTES
   * ========================================================================== */
  async function renderChildOverview(el, user, children, child, reload, ctx) {
    const sid = child.Student_ID;
    const modes = childModes(child);
    const isHi = GPN.i18n.getLang() === 'hi';
    const cacheKey = 'par_home_' + sid;
    const cached = !ctx.forceRefresh ? getCached(cacheKey) : null;

    function paint(b) {
      const off = b.off || null;
      const on = b.on || null;
      const fee = b.fee || { unpaidTotal: 0 };
      const savedCart = b.savedCart || { items: [], subtotal: 0 };
      const presets = b.presets || [];
      const sentNotes = b.sentNotes || [];
      const pubCals = b.pubCals || [];
      const calEvents = b.calEvents || [];
      const lbRows = b.lbRows || [];

      const childLbRow = lbRows.find((r) => String(r.student_id || r.Student_ID || '').toUpperCase() === String(sid).toUpperCase());
      const childBadges = (modes.hasOffline && childLbRow && Array.isArray(childLbRow.badges))
        ? childLbRow.badges.map((bg) => resolveMasterBadge(bg)).filter(Boolean)
        : [];
      const childRewards = (modes.hasOffline && childLbRow && Array.isArray(childLbRow.rewards || childLbRow.claimable_rewards))
        ? (childLbRow.rewards || childLbRow.claimable_rewards)
        : [];

      const trendPts = [];
      if (off && Array.isArray(off.offlineScores)) {
        off.offlineScores.filter((x) => String(x.Absent_Flag).toUpperCase() !== 'TRUE').forEach((s) => {
          trendPts.push({ label: s.Test_Date || s.Month_Label, pct: Number(s.Percentage || 0), type: s.Test_Type || 'MINOR' });
        });
      }
      if (on && Array.isArray(on.results)) {
        on.results.slice().reverse().forEach((r) => {
          trendPts.push({ label: r.Test_Date || r.Test_Title, pct: Number(r.Percentage || 0), type: r.Test_Type || 'MINOR' });
        });
      }

      const childBadgeHtml = childBadges.length
        ? '<div class="gpn-badge-strip" style="margin-top:10px">' +
          childBadges.map((bg, idx) =>
            '<button type="button" class="gpn-badge-chip ' + tierClass(bg.tier) + ' btnParBadgeTap" data-bidx="' + idx + '" style="cursor:pointer" title="Tap for badge details">' +
            tileIco(bg.iconUrl || ICO.star, bg.filename || bg.badge_key || 'badge-faculty-star', 24) +
            '<span>' + esc(bg.shortTitle || bg.title) + '</span>' +
            '</button>'
          ).join('') +
          '</div>'
        : '';

      const childRewardHtml = childRewards.length
        ? '<div class="gpn-badge-strip" style="margin-top:8px">' +
          childRewards.map((rw) => {
            const code = rw.coupon_code || rw.couponCode || '';
            const lbl = rw.reward_label || rw.label || 'Unlocked Reward Coupon';
            return '<span class="gpn-coupon-chip">' + esc(lbl) + (code ? ': <strong>' + esc(code) + '</strong>' : '') + '</span>';
          }).join('') +
          '</div>'
        : '';

      const calSubscribeHtml = modes.hasOffline && (pubCals.length || calEvents.length)
        ? '<div class="gpn-card gpn-mb">' +
            '<div class="gpn-card-header">' +
              '<h3 class="gpn-card-title">' + tileIco(ICO.cal, 'icon-class-schedules', 34) + '<span>Live Class Schedule &amp; 1-Tap Calendar Reminders</span></h3>' +
              '<a class="gpn-btn gpn-btn-outline gpn-btn-xs" href="./schedule.html">Today IST</a>' +
            '</div>' +
            (pubCals.length
              ? '<div class="gpn-row-list">' +
                pubCals.map((c) => {
                  const gUrl = c.googleSubscribeUrl || c.google_subscribe_url || '';
                  const iUrl = c.icsUrl || c.ics_url || '';
                  const isGold = String(c.calendar_id || c.Calendar_ID || '').toUpperCase() === 'CL0001' || String(c.title || c.Title || '').toLowerCase().includes('rishu');
                  return (
                    '<div class="gpn-row ' + (isGold ? 'is-gold' : 'is-cyan') + '">' +
                      '<div class="gpn-row-body">' +
                        '<div class="gpn-row-title">' + esc(c.title || c.Title || 'Faculty Schedule') + '</div>' +
                        '<div class="gpn-row-meta"><span>' + esc(c.subtitle || c.Subtitle || 'Live IST Class Calendar') + '</span></div>' +
                        '<div class="gpn-flex gpn-mt-sm" style="gap:7px">' +
                          (gUrl ? '<a class="gpn-btn ' + (isGold ? 'gpn-btn-gold' : 'gpn-btn-primary') + ' gpn-btn-xs" href="' + esc(gUrl) + '" target="_blank" rel="noopener noreferrer">' + tileIco(ICO.cal, 'icon-class-schedules', 22) + '<span>Add to Google Calendar</span></a>' : '') +
                          (iUrl ? '<a class="gpn-btn gpn-btn-outline gpn-btn-xs" href="' + esc(iUrl) + '" target="_blank" rel="noopener noreferrer">Apple / Outlook (.ics)</a>' : '') +
                        '</div>' +
                      '</div>' +
                    '</div>'
                  );
                }).join('') +
                '</div>'
              : '') +
            (calEvents.length
              ? '<div class="gpn-row-list gpn-mt-sm">' +
                calEvents.slice(0, 6).map((ev) =>
                  '<div class="gpn-cal-slot" style="--slot-clr:' + esc(ev.color || '#38BDF8') + '">' +
                    '<div class="gpn-cal-slot-title">' + esc(ev.title) + '</div>' +
                    '<div class="gpn-cal-slot-time">' + esc(ev.dateIst) + ' &middot; ' + esc(ev.startTimeIst) + (ev.endTimeIst ? ' &ndash; ' + esc(ev.endTimeIst) : '') + '</div>' +
                  '</div>'
                ).join('') +
                '</div>'
              : '') +
          '</div>'
        : '';

      const attObj = (off && off.attendance) || { percentage: 0, presentDays: 0, totalDays: 0 };

      el.innerHTML =
        '<div id="parPushPromptHost"></div>' +
        renderChildSwitcherHtml(children, child) +

        '<div class="gpn-card gpn-card-gold gpn-mb">' +
          '<div class="gpn-between" style="flex-wrap:wrap;gap:10px">' +
            '<div style="display:flex;align-items:center;gap:12px;min-width:0">' +
              tileIco(ICO.student, 'student-portal', 54) +
              '<div style="min-width:0">' +
                '<h2 style="margin:0;font-size:1.18rem;color:var(--gpn-amber-bright)">' + esc(child.Student_Name) + ' (' + esc(child.Student_ID) + ')</h2>' +
                '<div class="gpn-muted" style="font-size:0.83rem;margin-top:3px">' + esc(child.Class) + ' &middot; ' + esc(child.Mode) + (child.Batch_Name && modes.hasOffline ? ' &middot; ' + esc(child.Batch_Name) : '') + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="gpn-flex">' +
              (modes.hasOffline ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs" id="btnParLeave">' + tileIco(ICO.attendance, 'icon-attendance', 24) + '<span>Leave Notice</span></button>' : '') +
              '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs" id="btnParWk">' + tileIco(ICO.print, 'icon-print', 24) + '<span>Welcome Kit</span></button>' +
              '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-xs" id="btnParRc">' + tileIco(ICO.print, 'icon-print', 24) + '<span>Report Card</span></button>' +
              helpIcon('parent-login') +
            '</div>' +
          '</div>' +
          childBadgeHtml +
          childRewardHtml +
        '</div>' +

        (savedCart.items && savedCart.items.length
          ? '<div class="gpn-alert gpn-between gpn-mb" style="border-color:rgba(250,204,21,0.65)">' +
            '<span style="display:inline-flex;align-items:center;gap:9px">' + tileIco(ICO.cart, 'icon-cart', 28) + '<span><strong>' + esc(child.Student_Name) + ' saved ' + savedCart.items.length + ' E-Store item(s)</strong> (' + formatINR(savedCart.subtotal) + ') for your approval.</span></span>' +
            '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnJumpCart">Review &amp; Pay &raquo;</button>' +
            '</div>'
          : '') +

        '<div class="gpn-grid gpn-grid-3 gpn-mb">' +
          (modes.hasOffline && off
            ? '<div class="gpn-kpi"><div class="gpn-kpi-label">Attendance</div><div class="gpn-kpi-value">' + esc(attObj.percentage) + '%</div><div class="gpn-kpi-sub">' + esc(attObj.presentDays) + '/' + esc(attObj.totalDays) + ' classes</div></div>'
            : '') +
          (modes.hasOffline
            ? '<div class="gpn-kpi" style="cursor:pointer" id="kpiParFee"><div class="gpn-kpi-label">Pending Center Fees</div><div class="gpn-kpi-value" style="color:' + (fee.unpaidTotal > 0 ? 'var(--gpn-warn)' : 'var(--gpn-ok)') + '">' + formatINR(fee.unpaidTotal) + '</div><div class="gpn-kpi-sub">Tap to view / pay &raquo;</div></div>'
            : '') +
          (modes.hasOnline && on
            ? '<div class="gpn-kpi" style="cursor:pointer" id="kpiParWal"><div class="gpn-kpi-label">Exam Wallet</div><div class="gpn-kpi-value" style="color:var(--gpn-amber-bright)">' + formatINR(on.walletBalance) + '</div><div class="gpn-kpi-sub">' + esc(on.walletStatus) + ' &middot; Tap to top up</div></div>'
            : '') +
        '</div>' +

        calSubscribeHtml +

        '<div class="gpn-card gpn-mb">' +
          '<h3 class="gpn-card-title" style="margin-bottom:8px">' + tileIco(ICO.tests, 'icon-monthly-tests', 34) + '<span>' + esc(child.Student_Name) + '\'s Academic Trend (Minor vs. Major)</span></h3>' +
          renderSvgTrendChart(trendPts) +
        '</div>' +

        '<div class="gpn-card gpn-card-gold">' +
          '<h3 class="gpn-card-title" style="margin-bottom:6px">' + tileIco(ICO.ann, 'icon-announcements', 34) + '<span>Send an Encouraging Note to ' + esc(child.Student_Name) + '</span></h3>' +
          '<p class="gpn-muted" style="margin-top:0;font-size:0.83rem">Tap any curated warm note below — it appears right at the top of your child\'s portal home with a Seen confirmation.</p>' +
          '<div class="gpn-row-list">' +
          presets.map((p) => {
            const txt = (isHi && p.Text_HI) ? p.Text_HI : (p.Text_EN || p.body_en || '');
            const hiTxt = p.Text_HI || p.body_hi || '';
            return (
              '<button type="button" class="gpn-row is-gold is-clickable btnSendPreset" data-pid="' + esc(p.Preset_ID || p.preset_id) + '" style="text-align:left;width:100%;font-family:inherit">' +
                '<div class="gpn-row-main">' +
                  '<div class="gpn-row-body">' +
                    '<div class="gpn-row-title" style="color:var(--gpn-amber-bright)">' + esc(p.Category || p.label_en || 'Encouragement') + '</div>' +
                    '<div style="font-size:0.84rem;color:var(--gpn-text);margin-top:2px">' + esc(txt) + '</div>' +
                    (hiTxt && !isHi ? '<div class="gpn-muted" style="font-size:0.78rem;margin-top:2px">' + esc(hiTxt) + '</div>' : '') +
                  '</div>' +
                  '<span class="gpn-badge gpn-badge-gold">Send</span>' +
                '</div>' +
              '</button>'
            );
          }).join('') +
          '</div>' +
          (sentNotes.length
            ? '<hr class="gpn-divider"><div style="font-size:0.82rem"><strong>Recent Notes Sent:</strong>' +
              sentNotes.slice(0, 5).map((n) =>
                '<div class="gpn-between" style="padding:6px 0;border-bottom:1px solid var(--gpn-rim-soft)">' +
                  '<span>' + esc(n.Message_Text) + '</span>' +
                  '<span class="gpn-badge ' + (String(n.Status).toUpperCase() === 'SEEN' ? 'gpn-badge-ok' : 'gpn-badge-info') + '">' + (String(n.Status).toUpperCase() === 'SEEN' ? 'Seen ' + esc(n.Seen_At) : 'Sent ' + esc(n.Sent_At)) + '</span>' +
                '</div>'
              ).join('') + '</div>'
            : '') +
        '</div>';

      sweepBrokenImages(el);
      wireChildSwitcher(el, () => reload(false));

      if (GPN.push && typeof GPN.push.renderPromptBar === 'function') {
        GPN.push.renderPromptBar(el.querySelector('#parPushPromptHost'));
      }

      el.querySelectorAll('.btnParBadgeTap').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = childBadges[Number(btn.dataset.bidx)];
          if (item) openParentBadgeModal(item);
        });
      });

      const jCart = el.querySelector('#btnJumpCart');
      if (jCart) jCart.addEventListener('click', () => window.GPN_PORTAL.openSection('fees-cart'));
      const kFee = el.querySelector('#kpiParFee');
      if (kFee) kFee.addEventListener('click', () => window.GPN_PORTAL.openSection('fees-cart'));
      const kWal = el.querySelector('#kpiParWal');
      if (kWal) kWal.addEventListener('click', () => window.GPN_PORTAL.openSection('fees-cart'));

      el.querySelector('#btnParWk').addEventListener('click', () => openWelcomeKitModal(child, user));

      el.querySelector('#btnParRc').addEventListener('click', async () => {
        const r = await GPN.api('reports.studentCard', { studentId: sid, sessionLabel: 'ALL' });
        if (!r.ok) { toast(r.error || 'Could not load report card.', 'err'); return; }
        printPureWhitePdf('Report Card — ' + sid, buildReportCardHtml(r.data));
      });

      const lvBtn = el.querySelector('#btnParLeave');
      if (lvBtn) {
        lvBtn.addEventListener('click', () => {
          openModal('Submit Leave Notice for ' + child.Student_Name,
            '<form id="frmParLv">' +
            '<div class="gpn-form-row">' +
            '<div class="gpn-field"><label>From Date (dd-MMM-yyyy) *</label><input class="gpn-input" id="plFrom" value="' + esc(todayISTStr()) + '" required></div>' +
            '<div class="gpn-field"><label>To Date (dd-MMM-yyyy)</label><input class="gpn-input" id="plTo" value="' + esc(todayISTStr()) + '"></div>' +
            '</div>' +
            '<div class="gpn-field gpn-mt-sm"><label>Reason *</label><textarea class="gpn-textarea" id="plRea" rows="3" required minlength="3"></textarea></div>' +
            '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Send Leave Notice</button>' +
            '</form>',
            { titleHtml: tileIco(ICO.attendance, 'icon-attendance', 30) + '<span>Submit Leave Notice</span>', size: 'sm', centeredZoom: true }
          );
          document.getElementById('frmParLv').addEventListener('submit', async (e) => {
            e.preventDefault();
            const r = await GPN.api('offline.leaves.submit', {
              studentId: sid,
              fromDate: document.getElementById('plFrom').value.trim(),
              toDate: document.getElementById('plTo').value.trim(),
              reason: document.getElementById('plRea').value.trim()
            });
            if (r.ok) { closeModal(true); toast('Leave notice submitted for ' + child.Student_Name + '!', 'ok'); invalidateCache(cacheKey); }
            else toast(r.error || 'Failed.', 'err');
          });
        });
      }

      el.querySelectorAll('.btnSendPreset').forEach((btn) => {
        btn.addEventListener('click', async () => {
          btn.disabled = true;
          const r = await GPN.api('master.parentNotes.send', {
            studentId: sid,
            presetId: btn.dataset.pid,
            lang: isHi ? 'HI' : 'EN'
          });
          btn.disabled = false;
          if (r.ok) {
            toast('Encouraging note sent to ' + child.Student_Name + '!', 'ok');
            invalidateCache(cacheKey);
            reload(true);
          } else {
            toast(r.error || 'Could not send note.', 'err');
          }
        });
      });
    }

    if (cached) paint(cached);
    else el.innerHTML = skeletonCards(3);

    const [offRes, onRes, feeRes, cartRes, presetRes, notesRes, lbRes, pubCalRes, calEvRes] = await Promise.all([
      modes.hasOffline ? GPN.api('offline.portalSummary', { studentId: sid }) : Promise.resolve({ ok: false }),
      modes.hasOnline ? GPN.api('online.portalSummary', { studentId: sid }) : Promise.resolve({ ok: false }),
      modes.hasOffline ? GPN.api('fees.portalSummary', { studentId: sid }) : Promise.resolve({ ok: false }),
      GPN.api('estore.savedCart.get', { studentId: sid }),
      GPN.api('master.notePresets.list', {}),
      GPN.api('master.parentNotes.list', { studentId: sid }),
      modes.hasOffline ? GPN.api('offline.badges.liveBoard', { view: 'MONTHLY', className: 'ALL', limit: 100 }, { silentAuthRedirect: true }) : Promise.resolve({ ok: false }),
      modes.hasOffline ? GPN.api('offline.calendars.publicList', {}, { silentAuthRedirect: true }) : Promise.resolve({ ok: false }),
      modes.hasOffline ? GPN.api('offline.calendars.events', { daysAhead: 7 }, { silentAuthRedirect: true }) : Promise.resolve({ ok: false })
    ]);
    if (ctx.tok !== ctx.getToken()) return;

    const fresh = {
      off: (offRes.ok && offRes.data) || null,
      on: (onRes.ok && onRes.data) || null,
      fee: (feeRes.ok && feeRes.data) || { unpaidTotal: 0 },
      savedCart: (cartRes.ok && cartRes.data) || { items: [], subtotal: 0 },
      presets: (presetRes.ok && presetRes.data && presetRes.data.presets) || [],
      sentNotes: (notesRes.ok && notesRes.data && notesRes.data.notes) || [],
      pubCals: (pubCalRes && pubCalRes.ok && pubCalRes.data && Array.isArray(pubCalRes.data.calendars)) ? pubCalRes.data.calendars : [],
      calEvents: (calEvRes && calEvRes.ok && calEvRes.data && Array.isArray(calEvRes.data.events)) ? calEvRes.data.events : [],
      lbRows: (lbRes && lbRes.ok && lbRes.data && Array.isArray(lbRes.data.leaderboard)) ? lbRes.data.leaderboard : []
    };
    setCached(cacheKey, fresh);
    paint(fresh);
  }

  /* ==========================================================================
   * 2. FEES (WITH STEP B PROMO CHECKOUT), SAVED CHILD CART & EXAM WALLET
   * ========================================================================== */
  async function renderFeesAndCart(el, user, children, child, reload, ctx) {
    const sid = child.Student_ID;
    const modes = childModes(child);
    const cacheKey = 'par_fees_' + sid;
    const cached = !ctx.forceRefresh ? getCached(cacheKey) : null;

    function paint(b) {
      const fee = b.fee || { cycles: [], unpaidTotal: 0 };
      const savedCart = b.savedCart || { items: [], subtotal: 0, couponCode: '' };
      const on = b.on || null;

      el.innerHTML =
        renderChildSwitcherHtml(children, child) +

        '<div class="gpn-card gpn-card-gold gpn-mb">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + tileIco(ICO.cart, 'icon-cart', 34) + '<span>' + esc(child.Student_Name) + '\'s Saved E-Store Cart</span></h3>' +
            '<a class="gpn-btn gpn-btn-outline gpn-btn-xs" href="./estore.html">Browse E-Store &raquo;</a>' +
          '</div>' +
          (savedCart.items && savedCart.items.length
            ? '<div class="gpn-row-list">' +
              savedCart.items.map((it) =>
                '<div class="gpn-row is-cyan">' +
                  '<div class="gpn-row-main">' +
                    '<div class="gpn-row-body"><div class="gpn-row-title">' + esc(it.name) + ' &times; ' + esc(it.qty || 1) + '</div></div>' +
                    '<div class="gpn-row-right"><span class="gpn-row-metric">' + formatINR(it.lineTotal || (it.unitPrice * (it.qty || 1))) + '</span></div>' +
                  '</div>' +
                '</div>'
              ).join('') +
              '</div>' +
              '<div class="gpn-between gpn-mt" style="flex-wrap:wrap;gap:8px">' +
                '<strong style="color:var(--gpn-amber-bright)">Cart Total: ' + formatINR(savedCart.subtotal) + '</strong>' +
                '<div class="gpn-flex">' +
                  '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnPayCartRzp">' + tileIco(ICO.finance, 'icon-finance', 24) + '<span>Pay via Razorpay</span></button>' +
                  (modes.hasOnline && on && on.walletBalance >= savedCart.subtotal && on.walletStatus !== 'HELD'
                    ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnPayCartWal">Pay from Child Wallet</button>'
                    : '') +
                  '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs" id="btnClrCart">Clear</button>' +
                '</div>' +
              '</div>' +
              '<div class="gpn-mt-sm">' + contextualPolicyLinks(['privacy', 'refunds']) + '</div>'
            : empty(child.Student_Name + ' has no saved cart items waiting for payment.')) +
        '</div>' +

        (modes.hasOffline
          ? '<div class="gpn-card gpn-mb">' +
              '<div class="gpn-card-header">' +
                '<h3 class="gpn-card-title">' + tileIco(ICO.finance, 'icon-finance', 34) + '<span>GPN Center Fees — ' + esc(child.Student_Name) + '</span>' + helpIcon('fees') + '</h3>' +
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
                              ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnParRcp" data-rcp="' + esc(c.Receipt_No) + '">' + tileIco(ICO.print, 'icon-print', 22) + '<span>Receipt</span></button>'
                              : (unpaid ? '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-xs btnParPayFee" data-cid="' + esc(c.Cycle_ID) + '">Pay ' + formatINR(c.Cycle_Fee) + '</button>' : '')) +
                          '</div>' +
                        '</div>' +
                      '</div>'
                    );
                  }).join('') + '</div>'
                : empty('No fee cycles generated yet.')) +
            '</div>'
          : '') +

        (modes.hasOnline && on
          ? '<div class="gpn-card">' +
              '<div class="gpn-between" style="flex-wrap:wrap;gap:10px">' +
                '<div style="display:flex;align-items:center;gap:12px">' +
                  tileIco(ICO.finance, 'icon-finance', 44) +
                  '<div>' +
                    '<h3 class="gpn-card-title" style="margin:0">' + esc(child.Student_Name) + '\'s Exam Wallet: ' + formatINR(on.walletBalance) + '</h3>' +
                    '<div class="gpn-muted" style="font-size:0.8rem;margin-top:2px">Status: ' + esc(on.walletStatus) + ' &middot; Top up securely via Razorpay</div>' +
                  '</div>' +
                '</div>' +
                '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnParWalTop">Top Up Child Wallet</button>' +
              '</div>' +
              ((on.studyMaterials || []).length
                ? '<hr class="gpn-divider"><div class="gpn-row-list">' +
                  on.studyMaterials.map((m) =>
                    '<div class="gpn-row is-cyan">' +
                      '<div class="gpn-row-main">' +
                        '<div class="gpn-row-body"><div class="gpn-row-title">' + esc(m.Title) + '</div></div>' +
                        '<div class="gpn-row-right">' +
                          (m.Has_Private_File ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnParMatDl" data-mid="' + esc(m.Material_ID) + '">Download</button>' : '') +
                        '</div>' +
                      '</div>' +
                    '</div>'
                  ).join('') + '</div>'
                : '') +
            '</div>'
          : '');

      sweepBrokenImages(el);
      wireChildSwitcher(el, () => reload(false));

      const btnCartRzp = el.querySelector('#btnPayCartRzp');
      if (btnCartRzp) {
        btnCartRzp.addEventListener('click', async () => {
          await GPN.payments.startCheckout(
            {
              flow: 'ESTORE',
              gpnFlow: 'ESTORE',
              items: savedCart.items.map((x) => ({ productId: x.productId, qty: x.qty || 1, quantity: x.qty || 1 })),
              couponCode: savedCart.couponCode || '',
              beneficiaryStudentId: sid
            },
            { onSuccess: () => { invalidateCache(); reload(true); } }
          );
        });
      }

      const btnCartWal = el.querySelector('#btnPayCartWal');
      if (btnCartWal) {
        btnCartWal.addEventListener('click', async () => {
          btnCartWal.disabled = true;
          const r = await GPN.api('estore.cart.checkout', {
            items: savedCart.items.map((x) => ({ productId: x.productId, qty: x.qty || 1, quantity: x.qty || 1 })),
            couponCode: savedCart.couponCode || '',
            paymentMethod: 'WALLET',
            beneficiaryStudentId: sid
          });
          btnCartWal.disabled = false;
          if (r.ok) {
            const oid = (r.data && (r.data.Order_ID || (r.data.order && r.data.order.order_id))) || '';
            toast('Order ' + oid + ' paid from wallet & unlocked!', 'ok');
            invalidateCache();
            reload(true);
          } else {
            toast(r.error || 'Checkout failed.', 'err');
          }
        });
      }

      const btnClr = el.querySelector('#btnClrCart');
      if (btnClr) {
        btnClr.addEventListener('click', async () => {
          await GPN.api('estore.savedCart.clear', { studentId: sid });
          toast('Saved cart cleared.', 'ok');
          invalidateCache();
          reload(true);
        });
      }

      el.querySelectorAll('.btnParPayFee').forEach((btn) => {
        btn.addEventListener('click', () => {
          const cyc = (fee.cycles || []).find((x) => x.Cycle_ID === btn.dataset.cid);
          if (!cyc) return;
          openFeeCheckoutModal(cyc, child, () => reload(true));
        });
      });

      el.querySelectorAll('.btnParRcp').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const r = await GPN.api('reports.feeReceipt', { receiptNo: btn.dataset.rcp });
          if (!r.ok) { toast(r.error || 'Receipt not found.', 'err'); return; }
          printPureWhitePdf('Receipt — ' + btn.dataset.rcp, buildReceiptHtml(r.data));
        });
      });

      const btnWal = el.querySelector('#btnParWalTop');
      if (btnWal) {
        btnWal.addEventListener('click', () => {
          openModal('Top Up ' + child.Student_Name + '\'s Wallet',
            '<form id="frmPWT">' +
            '<div class="gpn-field"><label>Amount (INR 10 – INR 50,000)</label><input class="gpn-input" type="number" min="10" max="50000" id="pwtAmt" value="200" required></div>' +
            '<div class="gpn-flex gpn-mt-sm">' +
            [100, 200, 500, 1000].map((v) => '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnParQuickW" data-v="' + v + '">INR ' + v + '</button>').join('') +
            '</div>' +
            '<button type="submit" class="gpn-btn gpn-btn-gold gpn-btn-block gpn-mt">Pay via Razorpay</button>' +
            '</form>',
            { titleHtml: tileIco(ICO.finance, 'icon-finance', 30) + '<span>Top Up Child Wallet</span>', size: 'sm', centeredZoom: true }
          );
          document.querySelectorAll('.btnParQuickW').forEach((x) => x.addEventListener('click', () => { document.getElementById('pwtAmt').value = x.dataset.v; }));
          document.getElementById('frmPWT').addEventListener('submit', async (e) => {
            e.preventDefault();
            const amt = Number(document.getElementById('pwtAmt').value || 0);
            closeModal(true);
            await GPN.payments.startCheckout(
              { flow: 'WALLET', gpnFlow: 'WALLET', studentId: sid, beneficiaryStudentId: sid, amount: amt },
              { onSuccess: () => { invalidateCache(); reload(true); } }
            );
          });
        });
      }

      el.querySelectorAll('.btnParMatDl').forEach((btn) => {
        btn.addEventListener('click', async () => {
          btn.disabled = true;
          const sr = await GPN.api('online.material.signUrl', { materialId: btn.dataset.mid, studentId: sid });
          btn.disabled = false;
          if (sr.ok && sr.data && sr.data.url) window.open(sr.data.url, '_blank', 'noopener');
          else toast(sr.error || 'Download failed.', 'err');
        });
      });
    }

    if (cached) paint(cached);
    else el.innerHTML = skeletonCards(3);

    const [feeRes, cartRes, onRes] = await Promise.all([
      modes.hasOffline ? GPN.api('fees.portalSummary', { studentId: sid }) : Promise.resolve({ ok: false }),
      GPN.api('estore.savedCart.get', { studentId: sid }),
      modes.hasOnline ? GPN.api('online.portalSummary', { studentId: sid }) : Promise.resolve({ ok: false })
    ]);
    if (ctx.tok !== ctx.getToken()) return;

    const fresh = {
      fee: (feeRes.ok && feeRes.data) || { cycles: [], unpaidTotal: 0 },
      savedCart: (cartRes.ok && cartRes.data) || { items: [], subtotal: 0, couponCode: '' },
      on: (onRes.ok && onRes.data) || null
    };
    setCached(cacheKey, fresh);
    paint(fresh);
  }

  /* ==========================================================================
   * 3. DUAL-BOARD LEADERBOARD (OFFLINE-ONLY 16 BADGES + ONLINE PURE MERIT), HUBS & VAULT
   * ========================================================================== */
  async function renderToppers(el, children, child, reload, ctx) {
    const modes = childModes(child);
    let board = modes.hasOffline ? 'offline' : 'online';

    el.innerHTML =
      renderChildSwitcherHtml(children, child) +
      '<div class="gpn-card gpn-card-gold">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + tileIco(ICO.toppers, 'icon-toppers-leaderboard', 34) + '<span>Hall of Excellence — ' + esc(child.Class) + '</span>' + helpIcon('leaderboard') + '</h3>' +
          '<a class="gpn-btn gpn-btn-outline gpn-btn-xs" href="./leaderboard.html" target="_blank" rel="noopener noreferrer">Full Board</a>' +
        '</div>' +
        (modes.hasOffline && modes.hasOnline
          ? '<div class="gpn-tabs">' +
            '<button type="button" class="gpn-tab-btn active" data-bd="offline">' + tileIco(ICO.offline, 'icon-offline-board', 26) + '<span>Offline Center Board</span></button>' +
            '<button type="button" class="gpn-tab-btn" data-bd="online">' + tileIco(ICO.online, 'icon-online-board', 26) + '<span>Online Exams Board</span></button>' +
            '</div>'
          : '') +
        '<div id="pTopClarity" class="gpn-muted" style="font-size:0.79rem;margin-bottom:10px"></div>' +
        '<div id="pTopWrap">' + skeletonRows(4) + '</div>' +
      '</div>';

    sweepBrokenImages(el);
    wireChildSwitcher(el, () => reload(false));

    async function load() {
      const wrap = el.querySelector('#pTopWrap');
      const clar = el.querySelector('#pTopClarity');
      if (!wrap) return;
      if (clar) {
        clar.textContent = board === 'offline'
          ? 'Offline Center Merit (Monthly 5-Tests). 3D Gaming Achievement Badges are exclusively for Offline Center students — tap any badge for details.'
          : 'Online Exams Merit (Programme & Online Assessments). Ranked strictly by pure marks; 3D Achievement Badges are for Offline Center students only.';
      }
      wrap.innerHTML = skeletonRows(4);
      let r;
      if (board === 'offline') {
        r = await GPN.api('offline.badges.liveBoard', { view: 'MONTHLY', className: child.Class || 'ALL', limit: 30 }, { silentAuthRedirect: true });
        if (!r || !r.ok) r = await GPN.api('offline.leaderboard', { className: child.Class || 'ALL', limit: 30 });
      } else {
        r = await GPN.api('online.leaderboard', { className: child.Class || 'ALL', limit: 30 });
      }
      if (ctx.tok !== ctx.getToken()) return;
      if (!r || !r.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc((r && r.error) || 'Could not load leaderboard.') + '</div>'; return; }
      const rows = (r.data && r.data.leaderboard) || [];
      if (!rows.length) { wrap.innerHTML = empty((r.data && r.data.emptyMessage) || 'Upcoming Test Results'); return; }

      const tapBadgePool = [];
      wrap.innerHTML =
        '<div class="gpn-row-list">' +
        rows.map((x) => {
          const xSid = String(x.student_id || x.Student_ID || '');
          const isChild = xSid.toUpperCase() === String(child.Student_ID).toUpperCase();
          const rk = Number(x.rank ?? x.Rank ?? 0);
          const nm = x.display_name || x.Display_Name || x.Student_Name || 'Student';
          const cnt = x.tests_count ?? x.Tests_Count ?? 1;
          const pct = Number(x.score_percent ?? x.Avg_Percentage ?? 0).toFixed(1);
          const rawBadges = board === 'offline'
            ? (Array.isArray(x.badges) ? x.badges : (Array.isArray(x.Auto_Badges) ? x.Auto_Badges : []))
            : [];
          const badges = rawBadges.map((bg) => resolveMasterBadge(bg)).filter(Boolean);
          const rewards = (board === 'offline' && isChild && Array.isArray(x.rewards || x.claimable_rewards)) ? (x.rewards || x.claimable_rewards) : [];

          return (
            '<div class="gpn-row ' + (isChild || rk === 1 ? 'is-gold' : 'is-cyan') + '">' +
              '<div class="gpn-row-main">' +
                '<div class="gpn-row-body">' +
                  '<div class="gpn-row-head">' +
                    '<span class="gpn-badge ' + (rk === 1 ? 'gpn-badge-gold' : 'gpn-badge-info') + '">#' + esc(rk) + '</span>' +
                    '<span class="gpn-row-title">' + esc(nm) + (isChild ? ' (Your Child)' : '') + '</span>' +
                  '</div>' +
                  '<div class="gpn-row-meta"><span>' + esc(cnt) + ' Test(s)</span></div>' +
                  (badges.length
                    ? '<div class="gpn-badge-strip">' +
                      badges.map((bg) => {
                        const idx = tapBadgePool.push(bg) - 1;
                        return (
                          '<button type="button" class="gpn-badge-chip ' + tierClass(bg.tier) + ' btnParTopBadgeTap" data-tbidx="' + idx + '" style="cursor:pointer" title="Tap for badge details">' +
                          tileIco(bg.iconUrl || ICO.star, bg.filename || bg.badge_key || 'badge-faculty-star', 22) +
                          '<span>' + esc(bg.shortTitle || bg.title) + '</span>' +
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
      wrap.querySelectorAll('.btnParTopBadgeTap').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = tapBadgePool[Number(btn.dataset.tbidx)];
          if (item) openParentBadgeModal(item);
        });
      });
    }

    el.querySelectorAll('[data-bd]').forEach((b) => {
      b.addEventListener('click', () => {
        if (board === b.dataset.bd) return;
        board = b.dataset.bd;
        el.querySelectorAll('[data-bd]').forEach((x) => x.classList.toggle('active', x === b));
        load();
      });
    });
    load();
  }

  async function renderHubs(el, children, child, reload, ctx) {
    const cacheKey = 'par_hubs';
    const cached = !ctx.forceRefresh ? getCached(cacheKey) : null;

    function paint(hubs) {
      el.innerHTML =
        renderChildSwitcherHtml(children, child) +
        '<div class="gpn-card">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + tileIco(ICO.files, 'icon-study-files', 34) + '<span>GPN Hubs &amp; Official Resources</span></h3>' +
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
      wireChildSwitcher(el, () => reload(false));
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

  async function renderVault(el, user, children, child, reload, ctx) {
    const sid = child.Student_ID;
    const cacheKey = 'par_vault_' + sid;
    const cached = !ctx.forceRefresh ? getCached(cacheKey) : null;

    function paint(b) {
      const receipts = b.receipts || [];
      const purchases = b.purchases || [];

      el.innerHTML =
        renderChildSwitcherHtml(children, child) +
        '<div class="gpn-card gpn-card-gold gpn-mb">' +
          '<div class="gpn-between" style="flex-wrap:wrap;gap:10px">' +
            '<div style="display:flex;align-items:center;gap:12px">' +
              tileIco(ICO.vault, 'icon-vault', 44) +
              '<div>' +
                '<h3 class="gpn-card-title" style="margin:0">' + esc(child.Student_Name) + '\'s Receipts &amp; Report Vault</h3>' +
                '<div class="gpn-muted" style="font-size:0.82rem;margin-top:2px">Print Pure-White A4 Welcome Kits, Report Cards, Official Receipts, and E-Store Downloads.</div>' +
              '</div>' +
            '</div>' +
            '<div class="gpn-flex">' +
              '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnVltWk">' + tileIco(ICO.print, 'icon-print', 24) + '<span>Welcome Kit PDF</span></button>' +
              '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnVltRc">' + tileIco(ICO.print, 'icon-print', 24) + '<span>Report Card PDF</span></button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="gpn-card gpn-mb">' +
          '<h4 class="gpn-card-title" style="margin-bottom:10px">' + tileIco(ICO.finance, 'icon-finance', 34) + '<span>Official Fee Receipts (' + receipts.length + ')</span></h4>' +
          (receipts.length
            ? '<div class="gpn-row-list">' +
              receipts.map((rc) =>
                '<div class="gpn-row is-ok">' +
                  '<div class="gpn-row-main">' +
                    '<div class="gpn-row-body">' +
                      '<div class="gpn-row-head"><span class="gpn-row-title">' + esc(rc.Receipt_No) + '</span><span class="gpn-badge gpn-badge-ok">' + formatINR(rc.Amount) + '</span></div>' +
                      '<div class="gpn-row-meta"><span>' + esc(rc.Cycle_Label) + '</span><span class="gpn-row-dot">&middot;</span><span>Paid: ' + esc(rc.Paid_At) + '</span></div>' +
                    '</div>' +
                    '<div class="gpn-row-right">' +
                      '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnVltRcp" data-rcp="' + esc(rc.Receipt_No) + '">' + tileIco(ICO.print, 'icon-print', 22) + '<span>Print</span></button>' +
                    '</div>' +
                  '</div>' +
                '</div>'
              ).join('') + '</div>'
            : empty('No fee receipts issued yet.')) +
        '</div>' +

        '<div class="gpn-card">' +
          '<h4 class="gpn-card-title" style="margin-bottom:10px">' + tileIco(ICO.purchases, 'icon-purchases', 34) + '<span>E-Store Purchases (' + purchases.length + ')</span></h4>' +
          (purchases.length
            ? '<div class="gpn-row-list">' +
              purchases.map((o) =>
                '<div class="gpn-row is-cyan">' +
                  '<div class="gpn-row-body">' +
                    '<div class="gpn-between"><strong>' + esc(o.Order_ID) + ' &middot; ' + esc(o.Order_Date) + '</strong><strong>' + formatINR(o.Amount_Paid) + '</strong></div>' +
                    (o.Items || []).map((it) =>
                      '<div class="gpn-between gpn-mt-sm" style="font-size:0.83rem"><span>' + esc(it.name) + '</span>' +
                      (it.hasDownload ? '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-xs btnVltDl" data-oid="' + esc(o.Order_ID) + '" data-pid="' + esc(it.productId) + '">Download</button>' : '<span class="gpn-muted">' + esc(it.productType || '') + '</span>') +
                      '</div>'
                    ).join('') +
                  '</div>' +
                '</div>'
              ).join('') + '</div>'
            : empty('No E-Store purchases yet.')) +
        '</div>';

      sweepBrokenImages(el);
      wireChildSwitcher(el, () => reload(false));

      el.querySelector('#btnVltWk').addEventListener('click', () => openWelcomeKitModal(child, user));

      el.querySelector('#btnVltRc').addEventListener('click', async () => {
        const r = await GPN.api('reports.studentCard', { studentId: sid, sessionLabel: 'ALL' });
        if (r.ok) printPureWhitePdf('Report Card — ' + sid, buildReportCardHtml(r.data));
        else toast(r.error || 'Failed.', 'err');
      });

      el.querySelectorAll('.btnVltRcp').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const r = await GPN.api('reports.feeReceipt', { receiptNo: btn.dataset.rcp });
          if (r.ok) printPureWhitePdf('Receipt — ' + btn.dataset.rcp, buildReceiptHtml(r.data));
          else toast(r.error || 'Failed.', 'err');
        });
      });

      el.querySelectorAll('.btnVltDl').forEach((btn) => {
        btn.addEventListener('click', async () => {
          btn.disabled = true;
          const r = await GPN.api('estore.download.signUrl', { orderId: btn.dataset.oid, productId: btn.dataset.pid });
          btn.disabled = false;
          if (r.ok && r.data && r.data.url) window.open(r.data.url, '_blank', 'noopener');
          else toast(r.error || 'Download failed.', 'err');
        });
      });
    }

    if (cached) paint(cached);
    else el.innerHTML = skeletonCards(3);

    const [feeRes, purRes] = await Promise.all([
      GPN.api('fees.portalSummary', { studentId: sid }),
      GPN.api('estore.myPurchases', { studentId: sid })
    ]);
    if (ctx.tok !== ctx.getToken()) return;

    const fresh = {
      receipts: (feeRes.ok && feeRes.data && feeRes.data.receipts) || [],
      purchases: (purRes.ok && purRes.data && purRes.data.purchases) || []
    };
    setCached(cacheKey, fresh);
    paint(fresh);
  }

  window.GPN_MODULES = window.GPN_MODULES || {};
  window.GPN_MODULES['portal-parent'] = { render };
})();
