/* GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0)
 * File: gpn-hub/assets/core-shell.js | Phase 2 (File 7 of 8) | Exposes: window.GPN_SHELL
 * Topbar, Install Bar, OBS-30 Standalone Back Bar, 3-Zone Widgets, Marquee,
 * Dynamic Socials, 2-Line Footer, App Shell + OBS-31 Sorted Drawer, OBS-22 Zero
 * WhatsApp FAB, Domino/Scroll-Reveal, Ripple, Diagonal Arrow Guard & BackGuard. */
(function (global) {
 'use strict';
 const MAN = global.GPN_MANIFEST || {}, U = global.GPN_URLS || global.GPN_REGISTRY || {};
 const I18N = global.GPN_I18N || {}, UIM = global.GPN_UI || {}, UI = UIM.ui || {};
 const VER = String(MAN.APP_VERSION || U.VERSION || '2026.6.0');
 const URLS = U.URLS || {}, CHANNELS = U.OFFICIAL_CHANNELS || [], ZONES = U.WIDGET_ZONES || ['TOP','MIDDLE','BOTTOM'];
 const IOS_KEY = (U.STORAGE_KEYS && U.STORAGE_KEYS.IOS_INSTALL_TAPPED_KEY) || 'gpn_ios_install_tapped';
 const NO_BB = Array.isArray(MAN.NO_STANDALONE_BACKBAR_PAGES) ? MAN.NO_STANDALONE_BACKBAR_PAGES : ['home','portal','admin','estore'];
 const $ = (id) => document.getElementById(id), Q = (s, r) => (r || document).querySelector(s), QA = (s, r) => (r || document).querySelectorAll(s);
 const noop = () => {}, on = (el, ev, fn, o) => el && el.addEventListener(ev, fn, o);
 const t = I18N.t || ((k, fb) => (fb !== undefined ? fb : k)), getLang = I18N.getLang || (() => 'en');
 const setLang = I18N.setLang || noop, applyI18n = I18N.applyI18nToDom || noop, langSw = I18N.renderLangSwitchHtml || (() => '');
 const { esc = (v) => String(v ?? ''), humanLabel: hLbl = (v) => String(v || '-'), toast = noop, openModal = noop, closeModal = noop, openHelp = noop, r2Icon: r2Ico = () => '', imgWithFallback: imgFb = () => '', svgFallback: svgFb = () => '', sweepBrokenImages: sweepImg = noop, sanitizeRichHtml: cleanRich = (h) => esc(h) } = UI;
 const syncLock = UIM.syncBodyScrollLock || noop, inWin = UIM.isWithinISTWindow || (() => true);
 const inSub = U.isInSubfolder || (() => /\/digital(\/|$)/i.test(String(global.location.pathname || '')));
 const resAsset = U.resolveAsset || ((p) => String(p || '')), resPage = U.resolvePage || ((p) => String(p || './index.html'));
 const isEmbed = U.isEmbedMode || (() => false), isHome = U.isHomePage || (() => false), homeHref = U.homeHref || (() => resPage('index.html'));
 const ver = () => String((global.GPN && global.GPN.VERSION) || VER);
 const extA = ' target="_blank" rel="noopener noreferrer"';
 const mk = (tg, id, cls) => { const e = document.createElement(tg); if (id) e.id = id; if (cls) e.className = cls; return e; };
 const btn = (cls, id, html, ex = '') => `<button type="button" class="gpn-btn ${cls}"${id ? ` id="${id}"` : ''}${ex ? ' ' + ex : ''}>${html}</button>`;
 const tbA = (href, ico, fk, lk, fb, cls, nk, ext) => `<a class="gpn-nav-ico-btn with-lbl${cls ? ' ' + cls : ''}"${nk ? ` data-nav-key="${nk}"` : ''} href="${esc(href)}"${ext ? extA : ''} title="${esc(fb)}" aria-label="${esc(fb)}">${imgFb(ico,fk,fb)}<span class="gpn-nav-ico-lbl" data-i18n="${lk}">${esc(t(lk,fb))}</span></a>`;
 const callAcct = (fn, a, b) => {
  const m = global.GPN_MODALS || {};
  if (typeof m[fn] === 'function') return m[fn](a, b);
  toast('Loading account dialog...', 'info');
 };
 /* 01. TOPBAR, INSTALL BAR & HOME NAV (Suppressed in ?embed=1) */
 let _tbObs = null;
 function syncTopbarHeightVar() {
  const el = Q('.gpn-topbar-wrap,.gpn-topbar'); if (!el) return;
  const h = Math.ceil(el.getBoundingClientRect().height || 0);
  if (h > 40) document.documentElement.style.setProperty('--gpn-topbar-h', (h + 6) + 'px');
 }
 const hasIosInstallTapped = () => { try { return localStorage.getItem(IOS_KEY) === '1'; } catch (e) { return false; } };
 const markIosInstallTapped = () => { try { localStorage.setItem(IOS_KEY, '1'); } catch (e) {} };
 function openIosInstallGuideModal() {
  const hi = getLang() === 'hi', ttl = hi ? 'GPN Central HUB ऐप इंस्टॉल करें' : 'Install GPN Central HUB App';
  const st = hi ? ['<strong>Share (□↑)</strong> आइकन पर टैप करें।','<strong>"Add to Home Screen"</strong> चुनें।','ऊपर दाईं ओर <strong>"Add"</strong> पर टैप करें।'] : ['Tap the <strong>Share (□↑)</strong> icon in Safari.','Scroll down and tap <strong>"Add to Home Screen"</strong>.','Tap <strong>"Add"</strong> to launch full-screen anytime.'];
  openModal(ttl, `<p class="gpn-muted" style="margin-top:0">${hi ? 'iPhone/iPad में 3 चरणों से ऐप जोड़ें:' : 'Add GPN Central HUB to Home Screen in 3 taps:'}</p><ol style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:8px;font-size:0.89rem">${st.map((s) => `<li>${s}</li>`).join('')}</ol>`, { titleHtml: r2Ico(URLS.NAV_INSTALL,'instal','gpn-r2-ico-sm') + `<span>${esc(ttl)}</span>`, size: 'sm', centeredZoom: true, footerHtml: btn('gpn-btn-primary gpn-btn-sm', '', hi ? 'समझ गया' : 'Got It', 'onclick="GPN.ui.closeModal()"') });
 }
 function syncTopbarActiveState() {
  const h = String(global.location.hash || '').replace(/^#/, '').toLowerCase(), dig = inSub(), hm = isHome();
  QA('.gpn-nav-ico-btn[data-nav-key]').forEach((el) => { const k = el.dataset.navKey; el.classList.toggle('is-active', (k === 'home' && hm) || (dig && k === h)); });
 }
 function syncTopbarInstallState() {
  const p = global.GPN && global.GPN.pwa, st = p ? p.isStandalone() : (global.matchMedia('(display-mode: standalone)').matches || global.navigator.standalone === true);
  const ios = p ? p.isIOS() : false, nat = p ? p.hasNativePrompt() : false, tap = hasIosInstallTapped();
  const blk = isEmbed() || document.body.classList.contains('exam-room-active') || st;
  QA('.gpn-install-tray').forEach((e) => e.classList.toggle('gpn-hidden', blk || !((!ios && nat) || (ios && !tap))));
  QA('.gpn-nav-ico-btn.is-ios-install').forEach((e) => e.classList.toggle('gpn-hidden', blk || !(ios && tap)));
  requestAnimationFrame(syncTopbarHeightVar);
 }
 function wireGlobalHomeNavigation() {
  if (isHome()) return;
  const target = homeHref();
  QA('.gpn-topbar .gpn-brand').forEach((b) => {
   if (b.dataset.gpnHomeWired === '1') return;
   b.dataset.gpnHomeWired = '1'; b.classList.add('gpn-brand-home'); b.setAttribute('role','link'); b.setAttribute('tabindex','0');
   const go = (ev) => { if (!(ev && ev.target && ev.target.closest('a,button')) && !document.body.classList.contains('exam-room-active')) global.location.href = target; };
   on(b, 'click', go); on(b, 'keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(ev); } });
  });
  if (!isEmbed()) {
   const act = Q('.gpn-topbar:not(.gpn-topbar-2row) .gpn-topbar-actions');
   if (act && !Q('a[href*="index.html"]', act)) {
    const a = mk('a', '', 'gpn-btn gpn-btn-outline gpn-btn-sm'); a.href = target;
    a.innerHTML = r2Ico(URLS.NAV_HOME,'nav-home','gpn-r2-ico-xs') + ' <span class="gpn-hide-xs">Home</span>';
    act.insertBefore(a, act.firstChild);
   }
  }
 }
 function renderTopbar(targetId, opts = {}) {
  const host = typeof targetId === 'string' ? $(targetId) : targetId; if (!host) return null;
  if (isEmbed()) { host.innerHTML = ''; host.classList.add('gpn-hidden'); return null; }
  const hm = isHome(), hmUrl = hm ? '#top' : homeHref();
  host.classList.add('gpn-topbar-wrap', 'gpn-no-print');
  host.innerHTML = `<header class="gpn-topbar gpn-topbar-2row"><div class="gpn-tb-row1"><a class="gpn-brand${hm ? '' : ' gpn-brand-home'}" href="${esc(hmUrl)}" title="GPN Central HUB"><img src="${esc(resAsset(URLS.HUB_EMBLEM || 'assets/icons/hub-emblem.png'))}" alt="GPN Central HUB" class="gpn-logo-circle" data-fallback-key="logo" loading="eager" decoding="sync" fetchpriority="high" onerror="this.onerror=null;this.dataset.gpnFbApplied='1';this.src='${svgFb('logo')}'"><div class="gpn-brand-text"><div class="gpn-brand-title" data-i18n="app_name">${esc(t('app_name','GPN Central HUB'))}</div><div class="gpn-brand-sub" data-i18n="app_sub">${esc(t('app_sub','(Guided Path Noida - Serving since 2019)'))}</div></div></a><div class="gpn-tb-r1-right"><button type="button" class="gpn-nav-ico-btn with-lbl is-r1-help" data-gpn-help="${esc(opts.helpTopic || 'home')}" title="Quick Help" aria-label="Help">${imgFb(URLS.NAV_HELP,'nav-help','Help')}<span class="gpn-nav-ico-lbl" data-i18n="tb_help">${esc(t('tb_help','Help'))}</span></button></div></div><div class="gpn-tb-row2" id="gpnTopbarRow2"><div class="gpn-tb-r2-left">${langSw()}<span class="gpn-tb-divider" aria-hidden="true"></span></div><div class="gpn-tb-r2-right">${tbA(URLS.WEBSITE,URLS.NAV_WEBSITE,'nav-website','tb_website','Website','','',1)}${tbA(resPage('digital/#about'),URLS.NAV_ABOUT,'about-us','tb_about','About','','about')}${tbA(resPage('digital/#contact'),URLS.NAV_CONTACT,'contact-us','tb_contact','Contact','','contact')}${tbA(resPage('digital/#locate'),URLS.NAV_LOCATE,'locate-us','tb_locate','Locate','','locate')}<span class="gpn-tb-divider" aria-hidden="true"></span>${tbA(hmUrl,URLS.NAV_HOME,'nav-home','tb_home','Home','is-home','home')}<button type="button" class="gpn-nav-ico-btn with-lbl is-ios-install gpn-hidden" data-gpn-install-trigger="1" title="Install App" aria-label="Install App">${imgFb(URLS.NAV_INSTALL,'instal','Install App')}<span class="gpn-nav-ico-lbl" data-i18n="tb_install">${esc(t('tb_install','Install'))}</span></button></div></div></header><div class="gpn-install-tray gpn-hidden" id="gpnInstallTray"><button type="button" class="gpn-install-btn" id="btnInstallApp" data-gpn-install-trigger="1">${imgFb(URLS.NAV_INSTALL,'instal','Install App','gpn-install-ico')}<span class="gpn-install-sep" aria-hidden="true"></span><span class="gpn-install-copy"><span class="gpn-install-title" data-i18n="install_app">${esc(t('install_app','Install GPN Central HUB App'))}</span><span class="gpn-install-sub" data-i18n="install_auto_hide">${esc(t('install_auto_hide','Disappears automatically once installed'))}</span></span></button></div>`;
  sweepImg(host); applyI18n(host); syncTopbarActiveState(); syncTopbarInstallState(); syncTopbarHeightVar();
  if (typeof ResizeObserver === 'function') { if (_tbObs) try { _tbObs.disconnect(); } catch (e) {} _tbObs = new ResizeObserver(syncTopbarHeightVar); _tbObs.observe(host); }
  return host;
 }
 on(global, 'hashchange', syncTopbarActiveState); on(global, 'resize', syncTopbarHeightVar, { passive: true });
 /* 02. OBS-30 STANDALONE FIXED BOTTOM BACK BAR (Suppressed in ?embed=1 & 5-Icon Pages) */
 function initStandaloneBackBar() {
  if (isEmbed() || isHome()) return;
  const pk = String((document.body && document.body.getAttribute('data-gpn-page')) || (global.GPN_BOOT && global.GPN_BOOT.pageKey) || '').trim().toLowerCase();
  if (NO_BB.includes(pk) || document.body.classList.contains('gpn-has-bottom-nav') || $('gpnBottomNav') || $('gpnStandaloneBackBar')) return;
  const hi = getLang() === 'hi', digSub = inSub() && !/\/digital\/?(index\.html)?$/i.test(String(global.location.pathname || ''));
  const bar = mk('div', 'gpnStandaloneBackBar', 'gpn-standalone-backbar gpn-no-print');
  bar.innerHTML = `<a class="gpn-btn gpn-btn-outline gpn-btn-sm" href="${esc(digSub ? resPage('digital/index.html') : homeHref())}">${esc(digSub ? t('back_hub', hi ? '« इन्फो हब पर लौटें' : '« Back to Info Hub') : t('back_home', hi ? '« होम पर लौटें' : '« Back to Home'))}</a>`;
  document.body.appendChild(bar); document.body.classList.add('gpn-has-standalone-backbar');
 }
 /* 03. 3-ZONE WIDGETS, MARQUEE, DYNAMIC SOCIALS & 2-LINE FOOTER */
 function parseArr(raw) {
  if (Array.isArray(raw)) return raw;
  const s = String(raw || '').trim(); if (!s) return [];
  if (s.startsWith('[')) { try { const a = JSON.parse(s); return Array.isArray(a) ? a : []; } catch (e) {} }
  return s.split(',').map((x) => x.trim()).filter(Boolean);
 }
 function injectHtmlWithScripts(box, html) {
  box.innerHTML = html;
  Array.from(QA('script', box)).forEach((os) => {
   const ns = mk('script'); Array.from(os.attributes).forEach((a) => ns.setAttribute(a.name, a.value));
   if (os.textContent) ns.textContent = os.textContent;
   os.parentNode.replaceChild(ns, os);
  });
  sweepImg(box);
 }
 function renderWidgetZone(el, b, pKey, zKey) {
  if (!el) return;
  const list = (b && Array.isArray(b.widgets) && b.widgets.length) ? b.widgets : ((b && Array.isArray(b.banners)) ? b.banners : []);
  const pk = String(pKey || 'HOMEPAGE').trim().toUpperCase(), zk = String(zKey || 'TOP').trim().toUpperCase();
  const items = list.filter((w) => {
   if (!w || String(w.Status || w.status || 'ACTIVE').trim().toUpperCase() !== 'ACTIVE' || !inWin(w.Start_Date || w.startDate, w.End_Date || w.endDate)) return false;
   if (!String(w.HTML_Code || w.Custom_HTML || w.Content_HTML || w.html || '').trim()) return false;
   const ps = parseArr(w.Target_Pages_JSON || w.Target_Pages || w.pages).map((x) => String(x).toUpperCase());
   const zs = parseArr(w.Target_Zones_JSON || w.Target_Zones || w.Zone || w.zone).map((x) => String(x).toUpperCase());
   return (ps.includes('ALL') || ps.includes(pk)) && zs.includes(zk);
  }).sort((x, y) => Number(x.Display_Order ?? x.Sort_Order ?? x.sortOrder ?? 50) - Number(y.Display_Order ?? y.Sort_Order ?? y.sortOrder ?? 50));
  if (!items.length) { el.innerHTML = ''; el.classList.add('gpn-hidden'); return; }
  el.innerHTML = ''; el.classList.remove('gpn-hidden');
  items.forEach((w) => {
   const mode = String(w.Render_Mode || w.Display_Mode || w.mode || 'RAW_HTML').trim().toUpperCase();
   const code = String(w.HTML_Code || w.Custom_HTML || w.Content_HTML || w.html || '').trim();
   const blk = mk('div', '', 'gpn-widget-block'); blk.dataset.widgetId = String(w.Banner_ID || w.Widget_ID || w.id || '');
   if (mode === 'MARQUEE') { blk.innerHTML = `<div class="gpn-marquee-bar" style="--gpn-marquee-dur:${Math.max(18, Math.min(55, Math.round((code.replace(/<[^>]+>/g, '').length + 20) * 0.24)))}s"><div class="gpn-marquee-track"><span class="gpn-marquee-item">${code}</span></div></div>`; sweepImg(blk); }
   else injectHtmlWithScripts(blk, code);
   el.appendChild(blk);
  });
 }
 function initWidgets(pKey, opts = {}) {
  if (isEmbed()) return;
  const z = { TOP: $(opts.topId || 'gpnZoneTop'), MIDDLE: $(opts.middleId || 'gpnZoneMiddle'), BOTTOM: $(opts.bottomId || 'gpnZoneBottom') };
  const paint = (b) => ZONES.forEach((k) => z[k] && renderWidgetZone(z[k], b, pKey, k));
  global.GPN && global.GPN.getCachedPublicBundle && paint(global.GPN.getCachedPublicBundle());
  global.GPN && global.GPN.getPublicBundle && global.GPN.getPublicBundle({ onFresh: (f, ch) => ch && paint(f) });
 }
 function renderMarquee(bar, b) {
  if (!bar) return;
  const items = ((b && Array.isArray(b.announcements)) ? b.announcements : []).filter((a) => String(a.Display_Mode || '').trim().toUpperCase() === 'MARQUEE' || parseArr(a.Target_Surfaces_JSON).some((s) => String(s || '').trim().toUpperCase() === 'TOP_MARQUEE'));
  if (!items.length) { bar.classList.add('gpn-hidden'); bar.innerHTML = ''; return; }
  let ch = 0;
  const parts = items.map((a) => {
   const ttl = String(a.Title || '').trim(), msg = cleanRich(a.Message || ''), cu = String(a.CTA_URL || '').trim(), cl = String(a.CTA_Label || '').trim(), pr = String(a.Priority || '').trim().toUpperCase();
   const bdg = (a.Is_Pinned === true || String(a.Is_Pinned || '').toUpperCase() === 'TRUE') ? '<span class="gpn-marquee-badge">PINNED</span>' : ((pr === 'URGENT' || pr === 'HIGH') ? `<span class="gpn-marquee-badge">${esc(pr)}</span>` : '');
   ch += ttl.length + String(a.Message || '').replace(/<[^>]+>/g, '').length + cl.length + 12;
   return `<span class="gpn-marquee-item">${bdg}${ttl ? `<strong>${esc(ttl)}:</strong> ` : ''}<span>${msg}</span>${(cu && /^https:\/\//i.test(cu) && cl) ? ` <a href="${esc(cu)}"${extA}>${esc(cl)}</a>` : ''}</span>`;
  });
  bar.style.setProperty('--gpn-marquee-dur', Math.max(18, Math.min(55, Math.round(ch * 0.24))) + 's');
  bar.innerHTML = '<div class="gpn-marquee-track">' + parts.join('<span class="gpn-marquee-sep">✦</span>') + '</div>';
  bar.classList.remove('gpn-hidden');
 }
 function initMarquee(targetId, opts = {}) {
  if (opts.disabled || isEmbed()) return;
  let bar = targetId ? $(targetId) : $('gpnMarqueeBar');
  if (!bar) {
   const anc = Q('.gpn-topbar-wrap,.gpn-topbar'); if (!anc || !anc.parentNode) return;
   bar = mk('div', 'gpnMarqueeBar', 'gpn-marquee-bar gpn-no-print gpn-hidden'); bar.setAttribute('role','region'); bar.setAttribute('aria-label','Important Announcements');
   anc.parentNode.insertBefore(bar, anc.nextSibling);
  }
  global.GPN && global.GPN.getCachedPublicBundle && renderMarquee(bar, global.GPN.getCachedPublicBundle());
  global.GPN && global.GPN.getPublicBundle && global.GPN.getPublicBundle({ onFresh: (f, ch) => (ch || !bar.innerHTML) && renderMarquee(bar, f) });
 }
 const SOC_MAP = { youtube:'youtube.png', whatsapp:'whatsapp.png', 'whatsapp-channel':'whatsapp-channel.png', 'whatsapp-catalogue':'whatsapp.png', instagram:'instagram.png', 'instagram-dm':'instagram-messenger.png', facebook:'facebook.png', 'facebook-group':'facebook-group.png', messenger:'facebook-messenger.png', threads:'threads.png', x:'x.png', pinterest:'pinterest.png', 'google-business':'google-business-profile.png', 'google-reviews':'google-reviews.png', 'google-maps':'google-maps.png' };
 function renderSocials(el, socials) {
  const mode = String(el.getAttribute('data-gpn-dynamic-socials') || 'cards').trim().toLowerCase(), fb = el.getAttribute('data-gpn-official-fallback') === '1';
  let list = Array.isArray(socials) ? socials.filter((s) => s && String(s.Status || 'ACTIVE').toUpperCase() === 'ACTIVE' && s.URL) : [];
  if (fb && (!list.length || (list.length <= 4 && list.every((s) => /^LK000[1-4]$/i.test(String(s.Social_ID || '')))))) list = CHANNELS;
  if (!list.length) { el.innerHTML = ''; el.classList.add('gpn-hidden'); return; }
  el.classList.remove('gpn-hidden');
  el.innerHTML = `<div class="${mode === 'cards' ? 'gpn-social-card-grid' : 'gpn-social-strip'}">` + list.map((s) => {
   const pk = String(s.Icon_Type || s.Platform || 'website').toLowerCase().replace(/\s+/g, '-'), c = String(s.Icon_URL || '').trim();
   const src = (c && /^https:\/\/assets\.guidedpathnoida\.in/i.test(c)) ? (U.r2Url ? U.r2Url(c) : c) : (SOC_MAP[pk] ? (U.r2SocialUrl ? U.r2SocialUrl(SOC_MAP[pk]) : ((URLS.SOCIAL_ICON_BASE || '') + SOC_MAP[pk])) : '');
   const img = src ? imgFb(src, pk, s.Label || s.Platform || 'Channel') : `<img src="${svgFb(pk)}" alt="${esc(s.Label || s.Platform || 'Channel')}" loading="lazy" decoding="async">`;
   return mode === 'cards' ? `<a class="gpn-social-card" href="${esc(s.URL)}"${extA}>${img}<div style="min-width:0"><span class="gpn-social-card-title">${esc(s.Label || s.Platform)}</span><span class="gpn-social-card-desc">${esc(s.Platform || 'Official Channel')}</span></div></a>` : `<a class="gpn-social-pill" href="${esc(s.URL)}"${extA} title="${esc(s.Label || s.Platform)}">${img}<span>${esc(s.Label || s.Platform)}</span></a>`;
  }).join('') + '</div>';
  sweepImg(el);
 }
 function hydrateDynamicSocials(root) {
  const tgts = Array.from(QA('[data-gpn-dynamic-socials]', root)); if (!tgts.length) return;
  if (global.GPN && global.GPN.getCachedPublicBundle) { const cs = ((global.GPN.getCachedPublicBundle() || {}).footer || {}).socials || []; tgts.forEach((e) => renderSocials(e, cs)); }
  if (global.GPN && global.GPN.getPublicBundle) global.GPN.getPublicBundle({ onFresh: (f) => { const ls = ((f || {}).footer || {}).socials || []; tgts.forEach((e) => document.contains(e) && renderSocials(e, ls)); } });
 }
 function initFooter(targetId, opts = {}) {
  const el = $(targetId || 'gpnFooter'); if (!el) return;
  if (isEmbed()) { el.innerHTML = ''; el.classList.add('gpn-hidden'); return; }
  el.innerHTML = `<div class="gpn-fixed-footer-anchor">${opts.hideReport !== true ? `<div class="gpn-report-strip"><button type="button" class="gpn-report-link" data-gpn-report-trigger="Footer">${r2Ico(URLS.ICON_ERROR_REPORTS,'icon-error-reports','gpn-r2-ico-xs')}<span data-i18n="menu_report">${esc(t('menu_report','Having trouble? Report an issue'))}</span></button></div>` : ''}<div class="gpn-serving-line"><a href="${esc(URLS.WEBSITE)}"${extA}>Guided Path Noida</a>, serving since 2019</div></div>`;
  sweepImg(el);
 }
 /* 04. UNIFIED PWA APP SHELL & OBS-31 STRICT SORTED SLIDE-OUT DRAWER */
 const shIco = (it) => (it && it.iconUrl) ? r2Ico(it.iconUrl, it.fallbackKey || it.id || 'logo', 'gpn-r2-ico-sm') : `<span>${esc((it && it.icon) || '•')}</span>`;
 const dItem = (x) => x ? (x.href ? `<a class="gpn-drawer-item" href="${esc(x.href)}"${x.external ? extA : ''}>${shIco(x)}<span>${esc(x.label)}</span></a>` : `<button type="button" class="gpn-drawer-item" data-shell-id="${esc(x.id)}">${shIco(x)}<span>${esc(x.label)}</span></button>`) : '';
 const dLink = (href, ico, fk, lbl, ext) => `<a class="gpn-drawer-item" href="${esc(href)}"${ext ? extA : ''}>${r2Ico(ico,fk,'gpn-r2-ico-sm')}<span>${esc(lbl)}</span></a>`;
 const dBtn = (id, ico, fk, lbl, cls, ex) => `<button type="button" class="gpn-drawer-item${cls ? ' ' + cls : ''}" id="${id}">${r2Ico(ico,fk,'gpn-r2-ico-sm')}${ex || `<span>${esc(lbl)}</span>`}</button>`;
 function renderAppShell(cfg = {}) {
  if (isEmbed()) return null;
  const auth = global.GPN && global.GPN.auth, push = global.GPN && global.GPN.push;
  const user = cfg.user || (auth && auth.getUser()) || {}, items = Array.isArray(cfg.items) ? cfg.items : [], extras = Array.isArray(cfg.drawerItems) ? cfg.drawerItems : [];
  const onSelect = typeof cfg.onSelect === 'function' ? cfg.onSelect : noop;
  document.body.classList.add('gpn-has-bottom-nav');
  if ($('gpnStandaloneBackBar')) { $('gpnStandaloneBackBar').remove(); document.body.classList.remove('gpn-has-standalone-backbar'); }
  ['gpnBottomNav','gpnDrawerBackdrop','gpnMenuDrawer'].forEach((id) => $(id) && $(id).remove());
  const rail = cfg.railId ? $(cfg.railId) : null;
  if (rail) {
   const rRow = (it) => it.href ? `<a class="gpn-nav-btn" href="${esc(it.href)}"${it.external ? extA : ''}>${shIco(it)}<span>${esc(it.label)}</span></a>` : `<button type="button" class="gpn-nav-btn" data-shell-id="${esc(it.id)}">${shIco(it)}<span>${esc(it.label)}</span>${it.badge ? `<span class="gpn-nav-badge" data-badge-for="${esc(it.id)}">${esc(it.badge)}</span>` : ''}</button>`;
   rail.innerHTML = `<div class="gpn-rail-section">${esc(cfg.railTitle || 'Navigation')}</div>${items.map(rRow).join('')}${extras.length ? `<div class="gpn-rail-section">Quick Links</div>${extras.filter((x) => x && (x.href || x.id)).map(rRow).join('')}` : ''}`;
   sweepImg(rail);
  }
  const bItems = (Array.isArray(cfg.bottomItems) && cfg.bottomItems.length) ? cfg.bottomItems.slice(0, 4) : items.slice(0, 4);
  const bnav = mk('nav', 'gpnBottomNav', 'gpn-bottom-nav gpn-no-print'); bnav.setAttribute('aria-label', 'App Navigation');
  bnav.innerHTML = bItems.map((it) => {
   const ico = it.iconUrl ? r2Ico(it.iconUrl, it.fallbackKey || it.id || 'logo', 'gpn-r2-ico-sm') : `<span class="gpn-bnav-ico">${esc(it.icon || '•')}</span>`;
   return it.href ? `<a class="gpn-bnav-btn" href="${esc(it.href)}"${it.external ? extA : ''}>${ico}<span class="gpn-bnav-lbl">${esc(it.shortLabel || it.label)}</span></a>` : `<button type="button" class="gpn-bnav-btn" data-shell-id="${esc(it.id)}">${ico}<span class="gpn-bnav-lbl">${esc(it.shortLabel || it.label)}</span>${it.badge ? `<span class="gpn-bnav-badge" data-badge-for="${esc(it.id)}">${esc(it.badge)}</span>` : ''}</button>`;
  }).join('') + `<button type="button" class="gpn-bnav-btn" id="gpnOpenMenuBtn"><span class="gpn-bnav-ico">☰</span><span class="gpn-bnav-lbl">${esc(cfg.moreLabel || t('nav_menu','Menu'))}</span></button>`;
  document.body.appendChild(bnav); sweepImg(bnav);
  /* OBS-31 Strict Sorted Drawer: #1 Home -> Portal/Study -> Info/External -> Account/Controls */
  const ovf = items.slice(4), isStaff = ['SUPER_ADMIN','ADMIN','TEACHER'].includes(String(user.role || '').toUpperCase());
  const isDup = (x) => { const h = String((x && x.href) || '').toLowerCase(), id = String((x && x.id) || '').toLowerCase(), l = String((x && x.label) || '').toLowerCase(); return (h.includes('index.html') && !h.includes('digital')) || /schedule\.html|resources\.html|digital\//.test(h) || (h.includes('guidedpathnoida.in') && !h.includes('my.guidedpathnoida.in')) || ['home','schedule','resources','hubs','digital','website'].includes(id) || /live class schedule|resources hub|rules & info/.test(l); };
  const custom = extras.filter((x) => x && !isDup(x)), vault = custom.find((x) => /vault|receipt/i.test(`${x.id || ''} ${x.label || ''}`));
  const dHtml = [
   dLink(homeHref(), URLS.NAV_HOME, 'nav-home', t('nav_home','Home')), '<hr class="gpn-divider">',
   ovf.map(dItem).join(''),
   dLink(resPage('schedule.html'), URLS.ICON_CLASS_SCHEDULES, 'icon-class-schedules', 'Live Class Schedule'),
   vault ? dItem(vault) : '', custom.filter((x) => x !== vault).map(dItem).join(''),
   dLink(resPage('resources.html'), URLS.ICON_STUDY_FILES, 'icon-study-files', t('menu_hubs','Resources Hub')), '<hr class="gpn-divider">',
   dLink(resPage('digital/index.html'), URLS.ICON_INFO_ABOUT, 'info-about', t('menu_digital','Rules & Info Hub')),
   dLink(URLS.WEBSITE, URLS.NAV_WEBSITE, 'nav-website', URLS.WEBSITE_LABEL, 1), '<hr class="gpn-divider">',
   (user && user.userId) ? dBtn('gpnDrawerProfileBtn', URLS.ICON_PROFILE, 'icon-profile', t('menu_profile','My Profile & Password')) : '',
   (user && user.userId) ? dBtn('gpnDrawerPushBtn', URLS.ICON_ANNOUNCEMENTS, 'icon-announcements', '', '', `<span style="flex:1">${esc(t('menu_alerts','App Notifications'))}</span><span id="gpnDrawerPushTag" class="gpn-txt-muted" style="font-size:0.74rem;font-weight:700">...</span>`) : '',
   `<div class="gpn-between" style="padding:6px 2px"><span class="gpn-muted" style="font-weight:600">Language / भाषा</span>${langSw()}</div>`,
   dBtn('gpnDrawerHelpBtn', URLS.NAV_HELP, 'nav-help', t('menu_help','Quick Help Guide')),
   !isStaff ? dBtn('gpnDrawerReportBtn', URLS.ICON_ERROR_REPORTS, 'icon-error-reports', t('menu_report','Having trouble? Report an issue')) : '',
   (user && user.userId) ? dBtn('gpnDrawerLogoutBtn', URLS.ICON_LOGOUT, 'icon-logout', t('logout','Logout'), 'danger') : ''
  ].join('');
  const bd = mk('div', 'gpnDrawerBackdrop', 'gpn-drawer-backdrop gpn-no-print'), dr = mk('aside', 'gpnMenuDrawer', 'gpn-drawer gpn-no-print');
  dr.setAttribute('aria-label', 'Menu Drawer');
  dr.innerHTML = `<div class="gpn-drawer-head"><a class="gpn-brand gpn-brand-home" href="${esc(homeHref())}" style="text-decoration:none"><img src="${esc(resAsset(URLS.HUB_EMBLEM || 'assets/icons/hub-emblem.png'))}" alt="GPN Central HUB" data-fallback-key="logo"><div class="gpn-brand-text"><div class="gpn-brand-title">GPN Central HUB</div><div class="gpn-brand-sub" data-gpn-version>v${esc(ver())}</div></div></a>${btn('gpn-btn-outline gpn-btn-sm','gpnDrawerCloseBtn','✕','aria-label="Close menu"')}</div><div class="gpn-drawer-body">${user && user.userId ? `<div class="gpn-drawer-profile"><div style="font-weight:700;color:var(--gpn-cyan-bright);font-size:1rem">${esc(user.fullName || user.displayName || user.name || user.userId)}</div><div class="gpn-muted" style="font-size:0.8rem;margin-top:2px">${esc(user.userId)} &middot; ${esc(hLbl(user.role))}${user.className ? ` &middot; ${esc(user.className)}` : ''}</div></div>` : ''}${dHtml}</div>`;
  document.body.appendChild(bd); document.body.appendChild(dr); sweepImg(dr);
  const syncPT = async () => { const tg = $('gpnDrawerPushTag'); if (!tg || !push) return; const onS = await push.isSubscribed(); tg.textContent = onS ? 'ON' : 'OFF'; tg.className = onS ? 'gpn-txt-ok' : 'gpn-txt-muted'; };
  const openDrawer = () => { bd.classList.add('open'); dr.classList.add('open'); syncLock(); syncPT(); };
  const closeDrawer = () => { bd.classList.remove('open'); dr.classList.remove('open'); syncLock(); };
  on($('gpnOpenMenuBtn'),'click',openDrawer); on($('gpnDrawerCloseBtn'),'click',closeDrawer); on(bd,'click',closeDrawer);
  on($('gpnDrawerPushBtn'),'click',async () => { if (!push) return; const b = $('gpnDrawerPushBtn'); b.disabled = true; await push.toggle(); b.disabled = false; syncPT(); });
  on($('gpnDrawerProfileBtn'),'click',() => { closeDrawer(); callAcct('openProfileModal'); });
  on($('gpnDrawerHelpBtn'),'click',() => { closeDrawer(); openHelp(cfg.helpTopic || 'home'); });
  on($('gpnDrawerReportBtn'),'click',() => { closeDrawer(); callAcct('openReportErrorModal', cfg.pageName || document.title, 'Menu'); });
  on($('gpnDrawerLogoutBtn'),'click',() => { closeDrawer(); global.GPN && global.GPN.auth && global.GPN.auth.logout(); });
  const setActive = (id) => QA('[data-shell-id]').forEach((el) => el.classList.toggle('active', el.dataset.shellId === id));
  [rail, bnav, dr].forEach((r) => r && QA('[data-shell-id]', r).forEach((b) => on(b, 'click', () => { closeDrawer(); setActive(b.dataset.shellId); onSelect(b.dataset.shellId); })));
  return { openDrawer, closeDrawer, setActive, updateBadge(id, c) { QA(`[data-badge-for="${id}"]`).forEach((b) => { b.textContent = c > 0 ? String(c) : ''; b.style.display = c > 0 ? 'inline-flex' : 'none'; }); } };
 }
 /* 05. DOMINO, SCROLL-REVEAL, RIPPLE, ARROW GUARD & BACK-GUARD */
 let _animRan = false, _srArmed = false;
 const triggerPaintReadyAnimations = () => { if (!_animRan) { _animRan = true; requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('gpn-anim-ready'))); } };
 function schedulePaintReadyAnimations() {
  const imgs = Array.from(QA('.gpn-domino:not(.gpn-scroll-reveal) img')).slice(0, 6);
  if (!imgs.length) return triggerPaintReadyAnimations();
  const fs = setTimeout(triggerPaintReadyAnimations, 1200);
  Promise.all(imgs.map((img) => img.complete ? (img.decode ? img.decode().catch(noop) : Promise.resolve()) : new Promise((r) => { const d = () => (img.decode ? img.decode().catch(noop).finally(r) : r()); on(img,'load',d,{once:true}); on(img,'error',r,{once:true}); }))).then(() => { clearTimeout(fs); triggerPaintReadyAnimations(); });
 }
 function initScrollReveal(root) {
  const tgts = Array.from(QA('.gpn-domino.gpn-scroll-reveal:not(.is-inview)', root)); if (!tgts.length) return;
  if ((global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) || typeof IntersectionObserver !== 'function') { document.documentElement.classList.add('gpn-reveal-fallback'); tgts.forEach((e) => e.classList.add('is-inview')); return; }
  const start = () => {
   const obs = new IntersectionObserver((ents) => { let i = 0; ents.forEach((en) => { if (en.isIntersecting) { const e = en.target; if (!e.classList.contains('is-inview')) { e.style.setProperty('--reveal-i', String(i++)); e.classList.add('is-inview'); } obs.unobserve(e); } }); }, { rootMargin: '0px 0px -24px 0px', threshold: 0.06 });
   tgts.forEach((e) => obs.observe(e));
   setTimeout(() => { const vh = global.innerHeight || document.documentElement.clientHeight || 800; let i = 0; tgts.forEach((e) => { if (!e.classList.contains('is-inview') && e.getBoundingClientRect().top < vh - 20) { e.style.setProperty('--reveal-i', String(i++)); e.classList.add('is-inview'); obs.unobserve(e); } }); }, 350);
  };
  if (document.documentElement.classList.contains('gpn-splash-active') && !_srArmed) {
   _srArmed = true;
   const mo = new MutationObserver(() => { if (!document.documentElement.classList.contains('gpn-splash-active')) { mo.disconnect(); requestAnimationFrame(start); } });
   mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
   setTimeout(() => { try { mo.disconnect(); } catch (e) {} if (!document.documentElement.classList.contains('gpn-splash-active')) start(); }, 6800);
   return;
  }
  start();
 }
 const PSEL = '.gpn-btn,.gpn-portal-card,.gpn-qlink-card,.gpn-resource-card,.gpn-promo-strip,.gpn-yt-bar,.gpn-nav-ico-btn,.gpn-install-btn,.gpn-glance-pill,.gpn-tab-btn,.gpn-cat-btn,.gpn-channel-btn,.gpn-social-card,.gpn-social-pill,.gpn-bnav-btn,.gpn-nav-btn,.gpn-drawer-item,.gpn-help-btn,.gpn-resume-pill,.gpn-role-tab,.gpn-day-pill,.gpn-check-pill,.gpn-lang-btn,.gpn-row.is-clickable,.board-btn,.dh-dept-card,.gpn-report-link,.gpn-launcher-card';
 const RSEL = '.gpn-btn,.gpn-portal-card,.gpn-qlink-card,.gpn-resource-card,.gpn-promo-strip,.gpn-yt-bar,.gpn-install-btn,.gpn-glance-pill,.gpn-channel-btn,.gpn-cat-btn,.board-btn';
 on(document, 'pointerdown', (e) => {
  const pt = e.target.closest(PSEL); if (pt && !pt.disabled) { pt.classList.add('is-pressed'); clearTimeout(pt._t); pt._t = setTimeout(() => { pt.classList.remove('is-pressed'); pt._t = null; }, 140); }
  const rt = e.target.closest(RSEL);
  if (rt && !rt.disabled && !(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
   const r = rt.getBoundingClientRect(), sz = Math.max(r.width, r.height, 44), d = mk('span', '', 'gpn-ripple-dot');
   d.style.cssText = `width:${sz}px;height:${sz}px;left:${(e.clientX ? e.clientX - r.left : r.width / 2) - sz / 2}px;top:${(e.clientY ? e.clientY - r.top : r.height / 2) - sz / 2}px`;
   rt.appendChild(d); setTimeout(() => d.remove(), 540);
  }
 }, { passive: true });
 on(document, 'click', (e) => {
  const lb = e.target.closest('.gpn-lang-btn'); if (lb && lb.dataset.lang) return setLang(lb.dataset.lang);
  const ib = e.target.closest('[data-gpn-install-trigger]'); if (ib) { e.preventDefault(); global.GPN && global.GPN.pwa && global.GPN.pwa.promptInstall(); return; }
  const rb = e.target.closest('[data-gpn-report-trigger]'); if (rb) { e.preventDefault(); callAcct('openReportErrorModal', document.title, rb.getAttribute('data-gpn-report-trigger') || 'General'); }
 });
 on(document, 'keydown', (e) => {
  if (e.key !== 'Escape') return;
  if ($('gpnExitGuardBackdrop')) return $('gpnExitStayBtn') && $('gpnExitStayBtn').click();
  if ($('gpnTeacherPopBackdrop')) return UI.closeTeacherPopover && UI.closeTeacherPopover();
  if ($('gpnConfirmBackdrop')) return $('gpnConfCancel') && $('gpnConfCancel').click();
  const m = $('gpnModalBackdrop'); if (m && m.dataset.locked !== 'true') return closeModal();
  const d = Q('.gpn-drawer.open'); if (d) { d.classList.remove('open'); $('gpnDrawerBackdrop') && $('gpnDrawerBackdrop').classList.remove('open'); syncLock(); }
 });
 function stripArrows(root) {
  try {
   const sc = root || document.body; if (!sc) return;
   QA('.res-card-ext', sc).forEach((e) => e.textContent && e.textContent.includes('\u2197') && (e.textContent = '\u203A'));
   const w = document.createTreeWalker(sc, NodeFilter.SHOW_TEXT, null); let n;
   while ((n = w.nextNode())) { if (n.nodeValue && n.nodeValue.includes('\u2197')) { const p = n.parentElement; if (p && !p.closest('script,style,textarea,input,code,pre')) n.nodeValue = n.nodeValue.replace(/\s*\u2197/g, ''); } }
  } catch (e) {}
 }
 let _aRaf = null;
 function initDiagonalArrowGuard() {
  stripArrows(document.body);
  if (typeof MutationObserver === 'function' && document.body) new MutationObserver(() => { if (!_aRaf) _aRaf = requestAnimationFrame(() => { _aRaf = null; stripArrows(document.body); }); }).observe(document.body, { childList: true, subtree: true, characterData: true });
 }
 on(global, 'gpn:langchange', () => requestAnimationFrame(() => stripArrows(document.body)));
 const backGuard = (() => {
  let initd = false, enabled = true, armed = false, gest = false, allowExit = false, cool = null, lastH = '';
  function arm(fg) {
   if (!enabled || isEmbed() || allowExit) return;
   try {
    const st = global.history.state;
    if (st && st.gpnBackGuard === true) { if (fg && !gest) { gest = true; global.history.replaceState({ gpnBase: true, activated: true }, document.title, global.location.href); global.history.pushState({ gpnBackGuard: true, activated: true, ts: Date.now() }, document.title, global.location.href); } armed = true; return; }
    if (fg) gest = true;
    global.history.pushState({ gpnBackGuard: true, activated: Boolean(gest), ts: Date.now() }, document.title, global.location.href); armed = true;
   } catch (e) {}
  }
  const closeOv = () => {
   if ($('gpnTeacherPopBackdrop')) { UI.closeTeacherPopover && UI.closeTeacherPopover(); return true; }
   if ($('gpnConfirmBackdrop')) { $('gpnConfCancel') && $('gpnConfCancel').click(); return true; }
   const m = $('gpnModalBackdrop'); if (m) { if (m.dataset.locked !== 'true') closeModal(); return true; }
   const d = Q('.gpn-drawer.open'); if (d) { d.classList.remove('open'); $('gpnDrawerBackdrop') && $('gpnDrawerBackdrop').classList.remove('open'); syncLock(); return true; }
   return false;
  };
  const closeEx = () => { $('gpnExitGuardBackdrop') && $('gpnExitGuardBackdrop').remove(); syncLock(); };
  function openEx() {
   if ($('gpnExitGuardBackdrop')) return;
   const hi = getLang() === 'hi', inEx = document.body.classList.contains('exam-room-active'), hm = isHome(), ad = /admission\.html/i.test(String(global.location.pathname || ''));
   const [ttl, msg, exLbl] = inEx ? [hi ? 'परीक्षा चल रही है — बाहर निकलें?' : 'Exam in Progress — Leave?', hi ? 'आपकी ऑनलाइन परीक्षा चल रही है।' : 'Timed Online Exam is active. Leaving may lose progress.', hi ? 'फिर भी बाहर निकलें' : 'Leave Anyway']
    : ad ? [hi ? 'एडमिशन फॉर्म छोड़ें?' : 'Leave Admission Form?', hi ? 'बिना सबमिट किए विवरण हट सकते हैं।' : 'Unsaved entries may be lost.', hi ? 'बाहर निकलें' : 'Leave Page']
    : hm ? [hi ? 'GPN Central HUB से बाहर निकलें?' : 'Exit GPN Central HUB?', hi ? 'क्या आप ऐप से बाहर निकलना चाहते हैं?' : 'Are you sure you want to exit the app?', hi ? 'ऐप बंद करें' : 'Exit App']
    : [hi ? 'ऐप से बाहर निकलें?' : 'Leave This Screen?', hi ? 'वापस जाएं या होम पेज पर लौटें?' : 'Go back, or return to GPN Central HUB Home?', hi ? 'वापस / बाहर जाएं' : 'Exit / Back'];
   const bd = mk('div', 'gpnExitGuardBackdrop', 'gpn-modal-backdrop gpn-confirm-backdrop is-centered-zoom gpn-no-print');
   bd.innerHTML = `<div class="gpn-modal gpn-modal-sm" role="alertdialog" aria-modal="true" aria-label="${esc(ttl)}"><div class="gpn-modal-head"><h3 class="gpn-card-title">${r2Ico(URLS.ICON_ERROR_REPORTS,'icon-error-reports','gpn-r2-ico-sm')}<span>${esc(ttl)}</span></h3>${btn('gpn-btn-outline gpn-btn-sm','gpnExitCloseX','✕','aria-label="Close"')}</div><div class="gpn-modal-body"><p style="margin:0;font-size:0.9rem;line-height:1.52">${esc(msg)}</p></div><div class="gpn-modal-foot" style="flex-wrap:wrap;gap:7px">${btn('gpn-btn-primary gpn-btn-sm','gpnExitStayBtn',esc(hi?'यहीं रहें':'Stay in App'))}${!hm && !inEx ? btn('gpn-btn-outline gpn-btn-sm','gpnExitHomeBtn',r2Ico(URLS.NAV_HOME,'nav-home','gpn-r2-ico-xs') + `<span>${esc(hi?'होम पर जाएं':'Go to Home')}</span>`) : ''}${btn('gpn-btn-danger gpn-btn-sm','gpnExitLeaveBtn',esc(exLbl))}</div></div>`;
   document.body.appendChild(bd); sweepImg(bd); syncLock();
   const stay = () => { closeEx(); allowExit = false; arm(true); };
   const leave = () => {
    allowExit = true; armed = false; closeEx();
    const prev = global.location.href; let unl = false; const onU = () => { unl = true; };
    on(global,'pagehide',onU,{once:true}); on(global,'beforeunload',onU,{once:true});
    try { global.history.back(); } catch (e) {}
    setTimeout(() => {
     if (unl || global.location.href !== prev) return;
     try { global.close(); } catch (e) {}
     setTimeout(() => { if (unl || global.location.href !== prev || document.visibilityState === 'hidden') return; toast(hi ? 'ऐप बंद करने के लिए एक बार और Back दबाएँ' : 'Press Back once more to close GPN Central HUB', 'warn'); clearTimeout(cool); cool = setTimeout(() => { cool = null; if (document.visibilityState === 'visible') { allowExit = false; arm(true); } }, 5000); }, 120);
    }, 220);
   };
   on($('gpnExitStayBtn'),'click',stay); on($('gpnExitCloseX'),'click',stay); on($('gpnExitLeaveBtn'),'click',leave);
   on($('gpnExitHomeBtn'),'click',() => { allowExit = true; closeEx(); global.location.href = homeHref(); });
   on(bd,'click',(e) => e.target === bd && stay());
  }
  return {
   init() {
    if (initd || isEmbed()) return; initd = true; lastH = String(global.location.hash || '');
    try { if (!global.history.state || (!global.history.state.gpnBase && !global.history.state.gpnBackGuard)) global.history.replaceState({ gpnBase: true }, document.title, global.location.href); } catch (e) {}
    arm(false);
    const onG = () => enabled && !allowExit && !gest && arm(true);
    ['pointerdown','touchstart','keydown'].forEach((ev) => on(global, ev, onG, { capture: true, passive: true, once: true }));
    on(global, 'hashchange', () => { lastH = String(global.location.hash || ''); });
    on(global, 'popstate', () => {
     if (!enabled || allowExit || isEmbed()) return;
     const ch = String(global.location.hash || ''); if (ch !== lastH) { lastH = ch; return; }
     armed = false; if (closeOv()) return arm(true);
     if ($('gpnExitGuardBackdrop')) { allowExit = true; closeEx(); try { global.history.back(); } catch (e) {} return; }
     openEx();
    });
   },
   rearm: () => arm(true), disable() { enabled = false; }, enable() { enabled = true; allowExit = false; arm(true); }, isArmed: () => armed
  };
 })();
 /* 06. EXPORT window.GPN_SHELL */
 global.GPN_SHELL = {
  renderTopbar, syncTopbarHeightVar, syncTopbarActiveState, syncTopbarInstallState,
  hasIosInstallTapped, markIosInstallTapped, openIosInstallGuideModal, wireGlobalHomeNavigation,
  initStandaloneBackBar, initWidgets, injectHtmlWithScripts, initMarquee, initFooter, hydrateDynamicSocials,
  renderAppShell,
  openProfileModal: (o) => callAcct('openProfileModal', o),
  openChangePasswordModal: (f, o) => callAcct('openChangePasswordModal', f, o),
  openReportErrorModal: (p, tb) => callAcct('openReportErrorModal', p, tb),
  triggerPaintReadyAnimations, schedulePaintReadyAnimations, initScrollReveal, initDiagonalArrowGuard, backGuard
 };
})(window);
