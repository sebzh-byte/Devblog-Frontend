(async function () {
  const now = $('#now');
  const about = $('#sobre-mi');
  const recent = $('#recent');

  let settings, posts;
  try {
    [settings, posts] = await Promise.all([DB.settings(), DB.posts()]);
  } catch {
    now.innerHTML =
      '<p class="notice">No pudimos cargar el blog. Si abriste el archivo directamente, inicia el servidor con <code>npm run dev</code> y entra a http://localhost:3000.</p>';
    about.hidden = recent.hidden = true;
    return;
  }

  document.title = settings.title;
  const av = safeSrc(settings.avatar) || '/img/sticker-cloud.svg';
  const isSticker = /\.svg(\?|$)/i.test(av);
  const latest = posts[0];
  const thumb = (p) =>
    p.cover ? '<img src="' + esc(safeSrc(p.cover)) + '" alt="" loading="lazy">' : '<img class="ph" src="/img/sticker-star.svg" alt="">';

  now.innerHTML =
    '<div class="now-top">' +
    '<img class="cover' + (isSticker ? ' sticker' : '') + '" src="' + esc(av) + '" alt="">' +
    '<div><h1>' + esc(settings.title) + '</h1>' +
    '<p class="by">por ' + esc(settings.author || 'mí') + '</p>' +
    '<div class="rule-line" aria-hidden="true"></div>' +
    '<div class="now-actions"><a class="play" href="/notas" aria-label="Leer las notas">' + icon('play') + '</a>' +
    '<a class="btn soft sm" href="#sobre-mi">Conóceme</a></div></div></div>' +
    '<span class="pill">' + posts.length + (posts.length === 1 ? ' nota publicada' : ' notas publicadas') + '</span>' +
    (latest
      ? '<div class="upnext-h">Última nota</div><a class="strip" href="/post/' + encodeURIComponent(latest.slug) + '">' +
        thumb(latest) + '<span>' + esc(latest.title) + '</span><small>' + latest.readingMinutes + ' min</small></a>'
      : '');

  const links = [];
  if (settings.github) links.push(['GitHub', settings.github]);
  if (settings.linkedin) links.push(['LinkedIn', settings.linkedin]);
  if (settings.email) links.push(['Correo', 'mailto:' + settings.email]);

  about.innerHTML =
    (settings.about ? '<div class="about-block"><h2>De qué trata este blog</h2><p>' + esc(settings.about) + '</p></div>' : '') +
    (settings.purpose ? '<div class="about-block"><h2>Por qué lo hago</h2><p>' + esc(settings.purpose) + '</p></div>' : '') +
    (links.length
      ? '<div class="links">' + links.map(([n, u]) => '<a class="btn soft sm" href="' + esc(safeSrc(u)) + '" target="_blank" rel="noopener">' + n + '</a>').join('') + '</div>'
      : '');
  about.hidden = !about.innerHTML;

  const mins = posts.reduce((n, p) => n + (p.readingMinutes || 0), 0);
  $('#vinylTime').textContent = posts.length + (posts.length === 1 ? ' nota' : ' notas') + ' · ' + mins + ' min de lectura';

  const top = posts.filter((p) => p.commentCount > 0).sort((a, b) => b.commentCount - a.commentCount).slice(0, 3);
  recent.innerHTML = posts.length
    ? '<h2>Notas recientes</h2><div class="thumbs">' +
      posts.slice(0, 4).map((p) => '<a class="thumb" href="/post/' + encodeURIComponent(p.slug) + '" title="' + esc(p.title) + '">' + thumb(p) + '</a>').join('') +
      '</div>' +
      (top.length
        ? '<h3>Lo más comentado</h3><div class="ranklist">' +
          top.map((p, i) => '<a class="rank" href="/post/' + encodeURIComponent(p.slug) + '#comentarios">' + thumb(p) + '<span>' + esc(p.title) + '</span><small>' + p.commentCount + (p.commentCount === 1 ? ' comentario' : ' comentarios') + '</small></a>').join('') +
          '</div>'
        : '')
    : '<h2>Notas recientes</h2><p>Aún no hay notas publicadas. Pronto habrá algo por aquí.</p>';
})();
