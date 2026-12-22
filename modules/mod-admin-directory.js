/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.5.11 — Step E-7 Modular Split)
 * File: gpn-hub/modules/mod-admin-directory.js
 * Sub-Module of admin-students:
 *   - Tab 5: E-Store Customers (U0001+) CRUD + Flow 3 Offline Elevation + Pagination
 *   - Tab 6: Forever-Protected Contact Directory (C0001+) + Alumni Bulk Import +
 *            CSV Export + Isolated Super-Admin Hard Delete + Pagination
 *   - Tab 7: Annual Student Promotion Roster (Single Class or All Classes,
 *            double-promotion guard, Class 12 -> ALUMNI preserving Contacts)
 * ============================================================================ */

(function () {
  'use strict';

  const NS = window.GPN_ADMIN_STUDENTS = window.GPN_ADMIN_STUDENTS || {};
  NS.tabs = NS.tabs || {};

  const {
    esc, todayISTStr, cleanPhone10, classOptionsHtml, statusBadge,
    toast, openModal, closeModal, confirm: confirmDialog,
    loading, empty, skeletonCards
  } = GPN.ui;

  function sweep(node) {
    if (node && typeof GPN.ui.sweepBrokenImages === 'function') {
      GPN.ui.sweepBrokenImages(node);
    }
  }

  /* ==========================================================================
   * TAB 5: E-STORE CUSTOMERS (U0001+) CRUD (Incl. Flow 3 Elevation)
   * ========================================================================== */
  async function renderCustomersTab(el, ctx) {
    const lookups = (ctx && ctx.lookups) || { admins: [], batches: [] };
    const ICO = NS.ICO || {};
    const iconHtml = NS.iconHtml || (() => '');
    const PAGE_SIZE = 50;
    let allCustomers = [];
    let curPage = 1;

    el.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + iconHtml(ICO.customers, 'estore-shop', 'gpn-r2-ico-sm') + '<span>E-Store Customers (U0001+)</span></h3>' +
          '<div class="gpn-flex">' +
            '<input class="gpn-input" id="fCustSearch" placeholder="Search U-ID, name, email, phone..." style="max-width:240px">' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnCustLoad">Search</button>' +
          '</div>' +
        '</div>' +
        '<div id="custWrap">' + skeletonCards(2) + '</div>' +
      '</div>';

    sweep(el);

    function drawCustomersPage() {
      const wrap = el.querySelector('#custWrap');
      if (!allCustomers.length) {
        wrap.innerHTML = empty('No E-Store customers registered yet.');
        return;
      }

      const totalPages = Math.max(1, Math.ceil(allCustomers.length / PAGE_SIZE));
      if (curPage > totalPages) curPage = totalPages;
      const start = (curPage - 1) * PAGE_SIZE;
      const slice = allCustomers.slice(start, start + PAGE_SIZE);

      wrap.innerHTML =
        '<div class="gpn-muted gpn-mb">Showing ' + (start + 1) + '–' + Math.min(start + slice.length, allCustomers.length) + ' of ' + allCustomers.length + ' E-Store customer(s)</div>' +
        '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Customer ID</th><th>Name &amp; Class</th><th>Email / Mobile</th><th>Profile &amp; Welcome Perk</th><th>Linked S-ID</th><th>Status</th><th>Actions</th></tr></thead><tbody>' +
        slice.map((c) => {
          const isUnlinked = !String(c.Linked_Student_ID || '').trim();
          const emailOk = String(c.Email_Verified).toUpperCase() === 'TRUE';
          const phoneOk = String(c.Phone_Verified).toUpperCase() === 'TRUE';
          return (
            '<tr><td><strong>' + esc(c.Customer_ID) + '</strong></td>' +
            '<td><strong>' + esc(c.Full_Name) + '</strong><div class="gpn-muted" style="font-size:0.76rem">' + esc(c.Class || '-') + '</div></td>' +
            '<td><div>' + esc(c.Email || '-') + (emailOk ? ' <span class="gpn-badge gpn-badge-ok" style="font-size:0.65rem;padding:1px 5px">Verified</span>' : '') + '</div>' +
            '<div class="gpn-muted" style="font-size:0.76rem">' + esc(c.Phone || 'Not verified') + (phoneOk ? ' <span class="gpn-badge gpn-badge-ok" style="font-size:0.65rem;padding:1px 5px">Verified</span>' : '') + '</div></td>' +
            '<td><span class="gpn-badge gpn-badge-info">' + esc(c.Profile_Pct || 25) + '%</span> ' + statusBadge(c.Welcome_Reward_Status || 'NONE') +
            (c.Welcome_Coupon_Code ? '<div class="gpn-muted" style="font-size:0.75rem"><code>' + esc(c.Welcome_Coupon_Code) + '</code></div>' : '') + '</td>' +
            '<td><code>' + esc(c.Linked_Student_ID || '-') + '</code></td>' +
            '<td>' + statusBadge(c.Status) + '</td>' +
            '<td><div class="gpn-flex">' +
              (isUnlinked ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm btnUpgCustOff" data-id="' + esc(c.Customer_ID) + '">+ Offline</button>' : '') +
              '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnEdCust" data-id="' + esc(c.Customer_ID) + '">Edit</button>' +
              '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnPwCust" data-id="' + esc(c.Customer_ID) + '" title="Reset Customer Password">Reset PW</button>' +
              '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm btnDelCust" data-id="' + esc(c.Customer_ID) + '">Delete</button>' +
            '</div></td></tr>'
          );
        }).join('') +
        '</tbody></table></div>' +
        (allCustomers.length > PAGE_SIZE
          ? '<div class="gpn-sc-pager">' +
              '<span class="gpn-muted" style="font-size:0.78rem">Page ' + curPage + ' of ' + totalPages + '</span>' +
              '<div class="gpn-flex" style="gap:6px">' +
                '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="custPgPrev"' + (curPage <= 1 ? ' disabled' : '') + '>Prev</button>' +
                '<span class="gpn-badge gpn-badge-info">' + curPage + ' / ' + totalPages + '</span>' +
                '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="custPgNext"' + (curPage >= totalPages ? ' disabled' : '') + '>Next</button>' +
              '</div></div>'
          : '');

      const prevBtn = wrap.querySelector('#custPgPrev');
      if (prevBtn) prevBtn.addEventListener('click', () => { if (curPage > 1) { curPage--; drawCustomersPage(); } });
      const nextBtn = wrap.querySelector('#custPgNext');
      if (nextBtn) nextBtn.addEventListener('click', () => { if (curPage < totalPages) { curPage++; drawCustomersPage(); } });

      wrap.querySelectorAll('.btnUpgCustOff').forEach((b) => {
        b.addEventListener('click', () => {
          const c = allCustomers.find((x) => x.Customer_ID === b.dataset.id);
          if (!c) return;
          const validCls = GPN.CLASSES.includes(String(c.Class || '').trim()) ? String(c.Class).trim() : '';
          NS.openStudentFormModal(null, lookups, loadCust, {
            entityType: 'CUSTOMER',
            accountType: 'CUSTOMER_ESTORE',
            accountId: c.Customer_ID,
            studentId: '',
            customerId: c.Customer_ID,
            displayName: c.Full_Name || c.Customer_ID,
            fatherName: '',
            className: validCls,
            board: 'CBSE',
            schoolName: '',
            phone: cleanPhone10(c.Phone || ''),
            whatsapp: cleanPhone10(c.Phone || ''),
            studentEmail: c.Email || '',
            parentEmail: '',
            mode: 'ESTORE',
            canUpgradeToOffline: true,
            alreadyOffline: false,
            badgeLabel: c.Customer_ID + ' • E-Store'
          });
        });
      });

      wrap.querySelectorAll('.btnEdCust').forEach((b) => {
        b.addEventListener('click', () => {
          const c = allCustomers.find((x) => x.Customer_ID === b.dataset.id);
          if (!c) return;
          openModal('Edit Customer — ' + c.Customer_ID,
            '<form id="frmCust">' +
              '<div class="gpn-field"><label>Full Name *</label><input class="gpn-input" id="cuName" value="' + esc(c.Full_Name || '') + '" required></div>' +
              '<div class="gpn-field gpn-mt-sm"><label>Email *</label><input class="gpn-input" type="email" id="cuEmail" value="' + esc(c.Email || '') + '" required></div>' +
              '<div class="gpn-form-row gpn-mt-sm">' +
                '<div class="gpn-field"><label>10-Digit Mobile</label><input class="gpn-input" maxlength="10" id="cuPhone" value="' + esc(c.Phone || '') + '"></div>' +
                '<div class="gpn-field"><label>Linked Student ID</label><input class="gpn-input" id="cuLink" value="' + esc(c.Linked_Student_ID || '') + '" placeholder="S0001"></div>' +
              '</div>' +
              '<div class="gpn-field gpn-mt-sm"><label>Status</label><select class="gpn-select" id="cuSt"><option value="ACTIVE"' + (c.Status === 'ACTIVE' ? ' selected' : '') + '>ACTIVE</option><option value="INACTIVE"' + (c.Status === 'INACTIVE' ? ' selected' : '') + '>INACTIVE</option></select></div>' +
              '<button type="submit" class="gpn-btn gpn-btn-primary gpn-mt">Save Customer</button>' +
            '</form>',
            { size: 'sm' }
          );
          document.getElementById('frmCust').addEventListener('submit', async (e) => {
            e.preventDefault();
            const ur = await GPN.api('master.customers.update', {
              customerId: c.Customer_ID,
              patch: {
                Full_Name: document.getElementById('cuName').value.trim(),
                Email: document.getElementById('cuEmail').value.trim(),
                Phone: document.getElementById('cuPhone').value.trim(),
                Linked_Student_ID: document.getElementById('cuLink').value.trim(),
                Status: document.getElementById('cuSt').value
              }
            });
            if (ur.ok) { closeModal(true); toast('Customer updated.', 'ok'); loadCust(); }
            else toast(ur.error || 'Update failed.', 'err');
          });
        });
      });

      wrap.querySelectorAll('.btnPwCust').forEach((b) => {
        b.addEventListener('click', () => NS.resetAccountPassword('CUSTOMER', b.dataset.id));
      });
      wrap.querySelectorAll('.btnDelCust').forEach((b) => {
        b.addEventListener('click', async () => {
          const ok = await confirmDialog('Delete Customer ' + b.dataset.id + '?', 'Removes this E-Store customer login (orders remain archived for tax audit).', { requireText: 'DELETE', danger: true });
          if (!ok) return;
          let dr = await GPN.api('master.customers.delete', { customerId: b.dataset.id, confirmText: 'DELETE', forceUnlink: false });
          if (!dr.ok && dr.code === 'LINKED_STUDENT_EXISTS') {
            const ok2 = await confirmDialog('Unlink & Delete Customer?', dr.error, { danger: true, okText: 'Unlink & Delete' });
            if (!ok2) return;
            dr = await GPN.api('master.customers.delete', { customerId: b.dataset.id, confirmText: 'DELETE', forceUnlink: true });
          }
          if (dr.ok) { toast('Customer deleted.', 'ok'); loadCust(); }
          else toast(dr.error || 'Delete failed.', 'err');
        });
      });
    }

    async function loadCust() {
      const wrap = el.querySelector('#custWrap');
      wrap.innerHTML = skeletonCards(2);
      const r = await GPN.api('master.customers.list', { search: el.querySelector('#fCustSearch').value.trim() });
      if (!r.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }
      allCustomers = (r.data && r.data.customers) || [];
      curPage = 1;
      drawCustomersPage();
    }

    el.querySelector('#btnCustLoad').addEventListener('click', loadCust);
    el.querySelector('#fCustSearch').addEventListener('keydown', (e) => { if (e.key === 'Enter') loadCust(); });
    loadCust();
  }

  /* ==========================================================================
   * TAB 6: FOREVER-PROTECTED CONTACT DIRECTORY (C0001+) + ALUMNI BULK IMPORT
   * ========================================================================== */
  async function renderContactsTab(el, ctx) {
    const isSuper = Boolean(ctx && ctx.isSuper);
    const ICO = NS.ICO || {};
    const iconHtml = NS.iconHtml || (() => '');
    const PAGE_SIZE = 50;
    let lastContacts = [];
    let curPage = 1;

    el.innerHTML =
      '<div class="gpn-card">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + iconHtml(ICO.contacts, 'icon-profile', 'gpn-r2-ico-sm') + '<span>Forever-Protected Contact Directory</span></h3>' +
          '<div class="gpn-flex">' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnCtCsv">Export CSV</button>' +
            '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnCtImport">Alumni Bulk Import</button>' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnCtAdd">+ Add Contact</button>' +
          '</div></div>' +
        '<div class="gpn-filter-bar gpn-mb">' +
          '<input class="gpn-input" id="fCtSearch" placeholder="Search C-ID, name, phone, school..." style="max-width:240px">' +
          '<select class="gpn-select" id="fCtClass" style="max-width:140px">' + classOptionsHtml('ALL', { includeAll: true }) + '</select>' +
          '<select class="gpn-select" id="fCtStatus" style="max-width:135px"><option value="ALL">All Status</option><option value="ACTIVE">ACTIVE</option><option value="LEAD">LEAD</option><option value="ALUMNI">ALUMNI</option><option value="ARCHIVED">ARCHIVED</option></select>' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnCtFilter">Filter</button>' +
        '</div>' +
        '<div id="ctWrap">' + skeletonCards(2) + '</div>' +
      '</div>';

    sweep(el);

    function drawContactsPage() {
      const wrap = el.querySelector('#ctWrap');
      if (!lastContacts.length) {
        wrap.innerHTML = empty('No contacts match.');
        return;
      }

      const totalPages = Math.max(1, Math.ceil(lastContacts.length / PAGE_SIZE));
      if (curPage > totalPages) curPage = totalPages;
      const start = (curPage - 1) * PAGE_SIZE;
      const slice = lastContacts.slice(start, start + PAGE_SIZE);

      wrap.innerHTML =
        '<div class="gpn-muted gpn-mb">Showing ' + (start + 1) + '–' + Math.min(start + slice.length, lastContacts.length) + ' of ' + lastContacts.length + ' permanent contact record(s)</div>' +
        '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Contact ID</th><th>Name &amp; Guardian</th><th>Phone / WhatsApp</th><th>Class / School</th><th>Status</th><th>Actions</th></tr></thead><tbody>' +
        slice.map((c) => {
          const wa = NS.waHref(c.WhatsApp || c.Phone);
          return (
            '<tr><td><strong>' + esc(c.Contact_ID) + '</strong><div class="gpn-muted" style="font-size:0.75rem">' + esc(c.Student_ID || c.Source || '') + '</div></td>' +
            '<td><strong>' + esc(c.Student_Name) + '</strong><div class="gpn-muted" style="font-size:0.76rem">' + esc(c.Father_Name || '') + '</div></td>' +
            '<td>' + esc(c.Phone || '-') + (wa ? ' <a class="gpn-sc-pill gpn-sc-pill-wa" style="padding:2px 6px;min-height:22px;font-size:0.72rem" href="' + esc(wa) + '" target="_blank" rel="noopener noreferrer">WA</a>' : '') + '</td>' +
            '<td>' + esc(c.Class || '-') + '<div class="gpn-muted" style="font-size:0.76rem">' + esc(c.School_Name || '') + '</div></td>' +
            '<td>' + statusBadge(c.Status) + '</td>' +
            '<td><div class="gpn-flex">' +
              '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnEdCt" data-id="' + esc(c.Contact_ID) + '">Edit</button>' +
              (isSuper ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm btnDelCt" data-id="' + esc(c.Contact_ID) + '" title="Hard Delete Contact">Delete</button>' : '') +
            '</div></td></tr>'
          );
        }).join('') +
        '</tbody></table></div>' +
        (lastContacts.length > PAGE_SIZE
          ? '<div class="gpn-sc-pager">' +
              '<span class="gpn-muted" style="font-size:0.78rem">Page ' + curPage + ' of ' + totalPages + '</span>' +
              '<div class="gpn-flex" style="gap:6px">' +
                '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="ctPgPrev"' + (curPage <= 1 ? ' disabled' : '') + '>Prev</button>' +
                '<span class="gpn-badge gpn-badge-info">' + curPage + ' / ' + totalPages + '</span>' +
                '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="ctPgNext"' + (curPage >= totalPages ? ' disabled' : '') + '>Next</button>' +
              '</div></div>'
          : '');

      const prevBtn = wrap.querySelector('#ctPgPrev');
      if (prevBtn) prevBtn.addEventListener('click', () => { if (curPage > 1) { curPage--; drawContactsPage(); } });
      const nextBtn = wrap.querySelector('#ctPgNext');
      if (nextBtn) nextBtn.addEventListener('click', () => { if (curPage < totalPages) { curPage++; drawContactsPage(); } });

      wrap.querySelectorAll('.btnEdCt').forEach((b) => {
        b.addEventListener('click', () => {
          const c = lastContacts.find((x) => x.Contact_ID === b.dataset.id);
          if (c) openContactModal(c, loadContacts);
        });
      });

      wrap.querySelectorAll('.btnDelCt').forEach((b) => {
        b.addEventListener('click', async () => {
          const ok = await confirmDialog('Permanently Remove Contact ' + b.dataset.id + '?', 'Isolated Super-Admin (T0001) removal from Forever-Protected Contact Directory.', { requireText: 'DELETE', danger: true });
          if (!ok) return;
          const dr = await GPN.api('master.contacts.hardDelete', { contactId: b.dataset.id, confirmText: 'DELETE' });
          if (dr.ok) { toast('Contact ' + b.dataset.id + ' deleted.', 'ok'); loadContacts(); }
          else toast(dr.error || 'Delete failed.', 'err');
        });
      });
    }

    async function loadContacts() {
      const wrap = el.querySelector('#ctWrap');
      wrap.innerHTML = skeletonCards(2);
      const r = await GPN.api('master.contacts.list', {
        search: el.querySelector('#fCtSearch').value.trim(),
        className: el.querySelector('#fCtClass').value,
        status: el.querySelector('#fCtStatus').value
      });
      if (!r.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }
      lastContacts = (r.data && r.data.contacts) || [];
      curPage = 1;
      drawContactsPage();
    }

    el.querySelector('#btnCtAdd').addEventListener('click', () => openContactModal(null, loadContacts));
    el.querySelector('#btnCtFilter').addEventListener('click', loadContacts);
    el.querySelector('#fCtSearch').addEventListener('keydown', (e) => { if (e.key === 'Enter') loadContacts(); });
    el.querySelector('#btnCtCsv').addEventListener('click', () => {
      NS.downloadCsv('GPN_Contact_Directory_' + todayISTStr() + '.csv',
        ['Contact_ID', 'Student_ID', 'Student_Name', 'Father_Name', 'Phone', 'WhatsApp', 'Email', 'Class', 'School_Name', 'Status'],
        lastContacts.map((c) => [c.Contact_ID, c.Student_ID, c.Student_Name, c.Father_Name, c.Phone, c.WhatsApp, c.Email, c.Class, c.School_Name, c.Status])
      );
    });

    el.querySelector('#btnCtImport').addEventListener('click', () => {
      openModal('Alumni / Inquiry Bulk Import (Up to 300 Rows)',
        '<p class="gpn-muted" style="margin-top:0">Paste lines: <code>Student_Name, Father_Name, Phone, Class, School_Name, Email</code></p>' +
        '<div class="gpn-form-row gpn-mb">' +
          '<div class="gpn-field"><label>Default Status</label><select class="gpn-select" id="impSt"><option value="ALUMNI">ALUMNI</option><option value="LEAD">LEAD</option></select></div>' +
          '<div class="gpn-field"><label>Source Label</label><input class="gpn-input" id="impSrc" value="ALUMNI_BULK_IMPORT"></div>' +
        '</div>' +
        '<textarea class="gpn-textarea" id="impRaw" rows="6" placeholder="Riya Verma, Sunil Verma, 9811223344, Class 12, DPS Noida, riya@example.com"></textarea>' +
        '<button type="button" class="gpn-btn gpn-btn-primary gpn-mt" id="btnRunImp">Import Contacts</button>',
        { size: 'md' }
      );
      document.getElementById('btnRunImp').addEventListener('click', async () => {
        const rows = NS.parseDelimitedRows(document.getElementById('impRaw').value).map((c) => ({
          Student_Name: c[0] || '', Father_Name: c[1] || '', Phone: c[2] || '',
          Class: c[3] || '', School_Name: c[4] || '', Email: c[5] || ''
        }));
        if (!rows.length) { toast('Paste at least one contact line.', 'warn'); return; }
        const r = await GPN.api('master.contacts.bulkImport', {
          contacts: rows,
          defaultStatus: document.getElementById('impSt').value,
          source: document.getElementById('impSrc').value.trim()
        });
        if (r.ok) {
          closeModal(true);
          toast('Imported ' + r.data.importedCount + ' contact(s) (' + r.data.failedCount + ' skipped).', 'ok');
          loadContacts();
        } else {
          toast(r.error || 'Import failed.', 'err');
        }
      });
    });

    loadContacts();
  }

  function openContactModal(contact, onSaved) {
    const isEdit = Boolean(contact);
    const c = contact || {};
    openModal(isEdit ? 'Edit Contact — ' + c.Contact_ID : 'Add Manual Contact / Lead',
      '<form id="frmCt">' +
        '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label>Student / Lead Name *</label><input class="gpn-input" id="ctName" value="' + esc(c.Student_Name || '') + '" required></div>' +
          '<div class="gpn-field"><label>Father / Guardian</label><input class="gpn-input" id="ctFather" value="' + esc(c.Father_Name || '') + '"></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>10-Digit Mobile *</label><input class="gpn-input" maxlength="10" id="ctPhone" value="' + esc(c.Phone || '') + '" required></div>' +
          '<div class="gpn-field"><label>WhatsApp (10-Digit)</label><input class="gpn-input" maxlength="10" id="ctWa" value="' + esc(c.WhatsApp || '') + '"></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Class</label><select class="gpn-select" id="ctClass">' + classOptionsHtml(c.Class || '', { placeholder: 'Optional Class' }) + '</select></div>' +
          '<div class="gpn-field"><label>Status</label><select class="gpn-select" id="ctSt">' +
            ['LEAD', 'ACTIVE', 'ALUMNI', 'ARCHIVED'].map((st) => '<option value="' + st + '"' + ((c.Status || 'LEAD') === st ? ' selected' : '') + '>' + st + '</option>').join('') +
          '</select></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>School</label><input class="gpn-input" id="ctSchool" value="' + esc(c.School_Name || '') + '"></div>' +
          '<div class="gpn-field"><label>Email</label><input class="gpn-input" type="email" id="ctEmail" value="' + esc(c.Email || '') + '"></div>' +
        '</div>' +
        '<button type="submit" class="gpn-btn gpn-btn-primary gpn-mt">Save Contact</button>' +
      '</form>',
      { size: 'sm' }
    );
    document.getElementById('frmCt').addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = {
        Student_Name: document.getElementById('ctName').value.trim(),
        Father_Name: document.getElementById('ctFather').value.trim(),
        Phone: document.getElementById('ctPhone').value.trim(),
        WhatsApp: document.getElementById('ctWa').value.trim(),
        Class: document.getElementById('ctClass').value,
        Status: document.getElementById('ctSt').value,
        School_Name: document.getElementById('ctSchool').value.trim(),
        Email: document.getElementById('ctEmail').value.trim()
      };
      const r = isEdit
        ? await GPN.api('master.contacts.update', { contactId: c.Contact_ID, patch: data })
        : await GPN.api('master.contacts.add', data);
      if (r.ok) { closeModal(true); toast('Contact saved.', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Save failed.', 'err');
    });
  }

  /* ==========================================================================
   * TAB 7: ANNUAL PROMOTION ROSTER (Single Class OR All Remaining Classes)
   * ========================================================================== */
  function renderPromoteTab(el) {
    const ICO = NS.ICO || {};
    const iconHtml = NS.iconHtml || (() => '');

    el.innerHTML =
      '<div class="gpn-card">' +
        '<h3 class="gpn-card-title" style="margin-bottom:8px">' + iconHtml(ICO.promote, 'icon-toppers-leaderboard', 'gpn-r2-ico-sm') + '<span>Annual Student Promotion Roster</span></h3>' +
        '<p class="gpn-muted" style="margin-top:0">Promote a single class or choose <strong>All Classes</strong> to promote all remaining active students at once (Class 12 automatically moves to ALUMNI while keeping Contact Directory forever).</p>' +
        '<div class="gpn-filter-bar gpn-mb">' +
          '<select class="gpn-select" id="prFromCls" style="max-width:170px">' + classOptionsHtml('ALL', { includeAll: true }) + '</select>' +
          '<input class="gpn-input" id="prTargetSess" value="2027-28" placeholder="Target Session" style="max-width:135px">' +
          '<label class="gpn-flex" style="font-size:0.84rem"><input type="checkbox" id="prClearBat" checked> Clear old batches</label>' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnPrLoad">Load Roster</button>' +
        '</div>' +
        '<div id="prWrap">' + empty('Select "All Classes" or a specific class and click "Load Roster".') + '</div>' +
      '</div>';

    sweep(el);

    const getNextClass = (cls) => {
      const idx = GPN.CLASSES.indexOf(cls);
      if (idx >= 0 && idx < GPN.CLASSES.length - 1) return GPN.CLASSES[idx + 1];
      if (idx === GPN.CLASSES.length - 1) return 'ALUMNI';
      return '-';
    };

    el.querySelector('#btnPrLoad').addEventListener('click', async () => {
      const fromCls = el.querySelector('#prFromCls').value;
      const targetSess = el.querySelector('#prTargetSess').value.trim() || '2027-28';
      const wrap = el.querySelector('#prWrap');
      const isAll = fromCls === 'ALL';
      wrap.innerHTML = loading('Loading ' + (isAll ? 'all active' : fromCls) + ' students...');
      const r = await GPN.api('master.students.list', { status: 'ACTIVE', className: fromCls });
      if (!r.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }
      let list = (r.data && r.data.students) || [];
      if (!list.length) { wrap.innerHTML = empty('No active students found' + (isAll ? '.' : (' in ' + fromCls + '.'))); return; }

      list = list.slice().sort((a, b) => {
        const ia = GPN.CLASSES.indexOf(a.Class), ib = GPN.CLASSES.indexOf(b.Class);
        if (ia !== ib) return ia - ib;
        return String(a.Student_ID || '').localeCompare(String(b.Student_ID || ''));
      });

      const alreadyInTarget = list.filter((s) => String(s.Session_Label || s.session_label || '').trim() === targetSess).length;
      const nextHeaderLabel = isAll ? 'Next Class / ALUMNI' : getNextClass(fromCls);

      wrap.innerHTML =
        (alreadyInTarget
          ? '<div class="gpn-alert gpn-alert-warn" style="margin-top:0;font-size:0.82rem">' + alreadyInTarget + ' student(s) are already on session <strong>' + esc(targetSess) + '</strong> and are unchecked by default to prevent accidental double-promotion.</div>'
          : '') +
        '<div class="gpn-between gpn-mb" style="gap:8px;flex-wrap:wrap">' +
          '<label class="gpn-flex" style="font-size:0.86rem;cursor:pointer"><input type="checkbox" id="prAllChk"' + (alreadyInTarget === 0 ? ' checked' : '') + '> Select All Eligible (' + list.length + ')</label>' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnRunPromote">Promote Selected → ' + esc(nextHeaderLabel) + '</button>' +
        '</div>' +
        '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Pick</th><th>Student ID</th><th>Name</th><th>Promotion Path</th><th>Current Batch</th><th>Mode</th></tr></thead><tbody>' +
        list.map((s) => {
          const curCls = s.Class || '-';
          const nxtCls = getNextClass(curCls);
          const curSess = String(s.Session_Label || s.session_label || '').trim();
          const isAlready = curSess === targetSess;
          return (
            '<tr>' +
              '<td><input type="checkbox" class="prChk" value="' + esc(s.Student_ID) + '" data-next="' + esc(nxtCls) + '"' + (isAlready ? '' : ' checked') + '></td>' +
              '<td><strong>' + esc(s.Student_ID) + '</strong>' + (curSess ? '<div class="gpn-muted" style="font-size:0.72rem">' + esc(curSess) + '</div>' : '') + '</td>' +
              '<td>' + esc(s.Student_Name) + (isAlready ? ' <span class="gpn-badge gpn-badge-warn" style="font-size:0.68rem">Already ' + esc(targetSess) + '</span>' : '') + '</td>' +
              '<td><span class="gpn-muted">' + esc(curCls) + '</span> → <strong style="color:' + (nxtCls === 'ALUMNI' ? '#FBBF24' : '#22D3EE') + '">' + esc(nxtCls) + '</strong></td>' +
              '<td>' + esc(s.Batch_Name || '-') + '</td>' +
              '<td>' + esc(s.Mode) + '</td>' +
            '</tr>'
          );
        }).join('') +
        '</tbody></table></div>';

      const runBtn = wrap.querySelector('#btnRunPromote');
      const syncPromoteBtn = () => {
        const cnt = wrap.querySelectorAll('.prChk:checked').length;
        runBtn.disabled = cnt === 0;
        runBtn.textContent = 'Promote ' + cnt + ' Selected → ' + nextHeaderLabel;
      };
      syncPromoteBtn();

      wrap.querySelector('#prAllChk').addEventListener('change', (e) => {
        wrap.querySelectorAll('.prChk').forEach((c) => { c.checked = e.target.checked; });
        syncPromoteBtn();
      });
      wrap.querySelectorAll('.prChk').forEach((c) => c.addEventListener('change', syncPromoteBtn));

      runBtn.addEventListener('click', async () => {
        const picked = Array.from(wrap.querySelectorAll('.prChk:checked'));
        const ids = picked.map((c) => c.value);
        if (!ids.length) { toast('Select at least one student.', 'warn'); return; }
        const alumniCnt = picked.filter((c) => c.dataset.next === 'ALUMNI').length;
        const msg = isAll
          ? ('Promote ' + ids.length + ' selected student(s) across classes to their next class' + (alumniCnt ? (' (' + alumniCnt + ' Class 12 → ALUMNI)') : '') + ' for session ' + targetSess + '?')
          : ('Promote ' + ids.length + ' selected student(s) from ' + fromCls + ' to ' + nextHeaderLabel + ' for session ' + targetSess + '?');
        const ok = await confirmDialog('Promote ' + ids.length + ' Student(s)?', msg);
        if (!ok) return;
        const pr = await GPN.api('master.students.promote', {
          studentIds: ids,
          targetSession: targetSess,
          clearBatches: el.querySelector('#prClearBat').checked
        });
        if (pr.ok) {
          toast('Promoted ' + pr.data.promotedCount + ' student(s) for session ' + targetSess + '!', 'ok');
          wrap.innerHTML = empty('Promotion completed cleanly for ' + pr.data.promotedCount + ' student(s).');
        } else {
          toast(pr.error || 'Promotion failed.', 'err');
        }
      });
    });
  }

  NS.tabs.customers = renderCustomersTab;
  NS.tabs.contacts = renderContactsTab;
  NS.tabs.promote = renderPromoteTab;
})();
