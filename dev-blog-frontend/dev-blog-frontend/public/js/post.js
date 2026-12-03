(async function () {
  const root = $('#post');
  const slug = decodeURIComponent(location.pathname.split('/').filter(Boolean).pop() || '');
  const back = '<a class="back" href="/notas">' + icon('arrowLeft') + 'Volver a las notas</a>';

  let user = null;
  try {
    user = await DB.me();
  } catch {}

  try {
    const p = await api('/api/posts/' + encodeURIComponent(slug));
    document.title = p.title;
    const admin = !!user && user.role === 'admin';
    const tags = (p.tags || []).map((t) => '<span class="tag">' + esc(t) + '</span>').join('');
    const isSticker = /\.svg(\?|$)/i.test(p.cover || '');
    const flag =
      p.status === 'draft'
        ? '<span class="draft-flag">Borrador: solo tú puedes verlo</span>'
        : p.status === 'trash'
        ? '<span class="draft-flag trash">En la papelera: solo tú puedes verla</span>'
        : '';

    root.innerHTML =
      back +
      '<article><header class="post-head">' +
      (admin ? '<a class="btn sm soft post-admin" href="/admin#/edit/' + esc(p.id) + '">' + icon('pen') + 'Editar</a>' : '') +
      flag + (tags ? '<div class="tags">' + tags + '</div>' : '') +
      '<h1>' + esc(p.title) + '</h1>' +
      (p.excerpt ? '<p class="lead">' + esc(p.excerpt) + '</p>' : '') +
      '<div class="post-meta"><span>' + fmtDate(p.publishedAt || p.createdAt) + '</span><span>' + p.readingMinutes + ' min de lectura</span>' +
      '<a href="#comentarios" style="text-decoration:none;color:inherit"><span>' + icon('chat') + p.commentCount + (p.commentCount === 1 ? ' comentario' : ' comentarios') + '</span></a></div>' +
      (p.cover ? '<img class="post-cover' + (isSticker ? ' sticker' : '') + '" src="' + esc(safeSrc(p.cover)) + '" alt="">' : '') +
      '</header>' +
      '<div class="prose">' + renderMD(p.content) + '</div></article>' +
      '<section class="comments" id="comentarios" aria-label="Comentarios"></section>';

    Comments.init($('#comentarios'), p, user);
  } catch (e) {
    document.title = 'No encontrada';
    root.innerHTML = back + '<p class="notice">No encontramos esa publicación. Puede que ya no exista o que siga como borrador.</p>';
  }
})();
