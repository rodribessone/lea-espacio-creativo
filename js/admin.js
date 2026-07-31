/* =========================================================
   ADMIN — login, subida y gestión de trabajos (panel de Lore).
   ========================================================= */
(function () {
  const $ = (id) => document.getElementById(id);
  const views = { setup: $('setupView'), login: $('loginView'), panel: $('panelView') };
  function show(name) {
    Object.entries(views).forEach(([k, el]) => { el.style.display = k === name ? 'block' : 'none'; });
  }
  function alertBox(target, type, msg) {
    target.innerHTML = msg ? `<div class="alert ${type}">${msg}</div>` : '';
  }

  /* Si no hay Supabase, mostramos instrucciones y salimos. */
  if (!LEA.configured) {
    show('setup');
    return;
  }

  /* ---------- AUTH ---------- */
  async function refresh() {
    const user = await LEA.currentUser();
    if (user) { show('panel'); loadStats(); await setupCategories(); await setupDesigns(); loadGrid(); }
    else { show('login'); }
  }

  $('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('loginBtn');
    btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>';
    alertBox($('loginAlert'), '', '');
    try {
      const { error } = await LEA.signIn($('email').value.trim(), $('password').value);
      if (error) throw error;
      await refresh();
    } catch (err) {
      alertBox($('loginAlert'), 'err', traducir(err.message));
    } finally {
      btn.disabled = false; btn.textContent = 'Entrar';
    }
  });

  $('logoutBtn').addEventListener('click', async () => {
    await LEA.signOut();
    show('login');
  });

  function traducir(m = '') {
    if (/Invalid login/i.test(m)) return 'Email o contraseña incorrectos.';
    if (/Email not confirmed/i.test(m)) return 'Falta confirmar el email de la cuenta.';
    return m || 'Ocurrió un error. Probá de nuevo.';
  }

  /* Achica/comprime la foto en el navegador antes de subir: las fotos de
     celu pesan 3–8 MB y tardan un montón. La bajamos a ~1600px y JPEG. */
  function compressImage(file, maxSide = 1600, quality = 0.82) {
    return new Promise((resolve) => {
      if (!/^image\/(jpeg|jpg|png|webp)$/i.test(file.type)) return resolve(file);
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        const k = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
        if (k === 1 && file.size < 700 * 1024) return resolve(file); // ya es liviana
        const w = Math.max(1, Math.round(img.naturalWidth * k));
        const h = Math.max(1, Math.round(img.naturalHeight * k));
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(img, 0, 0, w, h);
        cv.toBlob((blob) => {
          if (!blob) return resolve(file);
          const name = (file.name.replace(/\.[^.]+$/, '') || 'foto') + '.jpg';
          const nf = new File([blob], name, { type: 'image/jpeg' });
          resolve(nf.size < file.size ? nf : file);
        }, 'image/jpeg', quality);
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    });
  }

  /* ---------- SUBIDA ---------- */
  let pickedFile = null;
  const dz = $('dropzone'), fileInput = $('fileInput');

  dz.addEventListener('click', () => fileInput.click());
  dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('drag'); });
  dz.addEventListener('dragleave', () => dz.classList.remove('drag'));
  dz.addEventListener('drop', (e) => {
    e.preventDefault(); dz.classList.remove('drag');
    if (e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]);
  });
  fileInput.addEventListener('change', (e) => { if (e.target.files[0]) setFile(e.target.files[0]); });

  function setFile(f) {
    if (!f.type.startsWith('image/')) { alertBox($('panelAlert'), 'err', 'Elegí un archivo de imagen.'); return; }
    pickedFile = f;
    const r = new FileReader();
    r.onload = (ev) => { $('dzText').innerHTML = `<img src="${ev.target.result}" alt=""><div class="muted">${f.name}</div>`; };
    r.readAsDataURL(f);
  }

  $('uploadForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!pickedFile) { alertBox($('panelAlert'), 'err', 'Primero elegí una foto.'); return; }
    const btn = $('uploadBtn');
    btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> Subiendo…';
    alertBox($('panelAlert'), '', '');
    try {
      const fileToUp = await compressImage(pickedFile);
      await LEA.uploadWork(fileToUp, {
        title: $('titleInput').value.trim(),
        category: $('categoryInput').value,
        in_carousel: $('carouselInput').checked,
      });
      // reset
      pickedFile = null;
      $('uploadForm').reset();
      $('dzText').innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" style="margin:0 auto 8px"><path d="M12 16V4M7 9l5-5 5 5M5 20h14"/></svg>Tocá para elegir una foto o arrastrala acá';
      alertBox($('panelAlert'), 'ok', '¡Listo! El trabajo ya está publicado. ✨');
      loadGrid();
    } catch (err) {
      console.error(err);
      alertBox($('panelAlert'), 'err', 'No se pudo subir: ' + (err.message || 'error desconocido'));
    } finally {
      btn.disabled = false; btn.textContent = 'Subir trabajo';
    }
  });

  /* ---------- CATEGORÍAS ---------- */
  async function setupCategories() {
    try { await LEA.loadCategories(); } catch (e) { console.error(e); }
    populateCatDropdowns();
    renderCatList();
  }
  function catOptions() {
    return LEA.categories.filter((c) => c.key !== 'todos')
      .map((c) => `<option value="${c.key}">${c.label}</option>`).join('');
  }
  function populateCatDropdowns() {
    const up = $('categoryInput'); if (up) up.innerHTML = catOptions();
    const ed = $('editCategory'); if (ed) ed.innerHTML = catOptions();
  }
  function renderCatList() {
    const box = $('catList'); if (!box) return;
    box.innerHTML = LEA.categories.filter((c) => c.key !== 'todos').map((c) =>
      `<span class="cat-chip${c.fixed ? ' fixed' : ''}">${c.label}` +
      (c.fixed ? '' : ` <button class="cat-del" data-key="${c.key}" title="Borrar" aria-label="Borrar">×</button>`) +
      `</span>`).join('');
    box.querySelectorAll('.cat-del').forEach((b) => b.addEventListener('click', async () => {
      const cat = LEA.categories.find((c) => c.key === b.dataset.key);
      if (!cat || !confirm(`¿Borrar la categoría "${cat.label}"? Los trabajos que la tengan quedan sin ese filtro.`)) return;
      try { await LEA.deleteCategory(cat); populateCatDropdowns(); renderCatList(); alertBox($('catAlert'), '', ''); }
      catch (e) { alertBox($('catAlert'), 'err', catError(e)); }
    }));
  }
  // traduce el error crudo de Supabase a algo accionable
  function catError(e) {
    const m = (e && e.message) || '';
    if (/schema cache|does not exist|Could not find the table|Bucket not found/i.test(m)) {
      return 'Falta crear las tablas/bucket en Supabase. Corré <b>db/setup.sql</b> completo en el SQL Editor.';
    }
    return m || 'No se pudo completar la acción.';
  }

  $('addCatBtn').addEventListener('click', async () => {
    const inp = $('newCatInput'); const label = inp.value.trim();
    if (!label) { inp.focus(); return; }
    const btn = $('addCatBtn'); btn.disabled = true;
    alertBox($('catAlert'), '', '');
    try {
      await LEA.addCategory(label);
      inp.value = '';
      populateCatDropdowns(); renderCatList();
      alertBox($('catAlert'), 'ok', `Categoría “${label}” agregada. ✨`);
    } catch (e) {
      alertBox($('catAlert'), 'err', catError(e));
    } finally { btn.disabled = false; }
  });
  $('newCatInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('addCatBtn').click(); } });

  /* ---------- VISITAS ---------- */
  async function loadStats() {
    const totalEl = $('weekTotal'), bars = $('weekBars');
    if (!totalEl || !bars) return;
    try {
      const { total, byDay } = await LEA.weekVisits();
      totalEl.textContent = total;
      const max = Math.max(1, ...byDay.map((d) => d.count));
      const dn = ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá'];
      bars.innerHTML = byDay.map((d) => {
        const h = Math.round((d.count / max) * 100);
        return `<div class="bar"><b>${d.count}</b><i style="height:${h}%"></i><span>${dn[d.date.getDay()]}</span></div>`;
      }).join('');
    } catch (e) {
      totalEl.textContent = '—';
      bars.innerHTML = '<p class="muted" style="font-size:12px">Falta crear la tabla <b>visits</b> en Supabase (bloque 8 de <b>db/setup.sql</b>).</p>';
    }
  }

  /* ---------- DISEÑOS DEL PROBADOR ---------- */
  // Los diseños se achican MANTENIENDO PNG: pasarlos a JPEG mataría la
  // transparencia y quedarían con un rectángulo blanco sobre el producto.
  function resizeKeepAlpha(file, maxSide = 1200) {
    return new Promise((resolve) => {
      if (!/^image\//i.test(file.type)) return resolve(file);
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        const k = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
        if (k === 1 && file.size < 900 * 1024) return resolve(file);
        const w = Math.max(1, Math.round(img.naturalWidth * k));
        const h = Math.max(1, Math.round(img.naturalHeight * k));
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(img, 0, 0, w, h);
        cv.toBlob((b) => {
          if (!b) return resolve(file);
          const name = (file.name.replace(/\.[^.]+$/, '') || 'diseno') + '.png';
          resolve(new File([b], name, { type: 'image/png' }));
        }, 'image/png');
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    });
  }

  let designFilePicked = null;
  const dzD = $('dzDesign'), designFileIn = $('designFile');
  dzD.addEventListener('click', () => designFileIn.click());
  dzD.addEventListener('dragover', (e) => { e.preventDefault(); dzD.classList.add('drag'); });
  dzD.addEventListener('dragleave', () => dzD.classList.remove('drag'));
  dzD.addEventListener('drop', (e) => {
    e.preventDefault(); dzD.classList.remove('drag');
    if (e.dataTransfer.files[0]) setDesignFile(e.dataTransfer.files[0]);
  });
  designFileIn.addEventListener('change', (e) => { if (e.target.files[0]) setDesignFile(e.target.files[0]); });

  function setDesignFile(f) {
    if (!f.type.startsWith('image/')) { alertBox($('designAlert'), 'err', 'Elegí un archivo de imagen.'); return; }
    designFilePicked = f;
    const r = new FileReader();
    r.onload = (ev) => { $('dzDesignText').innerHTML = `<img src="${ev.target.result}" alt=""><div class="muted">${f.name}</div>`; };
    r.readAsDataURL(f);
    if (!$('designName').value.trim()) $('designName').value = f.name.replace(/\.[^.]+$/, '').slice(0, 40);
  }

  async function setupDesigns() {
    try { await LEA.loadDesignCategories(); } catch (e) { console.error(e); }
    populateDesignCats();
    renderDesignCatList();
    loadDesignGrid();
  }
  function designCatOptions() {
    return LEA.designCategories.filter((c) => c.key !== 'todos')
      .map((c) => `<option value="${c.key}">${c.label}</option>`).join('');
  }
  function populateDesignCats() {
    const s = $('designCategory'); if (s) s.innerHTML = designCatOptions();
  }
  function renderDesignCatList() {
    const box = $('designCatList'); if (!box) return;
    box.innerHTML = LEA.designCategories.filter((c) => c.key !== 'todos').map((c) =>
      `<span class="cat-chip${c.fixed ? ' fixed' : ''}">${c.label}` +
      (c.fixed ? '' : ` <button class="cat-del" data-key="${c.key}" title="Borrar">×</button>`) + `</span>`).join('');
    box.querySelectorAll('.cat-del').forEach((b) => b.addEventListener('click', async () => {
      const cat = LEA.designCategories.find((c) => c.key === b.dataset.key);
      if (!cat || !confirm(`¿Borrar la categoría "${cat.label}"?`)) return;
      try { await LEA.deleteDesignCategory(cat); populateDesignCats(); renderDesignCatList(); alertBox($('designCatAlert'), '', ''); }
      catch (e) { alertBox($('designCatAlert'), 'err', catError(e)); }
    }));
  }
  $('addDesignCatBtn').addEventListener('click', async () => {
    const inp = $('newDesignCatInput'); const label = inp.value.trim();
    if (!label) { inp.focus(); return; }
    const btn = $('addDesignCatBtn'); btn.disabled = true;
    alertBox($('designCatAlert'), '', '');
    try {
      await LEA.addDesignCategory(label);
      inp.value = ''; populateDesignCats(); renderDesignCatList();
      alertBox($('designCatAlert'), 'ok', `Categoría “${label}” agregada. ✨`);
    } catch (e) { alertBox($('designCatAlert'), 'err', catError(e)); }
    finally { btn.disabled = false; }
  });
  $('newDesignCatInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); $('addDesignCatBtn').click(); }
  });

  $('designForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!designFilePicked) { alertBox($('designAlert'), 'err', 'Primero elegí un diseño.'); return; }
    const btn = $('designBtn');
    btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> Subiendo…';
    alertBox($('designAlert'), '', '');
    try {
      const f = await resizeKeepAlpha(designFilePicked);
      await LEA.uploadDesign(f, { name: $('designName').value, category: $('designCategory').value });
      designFilePicked = null;
      $('designForm').reset();
      $('dzDesignText').innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" style="margin:0 auto 8px"><path d="M12 16V4M7 9l5-5 5 5M5 20h14"/></svg>Tocá para elegir el diseño (PNG)';
      populateDesignCats();
      alertBox($('designAlert'), 'ok', '¡Listo! Ya está en el probador. ✨');
      loadDesignGrid();
    } catch (err) {
      console.error(err);
      alertBox($('designAlert'), 'err', catError(err));
    } finally { btn.disabled = false; btn.textContent = 'Subir diseño'; }
  });

  async function loadDesignGrid() {
    const grid = $('designGrid'); if (!grid) return;
    grid.innerHTML = '<p class="muted">Cargando…</p>';
    let list = [];
    try { list = await LEA.listDesigns(); } catch (e) { console.error(e); }
    if (!list.length) { grid.innerHTML = '<p class="muted">Todavía no subiste diseños propios.</p>'; return; }
    grid.innerHTML = list.map((d) => `
      <div class="athumb" data-id="${d.id}">
        <img src="${d.url}" alt="${d.name}">
        <div class="athumb-cat">${LEA.designCatLabel(d.category)} · ${d.name}</div>
        <div class="athumb-bar">
          <span></span>
          <button class="del" title="Borrar">🗑</button>
        </div>
      </div>`).join('');
    grid.querySelectorAll('.athumb').forEach((node) => {
      const d = list.find((x) => x.id === node.dataset.id);
      node.querySelector('.del').addEventListener('click', async () => {
        if (!confirm(`¿Borrar el diseño "${d.name}"?`)) return;
        try { await LEA.deleteDesign(d); node.remove(); }
        catch (e) { alertBox($('designAlert'), 'err', 'No se pudo borrar.'); }
      });
    });
  }

  /* ---------- EDITAR (modal) ---------- */
  const editModal = $('editModal');
  let editing = null;

  function openEdit(w) {
    editing = w;
    $('editTitle').value = w.title || '';
    $('editCategory').value = w.category || 'otros';
    $('editCarousel').checked = !!w.in_carousel;
    editModal.style.display = 'flex';
  }
  function closeEdit() { editModal.style.display = 'none'; editing = null; }
  $('editCancel').addEventListener('click', closeEdit);
  editModal.addEventListener('click', (e) => { if (e.target === editModal) closeEdit(); });
  $('editSave').addEventListener('click', async () => {
    if (!editing) return;
    const btn = $('editSave');
    btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>';
    try {
      await LEA.updateWork(editing, {
        title: $('editTitle').value,
        category: $('editCategory').value,
        in_carousel: $('editCarousel').checked,
      });
      closeEdit();
      loadGrid();
    } catch (err) {
      alertBox($('panelAlert'), 'err', 'No se pudo guardar el cambio.');
    } finally {
      btn.disabled = false; btn.textContent = 'Guardar';
    }
  });

  /* ---------- LISTA / GESTIÓN ---------- */
  async function loadGrid() {
    const grid = $('adminGrid');
    grid.innerHTML = '<p class="muted">Cargando…</p>';
    let works = [];
    try { works = await LEA.listWorks({ category: 'todos' }); } catch (e) { console.error(e); }
    if (!works.length) { grid.innerHTML = '<p class="muted">Todavía no subiste ningún trabajo.</p>'; return; }
    grid.innerHTML = works.map((w) => `
      <div class="athumb" data-id="${w.id}">
        <img src="${w.url}" alt="${w.title || ''}">
        <div class="athumb-cat">${LEA.catLabel(w.category)}${w.title ? ' · ' + w.title : ''}</div>
        <div class="athumb-bar">
          <span class="star ${w.in_carousel ? 'on' : ''}" title="Mostrar en carrusel">★</span>
          <button class="edit" title="Editar">✏️</button>
          <button class="del" title="Borrar">🗑</button>
        </div>
      </div>`).join('');

    grid.querySelectorAll('.athumb').forEach((node) => {
      const w = works.find((x) => x.id === node.dataset.id);
      node.querySelector('.star').addEventListener('click', async (e) => {
        const star = e.currentTarget;
        const next = !star.classList.contains('on');
        star.classList.toggle('on', next);
        try { await LEA.setCarousel(w, next); w.in_carousel = next; }
        catch (err) { star.classList.toggle('on', !next); alertBox($('panelAlert'), 'err', 'No se pudo actualizar.'); }
      });
      node.querySelector('.edit').addEventListener('click', () => openEdit(w));
      node.querySelector('.del').addEventListener('click', async () => {
        if (!confirm('¿Borrar este trabajo? No se puede deshacer.')) return;
        try { await LEA.deleteWork(w); node.remove(); }
        catch (err) { alertBox($('panelAlert'), 'err', 'No se pudo borrar.'); }
      });
    });
  }

  refresh();
})();
