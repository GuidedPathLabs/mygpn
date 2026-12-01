/* ============================================================================
 * GPN CENTRAL SYSTEM 2026 — Student Discussions Moderation Hub (#42)
 * Registered in modules/modules.json as "admin-discussions".
 * Features:
 *  - Top KPI Strip (Pending, Approved, Unanswered Questions, Official Replies)
 *  - Filters: Status, Locked Nursery-Class 12, Subject, Date Range, Single Label
 *  - Live Search (Student Name / Comment Text)
 *  - Original Blogger Post Title + Single Label + "Open Post ↗" link
 *  - Full Thread Viewer + Inline Official Teacher Reply (Instant Publish)
 *  - Single & Bulk Moderation (Approve, Reject, Spam, Delete, Restore, Pin/Unpin)
 *  - Eligible Labels & Settings Drawer (Syncs MASTER > Settings -> Worker #3)
 * ZERO Cloudflare D1 secrets ever touch frontend JS.
 * ============================================================================ */

(function () {
  'use strict';

  const { esc, statusBadge, classOptions, toast, openModal, closeModal, loading, empty } = GPN.ui;

  async function render(container, user) {
    const isSuper = user && user.role === 'SUPER_ADMIN';
    const canModerate = user && (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN');

    const state = {
      status: 'PENDING',
      className: 'ALL',
      subjectName: '',
      postLabel: '',
      dateFrom: '',
      dateTo: '',
      search: '',
      unansweredOnly: false,
      page: 1,
      pageSize: 25,
      selectedIds: new Set(),
      settings: null,
      items: [],
      kpis: { pending: 0, approved: 0, unanswered_questions: 0, official_teacher_replies: 0 },
      total: 0
    };

    container.innerHTML =
      '<div id="discSetupBanner"></div>' +

      // Top KPI Strip (Clickable Quick Filters)
      '<div class="gpn-grid gpn-grid-4" id="discKpiStrip">' +
        '<div class="gpn-kpi clickable" data-kpi="PENDING"><div class="gpn-kpi-label">Pending Moderation</div><div class="gpn-kpi-value" id="kpiPending" style="color:var(--gpn-warn)">—</div><div class="gpn-kpi-sub">Click to review queue</div></div>' +
        '<div class="gpn-kpi clickable" data-kpi="APPROVED"><div class="gpn-kpi-label">Approved Comments</div><div class="gpn-kpi-value" id="kpiApproved" style="color:var(--gpn-ok)">—</div><div class="gpn-kpi-sub">Live on Blogger posts</div></div>' +
        '<div class="gpn-kpi clickable" data-kpi="UNANSWERED"><div class="gpn-kpi-label">Unanswered Questions</div><div class="gpn-kpi-value" id="kpiUnanswered" style="color:var(--gpn-cyan)">—</div><div class="gpn-kpi-sub">Needs Official Teacher Reply</div></div>' +
        '<div class="gpn-kpi clickable" data-kpi="TEACHER"><div class="gpn-kpi-label">Official Teacher Replies</div><div class="gpn-kpi-value" id="kpiTeacher">—</div><div class="gpn-kpi-sub">Gold-badged answers</div></div>' +
      '</div>' +

      '<div class="gpn-card gpn-mt">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">💬 Blogger Student Discussions (#42 • ONE POST = ONE LABEL)</h3>' +
          '<div class="gpn-flex">' +
            (isSuper ? '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnDiscSettings">⚙ Eligible Labels &amp; Settings</button>' : '') +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnDiscRefresh">↻ Refresh</button>' +
          '</div>' +
        '</div>' +

        // Filters & Search
        '<div class="gpn-toolbar">' +
          '<select class="gpn-select" id="dStatus" style="max-width:140px">' +
            '<option value="ALL">All Status</option>' +
            '<option value="PENDING" selected>PENDING</option>' +
            '<option value="APPROVED">APPROVED</option>' +
            '<option value="REJECTED">REJECTED</option>' +
            '<option value="SPAM">SPAM</option>' +
            '<option value="DELETED">DELETED</option>' +
          '</select>' +
          '<select class="gpn-select" id="dClass" style="max-width:145px">' + classOptions('ALL', { includeAll: true }) + '</select>' +
          '<select class="gpn-select" id="dLabel" style="max-width:190px"><option value="">All Post Labels</option></select>' +
          '<input class="gpn-input" id="dSubject" placeholder="Subject..." style="max-width:140px">' +
          '<input class="gpn-input" type="date" id="dFrom" title="From Date" style="max-width:150px">' +
          '<input class="gpn-input" type="date" id="dTo" title="To Date" style="max-width:150px">' +
        '</div>' +
        '<div class="gpn-toolbar">' +
          '<input class="gpn-input" id="dSearch" placeholder="Search student display name, post title, or question text..." style="flex:1;min-width:220px">' +
          '<label class="gpn-check-inline"><input type="checkbox" id="dUnansOnly"> Unanswered Only</label>' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnDiscApply">Apply Filters</button>' +
          '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnDiscReset">Reset</button>' +
        '</div>' +

        // Bulk Moderation Bar (Admins Only)
        (canModerate
          ? '<div class="gpn-toolbar gpn-hidden" id="discBulkBar" style="padding:8px 10px;background:var(--gpn-surface-2);border-radius:8px;border:1px solid var(--gpn-border)">' +
              '<span class="gpn-badge gpn-badge-gold" id="discSelBadge">0 selected</span>' +
              '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm btnBulkMod" data-act="APPROVE">✔ Approve</button>' +
              '<button type="button" class="gpn-btn gpn-btn-warn gpn-btn-sm btnBulkMod" data-act="REJECT">✕ Reject</button>' +
              '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnBulkMod" data-act="SPAM">🚫 Spam</button>' +
              '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm btnBulkMod" data-act="DELETE">🗑 Delete</button>' +
              '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnBulkMod" data-act="RESTORE">↩ Restore</button>' +
              '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnBulkClear">Clear</button>' +
            '</div>'
          : '') +

        '<div id="discListHost">' + loading('Loading discussions...') + '</div>' +
        '<div class="gpn-between gpn-mt" id="discPager"></div>' +
      '</div>';

    // Wire KPI Quick Filters
    container.querySelectorAll('#discKpiStrip .gpn-kpi').forEach((card) => {
      card.addEventListener('click', () => {
        const k = card.dataset.kpi;
        state.page = 1;
        state.unansweredOnly = false;
        container.querySelector('#dUnansOnly').checked = false;
        if (k === 'PENDING') { state.status = 'PENDING'; }
        else if (k === 'APPROVED') { state.status = 'APPROVED'; }
        else if (k === 'UNANSWERED') { state.status = 'APPROVED'; state.unansweredOnly = true; container.querySelector('#dUnansOnly').checked = true; }
        else { state.status = 'APPROVED'; }
        container.querySelector('#dStatus').value = state.status;
        loadDiscussions();
      });
    });

    function syncBulkBar() {
      const bar = container.querySelector('#discBulkBar');
      if (!bar) return;
      const cnt = state.selectedIds.size;
      bar.classList.toggle('gpn-hidden', cnt === 0);
      const badge = container.querySelector('#discSelBadge');
      if (badge) badge.textContent = cnt + ' selected';
    }

    async function loadSettingsMeta() {
      const r = await GPN.api('discussions.settings.get');
      if (!r.ok) return;
      state.settings = r.data || {};
      const labels = Array.isArray(state.settings.eligibleLabels) ? state.settings.eligibleLabels : [];
      const lblSel = container.querySelector('#dLabel');
      const curVal = lblSel.value;
      lblSel.innerHTML = '<option value="">All Post Labels</option>' +
        labels.map((l) => '<option value="' + esc(l) + '">' + esc(l) + '</option>').join('');
      if (curVal) lblSel.value = curVal;

      const banner = container.querySelector('#discSetupBanner');
      if (!state.settings.bridgeConfigured) {
        banner.innerHTML =
          '<div class="gpn-alert gpn-alert-warn">' +
            '<div><strong>Cloudflare D1 Worker Bridge Pending (Phase 5):</strong> <code>CF_D1_ADMIN_BRIDGE_SECRET</code> is not yet saved in Apps Script Properties.</div>' +
            '<div class="gpn-muted">Once you deploy <code>discussions-api/worker.js</code> to <code>comments.guidedpathnoida.in</code> in Phase 5 and save the shared secret in Apps Script Properties, live Blogger comments will appear here immediately. You can still configure Eligible Labels now using <strong>⚙ Eligible Labels &amp; Settings</strong>.</div>' +
          '</div>';
      } else if (!state.settings.enabled) {
        banner.innerHTML = '<div class="gpn-alert gpn-alert-warn"><strong>Discussions Paused:</strong> <code>COMMENTS_ENABLED</code> is currently <strong>FALSE</strong>. Enable it in Settings when ready.</div>';
      } else {
        banner.innerHTML = '';
      }
    }

    async function loadDiscussions() {
      const host = container.querySelector('#discListHost');
      host.innerHTML = loading('Querying Cloudflare D1 discussions...');
      state.selectedIds.clear();
      syncBulkBar();

      if (state.settings && !state.settings.bridgeConfigured) {
        container.querySelector('#kpiPending').textContent = '0';
        container.querySelector('#kpiApproved').textContent = '0';
        container.querySelector('#kpiUnanswered').textContent = '0';
        container.querySelector('#kpiTeacher').textContent = '0';
        host.innerHTML = empty('Waiting for Phase 5 Cloudflare D1 Worker deployment (comments.guidedpathnoida.in).');
        container.querySelector('#discPager').innerHTML = '';
        return;
      }

      const res = await GPN.api('discussions.admin.list', {
        status: state.status,
        className: state.className,
        subjectName: state.subjectName,
        postLabel: state.postLabel,
        dateFrom: state.dateFrom,
        dateTo: state.dateTo,
        search: state.search,
        unansweredOnly: state.unansweredOnly,
        page: state.page,
        pageSize: state.pageSize
      });

      if (!res.ok) {
        host.innerHTML =
          '<div class="gpn-alert gpn-alert-err">' +
            '<div>' + esc(res.error || 'Could not load discussions.') + '</div>' +
            '<div class="gpn-mt"><button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnDiscRetry">Retry</button></div>' +
          '</div>';
        const rt = host.querySelector('#btnDiscRetry');
        if (rt) rt.addEventListener('click', loadDiscussions);
        return;
      }

      const data = res.data || {};
      state.kpis = data.kpis || state.kpis;
      state.items = Array.isArray(data.items) ? data.items : [];
      state.total = Number(data.total || state.items.length);

      container.querySelector('#kpiPending').textContent = String(state.kpis.pending || 0);
      container.querySelector('#kpiApproved').textContent = String(state.kpis.approved || 0);
      container.querySelector('#kpiUnanswered').textContent = String(state.kpis.unanswered_questions || 0);
      container.querySelector('#kpiTeacher').textContent = String(state.kpis.official_teacher_replies || 0);

      if (!state.items.length) {
        host.innerHTML = empty('No comments match your current filter.');
        renderPager();
        return;
      }

      host.innerHTML =
        '<div class="gpn-scroll-frame tall">' +
          '<table class="gpn-table"><thead><tr>' +
            (canModerate ? '<th style="width:38px"><input type="checkbox" id="chkDiscAll" style="width:17px;height:17px;accent-color:var(--gpn-gold);cursor:pointer"></th>' : '') +
            '<th>Comment &amp; Author</th><th>Blogger Post &amp; Label</th><th>Class / Date (IST)</th><th>Status</th><th>Actions</th>' +
          '</tr></thead><tbody>' +
          state.items.map((c) => {
            const isOfficial = Number(c.is_official_teacher_answer) === 1;
            const isPinned = Number(c.is_pinned) === 1;
            const st = String(c.status || 'PENDING').toUpperCase();
            return (
              '<tr>' +
                (canModerate ? '<td><input type="checkbox" class="chkDiscItem" value="' + esc(c.id) + '" style="width:17px;height:17px;accent-color:var(--gpn-gold);cursor:pointer"></td>' : '') +
                '<td style="min-width:240px;max-width:380px">' +
                  '<div class="gpn-flex" style="margin-bottom:4px">' +
                    '<strong>' + esc(c.author_name || 'Student') + '</strong>' +
                    '<span class="gpn-muted">(' + esc(c.id) + ')</span>' +
                    (isOfficial ? '<span class="gpn-badge gpn-badge-official">★ Official Teacher Answer</span>' : '<span class="gpn-badge gpn-badge-info">' + esc(c.author_role || 'STUDENT') + '</span>') +
                    (isPinned ? '<span class="gpn-badge gpn-badge-gold">📌 Pinned</span>' : '') +
                    (Number(c.depth) === 1 ? '<span class="gpn-muted">↳ Reply</span>' : '') +
                  '</div>' +
                  '<div style="white-space:pre-wrap;word-break:break-word;font-size:0.88rem">' + esc(c.content_text || '') + '</div>' +
                  '<div class="gpn-muted" style="margin-top:4px;font-size:0.78rem">💬 ' + esc(c.reply_count || 0) + ' replies • 👍 ' + esc(c.like_count || 0) + ' likes</div>' +
                '</td>' +
                '<td style="min-width:190px;max-width:260px">' +
                  '<div style="font-weight:600">' + esc(c.post_title || c.post_id) + '</div>' +
                  '<div class="gpn-flex" style="margin-top:4px">' +
                    '<span class="gpn-badge gpn-badge-gold">' + esc(c.post_label || '-') + '</span>' +
                    (c.post_url ? '<a href="' + esc(c.post_url) + '" target="_blank" rel="noopener" style="font-size:0.78rem">Open Post ↗</a>' : '') +
                  '</div>' +
                '</td>' +
                '<td style="white-space:nowrap">' +
                  '<div>' + esc(c.class_name || '-') + (c.subject_name ? (' • ' + esc(c.subject_name)) : '') + '</div>' +
                  '<div class="gpn-muted">' + esc(c.created_at_ist || '') + '</div>' +
                '</td>' +
                '<td>' + statusBadge(st) + '</td>' +
                '<td><div class="gpn-flex" style="flex-wrap:nowrap">' +
                  '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm btnOpenThread" data-id="' + esc(c.parent_id || c.id) + '">Thread / Reply</button>' +
                  (canModerate && st !== 'APPROVED' ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm btnQuickMod" data-id="' + esc(c.id) + '" data-act="APPROVE" title="Approve">✔</button>' : '') +
                  (canModerate && st === 'PENDING' ? '<button type="button" class="gpn-btn gpn-btn-warn gpn-btn-sm btnQuickMod" data-id="' + esc(c.id) + '" data-act="REJECT" title="Reject">✕</button>' : '') +
                  (canModerate && st === 'APPROVED' ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnQuickMod" data-id="' + esc(c.id) + '" data-act="' + (isPinned ? 'UNPIN' : 'PIN') + '" title="Pin / Unpin">📌</button>' : '') +
                  (canModerate && (st === 'REJECTED' || st === 'SPAM' || st === 'DELETED') ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnQuickMod" data-id="' + esc(c.id) + '" data-act="RESTORE" title="Restore">↩</button>' : '') +
                '</div></td>' +
              '</tr>'
            );
          }).join('') +
          '</tbody></table>' +
        '</div>';

      if (canModerate) {
        const chkAll = host.querySelector('#chkDiscAll');
        if (chkAll) {
          chkAll.addEventListener('change', () => {
            host.querySelectorAll('.chkDiscItem').forEach((cb) => {
              cb.checked = chkAll.checked;
              if (cb.checked) state.selectedIds.add(cb.value);
              else state.selectedIds.delete(cb.value);
            });
            syncBulkBar();
          });
        }
        host.querySelectorAll('.chkDiscItem').forEach((cb) => {
          cb.addEventListener('change', () => {
            if (cb.checked) state.selectedIds.add(cb.value);
            else state.selectedIds.delete(cb.value);
            syncBulkBar();
          });
        });
        host.querySelectorAll('.btnQuickMod').forEach((btn) => {
          btn.addEventListener('click', () => runModeration([btn.dataset.id], btn.dataset.act));
        });
      }

      host.querySelectorAll('.btnOpenThread').forEach((btn) => {
        btn.addEventListener('click', () => openThreadModal(btn.dataset.id));
      });

      renderPager();
    }

    function renderPager() {
      const pager = container.querySelector('#discPager');
      const totalPages = Math.max(1, Math.ceil(state.total / state.pageSize));
      pager.innerHTML =
        '<div class="gpn-muted">Showing ' + state.items.length + ' of ' + state.total + ' • Page ' + state.page + ' / ' + totalPages + '</div>' +
        '<div class="gpn-flex">' +
          '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnDiscPrev"' + (state.page <= 1 ? ' disabled' : '') + '>← Prev</button>' +
          '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnDiscNext"' + (state.page >= totalPages ? ' disabled' : '') + '>Next →</button>' +
        '</div>';
      const prev = pager.querySelector('#btnDiscPrev');
      const next = pager.querySelector('#btnDiscNext');
      if (prev) prev.addEventListener('click', () => { if (state.page > 1) { state.page--; loadDiscussions(); } });
      if (next) next.addEventListener('click', () => { if (state.page < totalPages) { state.page++; loadDiscussions(); } });
    }

    async function runModeration(ids, action) {
      if (!ids || !ids.length) return;
      if ((action === 'DELETE' || action === 'SPAM') && !confirm('Apply ' + action + ' to ' + ids.length + ' comment(s)?')) return;
      const route = ids.length > 1 ? 'discussions.admin.bulkModerate' : 'discussions.admin.moderate';
      const r = await GPN.api(route, { commentIds: ids, action: action });
      if (r.ok) {
        toast(action + ' applied to ' + ids.length + ' comment(s).', 'ok');
        loadDiscussions();
      } else {
        toast(r.error || 'Moderation failed.', 'err');
      }
    }

    /* ---- COMPLETE THREAD VIEWER + INLINE OFFICIAL TEACHER REPLY (#42) ---- */
    async function openThreadModal(rootId) {
      openModal('Discussion Thread — ' + rootId, loading('Loading complete thread...'), { wide: true });
      const res = await GPN.api('discussions.admin.thread', { commentId: rootId });
      const body = document.getElementById('gpnModalBody');
      if (!res.ok) {
        body.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(res.error || 'Could not load thread.') + '</div>';
        return;
      }

      const d = res.data || {};
      const root = d.root || {};
      const replies = Array.isArray(d.replies) ? d.replies : [];

      function renderCommentCard(c, isChild) {
        const isOfficial = Number(c.is_official_teacher_answer) === 1;
        const isPinned = Number(c.is_pinned) === 1;
        const st = String(c.status || 'PENDING').toUpperCase();
        return (
          '<div class="gpn-card" style="margin-bottom:10px;' + (isChild ? 'margin-left:22px;border-left:3px solid ' + (isOfficial ? 'var(--gpn-gold)' : 'var(--gpn-cyan)') : 'border-color:var(--gpn-border)') + '">' +
            '<div class="gpn-between">' +
              '<div class="gpn-flex">' +
                '<strong>' + esc(c.author_name || 'Student') + '</strong>' +
                '<span class="gpn-muted">(' + esc(c.id) + ')</span>' +
                (isOfficial ? '<span class="gpn-badge gpn-badge-official">★ Official Teacher Answer</span>' : '<span class="gpn-badge gpn-badge-info">' + esc(c.author_role || 'STUDENT') + '</span>') +
                (isPinned ? '<span class="gpn-badge gpn-badge-gold">📌 Pinned</span>' : '') +
                statusBadge(st) +
              '</div>' +
              '<span class="gpn-muted">' + esc(c.created_at_ist || '') + '</span>' +
            '</div>' +
            '<div style="margin:8px 0;white-space:pre-wrap;word-break:break-word">' + esc(c.content_text || '') + '</div>' +
            (canModerate
              ? '<div class="gpn-flex">' +
                  (st !== 'APPROVED' ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm btnThMod" data-id="' + esc(c.id) + '" data-act="APPROVE">Approve</button>' : '') +
                  (st !== 'REJECTED' ? '<button type="button" class="gpn-btn gpn-btn-warn gpn-btn-sm btnThMod" data-id="' + esc(c.id) + '" data-act="REJECT">Reject</button>' : '') +
                  (st !== 'SPAM' ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnThMod" data-id="' + esc(c.id) + '" data-act="SPAM">Spam</button>' : '') +
                  (st !== 'DELETED' ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm btnThMod" data-id="' + esc(c.id) + '" data-act="DELETE">Delete</button>' : '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnThMod" data-id="' + esc(c.id) + '" data-act="RESTORE">Restore</button>') +
                  (st === 'APPROVED' ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnThMod" data-id="' + esc(c.id) + '" data-act="' + (isPinned ? 'UNPIN' : 'PIN') + '">' + (isPinned ? 'Unpin' : 'Pin') + '</button>' : '') +
                '</div>'
              : '') +
          '</div>'
        );
      }

      body.innerHTML =
        '<div class="gpn-banner-strip">' +
          '<div>' +
            '<strong style="color:var(--gpn-gold)">' + esc(root.post_title || root.post_id || 'Blogger Post') + '</strong>' +
            '<div class="gpn-flex" style="margin-top:4px"><span class="gpn-badge gpn-badge-gold">' + esc(root.post_label || '-') + '</span>' +
              (root.class_name ? '<span class="gpn-muted">' + esc(root.class_name) + '</span>' : '') +
            '</div>' +
          '</div>' +
          (root.post_url ? '<a class="gpn-btn gpn-btn-outline gpn-btn-sm" href="' + esc(root.post_url) + '" target="_blank" rel="noopener">Open Post ↗</a>' : '') +
        '</div>' +

        renderCommentCard(root, false) +
        (replies.length
          ? replies.map((rp) => renderCommentCard(rp, true)).join('')
          : '<div class="gpn-muted gpn-mb" style="margin-left:22px">No replies on this question yet.</div>') +

        '<form id="frmTeacherReply" class="gpn-card" style="margin-top:14px;border-color:var(--gpn-gold)">' +
          '<div class="gpn-flex gpn-mb"><span class="gpn-badge gpn-badge-official">★ Official Teacher Reply</span><span class="gpn-muted">Publishes immediately as <strong>' + esc(user.displayName) + ' (' + esc(user.userId) + ')</strong></span></div>' +
          '<div class="gpn-field"><label for="trReplyText">Write Official Teacher Answer *</label><textarea class="gpn-textarea" id="trReplyText" required minlength="2" maxlength="3000" placeholder="Type a clear, helpful explanation for students..."></textarea></div>' +
          '<div class="gpn-flex gpn-mt"><button type="submit" class="gpn-btn gpn-btn-gold" id="btnSendTeacherReply">★ Publish Official Teacher Answer</button></div>' +
        '</form>';

      body.querySelectorAll('.btnThMod').forEach((b) => {
        b.addEventListener('click', async () => {
          const r = await GPN.api('discussions.admin.moderate', { commentId: b.dataset.id, action: b.dataset.act });
          if (r.ok) { toast(b.dataset.act + ' done.', 'ok'); openThreadModal(rootId); loadDiscussions(); }
          else toast(r.error, 'err');
        });
      });

      body.querySelector('#frmTeacherReply').addEventListener('submit', async (e) => {
        e.preventDefault();
        const text = body.querySelector('#trReplyText').value.trim();
        if (text.length < 2) { toast('Enter a reply first.', 'warn'); return; }
        const btn = body.querySelector('#btnSendTeacherReply');
        btn.disabled = true;
        btn.textContent = 'Publishing...';
        const r = await GPN.api('discussions.teacher.reply', { parentId: root.id || rootId, contentText: text });
        btn.disabled = false;
        btn.textContent = '★ Publish Official Teacher Answer';
        if (r.ok) {
          toast('Official Teacher Answer published live on Blogger!', 'ok');
          openThreadModal(root.id || rootId);
          loadDiscussions();
        } else {
          toast(r.error || 'Could not publish teacher reply.', 'err');
        }
      });
    }

    /* ---- ELIGIBLE LABELS & SETTINGS MODAL (SUPER_ADMIN T0001) ---- */
    function openSettingsModal() {
      const cfg = state.settings || { enabled: true, eligibleLabels: [], maxDepth: 1, pageSize: 15 };
      const labels = (cfg.eligibleLabels || []).slice();

      openModal('Student Discussions Settings & Eligible Blogger Labels (#42)',
        '<div class="gpn-alert"><strong>Strict ONE POST = ONE LABEL Rule:</strong> The Blogger discussion widget activates ONLY on single-label educational posts whose exact label appears below. Homepage, About Us, Contact Us, and static pages never load the widget.</div>' +
        '<form id="frmDiscCfg">' +
          '<label class="gpn-check-inline gpn-mb"><input type="checkbox" id="cfgDiscOn"' + (cfg.enabled ? ' checked' : '') + '> <strong>Enable Student Discussions Globally (COMMENTS_ENABLED)</strong></label>' +
          '<div class="gpn-form-row">' +
            '<div class="gpn-field"><label for="cfgPageSize">Root Comments Per Page</label><input class="gpn-input" type="number" min="5" max="50" id="cfgPageSize" value="' + esc(cfg.pageSize || 15) + '"></div>' +
            '<div class="gpn-field"><label for="cfgMaxDepth">Reply Depth (0 = No Replies, 1 = Threaded)</label><select class="gpn-select" id="cfgMaxDepth"><option value="1"' + (Number(cfg.maxDepth) !== 0 ? ' selected' : '') + '>1 (Questions + Replies)</option><option value="0"' + (Number(cfg.maxDepth) === 0 ? ' selected' : '') + '>0 (Root Comments Only)</option></select></div>' +
          '</div>' +
          '<div class="gpn-field gpn-mt">' +
            '<label for="cfgNewLabel">Add Eligible Blogger Post Label (exact match)</label>' +
            '<div class="gpn-toolbar">' +
              '<input class="gpn-input" id="cfgNewLabel" placeholder="e.g. Class 10 Maths" style="flex:1">' +
              '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnAddCfgLabel">+ Add Label</button>' +
            '</div>' +
          '</div>' +
          '<div id="cfgLabelsChips" class="gpn-flex gpn-mb"></div>' +
          '<div class="gpn-mt"><button type="submit" class="gpn-btn gpn-btn-gold" id="btnSaveDiscCfg">💾 Save &amp; Sync to Cloudflare Edge</button></div>' +
        '</form>',
        { wide: true }
      );

      const chipWrap = document.getElementById('cfgLabelsChips');
      function drawChips() {
        if (!labels.length) {
          chipWrap.innerHTML = '<span class="gpn-muted">No eligible labels configured yet.</span>';
          return;
        }
        chipWrap.innerHTML = labels.map((l, idx) =>
          '<span class="gpn-badge gpn-badge-gold" style="padding:5px 10px;font-size:0.82rem;text-transform:none">' +
            esc(l) + ' <button type="button" data-idx="' + idx + '" class="btnRmLbl" style="background:none;border:none;color:inherit;cursor:pointer;font-weight:900;margin-left:4px">✕</button>' +
          '</span>'
        ).join('');
        chipWrap.querySelectorAll('.btnRmLbl').forEach((b) => {
          b.addEventListener('click', () => { labels.splice(Number(b.dataset.idx), 1); drawChips(); });
        });
      }
      drawChips();

      document.getElementById('btnAddCfgLabel').addEventListener('click', () => {
        const inp = document.getElementById('cfgNewLabel');
        const val = inp.value.trim();
        if (!val) return;
        if (!labels.some((x) => x.toLowerCase() === val.toLowerCase())) {
          labels.push(val);
          drawChips();
        }
        inp.value = '';
      });

      document.getElementById('frmDiscCfg').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById('btnSaveDiscCfg');
        btn.disabled = true;
        btn.textContent = 'Saving & Syncing...';
        const r = await GPN.api('discussions.settings.labels', {
          enabled: document.getElementById('cfgDiscOn').checked,
          eligibleLabels: labels,
          maxDepth: Number(document.getElementById('cfgMaxDepth').value || 1),
          pageSize: Number(document.getElementById('cfgPageSize').value || 15)
        });
        btn.disabled = false;
        btn.textContent = '💾 Save & Sync to Cloudflare Edge';
        if (r.ok) {
          closeModal(true);
          const syncNote = r.data.edgeSync && r.data.edgeSync.synced ? 'Synced to Cloudflare Edge!' : 'Saved in MASTER > Settings (syncs once Worker #3 is live).';
          toast(syncNote, 'ok');
          await loadSettingsMeta();
          loadDiscussions();
        } else {
          toast(r.error || 'Could not save settings.', 'err');
        }
      });
    }

    // Filter Controls Wiring
    function applyFiltersFromUI() {
      state.status = container.querySelector('#dStatus').value;
      state.className = container.querySelector('#dClass').value;
      state.postLabel = container.querySelector('#dLabel').value;
      state.subjectName = container.querySelector('#dSubject').value.trim();
      state.dateFrom = container.querySelector('#dFrom').value;
      state.dateTo = container.querySelector('#dTo').value;
      state.search = container.querySelector('#dSearch').value.trim();
      state.unansweredOnly = container.querySelector('#dUnansOnly').checked;
      state.page = 1;
      loadDiscussions();
    }

    container.querySelector('#btnDiscApply').addEventListener('click', applyFiltersFromUI);
    container.querySelector('#dStatus').addEventListener('change', applyFiltersFromUI);
    container.querySelector('#dClass').addEventListener('change', applyFiltersFromUI);
    container.querySelector('#dLabel').addEventListener('change', applyFiltersFromUI);
    container.querySelector('#dSearch').addEventListener('keydown', (e) => { if (e.key === 'Enter') applyFiltersFromUI(); });
    container.querySelector('#btnDiscRefresh').addEventListener('click', async () => { await loadSettingsMeta(); loadDiscussions(); });
    container.querySelector('#btnDiscReset').addEventListener('click', () => {
      container.querySelector('#dStatus').value = 'PENDING';
      container.querySelector('#dClass').value = 'ALL';
      container.querySelector('#dLabel').value = '';
      container.querySelector('#dSubject').value = '';
      container.querySelector('#dFrom').value = '';
      container.querySelector('#dTo').value = '';
      container.querySelector('#dSearch').value = '';
      container.querySelector('#dUnansOnly').checked = false;
      applyFiltersFromUI();
    });

    const setBtn = container.querySelector('#btnDiscSettings');
    if (setBtn) setBtn.addEventListener('click', openSettingsModal);

    if (canModerate) {
      container.querySelectorAll('.btnBulkMod').forEach((b) => {
        b.addEventListener('click', () => runModeration(Array.from(state.selectedIds), b.dataset.act));
      });
      const clrBtn = container.querySelector('#btnBulkClear');
      if (clrBtn) {
        clrBtn.addEventListener('click', () => {
          state.selectedIds.clear();
          container.querySelectorAll('.chkDiscItem, #chkDiscAll').forEach((c) => { c.checked = false; });
          syncBulkBar();
        });
      }
    }

    await loadSettingsMeta();
    loadDiscussions();
  }

  window.GPN_MODULES = window.GPN_MODULES || {};
  window.GPN_MODULES['admin-discussions'] = { render };
})();
