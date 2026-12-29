/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0 / CSS 2026.6.2)
 * File: gpn-hub/pages/page-leaderboard-peek.js
 * Role: Pass 4B (File 2A) — Shared Leaderboard Fetcher & OBS-28 Strict Row
 *       Normalizer (window.GPN_LB_CORE) + Dedicated ?embed=1&mode=peek
 *       Blogger Glowing Sliding-Card Widget (Mode A).
 * Requires: assets/gpn-boot.js + CORE_SCRIPTS + pages/page-leaderboard-guide.js
 * Exposes: window.GPN_LB_CORE (consumed by pages/page-leaderboard.js)
 * Rules: Zero injected stylesheets, zero inline styling, real Pass 1 CSS
 *        classes only (OBS-21 P0), OBS-28 zero #0/Rank 0 guard, < 25 KB.
 * ============================================================================ */

(function (global) {
  'use strict';

  const GPN = global.GPN;
  const G = global.GPN_LB_GUIDE;
  if (!GPN || !GPN.ui || !G) return;

  const { esc, imgWithFallback, sweepBrokenImages } = GPN.ui;

  const params = new URLSearchParams(global.location.search);
  const isEmbed = params.get('embed') === '1';
  const isPeek = isEmbed && String(params.get('mode') || '').toLowerCase() === 'peek';
  const explicitBoard = params.get('board');
  const initBoard = String(explicitBoard || 'offline').toLowerCase() === 'online' ? 'online' : 'offline';
  const initClass = params.get('class') || 'ALL';
  const initLimit = Math.max(3, Math.min(50, parseInt(params.get('limit') || (isPeek ? '10' : '50'), 10) || 50));

  const FULL_BOARD_URL = 'https://my.guidedpathnoida.in/leaderboard.html';

  /* ==========================================================================
   * 01. SHARED OBS-28 STRICT ROW NORMALIZER & DUAL-BOARD VPS FETCHER
   * ========================================================================== */
  function normalizeRows(rawOrData, board) {
    const allowBadges = board === 'offline';
    const raw = Array.isArray(rawOrData)
      ? rawOrData
      : ((rawOrData && (rawOrData.leaderboard || rawOrData.board || rawOrData.rows || rawOrData.students)) || []);

    return (Array.isArray(raw) ? raw : [])
      .map((r) => ({
        rank: Number(r.rank ?? r.Rank ?? 0),
        displayName: r.display_name || r.displayName || r.Display_Name || r.Student_Name || 'Student',
        className: r.class_name || r.className || r.Class || '',
        schoolName: r.school_name || r.schoolName || r.School_Name || '',
        scorePct: Number(r.score_percent ?? r.avg_percentage ?? r.Avg_Percentage ?? 0),
        testsCount: Number(r.tests_count ?? r.testsCount ?? r.tests_taken ?? r.Tests_Count ?? 0),
        examTitle: r.exam_title || r.examTitle || '',
        examDate: r.exam_date_ist || r.examDateIst || '',
        badges: G.normalizeBadges(r.badges || r.earned_badges || r.earnedBadges || r.Auto_Badges, allowBadges),
        rewards: allowBadges && Array.isArray(r.rewards || r.claimable_rewards || r.claimableRewards)
          ? (r.rewards || r.claimable_rewards || r.claimableRewards)
          : []
      }))
      /* OBS-28 LOCK: Strictly exclude untested students or rank < 1 (#0 never renders);
       * tested students scoring 0.0% retain their real bottom rank from patch-3t.js. */
      .filter((r) => Number.isFinite(r.rank) && r.rank >= 1 && Number.isFinite(r.testsCount) && r.testsCount >= 1);
  }

  async function fetchBoardData(board, view, className, testType, limitOverride) {
    const effType = board === 'offline'
      ? (view === 'MAJOR_ONLY' ? 'MAJOR' : (testType || 'ALL'))
      : 'ALL';
    const payload = {
      view: view,
      className: className || 'ALL',
      testType: effType,
      limit: limitOverride || initLimit
    };

    if (board === 'offline') {
      let res = await GPN.api('offline.badges.liveBoard', payload, { silentAuthRedirect: true });
      if (!res || !res.ok) {
        res = await GPN.api('offline.leaderboard.public', payload, { silentAuthRedirect: true });
      }
      return res;
    }
    return GPN.api('online.leaderboard.public', payload, { silentAuthRedirect: true });
  }

  /* Export shared helpers for pages/page-leaderboard.js */
  global.GPN_LB_CORE = {
    params,
    isEmbed,
    isPeek,
    explicitBoard,
    initBoard,
    initClass,
    initLimit,
    FULL_BOARD_URL,
    normalizeRows,
    fetchBoardData
  };

  /* ==========================================================================
   * 02. MODE A: ?embed=1&mode=peek GLOWING BLOGGER SLIDING-CARD WIDGET
   * ========================================================================== */
  async function bootPeekSlider() {
    document.body.classList.add('is-embed', 'is-peek');
    const root = document.getElementById('lbPeekRoot');
    if (!root) return;

    root.classList.remove('gpn-hidden');
    root.innerHTML =
      '<div class="peek-card-frame">' +
        '<div class="gpn-skeleton gpn-skeleton-line"></div>' +
        '<div class="gpn-skeleton gpn-skeleton-card"></div>' +
      '</div>';

    await G.loadBadgeCatalog();

    const peekBoard = initBoard;
    const defaultView = peekBoard === 'online' ? 'BY_PROGRAMME' : 'MONTHLY';
    let res = await fetchBoardData(peekBoard, defaultView, initClass, 'ALL', initLimit);
    let data = (res && res.ok && res.data) ? res.data : {};
    let rows = normalizeRows(data, peekBoard).slice(0, initLimit);

    if (!rows.length && peekBoard === 'offline' && data.enabled !== false) {
      const fb = await fetchBoardData('offline', 'ALL_TIME', initClass, 'ALL', initLimit);
      if (fb && fb.ok && fb.data) {
        data = fb.data;
        rows = normalizeRows(data, 'offline').slice(0, initLimit);
      }
    }
    if (peekBoard === 'offline') G.absorbBadgeCounts(data, rows);

    const fullHref = FULL_BOARD_URL + (peekBoard === 'online' ? '?board=online' : '');

    if (!rows.length || data.enabled === false) {
      root.innerHTML =
        '<div class="peek-card-frame">' +
          '<div class="peek-head">' +
            '<div class="peek-head-left">' +
              imgWithFallback(GPN.URLS.ICON_TOPPERS, 'icon-toppers-leaderboard', '', 'gpn-r2-ico gpn-r2-ico-md gpn-r2-ico-cyan') +
              '<div>' +
                '<div class="peek-title">GPN Hall of Excellence</div>' +
                '<div class="peek-sub">Guided Path Noida &middot; Pure-Mark Merit</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="gpn-center gpn-muted">' + esc(data.emptyMessage || 'Upcoming Test Results — check back soon!') + '</div>' +
          '<div class="peek-cta">' +
            '<a class="gpn-btn gpn-btn-sm gpn-btn-block" href="' + esc(fullHref) + '" target="_blank" rel="noopener noreferrer">&raquo; View Full Leaderboard &amp; All Students</a>' +
          '</div>' +
        '</div>';
      sweepBrokenImages(root);
      return;
    }

    G.resetBadgePopupRegistry();
    const slidesHtml = rows.map((r) => {
      const isTop3 = r.rank >= 1 && r.rank <= 3;
      const rankVisual = isTop3
        ? imgWithFallback(G.getPodiumUrl(r.rank), 'podium-rank-' + r.rank, 'Rank ' + r.rank, 'gpn-r2-ico gpn-r2-ico-lg gpn-r2-ico-cyan')
        : '<span class="gpn-badge gpn-badge-info gpn-text-sm">#' + esc(r.rank) + '</span>';

      const badgesHtml = r.badges.length
        ? '<div class="gpn-badge-strip">' +
            r.badges.slice(0, 4).map((b) => {
              const popId = G.registerBadgePopup(Object.assign({}, b, { studentClass: r.className }));
              return (
                '<button type="button" class="lb-badge-btn ' + G.tierClass(b.tier) + '" data-bpop="' + esc(popId) + '">' +
                  imgWithFallback(b.iconUrl, b.filename || b.badge_key, b.title, '') +
                  '<span>' + esc(b.shortTitle || b.title) + '</span>' +
                '</button>'
              );
            }).join('') +
          '</div>'
        : '';

      return (
        '<div class="peek-slide">' +
          '<div class="peek-student-box' + (r.rank === 1 ? ' is-r1' : '') + '">' +
            '<div class="peek-student-top">' +
              '<div class="peek-student-id">' +
                rankVisual +
                '<div class="gpn-minw-0">' +
                  '<div class="peek-student-name">' + esc(r.displayName) + '</div>' +
                  '<div class="peek-student-meta">Rank ' + esc(r.rank) +
                    (r.className ? ' &middot; ' + esc(r.className) : '') +
                    (r.schoolName ? ' &middot; ' + esc(r.schoolName) : '') +
                    ' &middot; ' + esc(r.testsCount) + ' Test(s)' +
                  '</div>' +
                '</div>' +
              '</div>' +
              '<div class="peek-score">' + esc(r.scorePct.toFixed(1)) + '%</div>' +
            '</div>' +
            badgesHtml +
          '</div>' +
        '</div>'
      );
    }).join('');

    root.innerHTML =
      '<div class="peek-card-frame" id="peekFrame">' +
        '<div class="peek-head">' +
          '<div class="peek-head-left">' +
            imgWithFallback(GPN.URLS.ICON_TOPPERS, 'icon-toppers-leaderboard', '', 'gpn-r2-ico gpn-r2-ico-md gpn-r2-ico-cyan') +
            '<div>' +
              '<div class="peek-title">' + (peekBoard === 'online' ? 'GPN Online Exams Toppers' : 'GPN Offline Toppers &amp; 3D Badges') + '</div>' +
              '<div class="peek-sub">' + esc(peekBoard === 'online' ? 'Online Exams Pure Merit' : 'Offline Center Merit (Sector 62)') + (data.session ? ' &middot; ' + esc(data.session) : '') + '</div>' +
            '</div>' +
          '</div>' +
          '<span class="gpn-badge gpn-badge-info">' + esc(rows.length) + ' Toppers</span>' +
        '</div>' +
        '<div class="peek-viewport" id="peekViewport">' +
          '<div class="peek-track" id="peekTrack">' + slidesHtml + '</div>' +
        '</div>' +
        (rows.length > 1
          ? '<div class="peek-controls">' +
              '<button type="button" class="gpn-btn gpn-btn-xs" id="peekPrev" aria-label="Previous">&lsaquo;</button>' +
              '<div class="peek-dots" id="peekDots">' +
                rows.map((_, i) =>
                  '<button type="button" class="peek-dot' + (i === 0 ? ' active' : '') + '" data-pidx="' + i + '" aria-label="Slide ' + (i + 1) + '"></button>'
                ).join('') +
              '</div>' +
              '<button type="button" class="gpn-btn gpn-btn-xs" id="peekNext" aria-label="Next">&rsaquo;</button>' +
            '</div>'
          : '') +
        '<div class="peek-cta">' +
          '<a class="gpn-btn gpn-btn-sm gpn-btn-block gpn-text-gold" href="' + esc(fullHref) + '" target="_blank" rel="noopener noreferrer">&raquo; View Full Leaderboard &amp; All Students</a>' +
        '</div>' +
      '</div>';

    sweepBrokenImages(root);
    G.wireBadgePopups(root);

    if (rows.length > 1) {
      let cur = 0;
      let timer = null;
      const track = document.getElementById('peekTrack');
      const dots = Array.from(root.querySelectorAll('.peek-dot'));
      const reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const goTo = (idx) => {
        cur = (idx + rows.length) % rows.length;
        track.style.transform = 'translateX(-' + (cur * 100) + '%)';
        dots.forEach((d, i) => d.classList.toggle('active', i === cur));
      };
      const stopAuto = () => {
        if (timer) { clearInterval(timer); timer = null; }
      };
      const startAuto = () => {
        if (reduced) return;
        stopAuto();
        timer = setInterval(() => goTo(cur + 1), 4500);
      };

      document.getElementById('peekPrev').addEventListener('click', () => { goTo(cur - 1); startAuto(); });
      document.getElementById('peekNext').addEventListener('click', () => { goTo(cur + 1); startAuto(); });
      dots.forEach((d) => d.addEventListener('click', () => { goTo(Number(d.dataset.pidx)); startAuto(); }));

      const frame = document.getElementById('peekFrame');
      frame.addEventListener('mouseenter', stopAuto);
      frame.addEventListener('mouseleave', startAuto);

      let touchX = 0;
      const vp = document.getElementById('peekViewport');
      vp.addEventListener('touchstart', (e) => {
        stopAuto();
        touchX = (e.touches && e.touches[0]) ? e.touches[0].clientX : 0;
      }, { passive: true });
      vp.addEventListener('touchend', (e) => {
        const endX = (e.changedTouches && e.changedTouches[0]) ? e.changedTouches[0].clientX : 0;
        const dx = endX - touchX;
        if (Math.abs(dx) > 36) goTo(dx < 0 ? cur + 1 : cur - 1);
        startAuto();
      }, { passive: true });

      startAuto();
    }
  }

  if (isPeek) {
    bootPeekSlider();
  }
})(window);
