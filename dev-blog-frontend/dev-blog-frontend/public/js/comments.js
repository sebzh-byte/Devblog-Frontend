// Comentarios de una publicación: respuestas, votos, orden y emojis. Hace falta una cuenta para participar.
window.Comments = (function () {
  const EMOJIS = ['😊', '🥹', '😂', '🥰', '😭', '🤔', '🤯', '🫶', '👍', '👏', '🙌', '🔥', '💡', '✨', '🌸', '💙', '⭐', '🎉', '📚', '💻', '☕', '🍓', '🌈', '🐱'];

  function body(text) {
    return esc(text)
      .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener nofollow">$1</a>')
      .replace(/(^|\s)(@[\p{L}\d._-]+)/gu, '$1<span class="mention">$2</span>')
      .replace(/\n/g, '<br>');
  }

  function init(root, post, user) {
    let list = [];
    let sort = 'recent';
    let reply = null; // { id, text }
    let menu = null; // id del comentario con el menú abierto
    const folded = new Set();

    const toolbar =
      '<div class="ctools">' +
      '<button type="button" class="tbtn" data-act="link" title="Agregar enlace" aria-label="Agregar enlace">' + icon('link') + '</button>' +
      '<button type="button" class="tbtn" data-act="emoji" title="Emojis" aria-label="Emojis" aria-expanded="false">' + icon('emoji') + '</button>' +
      '<button type="button" class="tbtn" data-act="at" title="Mencionar" aria-label="Mencionar">' + icon('at') + '</button>';
    const pop = '<div class="emoji-pop" hidden>' + EMOJIS.map((e) => '<button type="button" data-emoji="' + e + '" aria-label="' + e + '">' + e + '</button>').join('') + '</div>';

    function composerHtml(kind, text) {
      const isReply = kind === 'reply';
      return (
        '<div class="' + (isReply ? 'replybox' : 'composer') + '" data-kind="' + kind + '">' +
        (isReply ? '' : avatar(user)) +
        '<div class="cbox"><textarea maxlength="1500" placeholder="' + (isReply ? 'Escribe tu respuesta…' : 'Comparte lo que piensas…') + '" aria-label="' + (isReply ? 'Tu respuesta' : 'Tu comentario') + '">' + esc(text || '') + '</textarea>' +
        toolbar + '<span class="grow"></span>' +
        (isReply ? '<button type="button" class="btn sm soft" data-act="cancel">Cancelar</button> ' : '') +
        '<button type="button" class="btn sm" data-act="send">' + (isReply ? 'Responder' : 'Comentar') + '</button></div>' + pop + '</div></div>'
      );
    }

    // La barra de herramientas debe quedar dentro de .cbox: se arma en dos pasos
    function box(kind, text) {
      const isReply = kind === 'reply';
      const html =
        '<div class="' + (isReply ? 'replybox' : 'composer') + '" data-kind="' + kind + '">' +
        (isReply ? '' : avatar(user)) +
        '<div class="cbox"><textarea maxlength="1500" placeholder="' + (isReply ? 'Escribe tu respuesta…' : 'Comparte lo que piensas…') + '" aria-label="' + (isReply ? 'Tu respuesta' : 'Tu comentario') + '">' + esc(text || '') + '</textarea>' +
        toolbar + '<span class="grow"></span>' +
        (isReply ? '<button type="button" class="btn sm soft" data-act="cancel">Cancelar</button>&nbsp;' : '') +
        '<button type="button" class="btn sm" data-act="send">' + (isReply ? 'Responder' : 'Comentar') + '</button></div>' +
        pop + '</div></div>';
      return html;
    }

    function itemHtml(c, replies, isReply) {
      const canDelete = c.mine || (user && user.role === 'admin');
      const open = reply && reply.id === c.id;
      const folds = !isReply && replies.length;
      return (
        '<div class="thread" data-id="' + c.id + '"><div class="ci">' + avatar(c.author) + '<div>' +
        '<div class="ci-top"><span class="ci-name">' + esc(c.author.name) + '</span>' +
        (c.author.isAdmin ? '<span class="ci-badge">Autor</span>' : '') +
        '<span class="ci-time">' + timeAgo(c.createdAt) + '</span>' +
        (canDelete
          ? '<span class="ci-menu"><button type="button" data-act="menu" aria-label="Más opciones" aria-expanded="' + (menu === c.id) + '">' + icon('dots') + '</button>' +
            (menu === c.id ? '<div class="ci-pop"><button type="button" data-act="delete">' + icon('trash') + 'Eliminar comentario</button></div>' : '') + '</span>'
          : '') +
        '</div><p class="ci-text">' + body(c.text) + '</p>' +
        '<div class="ci-actions">' +
        '<button type="button" class="vote" data-act="like" aria-pressed="' + (c.myVote === 'like') + '" aria-label="Me gusta">' + icon('thumbUp') + c.likes + '</button>' +
        '<button type="button" class="vote" data-act="dislike" aria-pressed="' + (c.myVote === 'dislike') + '" aria-label="No me gusta">' + icon('thumbDown') + c.dislikes + '</button>' +
        '<button type="button" class="linkbtn' + (open ? ' on' : '') + '" data-act="reply">Responder</button>' +
        (folds
          ? '<button type="button" class="linkbtn on" data-act="fold" aria-expanded="' + !folded.has(c.id) + '">Respuestas (' + replies.length + ') ' + icon(folded.has(c.id) ? 'chevDown' : 'chevUp') + '</button>'
          : '') +
        '</div>' + (open ? box('reply', reply.text) : '') + '</div></div>' +
        (folds && !folded.has(c.id)
          ? '<div class="replies">' + replies.map((r) => itemHtml(r, [], true)).join('') + '</div>'
          : '') +
        '</div>'
      );
    }

    function render() {
      const roots = list.filter((c) => !c.parentId);
      const byParent = {};
      list.filter((c) => c.parentId).forEach((c) => (byParent[c.parentId] = byParent[c.parentId] || []).push(c));
      if (sort === 'recent') roots.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      if (sort === 'old') roots.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      if (sort === 'top') roots.sort((a, b) => b.likes - b.dislikes - (a.likes - a.dislikes) || new Date(b.createdAt) - new Date(a.createdAt));

      $('#cthread').innerHTML =
        '<div class="c-head"><h2>Comentarios <span class="count">' + list.length + '</span></h2>' +
        '<label class="c-sort">' + icon('sliders') + '<select id="csort" aria-label="Ordenar comentarios">' +
        [['recent', 'Más recientes'], ['old', 'Más antiguos'], ['top', 'Más votados']].map(([v, l]) => '<option value="' + v + '"' + (v === sort ? ' selected' : '') + '>' + l + '</option>').join('') +
        '</select></label></div>' +
        (roots.length
          ? roots.map((c) => itemHtml(c, byParent[c.id] || [], false)).join('')
          : '<div class="empty">Aún no hay comentarios. Sé la primera persona en comentar.</div>');
    }

    root.innerHTML =
      (user
        ? '<div id="cmain">' + box('main') + '</div>'
        : '<div class="login-prompt"><span>Para comentar necesitas una cuenta.</span><div>' +
          '<a class="btn sm" href="' + loginUrl() + '">Iniciar sesión</a>' +
          '<a class="btn sm soft" href="' + loginUrl('register') + '">Crear cuenta</a></div></div>') +
      '<div id="cthread"><p class="hint">Cargando comentarios…</p></div>';

    async function load() {
      try {
        list = await api('/api/comments?post=' + encodeURIComponent(post.id));
        render();
      } catch (e) {
        $('#cthread').innerHTML = '<p class="notice">' + esc(e.message) + '</p>';
      }
    }

    const need = (msg) => {
      if (user) return true;
      toast(msg || 'Inicia sesión para participar', true);
      return false;
    };

    function insertAt(ta, text) {
      const s = ta.selectionStart;
      ta.setRangeText(text, s, ta.selectionEnd, 'end');
      ta.focus();
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    }

    root.addEventListener('input', (e) => {
      if (e.target.tagName === 'TEXTAREA' && reply && e.target.closest('.replybox')) reply.text = e.target.value;
    });
    root.addEventListener('change', (e) => {
      if (e.target.id === 'csort') {
        sort = e.target.value;
        render();
      }
    });

    root.addEventListener('click', async (e) => {
      const emoji = e.target.closest('[data-emoji]');
      if (emoji) {
        const c = emoji.closest('[data-kind]');
        insertAt($('textarea', c), emoji.dataset.emoji);
        $('.emoji-pop', c).hidden = true;
        return;
      }
      const btn = e.target.closest('[data-act]');
      if (!btn) {
        if (menu) {
          menu = null;
          render();
        }
        return;
      }
      const act = btn.dataset.act;
      const thread = btn.closest('.thread');
      const id = thread && thread.dataset.id;
      const item = id && list.find((c) => c.id === id);
      const composer = btn.closest('[data-kind]');

      try {
        if (act === 'emoji') {
          const p = $('.emoji-pop', composer);
          p.hidden = !p.hidden;
          btn.setAttribute('aria-expanded', String(!p.hidden));
        } else if (act === 'at') {
          insertAt($('textarea', composer), '@');
        } else if (act === 'link') {
          const url = prompt('Pega la dirección del enlace (https://…)');
          if (url && /^https?:\/\//i.test(url.trim())) insertAt($('textarea', composer), url.trim() + ' ');
          else if (url) toast('El enlace debe empezar con https://', true);
        } else if (act === 'cancel') {
          reply = null;
          render();
        } else if (act === 'send') {
          const ta = $('textarea', composer);
          const text = ta.value.trim();
          if (!text) return toast('Escribe algo antes de enviar', true);
          const isReply = composer.dataset.kind === 'reply';
          btn.disabled = true;
          try {
            const created = await api('/api/comments', {
              method: 'POST',
              body: { postId: post.id, parentId: isReply ? reply.id : null, text }
            });
            list.push(created);
            if (isReply) {
              folded.delete(created.parentId);
              reply = null;
            } else {
              ta.value = '';
            }
            render();
            toast(isReply ? 'Respuesta publicada' : 'Comentario publicado');
          } finally {
            btn.disabled = false;
          }
        } else if (act === 'like' || act === 'dislike') {
          if (!need('Inicia sesión para votar')) return;
          const next = item.myVote === act ? 'none' : act;
          const updated = await api('/api/comments/' + id, { method: 'PUT', body: { vote: next } });
          Object.assign(item, updated);
          render();
        } else if (act === 'reply') {
          if (!need('Inicia sesión para responder')) return;
          if (reply && reply.id === id) reply = null;
          else reply = { id, text: item.parentId ? '@' + item.author.name.split(' ')[0] + ' ' : '' };
          render();
          const ta = $('.replybox textarea', root);
          if (ta) {
            ta.focus();
            ta.setSelectionRange(ta.value.length, ta.value.length);
          }
        } else if (act === 'fold') {
          folded.has(id) ? folded.delete(id) : folded.add(id);
          render();
        } else if (act === 'menu') {
          menu = menu === id ? null : id;
          render();
        } else if (act === 'delete') {
          menu = null;
          if (!confirm('¿Eliminar este comentario? Si tiene respuestas, también se eliminan.')) return render();
          await api('/api/comments/' + id, { method: 'DELETE' });
          list = list.filter((c) => c.id !== id && c.parentId !== id);
          render();
          toast('Comentario eliminado');
        }
      } catch (err) {
        toast(err.message, true);
      }
    });

    load();
  }

  return { init };
})();
