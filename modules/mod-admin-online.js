/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.1 / CSS 2026.6.3)
 * File: gpn-hub/modules/mod-admin-online.js
 * Module: admin-online
 * Handoff 52 Batch 3 Fixes Applied:
 *  - Removed Minor/Major Test Type dropdown from Create/Edit Online Test,
 *    online test rows, and Board 2 Online Exams Leaderboard filter
 *  - Aligned Update Status & Create/Edit status option value to AVAILABLE
 *  - Bulk Paste Auto-Parse on direct Save Online Test click
 *  - Schedule Window UX: native <input type="time"> clock pickers, CSV Student
 *    IDs + class-matched multi-select checklist, and DRAFT warning + 1-tap
 *    "Activate Test Now" checkbox (activateTestNow)
 *  - Strict Class-Matching Guard on Enrol Online Student & Manual Score modals
 *  - Evaluation Modal: visible over-max validation (red .is-invalid border +
 *    warning + block), optional "Upload Checked / Annotated Answer Sheet PDF"
 *    uploader + preview/delete, immediate Board 2 auto-refresh on publish
 *  - Fixed truncated dropdown labels (Pending Evaluation, etc.) on tablet width
 * ============================================================================ */

(function () {
  'use strict';

  const {
    esc, formatINR, todayISTStr, classOptionsHtml, statusBadge, toast,
    openModal, closeModal, confirm: confirmDialog, loading, empty, skeletonCards, skeletonRows
  } = GPN.ui;

  const humanLabel = typeof GPN.ui.humanLabel === 'function'
    ? GPN.ui.humanLabel
    : (v) => String(v || '-').replace(/_/g, ' ');

  const SVG_PATHS = {
    monitor: '<rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    wallet: '<path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',
    send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    inbox: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    globe: '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    archive: '<polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/>',
    harddrive: '<line x1="22" y1="12" x2="2" y2="12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/><line x1="6" y1="16" x2="6.01" y2="16"/><line x1="10" y1="16" x2="10.01" y2="16"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>'
  };

  function svgIco(name, cls) {
    const p = SVG_PATHS[name] || SVG_PATHS.monitor;
    return '<svg class="gpn-svg-ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }

  function cleanR2Client(val) {
    return String(val || '')
      .trim()
      .replace(/^https?:\/\/[^/]+\//i, '')
      .replace(/^(?:files|download|assets|secure-dl)\.guidedpathnoida\.in\/+/i, '')
      .replace(/^\/+/, '');
  }

  function stuName(s) {
    return (s && (s.Full_Name || s.Student_Name || s.fullName || s.Student_ID || s.studentId)) || '';
  }
  function stuId(s) {
    return (s && (s.Student_ID || s.studentId)) || '';
  }
  function stuClass(s) {
    return String((s && (s.Class || s.className || s.class_name)) || '').trim();
  }
  function normClass(val) {
    return String(val || '').trim().toLowerCase().replace(/\s+/g, ' ');
  }
  function isWildcardClass(val) {
    const c = normClass(val);
    return !c || c === 'all' || c === 'all classes' || c === 'any' || c === 'general';
  }
  function classMatches(studentCls, targetCls) {
    if (isWildcardClass(targetCls) || isWildcardClass(studentCls)) return true;
    return normClass(studentCls) === normClass(targetCls);
  }
  function parseCsvIds(raw) {
    return Array.from(
      new Set(
        String(raw || '')
          .split(/[\s,;]+/)
          .map((x) => x.trim().toUpperCase())
          .filter(Boolean)
      )
    );
  }
  function normTime24(val, fallback) {
    const s = String(val || '').trim();
    const m = s.match(/^(\d{1,2}):(\d{2})/);
    if (m) {
      const hh = String(Math.min(23, Math.max(0, Number(m[1])))).padStart(2, '0');
      const mm = String(Math.min(59, Math.max(0, Number(m[2])))).padStart(2, '0');
      return hh + ':' + mm;
    }
    return fallback || '17:00';
  }
  function testMaxMarks(t) {
    return Number((t && (t.Max_Marks ?? t.Total_Marks ?? t.maxMarks)) || 20);
  }
  function testDuration(t) {
    return Number((t && (t.Duration_Mins ?? t.Duration_Min ?? t.durationMins)) || 45);
  }
  function fmtMb(bytes) {
    const b = Number(bytes || 0);
    if (b <= 0) return '0 MB';
    if (b < 1024 * 1024) return Math.max(1, Math.round(b / 1024)) + ' KB';
    return (b / (1024 * 1024)).toFixed(2) + ' MB';
  }
  function readFileAsBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const res = String(reader.result || '');
        const idx = res.indexOf(',');
        resolve(idx >= 0 ? res.slice(idx + 1) : res);
      };
      reader.onerror = () => reject(new Error('Could not read file.'));
      reader.readAsDataURL(file);
    });
  }
  function openBase64Blob(data) {
    try {
      const bin = atob(String(data.contentBase64 || ''));
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const blob = new Blob([bytes], { type: data.mimeType || 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const w = window.open(url, '_blank', 'noopener,noreferrer');
      if (!w) {
        const a = document.createElement('a');
        a.href = url;
        a.download = data.fileName || 'checked-answer-sheet.pdf';
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
      setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) {} }, 60000);
    } catch (e) {
      toast('Could not open checked file.', 'err');
    }
  }

  /* ==========================================================================
   * IN-MEMORY STALE-WHILE-REVALIDATE TAB CACHE
   * ========================================================================== */
  const TAB_CACHE_TTL_MS = 90000;
  const _cache = Object.create(null);

  function getCached(key) {
    const item = _cache[key];
    if (!item || (Date.now() - item.ts) > TAB_CACHE_TTL_MS) return null;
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

  /* ==========================================================================
   * SMART BULK QUESTION PARSER (Supports Pipe |, Tab, or Quoted CSV)
   * ========================================================================== */
  function splitSmartRow(line) {
    const raw = String(line || '').trim();
    if (!raw) return [];
    if (raw.indexOf('\t') >= 0) return raw.split('\t').map((c) => c.trim());
    if (raw.indexOf('|') >= 0 && raw.split('|').length >= 3) {
      return raw.split('|').map((c) => c.trim());
    }
    const cols = [];
    let cur = '';
    let inQ = false;
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      if (inQ) {
        if (ch === '"' && raw[i + 1] === '"') { cur += '"'; i++; }
        else if (ch === '"') inQ = false;
        else cur += ch;
      } else {
        if (ch === '"') inQ = true;
        else if (ch === ',') { cols.push(cur.trim()); cur = ''; }
        else cur += ch;
      }
    }
    cols.push(cur.trim());
    return cols;
  }

  function parseBulkQuestions(rawText) {
    const lines = String(rawText || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const parsed = [];
    const errors = [];

    lines.forEach((line, idx) => {
      const cols = splitSmartRow(line);
      if (!cols.length) return;
      const first = String(cols[0] || '').toUpperCase();
      if (idx === 0 && (first === 'TYPE' || first === 'QTYPE' || first === 'QUESTION_TYPE')) return;

      let type = first;
      if (type === 'RADIO' || type === 'SINGLE') type = 'MCQ';
      if (type === 'MULTI' || type === 'CHECKBOXES') type = 'CHECKBOX';
      if (type === 'TRUE_FALSE' || type === 'TRUEFALSE') type = 'TF';
      if (type === 'SHORT' || type === 'ONEWORD' || type === 'FILL') type = 'ONE_WORD';
      if (type === 'TEXTAREA' || type === 'LONG' || type === 'PARAGRAPH') type = 'SUBJECTIVE';
      if (type === 'FILE' || type === 'PDF' || type === 'PHOTO') type = 'UPLOAD';

      if (!['MCQ', 'CHECKBOX', 'TF', 'ONE_WORD', 'SUBJECTIVE', 'UPLOAD'].includes(type)) {
        errors.push('Line ' + (idx + 1) + ': Unknown type "' + cols[0] + '" (use MCQ, CHECKBOX, TF, ONE_WORD, SUBJECTIVE, or UPLOAD)');
        return;
      }

      const text = String(cols[1] || '').trim();
      if (!text) {
        errors.push('Line ' + (idx + 1) + ': Missing question text');
        return;
      }

      let options = [];
      let correctAnswer = '';
      let marks = 1;
      let diagramUrl = '';

      if (type === 'MCQ' || type === 'CHECKBOX') {
        options = [cols[2], cols[3], cols[4], cols[5]].map((o) => String(o || '').trim()).filter(Boolean);
        if (options.length < 2) {
          errors.push('Line ' + (idx + 1) + ': ' + type + ' needs at least 2 options');
          return;
        }
        const rawAns = String(cols[6] || '').trim();
        const resolveOpt = (tok) => {
          const u = String(tok || '').trim().toUpperCase();
          if (u === 'A' && options[0]) return options[0];
          if (u === 'B' && options[1]) return options[1];
          if (u === 'C' && options[2]) return options[2];
          if (u === 'D' && options[3]) return options[3];
          return String(tok || '').trim();
        };
        if (type === 'CHECKBOX') {
          correctAnswer = rawAns.split(/[;|]/).map(resolveOpt).filter(Boolean);
          if (!correctAnswer.length) {
            errors.push('Line ' + (idx + 1) + ': Missing correct option(s) for CHECKBOX');
            return;
          }
        } else {
          correctAnswer = resolveOpt(rawAns);
          if (!correctAnswer) {
            errors.push('Line ' + (idx + 1) + ': Missing correct answer for MCQ');
            return;
          }
        }
        marks = cols[7] !== undefined && cols[7] !== '' ? Math.max(0, Number(cols[7]) || 1) : 1;
        diagramUrl = String(cols[8] || '').trim();
      } else if (type === 'TF') {
        options = ['True', 'False'];
        const rawAns = String(cols[6] || cols[2] || '').trim().toLowerCase();
        if (rawAns === 't' || rawAns === 'true') correctAnswer = 'True';
        else if (rawAns === 'f' || rawAns === 'false') correctAnswer = 'False';
        else {
          errors.push('Line ' + (idx + 1) + ': True/False answer must be True or False');
          return;
        }
        const mRaw = cols[7] !== undefined && cols[7] !== '' ? cols[7] : (cols[3] || 1);
        marks = Math.max(0, Number(mRaw) || 1);
        diagramUrl = String(cols[8] || cols[4] || '').trim();
      } else if (type === 'ONE_WORD') {
        correctAnswer = String(cols[6] || cols[2] || '').trim();
        if (!correctAnswer) {
          errors.push('Line ' + (idx + 1) + ': Missing accepted answer for ONE_WORD');
          return;
        }
        const mRaw = cols[7] !== undefined && cols[7] !== '' ? cols[7] : (cols[3] || 1);
        marks = Math.max(0, Number(mRaw) || 1);
        diagramUrl = String(cols[8] || cols[4] || '').trim();
      } else {
        const mRaw = cols[7] !== undefined && cols[7] !== '' ? cols[7] : (cols[2] || 3);
        marks = Math.max(0, Number(mRaw) || 3);
        diagramUrl = String(cols[8] || cols[3] || '').trim();
      }

      parsed.push({
        qNo: parsed.length + 1,
        type,
        text,
        options,
        correctAnswer,
        marks,
        diagramUrl
      });
    });

    return { questions: parsed, errors };
  }

  /* ==========================================================================
   * MODULE ENTRY POINT
   * ========================================================================== */
  async function render(container, user) {
    const role = user && user.role ? String(user.role).toUpperCase() : 'TEACHER';
    const isSuper = role === 'SUPER_ADMIN';
    const isAdmin = isSuper || role === 'ADMIN';
    let activeTab = 'tests';
    let renderToken = 0;

    container.innerHTML =
      '<div class="gpn-tabs">' +
        '<button type="button" class="gpn-tab-btn active" data-tab="tests">' + svgIco('monitor') + '<span>Tests &amp; Storage</span></button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="eval">' + svgIco('edit') + '<span>Eval &amp; Board 2</span><span id="onEvalTabCount" class="gpn-txt-gold" style="margin-left:4px;font-weight:800"></span></button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="prog">' + svgIco('calendar') + '<span>Programmes &amp; Windows</span></button>' +
        '<button type="button" class="gpn-tab-btn" data-tab="material">' + svgIco('lock') + '<span>Study Material</span></button>' +
        (isAdmin ? '<button type="button" class="gpn-tab-btn" data-tab="wallet">' + svgIco('wallet') + '<span>Wallet Authority</span></button>' : '') +
        '<button type="button" class="gpn-tab-btn" data-tab="approvals">' + svgIco('clock') + '<span>Approvals &amp; Requests</span></button>' +
      '</div>' +
      '<div id="onBody">' + skeletonCards(3) + '</div>';

    const bodyEl = container.querySelector('#onBody');
    const getToken = () => renderToken;

    function switchTab(tabId, forceRefresh) {
      activeTab = tabId;
      container.querySelectorAll('.gpn-tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabId));
      loadTab(Boolean(forceRefresh));
    }

    container.querySelectorAll('.gpn-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (activeTab === btn.dataset.tab) return;
        switchTab(btn.dataset.tab, false);
      });
    });

    function updatePendingCountBadge(cnt) {
      const el = container.querySelector('#onEvalTabCount');
      if (el) el.textContent = cnt > 0 ? ('(' + cnt + ')') : '';
    }

    function loadTab(forceRefresh) {
      renderToken++;
      const tok = renderToken;
      if (activeTab === 'tests') return renderTestsTab(bodyEl, isAdmin, { forceRefresh, tok, getToken, switchTab, updatePendingCountBadge });
      if (activeTab === 'eval') return renderEvalAndBoardTab(bodyEl, { forceRefresh, tok, getToken, updatePendingCountBadge });
      if (activeTab === 'prog') return renderProgrammesAndWindowsTab(bodyEl, isAdmin, { forceRefresh, tok, getToken });
      if (activeTab === 'material') return renderMaterialTab(bodyEl, isAdmin, { forceRefresh, tok, getToken });
      if (activeTab === 'wallet' && isAdmin) return renderWalletTab(bodyEl, isSuper, { forceRefresh, tok, getToken });
      if (activeTab === 'approvals') return renderApprovalsAndRequestsTab(bodyEl, isAdmin, { forceRefresh, tok, getToken });
    }

    loadTab(false);
  }

  /* ==========================================================================
   * TAB 1: 3-MODE ONLINE TESTS + STORAGE & SPACE SWEEPER
   * ========================================================================== */
  async function renderTestsTab(el, isAdmin, opts) {
    opts = opts || {};
    const cached = !opts.forceRefresh ? getCached('tests') : null;
    let showArchived = false;

    function paint(data) {
      const allTests = data.tests || [];
      const tests = showArchived ? allTests : allTests.filter((t) => !t.isArchived && String(t.Status || '').toUpperCase() !== 'ARCHIVED');
      const archivedCount = allTests.length - allTests.filter((t) => !t.isArchived && String(t.Status || '').toUpperCase() !== 'ARCHIVED').length;
      const progs = data.progs || [];
      const onStudents = data.onStudents || [];
      const storage = data.storage || null;
      const totalPending = Number(data.totalPendingEval || 0);
      if (opts.updatePendingCountBadge) opts.updatePendingCountBadge(totalPending);

      const pMap = {};
      progs.forEach((p) => { pMap[p.Programme_ID || p.programmeId] = p.Name || p.title || p.Programme_ID; });

      const vps = (storage && storage.vpsDisk) || { usedGb: 0, totalGb: 96, availGb: 0, pct: 0 };
      const exUp = (storage && storage.examUploads) || { totalFiles: 0, totalMb: 0 };
      const obs = (storage && storage.obsoleteCounts) || { unusedDraftTests: 0, archivedTests: 0 };
      const defStorage = (storage && storage.defaultStorage) || 'VPS';

      el.innerHTML =
        (totalPending > 0
          ? '<div class="gpn-alert gpn-alert-warn gpn-between">' +
              '<span>' + svgIco('alert', 'gpn-svg-ico-xs') + ' <strong>' + totalPending + ' submitted test(s)</strong> waiting for your manual evaluation.</span>' +
              '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs" id="btnJumpEval">Evaluate Now &raquo;</button>' +
            '</div>'
          : '') +

        '<div class="gpn-card gpn-mb">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + svgIco('monitor') + '<span>Online Tests (' + tests.length + ')</span></h3>' +
            '<div class="gpn-flex">' +
              (archivedCount > 0
                ? '<button type="button" class="gpn-btn gpn-btn-sm" id="btnToggleArch">' + (showArchived ? 'Hide Archived' : ('Show Archived (' + archivedCount + ')')) + '</button>'
                : '') +
              '<button type="button" class="gpn-btn gpn-btn-sm" id="btnRefOnTests">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Refresh</span></button>' +
              '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnManSub">' + svgIco('edit', 'gpn-svg-ico-xs') + '<span>Manual Score</span></button>' +
              '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm" id="btnNewOnTest">' + svgIco('plus', 'gpn-svg-ico-xs') + '<span>Create Test</span></button>' +
            '</div>' +
          '</div>' +

          (tests.length
            ? '<div class="gpn-row-list">' +
                tests.map((t) => {
                  const st = String(t.Status || 'DRAFT').toUpperCase();
                  const isArch = Boolean(t.isArchived || st === 'ARCHIVED');
                  const accent = isArch ? 'is-muted' : (t.isPublicFree || st === 'AVAILABLE' || st === 'ACTIVE' || st === 'PUBLISHED' ? 'is-ok' : 'is-cyan');
                  const mode = String(t.Exam_Mode || t.examMode || 'CUSTOM_FIELDS').toUpperCase();
                  const qCount = Number(t.questionCount || (Array.isArray(t.questions) ? t.questions.length : 0));
                  const pendCnt = Number(t.pendingEvalCount || 0);
                  return (
                    '<div class="gpn-row ' + accent + ' is-clickable onTestRow" data-id="' + esc(t.Test_ID) + '">' +
                      '<div class="gpn-row-main">' +
                        '<div class="gpn-row-body">' +
                          '<div class="gpn-row-head">' +
                            '<span class="gpn-row-id">' + esc(t.Test_ID) + '</span>' +
                            '<span class="gpn-row-title">' + esc(t.Title) + '</span>' +
                            statusBadge(st) +
                            (t.isPublicFree ? '<span class="gpn-txt-ok" style="font-size:0.75rem;font-weight:700">&middot; Free &amp; Public</span>' : '') +
                            (pendCnt > 0 ? '<span class="gpn-txt-warn" style="font-size:0.75rem;font-weight:700">&middot; ' + pendCnt + ' Pending Check</span>' : '') +
                          '</div>' +
                          '<div class="gpn-row-meta">' +
                            '<span>' + esc(t.Class) + '</span><span class="gpn-row-dot">&middot;</span>' +
                            '<span>' + esc(humanLabel(mode)) + (mode === 'CUSTOM_FIELDS' ? (' (' + qCount + ' Qs)') : '') + '</span><span class="gpn-row-dot">&middot;</span>' +
                            '<span>Max <strong>' + esc(testMaxMarks(t)) + '</strong></span><span class="gpn-row-dot">&middot;</span>' +
                            '<span>' + esc(testDuration(t)) + ' min</span><span class="gpn-row-dot">&middot;</span>' +
                            '<span class="' + (t.isPublicFree || !Number(t.Price) ? 'gpn-txt-ok' : 'gpn-txt-gold') + '">' + (t.isPublicFree || !Number(t.Price) ? 'Free' : formatINR(t.Price)) + '</span>' +
                          '</div>' +
                          '<div class="gpn-row-meta" style="margin-top:3px">' +
                            '<span>Programme: ' + esc(t.Programme_ID ? (pMap[t.Programme_ID] || t.Programme_ID) : 'Open Class Test') + '</span>' +
                            '<span class="gpn-row-dot">&middot;</span>' +
                            '<span>Upload Cap: <strong>' + esc(t.maxUploadMb || 6) + ' MB</strong></span>' +
                            '<span class="gpn-row-dot">&middot;</span>' +
                            '<span>Storage: ' + esc(humanLabel(t.storageProvider || 'VPS')) + '</span>' +
                            (t.pdfFiles > 0 ? '<span class="gpn-row-dot">&middot;</span><span class="gpn-txt-info">' + esc(t.pdfFiles) + ' PDF(s) · ' + fmtMb(t.pdfBytes) + '</span>' : '') +
                          '</div>' +
                        '</div>' +
                        '<div class="gpn-row-right">' +
                          '<button type="button" class="gpn-btn gpn-btn-xs btnOpenTestAct" data-id="' + esc(t.Test_ID) + '">Manage</button>' +
                        '</div>' +
                      '</div>' +
                    '</div>'
                  );
                }).join('') +
              '</div>'
            : empty('No online tests yet. Tap Create Test to build an Interactive Question Paper, R2 PDF Book-Flip Paper, or Google Form.')) +
        '</div>' +

        (isAdmin
          ? '<div class="gpn-card">' +
              '<div class="gpn-card-header">' +
                '<h3 class="gpn-card-title">' + svgIco('harddrive') + '<span>Exam Storage &amp; Space Sweeper</span></h3>' +
                '<div class="gpn-search-bar" style="margin-bottom:0">' +
                  '<select class="gpn-select" id="selGlobalStorage">' +
                    '<option value="VPS"' + (defStorage === 'VPS' ? ' selected' : '') + '>Default: VPS Storage</option>' +
                    '<option value="R2"' + (defStorage === 'R2' ? ' selected' : '') + '>Default: Cloudflare R2</option>' +
                    '<option value="GDRIVE"' + (defStorage === 'GDRIVE' ? ' selected' : '') + '>Default: Google Drive</option>' +
                  '</select>' +
                  '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs" id="btnSaveGlobalStorage">Save Default</button>' +
                '</div>' +
              '</div>' +
              '<div class="gpn-row-meta" style="margin-top:0;margin-bottom:4px">' +
                '<span>Contabo VPS Disk: <strong>' + esc(vps.usedGb) + ' GB / ' + esc(vps.totalGb) + ' GB</strong> (' + esc(vps.pct) + '% used &middot; ' + esc(vps.availGb) + ' GB free)</span>' +
                '<span class="gpn-row-dot">&middot;</span>' +
                '<span>Exam Answer PDFs: <strong>' + esc(exUp.totalMb) + ' MB</strong> (' + esc(exUp.totalFiles) + ' file(s))</span>' +
              '</div>' +
              '<div class="gpn-storage-meter"><div class="gpn-storage-meter-fill" style="width:' + Math.min(100, Number(vps.pct || 0)) + '%"></div></div>' +
              '<p class="gpn-muted" style="font-size:0.79rem;margin:4px 0 10px">Switching storage affects new submissions without breaking older files. Sweeping evaluated PDFs frees disk space while keeping all student marks, Report Cards, and Board 2 ranks intact.</p>' +
              '<div class="gpn-flex">' +
                '<button type="button" class="gpn-btn gpn-btn-xs" id="btnSweepEval30">Sweep Evaluated PDFs (&gt;30d)</button>' +
                '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs" id="btnSweepEvalAll">Sweep All Evaluated PDFs</button>' +
                '<button type="button" class="gpn-btn gpn-btn-xs" id="btnSweepDrafts">Sweep Unused Drafts (' + esc(obs.unusedDraftTests) + ')</button>' +
                '<button type="button" class="gpn-btn gpn-btn-xs" id="btnSweepEmptyProgs">Sweep Empty Programmes</button>' +
              '</div>' +
            '</div>'
          : '');

      const reload = () => {
        invalidateCache(['tests', 'prog', 'eval']);
        renderTestsTab(el, isAdmin, Object.assign({}, opts, { forceRefresh: true }));
      };

      const jumpBtn = el.querySelector('#btnJumpEval');
      if (jumpBtn && opts.switchTab) jumpBtn.addEventListener('click', () => opts.switchTab('eval', true));

      const archBtn = el.querySelector('#btnToggleArch');
      if (archBtn) {
        archBtn.addEventListener('click', () => {
          showArchived = !showArchived;
          paint(data);
        });
      }

      el.querySelector('#btnRefOnTests').addEventListener('click', reload);
      el.querySelector('#btnNewOnTest').addEventListener('click', () => {
        openOnlineTestModal(null, progs, defStorage, reload);
      });
      el.querySelector('#btnManSub').addEventListener('click', () => {
        openManualScoreModal(allTests, onStudents, () => { invalidateCache(['eval', 'eval_PENDING', 'eval_ALL']); });
      });

      const openPicker = (tid) => {
        const t = allTests.find((x) => x.Test_ID === tid);
        if (!t) return;
        openTestActionsModal(t, progs, defStorage, isAdmin, reload);
      };

      el.querySelectorAll('.onTestRow').forEach((row) => {
        row.addEventListener('click', (e) => {
          if (e.target.closest('button, a')) return;
          openPicker(row.dataset.id);
        });
      });
      el.querySelectorAll('.btnOpenTestAct').forEach((b) => {
        b.addEventListener('click', () => openPicker(b.dataset.id));
      });

      if (isAdmin) {
        const saveStBtn = el.querySelector('#btnSaveGlobalStorage');
        if (saveStBtn) {
          saveStBtn.addEventListener('click', async () => {
            saveStBtn.disabled = true;
            const prov = el.querySelector('#selGlobalStorage').value;
            const r = await GPN.api('online.storage.setDefault', { storageProvider: prov });
            saveStBtn.disabled = false;
            if (r.ok) { toast('Default exam storage set to ' + humanLabel(prov) + '.', 'ok'); reload(); }
            else toast(r.error || 'Could not update default storage.', 'err');
          });
        }
        el.querySelector('#btnSweepEval30').addEventListener('click', async () => {
          const ok = await confirmDialog('Sweep Evaluated PDFs Older Than 30 Days?', 'Permanently deletes old student answer PDF files to free disk space. All marks, Report Cards, and Leaderboards stay 100% intact.', { danger: true });
          if (!ok) return;
          const r = await GPN.api('online.storage.sweepPdfs', { olderThanDays: 30, onlyEvaluated: true });
          if (r.ok) { toast('Swept ' + r.data.deletedFiles + ' file(s), freed ' + r.data.freedMb + ' MB.', 'ok'); reload(); }
          else toast(r.error || 'Sweep failed.', 'err');
        });
        el.querySelector('#btnSweepEvalAll').addEventListener('click', async () => {
          const ok = await confirmDialog('Sweep ALL Evaluated Answer PDFs?', 'Deletes answer-sheet PDFs for every already-evaluated test to maximize free space. Marks and Report Cards are NEVER deleted.', { requireText: 'SWEEP', danger: true });
          if (!ok) return;
          const r = await GPN.api('online.storage.sweepPdfs', { olderThanDays: 0, onlyEvaluated: true });
          if (r.ok) { toast('Swept ' + r.data.deletedFiles + ' file(s), freed ' + r.data.freedMb + ' MB.', 'ok'); reload(); }
          else toast(r.error || 'Sweep failed.', 'err');
        });
        el.querySelector('#btnSweepDrafts').addEventListener('click', async () => {
          const ok = await confirmDialog('Sweep Unused Draft Tests?', 'Removes Draft tests that have zero student attempts.');
          if (!ok) return;
          const r = await GPN.api('online.storage.sweepObsolete', { target: 'DRAFTS' });
          if (r.ok) { toast('Removed ' + r.data.removed + ' unused draft test(s).', 'ok'); reload(); }
          else toast(r.error || 'Sweep failed.', 'err');
        });
        el.querySelector('#btnSweepEmptyProgs').addEventListener('click', async () => {
          const ok = await confirmDialog('Sweep Empty Programmes?', 'Removes online programmes with zero enrolled students and zero linked tests.');
          if (!ok) return;
          const r = await GPN.api('online.storage.sweepObsolete', { target: 'EMPTY_PROGRAMMES' });
          if (r.ok) { toast('Removed ' + r.data.removed + ' empty programme(s).', 'ok'); reload(); }
          else toast(r.error || 'Sweep failed.', 'err');
        });
      }
    }

    if (cached) paint(cached);
    else el.innerHTML = skeletonRows(4);

    const [tRes, pRes, stRes, storRes] = await Promise.all([
      GPN.api('online.tests.list', { includeArchived: true }),
      GPN.api('online.programmes.list'),
      GPN.api('online.students.list', {}),
      isAdmin ? GPN.api('online.storage.stats') : Promise.resolve({ ok: false })
    ]);
    if (opts.getToken && opts.tok !== opts.getToken()) return;

    const fresh = {
      tests: (tRes.ok && tRes.data && tRes.data.tests) || [],
      totalPendingEval: (tRes.ok && tRes.data && tRes.data.totalPendingEval) || 0,
      progs: (pRes.ok && pRes.data && pRes.data.programmes) || [],
      onStudents: (stRes.ok && stRes.data && stRes.data.students) || [],
      storage: (storRes.ok && storRes.data) || null
    };
    setCached('tests', fresh);
    paint(fresh);
  }

  function openTestActionsModal(t, progs, defStorage, isAdmin, onChanged) {
    const mode = String(t.Exam_Mode || t.examMode || 'CUSTOM_FIELDS').toUpperCase();
    const isArch = Boolean(t.isArchived || String(t.Status || '').toUpperCase() === 'ARCHIVED');
    const curStRaw = String(t.Status || 'DRAFT').toUpperCase();
    const curSt = curStRaw === 'ACTIVE' ? 'AVAILABLE' : curStRaw;

    const linksHtml = [];
    if (t.Form_URL) {
      linksHtml.push('<a class="gpn-btn gpn-btn-xs" href="' + esc(t.Form_URL) + '" target="_blank" rel="noopener noreferrer">' + svgIco('link', 'gpn-svg-ico-xs') + '<span>Open Google Form</span></a>');
    }
    if (t.Question_Paper_URL) {
      linksHtml.push('<a class="gpn-btn gpn-btn-xs" href="' + esc(t.Question_Paper_URL) + '" target="_blank" rel="noopener noreferrer">' + svgIco('file', 'gpn-svg-ico-xs') + '<span>Question Paper PDF</span></a>');
    }

    openModal('Manage Online Test — ' + t.Test_ID,
      '<div class="gpn-act-summary gpn-mb">' +
        '<div style="font-weight:800;color:#FFF;font-size:0.95rem">' + esc(t.Title) + '</div>' +
        '<div class="gpn-muted" style="font-size:0.8rem;margin-top:3px">' +
          esc(t.Class) + ' &middot; ' + esc(humanLabel(mode)) +
          ' &middot; Max ' + esc(testMaxMarks(t)) + ' &middot; ' + esc(testDuration(t)) + ' min &middot; ' +
          (t.isPublicFree || !Number(t.Price) ? 'Free' : formatINR(t.Price)) +
          ' &middot; Cap ' + esc(t.maxUploadMb || 6) + ' MB (' + esc(humanLabel(t.storageProvider || 'VPS')) + ')' +
        '</div>' +
        (linksHtml.length ? '<div class="gpn-flex gpn-mt-sm">' + linksHtml.join('') + '</div>' : '') +
      '</div>' +
      '<div class="gpn-act-grid">' +
        '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="actEditTest">' + svgIco('edit', 'gpn-svg-ico-xs') + '<span>Edit Test &amp; Questions</span></button>' +
        '<button type="button" class="gpn-btn gpn-btn-sm" id="actPreviewTest">' + svgIco('eye', 'gpn-svg-ico-xs') + '<span>Preview Paper</span></button>' +
        '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="actStatusTest">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Change Status</span></button>' +
        '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm" id="actPubTest">' + svgIco('send', 'gpn-svg-ico-xs') + '<span>Publish Results</span></button>' +
        (isAdmin
          ? '<button type="button" class="gpn-btn gpn-btn-sm" id="actFreeTest">' + svgIco('globe', 'gpn-svg-ico-xs') + '<span>' + (t.isPublicFree ? 'Remove from Public Free' : 'Make Free & Public') + '</span></button>' +
            '<button type="button" class="gpn-btn gpn-btn-sm" id="actArchTest">' + svgIco('archive', 'gpn-svg-ico-xs') + '<span>' + (isArch ? 'Restore from Archive' : 'Archive Test') + '</span></button>' +
            '<button type="button" class="gpn-btn gpn-btn-sm" id="actSweepTestPdf">' + svgIco('harddrive', 'gpn-svg-ico-xs') + '<span>Clear Answer PDFs Only</span></button>' +
            '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm" id="actDelTest">' + svgIco('trash', 'gpn-svg-ico-xs') + '<span>Hard Delete Test</span></button>'
          : '') +
      '</div>',
      { titleHtml: svgIco('monitor', 'gpn-svg-ico-sm') + '<span>' + esc(t.Test_ID) + ' Actions</span>', size: 'sm', centeredZoom: true }
    );

    document.getElementById('actEditTest').addEventListener('click', () => {
      closeModal(true);
      openOnlineTestModal(t, progs, defStorage, onChanged);
    });

    document.getElementById('actPreviewTest').addEventListener('click', () => {
      closeModal(true);
      openPaperPreviewModal(t);
    });

    document.getElementById('actStatusTest').addEventListener('click', () => {
      closeModal(true);
      openModal('Update Status — ' + t.Test_ID,
        '<div class="gpn-field"><label>Select Status</label><select class="gpn-select" id="selNewTSt">' +
          [
            { v: 'DRAFT', l: 'Draft (Hidden from students)' },
            { v: 'AVAILABLE', l: 'Available / Live (Open for attempts)' },
            { v: 'CLOSED', l: 'Closed (No new attempts)' },
            { v: 'EVALUATED', l: 'Evaluated (Scores ready)' },
            { v: 'PUBLISHED', l: 'Published (Results live)' }
          ].map((o) => '<option value="' + o.v + '"' + (curSt === o.v ? ' selected' : '') + '>' + o.l + '</option>').join('') +
        '</select></div>' +
        '<button type="button" class="gpn-btn gpn-btn-primary gpn-mt" id="btnSaveTSt">Update Status</button>',
        { size: 'sm', centeredZoom: true }
      );
      document.getElementById('btnSaveTSt').addEventListener('click', async () => {
        const r = await GPN.api('online.tests.setStatus', { testId: t.Test_ID, status: document.getElementById('selNewTSt').value });
        if (r.ok) { closeModal(true); toast('Status updated.', 'ok'); onChanged(); }
        else toast(r.error || 'Status update failed.', 'err');
      });
    });

    document.getElementById('actPubTest').addEventListener('click', async () => {
      closeModal(true);
      const ok = await confirmDialog('Publish Results for ' + t.Title + '?', 'Makes all evaluated scores visible in Student/Parent Portals and refreshes Board 2 Leaderboard.');
      if (!ok) return;
      const r = await GPN.api('online.results.publish', { testId: t.Test_ID });
      if (r.ok) { toast('Published ' + r.data.published + ' result(s)!', 'ok'); onChanged(); }
      else toast(r.error || 'Publish failed.', 'err');
    });

    if (isAdmin) {
      document.getElementById('actFreeTest').addEventListener('click', async () => {
        const nextVal = !t.isPublicFree;
        const r = await GPN.api('online.tests.togglePublicFree', { testId: t.Test_ID, isPublicFree: nextVal });
        if (r.ok) {
          closeModal(true);
          toast(nextVal ? 'Test is now Free & shown on public Resources Hub!' : 'Removed from public free list.', 'ok');
          onChanged();
        } else toast(r.error || 'Update failed.', 'err');
      });

      document.getElementById('actArchTest').addEventListener('click', async () => {
        const r = await GPN.api('online.tests.archive', { testId: t.Test_ID, archived: !isArch });
        if (r.ok) {
          closeModal(true);
          toast(!isArch ? 'Test archived (past student scores preserved).' : 'Test restored from archive.', 'ok');
          onChanged();
        } else toast(r.error || 'Archive failed.', 'err');
      });

      document.getElementById('actSweepTestPdf').addEventListener('click', async () => {
        closeModal(true);
        const ok = await confirmDialog('Clear Answer PDFs for ' + t.Test_ID + '?', 'Deletes uploaded student answer PDFs for this test to free storage. Student marks & Report Cards stay 100% intact.', { danger: true });
        if (!ok) return;
        const r = await GPN.api('online.storage.sweepPdfs', { testId: t.Test_ID, onlyEvaluated: false });
        if (r.ok) { toast('Cleared ' + r.data.deletedFiles + ' PDF(s), freed ' + r.data.freedMb + ' MB.', 'ok'); onChanged(); }
        else toast(r.error || 'Sweep failed.', 'err');
      });

      document.getElementById('actDelTest').addEventListener('click', async () => {
        closeModal(true);
        const ok = await confirmDialog('Hard Delete Online Test ' + t.Test_ID + '?', 'Permanently deletes this test, all attempts, scores, windows, and uploaded answer PDFs.', { requireText: 'DELETE', danger: true });
        if (!ok) return;
        const r = await GPN.api('online.tests.delete', { testId: t.Test_ID });
        if (r.ok) { toast('Deleted ' + t.Test_ID + ' (' + (r.data.filesDeleted || 0) + ' file(s) purged).', 'ok'); onChanged(); }
        else toast(r.error || 'Delete failed.', 'err');
      });
    }
  }

  function openPaperPreviewModal(testObj) {
    const qs = Array.isArray(testObj.questions) ? testObj.questions : [];
    const mode = String(testObj.Exam_Mode || testObj.examMode || 'CUSTOM_FIELDS').toUpperCase();
    let html =
      '<div class="gpn-act-summary gpn-mb">' +
        '<strong>' + esc(testObj.Title || testObj.title || 'Untitled Test') + '</strong>' +
        '<div class="gpn-muted" style="font-size:0.8rem">' + esc(testObj.Class || testObj.className || '') + ' &middot; ' + esc(humanLabel(mode)) + ' &middot; Max ' + esc(testMaxMarks(testObj)) + ' Marks &middot; ' + esc(testDuration(testObj)) + ' min</div>' +
      '</div>';

    if (mode === 'CUSTOM_FIELDS') {
      if (!qs.length) {
        html += empty('No questions added yet.');
      } else {
        html += qs.map((q, i) =>
          '<div class="gpn-exam-qcard">' +
            '<div class="gpn-exam-qhead">' +
              '<span class="gpn-txt-info" style="font-weight:700;font-size:0.8rem">Q' + (i + 1) + ' &middot; ' + esc(humanLabel(q.type)) + '</span>' +
              '<span class="gpn-txt-gold" style="font-weight:700;font-size:0.8rem">' + esc(q.marks) + ' Mark(s)</span>' +
            '</div>' +
            '<div class="gpn-exam-qtext">' + esc(q.text) + '</div>' +
            (q.diagramUrl ? '<img class="gpn-exam-qimg" src="' + esc(q.diagramUrl) + '" alt="Diagram">' : '') +
            (Array.isArray(q.options) && q.options.length
              ? '<div class="gpn-exam-opts">' + q.options.map((o) => '<div class="gpn-exam-opt">' + esc(o) + '</div>').join('') + '</div>'
              : (q.type === 'ONE_WORD'
                  ? '<div class="gpn-muted" style="font-size:0.8rem">Short answer box &middot; Accepted: <strong>' + esc(q.correctAnswer) + '</strong></div>'
                  : (q.type === 'UPLOAD'
                      ? '<div class="gpn-muted" style="font-size:0.8rem">Student photo / PDF upload slot (manual evaluation)</div>'
                      : '<div class="gpn-muted" style="font-size:0.8rem">Typed subjective answer box (manual evaluation)</div>'))) +
            (['MCQ', 'CHECKBOX', 'TF'].includes(q.type)
              ? '<div class="gpn-txt-ok" style="font-size:0.78rem;margin-top:7px;font-weight:700">Answer Key (Server-Only): ' + esc(Array.isArray(q.correctAnswer) ? q.correctAnswer.join(' | ') : q.correctAnswer) + '</div>'
              : '') +
          '</div>'
        ).join('');
      }
    } else if (mode === 'PDF_BOOK_UPLOAD' || mode === 'EMBEDDED_UPLOAD') {
      html += '<div class="gpn-alert">Book-Flip Canvas PDF Paper URL: <strong>' + esc(testObj.Question_Paper_URL || testObj.questionPaperUrl || 'Not set') + '</strong><br>Students flip through protected watermarked pages and upload stitched multi-photo PDFs (up to ' + esc(testObj.maxUploadMb || 6) + ' MB).</div>';
    } else {
      html += '<div class="gpn-alert">Google Form Backup URL: <strong>' + esc(testObj.Form_URL || testObj.formUrl || 'Not set') + '</strong></div>';
    }

    openModal('Student Paper Preview', html, { size: 'lg' });
  }

  /* ==========================================================================
   * 3-MODE CREATE / EDIT ONLINE TEST MODAL (NO MINOR/MAJOR, AUTO-PARSE ON SAVE)
   * ========================================================================== */
  function openOnlineTestModal(test, progs, defaultStorage, onSaved) {
    const isEdit = Boolean(test);
    const t = test || {};
    let mode = String(t.Exam_Mode || t.examMode || 'CUSTOM_FIELDS').toUpperCase();
    if (mode === 'EMBEDDED_UPLOAD') mode = 'PDF_BOOK_UPLOAD';
    const rawSt = String(t.Status || 'DRAFT').toUpperCase();
    const initSt = rawSt === 'ACTIVE' || rawSt === 'LIVE' ? 'AVAILABLE' : rawSt;
    let questions = Array.isArray(t.questions) ? JSON.parse(JSON.stringify(t.questions)) : [];
    const sets = (t.examSettings && typeof t.examSettings === 'object') ? t.examSettings : {};

    openModal(isEdit ? ('Edit Online Test — ' + t.Test_ID) : 'Create Online Test',
      '<form id="frmOnT">' +
        '<div class="gpn-field"><label>Test Title *</label><input class="gpn-input" id="ontTitle" value="' + esc(t.Title || '') + '" required placeholder="e.g. Class 10 Science Ch 1 Chemical Reactions"></div>' +

        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Exam Mode *</label><select class="gpn-select" id="ontMode">' +
            '<option value="CUSTOM_FIELDS"' + (mode === 'CUSTOM_FIELDS' ? ' selected' : '') + '>Custom Form — Interactive Fields (Recommended)</option>' +
            '<option value="PDF_BOOK_UPLOAD"' + (mode === 'PDF_BOOK_UPLOAD' ? ' selected' : '') + '>R2 PDF Paper — Book-Flip + Answer Upload</option>' +
            '<option value="GOOGLE_FORM"' + (mode === 'GOOGLE_FORM' ? ' selected' : '') + '>Google Form (Backup Option)</option>' +
          '</select></div>' +
          '<div class="gpn-field"><label>Status</label><select class="gpn-select" id="ontSt">' +
            '<option value="DRAFT"' + (initSt === 'DRAFT' ? ' selected' : '') + '>Draft (Hidden)</option>' +
            '<option value="AVAILABLE"' + (initSt === 'AVAILABLE' ? ' selected' : '') + '>Available / Live (Open for Students)</option>' +
            '<option value="CLOSED"' + (initSt === 'CLOSED' ? ' selected' : '') + '>Closed</option>' +
            '<option value="PUBLISHED"' + (initSt === 'PUBLISHED' ? ' selected' : '') + '>Published</option>' +
          '</select></div>' +
        '</div>' +

        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Class *</label><select class="gpn-select" id="ontCls">' + classOptionsHtml(t.Class || 'Class 10') + '</select></div>' +
          '<div class="gpn-field"><label>Subject</label><input class="gpn-input" id="ontSub" value="' + esc(t.Subject || '') + '" placeholder="e.g. Science / Mathematics"></div>' +
          '<div class="gpn-field"><label>Programme (Optional)</label><select class="gpn-select" id="ontProg"><option value="">-- Open Class Test --</option>' +
            progs.map((p) => '<option value="' + esc(p.Programme_ID) + '"' + (t.Programme_ID === p.Programme_ID ? ' selected' : '') + '>' + esc(p.Name) + ' (' + esc(p.Class || 'All') + ' · ' + esc(humanLabel(p.Billing_Type || 'PAY_PER_TEST')) + ')</option>').join('') +
          '</select></div>' +
        '</div>' +

        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Total Marks <span class="gpn-muted" id="ontMarksHint"></span></label><input class="gpn-input" type="number" min="1" id="ontMarks" value="' + esc(testMaxMarks(t)) + '"></div>' +
          '<div class="gpn-field"><label>Duration (Minutes)</label><input class="gpn-input" type="number" min="5" id="ontDur" value="' + esc(testDuration(t)) + '"></div>' +
          '<div class="gpn-field"><label>Test Fee (INR, 0 if Free/Prepaid)</label><input class="gpn-input" type="number" min="0" id="ontPrice" value="' + esc(t.Price || 0) + '"></div>' +
          '<div class="gpn-field"><label>Retest Cooldown (Hours)</label><input class="gpn-input" type="number" min="0" id="ontGap" value="' + esc(t.Gap_Hours ?? 3) + '"></div>' +
        '</div>' +

        '<div id="ontUploadStorageRow" class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Max Answer Upload Size</label><select class="gpn-select" id="ontMaxMb">' +
            [
              { v: 6, l: '6 MB (Standard — Fast on 4G)' },
              { v: 12, l: '12 MB (High Detail Handwriting)' },
              { v: 18, l: '18 MB (HD Science Diagrams)' },
              { v: 24, l: '24 MB (Long Board Papers / Ultra HD)' }
            ].map((o) => '<option value="' + o.v + '"' + (Number(t.maxUploadMb || 6) === o.v ? ' selected' : '') + '>' + o.l + '</option>').join('') +
          '</select></div>' +
          '<div class="gpn-field"><label>Save Answer Uploads To</label><select class="gpn-select" id="ontStorage">' +
            '<option value="VPS"' + ((t.storageProvider || defaultStorage || 'VPS') === 'VPS' ? ' selected' : '') + '>Contabo VPS (Fastest Default)</option>' +
            '<option value="R2"' + ((t.storageProvider || defaultStorage) === 'R2' ? ' selected' : '') + '>Cloudflare R2 (Offload)</option>' +
            '<option value="GDRIVE"' + ((t.storageProvider || defaultStorage) === 'GDRIVE' ? ' selected' : '') + '>Google Drive 5 TB (Offload)</option>' +
          '</select></div>' +
        '</div>' +

        '<label class="gpn-flex gpn-mt-sm" style="cursor:pointer;font-size:0.85rem"><input type="checkbox" id="ontPublicFree"' + (t.isPublicFree ? ' checked' : '') + '> <strong>Make Free &amp; Public</strong> (Sets fee to ₹0 and lists on Resources Hub for visitors)</label>' +

        '<div id="secCustomFields" class="gpn-mt">' +
          '<hr class="gpn-divider">' +
          '<div class="gpn-between gpn-mb">' +
            '<strong style="color:var(--gpn-cyan-bright)">Interactive Question Builder (<span id="qCountSpan">' + questions.length + '</span> Qs)</strong>' +
            '<div class="gpn-flex">' +
              '<button type="button" class="gpn-btn gpn-btn-xs" id="btnAddOneQ">+ Add Question</button>' +
              '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs" id="btnPreviewDraft">' + svgIco('eye', 'gpn-svg-ico-xs') + '<span>Preview</span></button>' +
            '</div>' +
          '</div>' +

          '<div class="gpn-field">' +
            '<label>Quick Bulk Paste Questions (Pipe <code>|</code> or CSV — auto-parsed on Save too!)</label>' +
            '<textarea class="gpn-textarea" id="ontBulkPaste" rows="4" placeholder="MCQ | Rusting of iron is a? | Physical change | Chemical change | Both | None | B | 2\nCHECKBOX | Metals are? | Conductors | Malleable | Brittle | Ductile | A;B;D | 3\nTF | Sound travels in vacuum | False | 1\nONE_WORD | SI unit of force | newton|N | 1\nSUBJECTIVE | Explain Ohm\'s Law with circuit diagram | 5\nUPLOAD | Solve Q5 on paper and upload photo/PDF | 5"></textarea>' +
          '</div>' +
          '<div class="gpn-flex gpn-mt-sm gpn-mb">' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs" id="btnParseBulk">Parse &amp; Append Questions</button>' +
            '<button type="button" class="gpn-btn gpn-btn-xs" id="btnClearQs">Clear All Questions</button>' +
          '</div>' +
          '<div id="ontParseErr" class="gpn-hidden"></div>' +
          '<div id="ontQListWrap"></div>' +

          '<div class="gpn-form-row gpn-mt-sm" style="font-size:0.83rem">' +
            '<label class="gpn-flex" style="cursor:pointer"><input type="checkbox" id="optShowImm"' + (sets.showScoreImmediately !== false ? ' checked' : '') + '> Show score immediately (100% objective)</label>' +
            '<label class="gpn-flex" style="cursor:pointer"><input type="checkbox" id="optShufQ"' + (sets.shuffleQuestions ? ' checked' : '') + '> Shuffle question order per student</label>' +
            '<label class="gpn-flex" style="cursor:pointer"><input type="checkbox" id="optShufOpt"' + (sets.shuffleOptions ? ' checked' : '') + '> Shuffle MCQ options</label>' +
            '<label class="gpn-flex" style="cursor:pointer"><input type="checkbox" id="optCombPdf"' + (sets.allowCombinedPdfUpload ? ' checked' : '') + '> Add combined answer-sheet PDF upload at end</label>' +
          '</div>' +
        '</div>' +

        '<div id="secPdfBook" class="gpn-mt gpn-hidden">' +
          '<hr class="gpn-divider">' +
          '<div class="gpn-field">' +
            '<label>R2 Question Paper PDF URL *</label>' +
            '<input class="gpn-input" type="url" id="ontQp" value="' + esc(t.Question_Paper_URL || '') + '" placeholder="https://files.guidedpathnoida.in/papers/class10-sci-t1.pdf">' +
          '</div>' +
          '<p class="gpn-muted" style="font-size:0.78rem;margin:5px 0 0">Renders inside a copy-protected, watermarked Book-Flip reader. Students upload multiple camera photos (stitched cleanly into 1 PDF) or a single PDF below the paper.</p>' +
        '</div>' +

        '<div id="secGoogleForm" class="gpn-mt gpn-hidden">' +
          '<hr class="gpn-divider">' +
          '<div class="gpn-field"><label>Google Form URL *</label><input class="gpn-input" type="url" id="ontFormUrl" value="' + esc(t.Form_URL || '') + '" placeholder="https://docs.google.com/forms/d/e/.../viewform"></div>' +
          '<div class="gpn-field gpn-mt-sm"><label>Auto-Prefill Template URL (Optional)</label><input class="gpn-input" type="url" id="ontPrefillUrl" value="' + esc(t.Form_Prefill_Template_URL || '') + '" placeholder="Use {{STUDENT_NAME}}, {{STUDENT_ID}}, {{TOKEN}}, {{CLASS}}"></div>' +
        '</div>' +

        '<div class="gpn-field gpn-mt-sm">' +
          '<label>Student Instructions (Optional — shown before starting)</label>' +
          '<textarea class="gpn-textarea" id="ontInstr" rows="2" placeholder="e.g. Write clearly on A4 sheet, keep phone steady while scanning photos.">' + esc(sets.instructions || '') + '</textarea>' +
        '</div>' +

        '<button type="submit" class="gpn-btn gpn-btn-primary gpn-btn-block gpn-mt" id="btnSaveOnT">Save Online Test</button>' +
      '</form>',
      { titleHtml: svgIco('monitor', 'gpn-svg-ico-sm') + '<span>' + (isEdit ? ('Edit Online Test — ' + esc(t.Test_ID)) : 'Create Online Test') + '</span>', size: 'lg' }
    );

    const modeSel = document.getElementById('ontMode');
    const freeChk = document.getElementById('ontPublicFree');
    const priceInp = document.getElementById('ontPrice');
    const marksInp = document.getElementById('ontMarks');
    const marksHint = document.getElementById('ontMarksHint');
    const secCustom = document.getElementById('secCustomFields');
    const secPdf = document.getElementById('secPdfBook');
    const secGForm = document.getElementById('secGoogleForm');
    const upStorRow = document.getElementById('ontUploadStorageRow');
    const qListWrap = document.getElementById('ontQListWrap');
    const qCountSpan = document.getElementById('qCountSpan');
    const bulkBox = document.getElementById('ontBulkPaste');
    const parseErrBox = document.getElementById('ontParseErr');

    function syncMarksFromQs() {
      if (modeSel.value === 'CUSTOM_FIELDS' && questions.length) {
        const sum = questions.reduce((acc, q) => acc + (Number(q.marks) || 0), 0);
        if (sum > 0) marksInp.value = sum;
        marksHint.textContent = '(auto-summed from questions)';
      } else {
        marksHint.textContent = '';
      }
    }

    function syncModeSections() {
      const m = modeSel.value;
      secCustom.classList.toggle('gpn-hidden', m !== 'CUSTOM_FIELDS');
      secPdf.classList.toggle('gpn-hidden', m !== 'PDF_BOOK_UPLOAD');
      secGForm.classList.toggle('gpn-hidden', m !== 'GOOGLE_FORM');
      upStorRow.classList.toggle('gpn-hidden', m === 'GOOGLE_FORM');
      syncMarksFromQs();
    }

    function syncFreePrice() {
      if (freeChk.checked) {
        priceInp.value = 0;
        priceInp.disabled = true;
      } else {
        priceInp.disabled = false;
      }
    }

    function paintQuestionsList() {
      qCountSpan.textContent = String(questions.length);
      if (!questions.length) {
        qListWrap.innerHTML = '<div class="gpn-muted" style="font-size:0.81rem;padding:6px 0">No questions added yet. Paste above or tap + Add Question.</div>';
        syncMarksFromQs();
        return;
      }
      qListWrap.innerHTML = questions.map((q, idx) =>
        '<div class="gpn-qbuilder-row">' +
          '<div class="gpn-between">' +
            '<div>' +
              '<span class="gpn-txt-info" style="font-weight:700;font-size:0.8rem">Q' + (idx + 1) + ' &middot; ' + esc(humanLabel(q.type)) + '</span>' +
              ' <span class="gpn-txt-gold" style="font-weight:700;font-size:0.8rem">(' + esc(q.marks) + 'm)</span>' +
            '</div>' +
            '<div class="gpn-flex">' +
              (idx > 0 ? '<button type="button" class="gpn-btn gpn-btn-xs btnQUp" data-i="' + idx + '">Up</button>' : '') +
              '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnQDel" data-i="' + idx + '">Remove</button>' +
            '</div>' +
          '</div>' +
          '<div style="font-size:0.86rem;color:#F8FAFC;margin-top:4px">' + esc(q.text) + '</div>' +
          (q.options && q.options.length
            ? '<div class="gpn-muted" style="font-size:0.78rem;margin-top:3px">Options: ' + esc(q.options.join(' | ')) + ' &middot; <span class="gpn-txt-ok">Ans: ' + esc(Array.isArray(q.correctAnswer) ? q.correctAnswer.join(', ') : q.correctAnswer) + '</span></div>'
            : (q.correctAnswer ? '<div class="gpn-txt-ok" style="font-size:0.78rem;margin-top:3px">Accepted Answer: ' + esc(q.correctAnswer) + '</div>' : '')) +
        '</div>'
      ).join('');

      qListWrap.querySelectorAll('.btnQDel').forEach((b) => {
        b.addEventListener('click', () => {
          questions.splice(Number(b.dataset.i), 1);
          questions.forEach((x, k) => { x.qNo = k + 1; });
          paintQuestionsList();
        });
      });
      qListWrap.querySelectorAll('.btnQUp').forEach((b) => {
        b.addEventListener('click', () => {
          const i = Number(b.dataset.i);
          if (i <= 0) return;
          const tmp = questions[i - 1];
          questions[i - 1] = questions[i];
          questions[i] = tmp;
          questions.forEach((x, k) => { x.qNo = k + 1; });
          paintQuestionsList();
        });
      });
      syncMarksFromQs();
    }

    function runBulkParse(silentEmpty) {
      const raw = String(bulkBox.value || '').trim();
      if (!raw) {
        if (!silentEmpty) toast('Paste at least one formatted question line first.', 'warn');
        return { added: 0, errors: [] };
      }
      const res = parseBulkQuestions(raw);
      if (res.errors.length) {
        parseErrBox.className = 'gpn-alert gpn-alert-warn';
        parseErrBox.innerHTML = '<strong>Check these lines:</strong><ul style="margin:4px 0 0 18px">' + res.errors.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>';
      } else {
        parseErrBox.className = 'gpn-hidden';
      }
      if (res.questions.length) {
        res.questions.forEach((q) => {
          q.qNo = questions.length + 1;
          questions.push(q);
        });
        bulkBox.value = '';
        paintQuestionsList();
      }
      return { added: res.questions.length, errors: res.errors };
    }

    document.getElementById('btnParseBulk').addEventListener('click', () => {
      const out = runBulkParse(false);
      if (out.added) toast('Added ' + out.added + ' question(s)!', 'ok');
    });

    document.getElementById('btnClearQs').addEventListener('click', () => {
      questions = [];
      paintQuestionsList();
    });

    document.getElementById('btnAddOneQ').addEventListener('click', () => {
      const qType = prompt('Question type: MCQ, CHECKBOX, TF, ONE_WORD, SUBJECTIVE, or UPLOAD', 'MCQ');
      if (!qType) return;
      const type = qType.trim().toUpperCase();
      const qText = prompt('Enter Question Text:');
      if (!qText || !qText.trim()) return;
      let options = [];
      let correctAnswer = '';
      if (type === 'MCQ' || type === 'CHECKBOX') {
        const optsRaw = prompt('Enter options separated by | (e.g. Option A | Option B | Option C | Option D):');
        if (!optsRaw) return;
        options = optsRaw.split('|').map((x) => x.trim()).filter(Boolean);
        const ansRaw = prompt(type === 'CHECKBOX' ? 'Correct options separated by | :' : 'Correct option text (or A/B/C/D):');
        if (!ansRaw) return;
        const mapLetter = (v) => {
          const u = v.trim().toUpperCase();
          return u === 'A' ? options[0] : u === 'B' ? options[1] : u === 'C' ? options[2] : u === 'D' ? options[3] : v.trim();
        };
        correctAnswer = type === 'CHECKBOX' ? ansRaw.split('|').map(mapLetter).filter(Boolean) : mapLetter(ansRaw);
      } else if (type === 'TF') {
        options = ['True', 'False'];
        correctAnswer = (prompt('Correct answer (True or False):', 'True') || 'True').trim();
      } else if (type === 'ONE_WORD') {
        correctAnswer = (prompt('Accepted answer(s) separated by | (e.g. 12|12 cm):') || '').trim();
      }
      const marks = Math.max(0, Number(prompt('Marks for this question:', '2') || 1));
      questions.push({ qNo: questions.length + 1, type: ['MCQ','CHECKBOX','TF','ONE_WORD','SUBJECTIVE','UPLOAD'].includes(type) ? type : 'MCQ', text: qText.trim(), options, correctAnswer, marks, diagramUrl: '' });
      paintQuestionsList();
    });

    document.getElementById('btnPreviewDraft').addEventListener('click', () => {
      if (modeSel.value === 'CUSTOM_FIELDS' && String(bulkBox.value || '').trim()) {
        runBulkParse(true);
      }
      const draft = {
        Title: document.getElementById('ontTitle').value.trim() || 'Draft Preview',
        Class: document.getElementById('ontCls').value,
        Exam_Mode: modeSel.value,
        Max_Marks: Number(marksInp.value || 20),
        Duration_Mins: Number(document.getElementById('ontDur').value || 45),
        Question_Paper_URL: document.getElementById('ontQp').value.trim(),
        Form_URL: document.getElementById('ontFormUrl').value.trim(),
        maxUploadMb: Number(document.getElementById('ontMaxMb').value || 6),
        questions
      };
      toast('Showing preview — close preview to return to form (remember to save).', 'info');
      openPaperPreviewModal(draft);
    });

    modeSel.addEventListener('change', syncModeSections);
    freeChk.addEventListener('change', syncFreePrice);
    syncModeSections();
    syncFreePrice();
    paintQuestionsList();

    document.getElementById('frmOnT').addEventListener('submit', async (e) => {
      e.preventDefault();
      const chosenMode = modeSel.value;

      /* Auto-parse bulk-paste box if Admin pasted questions and tapped Save directly */
      if (chosenMode === 'CUSTOM_FIELDS' && String(bulkBox.value || '').trim()) {
        const autoOut = runBulkParse(true);
        if (autoOut.errors.length && !autoOut.added && !questions.length) {
          toast('Fix the highlighted bulk-paste formatting errors before saving.', 'warn');
          return;
        }
        if (autoOut.added) {
          toast('Auto-parsed ' + autoOut.added + ' question(s) from bulk paste.', 'info');
        }
      }

      if (chosenMode === 'CUSTOM_FIELDS' && !questions.length) {
        toast('Add or paste at least 1 question for an Interactive Fields test.', 'warn');
        return;
      }
      if (chosenMode === 'PDF_BOOK_UPLOAD' && !document.getElementById('ontQp').value.trim()) {
        toast('Paste your R2 Question Paper PDF URL first.', 'warn');
        return;
      }
      if (chosenMode === 'GOOGLE_FORM' && !document.getElementById('ontFormUrl').value.trim()) {
        toast('Paste your Google Form URL first.', 'warn');
        return;
      }

      const btn = document.getElementById('btnSaveOnT');
      btn.disabled = true;
      btn.textContent = 'Saving...';

      const payload = {
        testId: isEdit ? t.Test_ID : '',
        title: document.getElementById('ontTitle').value.trim(),
        className: document.getElementById('ontCls').value,
        subject: document.getElementById('ontSub').value.trim(),
        programmeId: document.getElementById('ontProg').value,
        status: document.getElementById('ontSt').value,
        testType: 'ONLINE',
        examMode: chosenMode,
        maxMarks: Number(marksInp.value || 20),
        durationMins: Number(document.getElementById('ontDur').value || 45),
        price: freeChk.checked ? 0 : Number(priceInp.value || 0),
        gapHours: Number(document.getElementById('ontGap').value || 3),
        maxUploadMb: Number(document.getElementById('ontMaxMb').value || 6),
        storageProvider: document.getElementById('ontStorage').value,
        isPublicFree: freeChk.checked,
        formUrl: document.getElementById('ontFormUrl').value.trim(),
        formPrefillTemplateUrl: document.getElementById('ontPrefillUrl').value.trim(),
        questionPaperUrl: document.getElementById('ontQp').value.trim(),
        questions: chosenMode === 'CUSTOM_FIELDS' ? questions : [],
        examSettings: {
          showScoreImmediately: document.getElementById('optShowImm').checked,
          shuffleQuestions: document.getElementById('optShufQ').checked,
          shuffleOptions: document.getElementById('optShufOpt').checked,
          allowCombinedPdfUpload: document.getElementById('optCombPdf').checked,
          enableWatermark: true,
          instructions: document.getElementById('ontInstr').value.trim()
        }
      };

      const r = await GPN.api('online.tests.save', payload);
      btn.disabled = false;
      btn.textContent = 'Save Online Test';
      if (r.ok) {
        closeModal(true);
        toast('Online test saved (' + (r.data.testId || t.Test_ID) + ').', 'ok');
        if (onSaved) onSaved();
      } else {
        toast(r.error || 'Save failed.', 'err');
      }
    });
  }

  function openManualScoreModal(tests, students, onSaved) {
    if (!tests.length) { toast('Create an online test first.', 'warn'); return; }
    if (!students.length) { toast('No active Online or Both students available yet.', 'warn'); return; }

    openModal('Manual Online Score Entry',
      '<form id="frmManSc">' +
        '<div class="gpn-field"><label>Online Test *</label><select class="gpn-select" id="msTest" required>' +
          tests.map((t) => '<option value="' + esc(t.Test_ID) + '">' + esc(t.Test_ID) + ' — ' + esc(t.Title) + ' (' + esc(t.Class || 'All') + ' · Max ' + esc(testMaxMarks(t)) + ')</option>').join('') +
        '</select></div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Online-Eligible Student (Class-Matched) *</label><select class="gpn-select" id="msStu" required></select><div id="msStuHint" class="gpn-muted gpn-text-xs gpn-mt-xs"></div></div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Marks Obtained (0 allowed) *</label><input class="gpn-input" type="number" step="0.5" min="0" id="msObt" required><div id="msObtErr" class="gpn-field-err gpn-hidden"></div></div>' +
          '<div class="gpn-field"><label>Max Marks (Optional)</label><input class="gpn-input" type="number" step="0.5" min="1" id="msMax"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Faculty Remark (Optional)</label><input class="gpn-input" id="msRem" placeholder="e.g. Good step presentation"></div>' +
        '<label class="gpn-flex gpn-mt-sm" style="cursor:pointer"><input type="checkbox" id="msPub" checked> Publish result immediately to Portal &amp; Board 2</label>' +
        '<button type="submit" class="gpn-btn gpn-btn-primary gpn-mt" id="btnMsSave">Save Score</button>' +
      '</form>',
      { titleHtml: svgIco('edit', 'gpn-svg-ico-sm') + '<span>Manual Online Score Entry</span>', size: 'sm', centeredZoom: true }
    );

    const testSel = document.getElementById('msTest');
    const stuSel = document.getElementById('msStu');
    const stuHint = document.getElementById('msStuHint');
    const obtInp = document.getElementById('msObt');
    const maxInp = document.getElementById('msMax');
    const obtErr = document.getElementById('msObtErr');
    const saveBtn = document.getElementById('btnMsSave');

    function syncClassStudents() {
      const selTest = tests.find((x) => x.Test_ID === testSel.value);
      const tCls = selTest ? (selTest.Class || '') : '';
      const matched = students.filter((s) => classMatches(stuClass(s), tCls));
      if (!matched.length) {
        stuSel.innerHTML = '<option value="">No Online/Both students in ' + esc(tCls || 'this class') + '</option>';
        stuHint.textContent = 'Strict class-matching active: only ' + (tCls || 'matching') + ' Online/Both students are eligible.';
        saveBtn.disabled = true;
      } else {
        stuSel.innerHTML = matched.map((s) => '<option value="' + esc(stuId(s)) + '">' + esc(stuId(s)) + ' — ' + esc(stuName(s)) + ' (' + esc(stuClass(s)) + ')</option>').join('');
        stuHint.textContent = matched.length + ' eligible student(s) in ' + (tCls || 'All Classes') + '.';
        saveBtn.disabled = false;
      }
      if (selTest) {
        obtInp.max = String(testMaxMarks(selTest));
      }
      validateMarks();
    }

    function validateMarks() {
      const selTest = tests.find((x) => x.Test_ID === testSel.value);
      const lim = maxInp.value ? Number(maxInp.value) : (selTest ? testMaxMarks(selTest) : 100);
      const val = obtInp.value === '' ? null : Number(obtInp.value);
      const over = val !== null && (isNaN(val) || val < 0 || val > lim);
      obtInp.classList.toggle('is-invalid', over);
      obtErr.classList.toggle('gpn-hidden', !over);
      if (over) obtErr.textContent = 'Marks must be between 0 and ' + lim + '.';
      return !over;
    }

    testSel.addEventListener('change', syncClassStudents);
    obtInp.addEventListener('input', validateMarks);
    maxInp.addEventListener('input', validateMarks);
    syncClassStudents();

    document.getElementById('frmManSc').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!stuSel.value) { toast('No eligible class-matched student selected.', 'warn'); return; }
      if (!validateMarks()) { toast('Marks cannot exceed Max Marks.', 'err'); return; }
      saveBtn.disabled = true;
      const r = await GPN.api('online.tests.manualSubmit', {
        testId: testSel.value,
        studentId: stuSel.value,
        marksObtained: Number(obtInp.value),
        maxMarks: maxInp.value ? Number(maxInp.value) : undefined,
        remarks: document.getElementById('msRem').value.trim(),
        publishNow: document.getElementById('msPub').checked
      });
      saveBtn.disabled = false;
      if (r.ok) { closeModal(true); toast('Score recorded (' + r.data.Percentage + '%).', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Failed to record score.', 'err');
    });
  }

  /* ==========================================================================
   * TAB 2: EVALUATION QUEUE (OVER-MAX + CHECKED PDF) & BOARD 2 (NO MINOR/MAJOR)
   * ========================================================================== */
  async function renderEvalAndBoardTab(el, opts) {
    opts = opts || {};
    let onlyPending = true;

    el.innerHTML =
      '<div class="gpn-card gpn-mb">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + svgIco('edit') + '<span>Exam Evaluation Queue</span></h3>' +
          '<div class="gpn-search-bar" style="margin-bottom:0">' +
            '<select class="gpn-select" id="selEvalScope">' +
              '<option value="PENDING">Pending Evaluation</option>' +
              '<option value="ALL">All Submitted &amp; Checked</option>' +
            '</select>' +
            '<button type="button" class="gpn-btn gpn-btn-sm" id="btnEvalRef">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Refresh</span></button>' +
          '</div>' +
        '</div>' +
        '<div id="evalQWrap">' + skeletonRows(3) + '</div>' +
      '</div>' +

      '<div class="gpn-card is-spotlight">' +
        '<div class="gpn-card-header">' +
          '<h3 class="gpn-card-title">' + svgIco('trophy') + '<span>Board 2 — Online Exams Leaderboard</span></h3>' +
        '</div>' +
        '<div class="gpn-search-bar gpn-mb">' +
          '<select class="gpn-select" id="lbOnView"><option value="CLASS_WISE">Class-Wise</option><option value="BY_PROGRAMME">By Programme</option><option value="SINGLE_TEST">Single Test</option></select>' +
          '<select class="gpn-select" id="lbOnCls">' + classOptionsHtml('ALL', { includeAll: true }) + '</select>' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnLbOnLoad">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Refresh Board</span></button>' +
        '</div>' +
        '<div id="lbOnWrap">' + skeletonRows(3) + '</div>' +
      '</div>';

    function paintEvalList(list, pendCount) {
      if (opts.updatePendingCountBadge) opts.updatePendingCountBadge(pendCount);
      const wrap = el.querySelector('#evalQWrap');
      if (!wrap) return;
      if (!list.length) {
        wrap.innerHTML = empty(onlyPending ? 'All submitted online tests have been evaluated.' : 'No submitted online test attempts yet.');
        return;
      }
      wrap.innerHTML =
        '<div class="gpn-row-list">' +
          list.map((a) => {
            const aid = a.attemptId || a.Attempt_ID;
            const st = String(a.status || a.Raw_Status || a.Status || '').toUpperCase();
            const isEval = st === 'EVALUATED';
            const unfairCnt = Number(a.unfairMeansCount || 0);
            const unfairRep = Boolean(a.unfairMeansReported);
            return (
              '<div class="gpn-row ' + (unfairRep ? 'is-err' : (isEval ? 'is-ok' : 'is-cyan')) + '">' +
                '<div class="gpn-row-main">' +
                  '<div class="gpn-row-body">' +
                    '<div class="gpn-row-head">' +
                      '<span class="gpn-row-id">' + esc(aid) + '</span>' +
                      '<span class="gpn-row-title">' + esc(a.studentName || a.Student_Name || a.studentId) + '</span>' +
                      statusBadge(st) +
                      (unfairRep
                        ? '<span class="gpn-txt-err" style="font-size:0.75rem;font-weight:800">&middot; Unfair Means Reported (' + unfairCnt + ' switches)</span>'
                        : (unfairCnt > 0 ? '<span class="gpn-txt-warn" style="font-size:0.75rem;font-weight:700">&middot; ' + unfairCnt + ' app switch(es)</span>' : '')) +
                    '</div>' +
                    '<div class="gpn-row-meta">' +
                      '<span>' + esc(a.studentId || a.Student_ID) + '</span><span class="gpn-row-dot">&middot;</span>' +
                      '<span>' + esc(a.studentClass || a.Class || '') + '</span><span class="gpn-row-dot">&middot;</span>' +
                      '<span>' + esc(a.testTitle || a.Test_Title || a.testId) + '</span>' +
                      (a.autoMarks !== null && a.autoMarks !== undefined ? '<span class="gpn-row-dot">&middot;</span><span>Objective Auto: <strong>' + esc(a.autoMarks) + '</strong></span>' : '') +
                      (a.hasAnswerPdf ? '<span class="gpn-row-dot">&middot;</span><span class="gpn-txt-info">PDF Attached (' + fmtMb(a.answerFileSize) + ')</span>' : '') +
                    '</div>' +
                  '</div>' +
                  '<div class="gpn-row-right">' +
                    (a.finalMarks !== null && a.finalMarks !== undefined
                      ? '<span class="gpn-row-metric" style="margin-right:6px">' + esc(a.finalMarks) + '/' + esc(a.maxMarks) + '</span>'
                      : '') +
                    '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs btnOpenEval" data-id="' + esc(aid) + '">' + (isEval ? 'Review' : 'Evaluate') + '</button>' +
                  '</div>' +
                '</div>' +
              '</div>'
            );
          }).join('') +
        '</div>';

      wrap.querySelectorAll('.btnOpenEval').forEach((b) => {
        b.addEventListener('click', () => openEvaluateModal(b.dataset.id, () => {
          invalidateCache(['eval_PENDING', 'eval_ALL', 'tests']);
          loadPending(true);
          loadBoard2();
        }));
      });
    }

    async function loadPending(force) {
      const key = onlyPending ? 'eval_PENDING' : 'eval_ALL';
      const c = !force ? getCached(key) : null;
      if (c) paintEvalList(c.attempts, c.pendingCount);
      const r = await GPN.api('online.eval.list', { onlyPending });
      if (opts.getToken && opts.tok !== opts.getToken()) return;
      const wrap = el.querySelector('#evalQWrap');
      if (!r.ok) { if (wrap) wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }
      const attempts = (r.data && r.data.attempts) || [];
      const pendingCount = Number((r.data && r.data.pendingCount) || 0);
      setCached(key, { attempts, pendingCount });
      paintEvalList(attempts, pendingCount);
    }

    async function loadBoard2() {
      const wrap = el.querySelector('#lbOnWrap');
      if (!wrap) return;
      wrap.innerHTML = skeletonRows(3);
      const r = await GPN.api('online.leaderboard', {
        view: el.querySelector('#lbOnView').value,
        className: el.querySelector('#lbOnCls').value
      });
      if (opts.getToken && opts.tok !== opts.getToken()) return;
      if (!r.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }
      const rows = (r.data && (r.data.leaderboard || r.data.rows)) || [];
      if (!rows.length) { wrap.innerHTML = empty((r.data && r.data.emptyMessage) || 'Upcoming Online Exam Results'); return; }

      wrap.innerHTML =
        '<div class="gpn-row-list">' +
          rows.map((x) =>
            '<div class="gpn-row ' + (Number(x.Rank) === 1 ? 'is-ok' : 'is-cyan') + '">' +
              '<div class="gpn-row-main">' +
                '<div class="gpn-row-body">' +
                  '<div class="gpn-row-head">' +
                    '<span class="' + (Number(x.Rank) === 1 ? 'gpn-txt-gold' : 'gpn-txt-info') + '" style="font-weight:800">#' + esc(x.Rank) + '</span>' +
                    '<span class="gpn-row-title">' + esc(x.Student_Name) + '</span>' +
                    '<span class="gpn-muted" style="font-size:0.78rem">(' + esc(x.Student_ID) + ')</span>' +
                  '</div>' +
                  '<div class="gpn-row-meta">' +
                    '<span>' + esc(x.Class) + '</span><span class="gpn-row-dot">&middot;</span>' +
                    '<span>' + esc(x.Tests_Count) + ' Test(s)</span>' +
                    (x.Latest_Exam_Title ? '<span class="gpn-row-dot">&middot;</span><span>Latest: ' + esc(x.Latest_Exam_Title) + '</span>' : '') +
                  '</div>' +
                '</div>' +
                '<div class="gpn-row-right"><span class="gpn-row-metric">' + esc(x.Avg_Percentage) + '%</span></div>' +
              '</div>' +
            '</div>'
          ).join('') +
        '</div>';
    }

    el.querySelector('#selEvalScope').addEventListener('change', (e) => {
      onlyPending = e.target.value === 'PENDING';
      loadPending(false);
    });
    el.querySelector('#btnEvalRef').addEventListener('click', () => loadPending(true));
    el.querySelector('#btnLbOnLoad').addEventListener('click', loadBoard2);
    el.querySelector('#lbOnView').addEventListener('change', loadBoard2);
    el.querySelector('#lbOnCls').addEventListener('change', loadBoard2);
    loadPending(Boolean(opts.forceRefresh));
    loadBoard2();
  }

  async function openEvaluateModal(attemptId, onDone) {
    openModal('Evaluate Attempt — ' + attemptId, loading('Loading student submission & answer sheet...'), {
      titleHtml: svgIco('edit', 'gpn-svg-ico-sm') + '<span>Evaluate — ' + esc(attemptId) + '</span>',
      size: 'lg'
    });
    const r = await GPN.api('online.eval.get', { attemptId });
    const body = document.getElementById('gpnModalBody');
    if (!body) return;
    if (!r.ok) { body.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }

    const d = r.data || {};
    const maxMarks = Number(d.maxMarks || 20);
    const autoMarks = Number(d.autoMarks || 0);
    const questions = Array.isArray(d.questions) ? d.questions : [];
    const answers = Array.isArray(d.answers) ? d.answers : [];
    const ansByQ = {};
    answers.forEach((a) => { ansByQ[Number(a.question_no)] = a; });

    const unfairCnt = Number(d.unfairMeansCount || 0);
    const unfairRep = Boolean(d.unfairMeansReported);
    const unfairLog = Array.isArray(d.unfairMeansLog) ? d.unfairMeansLog : [];

    const manualQs = questions.filter((q) => !['MCQ', 'CHECKBOX', 'TF', 'ONE_WORD'].includes(String(q.type || '').toUpperCase()));
    const pdfUrl = d.hasAnswerPdf && GPN.examApi ? GPN.examApi.downloadUrl(attemptId) : '';

    let hasCheckedPdf = Boolean(d.hasCheckedPdf);
    let checkedFileName = d.checkedFileName || '';
    let checkedFileSize = Number(d.checkedFileSize || 0);

    body.innerHTML =
      (unfairCnt > 0
        ? '<div class="gpn-exam-warn-bar ' + (unfairRep ? 'is-reported' : '') + '">' +
            svgIco('alert', 'gpn-svg-ico-xs') + ' ' +
            (unfairRep
              ? '<strong>UNFAIR MEANS REPORTED:</strong> Student left the exam screen <strong>' + unfairCnt + ' times</strong> (exceeded 3 warnings).'
              : '<strong>Proctor Notice:</strong> Student left the exam screen ' + unfairCnt + ' time(s).') +
            (unfairLog.length
              ? '<details style="margin-top:6px"><summary style="cursor:pointer;font-size:0.78rem">View switch timestamps</summary>' +
                  '<div style="font-size:0.76rem;margin-top:4px">' + unfairLog.map((x) => '#' + x.count + ' ' + esc(x.type) + ' at ' + esc(x.atIst)).join(' &middot; ') + '</div></details>'
              : '') +
          '</div>'
        : '') +

      '<div class="gpn-act-summary gpn-mb">' +
        '<div class="gpn-between" style="flex-wrap:wrap;gap:8px">' +
          '<div>' +
            '<div style="font-weight:800;color:#FFF">' + esc(d.testTitle || d.testId) + '</div>' +
            '<div class="gpn-muted" style="font-size:0.8rem">Student: <strong>' + esc(d.studentName) + '</strong> (' + esc(d.studentId) + ') &middot; Max Marks: <strong>' + esc(maxMarks) + '</strong>' +
              (autoMarks > 0 ? ' &middot; Objective Auto-Score: <strong class="gpn-txt-ok">' + esc(autoMarks) + '</strong>' : '') +
            '</div>' +
          '</div>' +
          (pdfUrl
            ? '<a class="gpn-btn gpn-btn-primary gpn-btn-sm" href="' + esc(pdfUrl) + '" target="_blank" rel="noopener noreferrer">' + svgIco('file', 'gpn-svg-ico-xs') + '<span>Open Student Answer PDF (' + fmtMb(d.answerFileSize) + ')</span></a>'
            : '') +
        '</div>' +
      '</div>' +

      (manualQs.length
        ? manualQs.map((q) => {
            const ans = ansByQ[Number(q.qNo)] || {};
            const qFileUrl = (ans.storage_key && GPN.examApi) ? GPN.examApi.downloadUrl(attemptId, q.qNo) : '';
            const curMk = (ans.marks_awarded !== null && ans.marks_awarded !== undefined) ? ans.marks_awarded : '';
            return (
              '<div class="gpn-card gpn-mb" style="padding:12px" data-ev-qno="' + esc(q.qNo) + '" data-ev-qmax="' + esc(q.marks) + '">' +
                '<div class="gpn-between">' +
                  '<strong>Q' + esc(q.qNo) + ': ' + esc(q.text) + '</strong>' +
                  '<span class="gpn-txt-gold" style="font-size:0.8rem;font-weight:700">Max ' + esc(q.marks) + '</span>' +
                '</div>' +
                (ans.response_text
                  ? '<div style="background:rgba(4,12,25,0.72);border:1px solid rgba(56,189,248,0.18);padding:9px;border-radius:4px;margin:7px 0;font-size:0.86rem;white-space:pre-wrap">' + esc(ans.response_text) + '</div>'
                  : '<div class="gpn-muted" style="font-size:0.8rem;margin:6px 0">No typed text submitted.</div>') +
                (qFileUrl
                  ? '<div class="gpn-mb"><a class="gpn-btn gpn-btn-xs" href="' + esc(qFileUrl) + '" target="_blank" rel="noopener noreferrer">' + svgIco('file', 'gpn-svg-ico-xs') + '<span>View Uploaded Sheet (' + esc(ans.file_name || 'File') + ')</span></a></div>'
                  : '') +
                '<div class="gpn-form-row">' +
                  '<div class="gpn-field">' +
                    '<label>Marks Awarded (0–' + esc(q.marks) + ')</label>' +
                    '<input class="gpn-input evQMarks" type="number" step="0.5" min="0" max="' + esc(q.marks) + '" value="' + esc(curMk) + '" placeholder="0">' +
                    '<div class="gpn-field-err evQErr gpn-hidden"></div>' +
                  '</div>' +
                  '<div class="gpn-field"><label>Question Remark</label><input class="gpn-input evQNote" value="' + esc(ans.evaluator_note || '') + '" placeholder="Optional note"></div>' +
                '</div>' +
              '</div>'
            );
          }).join('')
        : '<div class="gpn-field gpn-mb">' +
            '<label>Total Marks Awarded (0–' + esc(maxMarks) + '; 0 allowed) *</label>' +
            '<input class="gpn-input" type="number" step="0.5" min="0" max="' + esc(maxMarks) + '" id="evDirectTotal" value="' + esc(d.finalMarks !== null && d.finalMarks !== undefined ? d.finalMarks : autoMarks) + '">' +
            '<div class="gpn-field-err gpn-hidden" id="evDirectErr"></div>' +
          '</div>') +

      /* Optional Checked / Annotated Answer Sheet PDF Uploader */
      '<div class="gpn-card gpn-mb" style="padding:12px">' +
        '<div class="gpn-between gpn-mb-xs">' +
          '<strong style="color:var(--gpn-cyan-bright)">' + svgIco('upload', 'gpn-svg-ico-xs') + ' Optional: Upload Checked / Annotated Answer Sheet PDF</strong>' +
          '<span class="gpn-muted gpn-text-xs">PDF / JPG / PNG · Max 10 MB</span>' +
        '</div>' +
        '<p class="gpn-muted gpn-text-xs gpn-mt-0 gpn-mb-sm">Returned securely to the Student &amp; Parent inside the Published Result Breakdown modal.</p>' +
        '<div id="evCheckedStatus" class="gpn-mb-sm"></div>' +
        '<div class="gpn-flex gpn-gap-sm" style="align-items:center;flex-wrap:wrap">' +
          '<input type="file" class="gpn-input" id="evCheckedFile" accept="application/pdf,image/jpeg,image/png" style="flex:1 1 220px">' +
          '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs" id="btnEvUploadChecked">' + svgIco('upload', 'gpn-svg-ico-xs') + '<span>Upload Checked Copy</span></button>' +
        '</div>' +
      '</div>' +

      '<div class="gpn-field gpn-mb">' +
        '<label>Overall Teacher Remark</label>' +
        '<input class="gpn-input" id="evOverallRem" value="' + esc(d.remarks || '') + '" placeholder="e.g. Well structured steps, revise Q4 diagram">' +
      '</div>' +

      '<div class="gpn-alert gpn-alert-err gpn-hidden" id="evValidationBanner"></div>' +

      '<div class="gpn-alert gpn-between" id="evLiveTotalBar">' +
        '<span>Final Score Preview (will be shown to student after publishing):</span>' +
        '<strong style="font-size:1.05rem;color:var(--gpn-gold)" id="evLiveTotalTxt">0 / ' + esc(maxMarks) + '</strong>' +
      '</div>' +

      '<div class="gpn-flex">' +
        '<button type="button" class="gpn-btn" id="btnSubEvalDraft">' + svgIco('check', 'gpn-svg-ico-xs') + '<span>Save Without Publishing</span></button>' +
        '<button type="button" class="gpn-btn gpn-btn-ok" id="btnSubAndPub">' + svgIco('send', 'gpn-svg-ico-xs') + '<span>Submit &amp; Publish Final Score</span></button>' +
      '</div>';

    function paintCheckedStatus() {
      const box = body.querySelector('#evCheckedStatus');
      if (!box) return;
      if (!hasCheckedPdf) {
        box.innerHTML = '<div class="gpn-muted gpn-text-xs">No checked answer sheet attached yet.</div>';
        return;
      }
      box.innerHTML =
        '<div class="gpn-alert gpn-alert-ok gpn-between gpn-mb-0">' +
          '<span><strong>Attached:</strong> ' + esc(checkedFileName || 'checked-sheet.pdf') + (checkedFileSize ? ' (' + fmtMb(checkedFileSize) + ')' : '') + '</span>' +
          '<div class="gpn-flex gpn-gap-sm">' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs" id="btnEvViewChecked">View</button>' +
            '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs" id="btnEvDelChecked">Remove</button>' +
          '</div>' +
        '</div>';

      const vBtn = box.querySelector('#btnEvViewChecked');
      if (vBtn) {
        vBtn.addEventListener('click', async () => {
          vBtn.disabled = true;
          const pr = await GPN.api('online.results.getCheckedPdf', { attemptId });
          vBtn.disabled = false;
          if (!pr || !pr.ok || !pr.data) { toast((pr && pr.error) || 'Could not load checked PDF.', 'err'); return; }
          openBase64Blob(pr.data);
        });
      }
      const dBtn = box.querySelector('#btnEvDelChecked');
      if (dBtn) {
        dBtn.addEventListener('click', async () => {
          dBtn.disabled = true;
          const dr = await GPN.api('online.eval.deleteCheckedPdf', { attemptId });
          dBtn.disabled = false;
          if (dr && dr.ok) {
            hasCheckedPdf = false;
            checkedFileName = '';
            checkedFileSize = 0;
            toast('Checked answer sheet removed.', 'ok');
            paintCheckedStatus();
          } else {
            toast((dr && dr.error) || 'Remove failed.', 'err');
          }
        });
      }
    }
    paintCheckedStatus();

    const upCheckedBtn = body.querySelector('#btnEvUploadChecked');
    if (upCheckedBtn) {
      upCheckedBtn.addEventListener('click', async () => {
        const fileInp = body.querySelector('#evCheckedFile');
        const file = fileInp && fileInp.files && fileInp.files[0];
        if (!file) { toast('Choose a PDF, JPG, or PNG file first.', 'warn'); return; }
        if (file.size > 10 * 1024 * 1024) { toast('Checked sheet exceeds 10 MB limit.', 'err'); return; }
        upCheckedBtn.disabled = true;
        try {
          const b64 = await readFileAsBase64(file);
          const ur = await GPN.api('online.eval.uploadCheckedPdf', {
            attemptId,
            fileName: file.name,
            contentBase64: b64
          });
          if (ur && ur.ok && ur.data) {
            hasCheckedPdf = true;
            checkedFileName = ur.data.checkedFileName || file.name;
            checkedFileSize = ur.data.checkedFileSize || file.size;
            fileInp.value = '';
            toast('Checked answer sheet uploaded!', 'ok');
            paintCheckedStatus();
          } else {
            toast((ur && ur.error) || 'Upload failed.', 'err');
          }
        } catch (err) {
          toast((err && err.message) || 'Could not upload checked file.', 'err');
        } finally {
          upCheckedBtn.disabled = false;
        }
      });
    }

    function validateAndCalcLiveTotal() {
      const errors = [];
      let rawTotal = autoMarks;

      if (manualQs.length) {
        body.querySelectorAll('[data-ev-qno]').forEach((card) => {
          const qNo = Number(card.dataset.evQno);
          const qMax = Number(card.dataset.evQmax || 0);
          const inp = card.querySelector('.evQMarks');
          const errEl = card.querySelector('.evQErr');
          const valStr = String(inp.value || '').trim();
          const num = valStr === '' ? 0 : Number(valStr);
          let qBad = '';
          if (valStr !== '' && (isNaN(num) || num < 0)) {
            qBad = 'Q' + qNo + ': Marks cannot be negative.';
          } else if (qMax > 0 && num > qMax) {
            qBad = 'Q' + qNo + ': Entered ' + num + ' exceeds Max ' + qMax + '!';
          }
          inp.classList.toggle('is-invalid', Boolean(qBad));
          if (errEl) {
            errEl.textContent = qBad;
            errEl.classList.toggle('gpn-hidden', !qBad);
          }
          if (qBad) errors.push(qBad);
          if (!isNaN(num) && num > 0) rawTotal += num;
        });
      } else {
        const dirEl = body.querySelector('#evDirectTotal');
        const dirErr = body.querySelector('#evDirectErr');
        const valStr = String((dirEl && dirEl.value) || '').trim();
        const num = valStr === '' ? 0 : Number(valStr);
        let dBad = '';
        if (valStr !== '' && (isNaN(num) || num < 0)) {
          dBad = 'Total marks must be 0 or higher.';
        } else if (num > maxMarks) {
          dBad = 'Entered ' + num + ' exceeds test Max Marks (' + maxMarks + ')!';
        }
        if (dirEl) dirEl.classList.toggle('is-invalid', Boolean(dBad));
        if (dirErr) {
          dirErr.textContent = dBad;
          dirErr.classList.toggle('gpn-hidden', !dBad);
        }
        if (dBad) errors.push(dBad);
        rawTotal = isNaN(num) ? 0 : num;
      }

      rawTotal = Math.round(rawTotal * 100) / 100;
      if (rawTotal > maxMarks && !errors.some((e) => e.indexOf('Max Marks') >= 0)) {
        errors.push('Combined score (' + rawTotal + ') exceeds test Max Marks (' + maxMarks + ')!');
      }

      const banner = body.querySelector('#evValidationBanner');
      if (banner) {
        banner.classList.toggle('gpn-hidden', !errors.length);
        banner.innerHTML = errors.length ? ('<strong>Over-Max Validation Error:</strong> ' + esc(errors[0])) : '';
      }

      const draftBtn = body.querySelector('#btnSubEvalDraft');
      const pubBtn = body.querySelector('#btnSubAndPub');
      if (draftBtn) draftBtn.disabled = errors.length > 0;
      if (pubBtn) pubBtn.disabled = errors.length > 0;

      const pct = maxMarks > 0 ? Math.round((rawTotal / maxMarks) * 1000) / 10 : 0;
      const txtEl = body.querySelector('#evLiveTotalTxt');
      if (txtEl) {
        txtEl.textContent = rawTotal + ' / ' + maxMarks + ' (' + pct + '%)';
        txtEl.style.color = errors.length ? '#F87171' : 'var(--gpn-gold)';
      }
      return { valid: errors.length === 0, total: rawTotal, errors };
    }

    body.querySelectorAll('.evQMarks, #evDirectTotal').forEach((inp) => {
      inp.addEventListener('input', validateAndCalcLiveTotal);
    });
    validateAndCalcLiveTotal();

    async function submitEvaluation(publishFlag) {
      const check = validateAndCalcLiveTotal();
      if (!check.valid) {
        toast(check.errors[0] || 'Fix over-max marks before submitting.', 'err');
        return;
      }

      const payload = {
        attemptId,
        maxMarks,
        remarks: (body.querySelector('#evOverallRem') && body.querySelector('#evOverallRem').value.trim()) || '',
        publish: publishFlag
      };
      if (manualQs.length) {
        const questionMarks = [];
        body.querySelectorAll('[data-ev-qno]').forEach((card) => {
          const raw = card.querySelector('.evQMarks').value;
          questionMarks.push({
            questionNo: Number(card.dataset.evQno),
            marks: raw === '' ? 0 : Number(raw),
            note: card.querySelector('.evQNote').value.trim()
          });
        });
        payload.questionMarks = questionMarks;
      } else {
        const raw = body.querySelector('#evDirectTotal').value;
        payload.marksObtained = raw === '' ? 0 : Number(raw);
      }

      const sr = await GPN.api('online.eval.submit', payload);
      if (!sr.ok) { toast(sr.error || 'Could not save evaluation.', 'err'); return; }
      toast(
        (publishFlag ? 'Final Score Published: ' : 'Evaluation Saved: ') + sr.data.finalMarks + '/' + sr.data.maxMarks + ' (' + sr.data.percentage + '%)',
        'ok'
      );
      closeModal(true);
      if (onDone) onDone();
    }

    body.querySelector('#btnSubEvalDraft').addEventListener('click', () => submitEvaluation(false));
    body.querySelector('#btnSubAndPub').addEventListener('click', () => submitEvaluation(true));
  }

  /* ==========================================================================
   * TAB 3: PROGRAMMES, CLASS-MATCHED ENROL & DUAL-WINDOW EXAM SCHEDULE
   * ========================================================================== */
  async function renderProgrammesAndWindowsTab(el, isAdmin, opts) {
    opts = opts || {};
    const cached = !opts.forceRefresh ? getCached('prog') : null;

    function paint(data) {
      const progs = data.progs || [];
      const enrols = data.enrols || [];
      const windows = data.windows || [];
      const tests = data.tests || [];
      const students = data.students || [];

      el.innerHTML =
        '<div class="gpn-card gpn-mb">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + svgIco('layers') + '<span>Online Programmes (' + progs.length + ')</span></h3>' +
            '<div class="gpn-flex">' +
              '<button type="button" class="gpn-btn gpn-btn-sm" id="btnRefProg">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Refresh</span></button>' +
              (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnNewEnr">' + svgIco('users', 'gpn-svg-ico-xs') + '<span>Enrol Online Student</span></button>' : '') +
              (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm" id="btnNewProg">' + svgIco('plus', 'gpn-svg-ico-xs') + '<span>Add Programme</span></button>' : '') +
            '</div>' +
          '</div>' +

          (progs.length
            ? '<div class="gpn-row-list">' +
                progs.map((p) => {
                  const isPrepaid = String(p.Billing_Type || '').toUpperCase() === 'PREPAID_BUNDLE';
                  return (
                    '<div class="gpn-row ' + (isPrepaid ? 'is-ok' : 'is-cyan') + '">' +
                      '<div class="gpn-row-main">' +
                        '<div class="gpn-row-body">' +
                          '<div class="gpn-row-head">' +
                            '<span class="gpn-row-id">' + esc(p.Programme_ID) + '</span>' +
                            '<span class="gpn-row-title">' + esc(p.Name) + '</span>' +
                            '<span class="' + (isPrepaid ? 'gpn-txt-ok' : 'gpn-txt-info') + '" style="font-size:0.76rem;font-weight:700">' + esc(humanLabel(p.Billing_Type || 'PAY_PER_TEST')) + '</span>' +
                            statusBadge(p.Status) +
                          '</div>' +
                          '<div class="gpn-row-meta">' +
                            '<span>' + esc(p.Class) + '</span><span class="gpn-row-dot">&middot;</span>' +
                            (p.Subject ? '<span>' + esc(p.Subject) + '</span><span class="gpn-row-dot">&middot;</span>' : '') +
                            '<span>' + esc(p.Num_Weeks || 12) + ' wks (' + esc(p.Tests_Per_Week || 1) + '/wk)</span><span class="gpn-row-dot">&middot;</span>' +
                            (isPrepaid ? ('<span>Bundle: <strong>' + formatINR(p.Price || 0) + '</strong></span>') : '<span>Billed per test</span>') +
                            '<span class="gpn-row-dot">&middot;</span>' +
                            '<span>Enrolled: <strong>' + esc(p.Enrolled_Count || 0) + '</strong></span>' +
                          '</div>' +
                        '</div>' +
                        (isAdmin
                          ? '<div class="gpn-row-right">' +
                              '<button type="button" class="gpn-btn gpn-btn-xs btnEdProg" data-id="' + esc(p.Programme_ID) + '">Edit</button>' +
                              '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnDelProg" data-id="' + esc(p.Programme_ID) + '">' + svgIco('trash', 'gpn-svg-ico-xs') + '</button>' +
                            '</div>'
                          : '') +
                      '</div>' +
                    '</div>'
                  );
                }).join('') +
              '</div>'
            : empty('No online programmes created yet.')) +

          (enrols.length
            ? '<details class="gpn-mt"><summary style="cursor:pointer;font-weight:700;color:var(--gpn-cyan-bright)">Active Student Enrolments (' + enrols.length + ')</summary>' +
                '<div class="gpn-row-list gpn-mt-sm">' +
                  enrols.slice(0, 100).map((en) =>
                    '<div class="gpn-row is-cyan">' +
                      '<div class="gpn-row-main">' +
                        '<div class="gpn-row-body">' +
                          '<div class="gpn-row-head"><span class="gpn-row-id">' + esc(en.Student_ID) + '</span><span class="gpn-row-title">' + esc(en.Student_Name || en.Student_ID) + '</span></div>' +
                          '<div class="gpn-row-meta"><span>' + esc(en.Programme_Name || en.Programme_ID) + '</span><span class="gpn-row-dot">&middot;</span><span>Enrolled ' + esc(en.Start_Date) + '</span></div>' +
                        '</div>' +
                        (isAdmin ? '<div class="gpn-row-right"><button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnRemEnr" data-id="' + esc(en.Enrolment_ID) + '">Remove</button></div>' : '') +
                      '</div>' +
                    '</div>'
                  ).join('') +
                '</div></details>'
            : '') +
        '</div>' +

        '<div class="gpn-card">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + svgIco('calendar') + '<span>Dual-Window Exam Schedule (' + windows.length + ')</span></h3>' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnNewWin">' + svgIco('plus', 'gpn-svg-ico-xs') + '<span>Schedule Window</span></button>' +
          '</div>' +
          (windows.length
            ? '<div class="gpn-row-list">' +
                windows.map((w) =>
                  '<div class="gpn-row is-cyan is-clickable onWinRow" data-id="' + esc(w.Window_ID) + '">' +
                    '<div class="gpn-row-main">' +
                      '<div class="gpn-row-body">' +
                        '<div class="gpn-row-head">' +
                          '<span class="gpn-row-id">' + esc(w.Window_ID) + '</span>' +
                          '<span class="gpn-row-title">' + esc(w.Title) + '</span>' +
                          statusBadge(w.Status) +
                        '</div>' +
                        '<div class="gpn-row-meta">' +
                          '<span>' + esc(w.Date) + ' (' + esc(w.Start_Time) + ' – ' + esc(w.End_Time) + ' IST)</span><span class="gpn-row-dot">&middot;</span>' +
                          '<span>Gap: ' + esc(w.Gap_Hours || 3) + 'h</span><span class="gpn-row-dot">&middot;</span>' +
                          '<span>Test: ' + esc(w.Test_ID) + '</span>' +
                          (w.Programme_ID ? '<span class="gpn-row-dot">&middot;</span><span>Prog: ' + esc(w.Programme_ID) + '</span>' : '') +
                          (w.Student_ID ? '<span class="gpn-row-dot">&middot;</span><span>Student(s): ' + esc(w.Student_ID) + '</span>' : '') +
                        '</div>' +
                      '</div>' +
                      '<div class="gpn-row-right">' +
                        '<button type="button" class="gpn-btn gpn-btn-xs btnWinAct" data-id="' + esc(w.Window_ID) + '">Manage</button>' +
                      '</div>' +
                    '</div>' +
                  '</div>'
                ).join('') +
              '</div>'
            : empty('No dual-window exam schedules added yet.')) +
        '</div>';

      const reload = () => {
        invalidateCache(['prog', 'tests']);
        renderProgrammesAndWindowsTab(el, isAdmin, { forceRefresh: true, tok: opts.tok, getToken: opts.getToken });
      };

      el.querySelector('#btnRefProg').addEventListener('click', reload);

      if (isAdmin) {
        el.querySelector('#btnNewProg').addEventListener('click', () => openProgModal(null, reload));
        el.querySelectorAll('.btnEdProg').forEach((b) => {
          b.addEventListener('click', () => {
            const p = progs.find((x) => x.Programme_ID === b.dataset.id);
            if (p) openProgModal(p, reload);
          });
        });
        el.querySelectorAll('.btnDelProg').forEach((b) => {
          b.addEventListener('click', async () => {
            const ok = await confirmDialog('Delete Programme ' + b.dataset.id + '?', 'Deletes programme, linked enrolments, and scheduled exam windows.', { requireText: 'DELETE', danger: true });
            if (!ok) return;
            const r = await GPN.api('online.programmes.delete', { programmeId: b.dataset.id });
            if (r.ok) { toast('Programme deleted.', 'ok'); reload(); }
            else toast(r.error || 'Delete failed.', 'err');
          });
        });

        /* Strict Class-Matching Guard on Enrol Online Student */
        el.querySelector('#btnNewEnr').addEventListener('click', () => {
          if (!progs.length) { toast('Create an online programme first.', 'warn'); return; }
          if (!students.length) { toast('No active Online or Both students available yet.', 'warn'); return; }

          openModal('Enrol Online Student in Programme',
            '<form id="frmEnr">' +
              '<div class="gpn-field"><label>Programme *</label><select class="gpn-select" id="enProg" required>' +
                progs.map((p) => '<option value="' + esc(p.Programme_ID) + '">' + esc(p.Programme_ID) + ' — ' + esc(p.Name) + ' (' + esc(p.Class || 'All Classes') + ' · ' + esc(humanLabel(p.Billing_Type)) + ')</option>').join('') +
              '</select></div>' +
              '<div class="gpn-field gpn-mt-sm">' +
                '<label>Class-Matched Online-Eligible Student *</label>' +
                '<select class="gpn-select" id="enStu" required></select>' +
                '<div id="enClassHint" class="gpn-muted gpn-text-xs gpn-mt-xs"></div>' +
              '</div>' +
              '<button type="submit" class="gpn-btn gpn-btn-primary gpn-mt" id="btnDoEnrol">Enrol Student</button>' +
            '</form>',
            { titleHtml: svgIco('users', 'gpn-svg-ico-sm') + '<span>Enrol Online Student</span>', size: 'sm', centeredZoom: true }
          );

          const progSel = document.getElementById('enProg');
          const stuSel = document.getElementById('enStu');
          const hintEl = document.getElementById('enClassHint');
          const subBtn = document.getElementById('btnDoEnrol');

          function syncEnrolStudents() {
            const p = progs.find((x) => x.Programme_ID === progSel.value);
            const pCls = p ? (p.Class || '') : '';
            const eligible = students.filter((s) => classMatches(stuClass(s), pCls));
            if (!eligible.length) {
              stuSel.innerHTML = '<option value="">No Online/Both students in ' + esc(pCls || 'this class') + '</option>';
              hintEl.textContent = 'Strict class-matching guard: only ' + (pCls || 'matching') + ' Online/Both students can be enrolled in this programme.';
              subBtn.disabled = true;
            } else {
              stuSel.innerHTML = eligible.map((s) => '<option value="' + esc(stuId(s)) + '">' + esc(stuId(s)) + ' — ' + esc(stuName(s)) + ' (' + esc(stuClass(s)) + ' · ' + esc(humanLabel(s.Mode || s.mode)) + ')</option>').join('');
              hintEl.textContent = eligible.length + ' class-matched student(s) eligible for ' + (pCls || 'All Classes') + '.';
              subBtn.disabled = false;
            }
          }

          progSel.addEventListener('change', syncEnrolStudents);
          syncEnrolStudents();

          document.getElementById('frmEnr').addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!stuSel.value) { toast('No class-matched student available for this programme.', 'warn'); return; }
            subBtn.disabled = true;
            const r = await GPN.api('online.enrolments.enrol', {
              Student_ID: stuSel.value,
              Programme_ID: progSel.value
            });
            subBtn.disabled = false;
            if (r.ok) { closeModal(true); toast(r.data && r.data.alreadyEnrolled ? 'Already enrolled.' : 'Student enrolled cleanly!', 'ok'); reload(); }
            else toast(r.error || 'Enrolment failed.', 'err');
          });
        });

        el.querySelectorAll('.btnRemEnr').forEach((b) => {
          b.addEventListener('click', async () => {
            const r = await GPN.api('online.enrolments.remove', { enrolmentId: b.dataset.id });
            if (r.ok) { toast('Enrolment removed.', 'ok'); reload(); }
            else toast(r.error || 'Failed.', 'err');
          });
        });
      }

      el.querySelector('#btnNewWin').addEventListener('click', () => {
        if (!tests.length) { toast('Create an online test first.', 'warn'); return; }
        openWindowModal(null, tests, progs, students, reload);
      });

      const openWinPopup = (wid) => {
        const w = windows.find((x) => x.Window_ID === wid);
        if (!w) return;
        openModal('Manage Exam Window — ' + w.Window_ID,
          '<div class="gpn-act-summary gpn-mb">' +
            '<div style="font-weight:800;color:#FFF">' + esc(w.Title) + '</div>' +
            '<div class="gpn-muted" style="font-size:0.8rem;margin-top:3px">' + esc(w.Date) + ' &middot; ' + esc(w.Start_Time) + ' – ' + esc(w.End_Time) + ' IST &middot; Gap ' + esc(w.Gap_Hours || 3) + 'h</div>' +
            (w.Student_ID ? '<div class="gpn-muted" style="font-size:0.78rem">Target Student(s): ' + esc(w.Student_ID) + '</div>' : '') +
            (w.Submission_End ? '<div class="gpn-muted" style="font-size:0.76rem">Closes: ' + esc(w.Submission_End) + '</div>' : '') +
          '</div>' +
          '<div class="gpn-act-grid">' +
            '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="waEdit">' + svgIco('edit', 'gpn-svg-ico-xs') + '<span>Edit Window</span></button>' +
            '<button type="button" class="gpn-btn gpn-btn-sm" id="waMail">' + svgIco('mail', 'gpn-svg-ico-xs') + '<span>Send Email</span></button>' +
            '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-sm" id="waSend">' + svgIco('send', 'gpn-svg-ico-xs') + '<span>WhatsApp Alert</span></button>' +
            '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-sm" id="waDel">' + svgIco('trash', 'gpn-svg-ico-xs') + '<span>Delete</span></button>' +
          '</div>',
          { titleHtml: svgIco('calendar', 'gpn-svg-ico-sm') + '<span>' + esc(w.Window_ID) + ' Actions</span>', size: 'sm', centeredZoom: true }
        );
        document.getElementById('waEdit').addEventListener('click', () => { closeModal(true); openWindowModal(w, tests, progs, students, reload); });
        document.getElementById('waMail').addEventListener('click', async () => {
          const btn = document.getElementById('waMail');
          btn.disabled = true;
          const r = await GPN.api('online.windows.notify', { windowId: w.Window_ID, channel: 'EMAIL' });
          btn.disabled = false;
          if (r.ok) { closeModal(true); toast('Emailed ' + (r.data.sent ?? r.data.totalTargets) + ' of ' + r.data.totalTargets + ' student(s).', 'ok'); }
          else toast(r.error || 'Email dispatch failed.', 'err');
        });
        document.getElementById('waSend').addEventListener('click', async () => {
          const btn = document.getElementById('waSend');
          btn.disabled = true;
          const r = await GPN.api('online.windows.notify', { windowId: w.Window_ID, channel: 'WHATSAPP' });
          btn.disabled = false;
          if (r.ok) {
            closeModal(true);
            toast(r.data.status === 'DRY_RUN_SUPPRESSED' ? 'Dry-run suppressed (Launch Kill-Switch is OFF).' : 'WhatsApp alert dispatched to ' + r.data.totalTargets + ' student(s).', 'ok');
          } else toast(r.error || 'WhatsApp dispatch failed.', 'err');
        });
        document.getElementById('waDel').addEventListener('click', async () => {
          closeModal(true);
          const ok = await confirmDialog('Delete Exam Window?', 'Cancel and remove window ' + w.Window_ID + '?', { danger: true });
          if (!ok) return;
          const r = await GPN.api('online.windows.delete', { windowId: w.Window_ID });
          if (r.ok) { toast('Exam window deleted.', 'ok'); reload(); }
          else toast(r.error || 'Delete failed.', 'err');
        });
      };

      el.querySelectorAll('.onWinRow').forEach((row) => {
        row.addEventListener('click', (e) => {
          if (e.target.closest('button')) return;
          openWinPopup(row.dataset.id);
        });
      });
      el.querySelectorAll('.btnWinAct').forEach((b) => b.addEventListener('click', () => openWinPopup(b.dataset.id)));
    }

    if (cached) paint(cached);
    else el.innerHTML = skeletonRows(4);

    const [pRes, eRes, wRes, tRes, sRes] = await Promise.all([
      GPN.api('online.programmes.list'),
      GPN.api('online.enrolments.list'),
      GPN.api('online.windows.list', {}),
      GPN.api('online.tests.list'),
      GPN.api('online.students.list', {})
    ]);
    if (opts.getToken && opts.tok !== opts.getToken()) return;

    const fresh = {
      progs: (pRes.ok && pRes.data && pRes.data.programmes) || [],
      enrols: (eRes.ok && eRes.data && eRes.data.enrolments) || [],
      windows: (wRes.ok && wRes.data && wRes.data.windows) || [],
      tests: (tRes.ok && tRes.data && tRes.data.tests) || [],
      students: (sRes.ok && sRes.data && sRes.data.students) || []
    };
    setCached('prog', fresh);
    paint(fresh);
  }

  function openProgModal(prog, onSaved) {
    const isEdit = Boolean(prog);
    const p = prog || {};
    const curBill = String(p.Billing_Type || 'PAY_PER_TEST').toUpperCase();

    openModal(isEdit ? 'Edit Programme — ' + p.Programme_ID : 'Create Online Programme',
      '<form id="frmProg">' +
        '<div class="gpn-field"><label>Programme Name *</label><input class="gpn-input" id="pgName" value="' + esc(p.Name || '') + '" required placeholder="e.g. Class 10 Board Series"></div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Class *</label><select class="gpn-select" id="pgCls">' + classOptionsHtml(p.Class || 'Class 10') + '</select></div>' +
          '<div class="gpn-field"><label>Subject</label><input class="gpn-input" id="pgSub" value="' + esc(p.Subject || '') + '" placeholder="e.g. Mathematics &amp; Science"></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Billing Type *</label><select class="gpn-select" id="pgBill">' +
            '<option value="PAY_PER_TEST"' + (curBill === 'PAY_PER_TEST' ? ' selected' : '') + '>Pay Per Test (Wallet per test)</option>' +
            '<option value="PREPAID_BUNDLE"' + (curBill === 'PREPAID_BUNDLE' ? ' selected' : '') + '>Prepaid Bundle (₹0 per test)</option>' +
          '</select></div>' +
          '<div class="gpn-field" id="pgPriceWrap"><label>Prepaid Bundle Price (INR)</label><input class="gpn-input" type="number" min="0" id="pgPrice" value="' + esc(curBill === 'PREPAID_BUNDLE' ? (p.Price || 0) : 0) + '"></div>' +
        '</div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Weeks</label><input class="gpn-input" type="number" min="1" id="pgWks" value="' + esc(p.Num_Weeks || 12) + '"></div>' +
          '<div class="gpn-field"><label>Tests / Week</label><input class="gpn-input" type="number" min="1" id="pgTpw" value="' + esc(p.Tests_Per_Week || 1) + '"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Description</label><textarea class="gpn-textarea" id="pgDesc" rows="2">' + esc(p.Description || '') + '</textarea></div>' +
        '<button type="submit" class="gpn-btn gpn-btn-primary gpn-mt">Save Programme</button>' +
      '</form>',
      { titleHtml: svgIco('layers', 'gpn-svg-ico-sm') + '<span>' + (isEdit ? 'Edit Programme — ' + esc(p.Programme_ID) : 'Create Online Programme') + '</span>', size: 'sm', centeredZoom: true }
    );

    const billSel = document.getElementById('pgBill');
    const priceWrap = document.getElementById('pgPriceWrap');
    const priceInp = document.getElementById('pgPrice');
    function syncBundleField() {
      const isPrepaid = billSel.value === 'PREPAID_BUNDLE';
      priceWrap.classList.toggle('gpn-hidden', !isPrepaid);
      if (!isPrepaid) priceInp.value = 0;
    }
    billSel.addEventListener('change', syncBundleField);
    syncBundleField();

    document.getElementById('frmProg').addEventListener('submit', async (e) => {
      e.preventDefault();
      const bt = billSel.value;
      const data = {
        Name: document.getElementById('pgName').value.trim(),
        Class: document.getElementById('pgCls').value,
        Subject: document.getElementById('pgSub').value.trim(),
        Billing_Type: bt,
        Price: bt === 'PREPAID_BUNDLE' ? Number(priceInp.value || 0) : 0,
        Num_Weeks: Number(document.getElementById('pgWks').value || 12),
        Tests_Per_Week: Number(document.getElementById('pgTpw').value || 1),
        Description: document.getElementById('pgDesc').value.trim()
      };
      const r = isEdit
        ? await GPN.api('online.programmes.update', { programmeId: p.Programme_ID, patch: data })
        : await GPN.api('online.programmes.create', data);
      if (r.ok) { closeModal(true); toast('Programme saved.', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Save failed.', 'err');
    });
  }

  /* Schedule Window Modal: native <input type="time">, CSV Student IDs + class checklist, DRAFT warning + Activate Now */
  function openWindowModal(win, tests, progs, students, onSaved) {
    const isEdit = Boolean(win);
    const w = win || {};
    const allOnlineStudents = Array.isArray(students) ? students : [];

    openModal(isEdit ? 'Edit Exam Window — ' + w.Window_ID : 'Schedule Dual-Window Exam',
      '<form id="frmWin">' +
        '<div class="gpn-field"><label>Online Test *</label><select class="gpn-select" id="wnTest" required>' +
          tests.map((t) => '<option value="' + esc(t.Test_ID) + '"' + (w.Test_ID === t.Test_ID ? ' selected' : '') + '>' + esc(t.Test_ID) + ' — ' + esc(t.Title) + ' (' + esc(t.Class || 'All') + ' · ' + esc(String(t.Status || 'DRAFT').toUpperCase()) + ')</option>').join('') +
        '</select></div>' +

        '<div id="wnDraftWarn" class="gpn-alert gpn-alert-warn gpn-mt-sm gpn-hidden">' +
          '<div><strong>Draft Test Warning:</strong> This test is currently in <strong>DRAFT</strong> status and hidden from students.</div>' +
          '<label class="gpn-flex gpn-mt-xs" style="cursor:pointer;font-size:0.84rem"><input type="checkbox" id="wnActivateNow" checked> <strong>Activate Test Now</strong> (set status to AVAILABLE when saving window)</label>' +
        '</div>' +

        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Programme Scope (Optional)</label><select class="gpn-select" id="wnProg"><option value="">-- Match Test Programme --</option>' +
            progs.map((p) => '<option value="' + esc(p.Programme_ID) + '"' + (w.Programme_ID === p.Programme_ID ? ' selected' : '') + '>' + esc(p.Name) + ' (' + esc(p.Class || 'All') + ')</option>').join('') +
          '</select></div>' +
          '<div class="gpn-field"><label>Specific Student IDs (Comma-Separated, Optional)</label><input class="gpn-input" id="wnStu" value="' + esc(w.Student_ID || '') + '" placeholder="e.g. S0014, S0020 (or blank for all)"></div>' +
        '</div>' +

        '<div class="gpn-field gpn-mt-xs">' +
          '<label class="gpn-muted gpn-text-xs">Quick Pick Class-Matched Students (auto-fills CSV above)</label>' +
          '<div id="wnStuChecklist" class="gpn-flex" style="flex-wrap:wrap;gap:6px"></div>' +
        '</div>' +

        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Date (dd-MMM-yyyy) *</label><input class="gpn-input" id="wnDate" value="' + esc(w.Date || todayISTStr()) + '" required></div>' +
          '<div class="gpn-field"><label>Start Time (IST) *</label><input class="gpn-input" type="time" id="wnStart" value="' + esc(normTime24(w.Start_Time, '17:00')) + '" required></div>' +
          '<div class="gpn-field"><label>End Time (IST) *</label><input class="gpn-input" type="time" id="wnEnd" value="' + esc(normTime24(w.End_Time, '18:00')) + '" required></div>' +
          '<div class="gpn-field"><label>Backup Gap (Hrs)</label><input class="gpn-input" type="number" min="1" id="wnGap" value="' + esc(w.Gap_Hours || 3) + '"></div>' +
        '</div>' +

        '<div class="gpn-field gpn-mt-sm"><label>Notes</label><input class="gpn-input" id="wnNote" value="' + esc(w.Notes || '') + '"></div>' +
        '<button type="submit" class="gpn-btn gpn-btn-primary gpn-mt" id="btnSaveWin">Save Exam Window</button>' +
      '</form>',
      { titleHtml: svgIco('calendar', 'gpn-svg-ico-sm') + '<span>' + (isEdit ? 'Edit Exam Window — ' + esc(w.Window_ID) : 'Schedule Dual-Window Exam') + '</span>', size: 'md', centeredZoom: true }
    );

    const testSel = document.getElementById('wnTest');
    const draftWarn = document.getElementById('wnDraftWarn');
    const actChk = document.getElementById('wnActivateNow');
    const stuInp = document.getElementById('wnStu');
    const stuChkWrap = document.getElementById('wnStuChecklist');

    function syncTestMeta() {
      const selT = tests.find((x) => x.Test_ID === testSel.value);
      const st = selT ? String(selT.Status || 'DRAFT').toUpperCase() : 'DRAFT';
      const isDraft = st === 'DRAFT';
      draftWarn.classList.toggle('gpn-hidden', !isDraft);
      if (actChk) actChk.checked = isDraft;

      const tCls = selT ? (selT.Class || '') : '';
      const matched = allOnlineStudents.filter((s) => classMatches(stuClass(s), tCls));
      const curSelected = new Set(parseCsvIds(stuInp.value));

      if (!matched.length) {
        stuChkWrap.innerHTML = '<span class="gpn-muted gpn-text-xs">No class-matched Online/Both students found for ' + esc(tCls || 'this test') + '.</span>';
        return;
      }

      stuChkWrap.innerHTML = matched.map((s) => {
        const id = stuId(s).toUpperCase();
        return '<label style="font-size:0.8rem;padding:4px 8px;border-radius:4px;border:1px solid rgba(56,189,248,0.32);background:rgba(6,18,36,0.9);cursor:pointer">' +
          '<input type="checkbox" class="wnStuPick" value="' + esc(id) + '"' + (curSelected.has(id) ? ' checked' : '') + '> ' +
          esc(id) + ' · ' + esc(stuName(s)) +
        '</label>';
      }).join('');

      stuChkWrap.querySelectorAll('.wnStuPick').forEach((cb) => {
        cb.addEventListener('change', () => {
          const ids = Array.from(stuChkWrap.querySelectorAll('.wnStuPick:checked')).map((x) => x.value);
          stuInp.value = ids.join(', ');
        });
      });
    }

    stuInp.addEventListener('input', () => {
      const curSelected = new Set(parseCsvIds(stuInp.value));
      stuChkWrap.querySelectorAll('.wnStuPick').forEach((cb) => {
        cb.checked = curSelected.has(cb.value);
      });
    });

    testSel.addEventListener('change', syncTestMeta);
    syncTestMeta();

    document.getElementById('frmWin').addEventListener('submit', async (e) => {
      e.preventDefault();
      const selT = tests.find((x) => x.Test_ID === testSel.value);
      const isDraft = selT && String(selT.Status || 'DRAFT').toUpperCase() === 'DRAFT';
      const csvIds = parseCsvIds(stuInp.value);

      const data = {
        Test_ID: testSel.value,
        Programme_ID: document.getElementById('wnProg').value,
        Student_ID: csvIds.join(','),
        studentIds: csvIds,
        Date: document.getElementById('wnDate').value.trim(),
        Start_Time: document.getElementById('wnStart').value.trim(),
        End_Time: document.getElementById('wnEnd').value.trim(),
        Gap_Hours: Number(document.getElementById('wnGap').value || 3),
        Notes: document.getElementById('wnNote').value.trim(),
        activateTestNow: Boolean(isDraft && actChk && actChk.checked)
      };

      const btn = document.getElementById('btnSaveWin');
      btn.disabled = true;
      const r = isEdit
        ? await GPN.api('online.windows.update', { windowId: w.Window_ID, patch: data, activateTestNow: data.activateTestNow })
        : await GPN.api('online.windows.create', data);
      btn.disabled = false;

      if (r.ok) {
        closeModal(true);
        toast(r.data && r.data.testAutoActivated ? 'Exam window saved & test activated to AVAILABLE!' : 'Exam window saved.', 'ok');
        if (onSaved) onSaved();
      } else {
        toast(r.error || 'Save failed.', 'err');
      }
    });
  }

  /* ==========================================================================
   * TAB 4: ONLINE STUDY MATERIAL (SMxxxx — PRIVATE R2)
   * ========================================================================== */
  async function renderMaterialTab(el, isAdmin, opts) {
    opts = opts || {};
    const cached = !opts.forceRefresh ? getCached('material') : null;

    function paint(data) {
      const list = data.materials || [];
      const progs = data.progs || [];

      el.innerHTML =
        '<div class="gpn-card">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + svgIco('lock') + '<span>Online Study Material — Private R2 (' + list.length + ')</span></h3>' +
            '<div class="gpn-flex">' +
              '<button type="button" class="gpn-btn gpn-btn-sm" id="btnRefMat">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Refresh</span></button>' +
              '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnAddMat">' + svgIco('plus', 'gpn-svg-ico-xs') + '<span>Add Material</span></button>' +
            '</div>' +
          '</div>' +
          '<p class="gpn-muted" style="margin-top:0">Stored in Private R2 (<code>gpn-estore-private</code>) with 10-minute expiring signed links for enrolled online students plus optional free Public R2 demo.</p>' +

          (list.length
            ? '<div class="gpn-row-list">' +
                list.map((m) =>
                  '<div class="gpn-row is-cyan">' +
                    '<div class="gpn-row-main">' +
                      '<div class="gpn-row-body">' +
                        '<div class="gpn-row-head">' +
                          '<span class="gpn-row-id">' + esc(m.Material_ID) + '</span>' +
                          '<span class="gpn-row-title">' + esc(m.Title) + '</span>' +
                          statusBadge(m.Status) +
                        '</div>' +
                        '<div class="gpn-row-meta">' +
                          '<span>' + esc(m.Class || 'All Classes') + '</span><span class="gpn-row-dot">&middot;</span>' +
                          '<span>' + esc(m.Subject || m.Category) + '</span><span class="gpn-row-dot">&middot;</span>' +
                          '<span>Scope: <code>' + esc(m.Programme_IDs || 'All Online') + '</code></span>' +
                        '</div>' +
                        '<div class="gpn-row-meta" style="margin-top:3px">' +
                          (m.R2_Key ? '<span>Private Key: <code>' + esc(m.R2_Key) + '</code></span>' : '') +
                          (m.Demo_View_URL ? '<span class="gpn-row-dot">&middot;</span><a href="' + esc(m.Demo_View_URL) + '" target="_blank" rel="noopener noreferrer">Public Demo</a>' : '') +
                        '</div>' +
                      '</div>' +
                      '<div class="gpn-row-right">' +
                        (m.Has_Private_File ? '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs btnTestSign" data-id="' + esc(m.Material_ID) + '">Test Link</button>' : '') +
                        '<button type="button" class="gpn-btn gpn-btn-xs btnEdMat" data-id="' + esc(m.Material_ID) + '">Edit</button>' +
                        (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnDelMat" data-id="' + esc(m.Material_ID) + '">' + svgIco('trash', 'gpn-svg-ico-xs') + '</button>' : '') +
                      '</div>' +
                    '</div>' +
                  '</div>'
                ).join('') +
              '</div>'
            : empty('No online study material added yet.')) +
        '</div>';

      const reload = () => {
        invalidateCache('material');
        renderMaterialTab(el, isAdmin, { forceRefresh: true, tok: opts.tok, getToken: opts.getToken });
      };

      el.querySelector('#btnRefMat').addEventListener('click', reload);
      el.querySelector('#btnAddMat').addEventListener('click', () => openMaterialModal(null, progs, reload));
      el.querySelectorAll('.btnEdMat').forEach((b) => {
        b.addEventListener('click', () => {
          const m = list.find((x) => x.Material_ID === b.dataset.id);
          if (m) openMaterialModal(m, progs, reload);
        });
      });
      el.querySelectorAll('.btnTestSign').forEach((b) => {
        b.addEventListener('click', async () => {
          b.disabled = true;
          const r = await GPN.api('online.material.signUrl', { materialId: b.dataset.id });
          b.disabled = false;
          if (r.ok && r.data && r.data.url) {
            window.open(r.data.url, '_blank', 'noopener');
            toast('Signed link minted (expires in ' + (r.data.expiresInSeconds || r.data.ttlSeconds || 600) + 's).', 'ok');
          } else toast(r.error || 'Sign failed.', 'err');
        });
      });
      el.querySelectorAll('.btnDelMat').forEach((b) => {
        b.addEventListener('click', async () => {
          const ok = await confirmDialog('Delete Material?', 'Remove ' + b.dataset.id + '?', { danger: true });
          if (!ok) return;
          const r = await GPN.api('online.material.delete', { materialId: b.dataset.id });
          if (r.ok) { toast('Deleted.', 'ok'); reload(); }
          else toast(r.error || 'Delete failed.', 'err');
        });
      });
    }

    if (cached) paint(cached);
    else el.innerHTML = skeletonRows(3);

    const [mRes, pRes] = await Promise.all([
      GPN.api('online.material.list', {}),
      GPN.api('online.programmes.list')
    ]);
    if (opts.getToken && opts.tok !== opts.getToken()) return;

    const fresh = {
      materials: (mRes.ok && mRes.data && mRes.data.materials) || [],
      progs: (pRes.ok && pRes.data && pRes.data.programmes) || []
    };
    setCached('material', fresh);
    paint(fresh);
  }

  function openMaterialModal(mat, progs, onSaved) {
    const isEdit = Boolean(mat);
    const m = mat || {};
    const curProgs = String(m.Programme_IDs || '').split(',').map((x) => x.trim()).filter(Boolean);

    openModal(isEdit ? 'Edit Material — ' + m.Material_ID : 'Add Online Study Material (Private R2)',
      '<form id="frmMat">' +
        '<div class="gpn-field"><label>Title *</label><input class="gpn-input" id="mtTitle" value="' + esc(m.Title || '') + '" required></div>' +
        '<div class="gpn-form-row gpn-mt-sm">' +
          '<div class="gpn-field"><label>Class</label><select class="gpn-select" id="mtCls">' + classOptionsHtml(m.Class || '', { placeholder: 'All Classes' }) + '</select></div>' +
          '<div class="gpn-field"><label>Subject</label><input class="gpn-input" id="mtSub" value="' + esc(m.Subject || '') + '"></div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Private R2 Key (inside gpn-estore-private)</label><input class="gpn-input" id="mtR2" value="' + esc(m.R2_Key || '') + '" placeholder="online-material/class10/pack1.pdf"></div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Optional Free Public Demo Path (files.guidedpathnoida.in)</label><input class="gpn-input" id="mtDemo" value="' + esc(m.Demo_Public_R2_Path || '') + '" placeholder="demos/sample.pdf"></div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Restrict to Programmes (Leave all unchecked = all online students)</label>' +
          '<div class="gpn-flex" style="flex-wrap:wrap;gap:6px">' +
            (progs.length
              ? progs.map((p) => '<label style="font-size:0.82rem;padding:5px 9px;border-radius:4px;border:1px solid rgba(56,189,248,0.28);background:rgba(6,18,36,0.9);cursor:pointer"><input type="checkbox" class="mtPChk" value="' + esc(p.Programme_ID) + '"' + (curProgs.includes(p.Programme_ID) ? ' checked' : '') + '> ' + esc(p.Name) + '</label>').join('')
              : '<span class="gpn-muted" style="font-size:0.8rem">No programmes created yet.</span>') +
          '</div>' +
        '</div>' +
        '<div class="gpn-field gpn-mt-sm"><label>Description</label><textarea class="gpn-textarea" id="mtDesc" rows="2">' + esc(m.Description || '') + '</textarea></div>' +
        '<button type="submit" class="gpn-btn gpn-btn-primary gpn-mt">Save Material</button>' +
      '</form>',
      { titleHtml: svgIco('lock', 'gpn-svg-ico-sm') + '<span>' + (isEdit ? 'Edit Material — ' + esc(m.Material_ID) : 'Add Online Study Material') + '</span>', size: 'md', centeredZoom: true }
    );
    document.getElementById('frmMat').addEventListener('submit', async (e) => {
      e.preventDefault();
      const pids = Array.from(document.querySelectorAll('.mtPChk:checked')).map((c) => c.value);
      const r = await GPN.api('online.material.save', {
        Material_ID: isEdit ? m.Material_ID : '',
        Title: document.getElementById('mtTitle').value.trim(),
        Class: document.getElementById('mtCls').value,
        Subject: document.getElementById('mtSub').value.trim(),
        R2_Key: cleanR2Client(document.getElementById('mtR2').value),
        Demo_Public_R2_Path: cleanR2Client(document.getElementById('mtDemo').value),
        Programme_IDs: pids,
        Description: document.getElementById('mtDesc').value.trim()
      });
      if (r.ok) { closeModal(true); toast('Study material saved.', 'ok'); if (onSaved) onSaved(); }
      else toast(r.error || 'Save failed.', 'err');
    });
  }

  /* ==========================================================================
   * TAB 5: FULL ADMIN WALLET AUTHORITY
   * ========================================================================== */
  async function renderWalletTab(el, isSuper, opts) {
    opts = opts || {};
    const cached = !opts.forceRefresh ? getCached('wallet') : null;

    function paintShell(students) {
      el.innerHTML =
        '<div class="gpn-card is-spotlight gpn-mb">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + svgIco('wallet') + '<span>Full Admin Wallet Authority</span></h3>' +
            '<span class="gpn-txt-info" style="font-size:0.78rem;font-weight:700">Self-Service: Razorpay Only</span>' +
          '</div>' +
          '<p class="gpn-muted" style="margin-top:0">Students top up via Razorpay. Use this audited console for manual fallback credits' + (isSuper ? ' and Super Admin adjustments.' : '.') + '</p>' +

          '<form id="frmWalAdj">' +
            '<div class="gpn-form-row">' +
              '<div class="gpn-field"><label>Select Online-Eligible Student *</label><select class="gpn-select" id="wlStu" required>' +
                (students.length
                  ? students.map((s) => '<option value="' + esc(stuId(s)) + '">' + esc(stuId(s)) + ' — ' + esc(stuName(s)) + ' (Bal: ' + formatINR(s.Wallet_Balance ?? s.walletBalance) + ' &middot; ' + esc(humanLabel(s.Wallet_Status || s.walletStatus || 'ACTIVE')) + ')</option>').join('')
                  : '<option value="">No online students yet</option>') +
              '</select></div>' +
              '<div class="gpn-field"><label>Operation *</label><select class="gpn-select" id="wlAct">' +
                '<option value="CREDIT">Credit (Manual Top-Up)</option>' +
                (isSuper
                  ? '<option value="DEBIT">Debit (Super Admin)</option>' +
                    '<option value="CORRECTION">Correction (+ / - Signed)</option>' +
                    '<option value="REFUND">Refund (Wallet Credit)</option>' +
                    '<option value="HOLD">Hold / Freeze Wallet</option>' +
                    '<option value="RELEASE">Release Hold</option>' +
                    '<option value="ZERO_OUT">Zero Out Balance</option>'
                  : '') +
              '</select></div>' +
            '</div>' +
            '<div class="gpn-form-row gpn-mt-sm">' +
              '<div class="gpn-field"><label>Amount (INR) <span class="gpn-muted">(0 for Hold/Release/Zero)</span></label><input class="gpn-input" type="number" step="0.01" id="wlAmt" value="0"></div>' +
              '<div class="gpn-field"><label>Method / Reference</label><input class="gpn-input" id="wlRef" placeholder="UPI / Cash / Bank Ref" value="UPI"></div>' +
              '<div class="gpn-field"><label>Mandatory Audit Reason *</label><input class="gpn-input" id="wlReason" required minlength="3" placeholder="e.g. Manual UPI top-up verified"></div>' +
            '</div>' +
            '<button type="submit" class="gpn-btn gpn-btn-primary gpn-mt" id="btnWlGo">' + svgIco('shield', 'gpn-svg-ico-xs') + '<span>Execute Wallet Operation</span></button>' +
          '</form>' +
        '</div>' +

        '<div class="gpn-card">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + svgIco('file') + '<span>Immutable Wallet Audit Ledger</span></h3>' +
            '<div class="gpn-search-bar" style="margin-bottom:0">' +
              '<select class="gpn-select" id="wlFilterStu"><option value="ALL">All Online Students</option>' +
                students.map((s) => '<option value="' + esc(stuId(s)) + '">' + esc(stuId(s)) + ' — ' + esc(stuName(s)) + '</option>').join('') +
              '</select>' +
              '<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" id="btnWlLoad">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Load</span></button>' +
            '</div>' +
          '</div>' +
          '<div id="wlLedWrap">' + skeletonRows(3) + '</div>' +
        '</div>';

      async function loadLedger() {
        const wrap = el.querySelector('#wlLedWrap');
        const r = await GPN.api('online.wallet.ledger', { studentId: el.querySelector('#wlFilterStu').value, limit: 120 });
        if (opts.getToken && opts.tok !== opts.getToken()) return;
        if (!r.ok) { wrap.innerHTML = '<div class="gpn-alert gpn-alert-err">' + esc(r.error) + '</div>'; return; }
        const list = (r.data && r.data.entries) || [];
        if (!list.length) { wrap.innerHTML = empty('No wallet transactions yet.'); return; }

        wrap.innerHTML =
          '<div class="gpn-row-list">' +
            list.map((w) => {
              const amt = Number(w.Amount || 0);
              const isPos = amt >= 0;
              return (
                '<div class="gpn-row ' + (isPos ? 'is-ok' : 'is-err') + '">' +
                  '<div class="gpn-row-main">' +
                    '<div class="gpn-row-body">' +
                      '<div class="gpn-row-head">' +
                        '<span class="gpn-row-id">' + esc(w.Entry_ID) + '</span>' +
                        '<span class="gpn-row-title">' + esc(w.Student_Name ? (w.Student_Name + ' (' + w.Student_ID + ')') : w.Student_ID) + '</span>' +
                        statusBadge(w.Type) +
                      '</div>' +
                      '<div class="gpn-row-meta">' +
                        '<span>' + esc(w.Entry_Date) + '</span><span class="gpn-row-dot">&middot;</span>' +
                        '<span>After: <strong>' + formatINR(w.Balance_After) + '</strong></span><span class="gpn-row-dot">&middot;</span>' +
                        '<span>' + esc(w.Method) + (w.Reference ? ' (' + esc(w.Reference) + ')' : '') + '</span>' +
                      '</div>' +
                      '<div class="gpn-row-meta" style="margin-top:2px"><span>' + esc(w.Reason || w.Notes || '-') + '</span></div>' +
                    '</div>' +
                    '<div class="gpn-row-right">' +
                      '<span class="gpn-row-metric" style="color:' + (isPos ? 'var(--gpn-ok)' : 'var(--gpn-err)') + '">' + (isPos ? '+' : '') + formatINR(amt) + '</span>' +
                      (isSuper
                        ? '<button type="button" class="gpn-btn gpn-btn-xs btnEdWl" data-id="' + esc(w.Entry_ID) + '">Edit</button>' +
                          '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnDelWl" data-id="' + esc(w.Entry_ID) + '">' + svgIco('trash', 'gpn-svg-ico-xs') + '</button>'
                        : '') +
                    '</div>' +
                  '</div>' +
                '</div>'
              );
            }).join('') +
          '</div>';

        if (isSuper) {
          wrap.querySelectorAll('.btnEdWl').forEach((b) => {
            b.addEventListener('click', () => {
              const w = list.find((x) => x.Entry_ID === b.dataset.id);
              if (!w) return;
              openModal('Edit Wallet Metadata — ' + w.Entry_ID,
                '<form id="frmEdWl">' +
                  '<div class="gpn-field"><label>Reference</label><input class="gpn-input" id="ewRef" value="' + esc(w.Reference || '') + '"></div>' +
                  '<div class="gpn-field gpn-mt-sm"><label>Method</label><input class="gpn-input" id="ewMet" value="' + esc(w.Method || '') + '"></div>' +
                  '<div class="gpn-field gpn-mt-sm"><label>Reason *</label><input class="gpn-input" id="ewRea" required minlength="3" value="' + esc(w.Reason || '') + '"></div>' +
                  '<div class="gpn-field gpn-mt-sm"><label>Notes</label><input class="gpn-input" id="ewNot" value="' + esc(w.Notes || '') + '"></div>' +
                  '<button type="submit" class="gpn-btn gpn-btn-primary gpn-mt">Save Metadata</button>' +
                '</form>',
                { size: 'sm', centeredZoom: true }
              );
              document.getElementById('frmEdWl').addEventListener('submit', async (ev) => {
                ev.preventDefault();
                const ur = await GPN.api('online.wallet.editMeta', {
                  entryId: w.Entry_ID,
                  Reference: document.getElementById('ewRef').value.trim(),
                  Method: document.getElementById('ewMet').value.trim(),
                  Reason: document.getElementById('ewRea').value.trim(),
                  Notes: document.getElementById('ewNot').value.trim()
                });
                if (ur.ok) { closeModal(true); toast('Metadata updated.', 'ok'); loadLedger(); }
                else toast(ur.error || 'Failed.', 'err');
              });
            });
          });

          wrap.querySelectorAll('.btnDelWl').forEach((b) => {
            b.addEventListener('click', async () => {
              const ok = await confirmDialog('Pre-Launch Delete Wallet Row?', 'Strictly blocked when Launch = ON. Removes test row ' + b.dataset.id + ' and recalculates running balance.', { requireText: 'DELETE', danger: true });
              if (!ok) return;
              const dr = await GPN.api('online.wallet.deletePreLaunch', { entryId: b.dataset.id, confirmText: 'DELETE' });
              if (dr.ok) {
                toast('Deleted. Recalculated balance: ' + formatINR(dr.data.newBalance), 'ok');
                invalidateCache('wallet');
                renderWalletTab(el, isSuper, { forceRefresh: true, tok: opts.tok, getToken: opts.getToken });
              } else toast(dr.error || 'Delete blocked/failed.', 'err');
            });
          });
        }
      }

      el.querySelector('#frmWalAdj').addEventListener('submit', async (e) => {
        e.preventDefault();
        const sid = el.querySelector('#wlStu').value;
        const action = el.querySelector('#wlAct').value;
        if (!sid) { toast('Select a student first.', 'warn'); return; }
        let confirmZeroOut = false;
        if (action === 'ZERO_OUT') {
          const ok = await confirmDialog('Zero-Out Student Wallet?', 'Sets ' + sid + ' balance to 0 with an immutable settlement ledger row.', { requireText: 'ZERO', danger: true });
          if (!ok) return;
          confirmZeroOut = true;
        }
        const btn = el.querySelector('#btnWlGo');
        btn.disabled = true;
        const refRaw = el.querySelector('#wlRef').value.trim();
        const r = await GPN.api('online.wallet.adjust', {
          studentId: sid,
          action,
          amount: Number(el.querySelector('#wlAmt').value || 0),
          reference: refRaw,
          method: refRaw.toUpperCase().slice(0, 20) || 'UPI',
          reason: el.querySelector('#wlReason').value.trim(),
          confirmZeroOut
        });
        btn.disabled = false;
        if (r.ok) {
          toast('Wallet updated! Balance: ' + formatINR(r.data.Balance_After) + ' (' + humanLabel(r.data.Wallet_Status) + ')', 'ok');
          invalidateCache('wallet');
          renderWalletTab(el, isSuper, { forceRefresh: true, tok: opts.tok, getToken: opts.getToken });
        } else {
          toast(r.error || 'Wallet operation failed.', 'err');
        }
      });

      el.querySelector('#btnWlLoad').addEventListener('click', loadLedger);
      loadLedger();
    }

    if (cached) paintShell(cached.students || []);
    else el.innerHTML = skeletonCards(2);

    const stRes = await GPN.api('online.students.list', {});
    if (opts.getToken && opts.tok !== opts.getToken()) return;
    const students = (stRes.ok && stRes.data && stRes.data.students) || [];
    setCached('wallet', { students });
    paintShell(students);
  }

  /* ==========================================================================
   * TAB 6: PENDING SELF-REG APPROVALS, 90-DAY REACTIVATIONS & REQUESTS
   * ========================================================================== */
  async function renderApprovalsAndRequestsTab(el, isAdmin, opts) {
    opts = opts || {};
    const cached = !opts.forceRefresh ? getCached('approvals') : null;

    function paint(data) {
      const pending = data.pending || [];
      const reacts = data.reacts || [];
      const requests = data.requests || [];
      const progs = data.progs || [];

      el.innerHTML =
        (isAdmin
          ? '<div class="gpn-card is-spotlight gpn-mb">' +
              '<div class="gpn-card-header">' +
                '<h3 class="gpn-card-title">' + svgIco('clock') + '<span>Pending Online Self-Registrations (' + pending.length + ')</span></h3>' +
                '<button type="button" class="gpn-btn gpn-btn-sm" id="btnRefApp">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Refresh</span></button>' +
              '</div>' +
              (pending.length
                ? '<div class="gpn-row-list">' +
                    pending.map((s) =>
                      '<div class="gpn-row is-cyan">' +
                        '<div class="gpn-row-main">' +
                          '<div class="gpn-row-body">' +
                            '<div class="gpn-row-head"><span class="gpn-row-id">' + esc(s.Student_ID) + '</span><span class="gpn-row-title">' + esc(s.Student_Name) + '</span>' + statusBadge('PENDING_APPROVAL') + '</div>' +
                            '<div class="gpn-row-meta"><span>' + esc(s.Class) + '</span><span class="gpn-row-dot">&middot;</span><span>Mobile: ' + esc(s.Parent_Phone || s.Student_Phone) + '</span>' + (s.Student_Email ? '<span class="gpn-row-dot">&middot;</span><span>' + esc(s.Student_Email) + '</span>' : '') + '</div>' +
                          '</div>' +
                          '<div class="gpn-row-right">' +
                            '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-xs btnAppReg" data-id="' + esc(s.Student_ID) + '" data-name="' + esc(s.Student_Name) + '" data-cls="' + esc(s.Class || '') + '">Approve</button>' +
                            '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnRejReg" data-id="' + esc(s.Student_ID) + '">Reject</button>' +
                          '</div>' +
                        '</div>' +
                      '</div>'
                    ).join('') +
                  '</div>'
                : empty('No pending online self-registrations.')) +
              (reacts.length
                ? '<hr class="gpn-divider"><h4 style="margin:0 0 8px;color:var(--gpn-cyan-bright)">90-Day Inactivity Reactivation Requests (' + reacts.length + ')</h4>' +
                  '<div class="gpn-row-list">' +
                    reacts.map((s) =>
                      '<div class="gpn-row is-cyan">' +
                        '<div class="gpn-row-main">' +
                          '<div class="gpn-row-body">' +
                            '<div class="gpn-row-head"><span class="gpn-row-id">' + esc(s.Student_ID) + '</span><span class="gpn-row-title">' + esc(s.Student_Name) + '</span></div>' +
                            '<div class="gpn-row-meta"><span>' + esc(s.Class) + '</span><span class="gpn-row-dot">&middot;</span><span>Requested: ' + esc(s.Reactivation_Requested_At) + '</span></div>' +
                          '</div>' +
                          '<div class="gpn-row-right"><button type="button" class="gpn-btn gpn-btn-primary gpn-btn-xs btnReactStu" data-id="' + esc(s.Student_ID) + '">Reactivate</button></div>' +
                        '</div>' +
                      '</div>'
                    ).join('') +
                  '</div>'
                : '') +
            '</div>'
          : '') +

        '<div class="gpn-card">' +
          '<div class="gpn-card-header">' +
            '<h3 class="gpn-card-title">' + svgIco('inbox') + '<span>Student Programme &amp; Material Requests (' + requests.length + ')</span></h3>' +
            (!isAdmin ? '<button type="button" class="gpn-btn gpn-btn-sm" id="btnRefApp">' + svgIco('refresh', 'gpn-svg-ico-xs') + '<span>Refresh</span></button>' : '') +
          '</div>' +
          (requests.length
            ? '<div class="gpn-row-list">' +
                requests.map((q) =>
                  '<div class="gpn-row ' + (q.Status === 'FULFILLED' ? 'is-ok' : 'is-cyan') + '">' +
                    '<div class="gpn-row-main">' +
                      '<div class="gpn-row-body">' +
                        '<div class="gpn-row-head">' +
                          '<span class="gpn-row-id">' + esc(q.Request_ID) + '</span>' +
                          '<span class="gpn-row-title">' + esc(q.Student_Name || q.Student_ID) + '</span>' +
                          statusBadge(q.Request_Type) +
                          statusBadge(q.Status) +
                        '</div>' +
                        '<div class="gpn-row-meta">' +
                          '<span>' + esc(q.Student_ID) + '</span><span class="gpn-row-dot">&middot;</span>' +
                          '<span>' + esc(q.Class) + '</span><span class="gpn-row-dot">&middot;</span>' +
                          '<span>' + esc(q.Created_At) + '</span>' +
                          (q.Subject || q.Programme_Title ? '<span class="gpn-row-dot">&middot;</span><span>' + esc(q.Subject || q.Programme_Title) + '</span>' : '') +
                        '</div>' +
                        '<div style="font-size:0.84rem;margin-top:5px;color:#E2EEFF">' + esc(q.Message) + '</div>' +
                        (q.Admin_Note ? '<div class="gpn-muted" style="font-size:0.75rem;margin-top:2px">Admin Note: ' + esc(q.Admin_Note) + '</div>' : '') +
                      '</div>' +
                      '<div class="gpn-row-right">' +
                        (q.Status !== 'FULFILLED' ? '<button type="button" class="gpn-btn gpn-btn-ok gpn-btn-xs btnReqSt" data-id="' + esc(q.Request_ID) + '" data-st="FULFILLED">Fulfill</button>' : '') +
                        (q.Status !== 'DISMISSED' ? '<button type="button" class="gpn-btn gpn-btn-xs btnReqSt" data-id="' + esc(q.Request_ID) + '" data-st="DISMISSED">Dismiss</button>' : '') +
                        (isAdmin ? '<button type="button" class="gpn-btn gpn-btn-danger gpn-btn-xs btnReqDel" data-id="' + esc(q.Request_ID) + '">' + svgIco('trash', 'gpn-svg-ico-xs') + '</button>' : '') +
                      '</div>' +
                    '</div>' +
                  '</div>'
                ).join('') +
              '</div>'
            : empty('No programme or study material requests yet.')) +
        '</div>';

      const reload = () => {
        invalidateCache(['approvals', 'wallet', 'tests', 'prog']);
        renderApprovalsAndRequestsTab(el, isAdmin, { forceRefresh: true, tok: opts.tok, getToken: opts.getToken });
      };

      const refBtn = el.querySelector('#btnRefApp');
      if (refBtn) refBtn.addEventListener('click', reload);

      el.querySelectorAll('.btnAppReg').forEach((b) => {
        b.addEventListener('click', () => {
          const sid = b.dataset.id;
          const sname = b.dataset.name;
          const sCls = b.dataset.cls || '';
          const matchingProgs = progs.filter((p) => classMatches(sCls, p.Class));
          openModal('Approve Online Student — ' + sid,
            '<div class="gpn-field"><label>Auto-Enrol in Class-Matched Programme (Optional)</label><select class="gpn-select" id="appProg"><option value="">-- Enrol Later --</option>' +
              matchingProgs.map((p) => '<option value="' + esc(p.Programme_ID) + '">' + esc(p.Name) + ' (' + esc(p.Class) + ')</option>').join('') +
            '</select></div>' +
            '<label class="gpn-flex gpn-mt-sm" style="cursor:pointer"><input type="checkbox" id="appPar"> Also activate linked Parent login</label>' +
            '<button type="button" class="gpn-btn gpn-btn-ok gpn-mt" id="btnDoApprove">Approve &amp; Activate ' + esc(sid) + '</button>',
            { titleHtml: svgIco('check', 'gpn-svg-ico-sm') + '<span>Approve ' + esc(sid) + '</span>', size: 'sm', centeredZoom: true }
          );
          document.getElementById('btnDoApprove').addEventListener('click', async () => {
            const btn = document.getElementById('btnDoApprove');
            btn.disabled = true;
            const r = await GPN.api('online.selfRegister.approve', {
              studentId: sid,
              programmeId: document.getElementById('appProg').value,
              enableParentLogin: document.getElementById('appPar').checked
            });
            btn.disabled = false;
            if (r.ok) {
              closeModal(true);
              toast(sid + ' approved & activated!', 'ok');
              reload();
              if (window.GPN_ADMIN_PDF && typeof window.GPN_ADMIN_PDF.openWelcomeKitModal === 'function') {
                window.GPN_ADMIN_PDF.openWelcomeKitModal(sid, sname);
              }
            } else {
              toast(r.error || 'Approval failed.', 'err');
            }
          });
        });
      });

      el.querySelectorAll('.btnRejReg').forEach((b) => {
        b.addEventListener('click', async () => {
          const ok = await confirmDialog('Reject & Delete Pending Registration?', 'Cleanly removes unapproved row ' + b.dataset.id + ' without polluting Contact Directory.', { danger: true });
          if (!ok) return;
          const r = await GPN.api('online.selfRegister.rejectDelete', { studentId: b.dataset.id });
          if (r.ok) { toast('Rejected & deleted cleanly.', 'ok'); reload(); }
          else toast(r.error || 'Failed.', 'err');
        });
      });

      el.querySelectorAll('.btnReactStu').forEach((b) => {
        b.addEventListener('click', async () => {
          const r = await GPN.api('online.selfRegister.approve', { studentId: b.dataset.id });
          if (r.ok) { toast(b.dataset.id + ' reactivated!', 'ok'); reload(); }
          else toast(r.error || 'Reactivation failed.', 'err');
        });
      });

      el.querySelectorAll('.btnReqSt').forEach((b) => {
        b.addEventListener('click', async () => {
          const r = await GPN.api('online.requests.updateStatus', { requestId: b.dataset.id, status: b.dataset.st });
          if (r.ok) { toast('Request marked ' + humanLabel(b.dataset.st) + '.', 'ok'); reload(); }
          else toast(r.error || 'Failed.', 'err');
        });
      });

      el.querySelectorAll('.btnReqDel').forEach((b) => {
        b.addEventListener('click', async () => {
          const r = await GPN.api('online.requests.delete', { requestId: b.dataset.id });
          if (r.ok) { toast('Request deleted.', 'ok'); reload(); }
          else toast(r.error || 'Failed.', 'err');
        });
      });
    }

    if (cached) paint(cached);
    else el.innerHTML = skeletonRows(3);

    const [pendRes, reqRes, progRes] = await Promise.all([
      isAdmin ? GPN.api('online.selfRegister.pendingList') : Promise.resolve({ ok: true, data: { pendingApprovals: [], reactivationRequests: [] } }),
      GPN.api('online.requests.list', { status: 'ALL' }),
      GPN.api('online.programmes.list')
    ]);
    if (opts.getToken && opts.tok !== opts.getToken()) return;

    const fresh = {
      pending: (pendRes.ok && pendRes.data && pendRes.data.pendingApprovals) || [],
      reacts: (pendRes.ok && pendRes.data && pendRes.data.reactivationRequests) || [],
      requests: (reqRes.ok && reqRes.data && reqRes.data.requests) || [],
      progs: (progRes.ok && progRes.data && progRes.data.programmes) || []
    };
    setCached('approvals', fresh);
    paint(fresh);
  }

  window.GPN_MODULES = window.GPN_MODULES || {};
  window.GPN_MODULES['admin-online'] = { render };
})();
