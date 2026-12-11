/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.3.2 — Phase 4)
 * Module: portal-parent (mod-portal-parent.js)
 * Parent Executive Portal:
 * - Named 3D Multi-Child Switcher Tabs (persisted in GPN.auth.setActiveChildId)
 * - Sections: home (Child Overview + Pure-SVG Trend + Live Schedule + Bilingual Emotional
 *   Preset Notes + Leave Notice) | fees-cart (GPN Center Fees + Razorpay + Saved Child Cart
 *   Pay-on-Behalf + Exam Wallet Top-Up + Online Study Material) | toppers | hubs | vault
 * ============================================================================ */

(function () {
  'use strict';

  const {
    esc, formatINR, todayISTStr, statusBadge, toast, openModal, closeModal,
    helpIcon, contextualPolicyLinks, renderSvgTrendChart, printPureWhitePdf,
    imgWithFallback, sweepBrokenImages, loading, empty, skeletonCards
  } = GPN.ui;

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

  function renderChildSwitcherHtml(children, activeChild) {
    if (!children.length) return '';
    return (
      '<div class="gpn-flex gpn-mb" style="flex-wrap:wrap;gap:8px">' +
      children.map((c) => {
        const isAct = c.Student_ID === activeChild.Student_ID;
        return (
          '<button type="button" class="gpn-btn ' + (isAct ? 'gpn-btn-gold' : 'gpn-btn-outline') + ' btnSwitchKid" data-sid="' + esc(c.Student_ID) + '">' +
          '🎓 ' + esc(c.Student_Name) + ' • ' + esc(c.Class) +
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
      '<div class="meta">Receipt: <strong>' + esc(r.Receipt_No) + '</strong> • Paid: ' + esc(r.Paid_At || '') + '</div></div></div></div>' +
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
      '<div class="meta">Session ' + esc(b.session || '2026-27') + ' • Generated: ' + esc(d.generatedAt || todayISTStr()) + '</div></div></div></div>' +
      '<div class="box"><table><tbody>' +
      '<tr><th>Student</th><td><strong>' + esc(st.Student_Name) + '</strong> (' + esc(st.Student_ID) + ')</td><th>Class</th><td>' + esc(st.Class) + '</td></tr>' +
      '<tr><th>Mode / Batch</th><td>' + esc(st.Mode) + (st.Batch_Name ? ' • ' + esc(st.Batch_Name) : '') + '</td><th>Attendance</th><td><strong>' + esc(att.present) + '/' + esc(att.total) + ' (' + esc(att.pct) + '%)</strong></td></tr>' +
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
    if (section === 'vault') return renderVault(container, children, child, reload);
    return renderChildOverview(container, user, children, child, reload);
  }

  /* ==========================================================================
   * 1. CHILD OVERVIEW + PURE-SVG TREND + BILINGUAL PRESET EMOTIONAL NOTES
   * ========================================================================== */
  async function renderChildOverview(el, user, children, child, reload) {
    const sid = child.Student_ID;
    const modes = childModes(child);
    const isHi = GPN.i18n.getLang() === 'hi';

    const [offRes, onRes, feeRes, cartRes, presetRes, notesRes] = await Promise.all([
      modes.hasOffline ? GPN.api('offline.portalSummary', { studentId: sid }) : Promise.resolve({ ok: false }),
      modes.hasOnline ? GPN.api('online.portalSummary', { studentId: sid }) : Promise.resolve({ ok: false }),
      modes.hasOffline ? GPN.api('fees.portalSummary', { studentId: sid }) : Promise.resolve({ ok: false }),
      GPN.api('estore.savedCart.get', { studentId: sid }),
      GPN.api('master.notePresets.list', {}),
      GPN.api('master.parentNotes.list', { studentId: sid })
    ]);

    const off = (offRes.ok && offRes.data) || null;
    const on = (onRes.ok && onRes.data) || null;
    const fee = (feeRes.ok && feeRes.data) || { unpaidTotal: 0 };
    const savedCart = (cartRes.ok && cartRes.data) || { items: [], subtotal: 0 };
    const presets = (presetRes.ok && presetRes.data && presetRes.data.presets) || [];
    const sentNotes = (notesRes.ok && notesRes.data && notesRes.data.notes) || [];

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

    el.innerHTML =
      renderChildSwitcherHtml(children, child) +

      '<div class="gpn-card gpn-card-gold gpn-mb">' +
      '<div class="gpn-between" style="flex-wrap:wrap;gap:8px">' +
      '<div>' +
      '<h2 style="margin:0;font-size:1.2rem;color:var(--gpn-gold)">' + esc(child.Student_Name) + ' (' + esc(child.Student_ID) + ')</h2>' +
      '<div class="gpn-muted">' + esc(child.Class) + ' • ' + esc(child.Mode) + (child.Batch_Name && modes.hasOffline ? ' • ' + esc(child.Batch_Name) : '') + '</div>' +
      '</div>' +
      '<div class="gpn-flex">' +
      (modes.hasOffline ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnParLeave">📨 Send Leave Notice</button>' : '') +
      '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnParRc">🖨️ Report Card</button>' +
      helpIcon('parent-login') +
      '</div></div></div>' +

      (savedCart.items && savedCart.items.length
        ? '<div class="gpn-alert gpn-between gpn-mb" style="border-color:rgba(250,204,21,0.65)">' +
          '<span>🛍️ <strong>' + esc(child.Student_Name) + ' saved ' + savedCart.items.length + ' E-Store item(s)</strong> (' + formatINR(savedCart.subtotal) + ') for your approval.</span>' +
          '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnJumpCart">Review &amp; Pay →</button></div>'
        : '') +

      '<div class="gpn-grid gpn-grid-3 gpn-mb">' +
      (modes.hasOffline && off
        ? '<div class="gpn-kpi"><div class="gpn-kpi-label">Attendance</div><div class="gpn-kpi-value">' + esc(off.attendance.percentage) + '%</div><div class="gpn-kpi-sub">' + esc(off.attendance.presentDays) + '/' + esc(off.attendance.totalDays) + ' classes</div></div>'
        : '') +
      (modes.hasOffline
        ? '<div class="gpn-kpi" style="cursor:pointer" id="kpiParFee"><div class="gpn-kpi-label">Pending Center Fees</div><div class="gpn-kpi-value" style="color:' + (fee.unpaidTotal > 0 ? 'var(--gpn-warn)' : 'var(--gpn-ok)') + '">' + formatINR(fee.unpaidTotal) + '</div><div class="gpn-kpi-sub">Tap to view / pay →</div></div>'
        : '') +
      (modes.hasOnline && on
        ? '<div class="gpn-kpi" style="cursor:pointer" id="kpiParWal"><div class="gpn-kpi-label">Exam Wallet</div><div class="gpn-kpi-value" style="color:var(--gpn-gold)">' + formatINR(on.walletBalance) + '</div><div class="gpn-kpi-sub">' + esc(on.walletStatus) + ' • Tap to top up</div></div>'
        : '') +
      '</div>' +

      '<div class="gpn-card gpn-mb">' +
      '<h3 class="gpn-card-title" style="margin-bottom:8px">📈 ' + esc(child.Student_Name) + '\'s Academic Trend (Minor vs. Major)</h3>' +
      renderSvgTrendChart(trendPts) +
      '</div>' +

      // Bilingual Emotional Preset Notes (Parent_Note_Presets -> Parent_Student_Notes)
      '<div class="gpn-card gpn-card-gold">' +
      '<h3 class="gpn-card-title" style="margin-bottom:6px">💌 Send an Encouraging Note to ' + esc(child.Student_Name) + '</h3>' +
      '<p class="gpn-muted" style="margin-top:0">Tap any curated warm note below — it appears right at the top of your child\'s portal home with a ❤️ Seen confirmation.</p>' +
      '<div class="gpn-grid gpn-grid-2">' +
      presets.map((p) => {
        const txt = (isHi && p.Text_HI) ? p.Text_HI : p.Text_EN;
        return (
          '<button type="button" class="gpn-card btnSendPreset" data-pid="' + esc(p.Preset_ID) + '" style="padding:11px;margin:0;text-align:left;cursor:pointer;color:var(--gpn-text)">' +
          '<div style="font-weight:800;color:var(--gpn-gold)">' + esc(p.Emoji || '🌟') + ' ' + esc(p.Category) + '</div>' +
          '<div style="font-size:0.84rem;margin-top:3px">' + esc(txt) + '</div>' +
          (p.Text_HI && !isHi ? '<div class="gpn-muted" style="font-size:0.78rem;margin-top:2px">' + esc(p.Text_HI) + '</div>' : '') +
          '</button>'
        );
      }).join('') +
      '</div>' +
      (sentNotes.length
        ? '<hr class="gpn-divider"><div style="font-size:0.82rem"><strong>Recent Notes Sent:</strong>' +
          sentNotes.slice(0, 5).map((n) =>
            '<div class="gpn-between" style="padding:5px 0;border-bottom:1px solid var(--gpn-border-soft)">' +
            '<span>' + esc(n.Emoji || '❤️') + ' ' + esc(n.Message_Text) + '</span>' +
            '<span class="gpn-muted" style="white-space:nowrap">' + (String(n.Status).toUpperCase() === 'SEEN' ? '❤️ Seen ' + esc(n.Seen_At) : 'Sent ' + esc(n.Sent_At)) + '</span></div>'
          ).join('') + '</div>'
        : '') +
      '</div>';

    wireChildSwitcher(el, reload);

    const jCart = el.querySelector('#btnJumpCart');
    if (jCart) jCart.addEventListener('click', () => window.GPN_PORTAL.openSection('fees-cart'));
    const kFee = el.querySelector('#kpiParFee');
    if (kFee) kFee.addEventListener('click', () => window.GPN_PORTAL.openSection('fees-cart'));
    const kWal = el.querySelector('#kpiParWal');
    if (kWal) kWal.addEventListener('click', () => window.GPN_PORTAL.openSection('fees-cart'));

    el.querySelector('#btnParRc').addEventListener('click', async () => {
      const r = await GPN.api('reports.studentCard', { studentId: sid, sessionLabel: 'ALL' });
      if (!r.ok) { toast(r.error || 'Could not load report card.', 'err'); return; }
      printPureWhitePdf('Report Card — ' + sid, buildReportCardHtml(r.data));
    });

    const lvBtn = el.querySelector('#btnParLeave');
    if (lvBtn) {
      lvBtn.addEventListener('click', () => {
        openModal('📨 Submit Leave Notice for ' + child.Student_Name,
          '<form id="frmParLv">' +
          '<div class="gpn-form-row">' +
          '<div class="gpn-field"><label>From Date (dd-MMM-yyyy) *</label><input class="gpn-input" id="plFrom" value="' + esc(todayISTStr()) + '" required></div>' +
          '<div class="gpn-field"><label>To Date (dd-MMM-yyyy)</label><input class="gpn-input" id="plTo" value="' + esc(todayISTStr()) + '"></div>' +
          '</div>' +
          '<div class="gpn-field gpn-mt-sm"><label>Reason *</label><textarea class="gpn-textarea" id="plRea" rows="3" required minlength="3"></textarea></div>' +
          '<button type="submit" class="gpn-btn gpn-btn-gold gpn-mt">Send Leave Notice</button></form>',
          { size: 'sm' }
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
        if (r.ok) { toast('Encouraging note sent to ' + child.Student_Name + ' ❤️', 'ok'); reload(); }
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

      // Saved Child Cart (Pay-on-Behalf via Razorpay or Child's Exam Wallet)
      '<div class="gpn-card gpn-card-gold gpn-mb">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">🛍️ ' + esc(child.Student_Name) + '\'s Saved E-Store Cart</h3>' +
      '<a class="gpn-btn gpn-btn-outline gpn-btn-sm" href="./estore.html">Browse E-Store →</a></div>' +
      (savedCart.items && savedCart.items.length
        ? savedCart.items.map((it) =>
            '<div class="gpn-between" style="padding:7px 0;border-bottom:1px solid var(--gpn-border-soft)">' +
            '<span><strong>' + esc(it.name) + '</strong> × ' + esc(it.qty || 1) + '</span>' +
            '<strong>' + formatINR(it.lineTotal || (it.unitPrice * (it.qty || 1))) + '</strong></div>'
          ).join('') +
          '<div class="gpn-between gpn-mt"><strong>Cart Total: ' + formatINR(savedCart.subtotal) + '</strong>' +
          '<div class="gpn-flex">' +
          '<button type="button" class="gpn-btn gpn-btn-gold" id="btnPayCartRzp">💳 Pay via Razorpay</button>' +
          (modes.hasOnline && on && on.walletBalance >= savedCart.subtotal && on.walletStatus !== 'HELD'
            ? '<button type="button" class="gpn-btn gpn-btn-primary" id="btnPayCartWal">👛 Pay from Child Wallet</button>'
            : '') +
          '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="btnClrCart">Clear</button>' +
          '</div></div>' +
          '<div class="gpn-mt-sm">' + contextualPolicyLinks(['privacy', 'refunds']) + '</div>'
        : empty(child.Student_Name + ' has no saved cart items waiting for payment.')) +
      '</div>' +

      // GPN Center Fees (Offline/Both only)
      (modes.hasOffline
        ? '<div class="gpn-card gpn-mb">' +
          '<div class="gpn-card-header"><h3 class="gpn-card-title">💰 GPN Center Fees — ' + esc(child.Student_Name) + ' ' + helpIcon('fees') + '</h3>' +
          '<span class="gpn-badge ' + (fee.unpaidTotal > 0 ? 'gpn-badge-warn' : 'gpn-badge-ok') + '">Pending: ' + formatINR(fee.unpaidTotal) + '</span></div>' +
          '<div class="gpn-mb">' + contextualPolicyLinks(['fees', 'refunds']) + '</div>' +
          ((fee.cycles || []).length
            ? '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Cycle</th><th>Due Date</th><th>Full Fee</th><th>Status</th><th>Action</th></tr></thead><tbody>' +
              fee.cycles.map((c) => {
                const paid = String(c.Payment_Status).toUpperCase() === 'PAID';
                const unpaid = String(c.Payment_Status).toUpperCase() === 'UNPAID';
                return (
                  '<tr><td><strong>' + esc(c.Cycle_Label) + '</strong></td><td>' + esc(c.Due_Date) + '</td><td><strong>' + formatINR(c.Cycle_Fee) + '</strong></td>' +
                  '<td>' + statusBadge(c.Payment_Status) + '</td>' +
                  '<td>' + (paid && c.Receipt_No
                    ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm btnParRcp" data-rcp="' + esc(c.Receipt_No) + '">🖨️ Receipt</button>'
                    : (unpaid ? '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm btnParPayFee" data-cid="' + esc(c.Cycle_ID) + '">💳 Pay ' + formatINR(c.Cycle_Fee) + '</button>' : '-')) +
                  '</td></tr>'
                );
              }).join('') + '</tbody></table></div>'
            : empty('No fee cycles generated yet.')) +
          '</div>'
        : '') +

      // Online Exam Wallet Top-Up & Parent-Scoped Private R2 Material Downloads
      (modes.hasOnline && on
        ? '<div class="gpn-card">' +
          '<div class="gpn-between" style="flex-wrap:wrap;gap:8px">' +
          '<div><h3 class="gpn-card-title">👛 ' + esc(child.Student_Name) + '\'s Exam Wallet: ' + formatINR(on.walletBalance) + '</h3>' +
          '<div class="gpn-muted">Status: ' + esc(on.walletStatus) + ' • Top up securely via Razorpay</div></div>' +
          '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-sm" id="btnParWalTop">➕ Top Up Child Wallet</button>' +
          '</div>' +
          ((on.studyMaterials || []).length
            ? '<hr class="gpn-divider"><strong>🔐 Enrolled Online Study Materials</strong>' +
              on.studyMaterials.map((m) =>
                '<div class="gpn-between gpn-mt-sm"><span>' + esc(m.Title) + '</span>' +
                (m.Has_Private_File ? '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnParMatDl" data-mid="' + esc(m.Material_ID) + '">⬇ Download</button>' : '') +
                '</div>'
              ).join('')
            : '') +
          '</div>'
        : '');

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
        openModal('➕ Top Up ' + child.Student_Name + '\'s Wallet',
          '<form id="frmPWT"><div class="gpn-field"><label>Amount (INR)</label><input class="gpn-input" type="number" min="10" max="50000" id="pwtAmt" value="200" required></div>' +
          '<button type="submit" class="gpn-btn gpn-btn-gold gpn-btn-block gpn-mt">Pay via Razorpay</button></form>',
          { size: 'sm' }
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
   * 3. DUAL-BOARD LEADERBOARD, HUBS & VAULT
   * ========================================================================== */
  async function renderToppers(el, children, child, reload) {
    const modes = childModes(child);
    let board = modes.hasOffline ? 'offline' : 'online';

    el.innerHTML =
      renderChildSwitcherHtml(children, child) +
      '<div class="gpn-card gpn-card-gold">' +
      '<div class="gpn-card-header"><h3 class="gpn-card-title">🏆 Hall of Excellence — ' + esc(child.Class) + ' ' + helpIcon('leaderboard') + '</h3></div>' +
      (modes.hasOffline && modes.hasOnline
        ? '<div class="gpn-tabs"><button type="button" class="gpn-tab-btn active" data-bd="offline">🏫 Offline Center Board</button><button type="button" class="gpn-tab-btn" data-bd="online">💻 Online Exams Board</button></div>'
        : '') +
      '<div id="pTopWrap">' + loading('Loading leaderboard...') + '</div></div>';

    wireChildSwitcher(el, reload);

    async function load() {
      const wrap = el.querySelector('#pTopWrap');
      const r = await GPN.api(board === 'offline' ? 'offline.leaderboard' : 'online.leaderboard', { className: child.Class || 'ALL', limit: 30 });
      if (!r.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }
      const rows = (r.data && r.data.leaderboard) || [];
      if (!rows.length) { wrap.innerHTML = empty((r.data && r.data.emptyMessage) || 'Upcoming Test Results'); return; }
      wrap.innerHTML =
        '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Rank</th><th>Student</th><th>Tests</th><th>Avg %</th></tr></thead><tbody>' +
        rows.map((x) => {
          const isChild = String(x.Student_ID) === String(child.Student_ID);
          return '<tr' + (isChild ? ' style="background:rgba(250,204,21,0.14)"' : '') + '><td><span class="gpn-badge gpn-badge-gold">#' + esc(x.Rank) + '</span></td><td><strong>' + esc(x.Display_Name || x.Student_Name) + (isChild ? ' ⭐' : '') + '</strong></td><td>' + esc(x.Tests_Count) + '</td><td><strong>' + esc(x.Avg_Percentage) + '%</strong></td></tr>';
        }).join('') + '</tbody></table></div>';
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
      '<div class="gpn-card"><h3 class="gpn-card-title" style="margin-bottom:10px">🌐 GPN Hubs &amp; Official Channels</h3>' +
      (hubs.length
        ? '<div class="gpn-grid gpn-grid-2">' +
          hubs.map((h) =>
            '<a class="gpn-card" href="' + esc(h.URL) + '" target="_blank" rel="noopener noreferrer" style="padding:14px;margin:0;display:flex;align-items:center;gap:12px;text-decoration:none">' +
            imgWithFallback(h.Icon_URL || '', h.Platform || 'website', h.Title, '', 'style="width:46px;height:46px;border-radius:12px;object-fit:cover"') +
            '<div><div style="font-weight:800;color:var(--gpn-gold)">' + esc(h.Title) + ' ↗</div><div class="gpn-muted" style="font-size:0.8rem">' + esc(h.Subtitle || '') + '</div></div></a>'
          ).join('') + '</div>'
        : empty('Official channels coming soon.')) +
      '</div>';
    sweepBrokenImages(el);
    wireChildSwitcher(el, reload);
  }

  async function renderVault(el, children, child, reload) {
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
      '<div class="gpn-between"><div><h3 class="gpn-card-title">🧾 ' + esc(child.Student_Name) + '\'s Receipts &amp; Report Vault</h3></div>' +
      '<button type="button" class="gpn-btn gpn-btn-gold" id="btnVltRc">🖨️ Print Report Card</button></div></div>' +

      '<div class="gpn-card gpn-mb"><h4 class="gpn-card-title" style="margin-bottom:8px">Official Fee Receipts (' + receipts.length + ')</h4>' +
      (receipts.length
        ? '<div class="gpn-table-wrap"><table class="gpn-table"><thead><tr><th>Receipt</th><th>Cycle</th><th>Amount</th><th>Paid At</th><th>PDF</th></tr></thead><tbody>' +
          receipts.map((rc) => '<tr><td><strong>' + esc(rc.Receipt_No) + '</strong></td><td>' + esc(rc.Cycle_Label) + '</td><td>' + formatINR(rc.Amount) + '</td><td>' + esc(rc.Paid_At) + '</td><td><button type="button" class="gpn-btn gpn-btn-outline gpn-btn-xs btnVltRcp" data-rcp="' + esc(rc.Receipt_No) + '">🖨️ Print</button></td></tr>').join('') +
          '</tbody></table></div>'
        : empty('No fee receipts issued yet.')) +
      '</div>' +

      '<div class="gpn-card"><h4 class="gpn-card-title" style="margin-bottom:8px">E-Store Purchases (' + purchases.length + ')</h4>' +
      (purchases.length
        ? purchases.map((o) =>
            '<div class="gpn-card" style="padding:10px;margin-bottom:8px"><div class="gpn-between"><strong>' + esc(o.Order_ID) + ' • ' + esc(o.Order_Date) + '</strong><strong>' + formatINR(o.Amount_Paid) + '</strong></div>' +
            (o.Items || []).map((it) =>
              '<div class="gpn-between gpn-mt-sm" style="font-size:0.84rem"><span>' + esc(it.name) + '</span>' +
              (it.hasDownload ? '<button type="button" class="gpn-btn gpn-btn-gold gpn-btn-xs btnVltDl" data-oid="' + esc(o.Order_ID) + '" data-pid="' + esc(it.productId) + '">⬇ Download</button>' : '') +
              '</div>'
            ).join('') + '</div>'
          ).join('')
        : empty('No E-Store purchases yet.')) +
      '</div>';

    wireChildSwitcher(el, reload);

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
