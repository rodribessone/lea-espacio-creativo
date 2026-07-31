/* =========================================================
   MAIN — intro, carrusel del hero, catálogo, lightbox, reveal.
   ========================================================= */
(function () {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- INTRO ---------- */
  (function intro() {
    const el = document.getElementById('intro');
    if (!el) return;
    if (reduceMotion) {
      el.remove();
      return;
    }
    document.body.style.overflow = 'hidden';
    const mark = el.querySelector('.intro-mark');
    const target = document.querySelector('nav .brand .mark');

    setTimeout(() => {
      document.body.style.overflow = '';
      // Si encontramos el logo del nav, hacemos que la L "vuele" hasta él (FLIP).
      if (mark && target) {
        const a = mark.getBoundingClientRect();
        const b = target.getBoundingClientRect();
        const scale = b.width / a.width;
        const dx = (b.left + b.width / 2) - (a.left + a.width / 2);
        const dy = (b.top + b.height / 2) - (a.top + a.height / 2);
        // Congelar el estado visible ANTES de cortar la animación de entrada,
        // si no la L vuelve a su opacity:0 de base y "desaparece".
        mark.style.animation = 'none';
        mark.style.opacity = '1';
        mark.style.transform = 'scale(1)';
        // forzar reflow para que el transform de partida quede aplicado
        void mark.offsetWidth;
        mark.style.transition = 'transform .8s cubic-bezier(.76,0,.24,1)';
        el.classList.add('fly');
        requestAnimationFrame(() => {
          mark.style.transform = `translate(${dx}px, ${dy}px) scale(${scale})`;
        });
        setTimeout(() => el.remove(), 820);
      } else {
        // Fallback: cortina hacia arriba.
        el.classList.add('done');
        setTimeout(() => el.remove(), 1100);
      }
    }, 2400);
  })();

  /* ---------- MENÚ MOBILE ---------- */
  (function navMenu() {
    const t = document.getElementById('navToggle');
    const links = document.querySelector('.nav-links');
    if (!t || !links) return;
    t.addEventListener('click', () => {
      const open = links.classList.toggle('open');
      t.setAttribute('aria-expanded', open);
    });
    links.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => {
      links.classList.remove('open');
      t.setAttribute('aria-expanded', 'false');
    }));
  })();

  /* ---------- HERO CAROUSEL ---------- */
  async function heroCarousel() {
    const wrap = document.getElementById('heroCarousel');
    if (!wrap) return;
    let works = [];
    try { works = await LEA.listWorks({ carouselOnly: true }); } catch (e) { /* noop */ }

    // Fallback: degradados cálidos si todavía no hay fotos marcadas
    const slides = works.length
      ? works.map((w) => w.url)
      : [
          'linear-gradient(135deg,#2a2118,#0c0b0a)',
          'linear-gradient(135deg,#1b2a30,#0c0b0a)',
          'linear-gradient(135deg,#2a1b22,#0c0b0a)',
        ];

    wrap.innerHTML = slides.map((s, i) => {
      const isImg = !s.startsWith('linear-gradient');
      const bg = isImg ? `background-image:url('${s}')` : `background-image:${s}`;
      return `<div class="slide${i === 0 ? ' show' : ''}" style="${bg}"></div>`;
    }).join('');

    const nodes = [...wrap.querySelectorAll('.slide')];
    if (nodes.length < 2 || reduceMotion) return;
    let i = 0;
    setInterval(() => {
      nodes[i].classList.remove('show');
      i = (i + 1) % nodes.length;
      nodes[i].classList.add('show');
    }, 5000);
  }

  /* ---------- CATÁLOGO ---------- */
  let currentList = [];

  function buildFilters() {
    const box = document.getElementById('catFilters');
    if (!box) return;
    box.innerHTML = LEA.categories.map((c, i) =>
      `<button class="chip ${i === 0 ? 'active' : ''}" data-cat="${c.key}">${c.label}</button>`).join('');
    box.querySelectorAll('.chip').forEach((b) => b.addEventListener('click', () => {
      box.querySelectorAll('.chip').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      loadGallery(b.dataset.cat);
    }));
  }

  function skeleton(n = 6) {
    return Array.from({ length: n }).map(() => '<div class="gallery-skeleton"></div>').join('');
  }

  async function loadGallery(category = 'todos') {
    const grid = document.getElementById('gallery');
    if (!grid) return;
    grid.innerHTML = skeleton();
    let works = [];
    try { works = await LEA.listWorks({ category }); } catch (e) { console.error(e); }
    currentList = works;

    if (!works.length) {
      grid.innerHTML = `<div class="gallery-empty">Todavía no hay trabajos en esta categoría.<br>¡Pronto vamos a ir subiendo más! ✨</div>`;
      return;
    }
    grid.innerHTML = works.map((w, idx) => `
      <figure class="gcard" data-idx="${idx}">
        <span class="tag">${LEA.catLabel(w.category)}</span>
        <img src="${w.url}" alt="${w.title || 'Trabajo de LEA'}" loading="lazy">
        ${w.title ? `<figcaption class="meta"><span>${LEA.catLabel(w.category)}</span><h4>${w.title}</h4></figcaption>` : ''}
      </figure>
    `).join('');
    grid.querySelectorAll('.gcard').forEach((card) =>
      card.addEventListener('click', () => openLightbox(+card.dataset.idx)));
  }

  /* ---------- LIGHTBOX ---------- */
  let lbIdx = 0;
  const lb = document.getElementById('lightbox');
  const lbImg = document.getElementById('lbImg');
  const lbCap = document.getElementById('lbCap');

  function showLb() {
    const w = currentList[lbIdx];
    if (!w) return;
    lbImg.src = w.url;
    lbImg.alt = w.title || 'Trabajo de LEA';
    lbCap.textContent = w.title || '';
  }
  function openLightbox(idx) {
    lbIdx = idx; showLb(); lb.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeLightbox() {
    lb.classList.remove('open'); document.body.style.overflow = '';
  }
  function step(d) { lbIdx = (lbIdx + d + currentList.length) % currentList.length; showLb(); }

  if (lb) {
    document.getElementById('lbClose').addEventListener('click', closeLightbox);
    document.getElementById('lbPrev').addEventListener('click', () => step(-1));
    document.getElementById('lbNext').addEventListener('click', () => step(1));
    lb.addEventListener('click', (e) => { if (e.target === lb) closeLightbox(); });
    document.addEventListener('keydown', (e) => {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    });
  }

  /* ---------- REVEAL EN SCROLL ---------- */
  function revealOnScroll() {
    const items = document.querySelectorAll('.reveal');
    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.14 });
    items.forEach((el) => io.observe(el));
  }

  /* ---------- AÑO DEL FOOTER ---------- */
  (function footYear() {
    const el = document.getElementById('footYear');
    if (el) el.textContent = new Date().getFullYear();
  })();

  /* ---------- CONTADOR DE VISITAS (para el panel de Lore) ---------- */
  if (window.LEA && LEA.trackVisit) LEA.trackVisit();

  /* ---------- INIT ---------- */
  heroCarousel();
  (async () => {
    try { await LEA.loadCategories(); } catch (e) { /* usa las básicas */ }
    buildFilters();
    loadGallery('todos');
  })();
  revealOnScroll();
})();
