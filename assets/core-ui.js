/* GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0)
 * File: gpn-hub/assets/core-ui.js | Role: Phase 2 (File 6 of 8) | Exposes: window.GPN_UI */
(function (global) {
 'use strict';
 const U = global.GPN_URLS || global.GPN_REGISTRY || {}, I18N = global.GPN_I18N || {};
 const URLS = U.URLS || {}, FACULTY = U.FACULTY_PROFILES || {}, CLASSES = U.CLASSES || [];
 const PMAP = U.POLICY_MAP || {}, MONTHS = U.MONTHS_SHORT || ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
 const SVG_META = U.SVG_META || {}, HMAP = U.HUMAN_LABEL_MAP || {};
 const EYE_O = U.SVG_EYE_OPEN || '', EYE_X = U.SVG_EYE_OFF || '';
 const $ = (id) => document.getElementById(id);
 const t = typeof I18N.t === 'function' ? I18N.t : ((k, fb) => (fb !== undefined ? fb : k));
 const getLang = typeof I18N.getLang === 'function' ? I18N.getLang : (() => 'en');
 const applyI18n = typeof I18N.applyI18nToDom === 'function' ? I18N.applyI18nToDom : (() => {});
 const buildHelp = typeof I18N.buildHelpTopics === 'function' ? I18N.buildHelpTopics : (() => ({}));
 const isInSubfolder = U.isInSubfolder || (() => /\/digital(\/|$)/i.test(String(global.location.pathname || '')));
 const resolveAsset = U.resolveAsset || ((p) => String(p || ''));
 const resolvePage = U.resolvePage || ((p) => String(p || './index.html'));
 const isEmbedMode = U.isEmbedMode || (() => false);
 const isHomePage = U.isHomePage || (() => false);
 const homeHref = U.homeHref || (() => resolvePage('index.html'));
 const hydrateAssets = U.hydrateAssets || (() => {});
 /* 01. FORMATTERS & SANITIZERS */
 const esc = (v) => String(v == null ? '' : v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
 const humanLabel = (raw) => {
  const s = String(raw || '').trim(); if (!s) return '-';
  const u = s.toUpperCase();
  return HMAP[u] || ((s.includes('_') || (s === u && s.length > 3)) ? s.toLowerCase().replace(/_/g,' ').replace(/\b[a-z]/g,(c)=>c.toUpperCase()) : s);
 };
 const formatINR = (n) => '₹' + (isNaN(Number(n || 0)) ? '0' : Number(n || 0).toLocaleString('en-IN'));
 const cleanPhone10 = (v) => {
  const d = String(v || '').replace(/\D/g, '');
  const c = (d.length === 12 && d.startsWith('91')) ? d.slice(2) : (d.length === 11 && d.startsWith('0')) ? d.slice(1) : d;
  return /^[6-9]\d{9}$/.test(c) ? c : '';
 };
 const isValidPhone10 = (v) => Boolean(cleanPhone10(v));
 const toIst = (d) => new Date(d.getTime() + (330 + d.getTimezoneOffset()) * 60000);
 const pad2 = (n) => String(n).padStart(2, '0');
 const moIdx = (m) => MONTHS.findIndex((x) => x.toLowerCase() === String(m || '').toLowerCase());
 function formatDateIST(val) {
  if (!val) return '';
  const s = String(val).trim();
  if (/^\d{2}-[A-Za-z]{3}-\d{4}/.test(s)) return s.slice(0, 11);
  const d = (val instanceof Date) ? val : new Date(val);
  if (isNaN(d.getTime())) return s;
  const i = toIst(d);
  return `${pad2(i.getDate())}-${MONTHS[i.getMonth()]}-${i.getFullYear()}`;
 }
 const todayISTStr = () => formatDateIST(new Date());
 function istToIsoDate(val) {
  const s = String(val || '').trim(); if (!s) return '';
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (iso) return iso[0];
  const m = s.match(/^(\d{1,2})[-/\s]([A-Za-z]{3})[-/\s](\d{4})$/);
  if (m) { const mi = moIdx(m[2]); if (mi >= 0) return `${m[3]}-${pad2(mi + 1)}-${pad2(parseInt(m[1], 10))}`; }
  const d = new Date(s);
  if (!isNaN(d.getTime())) { const i = toIst(d); return `${i.getFullYear()}-${pad2(i.getMonth() + 1)}-${pad2(i.getDate())}`; }
  return '';
 }
 function isoToIstDate(val) {
  const s = String(val || '').trim(); if (!s) return '';
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) { const mo = parseInt(m[2], 10) - 1; if (mo >= 0 && mo < 12) return `${m[3]}-${MONTHS[mo]}-${m[1]}`; }
  return formatDateIST(s);
 }
 function parseISTDateMs(str) {
  const s = String(str || '').trim(); if (!s) return NaN;
  const m = s.match(/^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/);
  if (m) { const mi = moIdx(m[2]); if (mi >= 0) return Date.UTC(parseInt(m[3], 10), mi, parseInt(m[1], 10)); }
  const d = new Date(s); return isNaN(d.getTime()) ? NaN : d.getTime();
 }
 function isWithinISTWindow(startStr, endStr) {
  const now = parseISTDateMs(todayISTStr());
  if (startStr) { const s = parseISTDateMs(startStr); if (!isNaN(s) && now < s) return false; }
  if (endStr) { const e = parseISTDateMs(endStr); if (!isNaN(e) && now > e) return false; }
  return true;
 }
 function computeDailyRangeValue(cid, manualVal, istDate) {
  const raw = String(manualVal || '').trim(), m = raw.match(/^\s*([\d,]+)\s*[-–—]\s*([\d,]+)\s*(.*)$/);
  if (!m) return raw || '0';
  let a = parseInt(m[1].replace(/,/g, ''), 10), b = parseInt(m[2].replace(/,/g, ''), 10);
  if (isNaN(a) || isNaN(b)) return raw || '0';
  if (b < a) { const tmp = a; a = b; b = tmp; }
  const seed = `${istDate || todayISTStr()}:${cid || ''}`;
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  const v = a + (h % ((b - a) + 1));
  return (v >= 1000 ? v.toLocaleString('en-IN') : String(v)) + String(m[3] || '').trim();
 }
 function resolveCounterValue(c) {
  if (!c) return '0';
  const mode = String(c.Mode || 'LIVE_AUTO').trim().toUpperCase();
  if (mode === 'DAILY_RANGE') return computeDailyRangeValue(c.Counter_ID, c.Manual_Value || c.Value, todayISTStr());
  if (mode === 'MANUAL' || mode === 'MANUAL_OVERRIDE') return String(c.Manual_Value || c.Value || '0');
  return String((c.Value !== undefined && c.Value !== '') ? c.Value : (c.Manual_Value || '0'));
 }
 function classOptionsHtml(sel, o = {}) {
  let h = o.includeAll ? `<option value="ALL"${sel === 'ALL' || !sel ? ' selected' : ''}>${esc(o.allLabel || 'All Classes')}</option>`
   : (o.placeholder ? `<option value="">${esc(o.placeholder)}</option>` : '');
  CLASSES.forEach((c) => { h += `<option value="${esc(c)}"${sel === c ? ' selected' : ''}>${esc(c)}</option>`; });
  if (o.includeParentGeneral) h += `<option value="Parent / General"${sel === 'Parent / General' ? ' selected' : ''}>Parent / General</option>`;
  return h;
 }
 function statusBadge(st) {
  const s = String(st || '').toUpperCase();
  const c = /^(PAID|ACTIVE|PRESENT|PUBLISHED|LIVE|OPEN|EVALUATED|SENT|COMPLETED|DELIVERED|APPROVED|FULFILLED|ISSUED_10|ENROLLED)$/.test(s) ? 'gpn-badge-ok'
   : /^(UNPAID|PENDING|PENDING_APPROVAL|LATE|DRAFT|IN_PROGRESS|PENDING_EVAL|PENDING_EVALUATION|SUBMITTED|DISPATCHED|HOLD|FROZEN|ISSUED_5|ARCHIVED)$/.test(s) ? 'gpn-badge-warn'
   : /^(OVERDUE|ABSENT|INACTIVE|FAILED|EXPIRED|REVERSED|CLOSED|REJECTED|SPAM|CANCELLED|AUTO_INACTIVE_90D_NO_TEST)$/.test(s) ? 'gpn-badge-err' : 'gpn-badge-info';
  return `<span class="gpn-badge ${c}">${esc(humanLabel(st))}</span>`;
 }
 function sanitizeHtml(raw, tags, cssSet, mailto) {
  const str = String(raw || '').trim();
  if (!str) return '';
  if (!/<[a-z][\s\S]*>/i.test(str)) return esc(str).replace(/\n/g, '<br>');
  try {
   const doc = new DOMParser().parseFromString('<div>' + str + '</div>', 'text/html');
   const blk = new Set(['SCRIPT','IFRAME','SVG','STYLE','OBJECT','EMBED','FORM','INPUT','BUTTON','TEXTAREA','META','LINK']);
   const walk = (n) => Array.from(n.childNodes).forEach((ch) => {
    if (ch.nodeType === 3) return;
    if (ch.nodeType !== 1) { ch.remove(); return; }
    const tg = ch.tagName.toUpperCase();
    if (!tags.has(tg)) { if (blk.has(tg)) ch.remove(); else { while (ch.firstChild) n.insertBefore(ch.firstChild, ch); ch.remove(); } return; }
    Array.from(ch.attributes).forEach((a) => {
     const nm = a.name.toLowerCase(), val = String(a.value || '').trim();
     if (nm.startsWith('on')) { ch.removeAttribute(a.name); return; }
     if (nm === 'class') { const ok = val.replace(/[^a-zA-Z0-9_\-\s]/g, '').trim(); ok ? ch.setAttribute('class', ok) : ch.removeAttribute('class'); return; }
     if (nm === 'href' && tg === 'A') {
      if (/^https:\/\//i.test(val)) { ch.setAttribute('target', '_blank'); ch.setAttribute('rel', 'noopener noreferrer'); }
      else if (!(mailto && /^mailto:/i.test(val))) ch.removeAttribute('href');
      return;
     }
     if (nm === 'title' && tg === 'A') return;
     if (nm === 'src' && tg === 'IMG') { if (!/^https:\/\//i.test(val)) ch.remove(); else { ch.setAttribute('loading', 'lazy'); ch.setAttribute('decoding', 'async'); } return; }
     if ((nm === 'alt' || nm === 'width' || nm === 'height') && tg === 'IMG') { if ((nm === 'width' || nm === 'height') && !/^\d+$/.test(val)) ch.removeAttribute(a.name); return; }
     if (nm === 'style') {
      const ok = val.split(';').map((d) => { const i = d.indexOf(':'); if (i < 0) return ''; const p = d.slice(0, i).trim().toLowerCase(), pv = d.slice(i + 1).trim(); return cssSet.has(p) && !/url\s*\(|expression\s*\(|javascript:|data:/i.test(pv) ? p + ':' + pv : ''; }).filter(Boolean);
      ok.length ? ch.setAttribute('style', ok.join(';')) : ch.removeAttribute('style'); return;
     }
     ch.removeAttribute(a.name);
    });
    if (ch.parentNode) walk(ch);
   });
   const r = doc.body.firstChild; walk(r); return r.innerHTML;
  } catch (e) { return esc(str); }
 }
 const BASE_TAGS = new Set(['DIV','SPAN','P','BR','B','STRONG','I','EM','U','UL','OL','LI','A','IMG']);
 const BASE_CSS = new Set(['color','background','background-color','font-weight','font-size','padding','margin','border','border-radius','text-align','max-width']);
 const sanitizeRichHtml = (h) => sanitizeHtml(h, BASE_TAGS, BASE_CSS, false);
 const sanitizeFooterHtml = (h) => sanitizeHtml(h, new Set([...BASE_TAGS, 'HR']), new Set([...BASE_CSS,'display','flex','flex-wrap','justify-content','align-items','gap','width','height','object-fit']), true);
 const pwFieldHtml = (id, lbl, ph, o = {}) => `<div class="gpn-field${o.mt ? ' gpn-mt' : ''}"><label for="${esc(id)}">${esc(lbl)}</label><div class="gpn-pw-wrap"><input class="gpn-input" type="password" id="${esc(id)}"${ph ? ` placeholder="${esc(ph)}"` : ''}${o.required !== false ? ' required' : ''}${o.minlength ? ` minlength="${esc(o.minlength)}"` : ''}${o.autocomplete ? ` autocomplete="${esc(o.autocomplete)}"` : ''}><button type="button" class="gpn-pw-toggle" data-pw-toggle="${esc(id)}" aria-label="Show or hide password">${EYE_O}</button></div></div>`;
 /* 02. SVG FALLBACKS & IMAGES */
 function svgFallback(key) {
  const raw = String(key || 'logo').split('?')[0].toLowerCase().replace(/^.*\/|\.[^.]+$/g, '');
  if (raw === 'instal' || raw === 'nav-install') return 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect x="4" y="4" width="88" height="88" rx="18" fill="#0B2342" stroke="#38BDF8" stroke-width="3.5"/><path d="M48 22v34M33 43l15 15 15-15M26 68h44" fill="none" stroke="#67E8F9" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/></svg>');
  const m = SVG_META[raw] || SVG_META.logo || { bg: '#0A192F', fg: '#FBBF24', label: 'GPN' };
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" rx="8" fill="${m.bg}"/><rect x="3" y="3" width="90" height="90" rx="6" fill="none" stroke="#38BDF8" stroke-opacity="0.72" stroke-width="2.5"/><text x="48" y="57" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-weight="800" font-size="25" fill="${m.fg}">${m.label}</text></svg>`);
 }
 function applyImageFallback(img) {
  if (!img || img.tagName !== 'IMG' || img.dataset.gpnFbApplied === '1') return;
  img.dataset.gpnFbApplied = '1'; img.onerror = null;
  img.src = svgFallback(img.dataset.fallbackKey || img.getAttribute('src') || img.getAttribute('alt') || 'logo');
 }
 function sweepBrokenImages(root) {
  try { (root || document).querySelectorAll('img').forEach((img) => { if (img.dataset.gpnFbApplied === '1') return; const s = String(img.getAttribute('src') || '').trim(); if (!s || (img.complete && img.naturalWidth === 0)) applyImageFallback(img); }); } catch (e) {}
 }
 global.addEventListener('error', (e) => { if (e.target && e.target.tagName === 'IMG' && e.target.dataset.gpnFbApplied !== '1') applyImageFallback(e.target); }, true);
 const imgWithFallback = (src, fbKey, alt, cls, extra) => {
  const k = String(fbKey || src || 'logo'), fb = svgFallback(k);
  return `<img src="${esc(src ? resolveAsset(src) : fb)}" alt="${esc(alt || '')}"${cls ? ` class="${esc(cls)}"` : ''} data-fallback-key="${esc(k)}" loading="lazy" decoding="async"${extra ? ' ' + extra : ''} onerror="this.onerror=null;this.dataset.gpnFbApplied='1';this.src='${fb}'">`;
 };
 const r2Icon = (url, fbKey, sz, alt) => imgWithFallback(url, fbKey || 'logo', alt || '', 'gpn-r2-ico ' + (sz || 'gpn-r2-ico-sm'));
 /* 03. TOAST, MODALS, CONFIRM, HELP & OBS-30 POLICY MODAL */
 function getToastWrap() {
  let w = $('gpnToastWrap');
  if (!w) { w = document.createElement('div'); w.id = 'gpnToastWrap'; w.className = 'gpn-toast-wrap'; document.body.appendChild(w); }
  return w;
 }
 function toast(msg, type) {
  const el = document.createElement('div'); el.className = 'gpn-toast ' + (type || ''); el.textContent = String(msg || '');
  getToastWrap().appendChild(el); setTimeout(() => el.remove(), 4200);
 }
 function syncBodyScrollLock() {
  document.body.classList.toggle('gpn-modal-open', Boolean($('gpnModalBackdrop') || $('gpnConfirmBackdrop') || $('gpnTeacherPopBackdrop') || $('gpnExitGuardBackdrop') || document.querySelector('.gpn-drawer.open')));
 }
 function closeTeacherPopover() { const p = $('gpnTeacherPopBackdrop'); if (p) { p.remove(); syncBodyScrollLock(); } }
 function openTeacherPopover(tk) {
  const k = String(tk || '').toLowerCase().trim(), prof = FACULTY[k] || (k.includes('rishu') ? FACULTY.rishu : FACULTY.abhishek);
  if (!prof) return; closeTeacherPopover();
  const hi = getLang() === 'hi', nm = hi ? prof.nameHi : prof.nameEn;
  const bd = document.createElement('div'); bd.id = 'gpnTeacherPopBackdrop'; bd.className = 'gpn-teacher-pop-backdrop gpn-no-print';
  bd.innerHTML = `<div class="gpn-teacher-pop" role="dialog" aria-modal="true" aria-label="${esc(nm)}"><button type="button" class="gpn-teacher-pop-close" id="gpnTeacherPopClose" aria-label="Close">✕</button><div class="gpn-teacher-pop-head">${imgWithFallback(prof.photo,prof.fallbackKey,nm,'gpn-teacher-pop-photo')}<div style="min-width:0"><div class="dh-faculty-name">${esc(nm)}</div><div class="dh-faculty-role" style="margin:2px 0 0">${esc(hi?prof.roleHi:prof.roleEn)}</div></div></div><div class="dh-faculty-creds"><span class="gpn-badge gpn-badge-info">${esc(prof.qualification)}</span><span class="gpn-row-dot">&middot;</span><span class="gpn-badge gpn-badge-ok">${esc(hi?prof.experienceHi:prof.experienceEn)}</span></div><p style="margin:0 0 12px;font-size:0.86rem;line-height:1.58;color:var(--gpn-text)">${esc(hi?prof.introHi:prof.introEn)}</p><div class="gpn-flex" style="justify-content:space-between"><a href="${esc(resolvePage('digital/#about'))}" data-gpn-policy="about" onclick="GPN.ui.closeTeacherPopover()">${hi?'पूरा परिचय देखें »':'View Full Profile »'}</a><a href="${esc(prof.profileUrl)}" target="_blank" rel="noopener noreferrer">${hi?'वेबसाइट पर पढ़ें':'Read on Website'}</a></div></div>`;
  document.body.appendChild(bd); sweepBrokenImages(bd); syncBodyScrollLock();
  bd.addEventListener('click', (e) => { if (e.target === bd) closeTeacherPopover(); });
  if ($('gpnTeacherPopClose')) $('gpnTeacherPopClose').addEventListener('click', closeTeacherPopover);
 }
 function closeModal(force) { const bd = $('gpnModalBackdrop'); if (!bd || (bd.dataset.locked === 'true' && !force)) return; bd.remove(); syncBodyScrollLock(); }
 function openModal(title, bodyHtml, opts = {}) {
  closeModal(true);
  const bd = document.createElement('div'); bd.id = 'gpnModalBackdrop';
  bd.className = 'gpn-modal-backdrop' + (opts.centeredZoom ? ' is-centered-zoom' : '');
  bd.dataset.locked = opts.locked ? 'true' : 'false';
  const sz = opts.size === 'lg' ? ' gpn-modal-lg' : opts.size === 'sm' ? ' gpn-modal-sm' : '';
  bd.innerHTML = `<div class="gpn-modal${sz}" role="dialog" aria-modal="true"><div class="gpn-modal-head"><h3 class="gpn-card-title">${opts.titleHtml || esc(title)}</h3>${opts.locked ? '' : '<button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="gpnModalCloseBtn" aria-label="Close">✕</button>'}</div><div class="gpn-modal-body" id="gpnModalBody">${bodyHtml}</div>${opts.footerHtml ? `<div class="gpn-modal-foot">${opts.footerHtml}</div>` : ''}</div>`;
  document.body.appendChild(bd); sweepBrokenImages(bd); initDatePickers(bd); syncBodyScrollLock();
  if (!opts.locked) { bd.addEventListener('click', (e) => { if (e.target === bd) closeModal(); }); if ($('gpnModalCloseBtn')) $('gpnModalCloseBtn').addEventListener('click', () => closeModal()); }
  return bd;
 }
 function confirmDialog(title, msg, opts = {}) {
  return new Promise((resolve) => {
   if ($('gpnConfirmBackdrop')) $('gpnConfirmBackdrop').remove();
   const bd = document.createElement('div'); bd.id = 'gpnConfirmBackdrop'; bd.className = 'gpn-modal-backdrop gpn-confirm-backdrop is-centered-zoom';
   const req = opts.requireText ? String(opts.requireText) : '', bCls = opts.danger ? 'gpn-btn-danger' : 'gpn-btn-primary';
   bd.innerHTML = `<div class="gpn-modal gpn-modal-sm" role="alertdialog" aria-modal="true"><div class="gpn-modal-head"><h3 class="gpn-card-title">${esc(title||'Confirm Action')}</h3><button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="gpnConfClose">✕</button></div><div class="gpn-modal-body"><p style="margin:0 0 10px">${esc(msg||'Are you sure?')}</p>${req ? `<div class="gpn-field gpn-mt"><label>Type <strong>${esc(req)}</strong> to confirm:</label><input class="gpn-input" id="gpnConfInput" autocomplete="off" placeholder="${esc(req)}"></div>` : ''}</div><div class="gpn-modal-foot"><button type="button" class="gpn-btn gpn-btn-outline gpn-btn-sm" id="gpnConfCancel">${esc(opts.cancelText||'Cancel')}</button><button type="button" class="gpn-btn ${bCls} gpn-btn-sm" id="gpnConfOk"${req?' disabled':''}>${esc(opts.okText||'Confirm')}</button></div></div>`;
   document.body.appendChild(bd); syncBodyScrollLock();
   const ok = $('gpnConfOk'), inp = $('gpnConfInput');
   if (inp && req) { inp.addEventListener('input', () => { ok.disabled = inp.value.trim() !== req; }); setTimeout(() => inp.focus(), 40); }
   const done = (v) => { bd.remove(); syncBodyScrollLock(); resolve(v); };
   $('gpnConfClose').addEventListener('click', () => done(false));
   $('gpnConfCancel').addEventListener('click', () => done(false));
   ok.addEventListener('click', () => done(true));
   bd.addEventListener('click', (e) => { if (e.target === bd) done(false); });
  });
 }
 const _policyCache = {};
 function contextualPolicyLinks(keys) {
  const hi = getLang() === 'hi';
  return '<div class="gpn-policy-inline">' + (Array.isArray(keys) ? keys : ['privacy','refunds']).map((k) => {
   const p = PMAP[k]; return p ? `<a href="${esc(resolvePage(p.hash))}" data-gpn-policy="${esc(k)}">${esc(hi ? p.labelHi : p.label)}</a>` : '';
  }).filter(Boolean).join('<span>•</span>') + '</div>';
 }
 async function openPolicyModal(channelKey) {
  const rk = String(channelKey || 'privacy').trim().toLowerCase(), key = PMAP[rk] ? rk : 'privacy';
  const entry = PMAP[key] || { label: 'Policy & Guide', labelHi: 'नीति एवं गाइड', hash: 'digital/#' + key, file: 'digital/' + key + '.html' };
  const hi = getLang() === 'hi', title = hi ? (entry.labelHi || entry.label) : entry.label;
  const fp = entry.file || (`digital/${key === 'online-channels' ? 'online-presence' : key}.html`);
  openModal(title, `<div class="gpn-center gpn-muted" style="padding:20px 0">${hi ? 'जानकारी लोड हो रही है...' : 'Loading guide...'}</div>`, {
   size: 'lg', centeredZoom: true,
   footerHtml: `<a class="gpn-btn gpn-btn-outline gpn-btn-sm" href="${esc(resolvePage(entry.hash || ('digital/#' + key)))}" target="_blank" rel="noopener noreferrer">${hi ? 'पूरे पेज में खोलें' : 'Open Full Page'}</a><button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" onclick="GPN.ui.closeModal()">${hi ? 'बंद करें' : 'Close'}</button>`
  });
  const bodyEl = $('gpnModalBody'); if (!bodyEl) return;
  try {
   let clean = _policyCache[fp];
   if (!clean) {
    const resp = await fetch(resolveAsset(fp) + '?v=' + encodeURIComponent(U.VERSION || '2026.6.0'));
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    const doc = new DOMParser().parseFromString(await resp.text(), 'text/html');
    const root = doc.querySelector('main,.dh-article,.gpn-main,.gpn-container,article') || doc.body;
    root.querySelectorAll('script,style,header,footer,nav,.gpn-topbar-wrap,.gpn-topbar,.gpn-install-tray,.gpn-back-bar,.gpn-standalone-backbar,.dh-back-row').forEach((n) => n.remove());
    clean = _policyCache[fp] = root.innerHTML;
   }
   bodyEl.innerHTML = `<div class="gpn-policy-modal-content">${clean}</div>`;
   hydrateAssets(bodyEl); applyI18n(bodyEl); sweepBrokenImages(bodyEl);
   if (global.GPN && global.GPN.hydrateDynamicSocials) global.GPN.hydrateDynamicSocials(bodyEl);
  } catch (err) {
   bodyEl.innerHTML = '<div class="gpn-alert gpn-alert-warn">Could not load inline guide preview. Use <strong>Open Full Page</strong> below to read it directly.</div>';
  }
 }
 const helpIcon = (k) => `<button type="button" class="gpn-help-btn gpn-no-print" data-gpn-help="${esc(k)}" aria-label="Quick Help" title="Quick Help">!</button>`;
 let _activeHelp = null;
 function openHelp(tk) {
  _activeHelp = tk || 'home';
  const topics = buildHelp(), topic = topics[_activeHelp] || topics.home || { titleEn: 'Quick Help', en: [] };
  const hi = getLang() === 'hi', title = hi ? (topic.titleHi || topic.titleEn) : topic.titleEn, items = hi ? (topic.hi || topic.en || []) : (topic.en || []);
  const html = `<ul class="gpn-arrow-list" style="font-size:0.88rem">${items.map((l) => `<li>${l}</li>`).join('')}</ul><div class="gpn-policy-inline gpn-mt" style="padding-top:11px;border-top:1px solid rgba(56,189,248,0.2)">${['about','courses','contact','locate'].map((k) => `<a href="${esc(resolvePage('digital/#' + k))}" data-gpn-policy="${k}">${esc(hi ? (PMAP[k] && PMAP[k].labelHi) || k : (PMAP[k] && PMAP[k].label) || k)}</a>`).join('<span>•</span>')}<span>•</span><a href="${esc(URLS.WEBSITE)}" target="_blank" rel="noopener noreferrer">${esc(URLS.WEBSITE_LABEL)}</a></div>`;
  const bd = openModal(title, html, {
   titleHtml: r2Icon(URLS.NAV_HELP, 'nav-help', 'gpn-r2-ico-sm') + `<span>${esc(title)}</span>`,
   size: 'sm', centeredZoom: true,
   footerHtml: `<button type="button" class="gpn-btn gpn-btn-primary gpn-btn-sm" onclick="GPN.ui.closeModal()">${hi ? 'बंद करें' : 'Got It'}</button>`
  });
  if (bd) bd.dataset.gpnHelpModal = _activeHelp;
 }
 global.addEventListener('gpn:langchange', () => { const bd = $('gpnModalBackdrop'); if (bd && bd.dataset.gpnHelpModal) openHelp(bd.dataset.gpnHelpModal); });
 /* 04. PASSWORD SUBMIT HELPER */
 function wirePasswordForm(fId, curId, newId, confId, errId, btnId, reload) {
  const f = $(fId); if (!f) return;
  f.addEventListener('submit', async (e) => {
   e.preventDefault();
   const err = $(errId), cEl = curId ? $(curId) : null, nw = $(newId).value, cf = $(confId).value;
   err.textContent = '';
   if (nw.length < 8) { err.textContent = 'New password must be at least 8 characters.'; return; }
   if (nw !== cf) { err.textContent = 'Passwords do not match.'; return; }
   const btn = $(btnId); btn.disabled = true; btn.textContent = 'Updating...';
   const res = await global.GPN.api('auth.password.change', { currentPassword: cEl ? cEl.value : '', newPassword: nw });
   btn.disabled = false; btn.textContent = t('update_password', 'Update Password');
   if (!res.ok) { err.textContent = res.error || 'Could not update password.'; return; }
   const auth = global.GPN.auth;
   auth.setSession((res.data && res.data.token) || auth.getToken(), Object.assign({}, auth.getUser() || {}, (res.data && res.data.user) || {}, { mustChangePassword: false, hasDirectPassword: true }));
   closeModal(true); toast('Password updated successfully!', 'ok'); if (reload) global.location.reload();
  });
 }
 /* 05. A4 PDF & OBS-27 TREND CHART */
 function printPureWhitePdf(title, bodyHtml, opts = {}) {
  const win = global.open('', '_blank', 'width=860,height=920');
  if (!win) { toast('Please allow popups in your browser to print or save as PDF.', 'warn'); return; }
  const css = "@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;600;700;800&display=swap');@page{size:A4;margin:14mm}*{box-sizing:border-box}html,body{margin:0;padding:0;background:#FFF!important;color:#111827;font-family:'Segoe UI',Roboto,'Noto Sans Devanagari',Arial,sans-serif;font-size:13px;line-height:1.48}.wrap{max-width:790px;margin:0 auto;padding:18px 20px;background:#FFF}h1,h2,h3,h4{color:#0A192F;margin:0 0 8px;font-weight:800}a{color:#0A192F}.hdr{display:flex;align-items:center;justify-content:space-between;gap:14px;border-bottom:2px solid #0A192F;padding-bottom:10px;margin-bottom:14px}.hdr-left{display:flex;align-items:center;gap:12px}.hdr img{width:54px;height:54px;border-radius:50%;border:2px solid #0A192F;object-fit:cover}.box{border:1px solid #CBD5E1;border-radius:4px;padding:10px 12px;margin-bottom:12px;background:#FFF;break-inside:avoid}.meta{font-size:11.5px;color:#334155}table{width:100%;border-collapse:collapse;margin:10px 0;font-size:12.5px;background:#FFF}th,td{border:1px solid #CBD5E1;padding:7px 9px;text-align:left;background:#FFF;color:#111827;vertical-align:top}thead th{background:#FFF!important;color:#0A192F!important;font-weight:800;border-bottom:2px solid #0A192F!important}.no-print{display:flex;justify-content:flex-end;gap:8px;padding:10px 20px;border-bottom:1px solid #E2E8F0;background:#F8FAFC}.pbtn{padding:8px 16px;border-radius:4px;border:1px solid #0A192F;background:#FFF;color:#0A192F;font-weight:700;cursor:pointer}.pbtn-main{background:#0A192F;color:#FFF}@media print{.no-print{display:none!important}.wrap{padding:0}}";
  win.document.open();
  win.document.write(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title || 'Guided Path Noida Document')}</title><style>${css}${opts.extraCss || ''}</style></head><body><div class="no-print"><button class="pbtn pbtn-main" onclick="window.print()">Print / Save as PDF</button><button class="pbtn" onclick="window.close()">✕ Close</button></div><div class="wrap">${bodyHtml}</div></body></html>`);
  win.document.close();
 }
 function fmtChartX(raw) {
  const s = String(raw || '').trim(); if (!s) return '';
  const iso = s.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (iso) { const mo = parseInt(iso[2], 10) - 1; if (mo >= 0 && mo < 12) return `${iso[3]}-${MONTHS[mo]}`; }
  const ist = s.match(/(\d{1,2})-([A-Za-z]{3})(?:-\d{4})?/);
  if (ist) return `${pad2(parseInt(ist[1], 10))}-${ist[2][0].toUpperCase()}${ist[2].slice(1, 3).toLowerCase()}`;
  return s.length > 9 ? s.slice(0, 9) : s;
 }
 function renderSvgTrendChart(points, opts = {}) {
  const data = Array.isArray(points) ? points : [];
  if (!data.length) return '<div class="gpn-center gpn-muted">No test scores available yet for trend graph.</div>';
  const pm = Boolean(opts.printMode), W = 560, H = 208, padL = 42, padR = 26, padT = 20, padB = 38;
  const pW = W - padL - padR, pH = H - padT - padB;
  const aC = pm ? '#475569' : '#64748B', gC = pm ? '#E2E8F0' : 'rgba(56,189,248,0.16)', tC = pm ? '#111827' : '#CBD5E1', minC = pm ? '#0369A1' : '#38BDF8', majC = pm ? '#B45309' : '#FBBF24';
  const xAt = (i) => padL + (data.length === 1 ? pW / 2 : (i / (data.length - 1)) * pW);
  const yAt = (p) => padT + pH - (Math.max(0, Math.min(100, Number(p) || 0)) / 100) * pH;
  let grid = '', dots = '', xLbls = '', lastLabeled = -999;
  [0,25,50,75,100].forEach((v) => { const y = yAt(v).toFixed(1); grid += `<line x1="${padL}" y1="${y}" x2="${W-padR}" y2="${y}" stroke="${gC}" stroke-width="1"/><text x="${padL-7}" y="${Number(y)+3.5}" text-anchor="end" font-size="10" fill="${aC}">${v}%</text>`; });
  const majPts = [], lastX = xAt(data.length - 1), minGap = 58;
  data.forEach((pt, idx) => {
   const x = xAt(idx), y = yAt(pt.pct), isMaj = String(pt.type || '').toUpperCase() === 'MAJOR';
   if (isMaj) majPts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
   const lbl = fmtChartX(pt.date || pt.label || ('T' + (idx + 1)));
   dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${isMaj?5.5:4}" fill="${isMaj?majC:minC}" stroke="${pm?'#FFF':'#0A192F'}" stroke-width="1.5"><title>${esc((pt.label || lbl) + ': ' + Math.round(Number(pt.pct) || 0) + '% (' + (isMaj ? 'Major' : 'Minor') + ')')}</title></circle>`;
   const isLast = idx === data.length - 1, fits = (x - lastLabeled) >= minGap, room = isLast || ((lastX - x) >= minGap);
   if (idx === 0 || (isLast && fits) || (fits && room)) {
    const anc = idx === 0 && data.length > 1 ? 'start' : (isLast && data.length > 1 ? 'end' : 'middle');
    xLbls += `<text x="${x.toFixed(1)}" y="${H-12}" text-anchor="${anc}" font-size="9.5" fill="${tC}">${esc(lbl)}</text>`;
    lastLabeled = x;
   }
  });
  const allLine = data.map((pt, i) => `${xAt(i).toFixed(1)},${yAt(pt.pct).toFixed(1)}`).join(' ');
  return `<div style="width:100%;overflow:hidden"><svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block" role="img" aria-label="Minor and Major Test Performance Chart">${grid}<polyline fill="none" stroke="${minC}" stroke-opacity="0.48" stroke-width="2" points="${allLine}"/>${majPts.length > 1 ? `<polyline fill="none" stroke="${majC}" stroke-width="2.5" stroke-dasharray="5,3" points="${majPts.join(' ')}"/>` : ''}${dots}${xLbls}</svg><div style="display:flex;gap:14px;justify-content:center;font-size:0.78rem;color:${tC};margin-top:4px"><span><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${minC};margin-right:4px"></span>Minor Tests</span><span><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${majC};margin-right:4px"></span>Major Tests</span></div></div>`;
 }
 /* 06. OBS-16 IST DATE PICKER */
 const CAL_ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>';
 const DATE_RX = /(?:^|[^a-z])(attDate|otDate|plFrom|plTo|lvFrom|lvTo|doj|dob|startDate|endDate|fromDate|toDate|dueDate|paidDate|validFrom|validUntil|expiryDate|testDate|examDate|dateOfJoining|dateOfBirth)(?:$|[^a-z])/i;
 function injectDateCss() {
  if ($('gpnDatePickerStyles')) return;
  const st = document.createElement('style'); st.id = 'gpnDatePickerStyles';
  st.textContent = '.gpn-date-wrap{position:relative;display:flex;align-items:center;width:100%;min-width:0}.gpn-date-wrap>.gpn-input,.gpn-date-wrap>input{width:100%;padding-right:42px!important}.gpn-date-trigger{position:absolute;right:4px;top:50%;transform:translateY(-50%);width:34px;height:34px;border-radius:6px;border:1px solid rgba(56,189,248,0.42);background:linear-gradient(180deg,#122B4F,#09182E);color:#38BDF8;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;overflow:hidden;flex-shrink:0}.gpn-date-trigger:hover,.gpn-date-trigger:focus-within{border-color:#38BDF8;color:#FFF}.gpn-date-trigger svg{width:17px;height:17px;pointer-events:none}.gpn-date-native{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;border:0;margin:0;padding:0;font-size:16px;-webkit-appearance:none;appearance:none}.gpn-date-native::-webkit-calendar-picker-indicator{position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;opacity:0;cursor:pointer}';
  (document.head || document.documentElement).appendChild(st);
 }
 function isIstDateInput(inp) {
  if (!inp || inp.tagName !== 'INPUT' || inp.dataset.gpnDateEnhanced === '1' || inp.dataset.gpnNoDatepicker === '1' || inp.classList.contains('gpn-date-native')) return false;
  const rt = String(inp.getAttribute('type') || 'text').toLowerCase();
  if ((rt !== 'text' && rt !== '') || inp.readOnly || inp.disabled) return false;
  if (inp.hasAttribute('data-gpn-date') || inp.classList.contains('gpn-date-input')) return true;
  if (/dd[-\s/]?mmm[-\s/]?yyyy/i.test(String(inp.getAttribute('placeholder') || '')) || /^\d{1,2}-[A-Za-z]{3}-\d{4}$/.test(String(inp.value || '').trim())) return true;
  const lbl = (inp.id && document.querySelector('label[for="' + CSS.escape(inp.id) + '"]')) || (inp.closest('.gpn-field') && inp.closest('.gpn-field').querySelector('label'));
  if (lbl && /dd[-\s/]?mmm[-\s/]?yyyy/i.test(String(lbl.textContent || ''))) return true;
  return DATE_RX.test(String(inp.id || '') + ' ' + String(inp.name || ''));
 }
 function enhanceDateInput(inp) {
  if (!inp || inp.dataset.gpnDateEnhanced === '1' || !inp.parentNode) return null;
  injectDateCss(); inp.dataset.gpnDateEnhanced = '1';
  if (!inp.getAttribute('placeholder')) inp.setAttribute('placeholder', 'dd-MMM-yyyy');
  const wrap = document.createElement('div'); wrap.className = 'gpn-date-wrap';
  if (inp.style && inp.style.flex) wrap.style.flex = inp.style.flex;
  inp.parentNode.insertBefore(wrap, inp); wrap.appendChild(inp);
  const tr = document.createElement('span'); tr.className = 'gpn-date-trigger'; tr.title = 'Choose date from calendar'; tr.innerHTML = CAL_ICO;
  const nat = document.createElement('input'); nat.type = 'date'; nat.className = 'gpn-date-native'; nat.tabIndex = -1;
  nat.setAttribute('aria-label', inp.getAttribute('aria-label') || 'Choose date from calendar');
  const sync = () => { nat.value = istToIsoDate(inp.value) || istToIsoDate(todayISTStr()); };
  sync();
  nat.addEventListener('pointerdown', sync, { passive: true });
  nat.addEventListener('focus', sync);
  nat.addEventListener('click', () => { sync(); try { if (nat.showPicker) nat.showPicker(); } catch (e) {} });
  nat.addEventListener('change', () => { if (!nat.value) return; const f = isoToIstDate(nat.value); if (f) { inp.value = f; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); } });
  inp.addEventListener('change', sync);
  inp.addEventListener('blur', () => { const v = String(inp.value || '').trim(); if (/^\d{4}-\d{2}-\d{2}$/.test(v)) inp.value = isoToIstDate(v); sync(); });
  tr.appendChild(nat); wrap.appendChild(tr); return wrap;
 }
 function initDatePickers(root) {
  try { const sc = root || document.body; if (sc && sc.querySelectorAll) sc.querySelectorAll('input').forEach((i) => { if (isIstDateInput(i)) enhanceDateInput(i); }); } catch (e) {}
 }
 let _dpMo = null, _dpRaf = null;
 function startDpObs() {
  if (!document.body) return;
  initDatePickers(document.body);
  if (_dpMo || typeof MutationObserver !== 'function') return;
  _dpMo = new MutationObserver(() => { if (_dpRaf) return; _dpRaf = requestAnimationFrame(() => { _dpRaf = null; initDatePickers(document.body); }); });
  _dpMo.observe(document.body, { childList: true, subtree: true });
 }
 if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startDpObs, { once: true }); else startDpObs();
 /* 07. DELEGATED CLICKS */
 document.addEventListener('click', (e) => {
  const tBtn = e.target.closest('[data-gpn-teacher]');
  if (tBtn) { e.preventDefault(); e.stopPropagation(); openTeacherPopover(tBtn.getAttribute('data-gpn-teacher')); return; }
  const pBtn = e.target.closest('[data-gpn-policy]');
  if (pBtn && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); e.stopPropagation(); openPolicyModal(pBtn.getAttribute('data-gpn-policy')); return; }
  const hBtn = e.target.closest('[data-gpn-help]');
  if (hBtn) { e.preventDefault(); e.stopPropagation(); openHelp(hBtn.getAttribute('data-gpn-help')); return; }
  const pwBtn = e.target.closest('[data-pw-toggle]');
  if (pwBtn) { const inp = $(pwBtn.getAttribute('data-pw-toggle')); if (inp) { const isP = inp.type === 'password'; inp.type = isP ? 'text' : 'password'; pwBtn.innerHTML = isP ? EYE_X : EYE_O; } }
 });
 /* 08. EXPORT window.GPN_UI */
 const uiMethods = {
  esc, humanLabel, formatINR, formatDateIST, todayISTStr, istToIsoDate, isoToIstDate,
  enhanceDateInput, initDatePickers, computeDailyRangeValue, resolveCounterValue,
  isValidPhone10, cleanPhone10, classOptionsHtml, statusBadge, sanitizeRichHtml, sanitizeFooterHtml,
  toast, openModal, closeModal, openPolicyModal, openTeacherPopover, closeTeacherPopover,
  confirm: confirmDialog, helpIcon, openHelp, pwFieldHtml, imgWithFallback, r2Icon, svgFallback, sweepBrokenImages,
  contextualPolicyLinks,
  renderAppShell: (cfg) => (global.GPN_SHELL && global.GPN_SHELL.renderAppShell) ? global.GPN_SHELL.renderAppShell(cfg) : null,
  renderSvgTrendChart, printPureWhitePdf, printHtml: printPureWhitePdf,
  skeletonCards: (n) => '<div class="gpn-grid gpn-grid-3">' + Array.from({ length: n || 3 }).map(() => '<div class="gpn-skeleton gpn-skeleton-card"></div>').join('') + '</div>',
  skeletonRows: (n) => '<div>' + Array.from({ length: n || 4 }).map(() => '<div class="gpn-skeleton gpn-skeleton-line"></div>').join('') + '</div>',
  empty: (msg) => '<div class="gpn-center gpn-muted">' + esc(msg || 'No records found.') + '</div>',
  loading: (msg) => '<div class="gpn-center gpn-muted">' + esc(msg || 'Loading...') + '</div>'
 };
 global.GPN_UI = {
  isInSubfolder, resolveAsset, resolvePage, isEmbedMode, isHomePage, homeHref,
  parseISTDateMs, isWithinISTWindow, getToastWrap, syncBodyScrollLock,
  initDatePickers, enhanceDateInput, wirePasswordForm,
  openProfileModal: (o) => global.GPN_SHELL && global.GPN_SHELL.openProfileModal && global.GPN_SHELL.openProfileModal(o),
  openChangePasswordModal: (f, o) => global.GPN_SHELL && global.GPN_SHELL.openChangePasswordModal && global.GPN_SHELL.openChangePasswordModal(f, o),
  openReportErrorModal: (p, tb) => global.GPN_SHELL && global.GPN_SHELL.openReportErrorModal && global.GPN_SHELL.openReportErrorModal(p, tb),
  ui: uiMethods
 };
})(window);
