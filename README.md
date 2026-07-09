# LEA Espacio Creativo

Sitio de **sublimado & DTF personalizado**. Probador de productos + catálogo de trabajos
cargados por Lore desde su propio panel, con backend en **Supabase**.

> Funciona en **modo demo** apenas lo abrís (fotos de muestra). Conectás Supabase
> y pasa a usar las fotos reales que sube Lore.

---

## 📁 Estructura

```
Lea espacio creativo/
├── index.html          → sitio público (intro, hero+carrusel, probador, catálogo)
├── admin.html          → panel de Lore (login + subir/editar/borrar trabajos)
├── css/
│   └── styles.css
├── js/
│   ├── config.js       → ⚙️ acá pegás las claves (Supabase + WhatsApp)
│   ├── data.js         → capa de datos (Supabase o demo)
│   ├── probador.js     → visualizador de producto
│   ├── main.js         → intro, carrusel, catálogo, lightbox
│   └── admin.js        → lógica del panel
├── db/
│   └── setup.sql       → script para crear la base en Supabase
└── README.md
```

---

## 🚀 Probarlo ya (modo demo)

Abrí `index.html` con un servidor local (no con doble clic, por las rutas de los `.js`):

```bash
# con Python
python -m http.server 5500
# o con Node
npx serve .
```

Entrá a `http://localhost:5500`. Vas a ver el sitio andando con fotos de muestra.

---

## 🔌 Conectar Supabase (modo real)

1. **Creá el proyecto** gratis en https://supabase.com (New project).
2. **Base de datos**: Supabase → *SQL Editor* → *New query* → pegá todo `db/setup.sql` → **Run**.
   Esto crea la tabla `works`, el bucket de imágenes `works` y los permisos.
3. **Usuario de Lore**: *Authentication → Users → Add user* (email + contraseña).
   En *Authentication → Providers → Email* podés desactivar “Confirm email” para que entre directo.
4. **Claves**: *Project Settings → API* → copiá **Project URL** y **anon public**.
5. Pegalas en `js/config.js`:

   ```js
   window.LEA_CONFIG = {
     SUPABASE_URL: 'https://xxxxx.supabase.co',
     SUPABASE_ANON_KEY: 'eyJhbGci...',
     WHATSAPP: '5491155554444', // número de Lea, con país, sin signos
   };
   ```

6. Recargá. El sitio ya lee/guarda en Supabase. Lore entra por `admin.html`.

> La **anon key es pública** y está pensada para ir en el frontend: con las políticas
> RLS del `setup.sql`, cualquiera puede *ver* trabajos pero solo Lore (logueada) puede
> *subir o borrar*. No subas la `service_role` key acá.

---

## ☁️ Publicar

Es un sitio estático (sin build). Dos caminos:

- **Rápido:** arrastrá la carpeta a [Netlify Drop](https://app.netlify.com/drop) y tenés link al toque.
- **Con Git (recomendado):** subí el repo a GitHub e importalo en **Vercel** → *New Project* → framework **Other**, sin *build command*, output = raíz. Cada push redeploya solo.

Dejá `js/config.js` con las claves cargadas (la `anon key` es pública por diseño; ver nota arriba).

---

## ✅ Lo que pidió Lore — estado

- [x] Animación de entrada (intro) al abrir la home.
- [x] Frase “De un lienzo en blanco a tu diseño” como protagonista del hero.
- [x] Carrusel de fondo en la home con las fotos que ella marque.
- [x] Catálogo donde sube todas las fotos que quiera (con filtros + lightbox).
- [x] Probador para que la gente arme su modelo y lo pida por WhatsApp.

### Hecho recientemente
- Probador jerárquico: producto → modelo → color → diseño (subir imagen/texto).
- Tazas, gorras y mágicos con deformación realista (warp cilíndrico + inclinación 3D).
- Panel: **compresión de imágenes** al subir y **edición** de trabajos (título/categoría/carrusel).

### Próximos pasos sugeridos
- Reordenar trabajos por arrastre en el panel.
- Sumar cintas, pines, escudos y medallas (probador propio, con fotos en blanco).
- Meta-tags + imagen de portada para compartir en redes (Open Graph).
