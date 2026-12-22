/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.5.5 — Step E-7 Parent Portal)
 * File: gpn-hub/modules/mod-portal-parent.js
 * Module: portal-parent
 * Parent Executive Portal:
 * - Named 3D Multi-Child Switcher Tabs (persisted in GPN.auth.setActiveChildId)
 * - 1-Tap "Add to My Google Calendar" (?cid=) & Apple/Outlook (.ics) + Live Slots
 * - Live 3D Child Badges & Claimable Reward Coupons (offline.badges.liveBoard)
 * - Pure-White A4 Welcome Kit PDF with 3-Way Language Selector (EN / HI / Both)
 * - Sleek Full-Width Rows & Verified Custom R2 Icons (Zero Generic Emojis)
 * - Sections: home | fees-cart | toppers | hubs | vault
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
    parent: R2_BASE + 'parent-portal.png',
    batches: R2_BASE + 'icon-batches.png',
    attendance: R2_BASE + 'icon-attendance.png',
    tests: R2_BASE + 'icon-monthly-tests.png',
    files: R2_BASE + 'icon-study-files.png',
    cal: R2_BASE + 'icon-class-schedules.png',
    toppers: R2_BASE + 'icon-toppers-leaderboard.png',
    finance: R2_BASE + 'icon-finance.png',
    vault: R2_BASE + 'icon-vault.png',
    print: R2_BASE + 'icon-print.png',
    estore: R2_BASE + 'estore-shop.png',
    cart: R2_BASE + 'icon-cart.png',
    purchases: R2_BASE + 'icon-purchases.png',
    online: R2_BASE + 'icon-online-board.png',
    offline: R2_BASE + 'icon-offline-board.png',
    privacy: R2_BASE + 'info-privacy.png',
    web: R2_TOP + 'nav-website.png',
    star: R2_BADGE + 'badge-faculty-star.png',
    ann: R2_BASE + 'icon-announcements.png'
  };

  let _childCache = null;

  async function resolveChildren(user) {
    const ids = Array.isArray(user && user.linkedStudentIds) ? user.linkedStudentIds : [];
    if (!ids.length) return [];
    if (_childCache && _childCache.parentId === user.userId) return _childCache.list;
    const results = await Promise.all(ids.map((id) => GPN.api('master.students.get', { studentId: id })));
    const list = results
      .filter((r) => r.ok && r.data && r.data.student)
      .map((r) => r.data.student);
    _childCache = { parentId: user.userId, list };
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
            r2Icon(ICO.student, 'student-portal', 'gpn-r2-ico-xs') +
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
   * Privacy-Safe: Authenticated Portal Print Only, Zero Temp Password Exposure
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
      titleHtml: r2Icon(ICO.print, 'icon-print', 'gpn-r2-ico-sm') + '<span>Print Welcome Kit PDF</span>',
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
   * ENTRY POINT
   * ========================================================================== */
  async function render(container, user, opts) {
    const section = (opts && opts.section) || 'home';
    container.innerHTML = skeletonCards(3);

    const children = await resolveChildren(user);
    if (!children.length) {
      container.innerHTML = empty('No student profiles are linked to your Parent account yet. Please contact Guided Path Noida.');
      return;
    }
    const child = getActiveChild(children);
    const reload = () => render(container, user, opts);

    if (section === 'home') return renderChildOverview(container, user, children, child, reload);
    if (section === 'fees-cart') return renderFeesAndCart(container, user, children, child, reload);
    if (section === 'toppers') return renderToppers(container, children, child, reload);
    if (section === 'hubs') return renderHubs(container, children, child, reload);
    if (section === 'vault') return renderVault(container, user, children, child, reload);
    return renderChildOverview(container, user, children, child, reload);
  }

  /* ==========================================================================
   * 1. CHILD OVERVIEW + 3D BADGES + 1-TAP CALENDAR + TREND + BILINGUAL NOTES
   * ========================================================================== */
  async function renderChildOverview(el, user, children, child, reload) {
    const sid = child.Student_ID;
    const modes = childModes(child);
    const isHi = GPN.i18n.getLang() === 'hi';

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

    const off = (offRes.ok && offRes.data) || null;
    const on = (onRes.ok && onRes.data) || null;
    const fee = (feeRes.ok && feeRes.data) || { unpaidTotal: 0 };
    const savedCart = (cartRes.ok && cartRes.data) || { items: [], subtotal: 0 };
    const presets = (presetRes.ok && presetRes.data && presetRes.data.presets) || [];
    const sentNotes = (notesRes.ok && notesRes.data && notesRes.data.notes) || [];
    const pubCals = (pubCalRes && pubCalRes.ok && pubCalRes.data && Array.isArray(pubCalRes.data.calendars)) ? pubCalRes.data.calendars : [];
    const calEvents = (calEvRes && calEvRes.ok && calEvRes.data && Array.isArray(calEvRes.data.events)) ? calEvRes.data.events : [];

    const lbRows = (lbRes && lbRes.ok && lbRes.data && Array.isArray(lbRes.data.leaderboard)) ? lbRes.data.leaderboard : [];
    const childLbRow = lbRows.find((r) => String(r.student_id || r.Student_ID || '').toUpperCase() === String(sid).toUpperCase());
    const childBadges = (childLbRow && Array.isArray(childLbRow.badges)) ? childLbRow.badges : [];
    const childRewards = (childLbRow && Array.isArray(childLbRow.rewards || childLbRow.claimable_rewards)) ? (childLbRow.rewards || childLbRow.claimable_rewards) : [];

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
        childBadges.map((b) =>
          '<span class="gpn-badge-chip ' + tierClass(b.tier) + '">' +
            imgWithFallback(b.icon_url || ICO.star, b.badge_key || 'badge-faculty-star', b.title || '', 'gpn-r2-ico gpn-r2-ico-xs') +
            '<span>' + esc(b.title || b.badge_key) + '</span>' +
          '</span>'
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
            '<h3 class="gpn-card-title">' + r2Icon(ICO.cal, 'icon-class-schedules', 'gpn-r2-ico-sm gpn-r2-ico-gold') + '<span>Live Class Schedule &amp; 1-Tap Calendar Reminders</span></h3>' +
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
                        (gUrl ? '<a class="gpn-btn ' + (isGold ? 'gpn-btn-gold' : 'gpn-btn-primary') + ' gpn-btn-xs" href="' + esc(gUrl) + '" target="_blank" rel="noopener noreferrer">' + r2Icon(ICO.cal, 'icon-class-schedules', 'gpn-r2-ico-xs') + '<span>Add to Google Calendar</span></a>' : '') +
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

    el.innerHTML =
      renderChildSwitcherHtml(children, child) +

      '<div class="gpn-card gpn-card-gold gpn-mb">' +
        '<div class="gpn-between" style="flex-wrap:wrap;gap:8px">' +
          '<div style="display:flex;align-items:center;gap:10px;min-width:0">' +
            r2Icon(ICO.student, 'student-portal', 'gpn-r2-ico-lg gpn-r2-ico-gold') +
            '<div style="min-width:0">' +
              '<h2 style="margin:0;font-size:1.16rem;color:var(--gpn-amber-bright)">' + esc(child.Student_Name) + ' (' + esc(child.Student_ID) + ')</h2>' +
              '<div class="gpn-muted" style="font-size:0.82rem;margin-top:2px">' + esc(child.Class) + ' &middot; ' + esc(child.Mode) + (child.Batch_Name && modes.hasOffline ? ' &middot; ' + esc(child.Batch_Name) : '') + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="gpn-flex">' +
            (modes.hasOffline ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs" id="btnParLeave">' + r2Icon(ICO.attendance, 'icon-attendance', 'gpn-r2-ico-xs') + '<span>Leave Notice</span></button>' : '') +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs" id="btnParWk">' + r2Icon(ICO.print, 'icon-print', 'gpn-r2-ico-xs') + '<span>Welcome Kit</span></button>' +
            '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-xs" id="btnParRc">' + r2Icon(ICO.print, 'icon-print', 'gpn-r2-ico-xs') + '<span>Report Card</span></button>' +
            helpIcon('parent-login') +
          '</div>' +
        '</div>' +
        childBadgeHtml +
        childRewardHtml +
      '</div>' +

      (savedCart.items && savedCart.items.length
        ? '<div class="gpn-alert gpn-between gpn-mb" style="border-color:rgba(250,204,21,0.65)">' +
          '<span style="display:inline-flex;align-items:center;gap:7px">' + r2Icon(ICO.cart, 'estore-shop', 'gpn-r2-ico-xs') + '<span><strong>' + esc(child.Student_Name) + ' saved ' + savedCart.items.length + ' E-Store item(s)</strong> (' + formatINR(savedCart.subtotal) + ') for your approval.</span></span>' +
          '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnJumpCart">Review &amp; Pay &raquo;</button></div>'
        : '') +

      '<div class="gpn-grid gpn-grid-3 gpn-mb">' +
        (modes.hasOffline && off
          ? '<div class="gpn-kpi"><div class="gpn-kpi-label">Attendance</div><div class="gpn-kpi-value">' + esc(off.attendance.percentage) + '%</div><div class="gpn-kpi-sub">' + esc(off.attendance.presentDays) + '/' + esc(off.attendance.totalDays) + ' classes</div></div>'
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
        '<h3 class="gpn-card-title" style="margin-bottom:8px">' + r2Icon(ICO.tests, 'icon-monthly-tests', 'gpn-r2-ico-sm') + '<span>' + esc(child.Student_Name) + '\'s Academic Trend (Minor vs. Major)</span></h3>' +
        renderSvgTrendChart(trendPts) +
      '</div>' +

      '<div class="gpn-card gpn-card-gold">' +
        '<h3 class="gpn-card-title" style="margin-bottom:6px">' + r2Icon(ICO.ann, 'icon-announcements', 'gpn-r2-ico-sm gpn-r2-ico-gold') + '<span>Send an Encouraging Note to ' + esc(child.Student_Name) + '</span></h3>' +
        '<p class="gpn-muted" style="margin-top:0;font-size:0.83rem">Tap any curated warm note below — it appears right at the top of your child\'s portal home with a Seen confirmation.</p>' +
        '<div class="gpn-row-list">' +
        presets.map((p) => {
          const txt = (isHi && p.Text_HI) ? p.Text_HI : p.Text_EN;
          return (
            '<button type="button" class="gpn-row is-gold is-clickable btnSendPreset" data-pid="' + esc(p.Preset_ID) + '" style="text-align:left;width:100%;font-family:inherit">' +
              '<div class="gpn-row-main">' +
                '<div class="gpn-row-body">' +
                  '<div class="gpn-row-title" style="color:var(--gpn-amber-bright)">' + esc(p.Category || 'Encouragement') + '</div>' +
                  '<div style="font-size:0.84rem;color:var(--gpn-text);margin-top:2px">' + esc(txt) + '</div>' +
                  (p.Text_HI && !isHi ? '<div class="gpn-muted" style="font-size:0.78rem;margin-top:2px">' + esc(p.Text_HI) + '</div>' : '') +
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
    wireChildSwitcher(el, reload);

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
          { titleHtml: r2Icon(ICO.attendance, 'icon-attendance', 'gpn-r2-ico-sm') + '<span>Submit Leave Notice</span>', size: 'sm', centeredZoom: true }
        );
        document.getElementById('frmParLv').addEventListener('submit', async (e) => {
          e.preventDefault();
          const r = await GPN.api('offline.leaves.submit', {
            studentId: sid,
            fromDate: document.getElementById('plFrom').value.trim(),
            toDate: document.getElementById('plTo').value.trim(),
            reason: document.getElementById('plRea').value.trim()
          });
          if (r.ok) { closeModal(true); toast('Leave notice submitted for ' + child.Student_Name + '!', 'ok'); }
          else toast(r.error || 'Failed.', 'err');
        });
      });
    }

    el.querySelectorAll('.btnSendPreset').forEach((b) => {
      b.addEventListener('click', async () => {
        b.disabled = true;
        const r = await GPN.api('master.parentNotes.send', {
          studentId: sid,
          presetId: b.dataset.pid,
          lang: isHi ? 'HI' : 'EN'
        });
        b.disabled = false;
        if (r.ok) { toast('Encouraging note sent to ' + child.Student_Name + '!', 'ok'); reload(); }
        else toast(r.error || 'Could not send note.', 'err');
      });
    });
  }

  /* ==========================================================================
   * 2. FEES, SAVED CHILD CART PAY-ON-BEHALF, WALLET TOP-UP & ONLINE MATERIAL
   * ========================================================================== */
  async function renderFeesAndCart(el, user, children, child, reload) {
    const sid = child.Student_ID;
    const modes = childModes(child);

    const [feeRes, cartRes, onRes] = await Promise.all([
      modes.hasOffline ? GPN.api('fees.portalSummary', { studentId: sid }) : Promise.resolve({ ok: false }),
      GPN.api('estore.savedCart.get', { studentId: sid }),
      modes.hasOnline ? GPN.api('online.portalSummary', { studentId: sid }) : Promise.resolve({ ok: false })
    ]);
    const fee = (feeRes.ok && feeRes.data) || { cycles: [], unpaidTotal: 0 };
    const savedCart = (cartRes.ok && cartRes.data) || { items: [], subtotal: 0, couponCode: '' };
    const on = (onRes.ok && onRes.data) || null;

    el.innerHTML =
      renderChildSwitcherHtml(children, child) +

      '<div class="gpn-card gpn-card-gold gpn-mb">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + r2Icon(ICO.cart, 'estore-shop', 'gpn-r2-ico-sm gpn-r2-ico-gold') + '<span>' + esc(child.Student_Name) + '\'s Saved E-Store Cart</span></h3>' +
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
                '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnPayCartRzp">' + r2Icon(ICO.finance, 'icon-finance', 'gpn-r2-ico-xs') + '<span>Pay via Razorpay</span></button>' +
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
              '<h3 class="gpn-card-title">' + r2Icon(ICO.finance, 'icon-finance', 'gpn-r2-ico-sm') + '<span>GPN Center Fees — ' + esc(child.Student_Name) + '</span>' + helpIcon('fees') + '</h3>' +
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
                            ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnParRcp" data-rcp="' + esc(c.Receipt_No) + '">' + r2Icon(ICO.print, 'icon-print', 'gpn-r2-ico-xs') + '<span>Receipt</span></button>'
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
            '<div class="gpn-between" style="flex-wrap:wrap;gap:8px">' +
              '<div>' +
                '<h3 class="gpn-card-title">' + r2Icon(ICO.finance, 'icon-finance', 'gpn-r2-ico-sm') + '<span>' + esc(child.Student_Name) + '\'s Exam Wallet: ' + formatINR(on.walletBalance) + '</span></h3>' +
                '<div class="gpn-muted" style="font-size:0.8rem">Status: ' + esc(on.walletStatus) + ' &middot; Top up securely via Razorpay</div>' +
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
    wireChildSwitcher(el, reload);

    const btnCartRzp = el.querySelector('#btnPayCartRzp');
    if (btnCartRzp) {
      btnCartRzp.addEventListener('click', async () => {
        await GPN.payments.startCheckout(
          {
            flow: 'ESTORE',
            gpnFlow: 'ESTORE',
            items: savedCart.items.map((x) => ({ productId: x.productId, quantity: x.qty || 1 })),
            couponCode: savedCart.couponCode || '',
            beneficiaryStudentId: sid
          },
          { onSuccess: () => reload() }
        );
      });
    }

    const btnCartWal = el.querySelector('#btnPayCartWal');
    if (btnCartWal) {
      btnCartWal.addEventListener('click', async () => {
        btnCartWal.disabled = true;
        const r = await GPN.api('estore.cart.checkout', {
          items: savedCart.items.map((x) => ({ productId: x.productId, quantity: x.qty || 1 })),
          couponCode: savedCart.couponCode || '',
          paymentMethod: 'WALLET',
          beneficiaryStudentId: sid
        });
        btnCartWal.disabled = false;
        if (r.ok) { toast('Order ' + r.data.Order_ID + ' paid from wallet & unlocked!', 'ok'); reload(); }
        else toast(r.error || 'Checkout failed.', 'err');
      });
    }

    const btnClr = el.querySelector('#btnClrCart');
    if (btnClr) {
      btnClr.addEventListener('click', async () => {
        await GPN.api('estore.savedCart.clear', { studentId: sid });
        toast('Saved cart cleared.', 'ok');
        reload();
      });
    }

    el.querySelectorAll('.btnParPayFee').forEach((b) => {
      b.addEventListener('click', async () => {
        await GPN.payments.startCheckout(
          { flow: 'FEE', gpnFlow: 'FEE', cycleId: b.dataset.cid },
          { onSuccess: () => reload() }
        );
      });
    });

    el.querySelectorAll('.btnParRcp').forEach((b) => {
      b.addEventListener('click', async () => {
        const r = await GPN.api('reports.feeReceipt', { receiptNo: b.dataset.rcp });
        if (!r.ok) { toast(r.error || 'Receipt not found.', 'err'); return; }
        printPureWhitePdf('Receipt — ' + b.dataset.rcp, buildReceiptHtml(r.data));
      });
    });

    const btnWal = el.querySelector('#btnParWalTop');
    if (btnWal) {
      btnWal.addEventListener('click', () => {
        openModal('Top Up ' + child.Student_Name + '\'s Wallet',
          '<form id="frmPWT"><div class="gpn-field"><label>Amount (INR)</label><input class="gpn-input" type="number" min="10" max="50000" id="pwtAmt" value="200" required></div>' +
          '<button type="submit" class="gpn-btn gpn-btn-gold gpn-btn-block gpn-mt">Pay via Razorpay</button></form>',
          { titleHtml: r2Icon(ICO.finance, 'icon-finance', 'gpn-r2-ico-sm') + '<span>Top Up Child Wallet</span>', size: 'sm', centeredZoom: true }
        );
        document.getElementById('frmPWT').addEventListener('submit', async (e) => {
          e.preventDefault();
          const amt = Number(document.getElementById('pwtAmt').value || 0);
          closeModal(true);
          await GPN.payments.startCheckout(
            { flow: 'WALLET', gpnFlow: 'WALLET', studentId: sid, beneficiaryStudentId: sid, amount: amt },
            { onSuccess: () => reload() }
          );
        });
      });
    }

    el.querySelectorAll('.btnParMatDl').forEach((b) => {
      b.addEventListener('click', async () => {
        const sr = await GPN.api('online.material.signUrl', { materialId: b.dataset.mid, studentId: sid });
        if (sr.ok && sr.data.url) window.open(sr.data.url, '_blank', 'noopener');
        else toast(sr.error || 'Download failed.', 'err');
      });
    });
  }

  /* ==========================================================================
   * 3. DUAL-BOARD LEADERBOARD (3D BADGES + CHILD COUPONS), HUBS & VAULT
   * ========================================================================== */
  async function renderToppers(el, children, child, reload) {
    const modes = childModes(child);
    let board = modes.hasOffline ? 'offline' : 'online';

    el.innerHTML =
      renderChildSwitcherHtml(children, child) +
      '<div class="gpn-card gpn-card-gold">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + r2Icon(ICO.toppers, 'icon-toppers-leaderboard', 'gpn-r2-ico-sm gpn-r2-ico-gold') + '<span>Hall of Excellence — ' + esc(child.Class) + '</span>' + helpIcon('leaderboard') + '</h3>' +
          '<a class="gpn-btn gpn-btn-outline gpn-btn-xs" href="./leaderboard.html" target="_blank" rel="noopener noreferrer">Full Board</a>' +
        '</div>' +
        (modes.hasOffline && modes.hasOnline
          ? '<div class="gpn-tabs">' +
            '<button type="button" class="gpn-tab-btn active" data-bd="offline">' + r2Icon(ICO.offline, 'icon-offline-board', 'gpn-r2-ico-xs') + '<span>Offline Center Board</span></button>' +
            '<button type="button" class="gpn-tab-btn" data-bd="online">' + r2Icon(ICO.online, 'icon-online-board', 'gpn-r2-ico-xs') + '<span>Online Exams Board</span></button>' +
            '</div>'
          : '') +
        '<div id="pTopWrap">' + skeletonRows(4) + '</div>' +
      '</div>';

    sweepBrokenImages(el);
    wireChildSwitcher(el, reload);

    async function load() {
      const wrap = el.querySelector('#pTopWrap');
      wrap.innerHTML = skeletonRows(4);
      let r;
      if (board === 'offline') {
        r = await GPN.api('offline.badges.liveBoard', { view: 'MONTHLY', className: child.Class || 'ALL', limit: 30 }, { silentAuthRedirect: true });
        if (!r || !r.ok) r = await GPN.api('offline.leaderboard', { className: child.Class || 'ALL', limit: 30 });
      } else {
        r = await GPN.api('online.leaderboard', { className: child.Class || 'ALL', limit: 30 });
      }
      if (!r || !r.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc((r && r.error) || 'Could not load leaderboard.') + '</div>'; return; }
      const rows = (r.data && r.data.leaderboard) || [];
      if (!rows.length) { wrap.innerHTML = empty((r.data && r.data.emptyMessage) || 'Upcoming Test Results'); return; }

      wrap.innerHTML =
        '<div class="gpn-row-list">' +
        rows.map((x) => {
          const xSid = String(x.student_id || x.Student_ID || '');
          const isChild = xSid.toUpperCase() === String(child.Student_ID).toUpperCase();
          const rk = Number(x.rank ?? x.Rank ?? 0);
          const nm = x.display_name || x.Display_Name || x.Student_Name || 'Student';
          const cnt = x.tests_count ?? x.Tests_Count ?? 1;
          const pct = Number(x.score_percent ?? x.Avg_Percentage ?? 0).toFixed(1);
          const badges = Array.isArray(x.badges) ? x.badges : (Array.isArray(x.Auto_Badges) ? x.Auto_Badges.map((t) => ({ title: t, tier: 'RARE', icon_url: ICO.star })) : []);
          const rewards = isChild && Array.isArray(x.rewards || x.claimable_rewards) ? (x.rewards || x.claimable_rewards) : [];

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
        load();
      });
    });
    load();
  }

  async function renderHubs(el, children, child, reload) {
    const r = await GPN.api('promos.hubs.list');
    const hubs = ((r.ok && r.data && r.data.hubs) || []).filter((h) => String(h.Status || 'ACTIVE').toUpperCase() === 'ACTIVE');
    el.innerHTML =
      renderChildSwitcherHtml(children, child) +
      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + r2Icon(ICO.files, 'icon-study-files', 'gpn-r2-ico-sm') + '<span>GPN Hubs &amp; Official Resources</span></h3>' +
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
                      '<div class="gpn-row-title">' + esc(h.Title) + '</div>' +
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
    wireChildSwitcher(el, reload);
  }

  async function renderVault(el, user, children, child, reload) {
    const sid = child.Student_ID;
    const [feeRes, purRes] = await Promise.all([
      GPN.api('fees.portalSummary', { studentId: sid }),
      GPN.api('estore.myPurchases', { studentId: sid })
    ]);
    const receipts = (feeRes.ok && feeRes.data && feeRes.data.receipts) || [];
    const purchases = (purRes.ok && purRes.data && purRes.data.purchases) || [];

    el.innerHTML =
      renderChildSwitcherHtml(children, child) +
      '<div class="gpn-card gpn-card-gold gpn-mb">' +
        '<div class="gpn-between" style="flex-wrap:wrap;gap:10px">' +
          '<div>' +
            '<h3 class="gpn-card-title">' + r2Icon(ICO.vault, 'icon-vault', 'gpn-r2-ico-sm gpn-r2-ico-gold') + '<span>' + esc(child.Student_Name) + '\'s Receipts &amp; Report Vault</span></h3>' +
            '<div class="gpn-muted" style="font-size:0.82rem;margin-top:2px">Print Pure-White A4 Welcome Kits, Report Cards, Official Receipts, and E-Store Downloads.</div>' +
          '</div>' +
          '<div class="gpn-flex">' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnVltWk">' + r2Icon(ICO.print, 'icon-print', 'gpn-r2-ico-xs') + '<span>Welcome Kit PDF</span></button>' +
            '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnVltRc">' + r2Icon(ICO.print, 'icon-print', 'gpn-r2-ico-xs') + '<span>Report Card PDF</span></button>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="gpn-card gpn-mb">' +
        '<h4 class="gpn-card-title" style="margin-bottom:10px">' + r2Icon(ICO.finance, 'icon-finance', 'gpn-r2-ico-sm') + '<span>Official Fee Receipts (' + receipts.length + ')</span></h4>' +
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
                    '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnVltRcp" data-rcp="' + esc(rc.Receipt_No) + '">' + r2Icon(ICO.print, 'icon-print', 'gpn-r2-ico-xs') + '<span>Print</span></button>' +
                  '</div>' +
                '</div>' +
              '</div>'
            ).join('') + '</div>'
          : empty('No fee receipts issued yet.')) +
      '</div>' +

      '<div class="gpn-card">' +
        '<h4 class="gpn-card-title" style="margin-bottom:10px">' + r2Icon(ICO.purchases, 'icon-purchases', 'gpn-r2-ico-sm') + '<span>E-Store Purchases (' + purchases.length + ')</span></h4>' +
        (purchases.length
          ? '<div class="gpn-row-list">' +
            purchases.map((o) =>
              '<div class="gpn-row is-cyan">' +
                '<div class="gpn-row-body">' +
                  '<div class="gpn-between"><strong>' + esc(o.Order_ID) + ' &middot; ' + esc(o.Order_Date) + '</strong><strong>' + formatINR(o.Amount_Paid) + '</strong></div>' +
                  (o.Items || []).map((it) =>
                    '<div class="gpn-between gpn-mt-sm" style="font-size:0.83rem"><span>' + esc(it.name) + '</span>' +
                    (it.hasDownload ? '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-xs btnVltDl" data-oid="' + esc(o.Order_ID) + '" data-pid="' + esc(it.productId) + '">Download</button>' : '') +
                    '</div>'
                  ).join('') +
                '</div>' +
              '</div>'
            ).join('') + '</div>'
          : empty('No E-Store purchases yet.')) +
      '</div>';

    sweepBrokenImages(el);
    wireChildSwitcher(el, reload);

    el.querySelector('#btnVltWk').addEventListener('click', () => openWelcomeKitModal(child, user));

    el.querySelector('#btnVltRc').addEventListener('click', async () => {
      const r = await GPN.api('reports.studentCard', { studentId: sid, sessionLabel: 'ALL' });
      if (r.ok) printPureWhitePdf('Report Card — ' + sid, buildReportCardHtml(r.data));
      else toast(r.error || 'Failed.', 'err');
    });
    el.querySelectorAll('.btnVltRcp').forEach((b) => {
      b.addEventListener('click', async () => {
        const r = await GPN.api('reports.feeReceipt', { receiptNo: b.dataset.rcp });
        if (r.ok) printPureWhitePdf('Receipt — ' + b.dataset.rcp, buildReceiptHtml(r.data));
        else toast(r.error || 'Failed.', 'err');
      });
    });
    el.querySelectorAll('.btnVltDl').forEach((b) => {
      b.addEventListener('click', async () => {
        const r = await GPN.api('estore.download.signUrl', { orderId: b.dataset.oid, productId: b.dataset.pid });
        if (r.ok && r.data.url) window.open(r.data.url, '_blank', 'noopener');
        else toast(r.error || 'Download failed.', 'err');
      });
    });
  }

  window.GPN_MODULES = window.GPN_MODULES || {};
  window.GPN_MODULES['portal-parent'] = { render };
})();
