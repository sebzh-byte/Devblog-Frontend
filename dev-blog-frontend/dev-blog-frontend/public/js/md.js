// Mini renderizador de Markdown (sin dependencias). Escapa todo el HTML primero,
// así que el contenido de las publicaciones no puede inyectar scripts.
// Soporta: títulos, negritas, cursivas, listas, citas/notas, código, enlaces,
// imágenes, videos (archivo .mp4/.webm/.mov, YouTube o Vimeo) y separadores.
(function (root) {
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function okUrl(u) {
    u = String(u).trim();
    return /^(javascript|data|vbscript):/i.test(u) ? '#' : u;
  }

  // Recibe una URL ya escapada; devuelve HTML de video embebido o null
  function embed(u) {
    var yt = u.match(
      /^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/watch\?(?:[^#]*[&;])?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([\w-]{11})/i
    );
    if (yt) {
      return (
        '<div class="embed"><iframe src="https://www.youtube-nocookie.com/embed/' +
        yt[1] +
        '" title="Video de YouTube" loading="lazy" allow="accelerometer; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>'
      );
    }
    var vm = u.match(/^https?:\/\/(?:www\.)?vimeo\.com\/(\d+)/i);
    if (vm) {
      return (
        '<div class="embed"><iframe src="https://player.vimeo.com/video/' +
        vm[1] +
        '" title="Video de Vimeo" loading="lazy" allowfullscreen></iframe></div>'
      );
    }
    if (/\.(mp4|webm|mov|m4v|ogv)(\?[^"]*)?$/i.test(u)) {
      return '<video controls preload="metadata" playsinline src="' + u + '"></video>';
    }
    return null;
  }

  function media(url, alt) {
    var u = okUrl(url);
    if (window.mediaUrl) u = mediaUrl(u); // archivos subidos en el servidor de la API
    return embed(u) || '<img src="' + u + '" alt="' + alt + '" loading="lazy">';
  }

  function inline(t) {
    var codes = [];
    t = t.replace(/`([^`]+)`/g, function (m, c) {
      codes.push('<code>' + c + '</code>');
      return '\u0000' + (codes.length - 1) + '\u0000';
    });
    t = t.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, function (m, alt, u) {
      return media(u, alt);
    });
    t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, txt, u) {
      return '<a href="' + okUrl(u) + '" target="_blank" rel="noopener">' + txt + '</a>';
    });
    t = t
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
      .replace(/~~([^~]+)~~/g, '<del>$1</del>');
    return t.replace(/\u0000(\d+)\u0000/g, function (m, i) {
      return codes[i];
    });
  }

  var START = /^(```|:::|#{1,4}\s|&gt;|\s*[-*+]\s+|\s*\d+[.)]\s+|(-{3,}|\*{3,})$)/;

  function blocks(lines) {
    var out = [];
    var i = 0;
    while (i < lines.length) {
      var l = lines[i];
      var m;

      if (/^```/.test(l)) {
        var buf = [];
        i++;
        while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
        i++;
        out.push('<pre><code>' + buf.join('\n') + '</code></pre>');
        continue;
      }
      if (!l.trim()) {
        i++;
        continue;
      }
      // Bloques especiales: :::nota ... :::  y  :::pensamiento ... :::
      if ((m = l.match(/^:::\s*(nota|pensamiento)\s*$/i))) {
        var kind = m[1].toLowerCase();
        var inner = [];
        i++;
        while (i < lines.length && !/^:::\s*$/.test(lines[i])) inner.push(lines[i++]);
        i++;
        out.push(
          '<aside class="callout callout-' + kind + '"><span class="callout-label">' +
            (kind === 'nota' ? 'Nota' : 'Pensamiento') + '</span>' + blocks(inner) + '</aside>'
        );
        continue;
      }
      if ((m = l.match(/^(#{1,4})\s+(.*)$/))) {
        var n = Math.min(m[1].length + 1, 4);
        out.push('<h' + n + '>' + inline(m[2]) + '</h' + n + '>');
        i++;
        continue;
      }
      if (/^(-{3,}|\*{3,})\s*$/.test(l)) {
        out.push('<hr>');
        i++;
        continue;
      }
      if (/^&gt;/.test(l)) {
        var q = [];
        while (i < lines.length && /^&gt;/.test(lines[i])) q.push(lines[i++].replace(/^&gt;\s?/, ''));
        out.push('<blockquote>' + blocks(q) + '</blockquote>');
        continue;
      }
      if (/^\s*[-*+]\s+/.test(l)) {
        var ul = [];
        while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
          ul.push('<li>' + inline(lines[i++].replace(/^\s*[-*+]\s+/, '')) + '</li>');
        }
        out.push('<ul>' + ul.join('') + '</ul>');
        continue;
      }
      if (/^\s*\d+[.)]\s+/.test(l)) {
        var ol = [];
        while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
          ol.push('<li>' + inline(lines[i++].replace(/^\s*\d+[.)]\s+/, '')) + '</li>');
        }
        out.push('<ol>' + ol.join('') + '</ol>');
        continue;
      }

      var para = [];
      while (i < lines.length && lines[i].trim() && !(para.length && START.test(lines[i]))) {
        para.push(lines[i++]);
      }
      var text = para.join('\n').trim();

      var img = text.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
      if (img) {
        var html = media(img[2], img[1]);
        var isVideo = /^<(video|div class="embed")/.test(html);
        out.push(
          '<figure>' + html + (img[1] && !isVideo ? '<figcaption>' + img[1] + '</figcaption>' : '') + '</figure>'
        );
        continue;
      }
      var bare = /^https?:\/\/\S+$/.test(text) ? embed(text) : null;
      if (bare) {
        out.push('<figure>' + bare + '</figure>');
        continue;
      }
      out.push('<p>' + inline(text).replace(/\n/g, '<br>') + '</p>');
    }
    return out.join('\n');
  }

  root.renderMD = function (src) {
    return blocks(esc(String(src || '').replace(/\r\n?/g, '\n')).split('\n'));
  };
})(window);
