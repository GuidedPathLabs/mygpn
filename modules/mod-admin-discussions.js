/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.5.12 — VPS Copy & Option A SVG)
 * File: gpn-hub/modules/mod-admin-discussions.js
 * Module: admin-discussions
 * Student Discussions Moderation Hub (Cloudflare D1 via Contabo VPS HMAC Bridge):
 *   - 4 clickable KPIs, Date (dd-MMM-yyyy) / Class / Label / Unanswered Filters
 *   - Bulk Moderation Bar (Approve / Spam / Delete) + Single Card Actions
 *   - Thread Viewer Modal with Official Teacher Reply (T0001 / ADMIN / TEACHER)
 *   - Mute Sender (7d / 30d) on hashed fingerprint
 *   - Blogger Label Importer (server-proxied), Safe Checklist Label Removal,
 *     4 Theme Presets, Turnstile Submission Config, Edge Sync & D1 SQL Cleaner
 *   - Strictly Option A 2px-stroke inline SVGs, 4px brick UI, zero diagonal arrows,
 *     and zero legacy Apps Script / Sheets wording.
 * ============================================================================ */

(function () {
  'use strict';

  const {
    esc, classOptionsHtml, statusBadge, toast, openModal, closeModal,
    confirm: confirmDialog, loading, empty, skeletonCards
  } = GPN.ui;

  const THEME_PRESETS = {
    gpn_navy_gold: { name: 'GPN Navy & Gold (Default)', bg: '#0A192F', surface: '#112240', accent: '#FACC15', text: '#EDF4FF' },
    midnight_cyan: { name: 'Midnight Cyan', bg: '#071324', surface: '#0F2544', accent: '#22D3EE', text: '#E2EEFF' },
    clean_light: { name: 'Clean Light Paper', bg: '#FFFFFF', surface: '#F8FAFC', accent: '#0A192F', text: '#111827' },
    high_contrast: { name: 'High Contrast Gold', bg: '#050B16', surface: '#101D33', accent: '#FDE047', text: '#FFFFFF' }
  };

  /* Option A: Crisp 2px-Stroke Inline Vector Icons (Inherit currentColor) */
  const SVG_PATHS = {
    message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
    pin: '<line x1="12" y1="17" x2="12" y2="22"/><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"/>',
    tag: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    slash: '<circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
    palette: '<circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
    alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>'
  };

  function svgIco(name, cls) {
    const p = SVG_PATHS[name] || SVG_PATHS.message;
    return '<svg class="gpn-svg-ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }

  function normalizeLabels(raw) {
    if (Array.isArray(raw)) {
      return raw.map((x) => String(x || '').trim()).filter(Boolean);
    }
    const s = String(raw || '').trim();
    if (!s) return [];
    if (s.startsWith('[')) {
      try {
        const arr = JSON.parse(s);
        return Array.isArray(arr) ? arr.map((x) => String(x || '').trim()).filter(Boolean) : [];
      } catch (e) {
        return [];
      }
    }
    return s.split(',').map((x) => x.trim()).filter(Boolean);
  }

  function dedupeLabels(list) {
    const seen = new Set();
    const out = [];
    (Array.isArray(list) ? list : []).forEach((item) => {
      const val = String(item || '').trim();
      if (!val) return;
      const key = val.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        out.push(val);
      }
    });
    return out;
  }

  function parseThemeObj(raw) {
    if (raw && typeof raw === 'object') return raw;
    const s = String(raw || '').trim();
    if (!s) return Object.assign({ key: 'gpn_navy_gold' }, THEME_PRESETS.gpn_navy_gold);
    try {
      const parsed = JSON.parse(s);
      if (parsed && typeof parsed === 'object') return parsed;
    } catch (e) {}
    return Object.assign({ key: 'gpn_navy_gold' }, THEME_PRESETS.gpn_navy_gold);
  }

  /* ==========================================================================
   * MODULE ENTRY POINT
   * ========================================================================== */
  async function render(container, user) {
    const role = user && user.role ? String(user.role).toUpperCase() : 'TEACHER';
    const isSuper = role === 'SUPER_ADMIN';
    const isAdmin = isSuper || role === 'ADMIN';
    let activeTab = 'queue';

    container.innerHTML =
      '<div class="gpn-tabs">' +
        '<button type="button" class="gpn-tab-btn active" data-tab="queue">' + svgIco('message') + '<span>Moderation &amp; Replies</span></button>' +
        (isAdmin ? '<button type="button" class="gpn-tab-btn" data-tab="settings">' + svgIco('settings') + '<span>Labels, Theme &amp; D1 Sync</span></button>' : '') +
      '</div>' +
      '<div id="discBody">' + skeletonCards(3) + '</div>';

    const bodyEl = container.querySelector('#discBody');

    container.querySelectorAll('.gpn-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        container.querySelectorAll('.gpn-tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        loadTab();
      });
    });

    function loadTab() {
      if (activeTab === 'queue') return renderQueueTab(bodyEl, isAdmin, user);
      if (activeTab === 'settings' && isAdmin) return renderSettingsTab(bodyEl, isSuper);
    }

    loadTab();
  }

  /* ==========================================================================
   * TAB 1: KPI BAR, FILTERS, MODERATION CARDS & THREAD VIEWER
   * ========================================================================== */
  async function renderQueueTab(el, isAdmin, user) {
    let page = 1;
    const PAGE_SIZE = 25;
    const selectedIds = new Set();

    const setRes = await GPN.api('discussions.settings.get');
    const sd = (setRes.ok && setRes.data) || {};
    const labels = dedupeLabels(normalizeLabels(sd.eligibleLabels || sd.eligible_labels));
    const bridgeReady = Boolean(setRes.ok && (sd.bridgeConfigured ?? sd.bridge_configured));

    el.innerHTML =
      (!bridgeReady
        ? '<div class="gpn-alert gpn-alert-warn" style="display:flex;align-items:flex-start;gap:8px">' +
            svgIco('alert', 'gpn-svg-ico-sm') +
            '<span>Cloudflare D1 Admin Bridge secret is not configured yet in Contabo VPS <code>/opt/gpn-api/.env</code> (<code>CF_D1_ADMIN_BRIDGE_SECRET</code> paired with Worker secret <code>DISCUSSIONS_ADMIN_SECRET</code>).</span>' +
          '</div>'
        : '') +

      '<div id="discKpiWrap" class="gpn-grid gpn-grid-4 gpn-mb">' +
        '<div class="gpn-kpi" data-qf="PENDING" style="cursor:pointer"><div class="gpn-kpi-label">Pending Review</div><div class="gpn-kpi-value" id="kpiPend">—</div><div class="gpn-kpi-sub">Tap to review</div></div>' +
        '<div class="gpn-kpi" data-qf="APPROVED" style="cursor:pointer"><div class="gpn-kpi-label">Approved Live</div><div class="gpn-kpi-value" id="kpiApp">—</div><div class="gpn-kpi-sub">Visible on Blogger</div></div>' +
        '<div class="gpn-kpi" data-qf="UNANSWERED" style="cursor:pointer"><div class="gpn-kpi-label">Unanswered Questions</div><div class="gpn-kpi-value" id="kpiUnans">—</div><div class="gpn-kpi-sub">Needs Teacher Reply</div></div>' +
        '<div class="gpn-kpi" data-qf="ALL" style="cursor:pointer"><div class="gpn-kpi-label">Official Teacher Replies</div><div class="gpn-kpi-value" id="kpiTch">—</div><div class="gpn-kpi-sub">Verified Faculty Answers</div></div>' +
      '</div>' +

      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + svgIco('message') + '<span>Student Discussions Queue</span></h3>' +
          '<div class="gpn-flex">' +
            (isAdmin
              ? '<div id="discBulkBar" class="gpn-flex gpn-hidden">' +
                  '<span class="gpn-badge gpn-badge-gold"><span id="discSelCnt">0</span> selected</span>' +
                  '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-xs btnBulkMod" data-act="APPROVE">' + svgIco('check', 'gpn-svg-ico-xs') + '<span>Approve</span></button>' +
                  '<button type="button" class="gpn-btn gpn-btn-warn gpn-btn-xs btnBulkMod" data-act="SPAM">Spam</button>' +
                  '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnBulkMod" data-act="DELETE">' + svgIco('trash', 'gpn-svg-ico-xs') + '<span>Delete</span></button>' +
                '</div>'
              : '') +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnDiscRef">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Refresh</span></button>' +
          '</div>' +
        '</div>' +

        '<div class="gpn-filter-bar gpn-mb">' +
          '<select class="gpn-select" id="fDcStatus" style="max-width:135px">' +
            '<option value="PENDING">PENDING</option><option value="APPROVED">APPROVED</option>' +
            '<option value="ALL">ALL</option><option value="REJECTED">REJECTED</option>' +
            '<option value="SPAM">SPAM</option><option value="DELETED">DELETED</option>' +
          '</select>' +
          '<select class="gpn-select" id="fDcClass" style="max-width:140px">' + classOptionsHtml('ALL', { includeAll: true }) + '</select>' +
          '<select class="gpn-select" id="fDcLabel" style="max-width:180px"><option value="">All Blogger Labels</option>' +
            labels.map((l) => '<option value="' + esc(l) + '">' + esc(l) + '</option>').join('') +
          '</select>' +
          '<input class="gpn-input" id="fDcFrom" placeholder="From (dd-MMM-yyyy)" style="max-width:145px">' +
          '<input class="gpn-input" id="fDcTo" placeholder="To (dd-MMM-yyyy)" style="max-width:145px">' +
          '<input class="gpn-input" id="fDcSearch" placeholder="Search text or student..." style="max-width:190px">' +
          '<label class="gpn-flex" style="font-size:0.8rem;cursor:pointer"><input type="checkbox" id="fDcUnans"> Unanswered only</label>' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnDcFilter">Filter</button>' +
        '</div>' +

        '<div id="discListWrap">' + skeletonCards(3) + '</div>' +
      '</div>';

    function updateBulkBar() {
      const bar = el.querySelector('#discBulkBar');
      if (!bar) return;
      const cnt = el.querySelector('#discSelCnt');
      if (cnt) cnt.textContent = String(selectedIds.size);
      bar.classList.toggle('gpn-hidden', selectedIds.size === 0);
    }

    async function loadKpis() {
      const kr = await GPN.api('discussions.admin.kpis', {}, { silentAuthRedirect: true });
      if (!kr.ok || !kr.data) return;
      const k = kr.data.kpis || kr.data || {};
      const pEl = el.querySelector('#kpiPend');
      const aEl = el.querySelector('#kpiApp');
      const uEl = el.querySelector('#kpiUnans');
      const tEl = el.querySelector('#kpiTch');
      if (pEl) pEl.textContent = String(k.pending ?? 0);
      if (aEl) aEl.textContent = String(k.approved ?? 0);
      if (uEl) uEl.textContent = String(k.unanswered_questions ?? k.unansweredQuestions ?? 0);
      if (tEl) tEl.textContent = String(k.official_teacher_replies ?? k.officialTeacherReplies ?? 0);
    }

    async function refreshAll() {
      await Promise.all([loadKpis(), loadList()]);
    }

    async function loadList() {
      const wrap = el.querySelector('#discListWrap');
      wrap.innerHTML = skeletonCards(3);
      selectedIds.clear();
      updateBulkBar();

      const r = await GPN.api('discussions.admin.list', {
        status: el.querySelector('#fDcStatus').value,
        className: el.querySelector('#fDcClass').value,
        postLabel: el.querySelector('#fDcLabel').value,
        dateFrom: el.querySelector('#fDcFrom').value.trim(),
        dateTo: el.querySelector('#fDcTo').value.trim(),
        search: el.querySelector('#fDcSearch').value.trim(),
        unansweredOnly: el.querySelector('#fDcUnans').checked,
        page,
        pageSize: PAGE_SIZE
      });

      if (!r.ok) {
        wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error || 'Could not query D1 discussions.') + '</div>';
        return;
      }

      const d = r.data || {};
      const items = d.items || d.comments || [];
      const total = Number(d.total ?? items.length);

      if (!items.length) {
        wrap.innerHTML = empty('No discussions match the selected filters.');
        return;
      }

      wrap.innerHTML =
        '<div class="gpn-between gpn-mb">' +
          '<span class="gpn-muted">Showing ' + items.length + ' of <strong>' + total + '</strong> comment(s) (Page ' + page + ')</span>' +
          '<div class="gpn-flex">' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="dcPrev"' + (page <= 1 ? ' disabled' : '') + '>Prev</button>' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="dcNext"' + (items.length < PAGE_SIZE ? ' disabled' : '') + '>Next</button>' +
          '</div>' +
        '</div>' +

        '<div class="gpn-grid gpn-grid-2">' +
          items.map((c) => {
            const isPinned = Number(c.is_pinned) === 1;
            const isTch = Number(c.is_official_teacher_answer) === 1;
            const st = String(c.status || 'PENDING').toUpperCase();
            const isRemovable = st !== 'REJECTED' && st !== 'SPAM' && st !== 'DELETED';

            return (
              '<div class="gpn-card" style="padding:13px;margin:0;border-radius:4px' + (isPinned ? ';border-color:rgba(251,191,36,0.68)' : '') + '">' +
                '<div class="gpn-between" style="align-items:flex-start">' +
                  '<div class="gpn-flex" style="align-items:flex-start;flex-wrap:nowrap">' +
                    (isAdmin ? '<input type="checkbox" class="dcChk" data-id="' + esc(c.id) + '" style="margin-top:4px;flex-shrink:0">' : '') +
                    '<div style="min-width:0">' +
                      '<div style="font-weight:700;color:#F8FAFC;display:flex;align-items:center;gap:6px;flex-wrap:wrap">' +
                        (isPinned ? '<span style="color:var(--gpn-amber-bright);display:inline-flex">' + svgIco('pin', 'gpn-svg-ico-xs') + '</span>' : '') +
                        '<span>' + esc(c.author_name || 'Student') + '</span>' +
                        (isTch ? '<span class="gpn-badge gpn-badge-gold">Official Teacher</span>' : '') +
                      '</div>' +
                      '<div class="gpn-muted" style="font-size:0.75rem;margin-top:2px">' +
                        esc(c.id) + ' • ' + esc(c.created_at_ist || '') + (c.class_name ? ' • ' + esc(c.class_name) : '') +
                      '</div>' +
                    '</div>' +
                  '</div>' +
                  statusBadge(st) +
                '</div>' +

                '<div style="font-size:0.78rem;margin:7px 0;color:var(--gpn-cyan-bright);display:flex;align-items:center;gap:5px;flex-wrap:wrap">' +
                  svgIco('tag', 'gpn-svg-ico-xs') +
                  '<strong>' + esc(c.post_label || '-') + '</strong>' +
                  '<span>•</span>' +
                  (c.post_url
                    ? '<a href="' + esc(c.post_url) + '" target="_blank" rel="noopener noreferrer">' + esc(c.post_title || 'Open Post') + '</a>'
                    : '<span>' + esc(c.post_title || c.post_id || '-') + '</span>') +
                '</div>' +

                '<div style="background:rgba(4,12,25,0.68);border:1px solid rgba(56,189,248,0.16);padding:9px 11px;border-radius:4px;font-size:0.86rem;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;margin-bottom:10px">' +
                  esc(c.content_text || '') +
                '</div>' +

                '<div class="gpn-flex" style="flex-wrap:wrap;gap:6px">' +
                  '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs btnDcThread" data-id="' + esc(c.parent_id || c.id) + '">' +
                    svgIco('message', 'gpn-svg-ico-xs') + '<span>Thread / Reply (' + esc(c.reply_count || 0) + ')</span>' +
                  '</button>' +
                  (isAdmin && st !== 'APPROVED'
                    ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-xs btnDcMod" data-id="' + esc(c.id) + '" data-act="APPROVE">' + svgIco('check', 'gpn-svg-ico-xs') + '<span>Approve</span></button>'
                    : '') +
                  (isAdmin
                    ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnDcMod" data-id="' + esc(c.id) + '" data-act="' + (isPinned ? 'UNPIN' : 'PIN') + '">' +
                        svgIco('pin', 'gpn-svg-ico-xs') + '<span>' + (isPinned ? 'Unpin' : 'Pin') + '</span>' +
                      '</button>'
                    : '') +
                  (isAdmin && isRemovable
                    ? '<button type="button" class="gpn-btn gpn-btn-warn gpn-btn-xs btnDcMod" data-id="' + esc(c.id) + '" data-act="SPAM">Spam</button>' +
                      '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnDcMod" data-id="' + esc(c.id) + '" data-act="REJECT">Reject</button>'
                    : '') +
                  (isAdmin && st !== 'DELETED'
                    ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnDcMod" data-id="' + esc(c.id) + '" data-act="DELETE">' + svgIco('trash', 'gpn-svg-ico-xs') + '<span>Delete</span></button>'
                    : '') +
                  (isAdmin && (st === 'REJECTED' || st === 'SPAM' || st === 'DELETED')
                    ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-xs btnDcMod" data-id="' + esc(c.id) + '" data-act="RESTORE">Restore</button>'
                    : '') +
                  (isAdmin && c.sender_hash
                    ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnDcMute" data-id="' + esc(c.id) + '" data-hash="' + esc(c.sender_hash) + '" data-name="' + esc(c.author_name || 'Sender') + '">' +
                        svgIco('slash', 'gpn-svg-ico-xs') + '<span>Mute</span>' +
                      '</button>'
                    : '') +
                '</div>' +
              '</div>'
            );
          }).join('') +
        '</div>';

      wrap.querySelector('#dcPrev').addEventListener('click', () => {
        if (page > 1) { page--; loadList(); }
      });
      wrap.querySelector('#dcNext').addEventListener('click', () => {
        if (items.length >= PAGE_SIZE) { page++; loadList(); }
      });

      wrap.querySelectorAll('.dcChk').forEach((chk) => {
        chk.addEventListener('change', () => {
          if (chk.checked) selectedIds.add(chk.dataset.id);
          else selectedIds.delete(chk.dataset.id);
          updateBulkBar();
        });
      });

      wrap.querySelectorAll('.btnDcThread').forEach((b) => {
        b.addEventListener('click', () => openThreadModal(b.dataset.id, isAdmin, user, refreshAll));
      });

      wrap.querySelectorAll('.btnDcMod').forEach((b) => {
        b.addEventListener('click', async () => {
          const act = b.dataset.act;
          const cid = b.dataset.id;
          if (act === 'DELETE') {
            const ok = await confirmDialog('Delete Comment ' + cid + '?', 'Marks this comment DELETED in Cloudflare D1 and hides it from Blogger.', { danger: true, okText: 'Delete Comment' });
            if (!ok) return;
          }
          b.disabled = true;
          const mr = await GPN.api('discussions.admin.moderate', { commentId: cid, action: act });
          b.disabled = false;
          if (mr.ok) {
            toast(cid + ' → ' + act, 'ok');
            refreshAll();
          } else {
            toast(mr.error || 'Moderation action failed.', 'err');
          }
        });
      });

      wrap.querySelectorAll('.btnDcMute').forEach((b) => {
        b.addEventListener('click', () => {
          openMuteModal(b.dataset.id, b.dataset.hash, b.dataset.name, refreshAll);
        });
      });
    }

    el.querySelectorAll('#discKpiWrap .gpn-kpi').forEach((kpi) => {
      kpi.addEventListener('click', () => {
        const qf = kpi.dataset.qf;
        const stSel = el.querySelector('#fDcStatus');
        const unChk = el.querySelector('#fDcUnans');
        if (qf === 'UNANSWERED') {
          stSel.value = 'APPROVED';
          unChk.checked = true;
        } else {
          stSel.value = qf || 'ALL';
          unChk.checked = false;
        }
        page = 1;
        loadList();
      });
    });

    el.querySelector('#btnDiscRef').addEventListener('click', refreshAll);
    el.querySelector('#btnDcFilter').addEventListener('click', () => { page = 1; loadList(); });
    el.querySelector('#fDcSearch').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { page = 1; loadList(); }
    });

    el.querySelectorAll('.btnBulkMod').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const ids = Array.from(selectedIds);
        if (!ids.length) return;
        const act = btn.dataset.act;
        const ok = await confirmDialog(
          'Bulk ' + act + ' (' + ids.length + ' comments)?',
          'Applies ' + act + ' to all ' + ids.length + ' selected comment(s) in Cloudflare D1.',
          { danger: act === 'DELETE', okText: 'Run Bulk ' + act }
        );
        if (!ok) return;
        btn.disabled = true;
        const br = await GPN.api('discussions.admin.bulkModerate', { commentIds: ids, action: act });
        btn.disabled = false;
        if (br.ok) {
          toast('Bulk ' + act + ' applied to ' + ids.length + ' comment(s).', 'ok');
          refreshAll();
        } else {
          toast(br.error || 'Bulk action failed.', 'err');
        }
      });
    });

    refreshAll();
  }

  /* ==========================================================================
   * MODAL 1: THREAD VIEWER + OFFICIAL TEACHER REPLY (T0001 / ADMIN / TEACHER)
   * ========================================================================== */
  async function openThreadModal(rootId, isAdmin, user, onChanged) {
    openModal('Discussion Thread — ' + rootId, loading('Loading full conversation from Cloudflare D1...'), {
      titleHtml: svgIco('message', 'gpn-svg-ico-sm') + '<span>Discussion Thread (' + esc(rootId) + ')</span>',
      size: 'lg'
    });

    const r = await GPN.api('discussions.admin.thread', { commentId: rootId, parentId: rootId });
    const body = document.getElementById('gpnModalBody');
    if (!body) return;

    if (!r.ok) {
      body.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error || 'Could not load discussion thread.') + '</div>';
      return;
    }

    const d = r.data || {};
    const root = d.root || d.comment || d.parent || null;
    const replies = Array.isArray(d.replies) ? d.replies : (Array.isArray(d.items) ? d.items : []);
    if (!root) {
      body.innerHTML = empty('Thread not found.');
      return;
    }

    const renderMsg = (msg, isRoot) => {
      const isTch = Number(msg.is_official_teacher_answer) === 1;
      const isPinned = Number(msg.is_pinned) === 1;
      const st = String(msg.status || 'APPROVED').toUpperCase();
      return (
        '<div style="padding:11px 13px;border-radius:4px;margin-bottom:9px;' +
          (isRoot ? 'margin-left:0;' : 'margin-left:18px;') +
          'background:' + (isTch ? 'linear-gradient(155deg,#1A2F4F 0%,#0C1E38 100%)' : 'rgba(6,17,35,0.88)') + ';' +
          'border:1px solid ' + (isTch ? 'rgba(251,191,36,0.68)' : 'rgba(56,189,248,0.28)') + ';' +
          'border-left:3px solid ' + (isTch ? '#FBBF24' : (isRoot ? '#38BDF8' : '#0891B2')) + '">' +
          '<div class="gpn-between" style="gap:6px;flex-wrap:wrap">' +
            '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">' +
              (isPinned ? svgIco('pin', 'gpn-svg-ico-xs') : '') +
              '<strong>' + esc(msg.author_name || 'Student') + '</strong>' +
              (isTch ? '<span class="gpn-badge gpn-badge-gold">Official Teacher</span>' : '') +
              (msg.author_role ? '<span class="gpn-muted" style="font-size:0.74rem">(' + esc(msg.author_role) + ')</span>' : '') +
            '</div>' +
            '<div class="gpn-flex" style="gap:6px">' +
              '<span class="gpn-muted" style="font-size:0.73rem">' + esc(msg.id) + ' • ' + esc(msg.created_at_ist || '') + '</span>' +
              statusBadge(st) +
            '</div>' +
          '</div>' +
          '<div style="margin-top:6px;font-size:0.88rem;line-height:1.52;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--gpn-text-strong)">' + esc(msg.content_text || '') + '</div>' +
          (isAdmin
            ? '<div class="gpn-flex gpn-mt-sm" style="gap:6px">' +
                (st !== 'APPROVED' ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-xs btnThMod" data-id="' + esc(msg.id) + '" data-act="APPROVE">Approve</button>' : '') +
                (st !== 'DELETED' ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnThMod" data-id="' + esc(msg.id) + '" data-act="DELETE">Delete</button>' : '') +
              '</div>'
            : '') +
        '</div>'
      );
    };

    body.innerHTML =
      '<div class="gpn-act-summary gpn-mb">' +
        '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:0.84rem">' +
          svgIco('tag', 'gpn-svg-ico-xs') +
          '<strong>' + esc(root.post_label || '-') + '</strong>' +
          '<span>•</span>' +
          (root.post_url
            ? '<a href="' + esc(root.post_url) + '" target="_blank" rel="noopener noreferrer">' + esc(root.post_title || 'Open Blogger Post') + '</a>'
            : '<span>' + esc(root.post_title || root.post_id || '-') + '</span>') +
        '</div>' +
      '</div>' +

      renderMsg(root, true) +
      (replies.length
        ? replies.map((rep) => renderMsg(rep, false)).join('')
        : '<div class="gpn-muted gpn-mb" style="margin-left:18px;font-size:0.82rem">No replies on this question yet.</div>') +

      '<hr class="gpn-divider">' +
      '<form id="frmTeacherReply">' +
        '<div class="gpn-field">' +
          '<label for="dcReplyText">Post Official Teacher Reply (Publishes immediately as APPROVED)</label>' +
          '<textarea class="gpn-textarea" id="dcReplyText" rows="3" required minlength="2" placeholder="Write a clear, helpful verified answer as ' + esc((user && user.displayName) || 'GPN Faculty') + '..."></textarea>' +
        '</div>' +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="submit" class="gpn-btn gpn-btn-gold" id="btnSendReply">' + svgIco('send', 'gpn-svg-ico-xs') + '<span>Publish Official Reply</span></button>' +
          '<button type="button" class="gpn-btn gpn-btn-outline" id="btnCloseThread">Close</button>' +
        '</div>' +
      '</form>';

    body.querySelector('#btnCloseThread').addEventListener('click', () => closeModal(true));

    body.querySelectorAll('.btnThMod').forEach((b) => {
      b.addEventListener('click', async () => {
        b.disabled = true;
        const mr = await GPN.api('discussions.admin.moderate', { commentId: b.dataset.id, action: b.dataset.act });
        b.disabled = false;
        if (mr.ok) {
          toast(b.dataset.id + ' → ' + b.dataset.act, 'ok');
          if (onChanged) onChanged();
          openThreadModal(rootId, isAdmin, user, onChanged);
        } else {
          toast(mr.error || 'Action failed.', 'err');
        }
      });
    });

    body.querySelector('#frmTeacherReply').addEventListener('submit', async (e) => {
      e.preventDefault();
      const txt = body.querySelector('#dcReplyText').value.trim();
      if (txt.length < 2) { toast('Enter a reply message.', 'warn'); return; }
      const btn = body.querySelector('#btnSendReply');
      btn.disabled = true;
      btn.textContent = 'Publishing...';

      const rr = await GPN.api('discussions.teacher.reply', {
        parentId: root.id || rootId,
        commentId: root.id || rootId,
        postId: root.post_id || '',
        postUrl: root.post_url || '',
        postTitle: root.post_title || '',
        postLabel: root.post_label || '',
        className: root.class_name || '',
        contentText: txt
      });

      btn.disabled = false;
      btn.innerHTML = svgIco('send', 'gpn-svg-ico-xs') + '<span>Publish Official Reply</span>';
      if (rr.ok) {
        toast('Official Teacher Reply published live!', 'ok');
        if (onChanged) onChanged();
        openThreadModal(rootId, isAdmin, user, onChanged);
      } else {
        toast(rr.error || 'Could not publish reply.', 'err');
      }
    });
  }

  /* ==========================================================================
   * MODAL 2: MUTE SENDER (7 DAYS / 30 DAYS)
   * ========================================================================== */
  function openMuteModal(commentId, senderHash, authorName, onMuted) {
    openModal('Mute Sender — ' + authorName,
      '<div class="gpn-alert gpn-alert-warn" style="margin-top:0;font-size:0.84rem">Temporarily blocks future submissions from this sender fingerprint in Cloudflare D1 without revealing any personal data.</div>' +
      '<form id="frmDcMute">' +
        '<div class="gpn-field">' +
          '<label for="dcMuteDays">Mute Duration</label>' +
          '<select class="gpn-select" id="dcMuteDays">' +
            '<option value="7">7 Days</option>' +
            '<option value="30">30 Days</option>' +
          '</select>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm">' +
          '<label for="dcMuteReason">Reason *</label>' +
          '<input class="gpn-input" id="dcMuteReason" required minlength="3" placeholder="e.g. Repeated spam links">' +
        '</div>' +
        '<div class="gpn-flex gpn-mt">' +
          '<button type="submit" class="gpn-btn gpn-btn-danger" id="btnDcMuteGo">Apply Mute</button>' +
          '<button type="button" class="gpn-btn gpn-btn-outline" id="btnDcMuteCancel">Cancel</button>' +
        '</div>' +
      '</form>',
      { titleHtml: svgIco('slash', 'gpn-svg-ico-sm') + '<span>Mute Sender (' + esc(authorName) + ')</span>', size: 'sm', centeredZoom: true }
    );

    document.getElementById('btnDcMuteCancel').addEventListener('click', () => closeModal(true));
    document.getElementById('frmDcMute').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('btnDcMuteGo');
      btn.disabled = true;
      const days = Number(document.getElementById('dcMuteDays').value) || 7;
      const mr = await GPN.api('discussions.admin.mute', {
        commentId,
        senderHash,
        durationDays: days,
        days,
        reason: document.getElementById('dcMuteReason').value.trim()
      });
      btn.disabled = false;
      if (mr.ok) {
        closeModal(true);
        toast('Sender muted for ' + days + ' day(s).', 'ok');
        if (onMuted) onMuted();
      } else {
        toast(mr.error || 'Mute action failed.', 'err');
      }
    });
  }

  /* ==========================================================================
   * TAB 2: ELIGIBLE LABELS, BLOGGER IMPORTER, 4 THEME PRESETS & D1 CLEANER
   * ========================================================================== */
  async function renderSettingsTab(el, isSuper) {
    el.innerHTML = skeletonCards(2);
    const res = await GPN.api('discussions.settings.get');
    if (!res.ok) {
      el.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error || 'Could not load discussion settings.') + '</div>';
      return;
    }

    const sd = res.data || {};
    let eligibleLabels = dedupeLabels(normalizeLabels(sd.eligibleLabels || sd.eligible_labels));
    const commentsEnabled = String(sd.commentsEnabled ?? sd.comments_enabled ?? 'TRUE').toUpperCase() === 'TRUE' || sd.commentsEnabled === true;
    const submissionMode = String(sd.submissionMode || sd.submission_mode || 'GUEST_TURNSTILE').toUpperCase();
    const turnstileSiteKey = String(sd.turnstileSiteKey || sd.turnstile_site_key || '');
    const maxDepth = Number(sd.maxDepth ?? sd.max_depth ?? 1);
    const pageSize = Number(sd.pageSize ?? sd.page_size ?? 15);
    const activeTheme = parseThemeObj(sd.widgetThemeJson || sd.widget_theme_json);
    const activePresetKey = activeTheme.key && THEME_PRESETS[activeTheme.key] ? activeTheme.key : 'gpn_navy_gold';
    const bridgeReady = Boolean(sd.bridgeConfigured ?? sd.bridge_configured);

    el.innerHTML =
      (!bridgeReady
        ? '<div class="gpn-alert gpn-alert-warn">Worker bridge secret missing in Contabo VPS <code>/opt/gpn-api/.env</code> (<code>CF_D1_ADMIN_BRIDGE_SECRET</code>). Edge sync is unavailable until configured.</div>'
        : '') +

      '<div class="gpn-card gpn-mb">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + svgIco('tag') + '<span>Eligible Blogger Labels (Strict One Post = One Label)</span></h3>' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnImportLabels">' + svgIco('download', 'gpn-svg-ico-xs') + '<span>Import from Blogger</span></button>' +
        '</div>' +
        '<p class="gpn-muted" style="margin-top:0">Add exact case-sensitive single Blogger post labels where the discussion widget is active. Uncheck labels to safely remove them before saving.</p>' +

        '<div class="gpn-flex gpn-mb" style="flex-wrap:nowrap">' +
          '<input class="gpn-input" id="dcNewLabel" placeholder="Exact Blogger label (e.g. Class 10 Maths)" style="flex:1 1 auto">' +
          '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnAddLabel">+ Add Label</button>' +
        '</div>' +

        '<div id="dcLabelsChecklist" class="gpn-mb"></div>' +
        '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs" id="btnRemoveUnchecked">Remove Unchecked Labels</button>' +
      '</div>' +

      '<div class="gpn-card gpn-mb">' +
        '<div class="gpn-card-header"><h3 class="gpn-card-title">' + svgIco('palette') + '<span>Widget Theme, Turnstile &amp; Edge Sync</span></h3></div>' +
        '<form id="frmDiscSettings">' +
          '<div class="gpn-form-row">' +
            '<div class="gpn-field"><label>Discussions Master Toggle</label>' +
              '<select class="gpn-select" id="dsEnabled">' +
                '<option value="TRUE"' + (commentsEnabled ? ' selected' : '') + '>ENABLED (Live on Eligible Posts)</option>' +
                '<option value="FALSE"' + (!commentsEnabled ? ' selected' : '') + '>DISABLED (Hidden)</option>' +
              '</select></div>' +
            '<div class="gpn-field"><label>Submission Mode</label>' +
              '<select class="gpn-select" id="dsSubMode">' +
                '<option value="GUEST_TURNSTILE"' + (submissionMode === 'GUEST_TURNSTILE' ? ' selected' : '') + '>Guest + Invisible Turnstile (Default)</option>' +
                '<option value="PORTAL_ONLY"' + (submissionMode === 'PORTAL_ONLY' ? ' selected' : '') + '>Authenticated Portal Users Only</option>' +
              '</select></div>' +
          '</div>' +

          '<div class="gpn-form-row gpn-mt-sm">' +
            '<div class="gpn-field"><label>Public Turnstile Site Key</label><input class="gpn-input" id="dsTurnstile" value="' + esc(turnstileSiteKey) + '" placeholder="0x4AAAAAA..."></div>' +
            '<div class="gpn-field"><label>Thread Theme Preset</label>' +
              '<select class="gpn-select" id="dsThemePreset">' +
                Object.keys(THEME_PRESETS).map((k) =>
                  '<option value="' + esc(k) + '"' + (k === activePresetKey ? ' selected' : '') + '>' + esc(THEME_PRESETS[k].name) + '</option>'
                ).join('') +
              '</select></div>' +
          '</div>' +

          '<div id="dsThemePreview" class="gpn-mt-sm" style="padding:10px 12px;border-radius:4px;border:1px solid rgba(56,189,248,0.32);font-size:0.82rem"></div>' +

          '<div class="gpn-form-row gpn-mt-sm">' +
            '<div class="gpn-field"><label>Max Reply Depth</label><input class="gpn-input" type="number" min="0" max="1" id="dsMaxDepth" value="' + esc(maxDepth) + '"></div>' +
            '<div class="gpn-field"><label>Comments Per Page</label><input class="gpn-input" type="number" min="5" max="50" id="dsPageSize" value="' + esc(pageSize) + '"></div>' +
          '</div>' +

          '<div class="gpn-flex gpn-mt">' +
            '<button type="submit" class="gpn-btn gpn-btn-gold" id="btnSaveDiscCfg">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Save &amp; Sync to Worker Edge</span></button>' +
          '</div>' +
        '</form>' +
      '</div>' +

      '<div class="gpn-card">' +
        '<h3 class="gpn-card-title" style="margin-bottom:8px">' + svgIco('database') + '<span>Cloudflare D1 Maintenance Cleaners</span></h3>' +
        '<p class="gpn-muted" style="margin-top:0">Safely clean expired rate limits or rejected spam rows inside <code>gpn-discussions</code>.</p>' +
        '<div class="gpn-flex" style="flex-wrap:wrap">' +
          '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnDcClean" data-act="CLEAR_EXPIRED_RATE_LIMITS">Clear Expired Rate-Limits</button>' +
          '<button type="button" class="gpn-btn gpn-btn-warn gpn-btn-sm btnDcClean" data-act="DELETE_SPAM_REJECTED">Delete Spam &amp; Rejected</button>' +
          (isSuper ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm" id="btnDcPurgeTest">' + svgIco('trash', 'gpn-svg-ico-xs') + '<span>Purge Test Comments (Pre-Launch)</span></button>' : '') +
        '</div>' +
        '<div id="dcCleanOut" class="gpn-mt-sm"></div>' +
      '</div>';

    function renderLabelsChecklist() {
      const box = el.querySelector('#dcLabelsChecklist');
      if (!eligibleLabels.length) {
        box.innerHTML = empty('No eligible Blogger labels added yet.');
        return;
      }
      box.innerHTML =
        '<div class="gpn-flex" style="flex-wrap:wrap;gap:8px">' +
          eligibleLabels.map((lbl, idx) =>
            '<label style="display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border-radius:4px;border:1px solid rgba(56,189,248,0.38);background:rgba(6,18,36,0.9);font-size:0.82rem;cursor:pointer">' +
              '<input type="checkbox" class="dcLblChk" data-idx="' + idx + '" checked>' +
              '<span>' + esc(lbl) + '</span>' +
            '</label>'
          ).join('') +
        '</div>';
    }

    function updateThemePreview() {
      const key = el.querySelector('#dsThemePreset').value;
      const t = THEME_PRESETS[key] || THEME_PRESETS.gpn_navy_gold;
      const prev = el.querySelector('#dsThemePreview');
      prev.style.background = t.bg;
      prev.style.color = t.text;
      prev.style.borderColor = t.accent;
      prev.innerHTML =
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">' +
          '<span><strong>Preview:</strong> ' + esc(t.name) + '</span>' +
          '<span style="padding:2px 8px;border-radius:3px;font-weight:700;font-size:0.75rem;background:' + esc(t.surface) + ';color:' + esc(t.accent) + ';border:1px solid ' + esc(t.accent) + '">Official Teacher</span>' +
        '</div>';
    }

    renderLabelsChecklist();
    updateThemePreview();

    el.querySelector('#dsThemePreset').addEventListener('change', updateThemePreview);

    el.querySelector('#btnAddLabel').addEventListener('click', () => {
      const inp = el.querySelector('#dcNewLabel');
      const val = inp.value.trim();
      if (!val) return;
      eligibleLabels = dedupeLabels(eligibleLabels.concat([val]));
      inp.value = '';
      renderLabelsChecklist();
      toast('Added "' + val + '" — click Save & Sync to apply.', 'ok');
    });

    el.querySelector('#btnRemoveUnchecked').addEventListener('click', () => {
      const chks = Array.from(el.querySelectorAll('.dcLblChk'));
      const kept = chks.filter((c) => c.checked).map((c) => eligibleLabels[Number(c.dataset.idx)]).filter(Boolean);
      const removedCnt = eligibleLabels.length - kept.length;
      if (!removedCnt) { toast('Uncheck any label you want to remove first.', 'warn'); return; }
      eligibleLabels = kept;
      renderLabelsChecklist();
      toast('Removed ' + removedCnt + ' label(s) from draft — click Save & Sync to push.', 'ok');
    });

    el.querySelector('#btnImportLabels').addEventListener('click', async () => {
      const btn = el.querySelector('#btnImportLabels');
      btn.disabled = true;
      btn.textContent = 'Importing...';
      const ir = await GPN.api('discussions.admin.importBloggerLabels', {});
      btn.disabled = false;
      btn.innerHTML = svgIco('download', 'gpn-svg-ico-xs') + '<span>Import from Blogger</span>';
      if (!ir.ok) {
        toast(ir.error || 'Could not import Blogger labels.', 'err');
        return;
      }
      const imported = normalizeLabels((ir.data && (ir.data.labels || ir.data.eligibleLabels)) || []);
      if (!imported.length) {
        toast('No Blogger labels returned.', 'warn');
        return;
      }
      const before = eligibleLabels.length;
      eligibleLabels = dedupeLabels(eligibleLabels.concat(imported));
      renderLabelsChecklist();
      toast('Imported ' + (eligibleLabels.length - before) + ' new label(s). Click Save & Sync to apply.', 'ok');
    });

    el.querySelector('#frmDiscSettings').addEventListener('submit', async (e) => {
      e.preventDefault();
      const keptLabels = Array.from(el.querySelectorAll('.dcLblChk:checked'))
        .map((c) => eligibleLabels[Number(c.dataset.idx)])
        .filter(Boolean);
      const tKey = el.querySelector('#dsThemePreset').value;
      const tObj = Object.assign({ key: tKey }, THEME_PRESETS[tKey] || THEME_PRESETS.gpn_navy_gold);

      const btn = el.querySelector('#btnSaveDiscCfg');
      btn.disabled = true;
      btn.textContent = 'Saving & Syncing...';

      const sr = await GPN.api('discussions.settings.save', {
        commentsEnabled: el.querySelector('#dsEnabled').value === 'TRUE',
        eligibleLabels: keptLabels,
        submissionMode: el.querySelector('#dsSubMode').value,
        turnstileSiteKey: el.querySelector('#dsTurnstile').value.trim(),
        widgetThemeJson: JSON.stringify(tObj),
        maxDepth: Number(el.querySelector('#dsMaxDepth').value || 1),
        pageSize: Number(el.querySelector('#dsPageSize').value || 15)
      });

      btn.disabled = false;
      btn.innerHTML = svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Save &amp; Sync to Worker Edge</span>';
      if (sr.ok) {
        eligibleLabels = keptLabels;
        renderLabelsChecklist();
        toast('Settings saved & synced to Cloudflare Worker edge!', 'ok');
      } else {
        toast(sr.error || 'Could not save discussion settings.', 'err');
      }
    });

    async function runCleaner(action, requirePurgeConfirm) {
      let confirmText = '';
      if (requirePurgeConfirm) {
        const ok = await confirmDialog(
          'Purge Pre-Launch Test Comments?',
          'Permanently deletes all test comments from Cloudflare D1 (strictly blocked when SYSTEM_LAUNCH_ENABLED = TRUE).',
          { requireText: 'PURGE', danger: true, okText: 'Purge D1' }
        );
        if (!ok) return;
        confirmText = 'PURGE';
      }
      const r = await GPN.api('discussions.admin.cleanD1', { cleanAction: action, confirmText });
      const out = el.querySelector('#dcCleanOut');
      if (r.ok) {
        toast('D1 Cleaner (' + action + ') completed.', 'ok');
        out.innerHTML = '<div class="gpn-alert gpn-alert-ok" style="font-size:0.82rem;margin-bottom:0">' + esc(JSON.stringify(r.data)) + '</div>';
      } else {
        toast(r.error || 'D1 Cleaner failed.', 'err');
      }
    }

    el.querySelectorAll('.btnDcClean').forEach((b) => {
      b.addEventListener('click', () => runCleaner(b.dataset.act, false));
    });
    const purgeBtn = el.querySelector('#btnDcPurgeTest');
    if (purgeBtn) {
      purgeBtn.addEventListener('click', () => runCleaner('PURGE_TEST_COMMENTS', true));
    }
  }

  window.GPN_MODULES = window.GPN_MODULES || {};
  window.GPN_MODULES['admin-discussions'] = { render };
})();
