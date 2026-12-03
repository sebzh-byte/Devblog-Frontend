// Configuración del frontend: dónde está la API + CMS (proyecto dev-blog-api-cms).
(function () {
  const local = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  // Cámbialo por la dirección real de tu API cuando la subas a Vercel (sin / al final)
  const API = local ? 'http://localhost:3000' : 'https://TU-API-CMS.vercel.app';
  window.BLOG_CONFIG = {
    API_URL: API,
    OTHER_URL: API, // el panel de escritura (/admin) vive junto con la API
    OTHER_PATHS: ['^/admin']
  };
})();
