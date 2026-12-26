/* ============================================================================
 * GUIDED PATH NOIDA — GPN Central System 2026 (v2026.6.0)
 * File: gpn-hub/assets/core-badges.js
 * Role: Phase 2 (File 4 of 8) — Static 16-Badge Gaming Achievement Catalog,
 *       Tiers, Philosophy, and Backend Sync / Enrichment Helpers
 *       Source: GPN Step F Phase 1 Launch / live gpn-hub/assets/core-registry.js
 *       All 16 titles, filenames, animal totems, Hindi/English taglines,
 *       meanings, core qualities, messages, tiers & philosophy preserved verbatim.
 * Requires: assets/core-urls.js (window.GPN_URLS / window.GPN_REGISTRY)
 * Exposes: window.GPN_BADGES & merges into window.GPN_REGISTRY
 * ============================================================================ */

(function (global) {
  'use strict';

  var U = global.GPN_URLS || global.GPN_REGISTRY || {};
  var MAN = global.GPN_MANIFEST || {};
  var FALLBACK_VER = String(U.R2_ICON_VER || MAN.R2_ICON_VER || MAN.APP_VERSION || '2026.6.0');
  var R2_ORIGIN = String(U.R2_ASSET_ORIGIN || 'https://assets.guidedpathnoida.in');

  function r2Url(pathOrUrl, verOverride) {
    if (typeof U.r2Url === 'function') return U.r2Url(pathOrUrl, verOverride);
    var raw = String(pathOrUrl || '').trim();
    if (!raw) return '';
    if (/^(data:|blob:)/i.test(raw)) return raw;
    var full = /^https?:\/\//i.test(raw) ? raw : (R2_ORIGIN + '/' + raw.replace(/^\/+/, ''));
    var ver = String(verOverride || FALLBACK_VER).trim();
    var sep = full.indexOf('?') >= 0 ? '&' : '?';
    return full + sep + 'v=' + encodeURIComponent(ver);
  }

  function r2BadgeUrl(filename, verOverride) {
    if (typeof U.r2BadgeUrl === 'function') return U.r2BadgeUrl(filename, verOverride);
    return r2Url('gpn/app-badges/' + String(filename || '').replace(/^\/+/, ''), verOverride);
  }

  /* ==========================================================================
   * 01. BADGE TIERS (Electric Blue / Crimson Red / Royal Gold / Emerald / Podium)
   * ========================================================================== */
  var BADGE_TIERS = {
    RARE: {
      tier: 'RARE',
      title: 'Rare Badges — Electric Blue',
      shortLabel: 'Rare',
      colorName: 'Electric Blue',
      accent: '#38BDF8',
      border: 'rgba(56, 189, 248, 0.55)',
      glow: 'rgba(14, 165, 233, 0.28)',
      bg: 'rgba(14, 165, 233, 0.14)',
      couponEligible: false,
      isStudentAchievement: true,
      order: 1
    },
    MYTHIC: {
      tier: 'MYTHIC',
      title: 'Mythic Badges — Crimson Red',
      shortLabel: 'Mythic',
      colorName: 'Crimson Red',
      accent: '#F87171',
      border: 'rgba(239, 68, 68, 0.58)',
      glow: 'rgba(220, 38, 38, 0.30)',
      bg: 'rgba(220, 38, 38, 0.15)',
      couponEligible: false,
      isStudentAchievement: true,
      order: 2
    },
    LEGENDARY: {
      tier: 'LEGENDARY',
      title: 'Legendary Badges — Royal Gold',
      shortLabel: 'Legendary',
      colorName: 'Royal Gold',
      accent: '#FACC15',
      border: 'rgba(250, 204, 21, 0.62)',
      glow: 'rgba(234, 179, 8, 0.32)',
      bg: 'rgba(234, 179, 8, 0.15)',
      couponEligible: true,
      isStudentAchievement: true,
      order: 3
    },
    SPECIAL: {
      tier: 'SPECIAL',
      title: 'Special Badge — Emerald Green',
      shortLabel: 'Special',
      colorName: 'Emerald Green',
      accent: '#34D399',
      border: 'rgba(16, 185, 129, 0.60)',
      glow: 'rgba(5, 150, 105, 0.30)',
      bg: 'rgba(5, 150, 105, 0.16)',
      couponEligible: false,
      isStudentAchievement: false,
      note: 'This badge has a separate emerald-green identity and is distinct from the student achievement tiers.',
      order: 4
    },
    PODIUM: {
      tier: 'PODIUM',
      title: 'Podium Rank Badges',
      shortLabel: 'Podium',
      colorName: 'Gold / Silver / Bronze',
      accent: '#FBBF24',
      border: 'rgba(251, 191, 36, 0.55)',
      glow: 'rgba(251, 191, 36, 0.25)',
      bg: 'rgba(251, 191, 36, 0.12)',
      couponEligible: false,
      isStudentAchievement: false,
      note: 'These are leaderboard position indicators, not achievement-tier badges. They represent a student\'s ranking in the leaderboard.',
      order: 5
    }
  };

  /* ==========================================================================
   * 02. GPN BADGE PHILOSOPHY (VERBATIM)
   * ========================================================================== */
  var BADGE_PHILOSOPHY = {
    heading: 'GPN BADGE PHILOSOPHY',
    intro: 'Every badge represents an achievement, a habit, a quality or a milestone. Badges recognise students not just for academic performance, but also for consistency, determination, discipline, teamwork and improvement.',
    lead: 'At Guided Path Noida, achievement is not measured by marks alone. We recognise:',
    pillars: [
      'Consistency over time.',
      'Determination during difficult periods.',
      'The courage to make a comeback.',
      'Regular study habits.',
      'Academic progress and preparation.',
      'Accuracy and excellence.',
      'Teamwork and mutual support.',
      'Long-term dedication.'
    ],
    closing: 'Every badge tells a story of effort, growth and achievement.'
  };

  /* ==========================================================================
   * 03. COMPLETE 16 GPN GAMING ACHIEVEMENT & PODIUM BADGES MASTER CATALOG
   * ========================================================================== */
  var BADGES_MASTER = [
    /* --- 1. RARE BADGES — ELECTRIC BLUE (1–4) --- */
    {
      num: 1,
      badge_key: 'RARE_CONSISTENT',
      aliases: ['RARE_CONSISTENT', 'CONSISTENT_LEARNER', 'CONSISTENT', 'UNSHAKABLE', 'badge-rare-consistent'],
      tier: 'RARE',
      tierColor: 'Electric Blue',
      title: 'UNSHAKABLE — अटल',
      shortTitle: 'UNSHAKABLE',
      filename: 'badge-rare-consistent.png',
      iconUrl: r2BadgeUrl('badge-rare-consistent.png'),
      animal: 'Eagle',
      tagline: 'I will be there.',
      meaning: 'Awarded to students who demonstrate consistency and reliability. This badge celebrates students who keep showing up, remain committed to their learning and maintain their academic efforts over time.',
      coreQuality: 'CONSISTENCY',
      message: 'You can count on me. I never give up on my commitment.',
      couponEligible: false,
      isPodium: false,
      isFacultySpecial: false
    },
    {
      num: 2,
      badge_key: 'RARE_STREAK10',
      aliases: ['RARE_STREAK10', 'STREAK_10', 'ATTENDANCE_STREAK_10', 'STREAK10', 'JUST_DO_IT', 'badge-rare-streak10'],
      tier: 'RARE',
      tierColor: 'Electric Blue',
      title: 'JUST DO IT',
      shortTitle: 'JUST DO IT',
      filename: 'badge-rare-streak10.png',
      iconUrl: r2BadgeUrl('badge-rare-streak10.png'),
      animal: 'Ant',
      tagline: 'आँधी आए या तूफ़ान',
      meaning: 'Recognises students who demonstrate determination and maintain their study streak even when faced with difficulties or distractions.',
      coreQuality: 'DETERMINATION',
      message: 'No excuses. No stopping. Keep moving forward.',
      couponEligible: false,
      isPodium: false,
      isFacultySpecial: false
    },
    {
      num: 3,
      badge_key: 'RARE_COMEBACK',
      aliases: ['RARE_COMEBACK', 'COMEBACK_KID', 'COMEBACK', 'I_AM_BACK', 'badge-rare-comeback'],
      tier: 'RARE',
      tierColor: 'Electric Blue',
      title: 'I AM BACK',
      shortTitle: 'I AM BACK',
      filename: 'badge-rare-comeback.png',
      iconUrl: r2BadgeUrl('badge-rare-comeback.png'),
      animal: 'Honey Badger',
      tagline: 'पिक्चर अभी बाकी है मेरे दोस्त।',
      meaning: 'Recognises students who make a comeback after a break, setback, poor performance or period of inactivity.',
      coreQuality: 'RESILIENCE',
      message: 'A setback is not the end. Your comeback matters.',
      couponEligible: false,
      isPodium: false,
      isFacultySpecial: false
    },
    {
      num: 4,
      badge_key: 'RARE_NOTES',
      aliases: ['RARE_NOTES', 'NOTES_CHAMPION', 'NOTES', 'STUDY_NOTES', 'LIGHTNING_BOLT', 'badge-rare-notes'],
      tier: 'RARE',
      tierColor: 'Electric Blue',
      title: 'LIGHTNING BOLT',
      shortTitle: 'LIGHTNING BOLT',
      filename: 'badge-rare-notes.png',
      iconUrl: r2BadgeUrl('badge-rare-notes.png'),
      animal: 'Wolf',
      tagline: 'पढ़ाई रुकने न पाए',
      meaning: 'Recognises students who actively maintain their study notes and learning resources, showing responsibility towards regular study and revision.',
      coreQuality: 'STUDY DISCIPLINE',
      message: 'Keep your learning organised and your preparation moving.',
      couponEligible: false,
      isPodium: false,
      isFacultySpecial: false
    },

    /* --- 2. MYTHIC BADGES — CRIMSON RED (5–8) --- */
    {
      num: 5,
      badge_key: 'MYTHIC_STREAK2',
      aliases: ['MYTHIC_STREAK2', 'STREAK_2', 'STREAK2', 'TOP_STREAK', 'UNSTOPPABLE', 'badge-mythic-streak2'],
      tier: 'MYTHIC',
      tierColor: 'Crimson Red',
      title: 'UNSTOPPABLE',
      shortTitle: 'UNSTOPPABLE',
      filename: 'badge-mythic-streak2.png',
      iconUrl: r2BadgeUrl('badge-mythic-streak2.png'),
      animal: 'Bull',
      tagline: 'दम है तो रोक लो',
      meaning: 'Recognises exceptional persistence and determination. Awarded to students who demonstrate an outstanding ability to continue working towards their goals without giving up.',
      coreQuality: 'PERSEVERANCE',
      message: 'Challenges cannot stop a determined learner.',
      couponEligible: false,
      isPodium: false,
      isFacultySpecial: false
    },
    {
      num: 6,
      badge_key: 'MYTHIC_UDAAN',
      aliases: ['MYTHIC_UDAAN', 'UDAAN', 'MOST_IMPROVED', 'ROCKET', 'badge-mythic-udaan'],
      tier: 'MYTHIC',
      tierColor: 'Crimson Red',
      title: 'ROCKET',
      shortTitle: 'ROCKET',
      filename: 'badge-mythic-udaan.png',
      iconUrl: r2BadgeUrl('badge-mythic-udaan.png'),
      animal: 'Hawk',
      tagline: 'सोचना नहीं, बस चलते रहना',
      meaning: 'Recognises students who demonstrate remarkable progress, momentum and a willingness to move ahead with their preparation.',
      coreQuality: 'GROWTH',
      message: 'Keep progressing. Your next achievement is waiting.',
      couponEligible: false,
      isPodium: false,
      isFacultySpecial: false
    },
    {
      num: 7,
      badge_key: 'MYTHIC_WARRIOR5',
      aliases: ['MYTHIC_WARRIOR5', 'WARRIOR_5', 'WARRIOR5', 'TEST_WARRIOR', 'FEARLESS', 'badge-mythic-warrior5'],
      tier: 'MYTHIC',
      tierColor: 'Crimson Red',
      title: 'FEARLESS',
      shortTitle: 'FEARLESS',
      filename: 'badge-mythic-warrior5.png',
      iconUrl: r2BadgeUrl('badge-mythic-warrior5.png'),
      animal: 'Wolf',
      tagline: 'हर टेस्ट के लिए तैयार',
      meaning: 'Recognises students who remain prepared and confident when facing tests, assessments and academic challenges.',
      coreQuality: 'PREPAREDNESS',
      message: 'Face every test with confidence and preparation.',
      couponEligible: false,
      isPodium: false,
      isFacultySpecial: false
    },
    {
      num: 8,
      badge_key: 'MYTHIC_SENIOR',
      aliases: ['MYTHIC_SENIOR', 'SENIOR', 'SENIOR_MENTOR', 'BROTHERHOOD', 'badge-mythic-senior'],
      tier: 'MYTHIC',
      tierColor: 'Crimson Red',
      title: 'BROTHERHOOD',
      shortTitle: 'BROTHERHOOD',
      filename: 'badge-mythic-senior.png',
      iconUrl: r2BadgeUrl('badge-mythic-senior.png'),
      animal: 'Wolf Pack',
      tagline: 'साथ साथ आगे बढ़ें',
      meaning: 'Celebrates teamwork, mutual support and a positive learning environment. Recognises students who encourage their peers, cooperate and help others progress.',
      coreQuality: 'TEAMWORK',
      message: 'We grow stronger when we grow together.',
      couponEligible: false,
      isPodium: false,
      isFacultySpecial: false
    },

    /* --- 3. LEGENDARY BADGES — ROYAL GOLD (9–12, SUPER-RARE COUPON ELIGIBLE) --- */
    {
      num: 9,
      badge_key: 'LEGEND_HATTRICK',
      aliases: ['LEGEND_HATTRICK', 'RANK1_HATTRICK', 'RANK_1_HATTRICK', 'HATTRICK', 'DOMINATOR', 'badge-legend-hattrick'],
      tier: 'LEGENDARY',
      tierColor: 'Royal Gold',
      title: 'DOMINATOR',
      shortTitle: 'DOMINATOR',
      filename: 'badge-legend-hattrick.png',
      iconUrl: r2BadgeUrl('badge-legend-hattrick.png'),
      animal: 'Lion',
      tagline: 'अरे यार, तारों के पार',
      meaning: 'Recognises exceptional academic dominance and outstanding performance across achievement milestones.',
      coreQuality: 'EXCELLENCE',
      message: 'Aim higher. Perform better. Set new standards.',
      couponEligible: true,
      isPodium: false,
      isFacultySpecial: false
    },
    {
      num: 10,
      badge_key: 'LEGEND_MAJOR',
      aliases: ['LEGEND_MAJOR', 'MAJOR_TOPPER', 'MAJOR_CHAMPION', 'MAJOR', 'ACE', 'badge-legend-major'],
      tier: 'LEGENDARY',
      tierColor: 'Royal Gold',
      title: 'ACE',
      shortTitle: 'ACE',
      filename: 'badge-legend-major.png',
      iconUrl: r2BadgeUrl('badge-legend-major.png'),
      animal: 'Golden Unicorn',
      tagline: 'पूरा महीना, अच्छे से तैयार',
      meaning: 'Recognises students who maintain excellent preparation and academic discipline throughout an entire month.',
      coreQuality: 'MONTHLY EXCELLENCE',
      message: 'Great preparation is built through daily effort.',
      couponEligible: true,
      isPodium: false,
      isFacultySpecial: false
    },
    {
      num: 11,
      badge_key: 'LEGEND_CENTURION',
      aliases: ['LEGEND_CENTURION', 'CENTURION', 'PERFECT_100', 'INVINCIBLE', 'badge-legend-centurion'],
      tier: 'LEGENDARY',
      tierColor: 'Royal Gold',
      title: 'INVINCIBLE',
      shortTitle: 'INVINCIBLE',
      filename: 'badge-legend-centurion.png',
      iconUrl: r2BadgeUrl('badge-legend-centurion.png'),
      animal: 'Dragon',
      tagline: 'कोई गलती नहीं',
      meaning: 'Recognises an exceptional record of accuracy and precision in academic work and assessments.',
      coreQuality: 'ACCURACY',
      message: 'Precision is the mark of mastery.',
      couponEligible: true,
      isPodium: false,
      isFacultySpecial: false
    },
    {
      num: 12,
      badge_key: 'LEGEND_VETERAN',
      aliases: ['LEGEND_VETERAN', 'VETERAN', 'GPN_VETERAN', 'badge-legend-veteran'],
      tier: 'LEGENDARY',
      tierColor: 'Royal Gold',
      title: 'VETERAN',
      shortTitle: 'VETERAN',
      filename: 'badge-legend-veteran.png',
      iconUrl: r2BadgeUrl('badge-legend-veteran.png'),
      animal: 'Elephant',
      tagline: 'हमेशा साथ-साथ, अंत तक।',
      meaning: 'Celebrates long-term commitment, loyalty and sustained association with the Guided Path Noida learning community.',
      coreQuality: 'LONG-TERM COMMITMENT',
      message: 'True dedication stands the test of time.',
      couponEligible: true,
      isPodium: false,
      isFacultySpecial: false
    },

    /* --- 4. SPECIAL BADGE — EMERALD GREEN (13) --- */
    {
      num: 13,
      badge_key: 'FACULTY_STAR',
      aliases: ['FACULTY_STAR', 'SPECIAL_FACULTY_STAR', 'FACULTY_PICK', 'badge-faculty-star'],
      tier: 'SPECIAL',
      tierColor: 'Emerald Green',
      title: 'FACULTY STAR',
      shortTitle: 'FACULTY STAR',
      filename: 'badge-faculty-star.png',
      iconUrl: r2BadgeUrl('badge-faculty-star.png'),
      animal: 'Five-pointed Emerald Star',
      subject: 'Five-pointed Emerald Star',
      tagline: '',
      taglineNote: 'Not applicable.',
      meaning: 'A special recognition badge reserved for faculty members who demonstrate teaching excellence, dedication, responsibility and a positive contribution to the academic community.',
      coreQuality: 'FACULTY EXCELLENCE',
      message: 'Inspiring minds. Building futures.',
      identityNote: 'This badge has a separate emerald-green identity and is distinct from the student achievement tiers.',
      couponEligible: false,
      isPodium: false,
      isFacultySpecial: true
    },

    /* --- 5. PODIUM RANK BADGES (14–16) --- */
    {
      num: 14,
      badge_key: 'PODIUM_RANK_1',
      aliases: ['PODIUM_RANK_1', 'RANK_1', 'PODIUM_1', 'FIRST_PLACE', 'podium-rank-1'],
      tier: 'PODIUM',
      tierColor: 'Gold',
      rank: 1,
      title: 'FIRST PLACE — GOLD',
      shortTitle: 'FIRST PLACE',
      filename: 'podium-rank-1.png',
      iconUrl: r2BadgeUrl('podium-rank-1.png'),
      animal: '',
      tagline: '',
      meaning: 'Awarded to the student occupying Rank 1 on the leaderboard for the relevant ranking period.',
      coreQuality: 'TOP RANK',
      message: 'The number one performer.',
      couponEligible: false,
      isPodium: true,
      isFacultySpecial: false
    },
    {
      num: 15,
      badge_key: 'PODIUM_RANK_2',
      aliases: ['PODIUM_RANK_2', 'RANK_2', 'PODIUM_2', 'SECOND_PLACE', 'podium-rank-2'],
      tier: 'PODIUM',
      tierColor: 'Silver',
      rank: 2,
      title: 'SECOND PLACE — SILVER',
      shortTitle: 'SECOND PLACE',
      filename: 'podium-rank-2.png',
      iconUrl: r2BadgeUrl('podium-rank-2.png'),
      animal: '',
      tagline: '',
      meaning: 'Awarded to the student occupying Rank 2 on the leaderboard for the relevant ranking period.',
      coreQuality: 'SECOND RANK',
      message: 'An outstanding achievement.',
      couponEligible: false,
      isPodium: true,
      isFacultySpecial: false
    },
    {
      num: 16,
      badge_key: 'PODIUM_RANK_3',
      aliases: ['PODIUM_RANK_3', 'RANK_3', 'PODIUM_3', 'THIRD_PLACE', 'podium-rank-3'],
      tier: 'PODIUM',
      tierColor: 'Bronze',
      rank: 3,
      title: 'THIRD PLACE — BRONZE',
      shortTitle: 'THIRD PLACE',
      filename: 'podium-rank-3.png',
      iconUrl: r2BadgeUrl('podium-rank-3.png'),
      animal: '',
      tagline: '',
      meaning: 'Awarded to the student occupying Rank 3 on the leaderboard for the relevant ranking period.',
      coreQuality: 'THIRD RANK',
      message: 'A place among the top performers.',
      couponEligible: false,
      isPodium: true,
      isFacultySpecial: false
    }
  ];

  /* ==========================================================================
   * 04. FAST LOOKUP INDEXES & BACKEND SYNC / ENRICHMENT HELPERS
   * ========================================================================== */
  var BADGES_BY_KEY = {};
  var BADGES_BY_FILENAME = {};
  BADGES_MASTER.forEach(function (b) {
    BADGES_BY_KEY[b.badge_key.toUpperCase()] = b;
    var fname = b.filename.toLowerCase();
    BADGES_BY_FILENAME[fname] = b;
    BADGES_BY_FILENAME[fname.replace(/\.png$/i, '')] = b;
    (b.aliases || []).forEach(function (al) {
      BADGES_BY_KEY[String(al).toUpperCase()] = b;
    });
  });

  function extractBadgeFilename(raw) {
    var s = String(raw || '').split('?')[0].split('#')[0].trim().toLowerCase();
    if (!s) return '';
    var idx = s.lastIndexOf('/');
    return idx >= 0 ? s.slice(idx + 1) : s;
  }

  /**
   * Resolves any badge object, badge_key, legacy alias, or R2 icon URL/filename
   * to the authoritative frontend 16-badge master record.
   */
  function getBadgeMeta(input) {
    if (!input) return null;
    if (typeof input === 'object') {
      var byKey = getBadgeMeta(input.badge_key || input.badgeKey || input.key || input.id);
      if (byKey) return byKey;
      var byIcon = getBadgeMeta(input.filename || input.icon_url || input.iconUrl || input.icon);
      if (byIcon) return byIcon;
      return null;
    }
    var str = String(input).trim();
    if (!str) return null;
    var upper = str.toUpperCase();
    if (BADGES_BY_KEY[upper]) return BADGES_BY_KEY[upper];

    var fname = extractBadgeFilename(str);
    if (BADGES_BY_FILENAME[fname]) return BADGES_BY_FILENAME[fname];
    var stem = fname.replace(/\.png$/i, '');
    if (BADGES_BY_FILENAME[stem]) return BADGES_BY_FILENAME[stem];
    return null;
  }

  /**
   * Merges live server holder counts & reward coupon bindings from VPS
   * (offline.badges.catalog / patch-3p.js) ONTO the frontend 16-badge master
   * registry so upgraded gaming titles, taglines, animal totems, meanings,
   * core qualities, messages & r2Url() icons are NEVER overwritten by legacy
   * backend strings.
   */
  function mergeBadgeCatalog(serverCatalog, opts) {
    opts = opts || {};
    var includePodium = opts.includePodium !== false;
    var includeSpecial = opts.includeSpecial !== false;

    var serverArr = Array.isArray(serverCatalog)
      ? serverCatalog
      : (serverCatalog && Array.isArray(serverCatalog.badges) ? serverCatalog.badges : []);

    var serverMap = {};
    serverArr.forEach(function (srv) {
      if (!srv) return;
      var master = getBadgeMeta(srv);
      if (master) {
        serverMap[master.badge_key] = srv;
      }
    });

    return BADGES_MASTER
      .filter(function (b) {
        return (includePodium || !b.isPodium) && (includeSpecial || !b.isFacultySpecial);
      })
      .map(function (b) {
        var srv = serverMap[b.badge_key] || {};
        var rawHolders = (srv.holders_count !== undefined && srv.holders_count !== null)
          ? srv.holders_count
          : (srv.holdersCount !== undefined && srv.holdersCount !== null)
            ? srv.holdersCount
            : (srv.holder_count !== undefined && srv.holder_count !== null)
              ? srv.holder_count
              : (srv.holderCount !== undefined && srv.holderCount !== null)
                ? srv.holderCount
                : (srv.count || 0);
        var holdersCount = Number(rawHolders) || 0;
        var rewardEnabled = Boolean(
          srv.reward_enabled !== undefined ? srv.reward_enabled : srv.rewardEnabled
        );
        return Object.assign({}, b, {
          iconUrl: r2BadgeUrl(b.filename),
          icon_url: r2BadgeUrl(b.filename),
          tierMeta: BADGE_TIERS[b.tier] || BADGE_TIERS.RARE,
          /* Preserve backend server_key so GRANT/REVOKE calls send exact VPS key */
          server_badge_key: String(srv.badge_key || srv.key || b.badge_key),
          holders_count: holdersCount,
          holdersCount: holdersCount,
          criteria: String(srv.criteria || srv.rule || srv.how_to_earn || '').trim(),
          reward_enabled: rewardEnabled,
          reward_label: String(srv.reward_label || srv.rewardLabel || '').trim(),
          reward_type: String(srv.reward_type || srv.rewardType || '').trim(),
          coupon_code: String(srv.coupon_code || srv.couponCode || '').trim()
        });
      });
  }

  /**
   * Normalizes a student's earned badge item (from offline.badges.liveBoard)
   * onto the authoritative frontend 16-badge master metadata while keeping
   * live earned timestamps, override flags, and claimable coupon fields.
   */
  function enrichEarnedBadge(srvBadge) {
    if (!srvBadge) return null;
    var master = getBadgeMeta(srvBadge);
    if (!master) {
      var rawUrl = srvBadge.icon_url || srvBadge.iconUrl || '';
      return Object.assign({}, srvBadge, {
        iconUrl: rawUrl ? r2Url(rawUrl) : '',
        icon_url: rawUrl ? r2Url(rawUrl) : ''
      });
    }
    return Object.assign({}, srvBadge, {
      badge_key: master.badge_key,
      server_badge_key: String(srvBadge.badge_key || srvBadge.key || master.badge_key),
      tier: master.tier,
      tierColor: master.tierColor,
      tierMeta: BADGE_TIERS[master.tier] || BADGE_TIERS.RARE,
      title: master.title,
      shortTitle: master.shortTitle,
      label: master.title,
      filename: master.filename,
      iconUrl: r2BadgeUrl(master.filename),
      icon_url: r2BadgeUrl(master.filename),
      animal: master.animal,
      tagline: master.tagline,
      meaning: master.meaning,
      coreQuality: master.coreQuality,
      message: master.message,
      couponEligible: master.couponEligible
    });
  }

  /* ==========================================================================
   * 05. EXPORT GPN_BADGES & MERGE INTO BACKWARDS-COMPATIBLE GPN_REGISTRY
   * ========================================================================== */
  var exportsObj = {
    BADGE_TIERS: BADGE_TIERS,
    BADGE_PHILOSOPHY: BADGE_PHILOSOPHY,
    BADGES_MASTER: BADGES_MASTER,
    BADGE_CATALOG: BADGES_MASTER,
    BADGES_BY_KEY: BADGES_BY_KEY,
    BADGES_BY_FILENAME: BADGES_BY_FILENAME,
    getBadgeMeta: getBadgeMeta,
    mergeBadgeCatalog: mergeBadgeCatalog,
    enrichEarnedBadge: enrichEarnedBadge
  };

  global.GPN_BADGES = exportsObj;
  global.GPN_REGISTRY = Object.assign(global.GPN_REGISTRY || {}, exportsObj);
})(window);
