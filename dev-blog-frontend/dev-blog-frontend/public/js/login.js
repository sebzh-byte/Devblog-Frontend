// Inicio de sesión y creación de cuenta (misma pantalla, dos modos)
(async function () {
  const qs = new URLSearchParams(location.search);
  let mode = qs.get('mode') === 'register' ? 'register' : 'login';
  // Solo se permite volver a páginas de este mismo sitio
  const n = qs.get('next') || '';
  const next = n.startsWith('/') && !n.startsWith('//') && !n.startsWith('/login') ? n : '';

  const form = $('#form');
  const err = $('#err');

  try {
    const s = await DB.settings();
    $('#lgTitle').textContent = s.title;
    const av = safeSrc(s.avatar);
    if (av) $('#lgAvatar').src = av;
  } catch {}

  const me = await DB.me().catch(() => null);
  if (me) return location.replace(appUrl(next || (me.role === 'admin' ? '/notas' : '/')));

  const eye = $('#eye');
  eye.innerHTML = icon('eye');
  eye.addEventListener('click', () => {
    const show = $('#pw').type === 'password';
    $('#pw').type = show ? 'text' : 'password';
    eye.innerHTML = icon(show ? 'eyeOff' : 'eye');
    eye.setAttribute('aria-label', show ? 'Ocultar contraseña' : 'Mostrar contraseña');
  });

  function draw() {
    const reg = mode === 'register';
    document.title = reg ? 'Crear cuenta' : 'Iniciar sesión';
    $('#lgHead').textContent = reg ? 'Crea tu cuenta' : '¡Hola de nuevo!';
    $('#lgSub').textContent = reg ? 'Con tu cuenta puedes comentar y reaccionar en las notas' : 'Escribe tus datos para continuar';
    $('#nameWrap').hidden = !reg;
    $('#pw').autocomplete = reg ? 'new-password' : 'current-password';
    $('#pw').placeholder = reg ? 'Mínimo 6 caracteres' : '';
    $('#go').textContent = reg ? 'Crear cuenta' : 'Entrar';
    err.textContent = '';
    $('#switch').innerHTML = reg
      ? '¿Ya tienes cuenta? <button type="button" id="swBtn">Inicia sesión</button>'
      : '¿Aún no tienes cuenta? <button type="button" id="swBtn">Crea una</button>';
    $('#swBtn').addEventListener('click', () => {
      mode = reg ? 'login' : 'register';
      draw();
    });
  }
  draw();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    err.textContent = '';
    const btn = $('#go');
    const body = { email: $('#email').value, password: $('#pw').value };
    if (mode === 'register') body.name = $('#name').value;
    if (!body.email.trim() || !body.password) {
      err.textContent = 'Escribe tu correo y tu contraseña';
      return;
    }
    btn.disabled = true;
    try {
      const res = await api(mode === 'register' ? '/api/register' : '/api/login', { method: 'POST', body });
      Auth.set(res.token, $('#remember').checked);
      DB.reset();
      location.href = appUrl(next || (res.user.role === 'admin' ? '/notas' : '/'));
    } catch (ex) {
      err.textContent = ex.message;
      btn.disabled = false;
    }
  });
})();
