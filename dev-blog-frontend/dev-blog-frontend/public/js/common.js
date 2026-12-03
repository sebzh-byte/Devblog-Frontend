// Utilidades compartidas por todas las páginas
(function () {
  const W = window;

  /* ---------- conexión entre proyectos (ver js/config.js) ---------- */
  const CFG = W.BLOG_CONFIG || {};
  const noSlash = (u) => String(u || '').replace(/\/+$/, '');
  W.API_URL = noSlash(CFG.API_URL); // '' = la API está en este mismo dominio
  const OTHER_URL = noSlash(CFG.OTHER_URL);
  const OTHER_PATHS = (CFG.OTHER_PATHS || []).map((r) => new RegExp(r));

  // Rutas que viven en el otro proyecto (ej. /admin en el frontend) -> dirección completa
  W.appUrl = (p) =>
    OTHER_URL && typeof p === 'string' && p.charAt(0) === '/' && p.charAt(1) !== '/' && OTHER_PATHS.some((r) => r.test(p))
      ? OTHER_URL + p
      : p;

  // Archivos subidos en local (/uploads/...) viven en el servidor de la API
  W.mediaUrl = (u) => (W.API_URL && /^\/uploads\//.test(u || '') ? W.API_URL + u : u);

  // Corrige los enlaces que se van pintando en la página
  function fixLinks(node) {
    if (!OTHER_URL || !node || node.nodeType !== 1) return;
    const list = node.matches('a[href^="/"]') ? [node] : [];
    list.concat(Array.from(node.querySelectorAll('a[href^="/"]'))).forEach((a) => {
      const h = a.getAttribute('href');
      const n = W.appUrl(h);
      if (n !== h) a.setAttribute('href', n);
    });
  }
  if (OTHER_URL) {
    fixLinks(document.documentElement);
    new MutationObserver((muts) => muts.forEach((m) => m.addedNodes.forEach(fixLinks))).observe(document.documentElement, {
      childList: true,
      subtree: true
    });
  }

  W.$ = (sel, root) => (root || document).querySelector(sel);
  W.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  W.esc = (s) =>
    String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  W.safeSrc = (u) => (/^\s*(javascript|data|vbscript):/i.test(u || '') ? '' : W.mediaUrl(u || ''));

  W.fmtDate = (iso) =>
    iso ? new Date(iso).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

  W.timeAgo = (iso) => {
    const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 60) return 'hace un momento';
    const m = Math.floor(s / 60);
    if (m < 60) return 'hace ' + m + (m === 1 ? ' minuto' : ' minutos');
    const h = Math.floor(m / 60);
    if (h < 24) return 'hace ' + h + (h === 1 ? ' hora' : ' horas');
    const d = Math.floor(h / 24);
    if (d < 30) return 'hace ' + d + (d === 1 ? ' día' : ' días');
    return fmtDate(iso);
  };

  /* ---------- iconos (trazo simple, 24x24) ---------- */
  const F = 'fill="currentColor" stroke="none"';
  const I = {
    play: '<path ' + F + ' d="M8 5v14l11-7z"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
    heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
    tag: '<path d="M3 12V4h8l9 9-8 8z"/><circle cx="7.5" cy="8.5" r="1"/>',
    pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 7l3 3"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    thumbUp: '<path d="M7 11v9H4v-9z"/><path d="M7 11l4-7a2 2 0 0 1 2 2v4h5a2 2 0 0 1 2 2l-1 6a2 2 0 0 1-2 2H7"/>',
    thumbDown: '<g transform="rotate(180 12 12)"><path d="M7 11v9H4v-9z"/><path d="M7 11l4-7a2 2 0 0 1 2 2v4h5a2 2 0 0 1 2 2l-1 6a2 2 0 0 1-2 2H7"/></g>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    emoji: '<circle cx="12" cy="12" r="9"/><path d="M8 14c1 1.5 2.5 2.2 4 2.2s3-.7 4-2.2"/><circle cx="9" cy="10" r=".8" ' + F + '/><circle cx="15" cy="10" r=".8" ' + F + '/>',
    at: '<circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 4l16 16"/>',
    chevDown: '<path d="M6 9l6 6 6-6"/>',
    chevUp: '<path d="M6 15l6-6 6 6"/>',
    chevRight: '<path d="M9 6l6 6-6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    restore: '<path d="M4 9h11a5 5 0 0 1 0 10H8"/><path d="M8 5L4 9l4 4"/>',
    undo: '<path d="M4 9h11a5 5 0 0 1 0 10H8"/><path d="M8 5L4 9l4 4"/>',
    redo: '<path d="M20 9H9a5 5 0 0 0 0 10h7"/><path d="M16 5l4 4-4 4"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M4 18l5-5 4 4 3-3 4 4"/>',
    video: '<rect x="3" y="6" width="13" height="12" rx="3"/><path d="M16 11l5-3v8l-5-3z"/>',
    youtube: '<rect x="3" y="6" width="18" height="12" rx="4"/><path ' + F + ' d="M10 9.5v5l4.5-2.5z"/>',
    bold: '<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z"/>',
    italic: '<path d="M14 5h-4M14 19h-4M15 5l-6 14"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1" ' + F + '/><circle cx="4.5" cy="12" r="1" ' + F + '/><circle cx="4.5" cy="18" r="1" ' + F + '/>',
    quote: '<path d="M6 17c0-4 1-7 4-8M14 17c0-4 1-7 4-8"/><path d="M5 17h5v-4H5zM13 17h5v-4h-5z"/>',
    code: '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4"/>',
    heading: '<path d="M6 5v14M18 5v14M6 12h12"/>',
    note: '<path d="M5 4h14v10l-6 6H5z"/><path d="M13 20v-6h6"/>',
    bubble: '<path d="M5 6h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-7l-4 3v-3H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    dots: '<circle cx="5" cy="12" r="1.6" ' + F + '/><circle cx="12" cy="12" r="1.6" ' + F + '/><circle cx="19" cy="12" r="1.6" ' + F + '/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
    sliders: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
    logout: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    share: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8 11l8-4M8 13l8 4"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5H5V6h5"/>',
    pin: '<path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>',
    arrowLeft: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'
  };
  W.icon = (name, cls) =>
    '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (I[name] || '') + '</svg>';

  /* ---------- avatares ---------- */
  const TINTS = ['#cfe0f7', '#f8d9df', '#fff0c2', '#d5f0e4', '#e2dcfa'];
  W.avatar = (person, cls) => {
    const p = person || {};
    if (p.avatar) return '<img class="av ' + (cls || '') + '" src="' + esc(safeSrc(p.avatar)) + '" alt="">';
    const name = String(p.name || '?').trim();
    const tint = TINTS[(name.charCodeAt(0) || 0) % TINTS.length];
    return '<span class="av ' + (cls || '') + '" style="background:' + tint + '" aria-hidden="true">' + esc(name.charAt(0).toUpperCase()) + '</span>';
  };

  /* ---------- sesión y API ---------- */
  const KEY = 'devblog_token';
  W.Auth = {
    get() {
      try {
        return localStorage.getItem(KEY) || sessionStorage.getItem(KEY);
      } catch {
        return null;
      }
    },
    set(token, remember) {
      try {
        localStorage.removeItem(KEY);
        sessionStorage.removeItem(KEY);
        (remember ? localStorage : sessionStorage).setItem(KEY, token);
      } catch {}
    },
    clear() {
      try {
        localStorage.removeItem(KEY);
        sessionStorage.removeItem(KEY);
      } catch {}
    }
  };

  const memo = {};
  W.DB = {
    settings: () => memo.s || (memo.s = api('/api/settings')),
    posts: () => memo.p || (memo.p = api('/api/posts')),
    me: () => memo.m || (memo.m = Auth.get() ? api('/api/me').catch(() => null) : Promise.resolve(null)),
    reset: () => {
      delete memo.m;
      delete memo.p;
    }
  };

  W.api = async function (path, opts) {
    opts = opts || {};
    const headers = Object.assign({}, opts.headers);
    const token = Auth.get();
    if (token) headers.Authorization = 'Bearer ' + token;
    let body = opts.body;
    if (body && typeof body !== 'string') {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(body);
    }
    const r = await fetch(W.API_URL + path, Object.assign({}, opts, { headers, body }));
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      if (r.status === 401 && token && path !== '/api/login') {
        Auth.clear();
        delete memo.m;
      }
      const e = new Error(data.error || 'Algo salió mal');
      e.status = r.status;
      throw e;
    }
    return data;
  };

  W.toast = (msg, isError) => {
    let t = $('#toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'toast';
      t.setAttribute('role', 'status');
      t.setAttribute('aria-live', 'polite');
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.className = 'toast show' + (isError ? ' error' : '');
    clearTimeout(W._toastTimer);
    W._toastTimer = setTimeout(() => (t.className = 'toast'), isError ? 5000 : 2400);
  };

  W.loginUrl = (mode) =>
    '/login?next=' + encodeURIComponent(location.pathname + location.search) + (mode ? '&mode=' + mode : '');
})();
