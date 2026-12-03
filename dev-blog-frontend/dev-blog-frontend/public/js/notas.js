(async function () {
  const profile = $('#profile');
  const list = $('#list');
  const qs = new URLSearchParams(location.search);
  const state = { tab: 'published', tag: qs.get('tag') || '', q: qs.get('q') || '', sort: 'new' };

  let settings, user;
  try {
    [settings, user] = await Promise.all([DB.settings(), DB.me()]);
  } catch {
    list.innerHTML = '<p class="notice">No pudimos cargar las notas. Si abriste el archivo directamente, inicia el servidor con <code>npm run dev</code>.</p>';
    return;
  }
  const admin = !!user && user.role === 'admin';
  document.title = 'Notas · ' + settings.title;
  let posts = [];

  async function load() {
    posts = admin ? await api('/api/posts?status=any') : await DB.posts();
  }

  /* ---------- perfil ---------- */
  function renderProfile() {
    const pub = posts.filter((p) => p.status === 'published');
    const tagCount = new Set(pub.flatMap((p) => p.tags || [])).size;
    const comments = pub.reduce((n, p) => n + (p.commentCount || 0), 0);
    const av = safeSrc(settings.avatar) || '/img/sticker-cloud.svg';
    const links = [];
    if (settings.github) links.push(['GitHub', settings.github]);
    if (settings.linkedin) links.push(['LinkedIn', settings.linkedin]);
    if (settings.email) links.push(['Correo', 'mailto:' + settings.email]);

    profile.innerHTML =
      '<img class="pbanner" src="' + esc(safeSrc(settings.banner) || '/img/banner.svg') + '" alt="">' +
      '<div class="pcard">' +
      '<div class="pavatar"><img class="' + (/\.svg(\?|$)/i.test(av) ? 'sticker' : '') + '" src="' + esc(av) + '" alt="">' +
      '<span class="verified" title="Autor del blog">' + icon('check') + '</span></div>' +
      '<div class="pinfo"><h1>' + esc(settings.author || settings.title) + '</h1>' +
      '<p class="handle">' + esc(settings.tagline || '') + '</p>' +
      (settings.about ? '<p class="bio">' + esc(settings.about.length > 150 ? settings.about.slice(0, 147) + '…' : settings.about) + '</p>' : '') + '</div>' +
      '<div class="pside"><div class="pstats">' +
      '<div class="stat"><b>' + pub.length + '</b><span>Notas</span></div>' +
      '<div class="stat"><b>' + tagCount + '</b><span>Etiquetas</span></div>' +
      '<div class="stat"><b>' + comments + '</b><span>Comentarios</span></div></div>' +
      '<div class="pbtns"><button type="button" class="btn dark sm" id="shareBtn">' + icon('share') + ' Compartir perfil</button>' +
      links.map(([n, u]) => '<a class="btn soft sm" href="' + esc(safeSrc(u)) + '" target="_blank" rel="noopener">' + n + '</a>').join('') +
      '</div></div></div>';

    $('#shareBtn').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(location.origin + '/notas');
        toast('Enlace copiado');
      } catch {
        toast('Copia el enlace desde la barra del navegador', true);
      }
    });
  }

  /* ---------- lista ---------- */
  const TABS = [
    ['published', 'Publicadas'],
    ['draft', 'Borradores'],
    ['trash', 'Papelera']
  ];
  const STATUS_LABEL = { published: 'Publicación', draft: 'Borrador', trash: 'En papelera' };

  function card(p) {
    // Las ilustraciones SVG (stickers) se muestran chicas y centradas; las fotos, a todo el cuadro
    const cover = p.cover
      ? '<img class="' + (/\.svg(\?|$)/i.test(p.cover) ? 'ph' : 'photo') + '" src="' + esc(safeSrc(p.cover)) + '" alt="" loading="lazy">'
      : '<img class="ph" src="/img/sticker-star.svg" alt="">';
    const tags = (p.tags || []).map((t) => '<span class="tag">' + esc(t) + '</span>').join('');
    const href = p.status === 'trash' ? '/admin#/edit/' + p.id : '/post/' + encodeURIComponent(p.slug);

    let actions = '';
    if (admin) {
      const b = (act, cls, ic, label) => '<button type="button" class="btn sm ' + cls + '" data-act="' + act + '">' + icon(ic) + label + '</button>';
      if (p.status === 'trash') {
        actions = b('restore', 'soft', 'restore', 'Restaurar') + b('purge', 'warn', 'trash', 'Eliminar para siempre');
      } else {
        actions =
          '<a class="btn sm soft" href="/admin#/edit/' + esc(p.id) + '">' + icon('pen') + 'Editar</a>' +
          (p.status === 'published' ? b('draft', 'soft', 'eye', 'Pasar a borrador') : b('publish', 'soft', 'check', 'Publicar')) +
          b('trash', 'warn', 'trash', 'Papelera');
      }
    }

    return (
      '<article class="pc" data-id="' + esc(p.id) + '"><a class="pc-main" href="' + href + '">' +
      '<div class="pc-cover">' + cover + '<span class="status ' + p.status + '">' + STATUS_LABEL[p.status] + '</span></div>' +
      '<div class="pc-body">' + (tags ? '<div class="tags">' + tags + '</div>' : '') +
      '<h3>' + esc(p.title) + '</h3>' + (p.excerpt ? '<p>' + esc(p.excerpt) + '</p>' : '') +
      '<div class="pc-foot"><span>' + fmtDate(p.publishedAt || p.createdAt) + ' · ' + p.readingMinutes + ' min' +
      (p.commentCount ? ' · ' + p.commentCount + ' ' + (p.commentCount === 1 ? 'comentario' : 'comentarios') : '') +
      '</span><span class="go">' + icon('chevRight') + '</span></div></div></a>' +
      (actions ? '<div class="pc-actions">' + actions + '</div>' : '') + '</article>'
    );
  }

  const EMPTY = {
    published: 'Aún no hay notas publicadas.',
    draft: 'No tienes borradores. Empieza una nota nueva cuando quieras.',
    trash: 'La papelera está vacía.'
  };

  function renderList() {
    const tab = admin ? state.tab : 'published';
    const inTab = posts.filter((p) => p.status === tab);
    const q = state.q.trim().toLowerCase();
    let shown = inTab.filter(
      (p) =>
        (!state.tag || (p.tags || []).includes(state.tag)) &&
        (!q || (p.title + ' ' + (p.excerpt || '') + ' ' + (p.tags || []).join(' ')).toLowerCase().includes(q))
    );
    if (state.sort === 'old') shown = shown.slice().reverse();
    if (state.sort === 'comments') shown = shown.slice().sort((a, b) => b.commentCount - a.commentCount);

    const count = (s) => posts.filter((p) => p.status === s).length;
    const tags = [...new Set(inTab.flatMap((p) => p.tags || []))].sort();

    list.innerHTML =
      '<div class="listbar">' +
      (admin
        ? '<div class="tabs" role="tablist" aria-label="Estado de las notas">' +
          TABS.map(([k, l]) => '<button type="button" role="tab" class="tab" data-tab="' + k + '" aria-selected="' + (k === tab) + '">' + l + ' <small>' + count(k) + '</small></button>').join('') +
          '</div>'
        : '<h2 style="margin:0">Publicaciones</h2>') +
      '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
      (admin ? '<a class="btn sm" href="/admin#/new">' + icon('plus') + 'Nueva nota</a>' : '') +
      '<select class="sortsel" id="sort" aria-label="Ordenar">' +
      [['new', 'Más recientes'], ['old', 'Más antiguas'], ['comments', 'Más comentadas']].map(([v, l]) => '<option value="' + v + '"' + (v === state.sort ? ' selected' : '') + '>' + l + '</option>').join('') +
      '</select></div></div>' +
      (tab === 'trash' && inTab.length
        ? '<div class="trash-note">' + icon('trash') + 'Las notas en la papelera no se ven en el blog. Puedes restaurarlas o eliminarlas para siempre.</div>'
        : '') +
      (tags.length
        ? '<div class="filters" role="group" aria-label="Filtrar por etiqueta"><button type="button" class="chip" data-tag="" aria-pressed="' + !state.tag + '">Todas</button>' +
          tags.map((t) => '<button type="button" class="chip" data-tag="' + esc(t) + '" aria-pressed="' + (t === state.tag) + '">' + esc(t) + '</button>').join('') + '</div>'
        : '') +
      (state.q ? '<p class="hint">Buscando “' + esc(state.q) + '” · <a href="/notas">quitar búsqueda</a></p>' : '') +
      (shown.length
        ? '<div class="pgrid">' + shown.map(card).join('') + '</div>'
        : '<div class="empty">' +
          (inTab.length ? 'No hay notas con ese filtro. Prueba con otra etiqueta o palabra.' : EMPTY[tab]) +
          (admin && tab !== 'trash' && !inTab.length ? '<br><a class="btn sm" href="/admin#/new">' + icon('plus') + 'Escribir una nota</a>' : '') +
          '</div>');
  }

  list.addEventListener('click', async (e) => {
    const tab = e.target.closest('[data-tab]');
    if (tab) {
      state.tab = tab.dataset.tab;
      state.tag = '';
      return renderList();
    }
    const chip = e.target.closest('.chip[data-tag]');
    if (chip) {
      state.tag = chip.dataset.tag;
      return renderList();
    }
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const id = btn.closest('.pc').dataset.id;
    try {
      switch (btn.dataset.act) {
        case 'trash':
          await api('/api/posts/' + id, { method: 'DELETE' });
          toast('Movida a la papelera');
          break;
        case 'restore':
          await api('/api/posts/' + id + '?action=restore', { method: 'POST' });
          toast('Nota restaurada');
          break;
        case 'purge':
          if (!confirm('¿Eliminar esta nota para siempre? No se puede deshacer.')) return;
          await api('/api/posts/' + id, { method: 'DELETE' });
          toast('Nota eliminada');
          break;
        case 'draft':
          await api('/api/posts/' + id, { method: 'PUT', body: { status: 'draft' } });
          toast('Pasada a borrador');
          break;
        case 'publish':
          await api('/api/posts/' + id, { method: 'PUT', body: { status: 'published' } });
          toast('Publicada');
          break;
      }
      DB.reset();
      await load();
      renderProfile();
      renderList();
    } catch (err) {
      toast(err.message, true);
    }
  });
  list.addEventListener('change', (e) => {
    if (e.target.id === 'sort') {
      state.sort = e.target.value;
      renderList();
    }
  });

  try {
    await load();
  } catch (e) {
    list.innerHTML = '<p class="notice">' + esc(e.message) + '</p>';
    return;
  }
  renderProfile();
  renderList();
})();
