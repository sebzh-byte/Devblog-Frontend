// Menú lateral (con el disco), buscador y cuenta. Se usa en todas las páginas con <aside id="side">.
(async function () {
  const side = $('#side');
  if (!side) return;
  const page = document.body.dataset.page || '';

  let settings = { title: 'Mi dev-blog', tagline: '', avatar: '/img/sticker-cloud.svg' };
  let posts = [];
  let user = null;
  try {
    [settings, posts, user] = await Promise.all([DB.settings(), DB.posts().catch(() => []), DB.me()]);
  } catch {}

  const avatarSrc = esc(safeSrc(settings.avatar) || '/img/sticker-cloud.svg');
  const counts = {};
  posts.forEach((p) => (p.tags || []).forEach((t) => (counts[t] = (counts[t] || 0) + 1)));
  const tags = Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b));
  const params = new URLSearchParams(location.search);
  const curTag = page === 'notes' ? params.get('tag') : null;

  const items = [
    ['home', '/', 'play', 'Inicio'],
    ['notes', '/notas', 'compass', 'Notas'],
    ['about', '/#sobre-mi', 'heart', 'Sobre mí']
  ];
  if (user && user.role === 'admin') items.push(['admin', '/admin', 'pen', 'Panel de escritura']);

  const menu = items
    .map(
      ([key, href, ic, label]) =>
        '<a href="' + href + '"' + (key === page ? ' aria-current="page"' : '') + '>' + icon(ic) + '<span>' + label + '</span></a>'
    )
    .join('');

  const tagList = tags.length
    ? tags
        .map(
          (t) =>
            '<a href="/notas?tag=' + encodeURIComponent(t) + '"' + (t === curTag ? ' aria-current="true"' : '') + '>' +
            esc(t) + '<small>' + counts[t] + '</small></a>'
        )
        .join('')
    : '<span class="side-empty">Aún no hay etiquetas</span>';

  const who = user
    ? '<div class="who">' + avatar(user, 'sm') + '<span>' + esc(user.name) + '</span></div>' +
      '<button type="button" class="iconbtn" id="logoutBtn" title="Cerrar sesión" aria-label="Cerrar sesión">' + icon('logout') + '</button>'
    : '<a class="btn sm light" href="' + loginUrl() + '">Iniciar sesión</a>' +
      '<a class="side-link" href="' + loginUrl('register') + '">Crear cuenta</a>';

  side.innerHTML =
    '<a class="brand" href="/"><span class="mini"><img src="' + avatarSrc + '" alt=""></span>' +
    '<span class="brand-t"><b>' + esc(settings.title) + '</b><small>' + esc(settings.tagline || '') + '</small></span></a>' +
    '<nav class="menu" aria-label="Principal">' + menu + '</nav>' +
    '<div class="side-h">Etiquetas</div>' +
    '<nav class="taglist" aria-label="Etiquetas">' + tagList + '</nav>' +
    '<form class="sidesearch" action="/notas" method="get" role="search">' + icon('search') +
    '<input type="search" name="q" placeholder="Buscar notas" aria-label="Buscar notas" value="' + esc(page === 'notes' ? params.get('q') || '' : '') + '"></form>' +
    '<div class="userbar">' + who + '</div>';

  // Barra superior en pantallas chicas
  const bar = document.createElement('header');
  bar.className = 'mbar';
  bar.innerHTML =
    '<button type="button" class="iconbtn" id="burger" aria-label="Abrir menú" aria-expanded="false">' + icon('menu') + '</button>' +
    '<a class="brand-sm" href="/"><span class="mini"><img src="' + avatarSrc + '" alt=""></span>' + esc(settings.title) + '</a>';
  document.body.prepend(bar);
  const scrim = document.createElement('div');
  scrim.className = 'scrim';
  document.body.appendChild(scrim);

  const setOpen = (open) => {
    document.body.classList.toggle('side-open', open);
    $('#burger').setAttribute('aria-expanded', String(open));
  };
  $('#burger').addEventListener('click', () => setOpen(!document.body.classList.contains('side-open')));
  scrim.addEventListener('click', () => setOpen(false));
  side.addEventListener('click', (e) => {
    if (e.target.closest('a')) setOpen(false);
  });

  const out = $('#logoutBtn');
  if (out) {
    out.addEventListener('click', () => {
      Auth.clear();
      DB.reset();
      location.reload();
    });
  }
})();
