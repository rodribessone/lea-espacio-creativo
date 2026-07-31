/* =========================================================
   DATA — única puerta a los datos.
   Si Supabase está configurado, usa la base real.
   Si no, devuelve datos DEMO para que el sitio se vea andando.

   Categorías básicas (fijas): remeras | gorras | tazas.
   Lore suma las suyas desde el panel (tabla `categories`).
   ========================================================= */
(function (global) {
  const cfg = global.LEA_CONFIG || {};
  const BUCKET = 'works';
  const DESIGN_BUCKET = 'designs';

  const isPlaceholder = (v) => !v || /^TU_/.test(v);
  const CONFIGURED =
    !isPlaceholder(cfg.SUPABASE_URL) &&
    !isPlaceholder(cfg.SUPABASE_ANON_KEY) &&
    !!global.supabase;

  let sb = null;
  if (CONFIGURED) {
    sb = global.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
  }

  /* ---- categorías para los filtros ----
     Las 'fixed' son las básicas (no se borran). Lore suma las suyas desde el
     panel y se guardan en la tabla `categories` de Supabase. ---- */
  const CATEGORIES = [
    { key: 'todos',   label: 'Todos',   fixed: true },
    { key: 'remeras', label: 'Remeras', fixed: true },
    { key: 'gorras',  label: 'Gorras',  fixed: true },
    { key: 'tazas',   label: 'Tazas',   fixed: true },
  ];
  const catLabel = (k) => (CATEGORIES.find((c) => c.key === k) || {}).label || k;
  /* ---- categorías de DISEÑOS del probador (fútbol, series…) ----
     Las 'fixed' vienen en el código; Lore suma las suyas desde el panel. */
  const DESIGN_CATEGORIES = [
    { key: 'todos',     label: 'Todos',     fixed: true },
    { key: 'futbol',    label: 'Fútbol',    fixed: true },
    { key: 'argentina', label: 'Argentina', fixed: true },
    { key: 'series',    label: 'Series',    fixed: true },
    { key: 'musica',    label: 'Música',    fixed: true },
    { key: 'varios',    label: 'Varios',    fixed: true },
  ];
  const designCatLabel = (k) => (DESIGN_CATEGORIES.find((c) => c.key === k) || {}).label || k;

  // key url-safe a partir del nombre ("Llaveros Premium" → "llaveros-premium")
  const slug = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  // clave de día en hora LOCAL ("2026-07-16"), para agrupar visitas sin líos de zona
  const dayKey = (d) => {
    const x = new Date(d);
    return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  };

  /* ---- placeholder SVG para modo demo ---- */
  function ph(label, c1, c2) {
    const svg =
      `<svg xmlns='http://www.w3.org/2000/svg' width='640' height='640'>` +
      `<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>` +
      `<stop offset='0' stop-color='${c1}'/><stop offset='1' stop-color='${c2}'/></linearGradient></defs>` +
      `<rect width='640' height='640' fill='url(#g)'/>` +
      `<text x='50%' y='50%' fill='rgba(255,255,255,.9)' font-family='Georgia,serif' ` +
      `font-size='40' text-anchor='middle' dominant-baseline='middle'>${label}</text></svg>`;
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
  }

  const DEMO = [
    { id: 'd1', title: 'Remera full color', category: 'remeras',   in_carousel: true,  url: ph('Remera',   '#c9912b', '#e7b248') },
    { id: 'd2', title: 'Gorra con logo',    category: 'gorras',    in_carousel: true,  url: ph('Gorra',    '#3b6e8c', '#86b9d6') },
    { id: 'd3', title: 'Taza mágica',       category: 'tazas',     in_carousel: true,  url: ph('Taza',     '#7a4b2b', '#c9912b') },
    { id: 'd4', title: 'Plato cerámico',    category: 'ceramicos', in_carousel: false, url: ph('Cerámico', '#5a5550', '#b7afa0') },
    { id: 'd5', title: 'Remera evento',     category: 'remeras',   in_carousel: false, url: ph('Evento',   '#8c3b5a', '#e78aa8') },
    { id: 'd6', title: 'Set personalizado', category: 'otros',     in_carousel: true,  url: ph('Set',      '#2f6b4f', '#86d6a8') },
  ];

  function publicUrl(path) {
    return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  }

  const DATA = {
    configured: CONFIGURED,
    categories: CATEGORIES,
    catLabel,

    /* Lista de trabajos. opts: { category, carouselOnly } */
    async listWorks(opts = {}) {
      const { category = 'todos', carouselOnly = false } = opts;
      if (!CONFIGURED) {
        return DEMO.filter(
          (w) =>
            (carouselOnly ? w.in_carousel : true) &&
            (category === 'todos' ? true : w.category === category)
        );
      }
      let q = sb.from('works').select('*').order('created_at', { ascending: false });
      if (carouselOnly) q = q.eq('in_carousel', true);
      if (category && category !== 'todos') q = q.eq('category', category);
      const { data, error } = await q;
      if (error) {
        console.error('[LEA] listWorks', error);
        return [];
      }
      return data.map((w) => ({ ...w, url: publicUrl(w.image_path) }));
    },

    /* Sube una foto al Storage y crea la fila. Requiere sesión. */
    async uploadWork(file, { title, category, in_carousel }) {
      if (!CONFIGURED) throw new Error('Supabase no configurado');
      const safeCat = (category || 'otros').toLowerCase();
      const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
      const path = `${safeCat}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
      const up = await sb.storage.from(BUCKET).upload(path, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type || undefined,
      });
      if (up.error) throw up.error;
      const { error } = await sb
        .from('works')
        .insert({ title: title || null, category: safeCat, image_path: path, in_carousel: !!in_carousel });
      if (error) throw error;
    },

    /* Edita título / categoría / carrusel de un trabajo. Requiere sesión. */
    async updateWork(work, fields = {}) {
      if (!CONFIGURED) throw new Error('Supabase no configurado');
      const patch = {};
      if ('title' in fields) patch.title = (fields.title || '').trim() || null;
      if ('category' in fields) patch.category = (fields.category || 'otros').toLowerCase();
      if ('in_carousel' in fields) patch.in_carousel = !!fields.in_carousel;
      if (!Object.keys(patch).length) return;
      const { error } = await sb.from('works').update(patch).eq('id', work.id);
      if (error) throw error;
    },

    async deleteWork(work) {
      if (!CONFIGURED) throw new Error('Supabase no configurado');
      if (work.image_path) await sb.storage.from(BUCKET).remove([work.image_path]);
      const { error } = await sb.from('works').delete().eq('id', work.id);
      if (error) throw error;
    },

    async setCarousel(work, value) {
      if (!CONFIGURED) throw new Error('Supabase no configurado');
      const { error } = await sb.from('works').update({ in_carousel: !!value }).eq('id', work.id);
      if (error) throw error;
    },

    /* ---- categorías administrables ---- */
    // Carga las categorías personalizadas de Lore y las suma a las básicas.
    async loadCategories() {
      if (!CONFIGURED) return CATEGORIES;
      const { data, error } = await sb.from('categories').select('*').order('created_at', { ascending: true });
      if (error) { console.error('[LEA] loadCategories', error); return CATEGORIES; }
      // vaciar las personalizadas actuales y reconstruir desde la base
      for (let i = CATEGORIES.length - 1; i >= 0; i--) if (!CATEGORIES[i].fixed) CATEGORIES.splice(i, 1);
      data.forEach((c) => { if (!CATEGORIES.some((x) => x.key === c.key)) CATEGORIES.push({ key: c.key, label: c.label, id: c.id }); });
      return CATEGORIES;
    },
    async addCategory(label) {
      if (!CONFIGURED) throw new Error('Supabase no configurado');
      const clean = (label || '').trim();
      if (!clean) throw new Error('Poné un nombre.');
      const key = slug(clean);
      if (!key) throw new Error('Nombre inválido.');
      if (CATEGORIES.some((c) => c.key === key)) throw new Error('Esa categoría ya existe.');
      const { error } = await sb.from('categories').insert({ key, label: clean });
      if (error) throw error;
      await this.loadCategories();
    },
    async deleteCategory(cat) {
      if (!CONFIGURED) throw new Error('Supabase no configurado');
      if (cat.fixed) throw new Error('Las categorías básicas no se borran.');
      const { error } = await sb.from('categories').delete().eq('key', cat.key);
      if (error) throw error;
      await this.loadCategories();
    },

    /* ---- DISEÑOS del probador (los que sube Lore) ---- */
    designCategories: DESIGN_CATEGORIES,
    designCatLabel,

    async loadDesignCategories() {
      if (!CONFIGURED) return DESIGN_CATEGORIES;
      const { data, error } = await sb.from('design_categories').select('*').order('created_at', { ascending: true });
      if (error) { console.error('[LEA] loadDesignCategories', error); return DESIGN_CATEGORIES; }
      for (let i = DESIGN_CATEGORIES.length - 1; i >= 0; i--) if (!DESIGN_CATEGORIES[i].fixed) DESIGN_CATEGORIES.splice(i, 1);
      data.forEach((c) => { if (!DESIGN_CATEGORIES.some((x) => x.key === c.key)) DESIGN_CATEGORIES.push({ key: c.key, label: c.label, id: c.id }); });
      return DESIGN_CATEGORIES;
    },
    async addDesignCategory(label) {
      if (!CONFIGURED) throw new Error('Supabase no configurado');
      const clean = (label || '').trim();
      if (!clean) throw new Error('Poné un nombre.');
      const key = slug(clean);
      if (!key) throw new Error('Nombre inválido.');
      if (DESIGN_CATEGORIES.some((c) => c.key === key)) throw new Error('Esa categoría ya existe.');
      const { error } = await sb.from('design_categories').insert({ key, label: clean });
      if (error) throw error;
      await this.loadDesignCategories();
    },
    async deleteDesignCategory(cat) {
      if (!CONFIGURED) throw new Error('Supabase no configurado');
      if (cat.fixed) throw new Error('Las categorías básicas no se borran.');
      const { error } = await sb.from('design_categories').delete().eq('key', cat.key);
      if (error) throw error;
      await this.loadDesignCategories();
    },

    /* Diseños subidos. Devuelve [] si no hay Supabase (quedan los del código). */
    async listDesigns() {
      if (!CONFIGURED) return [];
      const { data, error } = await sb.from('designs').select('*').order('created_at', { ascending: false });
      if (error) { console.error('[LEA] listDesigns', error); return []; }
      return data.map((d) => ({ ...d, url: sb.storage.from(DESIGN_BUCKET).getPublicUrl(d.image_path).data.publicUrl }));
    },
    async uploadDesign(file, { name, category }) {
      if (!CONFIGURED) throw new Error('Supabase no configurado');
      const safeCat = (category || 'varios').toLowerCase();
      const ext = (file.name.split('.').pop() || 'png').toLowerCase();
      const path = `${safeCat}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
      const up = await sb.storage.from(DESIGN_BUCKET).upload(path, file, {
        cacheControl: '3600', upsert: false, contentType: file.type || undefined,
      });
      if (up.error) throw up.error;
      const { error } = await sb.from('designs')
        .insert({ name: (name || '').trim() || 'Diseño', category: safeCat, image_path: path });
      if (error) throw error;
    },
    async deleteDesign(d) {
      if (!CONFIGURED) throw new Error('Supabase no configurado');
      if (d.image_path) await sb.storage.from(DESIGN_BUCKET).remove([d.image_path]);
      const { error } = await sb.from('designs').delete().eq('id', d.id);
      if (error) throw error;
    },

    /* ---- VISITAS (contador semanal del panel) ---- */
    // Registra una visita, deduplicada por día y navegador (cuenta personas,
    // no recargas). Fire-and-forget: nunca frena la carga de la página.
    async trackVisit() {
      if (!CONFIGURED) return;
      try {
        const key = 'lea_visit_' + dayKey(new Date());
        if (localStorage.getItem(key)) return;
        const { error } = await sb.from('visits').insert({});
        if (!error) localStorage.setItem(key, '1');
      } catch (e) { /* noop */ }
    },
    // Total y desglose por día de los últimos 7 días (hora local).
    async weekVisits() {
      if (!CONFIGURED) return { total: 0, byDay: [] };
      const since = new Date(); since.setHours(0, 0, 0, 0); since.setDate(since.getDate() - 6);
      const { data, error } = await sb.from('visits').select('created_at').gte('created_at', since.toISOString());
      if (error) { console.error('[LEA] weekVisits', error); throw error; }
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - i);
        days.push({ date: d, key: dayKey(d), count: 0 });
      }
      const idx = {}; days.forEach((d, i) => { idx[d.key] = i; });
      data.forEach((r) => { const k = dayKey(new Date(r.created_at)); if (k in idx) days[idx[k]].count++; });
      return { total: data.length, byDay: days };
    },

    /* ---- auth (solo panel) ---- */
    async signIn(email, password) {
      if (!CONFIGURED) throw new Error('Supabase no configurado');
      return sb.auth.signInWithPassword({ email, password });
    },
    async signOut() {
      if (CONFIGURED) await sb.auth.signOut();
    },
    async currentUser() {
      if (!CONFIGURED) return null;
      const { data } = await sb.auth.getUser();
      return data.user;
    },
  };

  global.LEA = DATA;
})(window);
