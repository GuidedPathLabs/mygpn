/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.3.2 — Phase 4)
 * Module: admin-discussions (mod-admin-discussions.js)
 * Student Discussions Moderation Hub (Cloudflare D1 via HMAC Bridge):
 * 4 KPIs, Date/Class/Label Filters, 3D Cards, Bulk Actions, Thread Viewer with
 * Official Teacher Reply (T0001/ADMIN/TEACHER), Mute Sender 7d/30d, Server-Proxied
 * Blogger Label Importer, Safe Checklist Removal, 4 Theme Presets & D1 Cleaner.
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
      '<button type="button" class="gpn-tab-btn active" data-tab="queue">💬 Moderation &amp; Replies</button>' +
      (isAdmin ? '<button type="button" class="gpn-tab-btn" data-tab="settings">⚙️ Labels, Theme &amp; D1 Sync</button>' : '') +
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
      if (activeTab === 'queue') return renderQueueTab(bodyEl, isAdmin);
      if (activeTab === 'settings' && isAdmin) return renderSettingsTab(bodyEl, isSuper);
    }

    loadTab();
  }

  /* ==========================================================================
   * TAB 1: KPI BAR, FILTERS, 3D MODERATION CARDS & THREAD VIEWER
   * ========================================================================== */
  async function renderQueueTab(el, isAdmin) {
    let page = 1;
    const selectedIds = new Set();

    const setRes = await GPN.api('discussions.settings.get');
    const labels = (setRes.ok && setRes.data && Array.isArray(setRes.data.eligibleLabels)) ? setRes.data.eligibleLabels : [];
    const bridgeReady = setRes.ok && setRes.data && setRes.data.bridgeConfigured;

    el.innerHTML =
      (!bridgeReady ? '<div class="gpn-alert gpn-alert-warn">Cloudflare D1 Admin Bridge secret is not configured yet in Apps Script Script Properties.</div>' : '') +

      '<div id="discKpiWrap" class="gpn-grid gpn-grid-4 gpn-mb">' +
      '<div class="gpn-kpi" data-qf="PENDING" style="cursor:pointer"><div class="gpn-kpi-label">Pending Review</div><div class="gpn-kpi-value" id="kpiPend">—</div><div class="gpn-kpi-sub">Tap to review</div></div>' +
      '<div class="gpn-kpi" data-qf="APPROVED" style="cursor:pointer"><div class="gpn-kpi-label">Approved Live</div><div class="gpn-kpi-value" id="kpiApp">—</div><div class="gpn-kpi-sub">Visible on Blogger</div></div>' +
      '<div class="gpn-kpi" data-qf="UNANSWERED" style="cursor:pointer"><div class="gpn-kpi-label">Unanswered Questions</div><div class="gpn-kpi-value" id="kpiUnans">—</div><div class="gpn-kpi-sub">Needs Teacher Reply</div></div>' +
      '<div class="gpn-kpi" data-qf="ALL" style="cursor:pointer"><div class="gpn-kpi-label">Official Teacher Replies</div><div class="gpn-kpi-value" id="kpiTch">—</div><div class="gpn-kpi-sub">Verified Faculty Answers</div></div>' +
      '</div>' +

      '<div class="gpn-card">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">💬 Student Discussions Queue</h3>' +
      '<div class="gpn-flex">' +
      (isAdmin
        ? '<div id="discBulkBar" class="gpn-flex gpn-hidden">' +
          '<span class="gpn-badge gpn-badge-gold"><span id="discSelCnt">0</span> selected</span>' +
          '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-xs btnBulkMod" data-act="APPROVE">✓ Approve</button>' +
          '<button type="button" class="gpn-btn gpn-btn-warn gpn-btn-xs btnBulkMod" data-act="SPAM">Spam</button>' +
          '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnBulkMod" data-act="DELETE">🗑 Delete</button>' +
          '</div>'
        : '') +
      '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnDiscRef">↻ Refresh</button>' +
      '</div></div>' +

      '<div class="gpn-filter-bar gpn-mb">' +
      '<select class="gpn-select" id="fDcStatus" style="max-width:135px">' +
      '<option value="PENDING">PENDING</option><option value="APPROVED">APPROVED</option>' +
      '<option value="ALL">ALL</option><option value="REJECTED">REJECTED</option>' +
      '<option value="SPAM">SPAM</option><option value="DELETED">DELETED</option></select>' +
      '<select class="gpn-select" id="fDcClass" style="max-width:135px">' + classOptionsHtml('ALL', { includeAll: true }) + '</select>' +
      '<select class="gpn-select" id="fDcLabel" style="max-width:170px"><option value="">All Blogger Labels</option>' +
      labels.map((l) => '<option value="' + esc(l) + '">' + esc(l) + '</option>').join('') +
      '</select>' +
      '<input class="gpn-input" id="fDcFrom" placeholder="From (dd-MMM-yyyy)" style="max-width:145px">' +
      '<input class="gpn-input" id="fDcTo" placeholder="To (dd-MMM-yyyy)" style="max-width:145px">' +
      '<input class="gpn-input" id="fDcSearch" placeholder="Search text or student..." style="max-width:190px">' +
      '<label class="gpn-flex" style="font-size:0.8rem"><input type="checkbox" id="fDcUnans"> Unanswered only</label>' +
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
      const k = kr.data.kpis || {};
      el.querySelector('#kpiPend').textContent = String(k.pending ?? 0);
      el.querySelector('#kpiApp').textContent = String(k.approved ?? 0);
      el.querySelector('#kpiUnans').textContent = String(k.unanswered_questions ?? 0);
      el.querySelector('#kpiTch').textContent = String(k.official_teacher_replies ?? 0);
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
        pageSize: 25
      });

      if (!r.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error || 'Could not query D1 discussions.') + '</div>'; return; }
      const d = r.data || {};
      const items = d.items || d.comments || [];
      const total = Number(d.total ?? items.length);

      if (!items.length) { wrap.innerHTML = empty('No discussions match the selected filters.'); return; }

      wrap.innerHTML =
        '<div class="gpn-between gpn-mb">' +
        '<span class="gpn-muted">Showing ' + items.length + ' of <strong>' + total + '</strong> comment(s) (Page ' + page + ')</span>' +
        '<div class="gpn-flex">' +
        '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="dcPrev"' + (page <= 1 ? ' disabled' : '') + '>← Prev</button>' +
        '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="dcNext"' + (items.length < 25 ? ' disabled' : '') + '>Next →</button>' +
        '</div></div>' +

        '<div class="gpn-grid gpn-grid-2">' +
        items.map((c) => {
          const isPinned = Number(c.is_pinned) === 1;
          const isTch = Number(c.is_official_teacher_answer) === 1;
          const st = String(c.status || 'PENDING').toUpperCase();

          return (
            '<div class="gpn-card" style="padding:13px;margin:0' + (isPinned ? ';border-color:rgba(250,204,21,0.6)' : '') + '">' +
            '<div class="gpn-between" style="align-items:flex-start">' +
            '<div class="gpn-flex" style="align-items:flex-start">' +
            (isAdmin ? '<input type="checkbox" class="dcChk" data-id="' + esc(c.id) + '" style="margin-top:4px">' : '') +
            '<div>' +
            '<div style="font-weight:800;color:#FFF">' + (isPinned ? '📌 ' : '') + esc(c.author_name || 'Student') +
            (isTch ? ' <span class="gpn-badge gpn-badge-gold">Official Teacher</span>' : '') + '</div>' +
            '<div class="gpn-muted" style="font-size:0.75rem">' + esc(c.id) + ' • ' + esc(c.created_at_ist || '') + (c.class_name ? ' • ' + esc(c.class_name) : '') + '</div>' +
            '</div></div>' +
            statusBadge(st) +
            '</div>' +

            '<div style="font-size:0.78rem;margin:6px 0;color:var(--gpn-cyan)">' +
            '🏷️ <strong>' + esc(c.post_label || '-') + '</strong> • ' +
            (c.post_url ? '<a href="' + esc(c.post_url) + '" target="_blank" rel="noopener noreferrer">' + esc(c.post_title || 'Open Post') + ' ↗</a>' : esc(c.post_title || c.post_id)) +
            '</div>' +

            '<div style="background:rgba(0,0,0,0.25);padding:9px 10px;border-radius:10px;font-size:0.86rem;white-space:pre-wrap;margin-bottom:10px">' + esc(c.content_text) + '</div>' +

            '<div class="gpn-flex" style="flex-wrap:wrap;gap:6px">' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm btnDcThread" data-id="' + esc(c.parent_id || c.id) + '">💬 Thread / Reply (' + esc(c.reply_count || 0) + ')</button>' +
            (isAdmin && st !== 'APPROVED' ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm btnDcMod" data-id="' + esc(c.id) + '" data-act="APPROVE">✓ Approve</button>' : '') +
            (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnDcMod" data-id="' + esc(c.id) + '" data-act="' + (isPinned ? 'UNPIN' : 'PIN') + '">' + (isPinned ? 'Unpin' : '📌 Pin') + '</button>' : '') +
            (isAdmin && st !== 'SPAM' ? '<button type="button" class="gpn-btn gpn-btn-warn gpn-btn-sm btnDcMod" data-id="' + esc(c.id) + '" data-act="SPAM">Spam</button>' : '') +
            (isAdmin && st !== 'DELETED' ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm btnDcMod" data-id="' + esc(c.id) + '" data-act="DELETE">🗑</button>' : '') +
            (isAdmin && (st === 'REJECTED' || st === 'SPAM' || st === 'DELETED') ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnDcMod" data-id="' + esc(c.id) + '" data-act="RESTORE">↩ Restore</button>' : '') +
            (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnDcMute" data-id="' + esc(c.id) + '" data-hash="' + esc(c.sender_hash || '') + '">🔇 Mute</button>' : '') +
            '</div></div>'
          );
        }).join('') +
        '</div>';

      wrap.querySelector('#dcPrev').addEventListener('click', () => { if (page > 1) { page--; loadList(); } });
      wrap.querySelector('#dcNext').addEventListener('click', () => { page++; loadList(); });

      wrap.querySelectorAll('.dcChk').forEach((chk) => {
        chk.addEventListener('change', () => {
          if (chk.checked) selectedIds.add(chk.dataset.id); else selectedIds.delete(chk.dataset.id);
          updateBulkBar();
        });
      });

      wrap.querySelectorAll('.btnDcThread').forEach((b) => {
        b.addEventListener('click', () => openThreadModal(b.dataset.id, isAdmin, () => { loadKpis(); loadList(); }));
      });

      wrap.querySelectorAll('.btnDcMod').forEach((b) => {
        b.addEventListener('click', async () => {
          const mr = await GPN.api('discussions.admin.moderate', { commentId: b.dataset.id, action: b.dataset.act });
          if (mr.ok) { toast('Action ' + b.dataset.act + ' applied.', 'ok'); loadKpis(); loadList(); }
          else toast(mr.error || 'Action failed.', 'err');
        });
      });

      wrap.querySelectorAll('.btnDcMute').forEach((b) => {
        b.addEventListener('click', () => openMuteModal(b.dataset.id, b.dataset.hash));
      });
    }

    el.querySelectorAll('[data-qf]').forEach((card) => {
      card.addEventListener('click', () => {
        const qf = card.dataset.qf;
        if (qf === 'UNANSWERED') {
          el.querySelector('#fDcStatus').value = 'APPROVED';
          el.querySelector('#fDcUnans').checked = true;
        } else {
          el.querySelector('#fDcStatus').value = qf;
          el.querySelector('#fDcUnans').checked = false;
        }
        page = 1;
        loadList();
      });
    });

    el.querySelectorAll('.btnBulkMod').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const ids = Array.from(selectedIds);
        if (!ids.length) return;
        const r = await GPN.api('discussions.admin.bulkModerate', { commentIds: ids, action: btn.dataset.act });
        if (r.ok) { toast('Bulk ' + btn.dataset.act + ' applied to ' + ids.length + ' item(s).', 'ok'); loadKpis(); loadList(); }
        else toast(r.error || 'Bulk action failed.', 'err');
      });
    });

    el.querySelector('#btnDcFilter').addEventListener('click', () => { page = 1; loadList(); });
    el.querySelector('#btnDiscRef').addEventListener('click', () => { loadKpis(); loadList(); });
    el.querySelector('#fDcSearch').addEventListener('keydown', (e) => { if (e.key === 'Enter') { page = 1; loadList(); } });

    loadKpis();
    loadList();
  }

  async function openThreadModal(rootId, isAdmin, onChanged) {
    openModal('💬 Discussion Thread — ' + rootId, loading('Loading full thread...'), { size: 'lg' });
    const r = await GPN.api('discussions.admin.thread', { commentId: rootId });
    const body = document.getElementById('gpnModalBody');
    if (!body) return;
    if (!r.ok) { body.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }

    const d = r.data || {};
    const root = d.root || d.comment || {};
    const replies = d.replies || [];

    body.innerHTML =
      '<div class="gpn-alert">' +
      '<strong>' + esc(root.post_title || root.post_id) + '</strong> • 🏷️ ' + esc(root.post_label || '-') +
      (root.post_url ? ' • <a href="' + esc(root.post_url) + '" target="_blank" rel="noopener noreferrer">Open Blogger Post ↗</a>' : '') +
      '</div>' +

      '<div class="gpn-card gpn-mb" style="padding:12px">' +
      '<div class="gpn-between"><strong>' + esc(root.author_name) + '</strong>' + statusBadge(root.status) + '</div>' +
      '<div class="gpn-muted" style="font-size:0.75rem">' + esc(root.created_at_ist) + ' • 👍 ' + esc(root.like_count || 0) + '</div>' +
      '<div style="margin-top:8px;white-space:pre-wrap">' + esc(root.content_text) + '</div>' +
      '</div>' +

      (replies.length
        ? '<div class="gpn-mb" style="padding-left:16px;border-left:2px solid var(--gpn-gold)">' +
          replies.map((rep) =>
            '<div class="gpn-card" style="padding:10px;margin-bottom:8px">' +
            '<div class="gpn-between"><span><strong>' + esc(rep.author_name) + '</strong>' +
            (Number(rep.is_official_teacher_answer) === 1 ? ' <span class="gpn-badge gpn-badge-gold">Official Teacher Answer</span>' : '') + '</span>' +
            statusBadge(rep.status) + '</div>' +
            '<div style="margin-top:5px;font-size:0.86rem;white-space:pre-wrap">' + esc(rep.content_text) + '</div>' +
            '</div>'
          ).join('') +
          '</div>'
        : '<p class="gpn-muted">No replies yet.</p>') +

      '<form id="frmTchRep" class="gpn-card gpn-card-gold" style="padding:12px;margin:0">' +
      '<label style="font-weight:800;color:var(--gpn-gold)">✍️ Post Official Teacher Reply (Publishes Immediately)</label>' +
      '<textarea class="gpn-textarea gpn-mt-sm" id="trText" rows="3" required minlength="2" placeholder="Write a clear explanation for the student..."></textarea>' +
      '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt-sm" id="btnSendTr">Publish Official Teacher Answer</button>' +
      '</form>';

    body.querySelector('#frmTchRep').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = body.querySelector('#btnSendTr');
      btn.disabled = true;
      const sr = await GPN.api('discussions.teacher.reply', {
        parentId: root.id || rootId,
        contentText: body.querySelector('#trText').value.trim()
      });
      btn.disabled = false;
      if (sr.ok) {
        toast('Official Teacher Answer published live!', 'ok');
        openThreadModal(root.id || rootId, isAdmin, onChanged);
        if (onChanged) onChanged();
      } else {
        toast(sr.error || 'Reply failed.', 'err');
      }
    });
  }

  function openMuteModal(commentId, senderHash) {
    openModal('🔇 Mute Abusive Sender',
      '<p class="gpn-muted" style="margin-top:0">Temporarily blocks this sender fingerprint from posting new comments on Blogger.</p>' +
      '<form id="frmMute">' +
      '<div class="gpn-field"><label>Mute Duration</label><select class="gpn-select" id="mtDur"><option value="7">7 Days</option><option value="30">30 Days</option></select></div>' +
      '<div class="gpn-field gpn-mt-sm"><label>Reason</label><input class="gpn-input" id="mtRea" value="Abusive / spam comments"></div>' +
      '<button type="submit" class="gpn-btn gpn-btn-danger gpn-mt">Apply Mute</button></form>',
      { size: 'sm' }
    );
    document.getElementById('frmMute').addEventListener('submit', async (e) => {
      e.preventDefault();
      const r = await GPN.api('discussions.admin.mute', {
        commentId,
        senderHash,
        durationDays: Number(document.getElementById('mtDur').value)
      });
      if (r.ok) { closeModal(true); toast('Sender muted.', 'ok'); }
      else toast(r.error || 'Mute failed.', 'err');
    });
  }

  /* ==========================================================================
   * TAB 2: ELIGIBLE LABELS (BLOGGER IMPORTER + SAFE CHECKLIST), THEME & D1 CLEANER
   * ========================================================================== */
  async function renderSettingsTab(el, isSuper) {
    el.innerHTML = skeletonCards(2);
    const r = await GPN.api('discussions.settings.get');
    if (!r.ok) { el.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }
    const d = r.data || {};
    let currentLabels = Array.isArray(d.eligibleLabels) ? d.eligibleLabels.slice() : [];

    el.innerHTML =
      '<div class="gpn-card gpn-card-gold gpn-mb">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">🏷️ Eligible Single Blogger Labels (ONE POST = ONE LABEL)</h3>' +
      '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnImpBlogger">⬇ Import Labels from Blogger</button></div>' +
      '<p class="gpn-muted" style="margin-top:0">Widget activates strictly on Blogger posts whose single label matches one of these exact labels.</p>' +

      '<div class="gpn-flex gpn-mb">' +
      '<input class="gpn-input" id="addLblInp" placeholder="Type exact Blogger label..." style="max-width:260px">' +
      '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnAddLbl">+ Add Label</button>' +
      (isSuper ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm" id="btnRemSelLbl">Remove Checked</button>' : '') +
      '</div>' +

      '<div id="lblChecklist" class="gpn-flex gpn-mb" style="flex-wrap:wrap;gap:6px"></div>' +
      '<div id="impPreviewBox" class="gpn-hidden gpn-mt-sm"></div>' +
      '</div>' +

      '<div class="gpn-card gpn-mb">' +
      '<h3 class="gpn-card-title" style="margin-bottom:10px">⚙️ Spam Defense, Theme Presets &amp; Edge Sync</h3>' +
      '<form id="frmDiscSet">' +
      '<div class="gpn-form-row">' +
      '<div class="gpn-field"><label>Global Discussions Toggle</label><select class="gpn-select" id="dsEn"><option value="TRUE"' + (d.enabled ? ' selected' : '') + '>ENABLED (TRUE)</option><option value="FALSE"' + (!d.enabled ? ' selected' : '') + '>DISABLED (FALSE)</option></select></div>' +
      '<div class="gpn-field"><label>Submission Mode</label><select class="gpn-select" id="dsMode"><option value="GUEST_TURNSTILE"' + (d.submissionMode !== 'LOGGED_IN_ONLY' ? ' selected' : '') + '>GUEST_TURNSTILE (Default + Invisible Turnstile)</option><option value="LOGGED_IN_ONLY"' + (d.submissionMode === 'LOGGED_IN_ONLY' ? ' selected' : '') + '>LOGGED_IN_ONLY</option></select></div>' +
      '</div>' +
      '<div class="gpn-form-row gpn-mt-sm">' +
      '<div class="gpn-field"><label>Cloudflare Turnstile Site Key</label><input class="gpn-input" id="dsTsKey" value="' + esc(d.turnstileSiteKey || '') + '" placeholder="0x4AAAAAAA..."></div>' +
      '<div class="gpn-field"><label>Page Size (5–50)</label><input class="gpn-input" type="number" min="5" max="50" id="dsPgSz" value="' + esc(d.pageSize || 15) + '"></div>' +
      '</div>' +
      '<div class="gpn-field gpn-mt-sm"><label>Widget Theme Preset (4 Presets)</label>' +
      '<div class="gpn-flex" style="flex-wrap:wrap;gap:6px">' +
      Object.keys(THEME_PRESETS).map((k) => '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnPresetTh" data-key="' + k + '">' + esc(THEME_PRESETS[k].name) + '</button>').join('') +
      '</div></div>' +
      '<div class="gpn-field gpn-mt-sm"><label>Widget Theme JSON</label><textarea class="gpn-textarea" id="dsTheme" rows="3">' + esc(d.widgetThemeJson || '{}') + '</textarea></div>' +
      (isSuper
        ? '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt" id="btnSaveDiscSet">🚀 Save Settings &amp; Sync to Cloudflare Edge</button>'
        : '<div class="gpn-alert gpn-mt">Only Super Admin (T0001) can save &amp; sync discussion config to Cloudflare Edge.</div>') +
      '</form></div>' +

      (isSuper
        ? '<div class="gpn-card"><h4 class="gpn-card-title" style="margin-bottom:8px">🧹 Cloudflare D1 SQL Cleaner (T0001)</h4>' +
          '<div class="gpn-flex" style="flex-wrap:wrap">' +
          '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnDcClean" data-act="CLEAR_EXPIRED_RATE_LIMITS">Clear Expired Rate-Limits</button>' +
          '<button type="button" class="gpn-btn gpn-btn-warn gpn-btn-sm btnDcClean" data-act="DELETE_SPAM_REJECTED">Delete Spam &amp; Rejected</button>' +
          '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm btnDcClean" data-act="PURGE_TEST_COMMENTS">Purge Test Comments (Pre-Launch)</button>' +
          '</div></div>'
        : '');

    function drawChecklist() {
      const box = el.querySelector('#lblChecklist');
      if (!currentLabels.length) { box.innerHTML = '<span class="gpn-muted">No eligible labels configured yet.</span>'; return; }
      box.innerHTML = currentLabels.map((lbl, idx) =>
        '<label style="display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border-radius:999px;background:rgba(250,204,21,0.12);border:1px solid rgba(250,204,21,0.35);font-size:0.82rem">' +
        '<input type="checkbox" class="lblRemChk" value="' + idx + '"> ' + esc(lbl) + '</label>'
      ).join('');
    }
    drawChecklist();

    el.querySelector('#btnAddLbl').addEventListener('click', () => {
      const val = el.querySelector('#addLblInp').value.trim();
      if (!val) return;
      if (!currentLabels.some((x) => x.toLowerCase() === val.toLowerCase())) {
        currentLabels.push(val);
        drawChecklist();
      }
      el.querySelector('#addLblInp').value = '';
    });

    const remBtn = el.querySelector('#btnRemSelLbl');
    if (remBtn) {
      remBtn.addEventListener('click', () => {
        const toRem = new Set(Array.from(el.querySelectorAll('.lblRemChk:checked')).map((c) => Number(c.value)));
        if (!toRem.size) { toast('Check one or more labels to remove.', 'warn'); return; }
        currentLabels = currentLabels.filter((_, i) => !toRem.has(i));
        drawChecklist();
      });
    }

    el.querySelector('#btnImpBlogger').addEventListener('click', async () => {
      const btn = el.querySelector('#btnImpBlogger');
      btn.disabled = true;
      btn.textContent = 'Importing via server...';
      const ir = await GPN.api('discussions.admin.importBloggerLabels', { blogUrl: GPN.URLS.WEBSITE });
      btn.disabled = false;
      btn.textContent = '⬇ Import Labels from Blogger';
      if (!ir.ok) { toast(ir.error || 'Import failed.', 'err'); return; }
      const found = (ir.data && ir.data.labels) || [];
      const box = el.querySelector('#impPreviewBox');
      box.classList.remove('gpn-hidden');
      box.innerHTML =
        '<div class="gpn-alert">Found <strong>' + found.length + '</strong> labels on ' + esc(ir.data.blogUrl) + '. Select labels to add:</div>' +
        '<div class="gpn-flex" style="flex-wrap:wrap;gap:6px;max-height:180px;overflow:auto">' +
        found.map((l) => '<label style="font-size:0.8rem;padding:4px 8px;border-radius:8px;background:rgba(255,255,255,0.06)"><input type="checkbox" class="impLblChk" value="' + esc(l) + '"> ' + esc(l) + '</label>').join('') +
        '</div>' +
        '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm gpn-mt-sm" id="btnMergeImp">Add Checked Labels</button>';

      box.querySelector('#btnMergeImp').addEventListener('click', () => {
        const picked = Array.from(box.querySelectorAll('.impLblChk:checked')).map((c) => c.value);
        picked.forEach((l) => {
          if (!currentLabels.some((x) => x.toLowerCase() === l.toLowerCase())) currentLabels.push(l);
        });
        drawChecklist();
        box.classList.add('gpn-hidden');
        toast('Added ' + picked.length + ' label(s). Click "Save Settings & Sync" to publish.', 'ok');
      });
    });

    el.querySelectorAll('.btnPresetTh').forEach((b) => {
      b.addEventListener('click', () => {
        const preset = THEME_PRESETS[b.dataset.key];
        if (preset) el.querySelector('#dsTheme').value = JSON.stringify(preset, null, 2);
      });
    });

    if (isSuper) {
      el.querySelector('#frmDiscSet').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = el.querySelector('#btnSaveDiscSet');
        btn.disabled = true;
        const sr = await GPN.api('discussions.settings.labels', {
          enabled: el.querySelector('#dsEn').value === 'TRUE',
          eligibleLabels: currentLabels,
          submissionMode: el.querySelector('#dsMode').value,
          turnstileSiteKey: el.querySelector('#dsTsKey').value.trim(),
          pageSize: Number(el.querySelector('#dsPgSz').value || 15),
          widgetThemeJson: el.querySelector('#dsTheme').value.trim()
        });
        btn.disabled = false;
        if (sr.ok) {
          const sync = sr.data && sr.data.edgeSync;
          toast('Saved! Edge sync: ' + (sync ? sync.status : 'DONE'), 'ok');
        } else {
          toast(sr.error || 'Save failed.', 'err');
        }
      });

      el.querySelectorAll('.btnDcClean').forEach((b) => {
        b.addEventListener('click', async () => {
          const act = b.dataset.act;
          let confirmText = '';
          if (act === 'PURGE_TEST_COMMENTS') {
            const ok = await confirmDialog('Purge Pre-Launch Test Comments?', 'Wipes test comments from D1 (strictly blocked when Live Mode is ON).', { requireText: 'PURGE', danger: true });
            if (!ok) return;
            confirmText = 'PURGE';
          }
          const cr = await GPN.api('discussions.admin.cleanD1', { cleanAction: act, confirmText });
          if (cr.ok) toast('D1 Cleaner (' + act + ') completed!', 'ok');
          else toast(cr.error || 'Cleaner failed.', 'err');
        });
      });
    }
  }

  window.GPN_MODULES = window.GPN_MODULES || {};
  window.GPN_MODULES['admin-discussions'] = { render };
})();
