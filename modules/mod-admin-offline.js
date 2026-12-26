/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.5.20 — Wave 1 Offline
 * Upgrades: IST Date Picker Sync, Strict Marks Validation, Board 1 Sync &
 * Multi-Class / Batch Study Files)
 * Module: admin-offline (gpn-hub/modules/mod-admin-offline.js)
 *
 * UPDATES v2026.5.20:
 * - OBS-16: Auto-reloads Daily Attendance when calendar date picker changes;
 *   auto-syncs Month Label (e.g. Dec 2026) when Test Date is chosen via
 *   app-wide IST calendar date picker in Monthly 5-Tests modal.
 * - OBS-17: Real-time inline validation & hard save block in Offline Scores
 *   (both Roster rows and Quick 3-Value Bulk Paste) rejecting Obtained > Total,
 *   Obtained < 0, or Total <= 0.
 * - OBS-18: Sends normalized view/period payload to offline.badges.liveBoard
 *   aligned 1:1 with patch-3s.js.
 * - OBS-19: Replaces single Class dropdown in Study Files (R2) with flexible
 *   Multi-Class checkboxes (locked Nursery–Class 12) + Batch checkboxes
 *   (current + future batch students automatically see historical active files;
 *   Admin can choose Class-only, Batch-only, Both, or All Offline freely).
 * - Preserved 100% of v2026.5.19: Central R2_ICON_VER, 16 Gaming Achievement
 *   Badges registry sync, Batches 01-20, Slim 15-row Daily Attendance,
 *   Real %/Flat ₹ Legendary Reward Discounts, and Live Calendars.
 * ============================================================================ */

(function () {
  'use strict';

  const {
    esc, todayISTStr, classOptionsHtml, statusBadge, toast,
    openModal, closeModal, confirm: confirmDialog, imgWithFallback,
    sweepBrokenImages, loading, empty, skeletonRows
  } = GPN.ui;

  const DAYS_LIST = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const LOCKED_BATCH_SLOTS = Array.from({ length: 20 }, (_, i) => 'Batch ' + String(i + 1).padStart(2, '0'));
  const SCHEDULE_PUBLIC_URL = 'https://my.guidedpathnoida.in/schedule.html';
  const SCHEDULE_EMBED_URL = 'https://my.guidedpathnoida.in/schedule.html?embed=1';

  const LOCKED_CLASSES = Array.isArray(GPN.CLASSES) && GPN.CLASSES.length
    ? GPN.CLASSES
    : ['Nursery', 'LKG', 'UKG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'];

  const r2Core = (fn) => (typeof GPN.r2IconUrl === 'function' ? GPN.r2IconUrl(fn) : ('https://assets.guidedpathnoida.in/gpn/gpn-big-merge/' + fn + '?v=' + encodeURIComponent(GPN.R2_ICON_VER || GPN.VERSION || '2026.5.19')));
  const r2Badge = (fn) => (typeof GPN.r2BadgeUrl === 'function' ? GPN.r2BadgeUrl(fn) : ('https://assets.guidedpathnoida.in/gpn/app-badges/' + fn + '?v=' + encodeURIComponent(GPN.R2_ICON_VER || GPN.VERSION || '2026.5.19')));
  const r2Any = (u) => (typeof GPN.r2Url === 'function' ? GPN.r2Url(u) : String(u || ''));

  const ICONS = {
    batches: GPN.URLS.ICON_BATCHES || r2Core('icon-batches.png'),
    attendance: GPN.URLS.ICON_ATTENDANCE || r2Core('icon-attendance.png'),
    tests: GPN.URLS.ICON_MONTHLY_TESTS || r2Core('icon-monthly-tests.png'),
    badges: GPN.URLS.ICON_TOPPERS || r2Core('icon-toppers-leaderboard.png'),
    files: GPN.URLS.ICON_STUDY_FILES || r2Core('icon-study-files.png'),
    calendars: GPN.URLS.ICON_CLASS_SCHEDULES || r2Core('icon-class-schedules.png'),
    profile: GPN.URLS.ICON_PROFILE || r2Core('icon-profile.png'),
    facultyStar: GPN.URLS.BADGE_FACULTY_STAR || r2Badge('badge-faculty-star.png'),
    podium1: GPN.URLS.PODIUM_RANK_1 || r2Badge('podium-rank-1.png'),
    podium2: GPN.URLS.PODIUM_RANK_2 || r2Badge('podium-rank-2.png'),
    podium3: GPN.URLS.PODIUM_RANK_3 || r2Badge('podium-rank-3.png')
  };

  /* Bidirectional bridge between VPS snake_case keys (patch-3j / patch-3p) and Master Registry keys */
  const LEGACY_TO_MASTER_KEY = {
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

  const MASTER_TO_LEGACY_KEY = {};
  Object.keys(LEGACY_TO_MASTER_KEY).forEach((legacyKey) => {
    MASTER_TO_LEGACY_KEY[LEGACY_TO_MASTER_KEY[legacyKey]] = legacyKey;
  });

  function resolveMasterKey(input) {
    if (!input) return '';
    if (typeof input === 'string') {
      const low = input.trim().toLowerCase();
      if (LEGACY_TO_MASTER_KEY[low]) return LEGACY_TO_MASTER_KEY[low];
      const m = typeof GPN.getBadgeMeta === 'function' ? GPN.getBadgeMeta(input) : null;
      return m ? m.badge_key : input.trim().toUpperCase();
    }
    const rawK = String(input.badge_key || input.badgeKey || input.key || input.id || '').trim();
    const low = rawK.toLowerCase();
    if (LEGACY_TO_MASTER_KEY[low]) return LEGACY_TO_MASTER_KEY[low];
    const m = typeof GPN.getBadgeMeta === 'function' ? GPN.getBadgeMeta(input) : null;
    return m ? m.badge_key : rawK.toUpperCase();
  }

  function buildMasterCatalog(serverArr) {
    const mappedServer = (Array.isArray(serverArr) ? serverArr : []).map((item) => {
      const rawKey = String(item.badge_key || item.badgeKey || item.key || item.id || '').trim();
      const mk = resolveMasterKey(item);
      return Object.assign({}, item, {
        badge_key: mk || rawKey,
        server_badge_key: rawKey || MASTER_TO_LEGACY_KEY[mk] || mk
      });
    });

    if (typeof GPN.mergeBadgeCatalog === 'function') {
      return GPN.mergeBadgeCatalog(mappedServer, { includePodium: false, includeSpecial: true }).map((b) => {
        const srvObj = mappedServer.find((x) => x.badge_key === b.badge_key);
        const srvKey = (srvObj && srvObj.server_badge_key) || MASTER_TO_LEGACY_KEY[b.badge_key] || b.badge_key;
        return Object.assign({}, b, {
          server_badge_key: srvKey,
          icon_url: b.iconUrl || r2Badge(b.filename),
          description: b.meaning || b.criteria || '',
          reward_eligible: Boolean(b.couponEligible || b.tier === 'LEGENDARY')
        });
      });
    }
    return mappedServer;
  }

  function r2Ico(url, key, sizeCls, alt) {
    const cls = 'gpn-r2-ico ' + (sizeCls || 'gpn-r2-ico-sm');
    return imgWithFallback(url, key || 'logo', alt || '', cls);
  }

  /* Mirrors VPS regex: strips https://host/, http://host/, //host/,
     and bare files./download./assets.guidedpathnoida.in/ prefixes */
  function cleanR2Client(val) {
    return String(val || '')
      .trim()
      .replace(/^(?:(?:https?:)?\/\/[^/]+\/+|(?:files|download|assets)\.guidedpathnoida\.in\/+)/i, '')
      .replace(/^\/+/, '');
  }

  function format12h(hhmm) {
    const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return hhmm || '';
    let h = parseInt(m[1], 10);
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return h + ':' + m[2] + ' ' + ampm;
  }

  function isOfflineEligibleMode(mode) {
    const u = String(mode || '').trim().toUpperCase();
    return u === 'OFFLINE' || u === 'BOTH';
  }

  function tierClass(tier) {
    const t = String(tier || 'RARE').toUpperCase();
    if (t === 'LEGENDARY') return 'tier-legendary';
    if (t === 'MYTHIC') return 'tier-mythic';
    if (t === 'FACULTY' || t === 'SPECIAL') return 'tier-faculty';
    return 'tier-rare';
  }

  function podiumIconUrl(rank, podiumMap) {
    const r = Number(rank);
    if (podiumMap && podiumMap[r]) return r2Any(podiumMap[r]);
    if (r === 1) return ICONS.podium1;
    if (r === 2) return ICONS.podium2;
    if (r === 3) return ICONS.podium3;
    return '';
  }

  function buildGoogleSubscribeUrl(calIdOrEmail) {
    const raw = String(calIdOrEmail || '').trim();
    if (!raw || /^https?:\/\//i.test(raw)) return '';
    return 'https://calendar.google.com/calendar/u/0/r?cid=' + encodeURIComponent(raw);
  }

  function buildGoogleIcsUrl(cal) {
    if (cal && cal.icsUrl) return cal.icsUrl;
    if (cal && cal.ICS_URL && /^https?:\/\//i.test(cal.ICS_URL)) return cal.ICS_URL;
    const raw = String((cal && (cal.Calendar_Email_Or_ID || cal.calendar_email_or_id)) || '').trim();
    if (!raw) return '';
    if (/^https?:\/\//i.test(raw)) return raw;
    return 'https://calendar.google.com/calendar/ical/' + encodeURIComponent(raw) + '/public/basic.ics';
  }

  function parseArrayField(val) {
    if (!val) return [];
    if (Array.isArray(val)) return val.map((x) => String(x || '').trim()).filter(Boolean);
    const s = String(val).trim();
    if (!s) return [];
    if (s.startsWith('[')) {
      try {
        const parsed = JSON.parse(s);
        if (Array.isArray(parsed)) return parsed.map((x) => String(x || '').trim()).filter(Boolean);
      } catch (e) {}
    }
    return s.split(',').map((x) => x.trim()).filter((x) => x && !/^ALL(\s|$)/i.test(x));
  }

  function deriveMonthLabelFromIst(dateStr) {
    const m = String(dateStr || '').trim().match(/^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/);
    if (!m) return '';
    const mon = m[2].charAt(0).toUpperCase() + m[2].slice(1).toLowerCase();
    return mon + ' ' + m[3];
  }

  async function copyText(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
      toast(successMsg || 'Copied to clipboard.', 'ok');
      return true;
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        toast(successMsg || 'Copied to clipboard.', 'ok');
        return true;
      } catch {
        toast(text, 'info');
        return false;
      }
    }
  }

  async function loadSharedLookups() {
    const [admRes, batRes] = await Promise.all([
      GPN.api('master.admins.list'),
      GPN.api('offline.batches.list', { status: 'ALL' })
    ]);
    const admins = ((admRes.ok && admRes.data && admRes.data.admins) || [])
      .filter((a) => String(a.Admin_Status || a.status || '').toUpperCase() === 'ACTIVE');
    const batches = (batRes.ok && batRes.data && batRes.data.batches) || [];
    return { admins, batches };
  }

  async function loadActiveOfflineStudents() {
    const r = await GPN.api('master.students.list', { status: 'ACTIVE' });
    const list = (r.ok && r.data && r.data.students) || [];
    return list.filter((s) => isOfflineEligibleMode(s.Mode || s.mode));
  }

  /* ==========================================================================
   * MODULE ENTRY POINT
   * ========================================================================== */
  async function render(container, user) {
    const isAdmin = Boolean(user && (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN'));
    const isStaff = Boolean(isAdmin || (user && user.role === 'TEACHER'));
    let activeTab = 'batches';

    container.innerHTML =
      '<div class="gpn-tabs">' +
        '<button type="button" class="gpn-tab-btn active" data-tab="batches">' + r2Ico(ICONS.batches, 'icon-batches', 'gpn-r2-ico-sm') + '<span>Batches &amp; Roster</span></button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="attendance">' + r2Ico(ICONS.attendance, 'icon-attendance', 'gpn-r2-ico-sm') + '<span>Attendance &amp; Leaves</span></button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="tests">' + r2Ico(ICONS.tests, 'icon-monthly-tests', 'gpn-r2-ico-sm') + '<span>Monthly 5-Tests</span></button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="badges">' + r2Ico(ICONS.badges, 'icon-toppers-leaderboard', 'gpn-r2-ico-sm') + '<span>Badges &amp; Board 1</span></button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="files">' + r2Ico(ICONS.files, 'icon-study-files', 'gpn-r2-ico-sm') + '<span>Study Files (R2)</span></button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="calendars">' + r2Ico(ICONS.calendars, 'icon-class-schedules', 'gpn-r2-ico-sm') + '<span>Live Calendars</span></button>' +
      '</div>' +
      '<div id="offBody">' + skeletonRows(4) + '</div>';

    sweepBrokenImages(container);
    const bodyEl = container.querySelector('#offBody');

    container.querySelectorAll('.gpn-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        container.querySelectorAll('.gpn-tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        loadTab();
      });
    });

    function loadTab() {
      if (activeTab === 'batches') return renderBatchesTab(bodyEl, isAdmin, isStaff);
      if (activeTab === 'attendance') return renderAttendanceTab(bodyEl, isAdmin);
      if (activeTab === 'tests') return renderOfflineTestsTab(bodyEl, isAdmin);
      if (activeTab === 'badges') return renderBadgesAndBoardTab(bodyEl, isAdmin, isStaff);
      if (activeTab === 'files') return renderStudyFilesTab(bodyEl, isAdmin);
      if (activeTab === 'calendars') return renderCalendarsTab(bodyEl, isAdmin);
    }

    loadTab();
  }

  /* ==========================================================================
   * TAB 1: BATCHES & ROSTER (SLEEK FULL-WIDTH ROWS + TAP-TO-OPEN ACTION POPUP)
   * ========================================================================== */
  async function renderBatchesTab(el, isAdmin, isStaff) {
    el.innerHTML = skeletonRows(4);
    const { admins, batches } = await loadSharedLookups();
    const tMap = {};
    admins.forEach((a) => { tMap[a.Admin_ID] = a.Display_Name; });
    const usedSlots = new Set(batches.map((b) => String(b.Batch_Name || '').trim()));
    const activeCount = batches.filter((b) => String(b.Status).toUpperCase() === 'ACTIVE').length;

    el.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + r2Ico(ICONS.batches, 'icon-batches', 'gpn-r2-ico-md') + '<span>Offline Batches (' + batches.length + ' / 20)</span></h3>' +
          '<div class="gpn-flex">' +
            (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnQuickSwitch">Quick Switch</button>' : '') +
            (isStaff ? '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnNewBatch">+ Add Batch</button>' : '') +
          '</div>' +
        '</div>' +
        '<div class="gpn-strip-bar">' +
          '<span>Active: <strong>' + activeCount + '</strong> &middot; Archived: <strong>' + (batches.length - activeCount) + '</strong> &middot; Tap any batch row for actions</span>' +
          '<div class="gpn-strip-bar-right">' +
            '<select class="gpn-select" id="fBatSt" style="min-height:34px;padding:4px 8px;width:auto;min-width:112px;font-size:0.82rem">' +
              '<option value="ACTIVE">Active</option>' +
              '<option value="ARCHIVED">Archived</option>' +
              '<option value="ALL">All Status</option>' +
            '</select>' +
            '<select class="gpn-select" id="fBatCls" style="min-height:34px;padding:4px 8px;width:auto;min-width:120px;font-size:0.82rem">' + classOptionsHtml('ALL', { includeAll: true }) + '</select>' +
          '</div>' +
        '</div>' +
        '<div id="batRowsWrap"></div>' +
      '</div>';

    sweepBrokenImages(el);

    function drawRows() {
      const stF = el.querySelector('#fBatSt').value;
      const clsF = el.querySelector('#fBatCls').value;
      const list = batches.filter((b) => {
        if (stF !== 'ALL' && String(b.Status).toUpperCase() !== stF) return false;
        if (clsF !== 'ALL' && String(b.Class) !== clsF) return false;
        return true;
      });
      const wrap = el.querySelector('#batRowsWrap');
      if (!list.length) {
        wrap.innerHTML = empty('No offline batches match your filter.');
        return;
      }

      wrap.innerHTML =
        '<div class="gpn-row-list">' +
        list.map((b) => {
          const isArch = String(b.Status).toUpperCase() !== 'ACTIVE';
          const teacherLabel = tMap[b.Teacher_ID] || b.Teacher_Name || b.Teacher_ID || 'Unassigned';
          return (
            '<div class="gpn-row is-clickable ' + (isArch ? 'is-muted' : 'is-cyan') + '" data-bid="' + esc(b.Batch_ID) + '" role="button" tabindex="0">' +
              '<div class="gpn-row-main">' +
                '<div class="gpn-row-body">' +
                  '<div class="gpn-row-head">' +
                    '<span class="gpn-row-id">' + esc(b.Batch_ID) + '</span>' +
                    '<span class="gpn-row-title">' + esc(b.Batch_Name) + '</span>' +
                    statusBadge(b.Status) +
                  '</div>' +
                  (b.Tagline
                    ? '<div class="gpn-row-sub">' + esc(b.Tagline) + '</div>'
                    : '<div class="gpn-row-sub" style="color:var(--gpn-amber-bright)">No tagline set — tap to edit</div>') +
                  '<div class="gpn-row-meta">' +
                    '<span>' + esc(b.Class) + '</span><span class="gpn-row-dot">&middot;</span>' +
                    '<span>' + esc(b.Subject || 'All Subjects') + '</span><span class="gpn-row-dot">&middot;</span>' +
                    '<span>' + esc(teacherLabel) + '</span><span class="gpn-row-dot">&middot;</span>' +
                    '<span>' + esc(b.Days_Schedule || '-') + (b.Timing ? ' (' + esc(b.Timing) + ')' : '') + '</span>' +
                  '</div>' +
                '</div>' +
                '<div class="gpn-row-right">' +
                  '<span class="gpn-badge gpn-badge-info">' + esc(b.Student_Count || 0) + ' Stu</span>' +
                  '<span class="gpn-row-chev" aria-hidden="true">&rsaquo;</span>' +
                '</div>' +
              '</div>' +
            '</div>'
          );
        }).join('') +
        '</div>';

      wrap.querySelectorAll('.gpn-row[data-bid]').forEach((row) => {
        const trigger = () => {
          const b = batches.find((x) => x.Batch_ID === row.dataset.bid);
          if (b) openBatchActionsPopup(b, tMap, admins, usedSlots, isAdmin, isStaff, () => renderBatchesTab(el, isAdmin, isStaff));
        };
        row.addEventListener('click', trigger);
        row.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); trigger(); } });
      });
    }

    el.querySelector('#fBatSt').addEventListener('change', drawRows);
    el.querySelector('#fBatCls').addEventListener('change', drawRows);
    const newBtn = el.querySelector('#btnNewBatch');
    if (newBtn) {
      newBtn.addEventListener('click', () => {
        if (usedSlots.size >= LOCKED_BATCH_SLOTS.length) {
          toast('All 20 batch slots (Batch 01 - Batch 20) are configured. Edit or archive an existing slot.', 'warn');
          return;
        }
        openBatchModal(null, admins, usedSlots, () => renderBatchesTab(el, isAdmin, isStaff));
      });
    }
    const swBtn = el.querySelector('#btnQuickSwitch');
    if (swBtn) swBtn.addEventListener('click', () => openQuickSwitchModal(batches, () => renderBatchesTab(el, isAdmin, isStaff)));
    drawRows();
  }

  function openBatchActionsPopup(b, tMap, admins, usedSlots, isAdmin, isStaff, onChanged) {
    const isArch = String(b.Status).toUpperCase() !== 'ACTIVE';
    const teacherLabel = tMap[b.Teacher_ID] || b.Teacher_Name || b.Teacher_ID || 'Unassigned';
    const html =
      '<div class="gpn-act-summary">' +
        '<div class="gpn-row-head">' +
          '<span class="gpn-row-id">' + esc(b.Batch_ID) + '</span>' +
          '<span class="gpn-row-title">' + esc(b.Batch_Name) + '</span>' +
          statusBadge(b.Status) +
        '</div>' +
        (b.Tagline ? '<div class="gpn-row-sub">' + esc(b.Tagline) + '</div>' : '') +
        '<div class="gpn-row-meta">' +
          '<span>' + esc(b.Class) + '</span><span class="gpn-row-dot">&middot;</span>' +
          '<span>' + esc(b.Subject || 'All Subjects') + '</span><span class="gpn-row-dot">&middot;</span>' +
          '<span>' + esc(teacherLabel) + '</span><span class="gpn-row-dot">&middot;</span>' +
          '<span>' + esc(b.Student_Count || 0) + ' Students</span>' +
        '</div>' +
        '<div class="gpn-row-meta">' + esc(b.Days_Schedule || '-') + (b.Timing ? ' &middot; ' + esc(b.Timing) : '') + '</div>' +
        (b.Description ? '<div class="gpn-muted gpn-mt-sm" style="font-size:0.78rem">' + esc(b.Description) + '</div>' : '') +
      '</div>' +
      '<div class="gpn-act-grid">' +
        '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="actBatRoster">View Roster</button>' +
        (isAdmin && !isArch ? '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="actBatAssign">Bulk Assign</button>' : '') +
        (isStaff ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="actBatEdit">Edit Batch</button>' : '') +
        (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-warn gpn-btn-sm" id="actBatToggle">' + (isArch ? 'Restore Active' : 'Archive Batch') + '</button>' : '') +
        (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm gpn-act-full" id="actBatDel">Delete Batch Slot</button>' : '') +
      '</div>';

    openModal(b.Batch_Name + ' Actions', html, { size: 'sm', centeredZoom: true });

    document.getElementById('actBatRoster').addEventListener('click', () => {
      openBatchRosterModal(b, isAdmin, onChanged);
    });
    const assignBtn = document.getElementById('actBatAssign');
    if (assignBtn) assignBtn.addEventListener('click', () => openBulkAssignModal(b, onChanged));
    const editBtn = document.getElementById('actBatEdit');
    if (editBtn) editBtn.addEventListener('click', () => openBatchModal(b, admins, usedSlots, onChanged));
    const togBtn = document.getElementById('actBatToggle');
    if (togBtn) {
      togBtn.addEventListener('click', async () => {
        const nextSt = isArch ? 'ACTIVE' : 'ARCHIVED';
        togBtn.disabled = true;
        const r = await GPN.api('offline.batches.update', { batchId: b.Batch_ID, patch: { Status: nextSt } });
        togBtn.disabled = false;
        if (r.ok) {
          closeModal(true);
          toast(b.Batch_Name + ' set to ' + nextSt + ' (student profiles & fees untouched).', 'ok');
          if (onChanged) onChanged();
        } else {
          toast(r.error || 'Update failed.', 'err');
        }
      });
    }
    const delBtn = document.getElementById('actBatDel');
    if (delBtn) {
      delBtn.addEventListener('click', async () => {
        const ok = await confirmDialog(
          'Delete ' + b.Batch_Name + '?',
          'Removes this batch slot and unlinks students from it. Student profiles, GPN Center Fees, and test scores stay completely safe.',
          { requireText: 'DELETE', danger: true }
        );
        if (!ok) return;
        const r = await GPN.api('offline.batches.delete', { batchId: b.Batch_ID });
        if (r.ok) {
          closeModal(true);
          toast('Batch deleted.', 'ok');
          if (onChanged) onChanged();
        } else {
          toast(r.error || 'Delete failed.', 'err');
        }
      });
    }
  }

  function openBatchModal(batch, admins, usedSlots, onSaved) {
    const isEdit = Boolean(batch);
    const b = batch || {};
    const curDays = String(b.Days_Schedule || 'Mon, Wed, Fri').split(',').map((x) => x.trim().toLowerCase());
    const defaultSlot = isEdit
      ? b.Batch_Name
      : (LOCKED_BATCH_SLOTS.find((slot) => !usedSlots.has(slot)) || 'Batch 01');

    const slotOptionsHtml = LOCKED_BATCH_SLOTS.map((slot) => {
      const takenByOther = usedSlots.has(slot) && slot !== b.Batch_Name;
      return '<option value="' + esc(slot) + '"' +
        (slot === defaultSlot ? ' selected' : '') +
        (takenByOther ? ' disabled' : '') + '>' +
        esc(slot) + (takenByOther ? ' (In Use)' : '') +
        '</option>';
    }).join('');

    openModal(
      isEdit ? 'Edit ' + b.Batch_Name + ' (' + b.Batch_ID + ')' : 'Configure Batch Slot (Batch 01 - Batch 20)',
      '<form id="frmBat">' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label>Batch Slot (Locked) *</label><select class="gpn-select" id="btName" required>' + slotOptionsHtml + '</select></div>' +
          '<div class="gpn-field"><label>Class (Locked) *</label><select class="gpn-select" id="btClass" required>' + classOptionsHtml(b.Class || 'Class 10') + '</select></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm">' +
          '<label>Bright Batch Tagline (Student Identifier) *</label>' +
          '<input class="gpn-input" id="btTagline" maxlength="90" value="' + esc(b.Tagline || '') + '" placeholder="e.g. Class 10 CBSE Maths & Science — Evening Foundation" required>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Subject</label><input class="gpn-input" id="btSub" value="' + esc(b.Subject || 'All Subjects') + '"></div>' +
          '<div class="gpn-field"><label>Faculty *</label><select class="gpn-select" id="btTeacher">' +
            admins.map((a) => '<option value="' + esc(a.Admin_ID) + '"' + ((b.Teacher_ID || 'T0001') === a.Admin_ID ? ' selected' : '') + '>' + esc(a.Display_Name) + ' (' + esc(a.Admin_ID) + ')</option>').join('') +
          '</select></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Class Days (Tap to Toggle)</label>' +
          '<div class="gpn-day-pills">' +
            DAYS_LIST.map((d) => {
              const checked = curDays.some((x) => x.startsWith(d.toLowerCase()));
              return '<label class="gpn-day-pill' + (checked ? ' checked' : '') + '"><input type="checkbox" class="btDayChk" value="' + d + '"' + (checked ? ' checked' : '') + '> ' + d + '</label>';
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Start Time (Optional Picker)</label><input class="gpn-input" type="time" id="btStartT" value="' + esc(b.Start_Time || '') + '"></div>' +
          '<div class="gpn-field"><label>End Time (Optional Picker)</label><input class="gpn-input" type="time" id="btEndT" value="' + esc(b.End_Time || '') + '"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Timing Display Label (Shown on Student Dashboard)</label><input class="gpn-input" id="btTiming" value="' + esc(b.Timing || '') + '" placeholder="e.g. 5:00 PM - 6:00 PM"></div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Internal Room / Syllabus Note (Optional)</label><textarea class="gpn-textarea" id="btDesc" rows="2" placeholder="Optional internal note">' + esc(b.Description || '') + '</textarea></div>' +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-btn-block gpn-mt" id="btnBtSave">' + (isEdit ? 'Save Batch Changes' : 'Create Batch Slot') + '</button>' +
      '</form>',
      { size: 'md' }
    );

    document.querySelectorAll('.btDayChk').forEach((chk) => {
      chk.addEventListener('change', () => {
        if (chk.parentElement) chk.parentElement.classList.toggle('checked', chk.checked);
      });
    });

    const syncTiming = () => {
      const s = document.getElementById('btStartT').value;
      const e = document.getElementById('btEndT').value;
      if (s && e) document.getElementById('btTiming').value = format12h(s) + ' - ' + format12h(e);
      else if (s) document.getElementById('btTiming').value = format12h(s);
    };
    document.getElementById('btStartT').addEventListener('change', syncTiming);
    document.getElementById('btEndT').addEventListener('change', syncTiming);

    document.getElementById('frmBat').addEventListener('submit', async (e) => {
      e.preventDefault();
      const days = Array.from(document.querySelectorAll('.btDayChk:checked')).map((c) => c.value);
      const data = {
        Batch_Name: document.getElementById('btName').value,
        Tagline: document.getElementById('btTagline').value.trim(),
        Class: document.getElementById('btClass').value,
        Subject: document.getElementById('btSub').value.trim(),
        Teacher_ID: document.getElementById('btTeacher').value,
        Days_Schedule: days.length ? days : ['Mon', 'Wed', 'Fri'],
        Start_Time: document.getElementById('btStartT').value,
        End_Time: document.getElementById('btEndT').value,
        Timing: document.getElementById('btTiming').value.trim(),
        Description: document.getElementById('btDesc').value.trim()
      };
      const btn = document.getElementById('btnBtSave');
      btn.disabled = true;
      const r = isEdit
        ? await GPN.api('offline.batches.update', { batchId: b.Batch_ID, patch: data })
        : await GPN.api('offline.batches.create', data);
      btn.disabled = false;
      if (r.ok) {
        closeModal(true);
        toast('Batch saved.', 'ok');
        if (onSaved) onSaved();
      } else {
        toast(r.error || 'Save failed.', 'err');
      }
    });
  }

  async function openQuickSwitchModal(batches, onChanged) {
    const activeBatches = batches.filter((b) => String(b.Status).toUpperCase() === 'ACTIVE');
    openModal('Quick Switch Student Batch', loading('Loading active offline students...'), { size: 'sm' });
    const allStu = await loadActiveOfflineStudents();
    const body = document.getElementById('gpnModalBody');
    if (!body) return;
    if (!allStu.length) {
      body.innerHTML = empty('No active OFFLINE / BOTH students found.');
      return;
    }

    body.innerHTML =
      '<form id="frmQuickSw">' +
        '<div class="gpn-field"><label>Select Student *</label>' +
          '<select class="gpn-select" id="qswSid" required>' +
            allStu.map((s) => '<option value="' + esc(s.Student_ID) + '">' + esc(s.Student_Name) + ' (' + esc(s.Student_ID) + ' &middot; ' + esc(s.Class) + (s.Batch_Name ? ' &middot; Now: ' + esc(s.Batch_Name) : '') + ')</option>').join('') +
          '</select>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Target Active Batch</label>' +
          '<select class="gpn-select" id="qswBid">' +
            '<option value="">-- Remove from All Batches --</option>' +
            activeBatches.map((b) => '<option value="' + esc(b.Batch_ID) + '">' + esc(b.Batch_Name) + (b.Tagline ? ' — ' + esc(b.Tagline) : '') + ' (' + esc(b.Class) + ')</option>').join('') +
          '</select>' +
        '</div>' +
        '<p class="gpn-muted" style="font-size:0.78rem;margin-top:6px">Replaces the student\'s current batch mapping immediately without altering GPN Center Fees, attendance history, or test scores.</p>' +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-btn-block gpn-mt" id="btnRunQsw">Switch Batch Now</button>' +
      '</form>';

    body.querySelector('#frmQuickSw').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = body.querySelector('#btnRunQsw');
      btn.disabled = true;
      const r = await GPN.api('offline.batches.switchStudent', {
        studentId: body.querySelector('#qswSid').value,
        batchId: body.querySelector('#qswBid').value
      });
      btn.disabled = false;
      if (r.ok) {
        toast(r.data.batchName ? 'Switched to ' + r.data.batchName : 'Removed from batch.', 'ok');
        closeModal(true);
        if (onChanged) onChanged();
      } else {
        toast(r.error || 'Switch failed.', 'err');
      }
    });
  }

  async function openBatchRosterModal(batch, isAdmin, onChanged) {
    openModal('Batch Roster — ' + batch.Batch_Name, loading('Loading batch roster...'), { size: 'md' });
    const r = await GPN.api('offline.batches.roster', { batchId: batch.Batch_ID });
    const body = document.getElementById('gpnModalBody');
    if (!body) return;
    if (!r.ok) {
      body.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>';
      return;
    }
    const roster = (r.data && r.data.roster) || [];
    if (!roster.length) {
      body.innerHTML = empty('No active students assigned to this batch yet.');
      return;
    }

    body.innerHTML =
      '<div class="gpn-strip-bar">' +
        '<div><strong>' + roster.length + '</strong> student(s) in ' + esc(batch.Batch_Name) +
          (batch.Tagline ? '<div style="font-size:0.78rem;color:var(--gpn-muted)">' + esc(batch.Tagline) + '</div>' : '') +
        '</div>' +
        (isAdmin
          ? '<div class="gpn-strip-bar-right">' +
              '<label style="display:inline-flex;align-items:center;gap:5px;font-size:0.78rem;cursor:pointer"><input type="checkbox" id="rosAll"> All</label>' +
              '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs" id="btnRemBulk">Remove Selected</button>' +
            '</div>'
          : '') +
      '</div>' +
      '<div class="gpn-row-list">' +
        roster.map((s) =>
          '<label class="gpn-row is-cyan" style="display:block;cursor:' + (isAdmin ? 'pointer' : 'default') + '">' +
            '<div class="gpn-row-main">' +
              '<div class="gpn-row-left">' +
                (isAdmin ? '<input type="checkbox" class="rosChk" value="' + esc(s.Student_ID) + '" style="margin-top:3px">' : '') +
                '<div class="gpn-row-body">' +
                  '<div class="gpn-row-head">' +
                    '<span class="gpn-row-id">' + esc(s.Student_ID) + '</span>' +
                    '<span class="gpn-row-title">' + esc(s.Student_Name) + '</span>' +
                  '</div>' +
                  '<div class="gpn-row-meta">' +
                    '<span>' + esc(s.Class || '-') + '</span><span class="gpn-row-dot">&middot;</span>' +
                    '<span>Joined: ' + esc(s.Joined_On || '-') + '</span>' +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</label>'
        ).join('') +
      '</div>';

    if (isAdmin) {
      body.querySelector('#rosAll').addEventListener('change', (e) => {
        body.querySelectorAll('.rosChk').forEach((c) => { c.checked = e.target.checked; });
      });
      body.querySelector('#btnRemBulk').addEventListener('click', async () => {
        const ids = Array.from(body.querySelectorAll('.rosChk:checked')).map((c) => c.value);
        if (!ids.length) { toast('Select at least one student to remove.', 'warn'); return; }
        const rr = await GPN.api('offline.batches.bulkRemoveMembers', { batchId: batch.Batch_ID, studentIds: ids });
        if (rr.ok) {
          toast('Removed ' + rr.data.removedCount + ' student(s) from batch.', 'ok');
          closeModal(true);
          if (onChanged) onChanged();
        } else {
          toast(rr.error || 'Remove failed.', 'err');
        }
      });
    }
  }

  async function openBulkAssignModal(batch, onChanged) {
    openModal('Bulk Assign — ' + batch.Batch_Name, loading('Loading offline-eligible students...'), { size: 'md' });
    const allStu = await loadActiveOfflineStudents();
    const body = document.getElementById('gpnModalBody');
    if (!body) return;

    body.innerHTML =
      (batch.Tagline ? '<div class="gpn-row-sub gpn-mb">' + esc(batch.Tagline) + '</div>' : '') +
      '<div class="gpn-filter-bar gpn-mb">' +
        '<input class="gpn-input" id="baSearch" placeholder="Search name or ID...">' +
        '<select class="gpn-select" id="baClass">' + classOptionsHtml(batch.Class || 'ALL', { includeAll: true }) + '</select>' +
        '<label class="gpn-flex gpn-filter-full" style="font-size:0.8rem;cursor:pointer"><input type="checkbox" id="baReplace"> Replace student\'s existing batch</label>' +
      '</div>' +
      '<div id="baListWrap" style="max-height:320px;overflow-y:auto"></div>' +
      '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-block gpn-mt" id="btnRunBa">Assign Selected Students</button>';

    const chosen = new Set();
    function drawList() {
      const q = body.querySelector('#baSearch').value.toLowerCase().trim();
      const cls = body.querySelector('#baClass').value;
      const list = allStu.filter((s) => {
        if (cls !== 'ALL' && String(s.Class) !== cls) return false;
        if (q && !(s.Student_ID + ' ' + s.Student_Name).toLowerCase().includes(q)) return false;
        return true;
      });
      const wrap = body.querySelector('#baListWrap');
      if (!list.length) {
        wrap.innerHTML = empty('No matching OFFLINE / BOTH students.');
        return;
      }

      wrap.innerHTML =
        '<div class="gpn-row-list">' +
          list.map((s) =>
            '<label class="gpn-row is-cyan" style="display:block;cursor:pointer">' +
              '<div class="gpn-row-main">' +
                '<div class="gpn-row-left">' +
                  '<input type="checkbox" class="baChk" value="' + esc(s.Student_ID) + '"' + (chosen.has(s.Student_ID) ? ' checked' : '') + ' style="margin-top:3px">' +
                  '<div class="gpn-row-body">' +
                    '<div class="gpn-row-head">' +
                      '<span class="gpn-row-id">' + esc(s.Student_ID) + '</span>' +
                      '<span class="gpn-row-title">' + esc(s.Student_Name) + '</span>' +
                    '</div>' +
                    '<div class="gpn-row-meta">' +
                      '<span>' + esc(s.Class) + '</span><span class="gpn-row-dot">&middot;</span>' +
                      '<span>' + esc(s.Mode) + '</span><span class="gpn-row-dot">&middot;</span>' +
                      '<span>Current: ' + esc(s.Batch_Name || 'None') + '</span>' +
                    '</div>' +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</label>'
          ).join('') +
        '</div>';

      wrap.querySelectorAll('.baChk').forEach((c) => {
        c.addEventListener('change', () => {
          if (c.checked) chosen.add(c.value); else chosen.delete(c.value);
        });
      });
    }

    body.querySelector('#baSearch').addEventListener('input', drawList);
    body.querySelector('#baClass').addEventListener('change', drawList);
    drawList();

    body.querySelector('#btnRunBa').addEventListener('click', async () => {
      const ids = Array.from(chosen);
      if (!ids.length) { toast('Select at least one student.', 'warn'); return; }
      const btn = body.querySelector('#btnRunBa');
      btn.disabled = true;
      const ar = await GPN.api('offline.batches.assign', {
        batchId: batch.Batch_ID,
        studentIds: ids,
        replaceExisting: body.querySelector('#baReplace').checked
      });
      btn.disabled = false;
      if (ar.ok) {
        toast('Assigned ' + ar.data.assigned + ' student(s) (skipped ' + ar.data.skipped + ' duplicate).', 'ok');
        closeModal(true);
        if (onChanged) onChanged();
      } else {
        toast(ar.error || 'Assign failed.', 'err');
      }
    });
  }

  /* ==========================================================================
   * TAB 2: DAILY ATTENDANCE — ALL OFFLINE STUDENTS IN SLIM 15-ROW SCROLL WINDOW
   * + IST CALENDAR DATE PICKER + BATCH/CLASS/SEARCH FILTERS + LEAVE NOTICES
   * ========================================================================== */
  async function renderAttendanceTab(el, isAdmin) {
    el.innerHTML = skeletonRows(4);
    const [bRes, lvRes] = await Promise.all([
      GPN.api('offline.batches.list', { status: 'ACTIVE' }),
      GPN.api('offline.leaves.list', { status: 'ALL' })
    ]);
    const batches = (bRes.ok && bRes.data && bRes.data.batches) || [];
    const leaves = (lvRes.ok && lvRes.data && lvRes.data.leaves) || [];

    el.innerHTML =
      '<div class="gpn-card gpn-mb">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + r2Ico(ICONS.attendance, 'icon-attendance', 'gpn-r2-ico-md') + '<span>Daily Attendance Marker (IST)</span></h3>' +
          '<span class="gpn-badge gpn-badge-info">All Offline Default &middot; 15-Row Scroll</span>' +
        '</div>' +

        '<div class="gpn-filter-bar gpn-mb">' +
          '<select class="gpn-select" id="attBatch" aria-label="Filter by Batch">' +
            '<option value="ALL">All Offline Students (Whole Institute)</option>' +
            batches.map((b) => '<option value="' + esc(b.Batch_ID) + '">' + esc(b.Batch_Name) + (b.Tagline ? ' — ' + esc(b.Tagline) : '') + ' (' + esc(b.Class) + ')</option>').join('') +
          '</select>' +
          '<select class="gpn-select" id="attClass" aria-label="Filter by Class">' + classOptionsHtml('ALL', { includeAll: true, allLabel: 'All Classes' }) + '</select>' +
          '<input class="gpn-input" id="attDate" data-gpn-date="1" value="' + esc(todayISTStr()) + '" placeholder="dd-MMM-yyyy" aria-label="Attendance Date">' +
          '<input class="gpn-input" id="attSearch" placeholder="Quick filter name / ID..." aria-label="Search Students">' +
        '</div>' +

        '<div class="gpn-flex gpn-mb" style="justify-content:space-between;align-items:center">' +
          '<div class="gpn-flex">' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnLoadAtt">Reload Date</button>' +
            '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm" id="btnAttAllP">Mark Visible P</button>' +
          '</div>' +
          '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm" id="btnDelAtt">Delete Date Record</button>' +
        '</div>' +

        '<div id="attWorkWrap">' + loading('Loading all active offline students...') + '</div>' +
      '</div>' +

      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + r2Ico(ICONS.profile, 'icon-profile', 'gpn-r2-ico-md') + '<span>Student / Parent Leave Notices (' + leaves.length + ')</span></h3>' +
        '</div>' +
        (leaves.length
          ? '<div class="gpn-row-list">' +
            leaves.slice(0, 60).map((lv) => {
              const st = String(lv.Status || '').toUpperCase();
              const accent = st === 'PENDING' ? 'is-warn' : (st === 'ACKNOWLEDGED' || st === 'APPROVED' ? 'is-ok' : 'is-cyan');
              return (
                '<div class="gpn-row is-clickable ' + accent + '" data-lvid="' + esc(lv.Leave_ID) + '" role="button" tabindex="0">' +
                  '<div class="gpn-row-main">' +
                    '<div class="gpn-row-body">' +
                      '<div class="gpn-row-head">' +
                        '<span class="gpn-row-id">' + esc(lv.Leave_ID) + '</span>' +
                        '<span class="gpn-row-title">' + esc(lv.Student_Name) + '</span>' +
                        statusBadge(lv.Status) +
                      '</div>' +
                      '<div class="gpn-row-meta">' +
                        '<span>' + esc(lv.Student_ID) + '</span><span class="gpn-row-dot">&middot;</span>' +
                        '<span>' + esc(lv.Class || '-') + '</span><span class="gpn-row-dot">&middot;</span>' +
                        '<span>' + esc(lv.From_Date) + (lv.To_Date && lv.To_Date !== lv.From_Date ? ' to ' + esc(lv.To_Date) : '') + '</span>' +
                      '</div>' +
                      '<div class="gpn-muted gpn-mt-sm" style="font-size:0.8rem">' + esc(lv.Reason || '-') + '</div>' +
                    '</div>' +
                    '<div class="gpn-row-right"><span class="gpn-row-chev" aria-hidden="true">&rsaquo;</span></div>' +
                  '</div>' +
                '</div>'
              );
            }).join('') +
            '</div>'
          : empty('No leave requests submitted yet.')) +
      '</div>';

    sweepBrokenImages(el);
    if (typeof GPN.ui.initDatePickers === 'function') GPN.ui.initDatePickers(el);

    const batchSel = el.querySelector('#attBatch');
    const classSel = el.querySelector('#attClass');
    const dateInp = el.querySelector('#attDate');
    const searchInp = el.querySelector('#attSearch');
    const wrap = el.querySelector('#attWorkWrap');

    let loadedDate = todayISTStr();
    let loadedRows = [];
    let statesBySid = {};
    let totalInstitute = 0;
    let savedMarkedCount = 0;

    function rowStatusCls(st) {
      if (st === 'ABSENT') return 'is-absent';
      if (st === 'LATE') return 'is-late';
      if (st === 'LEAVE') return 'is-leave';
      return 'is-present';
    }

    function getVisibleRows() {
      const q = searchInp.value.toLowerCase().trim();
      if (!q) return loadedRows;
      return loadedRows.filter((r) => {
        const hay = (r.student_id + ' ' + r.full_name + ' ' + (r.class_name || '') + ' ' + (r.batch_name || '')).toLowerCase();
        return hay.includes(q);
      });
    }

    function updateAttSummaryCounters() {
      const visible = getVisibleRows();
      let p = 0; let a = 0; let l = 0; let v = 0;
      visible.forEach((r) => {
        const st = (statesBySid[r.student_id] && statesBySid[r.student_id].status) || 'PRESENT';
        if (st === 'ABSENT') a++;
        else if (st === 'LATE') l++;
        else if (st === 'LEAVE') v++;
        else p++;
      });
      const sumEl = wrap.querySelector('#attLiveCounts');
      if (sumEl) {
        sumEl.innerHTML =
          'Showing <strong>' + visible.length + '</strong>' +
          (totalInstitute > visible.length ? (' / ' + totalInstitute) : '') + ' student(s)' +
          ' &middot; <span style="color:#6EE7B7">P: ' + p + '</span>' +
          ' &middot; <span style="color:#FCA5A5">A: ' + a + '</span>' +
          ' &middot; <span style="color:#FDE68A">L: ' + l + '</span>' +
          ' &middot; <span style="color:#BAE6FD">V: ' + v + '</span>';
      }
      const saveBtn = wrap.querySelector('#btnSaveAtt');
      if (saveBtn) {
        saveBtn.textContent = 'Save Attendance (' + visible.length + ' Visible Student' + (visible.length === 1 ? '' : 's') + ' · ' + loadedDate + ')';
      }
    }

    function drawSlimAttendanceWindow() {
      const visible = getVisibleRows();
      if (!loadedRows.length) {
        wrap.innerHTML = empty('No active OFFLINE / BOTH students match this filter.');
        return;
      }

      wrap.innerHTML =
        (savedMarkedCount > 0
          ? '<div class="gpn-alert" style="margin-bottom:8px;padding:8px 12px;font-size:0.82rem">' +
              'Loaded existing saved attendance for <strong>' + esc(loadedDate) + '</strong> (' + savedMarkedCount + ' marked). Tap <strong>P / A / L / V</strong> on any row to adjust.' +
            '</div>'
          : '') +
        '<div class="gpn-strip-bar" style="margin-bottom:8px">' +
          '<span id="attLiveCounts"></span>' +
          '<span class="gpn-muted" style="font-size:0.74rem">P=Present &middot; A=Absent &middot; L=Late &middot; V=Leave</span>' +
        '</div>' +

        (visible.length
          ? '<div class="gpn-att-window" id="attScrollWindow" role="list" aria-label="Offline Students Attendance List">' +
            visible.map((r) => {
              const sid = r.student_id;
              const stObj = statesBySid[sid] || { status: 'PRESENT', remarks: '', batchId: r.batch_id || '' };
              const st = stObj.status;
              const subTxt = [r.class_name, r.batch_name].filter(Boolean).join(' · ');
              return (
                '<div class="gpn-att-row ' + rowStatusCls(st) + '" data-sid="' + esc(sid) + '" role="listitem">' +
                  '<div class="gpn-att-info">' +
                    '<span class="gpn-att-id">' + esc(sid) + '</span>' +
                    '<span class="gpn-att-name" title="' + esc(r.full_name) + '">' + esc(r.full_name) + '</span>' +
                    (subTxt ? '<span class="gpn-att-sub" title="' + esc(subTxt) + '">' + esc(subTxt) + '</span>' : '') +
                  '</div>' +
                  '<div class="gpn-att-btns">' +
                    '<button type="button" class="gpn-att-pill' + (st === 'PRESENT' ? ' active-P' : '') + '" data-st="PRESENT" title="Present">P</button>' +
                    '<button type="button" class="gpn-att-pill' + (st === 'ABSENT' ? ' active-A' : '') + '" data-st="ABSENT" title="Absent">A</button>' +
                    '<button type="button" class="gpn-att-pill' + (st === 'LATE' ? ' active-L' : '') + '" data-st="LATE" title="Late">L</button>' +
                    '<button type="button" class="gpn-att-pill' + (st === 'LEAVE' ? ' active-V' : '') + '" data-st="LEAVE" title="Leave">V</button>' +
                  '</div>' +
                '</div>'
              );
            }).join('') +
            '</div>' +
            '<div class="gpn-mt">' +
              '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-block" id="btnSaveAtt">Save Attendance</button>' +
            '</div>'
          : empty('No students match "' + searchInp.value.trim() + '".'));

      updateAttSummaryCounters();

      const win = wrap.querySelector('#attScrollWindow');
      if (win) {
        win.addEventListener('click', (ev) => {
          const pill = ev.target.closest('.gpn-att-pill[data-st]');
          if (!pill) return;
          const rowEl = pill.closest('.gpn-att-row[data-sid]');
          if (!rowEl) return;
          const sid = rowEl.dataset.sid;
          const nextSt = pill.dataset.st;
          if (!statesBySid[sid]) statesBySid[sid] = { status: 'PRESENT', remarks: '', batchId: '' };
          statesBySid[sid].status = nextSt;

          rowEl.classList.remove('is-present', 'is-absent', 'is-late', 'is-leave');
          rowEl.classList.add(rowStatusCls(nextSt));
          rowEl.querySelectorAll('.gpn-att-pill').forEach((b) => {
            b.classList.remove('active-P', 'active-A', 'active-L', 'active-V');
            if (b.dataset.st === nextSt) {
              const code = nextSt === 'PRESENT' ? 'P' : (nextSt === 'ABSENT' ? 'A' : (nextSt === 'LATE' ? 'L' : 'V'));
              b.classList.add('active-' + code);
            }
          });
          updateAttSummaryCounters();
        });
      }

      const saveBtn = wrap.querySelector('#btnSaveAtt');
      if (saveBtn) {
        saveBtn.addEventListener('click', async () => {
          const toSave = getVisibleRows();
          if (!toSave.length) { toast('No students to save.', 'warn'); return; }
          const records = toSave.map((r) => {
            const stObj = statesBySid[r.student_id] || { status: 'PRESENT', remarks: '', batchId: r.batch_id || '' };
            return {
              studentId: r.student_id,
              batchId: batchSel.value !== 'ALL' ? batchSel.value : (stObj.batchId || r.batch_id || ''),
              status: stObj.status,
              remarks: stObj.remarks || ''
            };
          });

          saveBtn.disabled = true;
          saveBtn.textContent = 'Saving Attendance (' + records.length + ')...';
          const r = await GPN.api('offline.attendance.bulkSaveAll', {
            date: loadedDate,
            batchId: batchSel.value || 'ALL',
            records: records
          });
          saveBtn.disabled = false;

          if (!r || !r.ok) {
            toast((r && r.error) || 'Could not save attendance.', 'err');
            updateAttSummaryCounters();
            return;
          }

          const pCnt = records.filter((x) => x.status === 'PRESENT').length;
          const aCnt = records.filter((x) => x.status === 'ABSENT').length;
          const oCnt = records.length - pCnt - aCnt;
          toast('Attendance saved for ' + records.length + ' student(s)!', 'ok');

          wrap.innerHTML =
            '<div class="gpn-alert gpn-alert-ok">' +
              '<strong>Attendance Saved for ' + esc((r.data && r.data.date) || loadedDate) + '</strong> — ' +
              'Present: <strong>' + pCnt + '</strong> &middot; Absent: <strong>' + aCnt + '</strong> &middot; Late/Leave: <strong>' + oCnt + '</strong>' +
              '<div class="gpn-flex gpn-mt-sm">' +
                '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnReEditAtt">Edit Attendance</button>' +
                '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm" id="btnPostDelAtt">Delete Saved Record</button>' +
              '</div>' +
            '</div>';
          wrap.querySelector('#btnReEditAtt').addEventListener('click', loadAttendanceRoster);
          wrap.querySelector('#btnPostDelAtt').addEventListener('click', () => deleteAtt(batchSel.value || 'ALL', loadedDate));
        });
      }
    }

    async function loadAttendanceRoster() {
      const bid = batchSel.value || 'ALL';
      const cls = classSel.value || 'ALL';
      const dt = dateInp.value.trim() || todayISTStr();
      loadedDate = dt;
      wrap.innerHTML = loading('Loading offline attendance roster for ' + dt + '...');

      const res = await GPN.api('offline.attendance.rosterAll', {
        date: dt,
        batchId: bid,
        className: cls
      });

      if (!res || !res.ok || !res.data) {
        wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc((res && res.error) || 'Could not load offline attendance roster.') + '</div>';
        return;
      }

      const d = res.data;
      loadedDate = d.date || dt;
      totalInstitute = Number(d.totalInstituteOffline ?? d.total ?? 0);
      savedMarkedCount = Number(d.markedCount || 0);
      loadedRows = Array.isArray(d.rows) ? d.rows : [];
      statesBySid = {};
      loadedRows.forEach((r) => {
        statesBySid[r.student_id] = {
          status: String(r.status || 'PRESENT').toUpperCase(),
          remarks: r.remarks || '',
          batchId: r.batch_id || ''
        };
      });

      drawSlimAttendanceWindow();
    }

    async function deleteAtt(bid, dt) {
      const scopeLbl = (!bid || bid === 'ALL') ? 'ALL offline students' : ('batch ' + bid);
      const ok = await confirmDialog(
        'Delete Attendance Record?',
        'Delete saved attendance entries for ' + scopeLbl + ' on ' + (dt || todayISTStr()) + '?',
        { danger: true, okText: 'Delete Record' }
      );
      if (!ok) return;
      const r = await GPN.api('offline.attendance.delete', { batchId: bid || 'ALL', date: dt || todayISTStr() });
      if (r.ok) {
        toast('Deleted ' + (r.data ? r.data.deleted : 0) + ' attendance row(s).', 'ok');
        loadAttendanceRoster();
      } else {
        toast(r.error || 'Delete failed.', 'err');
      }
    }

    batchSel.addEventListener('change', loadAttendanceRoster);
    classSel.addEventListener('change', loadAttendanceRoster);
    dateInp.addEventListener('change', loadAttendanceRoster);
    searchInp.addEventListener('input', drawSlimAttendanceWindow);
    el.querySelector('#btnLoadAtt').addEventListener('click', loadAttendanceRoster);
    el.querySelector('#btnAttAllP').addEventListener('click', () => {
      getVisibleRows().forEach((r) => {
        if (!statesBySid[r.student_id]) statesBySid[r.student_id] = { status: 'PRESENT', remarks: '', batchId: r.batch_id || '' };
        statesBySid[r.student_id].status = 'PRESENT';
      });
      drawSlimAttendanceWindow();
    });
    el.querySelector('#btnDelAtt').addEventListener('click', () => deleteAtt(batchSel.value || 'ALL', dateInp.value.trim() || todayISTStr()));

    loadAttendanceRoster();

    el.querySelectorAll('.gpn-row[data-lvid]').forEach((row) => {
      const openLv = () => {
        const lv = leaves.find((x) => x.Leave_ID === row.dataset.lvid);
        if (!lv) return;
        const isPend = String(lv.Status || '').toUpperCase() === 'PENDING';
        const html =
          '<div class="gpn-act-summary">' +
            '<div class="gpn-row-head">' +
              '<span class="gpn-row-id">' + esc(lv.Leave_ID) + '</span>' +
              '<span class="gpn-row-title">' + esc(lv.Student_Name) + '</span>' +
              statusBadge(lv.Status) +
            '</div>' +
            '<div class="gpn-row-meta">' + esc(lv.Student_ID) + ' &middot; ' + esc(lv.Class || '-') + ' &middot; ' + esc(lv.From_Date) + (lv.To_Date && lv.To_Date !== lv.From_Date ? ' to ' + esc(lv.To_Date) : '') + '</div>' +
            '<div class="gpn-mt-sm" style="font-size:0.86rem">' + esc(lv.Reason || '-') + '</div>' +
          '</div>' +
          '<div class="gpn-act-grid">' +
            (isPend ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm' + (!isAdmin ? ' gpn-act-full' : '') + '" id="actAckLv">Acknowledge Leave</button>' : '') +
            (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm' + (!isPend ? ' gpn-act-full' : '') + '" id="actDelLv">Delete Leave</button>' : '') +
          '</div>';
        openModal('Leave Notice — ' + lv.Leave_ID, html, { size: 'sm', centeredZoom: true });
        const ackBtn = document.getElementById('actAckLv');
        if (ackBtn) {
          ackBtn.addEventListener('click', async () => {
            const r = await GPN.api('offline.leaves.acknowledge', { leaveId: lv.Leave_ID });
            if (r.ok) { closeModal(true); toast('Leave acknowledged.', 'ok'); renderAttendanceTab(el, isAdmin); }
            else toast(r.error || 'Failed.', 'err');
          });
        }
        const delBtn = document.getElementById('actDelLv');
        if (delBtn) {
          delBtn.addEventListener('click', async () => {
            const ok = await confirmDialog('Delete Leave Request?', 'Delete ' + lv.Leave_ID + '?', { danger: true });
            if (!ok) return;
            const r = await GPN.api('offline.leaves.delete', { leaveId: lv.Leave_ID });
            if (r.ok) { closeModal(true); toast('Leave deleted.', 'ok'); renderAttendanceTab(el, isAdmin); }
            else toast(r.error || 'Delete failed.', 'err');
          });
        }
      };
      row.addEventListener('click', openLv);
      row.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLv(); } });
    });
  }

  /* ==========================================================================
   * TAB 3: OFFLINE MONTHLY 5-TEST ENGINE (DATE PICKER + STRICT MARKS VALIDATION)
   * ========================================================================== */
  async function renderOfflineTestsTab(el, isAdmin) {
    el.innerHTML = skeletonRows(4);
    const [bRes, tRes] = await Promise.all([
      GPN.api('offline.batches.list', { status: 'ACTIVE' }),
      GPN.api('offline.tests.list', {})
    ]);
    const batches = (bRes.ok && bRes.data && bRes.data.batches) || [];
    const tests = (tRes.ok && tRes.data && tRes.data.tests) || [];
    const bMap = {};
    batches.forEach((b) => { bMap[b.Batch_ID] = b.Batch_Name + (b.Tagline ? ' — ' + b.Tagline : ''); });

    el.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + r2Ico(ICONS.tests, 'icon-monthly-tests', 'gpn-r2-ico-md') + '<span>Offline Monthly 5-Test Engine (' + tests.length + ')</span></h3>' +
          '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnNewOffTest">+ Create Test Slot</button>' +
        '</div>' +
        '<div class="gpn-strip-bar">' +
          '<span>4 Minor Tests (Slots 1-4) + 1 Major Test (Slot 5) &middot; Tap any test row for scores or actions</span>' +
        '</div>' +
        (tests.length
          ? '<div class="gpn-row-list">' +
            tests.map((t) => {
              const isMajor = String(t.Test_Type || '').toUpperCase() === 'MAJOR';
              const isSkip = String(t.Status || '').toUpperCase() === 'CARRIED_FORWARD';
              const accent = isSkip ? 'is-muted' : (isMajor ? 'is-gold' : 'is-cyan');
              return (
                '<div class="gpn-row is-clickable ' + accent + '" data-tid="' + esc(t.Test_ID) + '" role="button" tabindex="0">' +
                  '<div class="gpn-row-main">' +
                    '<div class="gpn-row-body">' +
                      '<div class="gpn-row-head">' +
                        '<span class="gpn-row-id">' + esc(t.Test_ID) + '</span>' +
                        '<span class="gpn-row-title">' + esc(t.Title) + '</span>' +
                        '<span class="gpn-badge ' + (isMajor ? 'gpn-badge-gold' : 'gpn-badge-info') + '">' + esc(t.Test_Type || 'MINOR') + '</span>' +
                        (isSkip ? statusBadge(t.Status) : '') +
                      '</div>' +
                      '<div class="gpn-row-meta">' +
                        '<span>' + esc(t.Class) + '</span><span class="gpn-row-dot">&middot;</span>' +
                        '<span>' + esc(t.Subject || 'All') + '</span><span class="gpn-row-dot">&middot;</span>' +
                        '<span>' + esc(t.Month_Label) + ' (Slot ' + esc(t.Slot_Number) + ')</span><span class="gpn-row-dot">&middot;</span>' +
                        '<span>' + esc(t.Test_Date) + '</span><span class="gpn-row-dot">&middot;</span>' +
                        '<span>Max ' + esc(t.Max_Marks) + '</span><span class="gpn-row-dot">&middot;</span>' +
                        '<span>' + esc(bMap[t.Batch_ID] || t.Batch_Name || t.Batch_ID || 'Class-Wide') + '</span>' +
                      '</div>' +
                    '</div>' +
                    '<div class="gpn-row-right">' +
                      '<span class="gpn-badge gpn-badge-ok">' + esc(t.Score_Count || 0) + ' Scores</span>' +
                      '<span class="gpn-row-chev" aria-hidden="true">&rsaquo;</span>' +
                    '</div>' +
                  '</div>' +
                '</div>'
              );
            }).join('') +
            '</div>'
          : empty('No offline monthly test slots created yet.')) +
      '</div>';

    sweepBrokenImages(el);

    el.querySelector('#btnNewOffTest').addEventListener('click', () => openOfflineTestModal(null, batches, () => renderOfflineTestsTab(el, isAdmin)));

    el.querySelectorAll('.gpn-row[data-tid]').forEach((row) => {
      const openAct = () => {
        const t = tests.find((x) => x.Test_ID === row.dataset.tid);
        if (!t) return;
        const isSkip = String(t.Status || '').toUpperCase() === 'CARRIED_FORWARD';
        const html =
          '<div class="gpn-act-summary ' + (String(t.Test_Type).toUpperCase() === 'MAJOR' ? 'is-gold' : '') + '">' +
            '<div class="gpn-row-head">' +
              '<span class="gpn-row-id">' + esc(t.Test_ID) + '</span>' +
              '<span class="gpn-row-title">' + esc(t.Title) + '</span>' +
              statusBadge(t.Status) +
            '</div>' +
            '<div class="gpn-row-meta">' +
              esc(t.Class) + ' &middot; ' + esc(t.Subject || 'All') + ' &middot; ' + esc(t.Month_Label) + ' (Slot ' + esc(t.Slot_Number) + ') &middot; Max ' + esc(t.Max_Marks) + ' &middot; ' + esc(t.Score_Count || 0) + ' Scores' +
            '</div>' +
          '</div>' +
          '<div class="gpn-act-grid">' +
            '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm gpn-act-full" id="actTestScores">Enter / Edit Scores</button>' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="actTestEdit">Edit Slot</button>' +
            '<button type="button" class="gpn-btn ' + (isSkip ? 'gpn-btn-ok' : 'gpn-btn-warn') + ' gpn-btn-sm" id="actTestToggle">' + (isSkip ? 'Restore Active' : 'Skip / Carry Fwd') + '</button>' +
            (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm gpn-act-full" id="actTestDel">Delete Test Slot &amp; Scores</button>' : '') +
          '</div>';
        openModal('Test Slot — ' + t.Test_ID, html, { size: 'sm', centeredZoom: true });

        document.getElementById('actTestScores').addEventListener('click', () => openOfflineScoresModal(t, () => renderOfflineTestsTab(el, isAdmin)));
        document.getElementById('actTestEdit').addEventListener('click', () => openOfflineTestModal(t, batches, () => renderOfflineTestsTab(el, isAdmin)));
        document.getElementById('actTestToggle').addEventListener('click', async () => {
          const next = isSkip ? 'ACTIVE' : 'CARRIED_FORWARD';
          const r = await GPN.api('offline.tests.update', { testId: t.Test_ID, patch: { Status: next } });
          if (r.ok) { closeModal(true); toast('Slot updated to ' + next + '.', 'ok'); renderOfflineTestsTab(el, isAdmin); }
          else toast(r.error || 'Failed.', 'err');
        });
        const delBtn = document.getElementById('actTestDel');
        if (delBtn) {
          delBtn.addEventListener('click', async () => {
            const ok = await confirmDialog('Delete Offline Test Slot?', 'Deletes test ' + t.Test_ID + ' AND all its saved scores, then refreshes Board 1 leaderboard.', { requireText: 'DELETE', danger: true });
            if (!ok) return;
            const r = await GPN.api('offline.tests.delete', { testId: t.Test_ID });
            if (r.ok) { closeModal(true); toast('Deleted test slot & ' + r.data.deletedScores + ' score(s).', 'ok'); renderOfflineTestsTab(el, isAdmin); }
            else toast(r.error || 'Delete failed.', 'err');
          });
        }
      };
      row.addEventListener('click', openAct);
      row.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openAct(); } });
    });
  }

  function openOfflineTestModal(test, batches, onSaved) {
    const isEdit = Boolean(test);
    const t = test || {};
    const curMonth = todayISTStr().slice(3).replace('-', ' ');
    openModal(
      isEdit ? 'Edit Offline Test — ' + t.Test_ID : 'Create Offline Monthly Test Slot',
      '<form id="frmOffT">' +
        '<div class="gpn-field"><label>Test Title *</label><input class="gpn-input" id="otTitle" value="' + esc(t.Title || '') + '" placeholder="e.g. Dec Minor Test 1 — Quadratic Equations" required></div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Class (Locked) *</label><select class="gpn-select" id="otCls">' + classOptionsHtml(t.Class || 'Class 10') + '</select></div>' +
          '<div class="gpn-field"><label>Batch (Optional)</label><select class="gpn-select" id="otBat"><option value="">-- Class-Wide --</option>' +
            batches.map((b) => '<option value="' + esc(b.Batch_ID) + '"' + (t.Batch_ID === b.Batch_ID ? ' selected' : '') + '>' + esc(b.Batch_Name) + (b.Tagline ? ' — ' + esc(b.Tagline) : '') + ' (' + esc(b.Class) + ')</option>').join('') +
          '</select></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Slot Number (1-4 Minor, 5 Major)</label><select class="gpn-select" id="otSlot">' +
            [1, 2, 3, 4, 5].map((n) => '<option value="' + n + '"' + (Number(t.Slot_Number || 1) === n ? ' selected' : '') + '>Slot ' + n + (n === 5 ? ' (Major)' : ' (Minor)') + '</option>').join('') +
          '</select></div>' +
          '<div class="gpn-field"><label>Test Type</label><select class="gpn-select" id="otType">' +
            '<option value="MINOR"' + ((t.Test_Type || 'MINOR') === 'MINOR' ? ' selected' : '') + '>MINOR</option>' +
            '<option value="MAJOR"' + (t.Test_Type === 'MAJOR' ? ' selected' : '') + '>MAJOR</option>' +
          '</select></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Subject</label><input class="gpn-input" id="otSub" value="' + esc(t.Subject || 'Maths') + '"></div>' +
          '<div class="gpn-field"><label>Max Marks *</label><input class="gpn-input" type="number" min="1" id="otMax" value="' + esc(t.Max_Marks || 20) + '" required></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Test Date (dd-MMM-yyyy)</label><input class="gpn-input" id="otDate" data-gpn-date="1" placeholder="dd-MMM-yyyy" value="' + esc(t.Test_Date || todayISTStr()) + '"></div>' +
          '<div class="gpn-field"><label>Month Label</label><input class="gpn-input" id="otMonth" value="' + esc(t.Month_Label || curMonth) + '" placeholder="Dec 2026"></div>' +
        '</div>' +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-btn-block gpn-mt" id="btnSaveOffT">Save Test Slot</button>' +
      '</form>',
      { size: 'md' }
    );

    const otDateEl = document.getElementById('otDate');
    const otMonthEl = document.getElementById('otMonth');
    if (otDateEl && otMonthEl) {
      otDateEl.addEventListener('change', () => {
        const ml = deriveMonthLabelFromIst(otDateEl.value);
        if (ml) otMonthEl.value = ml;
      });
    }

    document.getElementById('otSlot').addEventListener('change', (e) => {
      document.getElementById('otType').value = Number(e.target.value) === 5 ? 'MAJOR' : 'MINOR';
    });

    document.getElementById('frmOffT').addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = {
        Title: document.getElementById('otTitle').value.trim(),
        Class: document.getElementById('otCls').value,
        Batch_ID: document.getElementById('otBat').value,
        Slot_Number: Number(document.getElementById('otSlot').value),
        Test_Type: document.getElementById('otType').value,
        Subject: document.getElementById('otSub').value.trim(),
        Max_Marks: Number(document.getElementById('otMax').value),
        Test_Date: document.getElementById('otDate').value.trim(),
        Month_Label: document.getElementById('otMonth').value.trim()
      };
      const btn = document.getElementById('btnSaveOffT');
      btn.disabled = true;
      const r = isEdit
        ? await GPN.api('offline.tests.update', { testId: t.Test_ID, patch: data })
        : await GPN.api('offline.tests.create', data);
      btn.disabled = false;
      if (r.ok) { closeModal(true); toast('Offline test saved.', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Save failed.', 'err');
    });
  }

  async function openOfflineScoresModal(test, onSaved) {
    openModal('Scores — ' + test.Title + ' (Max ' + test.Max_Marks + ')', loading('Loading roster & saved scores...'), { size: 'lg' });
    const [scRes, stuRes] = await Promise.all([
      GPN.api('offline.scores.list', { testId: test.Test_ID }),
      test.Batch_ID
        ? GPN.api('offline.batches.roster', { batchId: test.Batch_ID })
        : GPN.api('master.students.list', { status: 'ACTIVE', className: test.Class })
    ]);
    const body = document.getElementById('gpnModalBody');
    if (!body) return;

    const saved = (scRes.ok && scRes.data && scRes.data.scores) || [];
    const roster = test.Batch_ID
      ? ((stuRes.ok && stuRes.data && stuRes.data.roster) || [])
      : ((stuRes.ok && stuRes.data && stuRes.data.students) || []).filter((s) => isOfflineEligibleMode(s.Mode || s.mode));
    const scBySid = {};
    saved.forEach((s) => { scBySid[s.Student_ID] = s; });

    body.innerHTML =
      '<div class="gpn-alert">Default Max Marks: <strong>' + esc(test.Max_Marks) + '</strong>. Fill student rows below OR use Quick 3-Value Bulk Paste (<code>Student_ID, Obtained, Total</code>). Marks higher than Total are strictly blocked.</div>' +

      (roster.length
        ? '<div class="gpn-row-list gpn-mb">' +
          roster.map((st) => {
            const ex = scBySid[st.Student_ID];
            const isAbs = ex && String(ex.Absent_Flag).toUpperCase() === 'TRUE';
            const rowMax = ex ? ex.Max_Marks : test.Max_Marks;
            return (
              '<div class="gpn-row ' + (isAbs ? 'is-err' : (ex ? 'is-ok' : 'is-cyan')) + '" data-sid="' + esc(st.Student_ID) + '" data-sname="' + esc(st.Student_Name) + '" data-base-cls="' + (isAbs ? 'is-err' : (ex ? 'is-ok' : 'is-cyan')) + '">' +
                '<div class="gpn-row-main">' +
                  '<div class="gpn-row-head">' +
                    '<span class="gpn-row-id">' + esc(st.Student_ID) + '</span>' +
                    '<span class="gpn-row-title">' + esc(st.Student_Name) + '</span>' +
                  '</div>' +
                  '<div class="gpn-row-right">' +
                    '<label style="display:inline-flex;align-items:center;gap:4px;font-size:0.78rem;cursor:pointer;white-space:nowrap"><input type="checkbox" class="scAbs"' + (isAbs ? ' checked' : '') + '> Absent</label>' +
                    (ex ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnDelOneSc" data-scid="' + esc(ex.Score_ID) + '">Del</button>' : '') +
                  '</div>' +
                '</div>' +
                '<div class="gpn-flex gpn-mt-sm" style="flex-wrap:wrap">' +
                  '<input class="gpn-input scObt" type="number" step="0.5" min="0" max="' + esc(rowMax) + '" value="' + esc(ex ? ex.Marks_Obtained : '') + '" placeholder="Obtained" style="flex:1 1 82px;min-height:36px;padding:6px 8px">' +
                  '<input class="gpn-input scTot" type="number" step="0.5" min="1" value="' + esc(rowMax) + '" placeholder="Total" style="flex:1 1 78px;min-height:36px;padding:6px 8px">' +
                  '<input class="gpn-input scRem" value="' + esc(ex ? (ex.Remarks || '') : '') + '" placeholder="Optional remark" style="flex:2 1 140px;min-height:36px;padding:6px 8px">' +
                '</div>' +
                '<div class="scRowErr gpn-hidden" style="color:#FCA5A5;font-size:0.76rem;font-weight:700;margin-top:5px"></div>' +
              '</div>'
            );
          }).join('') +
          '</div>' +
          '<div id="scFormErrBanner" class="gpn-alert gpn-alert-err gpn-hidden gpn-mb"></div>' +
          '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-block gpn-mb" id="btnSaveRosterSc">Save Roster Scores</button>'
        : empty('No eligible students found in this batch/class. Use Bulk Paste below if needed.')) +

      '<details class="gpn-mt-sm"><summary style="cursor:pointer;font-weight:700;color:var(--gpn-cyan-bright)">Quick 3-Value Bulk Paste (Student_ID, Obtained, Total)</summary>' +
        '<textarea class="gpn-textarea gpn-mt-sm" id="scBulkPaste" rows="4" placeholder="S0001, 18, 20&#10;S0002, 15.5, 20"></textarea>' +
        '<div id="scPasteErr" class="gpn-hidden gpn-mt-sm" style="color:#FCA5A5;font-size:0.79rem;font-weight:700"></div>' +
        '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm gpn-mt-sm" id="btnSavePasteSc">Save Pasted Scores</button>' +
      '</details>';

    /* OBS-17: Live Row-Level Validation (Obtained <= Total, Obtained >= 0, Total > 0) */
    function validateScoreRow(row) {
      const obtInp = row.querySelector('.scObt');
      const totInp = row.querySelector('.scTot');
      const absChk = row.querySelector('.scAbs');
      const errEl = row.querySelector('.scRowErr');
      const sid = row.dataset.sid;
      const sname = row.dataset.sname || sid;
      const baseCls = row.dataset.baseCls || 'is-cyan';

      const abs = Boolean(absChk && absChk.checked);
      const rawObt = obtInp ? String(obtInp.value).trim() : '';
      const rawTot = totInp ? String(totInp.value).trim() : '';
      const tot = Number(rawTot === '' ? test.Max_Marks : rawTot);

      if (obtInp && Number.isFinite(tot) && tot > 0) {
        obtInp.setAttribute('max', String(tot));
      }

      let errMsg = '';
      if (!abs && rawObt !== '') {
        const obt = Number(rawObt);
        if (!Number.isFinite(tot) || tot <= 0) {
          errMsg = sname + ' (' + sid + '): Total marks must be greater than 0.';
        } else if (!Number.isFinite(obt) || obt < 0) {
          errMsg = sname + ' (' + sid + '): Obtained marks cannot be negative.';
        } else if (obt > tot) {
          errMsg = sname + ' (' + sid + '): Obtained marks (' + obt + ') cannot exceed Total marks (' + tot + ').';
        }
      }

      if (errMsg) {
        row.classList.remove('is-ok', 'is-cyan');
        row.classList.add('is-err');
        if (obtInp) obtInp.style.borderColor = '#F87171';
        if (errEl) { errEl.textContent = errMsg; errEl.classList.remove('gpn-hidden'); }
        return errMsg;
      }

      row.classList.remove('is-err', 'is-ok', 'is-cyan');
      row.classList.add(abs ? 'is-err' : baseCls);
      if (obtInp) obtInp.style.borderColor = '';
      if (errEl) { errEl.textContent = ''; errEl.classList.add('gpn-hidden'); }
      return '';
    }

    function validateAllRosterRows() {
      const errors = [];
      let firstBadRow = null;
      body.querySelectorAll('.gpn-row[data-sid]').forEach((row) => {
        const msg = validateScoreRow(row);
        if (msg) {
          errors.push(msg);
          if (!firstBadRow) firstBadRow = row;
        }
      });
      const banner = body.querySelector('#scFormErrBanner');
      if (banner) {
        if (errors.length) {
          banner.innerHTML = '<strong>Fix invalid marks before saving:</strong><br>' + errors.map((e) => '&bull; ' + esc(e)).join('<br>');
          banner.classList.remove('gpn-hidden');
        } else {
          banner.innerHTML = '';
          banner.classList.add('gpn-hidden');
        }
      }
      return { errors, firstBadRow };
    }

    body.querySelectorAll('.gpn-row[data-sid]').forEach((row) => {
      const onEdit = () => validateAllRosterRows();
      const obtInp = row.querySelector('.scObt');
      const totInp = row.querySelector('.scTot');
      const absChk = row.querySelector('.scAbs');
      if (obtInp) obtInp.addEventListener('input', onEdit);
      if (totInp) totInp.addEventListener('input', onEdit);
      if (absChk) absChk.addEventListener('change', onEdit);
    });

    const btnRoster = body.querySelector('#btnSaveRosterSc');
    if (btnRoster) {
      btnRoster.addEventListener('click', async () => {
        const { errors, firstBadRow } = validateAllRosterRows();
        if (errors.length) {
          toast(errors[0], 'err');
          if (firstBadRow) {
            firstBadRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
            const badInp = firstBadRow.querySelector('.scObt');
            if (badInp) badInp.focus();
          }
          return;
        }

        const entries = [];
        body.querySelectorAll('.gpn-row[data-sid]').forEach((row) => {
          const obt = row.querySelector('.scObt').value;
          const abs = row.querySelector('.scAbs').checked;
          if (obt === '' && !abs) return;
          entries.push({
            studentId: row.dataset.sid,
            obtained: abs ? 0 : Number(obt),
            total: Number(row.querySelector('.scTot').value || test.Max_Marks),
            absent: abs,
            remarks: row.querySelector('.scRem').value.trim()
          });
        });
        if (!entries.length) { toast('Enter marks (or Absent) for at least one student.', 'warn'); return; }
        btnRoster.disabled = true;
        const r = await GPN.api('offline.scores.saveBulk', { testId: test.Test_ID, scores: entries });
        btnRoster.disabled = false;
        if (r.ok) {
          toast('Saved ' + (r.data.inserted + r.data.updated) + ' score(s).', 'ok');
          closeModal(true);
          if (onSaved) onSaved();
        } else {
          toast(r.error || 'Save failed.', 'err');
        }
      });
    }

    body.querySelector('#btnSavePasteSc').addEventListener('click', async () => {
      const pasteErr = body.querySelector('#scPasteErr');
      if (pasteErr) { pasteErr.textContent = ''; pasteErr.classList.add('gpn-hidden'); }
      const lines = body.querySelector('#scBulkPaste').value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const scores = [];
      const pasteErrors = [];

      lines.forEach((ln, idx) => {
        const p = ln.split(/[\t,]+/).map((x) => x.trim());
        const sid = String(p[0] || '').toUpperCase();
        if (!sid || p[1] === undefined || p[1] === '') return;
        const isAbs = /^(ABS|ABSENT|A)$/i.test(p[1]);
        const tot = Number(p[2] !== undefined && p[2] !== '' ? p[2] : test.Max_Marks);
        if (!isAbs) {
          const obt = Number(p[1]);
          if (!Number.isFinite(tot) || tot <= 0) {
            pasteErrors.push('Line ' + (idx + 1) + ' (' + sid + '): Invalid total marks.');
            return;
          }
          if (!Number.isFinite(obt) || obt < 0) {
            pasteErrors.push('Line ' + (idx + 1) + ' (' + sid + '): Obtained marks cannot be negative.');
            return;
          }
          if (obt > tot) {
            pasteErrors.push('Line ' + (idx + 1) + ' (' + sid + '): Obtained (' + obt + ') exceeds Total (' + tot + ').');
            return;
          }
          scores.push({ studentId: sid, obtained: obt, total: tot, absent: false });
        } else {
          scores.push({ studentId: sid, obtained: 0, total: Number.isFinite(tot) && tot > 0 ? tot : test.Max_Marks, absent: true });
        }
      });

      if (pasteErrors.length) {
        if (pasteErr) {
          pasteErr.textContent = pasteErrors.join(' | ');
          pasteErr.classList.remove('gpn-hidden');
        }
        toast(pasteErrors[0], 'err');
        return;
      }

      if (!scores.length) { toast('Paste valid Student_ID, Obtained, Total rows.', 'warn'); return; }
      const r = await GPN.api('offline.scores.saveBulk', { testId: test.Test_ID, scores });
      if (r.ok) {
        const inv = (r.data.invalidIds && r.data.invalidIds.length) ? ' (Ignored unknown IDs: ' + r.data.invalidIds.join(', ') + ')' : '';
        toast('Saved ' + (r.data.inserted + r.data.updated) + ' pasted score(s)' + inv, 'ok');
        closeModal(true);
        if (onSaved) onSaved();
      } else {
        toast(r.error || 'Save failed.', 'err');
      }
    });

    body.querySelectorAll('.btnDelOneSc').forEach((b) => {
      b.addEventListener('click', async () => {
        const ok = await confirmDialog('Delete Score?', 'Remove score ' + b.dataset.scid + '?', { danger: true });
        if (!ok) return;
        const r = await GPN.api('offline.scores.delete', { scoreId: b.dataset.scid });
        if (r.ok) { toast('Score deleted.', 'ok'); openOfflineScoresModal(test, onSaved); }
        else toast(r.error || 'Delete failed.', 'err');
      });
    });
  }

  /* ==========================================================================
   * TAB 4: 16 GPN GAMING BADGES, PATCH 3J/3P/3S LIVE BOARD, OVERRIDE & DISCOUNTS
   * ========================================================================== */
  async function renderBadgesAndBoardTab(el, isAdmin, isStaff) {
    el.innerHTML =
      '<div class="gpn-card gpn-card-gold gpn-mb">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + r2Ico(ICONS.badges, 'icon-toppers-leaderboard', 'gpn-r2-ico-md') + '<span>Board 1 — Offline Live 3D Badges &amp; Merit</span></h3>' +
          '<div class="gpn-flex">' +
            (isStaff ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnManualOverride">Teacher Override</button>' : '') +
            (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnRewardCoupons">Reward Discounts</button>' : '') +
          '</div>' +
        '</div>' +
        '<div class="gpn-filter-bar gpn-mb">' +
          '<select class="gpn-select" id="lbOffView"><option value="MONTHLY">Monthly Avg</option><option value="CURRENT_TEST">Current Test</option><option value="GROSS">Gross Session</option><option value="CLASS_WISE">Class-Wise</option></select>' +
          '<select class="gpn-select" id="lbOffCls">' + classOptionsHtml('ALL', { includeAll: true }) + '</select>' +
          '<select class="gpn-select" id="lbOffType"><option value="ALL">Minor &amp; Major</option><option value="MINOR">Minor Only</option><option value="MAJOR">Major Only</option></select>' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnLbOffLoad">Refresh Board</button>' +
        '</div>' +
        '<div id="lbOffWrap">' + skeletonRows(4) + '</div>' +
      '</div>' +

      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + r2Ico(ICONS.facultyStar, 'badge-faculty-star', 'gpn-r2-ico-md') + '<span>Faculty Badges &amp; Remarks</span></h3>' +
          '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnNewBadge">+ Award Badge / Remark</button>' +
        '</div>' +
        '<div id="bdgWrap">' + skeletonRows(3) + '</div>' +
      '</div>';

    sweepBrokenImages(el);

    /* Always start from authoritative 16-badge frontend master registry */
    let catalogList = buildMasterCatalog([]);
    let catalogByKey = {};
    let podiumMap = { 1: ICONS.podium1, 2: ICONS.podium2, 3: ICONS.podium3 };

    function indexCatalog(list) {
      catalogByKey = {};
      (list || []).forEach((b) => {
        const mk = String(b.badge_key || '').trim();
        const sk = String(b.server_badge_key || '').trim();
        if (mk) {
          catalogByKey[mk] = b;
          catalogByKey[mk.toUpperCase()] = b;
        }
        if (sk) {
          catalogByKey[sk] = b;
          catalogByKey[sk.toUpperCase()] = b;
          catalogByKey[sk.toLowerCase()] = b;
        }
      });
    }
    indexCatalog(catalogList);

    /* Hydrate live server counts & reward labels ONTO frontend master registry */
    GPN.api('offline.badges.catalog', {}).then((cRes) => {
      if (cRes && cRes.ok && cRes.data) {
        const rawCat = cRes.data.catalog || cRes.data.badges || [];
        if (Array.isArray(rawCat) && rawCat.length) {
          catalogList = buildMasterCatalog(rawCat);
          indexCatalog(catalogList);
        }
        const pod = cRes.data.podium || cRes.data.podiumIcons || {};
        if (pod[1] || pod.rank1) podiumMap[1] = r2Any(pod[1] || pod.rank1);
        if (pod[2] || pod.rank2) podiumMap[2] = r2Any(pod[2] || pod.rank2);
        if (pod[3] || pod.rank3) podiumMap[3] = r2Any(pod[3] || pod.rank3);
      }
    }).catch(() => {});

    function normalizeBoardRows(data) {
      const raw = (data && (data.leaderboard || data.board || data.rows || data.students)) || [];
      return raw.map((x) => {
        const badgesRaw = x.badges || x.earned_badges || x.earnedBadges || x.Auto_Badges || [];
        const badges = (Array.isArray(badgesRaw) ? badgesRaw : []).map((b) => {
          if (typeof b === 'string') {
            const mk = resolveMasterKey(b);
            const cat = catalogByKey[mk] || catalogByKey[b];
            return cat || { badge_key: mk || b, server_badge_key: b, title: b, shortTitle: b, tier: 'RARE', icon_url: ICONS.facultyStar };
          }
          const mk = resolveMasterKey(b);
          const cat = catalogByKey[mk] || {};
          const enriched = typeof GPN.enrichEarnedBadge === 'function'
            ? GPN.enrichEarnedBadge(Object.assign({}, b, { badge_key: mk || b.badge_key }))
            : b;
          return {
            badge_key: (enriched && enriched.badge_key) || mk || b.title,
            server_badge_key: String(b.badge_key || b.key || cat.server_badge_key || MASTER_TO_LEGACY_KEY[mk] || mk),
            title: (cat && cat.title) || (enriched && enriched.title) || b.title || mk,
            shortTitle: (cat && cat.shortTitle) || (enriched && enriched.shortTitle) || (cat && cat.title) || b.title || mk,
            tier: String((cat && cat.tier) || (enriched && enriched.tier) || 'RARE').toUpperCase(),
            icon_url: (cat && cat.icon_url) || (enriched && enriched.iconUrl) || ICONS.facultyStar,
            reward_label: b.reward_label || b.rewardLabel || cat.reward_label || '',
            coupon_code: b.coupon_code || b.couponCode || ''
          };
        });
        return {
          rank: Number(x.rank ?? x.Rank ?? 0),
          studentId: x.student_id || x.studentId || x.Student_ID || '',
          name: x.display_name || x.displayName || x.Student_Name || x.student_name || 'Student',
          className: x.class_name || x.className || x.Class || '',
          batchName: x.batch_name || x.batchName || x.Batch_Name || '',
          testsCount: Number(x.tests_count ?? x.testsCount ?? x.Tests_Count ?? x.tests_taken ?? 0),
          avgPct: Number(x.score_percent ?? x.avg_percentage ?? x.Avg_Percentage ?? 0),
          badges,
          rewards: Array.isArray(x.rewards || x.claimable_rewards || x.claimableRewards) ? (x.rewards || x.claimable_rewards || x.claimableRewards) : [],
          overrides: Array.isArray(x.overrides) ? x.overrides : []
        };
      });
    }

    let latestBoardRows = [];

    async function loadBoard() {
      const wrap = el.querySelector('#lbOffWrap');
      wrap.innerHTML = loading('Calculating live badges & pure-mark ranks...');
      const viewVal = el.querySelector('#lbOffView').value;
      const params = {
        view: viewVal,
        period: viewVal,
        className: el.querySelector('#lbOffCls').value,
        testType: el.querySelector('#lbOffType').value
      };
      let r = await GPN.api('offline.badges.liveBoard', params);
      if (!r.ok) {
        r = await GPN.api('offline.leaderboard', params);
      }
      if (!r.ok) {
        wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>';
        return;
      }
      const rows = normalizeBoardRows(r.data);
      latestBoardRows = rows;
      if (!rows.length) {
        wrap.innerHTML = empty((r.data && r.data.emptyMessage) || 'Upcoming Test Results — enter offline test marks to populate Board 1.');
        return;
      }

      const top3 = rows.filter((x) => x.rank >= 1 && x.rank <= 3).slice(0, 3);
      const podiumHtml = top3.length
        ? '<div class="gpn-podium">' +
          top3.map((x) =>
            '<div class="gpn-podium-slot rank-' + esc(x.rank) + '">' +
              imgWithFallback(podiumIconUrl(x.rank, podiumMap), 'podium-rank-' + x.rank, 'Rank ' + x.rank, 'gpn-podium-ico') +
              '<div class="gpn-podium-name">' + esc(x.name) + '</div>' +
              '<div class="gpn-muted" style="font-size:0.74rem">' + esc(x.className) + '</div>' +
              '<div class="gpn-podium-score">' + esc(x.avgPct) + '%</div>' +
            '</div>'
          ).join('') +
          '</div>'
        : '';

      wrap.innerHTML =
        podiumHtml +
        '<div class="gpn-strip-bar">' +
          '<span>Offline Center Only &middot; Pure-Mark Dense Tie Ranking (1, 1, 2, 3) &middot; Tap any student row to Grant/Revoke override</span>' +
        '</div>' +
        '<div class="gpn-row-list">' +
        rows.map((x, idx) => {
          const isTop3 = x.rank >= 1 && x.rank <= 3;
          const accent = x.rank === 1 ? 'is-gold' : 'is-cyan';
          const rankHtml = isTop3
            ? imgWithFallback(podiumIconUrl(x.rank, podiumMap), 'podium-rank-' + x.rank, 'Rank ' + x.rank, 'gpn-r2-ico gpn-r2-ico-md')
            : '<span class="gpn-badge gpn-badge-info">#' + esc(x.rank) + '</span>';
          const badgeStrip = x.badges.length
            ? '<div class="gpn-badge-strip">' +
              x.badges.map((b) =>
                '<span class="gpn-badge-chip ' + tierClass(b.tier) + '" title="' + esc(b.title + ' (' + b.tier + ')') + '">' +
                  imgWithFallback(b.icon_url, b.badge_key, b.title, 'gpn-badge-thumb') +
                  '<span>' + esc(b.shortTitle || b.title) + '</span>' +
                '</span>'
              ).join('') +
              '</div>'
            : '';
          const rewardStrip = x.rewards.length
            ? '<div class="gpn-badge-strip">' +
              x.rewards.map((rw) =>
                '<span class="gpn-coupon-chip">' + esc(rw.reward_label || rw.label || 'Coupon Reward') + (rw.coupon_code ? ': ' + esc(rw.coupon_code) : '') + '</span>'
              ).join('') +
              '</div>'
            : '';

          return (
            '<div class="gpn-row is-clickable ' + accent + '" data-lbidx="' + idx + '" role="button" tabindex="0">' +
              '<div class="gpn-row-main">' +
                '<div class="gpn-row-left">' +
                  '<div style="flex-shrink:0;padding-top:2px">' + rankHtml + '</div>' +
                  '<div class="gpn-row-body">' +
                    '<div class="gpn-row-head">' +
                      '<span class="gpn-row-title">' + esc(x.name) + '</span>' +
                      (x.studentId ? '<span class="gpn-row-id">' + esc(x.studentId) + '</span>' : '') +
                    '</div>' +
                    '<div class="gpn-row-meta">' +
                      '<span>Rank ' + esc(x.rank) + '</span><span class="gpn-row-dot">&middot;</span>' +
                      '<span>' + esc(x.className || '-') + (x.batchName ? ' (' + esc(x.batchName) + ')' : '') + '</span><span class="gpn-row-dot">&middot;</span>' +
                      '<span>' + esc(x.testsCount) + ' Test(s)</span>' +
                    '</div>' +
                    badgeStrip +
                    rewardStrip +
                  '</div>' +
                '</div>' +
                '<div class="gpn-row-right">' +
                  '<span class="gpn-row-metric">' + esc(x.avgPct) + '%</span>' +
                  '<span class="gpn-row-chev" aria-hidden="true">&rsaquo;</span>' +
                '</div>' +
              '</div>' +
            '</div>'
          );
        }).join('') +
        '</div>';

      sweepBrokenImages(wrap);

      wrap.querySelectorAll('.gpn-row[data-lbidx]').forEach((row) => {
        const trigger = () => {
          const stu = latestBoardRows[Number(row.dataset.lbidx)];
          if (stu && isStaff) openTeacherOverrideModal(stu, catalogList, loadBoard);
        };
        row.addEventListener('click', trigger);
        row.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); trigger(); } });
      });
    }

    async function loadBadges() {
      const wrap = el.querySelector('#bdgWrap');
      const r = await GPN.api('offline.badges.list', {});
      if (!r.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }
      const list = (r.data && r.data.badges) || [];
      if (!list.length) { wrap.innerHTML = empty('No faculty badges or remarks awarded yet.'); return; }

      wrap.innerHTML =
        '<div class="gpn-row-list">' +
        list.slice(0, 60).map((b) =>
          '<div class="gpn-row is-clickable is-gold" data-eid="' + esc(b.Entry_ID) + '" role="button" tabindex="0">' +
            '<div class="gpn-row-main">' +
              '<div class="gpn-row-left">' +
                r2Ico(ICONS.facultyStar, 'badge-faculty-star', 'gpn-r2-ico-md gpn-r2-ico-gold') +
                '<div class="gpn-row-body">' +
                  '<div class="gpn-row-head">' +
                    '<span class="gpn-row-title">' + esc(b.Title) + '</span>' +
                    statusBadge(b.Type) +
                  '</div>' +
                  '<div class="gpn-row-meta">' +
                    '<span>' + esc(b.Student_Name ? (b.Student_Name + ' (' + b.Student_ID + ')') : b.Student_ID) + '</span><span class="gpn-row-dot">&middot;</span>' +
                    '<span>By ' + esc(b.Awarded_By || '-') + '</span><span class="gpn-row-dot">&middot;</span>' +
                    '<span>' + esc(b.Awarded_At || '-') + '</span>' +
                  '</div>' +
                  (b.Message ? '<div class="gpn-muted gpn-mt-sm" style="font-size:0.82rem">' + esc(b.Message) + '</div>' : '') +
                '</div>' +
              '</div>' +
              '<div class="gpn-row-right"><span class="gpn-row-chev" aria-hidden="true">&rsaquo;</span></div>' +
            '</div>' +
          '</div>'
        ).join('') +
        '</div>';

      sweepBrokenImages(wrap);

      wrap.querySelectorAll('.gpn-row[data-eid]').forEach((row) => {
        const trigger = () => {
          const item = list.find((x) => x.Entry_ID === row.dataset.eid);
          if (!item) return;
          const html =
            '<div class="gpn-act-summary is-gold">' +
              '<div class="gpn-row-head"><span class="gpn-row-title">' + esc(item.Title) + '</span> ' + statusBadge(item.Type) + '</div>' +
              '<div class="gpn-row-meta">' + esc(item.Student_Name ? (item.Student_Name + ' (' + item.Student_ID + ')') : item.Student_ID) + ' &middot; ' + esc(item.Awarded_At || '-') + '</div>' +
              (item.Message ? '<div class="gpn-mt-sm" style="font-size:0.86rem">' + esc(item.Message) + '</div>' : '') +
            '</div>' +
            '<div class="gpn-act-grid">' +
              '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="actEdBdg">Edit Entry</button>' +
              '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm" id="actDelBdg">Delete Entry</button>' +
            '</div>';
          openModal('Faculty Badge / Remark', html, { size: 'sm', centeredZoom: true });
          document.getElementById('actEdBdg').addEventListener('click', () => openBadgeModal(item, loadBadges));
          document.getElementById('actDelBdg').addEventListener('click', async () => {
            const ok = await confirmDialog('Delete Badge / Remark?', 'Delete entry ' + item.Entry_ID + '?', { danger: true });
            if (!ok) return;
            const dr = await GPN.api('offline.badges.delete', { entryId: item.Entry_ID });
            if (dr.ok) { closeModal(true); toast('Deleted.', 'ok'); loadBadges(); }
            else toast(dr.error || 'Delete failed.', 'err');
          });
        };
        row.addEventListener('click', trigger);
        row.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); trigger(); } });
      });
    }

    el.querySelector('#btnLbOffLoad').addEventListener('click', loadBoard);
    el.querySelector('#lbOffView').addEventListener('change', loadBoard);
    el.querySelector('#lbOffCls').addEventListener('change', loadBoard);
    el.querySelector('#lbOffType').addEventListener('change', loadBoard);
    el.querySelector('#btnNewBadge').addEventListener('click', () => openBadgeModal(null, loadBadges));

    const ovBtn = el.querySelector('#btnManualOverride');
    if (ovBtn) ovBtn.addEventListener('click', () => openTeacherOverrideModal(null, catalogList, loadBoard));
    const rwBtn = el.querySelector('#btnRewardCoupons');
    if (rwBtn) rwBtn.addEventListener('click', () => openRewardCouponsModal(catalogList, loadBoard));

    loadBoard();
    loadBadges();
  }

  async function openTeacherOverrideModal(studentRow, catalogList, onSaved) {
    openModal(
      studentRow ? 'Badge Override — ' + studentRow.name : 'Teacher Badge Override (Grant / Revoke)',
      loading('Preparing override controls...'),
      { size: 'md' }
    );
    let stuOptionsHtml = '';
    if (studentRow && studentRow.studentId) {
      stuOptionsHtml =
        '<div class="gpn-act-summary">' +
          '<div class="gpn-row-head">' +
            '<span class="gpn-row-id">' + esc(studentRow.studentId) + '</span>' +
            '<span class="gpn-row-title">' + esc(studentRow.name) + '</span>' +
          '</div>' +
          '<div class="gpn-row-meta">Rank ' + esc(studentRow.rank) + ' &middot; ' + esc(studentRow.className) + ' &middot; Avg ' + esc(studentRow.avgPct) + '%</div>' +
          (studentRow.badges && studentRow.badges.length
            ? '<div class="gpn-badge-strip">' +
              studentRow.badges.map((b) =>
                '<span class="gpn-badge-chip ' + tierClass(b.tier) + '">' +
                  imgWithFallback(b.icon_url, b.badge_key, b.title, 'gpn-badge-thumb') +
                  '<span>' + esc(b.shortTitle || b.title) + '</span>' +
                '</span>'
              ).join('') +
              '</div>'
            : '<div class="gpn-muted gpn-mt-sm" style="font-size:0.78rem">No badges earned yet.</div>') +
        '</div>' +
        '<input type="hidden" id="ovSid" value="' + esc(studentRow.studentId) + '">';
    } else {
      const stuList = await loadActiveOfflineStudents();
      stuOptionsHtml = stuList.length
        ? '<div class="gpn-field"><label>Select Student *</label><select class="gpn-select" id="ovSid" required>' +
          stuList.map((s) => '<option value="' + esc(s.Student_ID) + '">' + esc(s.Student_Name) + ' (' + esc(s.Student_ID) + ' &middot; ' + esc(s.Class) + ')</option>').join('') +
          '</select></div>'
        : '<div class="gpn-field"><label>Student ID *</label><input class="gpn-input" id="ovSid" placeholder="S0001" required></div>';
    }

    const body = document.getElementById('gpnModalBody');
    if (!body) return;
    body.innerHTML =
      '<form id="frmOv">' +
        stuOptionsHtml +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Offline Achievement Badge *</label><select class="gpn-select" id="ovBadgeKey" required>' +
            catalogList.map((b) => {
              const sendKey = b.server_badge_key || MASTER_TO_LEGACY_KEY[b.badge_key] || b.badge_key;
              return '<option value="' + esc(sendKey) + '">[' + esc(b.tier) + '] ' + esc(b.title) + (b.animal ? ' (' + esc(b.animal) + ')' : '') + '</option>';
            }).join('') +
          '</select></div>' +
          '<div class="gpn-field"><label>Override Action *</label><select class="gpn-select" id="ovAction" required>' +
            '<option value="GRANT">GRANT (Award Badge)</option>' +
            '<option value="REVOKE">REVOKE (Hide / Remove Badge)</option>' +
          '</select></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm">' +
          '<label>Mandatory Reason (min 5 characters, audit-logged) *</label>' +
          '<textarea class="gpn-textarea" id="ovReason" rows="2" minlength="5" required placeholder="e.g. Verified discipline & consistent improvement in weekly maths sheets"></textarea>' +
        '</div>' +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-btn-block gpn-mt" id="btnSaveOv">Apply Teacher Override</button>' +
      '</form>';

    sweepBrokenImages(body);

    body.querySelector('#frmOv').addEventListener('submit', async (e) => {
      e.preventDefault();
      const sid = body.querySelector('#ovSid').value.trim().toUpperCase();
      const badgeKey = body.querySelector('#ovBadgeKey').value;
      const action = body.querySelector('#ovAction').value;
      const reason = body.querySelector('#ovReason').value.trim();
      if (reason.length < 5) {
        toast('Reason must be at least 5 characters.', 'warn');
        return;
      }
      const btn = body.querySelector('#btnSaveOv');
      btn.disabled = true;
      const r = await GPN.api('offline.badges.override', {
        studentId: sid,
        student_id: sid,
        badgeKey: badgeKey,
        badge_key: badgeKey,
        action: action,
        reason: reason
      });
      btn.disabled = false;
      if (r.ok) {
        closeModal(true);
        toast('Override applied (' + action + ' ' + badgeKey + ' for ' + sid + ').', 'ok');
        if (onSaved) onSaved();
      } else {
        toast(r.error || 'Override failed.', 'err');
      }
    });
  }

  /* LEGENDARY BADGE REWARDS MODAL — REAL % / FLAT ₹ DISCOUNT SYNCED TO E-STORE / FEE PROMOS */
  async function openRewardCouponsModal(catalogList, onSaved) {
    openModal('Legendary Badge Reward Discounts', loading('Loading reward discount bindings...'), { size: 'lg' });
    const r = await GPN.api('offline.badges.rewards.list', {});
    const body = document.getElementById('gpnModalBody');
    if (!body) return;
    if (!r.ok) {
      body.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error || 'Could not load reward discounts.') + '</div>';
      return;
    }

    const existingList = (r.data && (r.data.rewards || r.data.items)) || [];
    const rwMap = {};
    existingList.forEach((x) => {
      const rawK = String(x.badge_key || x.badgeKey || '').trim();
      const mk = resolveMasterKey(rawK);
      if (rawK) rwMap[rawK] = x;
      if (mk) rwMap[mk] = x;
    });

    /* Merge server eligibleBadges ONTO master Legendary definitions so gaming titles/totems always display */
    const masterLegendary = catalogList.filter((b) => b.reward_eligible || b.tier === 'LEGENDARY');
    const eligibleRaw = (r.data && (r.data.eligibleBadges || r.data.eligible_badges)) || [];
    const eligible = masterLegendary.map((mb) => {
      const srvMatch = eligibleRaw.find((eb) => resolveMasterKey(eb) === mb.badge_key);
      const sendKey = (srvMatch && (srvMatch.badge_key || srvMatch.key)) || mb.server_badge_key || MASTER_TO_LEGACY_KEY[mb.badge_key] || mb.badge_key;
      return Object.assign({}, mb, {
        server_badge_key: sendKey,
        icon_url: mb.iconUrl || r2Badge(mb.filename)
      });
    });

    body.innerHTML =
      '<div class="gpn-alert">' +
        'Configure real <strong>%</strong> or <strong>Flat &#8377;</strong> discounts for Super-Rare Legendary Offline badges. ' +
        'Saving an <strong>ESTORE_COUPON</strong> or <strong>FEE_DISCOUNT</strong> automatically syncs the live redeemable code into ' +
        '<code>coupons</code> (GPN E-Store) or <code>fee_promo_codes</code> (GPN Center Fees). Public leaderboards show only the teaser label — codes remain strictly private to winners.' +
      '</div>' +
      '<div class="gpn-row-list">' +
      eligible.map((b) => {
        const cur = rwMap[b.server_badge_key] || rwMap[b.badge_key] || {};
        const enabled = Boolean(cur.reward_enabled ?? cur.rewardEnabled);
        const rType = String(cur.reward_type || cur.rewardType || 'ESTORE_COUPON').toUpperCase();
        const dType = String(cur.discount_type || cur.discountType || 'PERCENT').toUpperCase() === 'FLAT' ? 'FLAT' : 'PERCENT';
        const dVal = Number(cur.discount_value ?? cur.discountValue ?? 0);
        const maxCap = Number(cur.max_discount_cap ?? cur.maxDiscountCap ?? 0);
        const maxCyc = Number(cur.max_cycles ?? cur.maxCycles ?? 1);
        const code = cur.coupon_code || cur.couponCode || '';
        const lbl = cur.reward_label || cur.rewardLabel || '';
        const syncedLive = Boolean(cur.synced_live ?? cur.syncedLive);
        const isCustom = rType === 'CUSTOM_REWARD';
        const isFee = rType === 'FEE_DISCOUNT';

        const syncBadge = syncedLive
          ? '<span class="gpn-badge gpn-badge-ok">' + (isFee ? 'Synced to Fee Promos' : 'Synced to E-Store') + '</span>'
          : (enabled ? '<span class="gpn-badge gpn-badge-warn">Save to Sync Code</span>' : '');

        return (
          '<div class="gpn-row is-gold" data-rwkey="' + esc(b.server_badge_key) + '">' +
            '<div class="gpn-row-main">' +
              '<div class="gpn-row-left">' +
                imgWithFallback(b.icon_url, b.filename || b.badge_key, b.title, 'gpn-r2-ico gpn-r2-ico-lg gpn-r2-ico-gold') +
                '<div class="gpn-row-body">' +
                  '<div class="gpn-row-head">' +
                    '<span class="gpn-row-title">' + esc(b.title) + '</span>' +
                    '<span class="gpn-badge gpn-badge-gold">' + esc(b.tier) + ' · Royal Gold</span>' +
                    '<span class="rwSyncSlot">' + syncBadge + '</span>' +
                  '</div>' +
                  '<div class="gpn-muted" style="font-size:0.78rem">' + (b.animal ? 'Totem: ' + esc(b.animal) + ' · ' : '') + (b.tagline ? '&ldquo;' + esc(b.tagline) + '&rdquo; · ' : '') + esc(b.meaning || b.description || b.badge_key) + '</div>' +
                '</div>' +
              '</div>' +
              '<label style="display:inline-flex;align-items:center;gap:5px;font-size:0.8rem;font-weight:700;cursor:pointer;white-space:nowrap">' +
                '<input type="checkbox" class="rwEn"' + (enabled ? ' checked' : '') + '> Active' +
              '</label>' +
            '</div>' +

            '<div class="gpn-form-row gpn-mt-sm">' +
              '<div class="gpn-field">' +
                '<label>Reward Channel</label>' +
                '<select class="gpn-select rwType" style="min-height:38px;padding:6px 9px">' +
                  '<option value="ESTORE_COUPON"' + (rType === 'ESTORE_COUPON' ? ' selected' : '') + '>GPN E-Store Coupon</option>' +
                  '<option value="FEE_DISCOUNT"' + (rType === 'FEE_DISCOUNT' ? ' selected' : '') + '>GPN Center Fee Discount</option>' +
                  '<option value="CUSTOM_REWARD"' + (rType === 'CUSTOM_REWARD' ? ' selected' : '') + '>Custom Recognition (No Code)</option>' +
                '</select>' +
              '</div>' +
              '<div class="gpn-field rwCodeWrap' + (isCustom ? ' gpn-hidden' : '') + '">' +
                '<label>Coupon / Promo Code *</label>' +
                '<input class="gpn-input rwCode" value="' + esc(code) + '" placeholder="e.g. GPNLEGEND15" style="min-height:38px;padding:6px 9px;text-transform:uppercase">' +
              '</div>' +
            '</div>' +

            '<div class="gpn-form-row gpn-mt-sm rwDiscFields' + (isCustom ? ' gpn-hidden' : '') + '">' +
              '<div class="gpn-field">' +
                '<label>Discount Type</label>' +
                '<select class="gpn-select rwDiscType" style="min-height:38px;padding:6px 9px">' +
                  '<option value="PERCENT"' + (dType === 'PERCENT' ? ' selected' : '') + '>Percentage (% Off)</option>' +
                  '<option value="FLAT"' + (dType === 'FLAT' ? ' selected' : '') + '>Flat Amount (&#8377; Off)</option>' +
                '</select>' +
              '</div>' +
              '<div class="gpn-field">' +
                '<label class="rwDiscValLbl">' + (dType === 'FLAT' ? 'Discount Amount (&#8377;) *' : 'Discount Percentage (%) *') + '</label>' +
                '<input class="gpn-input rwDiscVal" type="number" min="0" step="1" value="' + esc(dVal || '') + '" placeholder="' + (dType === 'FLAT' ? 'e.g. 250' : 'e.g. 15') + '" style="min-height:38px;padding:6px 9px">' +
              '</div>' +
              '<div class="gpn-field">' +
                '<label>Max Discount Cap (&#8377;, 0 = No Cap)</label>' +
                '<input class="gpn-input rwMaxCap" type="number" min="0" step="1" value="' + esc(maxCap || 0) + '" placeholder="e.g. 500" style="min-height:38px;padding:6px 9px">' +
              '</div>' +
              '<div class="gpn-field rwCyclesWrap' + (isFee ? '' : ' gpn-hidden') + '">' +
                '<label>Applicable Fee Cycles (1-12)</label>' +
                '<input class="gpn-input rwMaxCycles" type="number" min="1" max="12" step="1" value="' + esc(maxCyc || 1) + '" style="min-height:38px;padding:6px 9px">' +
              '</div>' +
            '</div>' +

            '<div class="gpn-flex gpn-mt-sm" style="align-items:end">' +
              '<div class="gpn-field" style="flex:1 1 200px">' +
                '<label>Public Teaser Label (Auto-generated if left blank)</label>' +
                '<input class="gpn-input rwLbl" value="' + esc(lbl) + '" placeholder="e.g. Unlocks 15% Off GPN E-Store Coupon" style="min-height:38px;padding:6px 9px">' +
              '</div>' +
              '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm btnSaveRw">Save &amp; Sync</button>' +
            '</div>' +
          '</div>'
        );
      }).join('') +
      '</div>';

    sweepBrokenImages(body);

    body.querySelectorAll('.gpn-row[data-rwkey]').forEach((row) => {
      const typeSel = row.querySelector('.rwType');
      const dTypeSel = row.querySelector('.rwDiscType');
      const dValInp = row.querySelector('.rwDiscVal');
      const dValLbl = row.querySelector('.rwDiscValLbl');
      const codeWrap = row.querySelector('.rwCodeWrap');
      const discFields = row.querySelector('.rwDiscFields');
      const cyclesWrap = row.querySelector('.rwCyclesWrap');

      typeSel.addEventListener('change', () => {
        const v = typeSel.value;
        const isCust = v === 'CUSTOM_REWARD';
        codeWrap.classList.toggle('gpn-hidden', isCust);
        discFields.classList.toggle('gpn-hidden', isCust);
        cyclesWrap.classList.toggle('gpn-hidden', v !== 'FEE_DISCOUNT');
      });

      dTypeSel.addEventListener('change', () => {
        const isFlat = dTypeSel.value === 'FLAT';
        dValLbl.innerHTML = isFlat ? 'Discount Amount (&#8377;) *' : 'Discount Percentage (%) *';
        dValInp.placeholder = isFlat ? 'e.g. 250' : 'e.g. 15';
      });
    });

    body.querySelectorAll('.btnSaveRw').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const row = btn.closest('.gpn-row[data-rwkey]');
        const bKey = row.dataset.rwkey;
        const rewardEnabled = row.querySelector('.rwEn').checked;
        const rewardType = row.querySelector('.rwType').value;
        const couponCode = row.querySelector('.rwCode').value.trim().toUpperCase();
        const discountType = row.querySelector('.rwDiscType').value;
        const discountValue = Number(row.querySelector('.rwDiscVal').value || 0);
        const maxDiscountCap = Math.max(0, Number(row.querySelector('.rwMaxCap').value || 0));
        const maxCycles = Math.max(1, Math.min(12, parseInt(row.querySelector('.rwMaxCycles').value || '1', 10) || 1));
        const rewardLabel = row.querySelector('.rwLbl').value.trim();

        if (rewardEnabled && rewardType !== 'CUSTOM_REWARD') {
          if (!couponCode || couponCode.length < 3) {
            toast('Enter a valid Coupon / Promo Code (at least 3 characters).', 'warn');
            return;
          }
          if (!Number.isFinite(discountValue) || discountValue <= 0) {
            toast('Enter a Discount Value greater than 0 (% or ₹).', 'warn');
            return;
          }
          if (discountType === 'PERCENT' && discountValue > 100) {
            toast('Percentage discount cannot exceed 100%.', 'warn');
            return;
          }
        }

        btn.disabled = true;
        btn.textContent = 'Saving...';
        const sr = await GPN.api('offline.badges.rewards.save', {
          badgeKey: bKey,
          badge_key: bKey,
          rewardEnabled,
          reward_enabled: rewardEnabled,
          rewardType,
          reward_type: rewardType,
          couponCode,
          coupon_code: couponCode,
          discountType,
          discount_type: discountType,
          discountValue,
          discount_value: discountValue,
          maxDiscountCap,
          max_discount_cap: maxDiscountCap,
          maxCycles,
          max_cycles: maxCycles,
          rewardLabel,
          reward_label: rewardLabel
        });
        btn.disabled = false;
        btn.textContent = 'Save & Sync';

        if (sr && sr.ok) {
          if (sr.data && sr.data.rewardLabel && !rewardLabel) {
            row.querySelector('.rwLbl').value = sr.data.rewardLabel;
          }
          const slot = row.querySelector('.rwSyncSlot');
          if (slot && sr.data && sr.data.syncedTarget) {
            const lblSync = sr.data.syncedTarget === 'fee_promo_codes' ? 'Synced to Fee Promos' : 'Synced to E-Store';
            slot.innerHTML = '<span class="gpn-badge gpn-badge-ok">' + lblSync + '</span>';
          }
          toast('Reward discount saved & synced for ' + bKey + '.', 'ok');
          if (onSaved) onSaved();
        } else {
          toast((sr && sr.error) || 'Could not save reward.', 'err');
        }
      });
    });
  }

  async function openBadgeModal(item, onSaved) {
    const isEdit = Boolean(item);
    const b = item || {};
    let stuHtml = '';
    if (!isEdit) {
      openModal('Award Badge / Remark', loading('Loading active students...'), { size: 'sm' });
      const stuList = await loadActiveOfflineStudents();
      stuHtml = stuList.length
        ? '<div class="gpn-field"><label>Student *</label><select class="gpn-select" id="bgSid" required>' +
          stuList.map((s) => '<option value="' + esc(s.Student_ID) + '">' + esc(s.Student_Name) + ' (' + esc(s.Student_ID) + ' &middot; ' + esc(s.Class) + ')</option>').join('') +
          '</select></div>'
        : '<div class="gpn-field"><label>Student ID *</label><input class="gpn-input" id="bgSid" placeholder="S0001" required></div>';
    } else {
      openModal('Edit Badge / Remark — ' + b.Entry_ID, '', { size: 'sm' });
    }

    const body = document.getElementById('gpnModalBody');
    if (!body) return;
    body.innerHTML =
      '<form id="frmBdg">' +
        stuHtml +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Type</label><select class="gpn-select" id="bgType">' +
            ['BADGE', 'REMARK', 'REWARD'].map((tp) => '<option value="' + tp + '"' + ((b.Type || 'BADGE') === tp ? ' selected' : '') + '>' + tp + '</option>').join('') +
          '</select></div>' +
          '<div class="gpn-field"><label>Title *</label><input class="gpn-input" id="bgTitle" value="' + esc(b.Title || '') + '" placeholder="Star Performer" required></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Message</label><textarea class="gpn-textarea" id="bgMsg" rows="3">' + esc(b.Message || '') + '</textarea></div>' +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-btn-block gpn-mt" id="btnSaveBdg">Save</button>' +
      '</form>';

    document.getElementById('frmBdg').addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = {
        Type: document.getElementById('bgType').value,
        Title: document.getElementById('bgTitle').value.trim(),
        Message: document.getElementById('bgMsg').value.trim()
      };
      const btn = document.getElementById('btnSaveBdg');
      btn.disabled = true;
      let r;
      if (isEdit) {
        r = await GPN.api('offline.badges.update', { entryId: b.Entry_ID, patch: data });
      } else {
        data.Student_ID = document.getElementById('bgSid').value.trim().toUpperCase();
        r = await GPN.api('offline.badges.add', data);
      }
      btn.disabled = false;
      if (r.ok) { closeModal(true); toast('Saved.', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Failed.', 'err');
    });
  }

  /* ==========================================================================
   * TAB 5: PUBLIC R2 STUDY FILES (OBS-19 MULTI-CLASS & DYNAMIC BATCH TARGETING)
   * ========================================================================== */
  function describeFileTarget(f, batchNameById) {
    const classes = parseArrayField(f.Target_Classes || f.targetClasses || f.Class);
    const batches = parseArrayField(f.Target_Batch_IDs || f.targetBatchIds);
    const batchLabels = batches.map((bid) => {
      const up = String(bid).toUpperCase();
      return (batchNameById && batchNameById[up]) || bid;
    });
    const parts = [];
    if (classes.length) parts.push('Classes: ' + classes.join(', '));
    if (batchLabels.length) parts.push('Batches: ' + batchLabels.join(', '));
    return parts.length ? parts.join(' · ') : (f.Scope_Label || 'All Offline Students');
  }

  async function renderStudyFilesTab(el, isAdmin) {
    el.innerHTML = skeletonRows(4);
    const [r, batRes] = await Promise.all([
      GPN.api('offline.files.list', {}),
      GPN.api('offline.batches.list', { status: 'ALL' })
    ]);
    const list = (r.ok && r.data && r.data.files) || [];
    const batches = (batRes.ok && batRes.data && batRes.data.batches) || [];
    const batchNameById = {};
    batches.forEach((b) => {
      batchNameById[String(b.Batch_ID || '').toUpperCase()] = b.Batch_Name + (b.Tagline ? ' — ' + b.Tagline : '');
    });

    el.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + r2Ico(ICONS.files, 'icon-study-files', 'gpn-r2-ico-md') + '<span>GPN Public Study Files (' + list.length + ')</span></h3>' +
          '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnAddFile">+ Add Study File</button>' +
        '</div>' +
        '<div class="gpn-strip-bar">' +
          '<span>Multi-Class &amp; Batch Targeting &middot; View via <code>files.guidedpathnoida.in</code> &middot; Download via <code>download.guidedpathnoida.in</code></span>' +
        '</div>' +
        (list.length
          ? '<div class="gpn-row-list">' +
            list.map((f) => {
              const cleanKey = cleanR2Client(f.R2_Path);
              const viewUrl = f.View_URL || ('https://files.guidedpathnoida.in/' + cleanKey);
              const dlUrl = f.Download_URL || ('https://download.guidedpathnoida.in/' + cleanKey);
              const isAct = String(f.Status || 'ACTIVE').toUpperCase() === 'ACTIVE';
              const targetSummary = describeFileTarget(f, batchNameById);
              return (
                '<div class="gpn-row is-clickable ' + (isAct ? 'is-cyan' : 'is-muted') + '" data-fid="' + esc(f.File_ID) + '" role="button" tabindex="0">' +
                  '<div class="gpn-row-main">' +
                    '<div class="gpn-row-body">' +
                      '<div class="gpn-row-head">' +
                        '<span class="gpn-row-id">' + esc(f.File_ID) + '</span>' +
                        '<span class="gpn-row-title">' + esc(f.Title) + '</span>' +
                        statusBadge(f.Status) +
                      '</div>' +
                      '<div class="gpn-row-meta">' +
                        '<span>' + esc(targetSummary) + '</span><span class="gpn-row-dot">&middot;</span>' +
                        '<span>' + esc(f.Subject || 'General') + '</span><span class="gpn-row-dot">&middot;</span>' +
                        '<span>' + esc(f.Category || 'NOTES') + '</span>' +
                      '</div>' +
                      '<div class="gpn-muted gpn-mt-sm" style="font-size:0.76rem;word-break:break-all"><code>' + esc(cleanKey) + '</code></div>' +
                    '</div>' +
                    '<div class="gpn-row-right"><span class="gpn-row-chev" aria-hidden="true">&rsaquo;</span></div>' +
                  '</div>' +
                  '<div class="gpn-row-foot">' +
                    '<div class="gpn-flex" style="gap:6px">' +
                      '<span class="gpn-badge gpn-badge-info">' + esc(f.View_Students || 0) + ' Viewed</span>' +
                      '<span class="gpn-badge gpn-badge-gold">' + esc(f.Download_Students || 0) + ' Downloaded</span>' +
                    '</div>' +
                    '<div class="gpn-row-links">' +
                      '<a class="sfDirectLink" href="' + esc(viewUrl) + '" target="_blank" rel="noopener noreferrer" style="color:var(--gpn-cyan-bright)">View (files.)</a>' +
                      '<a class="sfDirectLink" href="' + esc(dlUrl) + '" target="_blank" rel="noopener noreferrer" style="color:var(--gpn-amber-bright)">Download</a>' +
                    '</div>' +
                  '</div>' +
                '</div>'
              );
            }).join('') +
            '</div>'
          : empty('No public study files added yet.')) +
      '</div>';

    sweepBrokenImages(el);

    el.querySelector('#btnAddFile').addEventListener('click', () => openStudyFileModal(null, batches, () => renderStudyFilesTab(el, isAdmin)));

    el.querySelectorAll('.sfDirectLink').forEach((a) => {
      a.addEventListener('click', (e) => e.stopPropagation());
    });

    el.querySelectorAll('.gpn-row[data-fid]').forEach((row) => {
      const openAct = () => {
        const f = list.find((x) => x.File_ID === row.dataset.fid);
        if (!f) return;
        const cleanKey = cleanR2Client(f.R2_Path);
        const viewUrl = f.View_URL || ('https://files.guidedpathnoida.in/' + cleanKey);
        const dlUrl = f.Download_URL || ('https://download.guidedpathnoida.in/' + cleanKey);
        const targetSummary = describeFileTarget(f, batchNameById);
        const html =
          '<div class="gpn-act-summary">' +
            '<div class="gpn-row-head">' +
              '<span class="gpn-row-id">' + esc(f.File_ID) + '</span>' +
              '<span class="gpn-row-title">' + esc(f.Title) + '</span>' +
              statusBadge(f.Status) +
            '</div>' +
            '<div class="gpn-row-meta">' + esc(targetSummary) + ' &middot; ' + esc(f.Subject || 'General') + ' &middot; ' + esc(f.Category || 'NOTES') + '</div>' +
            '<div class="gpn-muted gpn-mt-sm" style="font-size:0.76rem;word-break:break-all"><code>' + esc(cleanKey) + '</code></div>' +
          '</div>' +
          '<div class="gpn-act-grid">' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm gpn-act-full" id="actSfStats">View Student Engagement Stats</button>' +
            '<a class="gpn-btn gpn-btn-outline gpn-btn-sm" href="' + esc(viewUrl) + '" target="_blank" rel="noopener noreferrer">Open (View)</a>' +
            '<a class="gpn-btn gpn-btn-gold gpn-btn-sm" href="' + esc(dlUrl) + '" target="_blank" rel="noopener noreferrer">Force Download</a>' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm' + (!isAdmin ? ' gpn-act-full' : '') + '" id="actSfEdit">Edit Study File</button>' +
            (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm" id="actSfDel">Delete File</button>' : '') +
          '</div>';
        openModal('Study File — ' + f.File_ID, html, { size: 'sm', centeredZoom: true });

        document.getElementById('actSfStats').addEventListener('click', () => openFileStatsModal(f.File_ID));
        document.getElementById('actSfEdit').addEventListener('click', () => openStudyFileModal(f, batches, () => renderStudyFilesTab(el, isAdmin)));
        const delBtn = document.getElementById('actSfDel');
        if (delBtn) {
          delBtn.addEventListener('click', async () => {
            const ok = await confirmDialog('Delete Study File?', 'Remove ' + f.File_ID + ' from portal list?', { danger: true });
            if (!ok) return;
            const dr = await GPN.api('offline.files.delete', { fileId: f.File_ID });
            if (dr.ok) { closeModal(true); toast('Deleted.', 'ok'); renderStudyFilesTab(el, isAdmin); }
            else toast(dr.error || 'Delete failed.', 'err');
          });
        }
      };
      row.addEventListener('click', openAct);
      row.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openAct(); } });
    });
  }

  async function openFileStatsModal(fileId) {
    openModal('Student Engagement — ' + fileId, loading('Loading student View vs. Download stats...'), { size: 'lg' });
    const r = await GPN.api('offline.files.stats', { fileId });
    const body = document.getElementById('gpnModalBody');
    if (!body) return;
    if (!r.ok) {
      body.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>';
      return;
    }
    const { file, activity, notOpened, summary } = r.data;
    body.innerHTML =
      '<div class="gpn-act-summary">' +
        '<div class="gpn-row-title">' + esc(file.Title) + '</div>' +
        '<div class="gpn-row-meta">' + esc(file.Scope_Label || file.Class || 'All Offline Students') + ' &middot; ' + esc(file.Subject || 'General') + ' &middot; <code>' + esc(cleanR2Client(file.R2_Path)) + '</code></div>' +
        '<div class="gpn-flex gpn-mt-sm">' +
          '<span class="gpn-badge gpn-badge-info">Opened: ' + esc(summary.openedCount) + '</span>' +
          '<span class="gpn-badge gpn-badge-gold">Downloaded: ' + esc(summary.downloadedCount) + '</span>' +
          '<span class="gpn-badge gpn-badge-warn">Not Yet Opened: ' + esc(summary.notOpenedCount) + '</span>' +
        '</div>' +
      '</div>' +

      '<h4 style="margin:12px 0 7px;color:var(--gpn-cyan-bright)">Engaged Students (' + activity.length + ')</h4>' +
      (activity.length
        ? '<div class="gpn-row-list gpn-mb">' +
          activity.map((a) =>
            '<div class="gpn-row is-ok">' +
              '<div class="gpn-row-main">' +
                '<div class="gpn-row-body">' +
                  '<div class="gpn-row-head">' +
                    '<span class="gpn-row-id">' + esc(a.Student_ID) + '</span>' +
                    '<span class="gpn-row-title">' + esc(a.Student_Name) + '</span>' +
                  '</div>' +
                  '<div class="gpn-row-meta">' +
                    '<span>' + esc(a.Class) + '</span><span class="gpn-row-dot">&middot;</span>' +
                    '<span>Viewed: ' + esc(a.View_Count) + (a.Viewed_At ? ' (' + esc(a.Viewed_At) + ')' : '') + '</span><span class="gpn-row-dot">&middot;</span>' +
                    '<span>Downloaded: ' + esc(a.Download_Count) + (a.Downloaded_At ? ' (' + esc(a.Downloaded_At) + ')' : '') + '</span>' +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>'
          ).join('') +
          '</div>'
        : empty('No student has opened or downloaded this file yet.')) +

      '<h4 style="margin:12px 0 7px;color:var(--gpn-amber-bright)">Not Yet Opened (' + notOpened.length + ')</h4>' +
      (notOpened.length
        ? '<div class="gpn-flex" style="gap:6px">' +
          notOpened.map((s) => '<span class="gpn-badge gpn-badge-info">' + esc(s.Student_Name) + ' (' + esc(s.Student_ID) + ' &middot; ' + esc(s.Class) + ')</span>').join('') +
          '</div>'
        : '<div class="gpn-alert gpn-alert-ok">Every eligible student has accessed this file.</div>');
  }

  function openStudyFileModal(file, batches, onSaved) {
    const isEdit = Boolean(file);
    const f = file || {};
    const initialClean = cleanR2Client(f.R2_Path || '');
    const selectedClassSet = new Set(parseArrayField(f.Target_Classes || f.targetClasses || f.Class));
    const selectedBatchSet = new Set(parseArrayField(f.Target_Batch_IDs || f.targetBatchIds).map((x) => x.toUpperCase()));

    const eligibleBatches = (Array.isArray(batches) ? batches : []).filter((b) => {
      const bid = String(b.Batch_ID || '').toUpperCase();
      return String(b.Status || '').toUpperCase() === 'ACTIVE' || selectedBatchSet.has(bid);
    });

    openModal(
      isEdit ? 'Edit Study File — ' + f.File_ID : 'Add Public Study File (R2)',
      '<form id="frmSf">' +
        '<div class="gpn-field"><label>File Title *</label><input class="gpn-input" id="sfTitle" value="' + esc(f.Title || '') + '" required></div>' +

        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Subject</label><input class="gpn-input" id="sfSub" value="' + esc(f.Subject || '') + '" placeholder="e.g. English Grammar / Mathematics"></div>' +
          '<div class="gpn-field"><label>Category</label><select class="gpn-select" id="sfCat">' +
            ['NOTES', 'WORKSHEET', 'PYQ', 'FORMULA', 'SYLLABUS', 'OTHER'].map((c) => '<option value="' + c + '"' + ((f.Category || 'NOTES') === c ? ' selected' : '') + '>' + c + '</option>').join('') +
          '</select></div>' +
        '</div>' +

        '<div class="gpn-alert gpn-mt-sm" style="padding:8px 11px;font-size:0.78rem;margin-bottom:0">' +
          '<strong>Flexible Visibility:</strong> Select <strong>Class(es) only</strong>, <strong>Batch(es) only</strong>, <strong>Both</strong>, or leave both blank for <strong>All Offline Students</strong>. Students added to a selected batch in the future automatically see all active historical files for that batch.' +
        '</div>' +

        '<div class="gpn-field gpn-mt-sm">' +
          '<div class="gpn-between" style="margin-bottom:5px">' +
            '<label style="margin:0">Target Classes (Optional — Multi-Select)</label>' +
            '<div class="gpn-flex" style="gap:5px">' +
              '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs" id="btnSfClsAll">All</button>' +
              '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs" id="btnSfClsClr">Clear</button>' +
            '</div>' +
          '</div>' +
          '<div class="gpn-day-pills" id="sfClassesWrap" style="max-height:130px;overflow-y:auto">' +
            LOCKED_CLASSES.map((c) => {
              const chk = selectedClassSet.has(c);
              return '<label class="gpn-day-pill' + (chk ? ' checked' : '') + '" style="font-size:0.78rem"><input type="checkbox" class="sfClsChk" value="' + esc(c) + '"' + (chk ? ' checked' : '') + '> ' + esc(c) + '</label>';
            }).join('') +
          '</div>' +
        '</div>' +

        '<div class="gpn-field gpn-mt-sm">' +
          '<div class="gpn-between" style="margin-bottom:5px">' +
            '<label style="margin:0">Target Offline Batches (Optional — Multi-Select)</label>' +
            (eligibleBatches.length ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs" id="btnSfBatClr">Clear</button>' : '') +
          '</div>' +
          (eligibleBatches.length
            ? '<div class="gpn-day-pills" id="sfBatchesWrap" style="max-height:140px;overflow-y:auto">' +
              eligibleBatches.map((b) => {
                const bid = String(b.Batch_ID || '').toUpperCase();
                const chk = selectedBatchSet.has(bid);
                const lbl = b.Batch_Name + (b.Tagline ? ' — ' + b.Tagline : '') + (b.Class ? ' (' + b.Class + ')' : '');
                return '<label class="gpn-day-pill' + (chk ? ' checked' : '') + '" style="font-size:0.78rem"><input type="checkbox" class="sfBatChk" value="' + esc(bid) + '"' + (chk ? ' checked' : '') + '> ' + esc(lbl) + '</label>';
              }).join('') +
              '</div>'
            : '<div class="gpn-muted" style="font-size:0.78rem">No active offline batches created yet.</div>') +
          '<div id="sfScopePreview" class="gpn-muted gpn-mt-sm" style="font-size:0.76rem;color:var(--gpn-cyan-bright)"></div>' +
        '</div>' +

        '<div class="gpn-field gpn-mt-sm">' +
          '<label>Relative R2 Path * (full URL or bare domain auto-stripped)</label>' +
          '<input class="gpn-input" id="sfPath" value="' + esc(initialClean) + '" placeholder="class-10/maths/ch1-notes.pdf" required>' +
        '</div>' +
        '<div id="sfDualPreview" class="gpn-act-summary gpn-mt-sm" style="margin-bottom:0;font-size:0.78rem"></div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Description</label><textarea class="gpn-textarea" id="sfDesc" rows="2">' + esc(f.Description || '') + '</textarea></div>' +
        (isEdit
          ? '<div class="gpn-field gpn-mt-sm"><label>Status</label><select class="gpn-select" id="sfSt"><option value="ACTIVE"' + (f.Status === 'ACTIVE' ? ' selected' : '') + '>ACTIVE</option><option value="INACTIVE"' + (f.Status === 'INACTIVE' ? ' selected' : '') + '>INACTIVE</option></select></div>'
          : '') +
        '<button type="submit" class="gpn-btn gpn-btn-gold gpn-btn-block gpn-mt" id="btnSaveSf">Save Study File</button>' +
      '</form>',
      { size: 'md' }
    );

    const scopePrev = document.getElementById('sfScopePreview');
    function refreshScopePreview() {
      const cls = Array.from(document.querySelectorAll('.sfClsChk:checked')).map((c) => c.value);
      const bats = Array.from(document.querySelectorAll('.sfBatChk:checked')).map((c) => c.value);
      if (!scopePrev) return;
      if (!cls.length && !bats.length) {
        scopePrev.textContent = 'Visibility: All Active Offline / Both Students (no class or batch restriction).';
      } else {
        const parts = [];
        if (cls.length) parts.push(cls.length + ' Class(es): ' + cls.join(', '));
        if (bats.length) parts.push(bats.length + ' Batch(es): ' + bats.join(', '));
        scopePrev.textContent = 'Visible to students matching -> ' + parts.join(' OR ');
      }
    }

    document.querySelectorAll('.sfClsChk, .sfBatChk').forEach((chk) => {
      chk.addEventListener('change', () => {
        if (chk.parentElement) chk.parentElement.classList.toggle('checked', chk.checked);
        refreshScopePreview();
      });
    });

    const btnClsAll = document.getElementById('btnSfClsAll');
    if (btnClsAll) {
      btnClsAll.addEventListener('click', () => {
        document.querySelectorAll('.sfClsChk').forEach((c) => { c.checked = true; if (c.parentElement) c.parentElement.classList.add('checked'); });
        refreshScopePreview();
      });
    }
    const btnClsClr = document.getElementById('btnSfClsClr');
    if (btnClsClr) {
      btnClsClr.addEventListener('click', () => {
        document.querySelectorAll('.sfClsChk').forEach((c) => { c.checked = false; if (c.parentElement) c.parentElement.classList.remove('checked'); });
        refreshScopePreview();
      });
    }
    const btnBatClr = document.getElementById('btnSfBatClr');
    if (btnBatClr) {
      btnBatClr.addEventListener('click', () => {
        document.querySelectorAll('.sfBatChk').forEach((c) => { c.checked = false; if (c.parentElement) c.parentElement.classList.remove('checked'); });
        refreshScopePreview();
      });
    }
    refreshScopePreview();

    const pathInp = document.getElementById('sfPath');
    const prevBox = document.getElementById('sfDualPreview');

    function updateDualPreview() {
      const key = cleanR2Client(pathInp.value);
      if (!key) {
        prevBox.innerHTML = '<div class="gpn-muted">Paste any R2 key, <code>files.guidedpathnoida.in/...</code>, or <code>download.guidedpathnoida.in/...</code> link to preview both live endpoints.</div>';
        return;
      }
      const vUrl = 'https://files.guidedpathnoida.in/' + key;
      const dUrl = 'https://download.guidedpathnoida.in/' + key;
      prevBox.innerHTML =
        '<div style="font-weight:700;color:var(--gpn-cyan-bright);margin-bottom:4px">Saved Relative Key: <code>' + esc(key) + '</code></div>' +
        '<div style="word-break:break-all;margin-bottom:3px"><strong style="color:var(--gpn-cyan-bright)">View:</strong> <a href="' + esc(vUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(vUrl) + '</a></div>' +
        '<div style="word-break:break-all"><strong style="color:var(--gpn-amber-bright)">Download:</strong> <a href="' + esc(dUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(dUrl) + '</a></div>';
    }
    pathInp.addEventListener('input', updateDualPreview);
    updateDualPreview();

    document.getElementById('frmSf').addEventListener('submit', async (e) => {
      e.preventDefault();
      const cleaned = cleanR2Client(pathInp.value);
      if (!cleaned) { toast('Enter a valid R2 object key.', 'warn'); return; }
      const targetClasses = Array.from(document.querySelectorAll('.sfClsChk:checked')).map((c) => c.value);
      const targetBatchIds = Array.from(document.querySelectorAll('.sfBatChk:checked')).map((c) => c.value);
      const data = {
        Title: document.getElementById('sfTitle').value.trim(),
        Class: targetClasses.join(', '),
        Target_Classes: targetClasses,
        targetClasses: targetClasses,
        Target_Batch_IDs: targetBatchIds,
        targetBatchIds: targetBatchIds,
        Category: document.getElementById('sfCat').value,
        Subject: document.getElementById('sfSub').value.trim(),
        R2_Path: cleaned,
        Description: document.getElementById('sfDesc').value.trim()
      };
      if (isEdit) data.Status = document.getElementById('sfSt').value;
      const btn = document.getElementById('btnSaveSf');
      btn.disabled = true;
      const r = isEdit
        ? await GPN.api('offline.files.update', { fileId: f.File_ID, patch: data })
        : await GPN.api('offline.files.create', data);
      btn.disabled = false;
      if (r.ok) { closeModal(true); toast('Study file saved.', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Save failed.', 'err');
    });
  }

  /* ==========================================================================
   * TAB 6: LIVE CALENDARS (SLEEK ROWS, SHARE SCHEDULE PAGE & AUTO-SAVE FIX)
   * ========================================================================== */
  function openShareSchedulePopup() {
    const waText = 'Check Guided Path Noida Today\'s Live Class Schedule (IST) & Add to Your Google Calendar: ' + SCHEDULE_PUBLIC_URL;
    const waHref = 'https://wa.me/?text=' + encodeURIComponent(waText);
    const html =
      '<div class="gpn-act-summary is-gold">' +
        '<div class="gpn-row-title">Public Live Schedule Page</div>' +
        '<div class="gpn-muted gpn-mt-sm" style="word-break:break-all;font-size:0.8rem"><code>' + esc(SCHEDULE_PUBLIC_URL) + '</code></div>' +
        '<div class="gpn-muted gpn-mt-sm" style="font-size:0.78rem">Students &amp; parents can check today\'s live IST classes and tap "Add to My Google Calendar" for automatic class reminders.</div>' +
      '</div>' +
      '<div class="gpn-act-grid">' +
        '<a class="gpn-btn gpn-btn-ok gpn-btn-sm" href="' + esc(waHref) + '" target="_blank" rel="noopener noreferrer">Share on WhatsApp</a>' +
        '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="actCopyPubSched">Copy Public Link</button>' +
        '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="actCopyEmbSched">Copy Embed URL</button>' +
        '<a class="gpn-btn gpn-btn-gold gpn-btn-sm" href="' + esc(SCHEDULE_PUBLIC_URL) + '" target="_blank" rel="noopener noreferrer">Open Schedule</a>' +
      '</div>';
    openModal('Share Live Schedule Page', html, { size: 'sm', centeredZoom: true });
    document.getElementById('actCopyPubSched').addEventListener('click', () => copyText(SCHEDULE_PUBLIC_URL, 'Public schedule URL copied.'));
    document.getElementById('actCopyEmbSched').addEventListener('click', () => copyText(SCHEDULE_EMBED_URL, 'Blogger embed URL copied.'));
  }

  async function renderCalendarsTab(el, isAdmin) {
    el.innerHTML = skeletonRows(4);
    const [calRes, todayRes, admRes] = await Promise.all([
      GPN.api('offline.calendars.list', {}),
      GPN.api('offline.calendars.today', {}),
      GPN.api('master.admins.list')
    ]);
    const cals = (calRes.ok && calRes.data && calRes.data.calendars) || [];
    const liveCards = (todayRes.ok && todayRes.data && todayRes.data.calendars) || [];
    const todayFullLabel = (todayRes.ok && todayRes.data && todayRes.data.todayFullLabel) || todayISTStr();
    const admins = ((admRes.ok && admRes.data && admRes.data.admins) || [])
      .filter((a) => String(a.Admin_Status || a.status || '').toUpperCase() === 'ACTIVE');

    el.innerHTML =
      '<div class="gpn-card gpn-card-gold gpn-mb">' +
        '<div class="gpn-card-header">' +
          '<div>' +
            '<div style="font-size:0.72rem;letter-spacing:0.08em;text-transform:uppercase;color:var(--gpn-muted)">Today\'s Live Schedule (IST)</div>' +
            '<h3 class="gpn-card-title" style="margin:2px 0 0">' + r2Ico(ICONS.calendars, 'icon-class-schedules', 'gpn-r2-ico-md') + '<span>' + esc(todayFullLabel) + '</span></h3>' +
          '</div>' +
          '<div class="gpn-flex">' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnCalRefresh">Refresh Live</button>' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnShareSched">Share Schedule Page</button>' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnCopyCalEmbed">Copy Embed URL</button>' +
            (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnAddCal">+ Connect Calendar</button>' : '') +
          '</div>' +
        '</div>' +
        '<p class="gpn-muted" style="margin-top:0;font-size:0.8rem">Manage events directly inside Google Calendar — strictly current-day IST classes appear live here and on <code>schedule.html</code> with 1-tap student calendar subscription.</p>' +
        (liveCards.length
          ? '<div class="gpn-grid gpn-grid-2">' +
            liveCards.map((card) => {
              const accent = card.Embed_Color || '#38BDF8';
              return (
                '<div class="gpn-card" style="padding:13px;margin:0;border-top:3px solid ' + esc(accent) + '">' +
                  '<div class="gpn-between" style="align-items:center;margin-bottom:10px">' +
                    '<div style="min-width:0">' +
                      '<div style="font-weight:800;font-size:0.98rem;color:#FFFFFF">' + esc(card.Title) + '</div>' +
                      '<div class="gpn-muted" style="font-size:0.76rem">' + esc(card.Subtitle || "Today's schedule — live from calendar") + '</div>' +
                    '</div>' +
                    '<span class="gpn-live-dot" style="--dot-clr:' + esc(accent) + '"></span>' +
                  '</div>' +
                  (card.error
                    ? '<div class="gpn-alert gpn-alert-err" style="font-size:0.8rem;margin:0">' + esc(card.error) + '</div>'
                    : (card.events && card.events.length
                      ? '<div class="gpn-row-list">' +
                        card.events.map((ev) =>
                          '<div class="gpn-cal-slot" style="--slot-clr:' + esc(accent) + '">' +
                            '<div class="gpn-cal-slot-title">' + esc(ev.title) + '</div>' +
                            '<div class="gpn-cal-slot-time">' + esc(ev.timeLabel) + '</div>' +
                            (ev.location ? '<div class="gpn-muted" style="font-size:0.76rem;margin-top:2px">' + esc(ev.location) + '</div>' : '') +
                          '</div>'
                        ).join('') +
                        '</div>'
                      : '<div class="gpn-center gpn-muted" style="padding:16px 8px;border-radius:4px;background:rgba(255,255,255,0.03)">No classes scheduled today</div>')) +
                '</div>'
              );
            }).join('') +
            '</div>'
          : empty('No Google Calendars connected yet. Tap "+ Connect Calendar" to add faculty calendars.')) +
      '</div>' +

      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + r2Ico(ICONS.calendars, 'icon-class-schedules', 'gpn-r2-ico-md') + '<span>Connected Faculty Calendars (' + cals.length + ')</span></h3>' +
        '</div>' +
        '<div class="gpn-strip-bar"><span>Tap any faculty calendar row to Edit, Copy 1-Tap Subscribe Link, or Disconnect</span></div>' +
        (cals.length
          ? '<div class="gpn-row-list">' +
            cals.map((c) => {
              const isAct = String(c.Status || 'ACTIVE').toUpperCase() === 'ACTIVE';
              const clr = c.Embed_Color || '#38BDF8';
              return (
                '<div class="gpn-row is-clickable ' + (isAct ? 'is-cyan' : 'is-muted') + '" style="border-left-color:' + esc(clr) + '" data-cid="' + esc(c.Calendar_ID) + '" role="button" tabindex="0">' +
                  '<div class="gpn-row-main">' +
                    '<div class="gpn-row-body">' +
                      '<div class="gpn-row-head">' +
                        '<span class="gpn-row-id">' + esc(c.Calendar_ID) + '</span>' +
                        '<span class="gpn-row-title">' + esc(c.Title) + '</span>' +
                        statusBadge(c.Status) +
                      '</div>' +
                      (c.Subtitle ? '<div class="gpn-row-sub">' + esc(c.Subtitle) + '</div>' : '') +
                      '<div class="gpn-row-meta">' +
                        '<span>Order: ' + esc(c.Display_Order || 10) + '</span><span class="gpn-row-dot">&middot;</span>' +
                        (c.Teacher_Name ? '<span>' + esc(c.Teacher_Name) + '</span><span class="gpn-row-dot">&middot;</span>' : '') +
                        '<span style="word-break:break-all">' + esc(c.Calendar_Email_Or_ID || c.ICS_URL || '-') + '</span>' +
                      '</div>' +
                    '</div>' +
                    '<div class="gpn-row-right"><span class="gpn-row-chev" aria-hidden="true">&rsaquo;</span></div>' +
                  '</div>' +
                '</div>'
              );
            }).join('') +
            '</div>'
          : empty('No connected calendars yet.')) +
      '</div>';

    sweepBrokenImages(el);

    el.querySelector('#btnCalRefresh').addEventListener('click', async () => {
      const btn = el.querySelector('#btnCalRefresh');
      btn.disabled = true;
      await GPN.api('offline.calendars.today', { forceRefresh: true });
      btn.disabled = false;
      toast('Live Google Calendar feed refreshed.', 'ok');
      renderCalendarsTab(el, isAdmin);
    });

    el.querySelector('#btnShareSched').addEventListener('click', async () => {
      if (navigator.share) {
        try {
          await navigator.share({
            title: 'Guided Path Noida — Live Class Schedule',
            text: "Check today's live IST class timings at Guided Path Noida & subscribe to your teacher's calendar:",
            url: SCHEDULE_PUBLIC_URL
          });
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
      openShareSchedulePopup();
    });

    el.querySelector('#btnCopyCalEmbed').addEventListener('click', () => {
      copyText(SCHEDULE_EMBED_URL, 'Copied Blogger embed URL: ' + SCHEDULE_EMBED_URL);
    });

    const addBtn = el.querySelector('#btnAddCal');
    if (addBtn) addBtn.addEventListener('click', () => openCalModal(null, admins, () => renderCalendarsTab(el, isAdmin)));

    el.querySelectorAll('.gpn-row[data-cid]').forEach((row) => {
      const openAct = () => {
        const c = cals.find((x) => x.Calendar_ID === row.dataset.cid);
        if (!c) return;
        const gSub = buildGoogleSubscribeUrl(c.Calendar_Email_Or_ID);
        const icsUrl = buildGoogleIcsUrl(c);
        const html =
          '<div class="gpn-act-summary" style="border-left-color:' + esc(c.Embed_Color || '#38BDF8') + '">' +
            '<div class="gpn-row-head">' +
              '<span class="gpn-row-id">' + esc(c.Calendar_ID) + '</span>' +
              '<span class="gpn-row-title">' + esc(c.Title) + '</span>' +
              statusBadge(c.Status) +
            '</div>' +
            (c.Subtitle ? '<div class="gpn-row-sub">' + esc(c.Subtitle) + '</div>' : '') +
            '<div class="gpn-muted gpn-mt-sm" style="font-size:0.76rem;word-break:break-all">' + esc(c.Calendar_Email_Or_ID || c.ICS_URL || '-') + '</div>' +
          '</div>' +
          '<div class="gpn-act-grid">' +
            (gSub ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="actCopyGSub">Copy Google Sub Link</button>' : '') +
            (icsUrl ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="actCopyIcs">Copy .ics Feed</button>' : '') +
            (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="actEdCal">Edit Calendar</button>' : '') +
            (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm" id="actDelCal">Remove Calendar</button>' : '') +
          '</div>';
        openModal('Calendar — ' + c.Calendar_ID, html, { size: 'sm', centeredZoom: true });

        const gBtn = document.getElementById('actCopyGSub');
        if (gBtn) gBtn.addEventListener('click', () => copyText(gSub, 'Google Calendar 1-tap subscribe URL copied.'));
        const iBtn = document.getElementById('actCopyIcs');
        if (iBtn) iBtn.addEventListener('click', () => copyText(icsUrl, 'Public .ics link copied.'));
        const eBtn = document.getElementById('actEdCal');
        if (eBtn) eBtn.addEventListener('click', () => openCalModal(c, admins, () => renderCalendarsTab(el, isAdmin)));
        const dBtn = document.getElementById('actDelCal');
        if (dBtn) {
          dBtn.addEventListener('click', async () => {
            const ok = await confirmDialog('Remove Calendar?', 'Disconnect ' + c.Calendar_ID + ' from live schedule?', { danger: true });
            if (!ok) return;
            const r = await GPN.api('offline.calendars.delete', { calendarId: c.Calendar_ID });
            if (r.ok) { closeModal(true); toast('Calendar removed.', 'ok'); renderCalendarsTab(el, isAdmin); }
            else toast(r.error || 'Delete failed.', 'err');
          });
        }
      };
      row.addEventListener('click', openAct);
      row.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openAct(); } });
    });
  }

  /* TAB 6 PREMATURE AUTO-SAVE FIX:
     - Zero blur / change / paste submit triggers
     - Enter key inside inputs never auto-submits prematurely on Android soft keyboard
     - Saves STRICTLY on explicit Save Calendar button click */
  function openCalModal(cal, admins, onSaved) {
    const isEdit = Boolean(cal);
    const c = cal || {};
    openModal(
      isEdit ? 'Edit Connected Calendar — ' + c.Calendar_ID : 'Connect Faculty Google Calendar',
      '<form id="frmCal" novalidate>' +
        '<div class="gpn-field">' +
          '<label for="clTitle">Teacher / Card Display Title *</label>' +
          '<input class="gpn-input" id="clTitle" value="' + esc(c.Title || '') + '" placeholder="e.g. Rishu Mam Batch Timings (Live)" autocomplete="off">' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm">' +
          '<label for="clEmail">Google Calendar ID (or Public .ics URL) *</label>' +
          '<input class="gpn-input" id="clEmail" value="' + esc(c.Calendar_Email_Or_ID || c.ICS_URL || '') + '" placeholder="e.g. abc123@group.calendar.google.com" autocomplete="off">' +
          '<div class="gpn-muted" style="font-size:0.74rem;margin-top:4px">Ensure "Make available to public" is enabled in Google Calendar settings. Nothing is saved until you tap Save Calendar below.</div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm">' +
          '<label for="clSub">Card Subtitle</label>' +
          '<input class="gpn-input" id="clSub" value="' + esc(c.Subtitle || "Today's schedule — live from calendar") + '" autocomplete="off">' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label for="clTid">Linked Faculty (Optional)</label><select class="gpn-select" id="clTid"><option value="">-- Optional --</option>' +
            admins.map((a) => '<option value="' + esc(a.Admin_ID) + '"' + (c.Teacher_ID === a.Admin_ID ? ' selected' : '') + '>' + esc(a.Display_Name) + ' (' + esc(a.Admin_ID) + ')</option>').join('') +
          '</select></div>' +
          '<div class="gpn-field"><label for="clClr">Accent Color</label><input class="gpn-input" type="color" id="clClr" value="' + esc(c.Embed_Color || '#0891B2') + '" style="height:44px;padding:4px"></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label for="clOrd">Display Order</label><input class="gpn-input" type="number" id="clOrd" value="' + esc(c.Display_Order || 10) + '"></div>' +
          (isEdit ? '<div class="gpn-field"><label for="clSt">Status</label><select class="gpn-select" id="clSt"><option value="ACTIVE"' + (c.Status === 'ACTIVE' ? ' selected' : '') + '>ACTIVE</option><option value="INACTIVE"' + (c.Status === 'INACTIVE' ? ' selected' : '') + '>INACTIVE</option></select></div>' : '') +
        '</div>' +
        '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-block gpn-mt" id="btnSaveCal">' + (isEdit ? 'Save Calendar Changes' : 'Save Calendar & Go Live') + '</button>' +
      '</form>',
      { size: 'md' }
    );

    const form = document.getElementById('frmCal');
    const saveBtn = document.getElementById('btnSaveCal');

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
    form.querySelectorAll('input').forEach((inp) => {
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          inp.blur();
        }
      });
    });

    let saving = false;
    saveBtn.addEventListener('click', async () => {
      if (saving) return;
      const title = document.getElementById('clTitle').value.trim();
      const rawIdOrUrl = document.getElementById('clEmail').value.trim();
      if (!title) { toast('Please enter a Teacher / Card Display Title.', 'warn'); return; }
      if (!rawIdOrUrl) { toast('Please enter the Google Calendar ID or Public .ics URL.', 'warn'); return; }

      const tid = document.getElementById('clTid').value;
      const admObj = admins.find((a) => a.Admin_ID === tid);
      saving = true;
      saveBtn.disabled = true;
      saveBtn.textContent = 'Saving...';

      const r = await GPN.api('offline.calendars.save', {
        Calendar_ID: isEdit ? c.Calendar_ID : '',
        Title: title,
        Subtitle: document.getElementById('clSub').value.trim(),
        Teacher_ID: tid,
        Teacher_Name: admObj ? admObj.Display_Name : '',
        Calendar_Email_Or_ID: rawIdOrUrl,
        Embed_Color: document.getElementById('clClr').value,
        Display_Order: Number(document.getElementById('clOrd').value || 10),
        Status: isEdit ? document.getElementById('clSt').value : 'ACTIVE'
      });

      saving = false;
      saveBtn.disabled = false;
      saveBtn.textContent = isEdit ? 'Save Calendar Changes' : 'Save Calendar & Go Live';

      if (r.ok) {
        closeModal(true);
        if (r.data && r.data.feedError) {
          toast('Saved, but calendar feed check warned: ' + r.data.feedError, 'warn');
        } else {
          toast('Calendar live! ' + ((r.data && r.data.todayCount) || 0) + ' class(es) found for today.', 'ok');
        }
        if (onSaved) onSaved();
      } else {
        toast(r.error || 'Save failed.', 'err');
      }
    });
  }

  /* ==========================================================================
   * REGISTER MODULE
   * ========================================================================== */
  window.GPN_MODULES = window.GPN_MODULES || {};
  window.GPN_MODULES['admin-offline'] = { render };
})();
