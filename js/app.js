// Lightweight Standalone Shell for VirtuaReal Bilibili Fans Constellation Dashboard
window.VRApp = (function () {
  const CHART_COLORS = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)', 'var(--c6)'];
  const HEX_COLORS = ['#2563eb', '#0891b2', '#7c3aed', '#d97706', '#059669', '#e11d48'];
  const VALID_VIEWS = new Set(['graph', 'matrix', 'trends', 'method']);
  const THEME_STORAGE_KEY = 'vr-fans-theme';

  const state = {
    MANIFEST: null,
    STREAMER_AVATARS: {},
    streamerAvatarImgs: new Map(),
    streamerAvatarsPromise: null,
    currentView: 'graph',
  };

  let applyingRoute = false;
  let lastSyncedHash = '';
  let routeSeq = 0;

  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, m => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[m]));
  }

  function hashColor(key) {
    const s = String(key || 'x');
    let h = 0;
    for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
    return HEX_COLORS[Math.abs(h) % HEX_COLORS.length];
  }

  // ==================== BILIBILI STREAMER AVATARS ====================
  function getStreamerAvatarDataUrl(sid) {
    const b64 = state.STREAMER_AVATARS && state.STREAMER_AVATARS[String(sid)];
    return b64 ? 'data:image/jpeg;base64,' + b64 : '';
  }

  function getStreamerAvatarImg(sid) {
    const img = state.streamerAvatarImgs.get(String(sid));
    return img && img.complete && img.naturalWidth > 0 ? img : null;
  }

  function renderStreamerAvatarHtml(sid, size = 26, ringColor = '') {
    const url = sid ? getStreamerAvatarDataUrl(sid) : '';
    const ring = ringColor ? `border:2px solid ${ringColor};` : '';
    if (url) {
      return `<img src="${url}" alt="${esc(sid)}" class="avatar-img" style="width:${size}px;height:${size}px;${ring}" />`;
    }
    const ch = (String(sid || '?').trim()[0] || '?').toUpperCase();
    const bg = hashColor(sid);
    const fs = Math.max(9, Math.round(size * 0.44));
    return `<span class="avatar-mono" style="width:${size}px;height:${size}px;background:${bg};font-size:${fs}px;${ring}">${esc(ch)}</span>`;
  }

  function preloadStreamerAvatarImages() {
    for (const [sid, b64] of Object.entries(state.STREAMER_AVATARS || {})) {
      if (!b64 || state.streamerAvatarImgs.has(sid)) continue;
      const img = new Image();
      img.src = 'data:image/jpeg;base64,' + b64;
      state.streamerAvatarImgs.set(sid, img);
    }
  }

  async function ensureStreamerAvatarsLoaded() {
    if (Object.keys(state.STREAMER_AVATARS).length > 0) return state.STREAMER_AVATARS;
    if (state.streamerAvatarsPromise) return state.streamerAvatarsPromise;
    const ver = encodeURIComponent((state.MANIFEST && state.MANIFEST.updated_at) || Date.now());
    state.streamerAvatarsPromise = fetch('./streamer_avatars.json?v=' + ver, { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null))
      .then(obj => {
        if (obj && obj.b) {
          state.STREAMER_AVATARS = obj.b;
          preloadStreamerAvatarImages();
          if (window.VRFans && typeof window.VRFans.onAvatarsLoaded === 'function') {
            window.VRFans.onAvatarsLoaded();
          }
        }
        return state.STREAMER_AVATARS;
      })
      .catch(() => state.STREAMER_AVATARS);
    return state.streamerAvatarsPromise;
  }

  // ==================== HEADER TIMESTAMP HYDRATION ====================
  function updateHeaderUpdated(manifest, errMsg) {
    const el = document.getElementById('header-updated');
    if (!el) return;
    if (manifest) {
      state.MANIFEST = manifest;
      const parts = [];
      if (manifest.updated_at) parts.push(`更新于 ${manifest.updated_at}`);
      else if (manifest.latest_date) parts.push(`最新 ${manifest.latest_date}`);
      if (manifest.actual_days) parts.push(`累计 ${manifest.actual_days} 天`);
      el.textContent = parts.join(' · ') || '每日定时自动同步';
    } else if (errMsg) {
      el.textContent = '数据暂未就绪';
    }
  }

  // ==================== SHAREABLE URL HASH ROUTING & CLIPBOARD ====================
  function safeDecodeSeg(s) {
    try { return decodeURIComponent(s); } catch (_) { return String(s || ''); }
  }

  function parseRouteFromLocation() {
    const rawHash = (window.location && window.location.hash) || '';
    const rawSearch = (window.location && window.location.search) || '';
    const searchParams = new URLSearchParams(rawSearch.replace(/^\?/, ''));

    if (rawHash && rawHash !== '#' && rawHash !== '#/') {
      const stripped = rawHash.replace(/^#\/?/, '');
      const qIdx = stripped.indexOf('?');
      const pathPart = qIdx >= 0 ? stripped.slice(0, qIdx) : stripped;
      const queryPart = qIdx >= 0 ? stripped.slice(qIdx + 1) : '';
      const segs = pathPart.split('/').filter(Boolean).map(safeDecodeSeg);
      const params = new URLSearchParams(queryPart);

      if (segs.length) {
        const first = segs[0].toLowerCase();
        // Clean primary hashes: #graph, #matrix[/<name_or_ruid>], #trends, #method
        if (VALID_VIEWS.has(first)) {
          return {
            view: first,
            arg: segs[1] || '',
            params,
            fromSearch: false,
            hasExplicitRoute: true,
          };
        }
        // Legacy hashes: #fans, #fans/graph, #fans/matrix[/<name_or_ruid>], #fans/trends, #fans/method
        if (first === 'fans') {
          const second = (segs[1] || '').toLowerCase();
          const view = VALID_VIEWS.has(second) ? second : 'graph';
          const arg = VALID_VIEWS.has(second) ? (segs[2] || '') : (segs[1] || '');
          return {
            view,
            arg,
            params,
            fromSearch: false,
            hasExplicitRoute: true,
          };
        }
      }
    }

    // Query parameter fallback: ?view=matrix&ruid=... or legacy ?tab=fans&sub=matrix&ruid=...
    const qView = (searchParams.get('view') || '').trim().toLowerCase();
    if (qView && VALID_VIEWS.has(qView)) {
      const params = new URLSearchParams(searchParams.toString());
      const arg = (params.get('ruid') || params.get('id') || params.get('streamer') || '').trim();
      ['view', 'ruid', 'id', 'streamer'].forEach(k => params.delete(k));
      return {
        view: qView,
        arg,
        params,
        fromSearch: true,
        hasExplicitRoute: true,
      };
    }

    const qTab = (searchParams.get('tab') || '').trim().toLowerCase();
    if (qTab === 'fans' || VALID_VIEWS.has(qTab)) {
      const params = new URLSearchParams(searchParams.toString());
      const sub = (params.get('sub') || '').trim().toLowerCase();
      const view = qTab === 'fans' ? (VALID_VIEWS.has(sub) ? sub : 'graph') : qTab;
      const arg = (params.get('ruid') || params.get('id') || params.get('streamer') || '').trim();
      ['tab', 'sub', 'ruid', 'id', 'streamer'].forEach(k => params.delete(k));
      return {
        view,
        arg,
        params,
        fromSearch: true,
        hasExplicitRoute: true,
      };
    }

    return {
      view: 'graph',
      arg: '',
      params: new URLSearchParams(),
      fromSearch: false,
      hasExplicitRoute: false,
    };
  }

  function syncRouteHash(hashStr, opts = {}) {
    if (applyingRoute && !opts.force) return;
    if (!window.location) return;
    const normalized = hashStr ? (hashStr.startsWith('#') ? hashStr : '#' + hashStr) : '#graph';
    const curSearch = window.location.search || '';
    const needStripSearch = Boolean(
      opts.stripSearchParams && /[?&](view|tab|sub|ruid|id|streamer|win|tier|sort|focus)=/.test(curSearch)
    );
    if (window.location.hash === normalized && !needStripSearch) {
      lastSyncedHash = normalized;
      return;
    }
    lastSyncedHash = normalized;
    try {
      let nextSearch = curSearch;
      if (needStripSearch) {
        const sp = new URLSearchParams(curSearch.replace(/^\?/, ''));
        ['view', 'tab', 'sub', 'ruid', 'id', 'streamer', 'win', 'tier', 'sort', 'focus'].forEach(k => sp.delete(k));
        const rest = sp.toString();
        nextSearch = rest ? '?' + rest : '';
      }
      const basePath = (window.location.pathname || '') + nextSearch;
      if (window.history && typeof window.history.replaceState === 'function') {
        window.history.replaceState(null, '', basePath + normalized);
      } else {
        window.location.hash = normalized;
      }
    } catch (_) {
      try { window.location.hash = normalized; } catch (__) {}
    }
  }

  function syncCurrentHash(opts = {}) {
    if (window.VRFans && typeof window.VRFans.getCurrentHash === 'function') {
      syncRouteHash(window.VRFans.getCurrentHash(), opts);
    } else {
      syncRouteHash(`#${state.currentView || 'graph'}`, opts);
    }
  }

  function flashCopyFeedback(btn) {
    if (!btn) return;
    if (!btn.dataset.origLabel) btn.dataset.origLabel = btn.textContent;
    btn.textContent = '✅ 已复制';
    if (btn._copyTimer) clearTimeout(btn._copyTimer);
    btn._copyTimer = setTimeout(() => {
      btn.textContent = btn.dataset.origLabel || '🔗 分享链接';
      btn._copyTimer = null;
    }, 1800);
  }

  async function copyShareUrl(btn) {
    syncCurrentHash({ force: true });
    const url = (window.location && window.location.href) || '';
    if (!url) return false;
    let ok = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(url);
        ok = true;
      }
    } catch (_) {
      ok = false;
    }
    if (!ok && document.body && typeof document.execCommand === 'function') {
      try {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (_) {
        ok = false;
      }
    }
    flashCopyFeedback(btn);
    return ok;
  }

  async function applyRouteFromLocation(opts = {}) {
    const seq = ++routeSeq;
    const route = parseRouteFromLocation();
    applyingRoute = true;
    try {
      state.currentView = route.view;
      if (window.VRFans && typeof window.VRFans.applyRoute === 'function') {
        await window.VRFans.applyRoute(route.view, route.arg, route.params, { isInitial: Boolean(opts.isInitial) });
      }
    } finally {
      if (seq === routeSeq) {
        applyingRoute = false;
      }
    }
    if (seq !== routeSeq) return;
    if (route.hasExplicitRoute || !opts.isInitial) {
      syncCurrentHash({ force: true, stripSearchParams: route.fromSearch });
    }
  }

  // ==================== THEME, EVENTS & BOOT ====================
  function initShellEvents() {
    // Theme initialization & toggle persisted under 'vr-fans-theme'
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    let savedTheme = null;
    try { savedTheme = localStorage.getItem(THEME_STORAGE_KEY); } catch (_) {}
    document.documentElement.setAttribute('data-theme', savedTheme || (prefersDark ? 'dark' : 'light'));

    const themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        const cur = document.documentElement.getAttribute('data-theme');
        const next = cur === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        try { localStorage.setItem(THEME_STORAGE_KEY, next); } catch (_) {}
        if (window.VRFans && typeof window.VRFans.render === 'function') {
          window.VRFans.render();
        }
      });
    }

    const shareBtn = document.getElementById('share-link-btn');
    if (shareBtn) {
      shareBtn.addEventListener('click', () => copyShareUrl(shareBtn));
    }

    window.addEventListener('hashchange', () => {
      const curHash = (window.location && window.location.hash) || '';
      if (curHash && curHash === lastSyncedHash) return;
      applyRouteFromLocation();
    });

    // PNG Export Modal close & ESC key
    const pngBackdrop = document.getElementById('png-modal-backdrop');
    const pngClose = document.getElementById('png-modal-close');
    if (pngClose && pngBackdrop) {
      pngClose.addEventListener('click', () => pngBackdrop.classList.add('hidden'));
    }
    if (pngBackdrop) {
      pngBackdrop.addEventListener('click', e => {
        if (e.target === e.currentTarget) pngBackdrop.classList.add('hidden');
      });
    }
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && pngBackdrop && !pngBackdrop.classList.contains('hidden')) {
        pngBackdrop.classList.add('hidden');
      }
    });

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (window.VRFans && typeof window.VRFans.onResize === 'function') {
          window.VRFans.onResize();
        }
      }, 160);
    });
  }

  async function boot() {
    initShellEvents();
    // Kick off circular Bilibili streamer avatar fetch immediately in parallel with fans_data
    ensureStreamerAvatarsLoaded();
    if (window.VRFans && typeof window.VRFans.init === 'function') {
      window.VRFans.init();
    }
    await applyRouteFromLocation({ isInitial: true });
  }

  document.addEventListener('DOMContentLoaded', boot);

  return {
    CHART_COLORS,
    HEX_COLORS,
    state,
    esc,
    hashColor,
    getStreamerAvatarDataUrl,
    getStreamerAvatarImg,
    renderStreamerAvatarHtml,
    ensureStreamerAvatarsLoaded,
    updateHeaderUpdated,
    syncRouteHash,
    syncCurrentHash,
    copyShareUrl,
    applyRouteFromLocation,
  };
})();
