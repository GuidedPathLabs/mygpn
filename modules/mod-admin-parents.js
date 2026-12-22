/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.5.11 — Step E-7 Modular Split)
 * File: gpn-hub/modules/mod-admin-parents.js
 * Sub-Module of admin-students:
 *   - Tab 4: Linked Parents Directory (P0001+) with Instant Search, Pagination
 *            (50/page for 10,000+ scale), Edit, Reset Password, and
 *            Sibling-Aware Super-Admin Hard Delete (forceUnlink flow)
 *   - Bilingual Parent-to-Child Note Presets (NPxxxx) Full CRUD
 * ============================================================================ */

(function () {
  'use strict';

  const NS = window.GPN_ADMIN_STUDENTS = window.GPN_ADMIN_STUDENTS || {};
  NS.tabs = NS.tabs || {};

  const {
    esc, isValidPhone10, cleanPhone10, statusBadge, toast,
    openModal, closeModal, confirm: confirmDialog, empty, skeletonCards
  } = GPN.ui;

  const R2_BASE = 'https://assets.guidedpathnoida.in/gpn/gpn-big-merge/';
  const ICO_NOTES = R2_BASE + 'icon-announcements.png';

  function sweep(node) {
    if (node && typeof GPN.ui.sweepBrokenImages === 'function') {
      GPN.ui.sweepBrokenImages(node);
    }
  }

  /* ==========================================================================
   * TAB 4: PARENTS DIRECTORY & BILINGUAL PARENT NOTE PRESETS (NPxxxx)
   * ========================================================================== */
  async function renderParentsAndPresetsTab(el, ctx) {
    const isSuper = Boolean(ctx && ctx.isSuper);
    const ICO = NS.ICO || {};
    const iconHtml = NS.iconHtml || (() => '');

    el.innerHTML = skeletonCards(2);
    const [pRes, npRes] = await Promise.all([
      GPN.api('master.parents.list'),
      GPN.api('master.notePresets.list', { includeInactive: true })
    ]);

    const parents = (pRes.ok && pRes.data && pRes.data.parents) || [];
    const presets = (npRes.ok && npRes.data && npRes.data.presets) || [];
    const PAGE_SIZE = 50;
    let curPage = 1;
    let curQuery = '';

    el.innerHTML =
      '<div class="gpn-card gpn-mb">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + iconHtml(ICO.parents, 'parent-portal', 'gpn-r2-ico-sm') + '<span>Linked Parents Directory (' + parents.length + ')</span></h3>' +
          '<input class="gpn-input" id="fParSearch" placeholder="Filter parent name, mobile, ID..." style="max-width:240px">' +
        '</div>' +
        '<div id="parTblWrap"></div>' +
      '</div>' +

      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + iconHtml(ICO_NOTES, 'icon-announcements', 'gpn-r2-ico-sm') + '<span>Bilingual Parent-to-Child Note Presets (' + presets.length + ')</span></h3>' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnAddPreset">+ Add Preset</button>' +
        '</div>' +
        '<p class="gpn-muted" style="margin-top:0">Parents tap these curated bilingual encouragement notes in the Parent Portal to cheer on their children.</p>' +
        '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>ID</th><th>Category</th><th>English / हिन्दी Message</th><th>Status</th><th>Actions</th></tr></thead><tbody>' +
        (presets.length
          ? presets.map((n) =>
              '<tr><td><strong>' + esc(n.Preset_ID) + '</strong></td>' +
              '<td>' + (n.Emoji ? (esc(n.Emoji) + ' ') : '') + esc(n.Category) + '</td>' +
              '<td><div>' + esc(n.Text_EN) + '</div><div class="gpn-muted" style="font-size:0.8rem">' + esc(n.Text_HI || '') + '</div></td>' +
              '<td>' + statusBadge(n.Status) + '</td>' +
              '<td><div class="gpn-flex">' +
                '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnEdNp" data-id="' + esc(n.Preset_ID) + '">Edit</button>' +
                '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm btnDelNp" data-id="' + esc(n.Preset_ID) + '">Delete</button>' +
              '</div></td></tr>'
            ).join('')
          : '<tr><td colspan="5">' + empty('No presets configured.') + '</td></tr>') +
        '</tbody></table></div>' +
      '</div>';

    sweep(el);

    function drawParents() {
      const term = curQuery.toLowerCase().trim();
      const filtered = term
        ? parents.filter((p) => (
            (p.Parent_ID || '') + ' ' +
            (p.Parent_Name || '') + ' ' +
            (p.Parent_Phone || '') + ' ' +
            (p.Parent_Email || '') + ' ' +
            (p.Linked_Student_IDs || '')
          ).toLowerCase().includes(term))
        : parents;

      const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
      if (curPage > totalPages) curPage = totalPages;
      const start = (curPage - 1) * PAGE_SIZE;
      const slice = filtered.slice(start, start + PAGE_SIZE);

      const tblWrap = el.querySelector('#parTblWrap');
      tblWrap.innerHTML =
        '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Parent ID</th><th>Name</th><th>Mobile / WhatsApp</th><th>Linked Students</th><th>Status</th><th>Actions</th></tr></thead><tbody>' +
        (slice.length
          ? slice.map((p) => {
              const wa = NS.waHref(p.Parent_WhatsApp || p.Parent_Phone);
              return (
                '<tr><td><strong>' + esc(p.Parent_ID) + '</strong></td>' +
                '<td>' + esc(p.Parent_Name) + '<div class="gpn-muted" style="font-size:0.76rem">' + esc(p.Parent_Email || '') + '</div></td>' +
                '<td>' + esc(p.Parent_Phone) + (wa ? ' <a class="gpn-sc-pill gpn-sc-pill-wa" style="padding:2px 6px;min-height:22px;font-size:0.72rem" href="' + esc(wa) + '" target="_blank" rel="noopener noreferrer">WA</a>' : '') + '</td>' +
                '<td><code>' + esc(p.Linked_Student_IDs || '-') + '</code></td>' +
                '<td>' + statusBadge(p.Parent_Status) + '</td>' +
                '<td><div class="gpn-flex">' +
                  '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnEdPar" data-id="' + esc(p.Parent_ID) + '">Edit</button>' +
                  '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnRstPar" data-id="' + esc(p.Parent_ID) + '" title="Reset Parent Password">Reset PW</button>' +
                  (isSuper ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm btnDelPar" data-id="' + esc(p.Parent_ID) + '" title="Hard Delete Parent">Delete</button>' : '') +
                '</div></td></tr>'
              );
            }).join('')
          : '<tr><td colspan="6">' + empty('No parent accounts match.') + '</td></tr>') +
        '</tbody></table></div>' +
        (filtered.length > PAGE_SIZE
          ? '<div class="gpn-sc-pager">' +
              '<span class="gpn-muted" style="font-size:0.78rem">Showing ' + (start + 1) + '–' + Math.min(start + slice.length, filtered.length) + ' of ' + filtered.length + ' parents</span>' +
              '<div class="gpn-flex" style="gap:6px">' +
                '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="parPgPrev"' + (curPage <= 1 ? ' disabled' : '') + '>Prev</button>' +
                '<span class="gpn-badge gpn-badge-info">' + curPage + ' / ' + totalPages + '</span>' +
                '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="parPgNext"' + (curPage >= totalPages ? ' disabled' : '') + '>Next</button>' +
              '</div></div>'
          : '');

      const prevBtn = tblWrap.querySelector('#parPgPrev');
      if (prevBtn) prevBtn.addEventListener('click', () => { if (curPage > 1) { curPage--; drawParents(); } });
      const nextBtn = tblWrap.querySelector('#parPgNext');
      if (nextBtn) nextBtn.addEventListener('click', () => { if (curPage < totalPages) { curPage++; drawParents(); } });

      tblWrap.querySelectorAll('.btnEdPar').forEach((b) => {
        b.addEventListener('click', () => {
          const par = parents.find((x) => x.Parent_ID === b.dataset.id);
          if (par) openParentEditModal(par, () => renderParentsAndPresetsTab(el, ctx));
        });
      });
      tblWrap.querySelectorAll('.btnRstPar').forEach((b) => {
        b.addEventListener('click', () => NS.resetAccountPassword('PARENT', b.dataset.id));
      });
      tblWrap.querySelectorAll('.btnDelPar').forEach((b) => {
        b.addEventListener('click', async () => {
          const par = parents.find((x) => x.Parent_ID === b.dataset.id);
          const linkedTxt = par && par.Linked_Student_IDs ? (' Linked student(s): ' + par.Linked_Student_IDs + '.') : '';
          const ok = await confirmDialog(
            'Hard Delete Parent ' + b.dataset.id + '?',
            'Permanently removes this parent login.' + linkedTxt + ' Student records, receipts, and Contact Directory stay intact.',
            { requireText: 'DELETE', danger: true }
          );
          if (!ok) return;
          let dr = await GPN.api('master.parents.hardDelete', { parentId: b.dataset.id, confirmText: 'DELETE', forceUnlink: false });
          if (!dr.ok && dr.code === 'LINKED_STUDENTS_EXIST') {
            const ok2 = await confirmDialog('Unlink Students & Delete Parent?', dr.error, { danger: true, okText: 'Unlink & Delete' });
            if (!ok2) return;
            dr = await GPN.api('master.parents.hardDelete', { parentId: b.dataset.id, confirmText: 'DELETE', forceUnlink: true });
          }
          if (dr.ok) {
            toast('Parent ' + b.dataset.id + ' deleted cleanly.', 'ok');
            renderParentsAndPresetsTab(el, ctx);
          } else {
            toast(dr.error || 'Delete failed.', 'err');
          }
        });
      });
    }

    drawParents();

    let parSearchT = null;
    el.querySelector('#fParSearch').addEventListener('input', (e) => {
      clearTimeout(parSearchT);
      const val = e.target.value;
      parSearchT = setTimeout(() => { curQuery = val; curPage = 1; drawParents(); }, 150);
    });

    el.querySelector('#btnAddPreset').addEventListener('click', () => {
      openPresetModal(null, () => renderParentsAndPresetsTab(el, ctx));
    });
    el.querySelectorAll('.btnEdNp').forEach((b) => {
      b.addEventListener('click', () => {
        const np = presets.find((x) => x.Preset_ID === b.dataset.id);
        if (np) openPresetModal(np, () => renderParentsAndPresetsTab(el, ctx));
      });
    });
    el.querySelectorAll('.btnDelNp').forEach((b) => {
      b.addEventListener('click', async () => {
        const ok = await confirmDialog('Delete Note Preset?', 'Remove preset ' + b.dataset.id + '?', { danger: true });
        if (!ok) return;
        const r = await GPN.api('master.notePresets.delete', { presetId: b.dataset.id });
        if (r.ok) { toast('Preset deleted.', 'ok'); renderParentsAndPresetsTab(el, ctx); }
        else toast(r.error || 'Delete failed.', 'err');
      });
    });
  }

  /* ==========================================================================
   * MODAL 1: EDIT PARENT ACCOUNT
   * ========================================================================== */
  function openParentEditModal(parent, onSaved) {
    const p = parent || {};
    const curStatus = String(p.Parent_Status || 'ACTIVE').toUpperCase();
    openModal('Edit Parent — ' + p.Parent_ID,
      '<form id="frmParEdit">' +
        (p.Linked_Student_IDs ? '<div class="gpn-alert gpn-alert-info" style="margin-top:0;font-size:0.82rem">Linked Student(s): <strong>' + esc(p.Linked_Student_IDs) + '</strong></div>' : '') +
        '<div class="gpn-field"><label>Parent Full Name *</label><input class="gpn-input" id="peName" value="' + esc(p.Parent_Name || '') + '" required></div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>10-Digit Mobile *</label><input class="gpn-input" type="tel" inputmode="numeric" maxlength="10" id="pePhone" value="' + esc(p.Parent_Phone || '') + '" required></div>' +
          '<div class="gpn-field"><label>WhatsApp (10-Digit)</label><input class="gpn-input" type="tel" inputmode="numeric" maxlength="10" id="peWa" value="' + esc(p.Parent_WhatsApp || '') + '" placeholder="Same as mobile if blank"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Parent Email</label><input class="gpn-input" type="email" id="peEmail" value="' + esc(p.Parent_Email || '') + '" placeholder="Optional"></div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Account Status</label><select class="gpn-select" id="peStatus">' +
          '<option value="ACTIVE"' + (curStatus === 'ACTIVE' ? ' selected' : '') + '>ACTIVE (Portal Login Enabled)</option>' +
          '<option value="INACTIVE"' + (curStatus === 'INACTIVE' ? ' selected' : '') + '>INACTIVE (Portal Login Disabled)</option>' +
        '</select></div>' +
        '<div class="gpn-flex gpn-mt"><button type="submit" class="gpn-btn gpn-btn-primary" id="btnPeSave">Save Parent</button></div>' +
      '</form>',
      { size: 'sm' }
    );

    document.getElementById('frmParEdit').addEventListener('submit', async (e) => {
      e.preventDefault();
      const ph = document.getElementById('pePhone').value.trim();
      if (!isValidPhone10(ph)) { toast('Enter a valid 10-digit Indian mobile number.', 'err'); return; }
      const btn = document.getElementById('btnPeSave');
      btn.disabled = true;
      const r = await GPN.api('master.parents.update', {
        parentId: p.Parent_ID,
        patch: {
          Parent_Name: document.getElementById('peName').value.trim(),
          Parent_Phone: cleanPhone10(ph),
          Parent_WhatsApp: document.getElementById('peWa').value.trim() ? cleanPhone10(document.getElementById('peWa').value.trim()) : cleanPhone10(ph),
          Parent_Email: document.getElementById('peEmail').value.trim(),
          Parent_Status: document.getElementById('peStatus').value
        }
      });
      btn.disabled = false;
      if (r.ok) { closeModal(true); toast('Parent ' + p.Parent_ID + ' updated.', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Update failed.', 'err');
    });
  }

  /* ==========================================================================
   * MODAL 2: ADD / EDIT BILINGUAL NOTE PRESET (NPxxxx)
   * ========================================================================== */
  function openPresetModal(preset, onSaved) {
    const isEdit = Boolean(preset);
    const n = preset || {};
    openModal(isEdit ? 'Edit Note Preset — ' + n.Preset_ID : 'Add Bilingual Note Preset',
      '<form id="frmNp">' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label>Category</label><input class="gpn-input" id="npCat" value="' + esc(n.Category || 'Encouragement') + '"></div>' +
          '<div class="gpn-field"><label>Icon / Symbol (Optional)</label><input class="gpn-input" id="npEmoji" value="' + esc(n.Emoji || '') + '" placeholder="Optional"></div>' +
          '<div class="gpn-field"><label>Order</label><input class="gpn-input" type="number" id="npOrd" value="' + esc(n.Display_Order || 10) + '"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>English Message *</label><textarea class="gpn-textarea" id="npEn" rows="2" required>' + esc(n.Text_EN || '') + '</textarea></div>' +
        '<div class="gpn-field gpn-mt-sm"><label>हिन्दी Message</label><textarea class="gpn-textarea" id="npHi" rows="2">' + esc(n.Text_HI || '') + '</textarea></div>' +
        (isEdit ? '<div class="gpn-field gpn-mt-sm"><label>Status</label><select class="gpn-select" id="npSt"><option value="ACTIVE"' + (n.Status === 'ACTIVE' ? ' selected' : '') + '>ACTIVE</option><option value="INACTIVE"' + (n.Status === 'INACTIVE' ? ' selected' : '') + '>INACTIVE</option></select></div>' : '') +
        '<button type="submit" class="gpn-btn gpn-btn-primary gpn-mt">Save Preset</button>' +
      '</form>',
      { size: 'sm' }
    );

    document.getElementById('frmNp').addEventListener('submit', async (e) => {
      e.preventDefault();
      const r = await GPN.api('master.notePresets.save', {
        Preset_ID: isEdit ? n.Preset_ID : '',
        Category: document.getElementById('npCat').value.trim(),
        Emoji: document.getElementById('npEmoji').value.trim(),
        Display_Order: Number(document.getElementById('npOrd').value || 10),
        Text_EN: document.getElementById('npEn').value.trim(),
        Text_HI: document.getElementById('npHi').value.trim(),
        Status: isEdit ? document.getElementById('npSt').value : 'ACTIVE'
      });
      if (r.ok) { closeModal(true); toast('Preset saved.', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Save failed.', 'err');
    });
  }

  NS.tabs.parents = renderParentsAndPresetsTab;
})();
