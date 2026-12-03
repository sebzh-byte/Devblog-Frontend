# Mi dev-blog — Frontend

Este proyecto es el **blog público**: la presentación con el disco de vinilo, la lista de notas, cada publicación con sus comentarios y el inicio de sesión para lectores.

No guarda datos: todo se lo pide a la API del proyecto **dev-blog-api-cms** con `fetch`. Ahí también está el panel de escritura (CMS).

```
dev-blog-frontend  ──(fetch + token Bearer)──►  dev-blog-api-cms
 localhost:5500                                  localhost:3000
```

## 1. Correrlo en tu computadora

Necesitas [Node.js](https://nodejs.org) 20 o más nuevo. No hay que instalar nada más.

1. Primero arranca la API en una terminal:
   ```powershell
   cd dev-blog-api-cms
   npm run dev
   ```
2. Luego el frontend en otra terminal:
   ```powershell
   cd dev-blog-frontend
   npm run dev
   ```
3. Abre http://localhost:5500

Si la API no está corriendo, las páginas cargan pero sin notas.

## 2. Conexión con la API

Todo se configura en `public/js/config.js`:

| Valor | Para qué sirve |
|---|---|
| `API_URL` | Dirección de la API. En local es `http://localhost:3000` |
| `OTHER_URL` | Dirección del CMS, para el enlace "Panel de escritura" |
| `OTHER_PATHS` | Rutas que llevan al CMS (`/admin`) |

Las imágenes subidas en local (`/uploads/...`) se piden también al servidor de la API.

## 3. Páginas

| Página | Qué hace |
|---|---|
| `/` | Presentación: de qué trata el blog y por qué lo haces, con el disco girando |
| `/notas` | Perfil con banner + tarjetas de las notas, con buscador y filtro por etiqueta |
| `/post/<nombre>` | La nota completa con comentarios, respuestas y reacciones 👍/👎 |
| `/login` | Iniciar sesión o crear cuenta de lector para comentar |

## 4. Subirlo a git y desplegar en Vercel

1. En `public/js/config.js` cambia `https://TU-API-CMS.vercel.app` por la dirección real de tu API (sin `/` al final).
2. Súbelo a su propio repositorio:
   ```powershell
   git init
   git add .
   git commit -m "Frontend del dev-blog"
   git remote add origin https://github.com/TU_USUARIO/dev-blog-frontend.git
   git push -u origin main
   ```
3. En [vercel.com](https://vercel.com): **Add New > Project**, importa el repositorio y pulsa **Deploy**. No necesita variables de entorno ni base de datos.
4. Copia la dirección que te da Vercel y ponla en el proyecto de la API: variable `CORS_ORIGIN` y `OTHER_URL` de su `public/js/config.js`.

## Estructura

```
public/             páginas, estilos, scripts e imágenes
public/js/config.js dirección de la API
server.js           servidor local (npm run dev)
vercel.json         direcciones limpias (/notas, /post/<nombre>)
```
