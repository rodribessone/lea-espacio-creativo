/* =========================================================
   PROBADOR — visualizador de producto + arma el pedido WhatsApp.
   Los productos y sus variantes viven en js/mockups.js.
   ========================================================= */
(function () {
  const state = {
    prod: 'prenda',
    mIdx: 0,
    cIdx: 0,
    view: 'frente',      // prendas: vista visible (frente | espalda)
    zone: 'pecho',       // prendas: zona de estampado elegida
    design: 'pr',
    designName: 'Patricio Rey',
    designCat: 'todos',  // filtro de categoría de diseños
    custom: null,        // dataURL ya procesado (fondo quitado / recortado)
    customType: null,    // 'sticker' (logo/dibujo) | 'photo' (foto real)
    lastCustom: null,    // último diseño subido (para volver a elegirlo sin re-subir)
    photoShape: 'full',  // completa (imagen entera) | circle | heart
    placement: 'spot',   // 'spot' (centrado) | 'wrap' (toda la taza)
    designScale: 1,      // tamaño del diseño en modo centrado (0.45–1.15)
    // encuadre dentro de la máscara (pan/zoom estilo foto de perfil),
    // guardado POR FORMA para no perder el ajuste al cambiar y volver
    maskAdj: { circle: { x: 0, y: 0, z: 1 }, heart: { x: 0, y: 0, z: 1 } },
    text: '',            // texto del cliente
    textPos: 'bottom',   // top | center | bottom
    textFont: 'script',  // script | serif | sans
    textColor: '#1a1303',
  };

  const CALIB = /[?&#]calibrar/.test(location.href); // modo calibración
  const FONTS = { script: "'Marck Script',cursive", serif: "'Fraunces',serif", sans: "'Outfit',sans-serif" };
  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* =========================================================
     ENCUADRE EN MÁSCARA (círculo/corazón): arrastrás la foto
     dentro de la forma y hacés zoom (rueda, pellizco o slider),
     como el editor de foto de perfil. La imagen nunca deja
     huecos: se limita para cubrir siempre la máscara (cover).
     ========================================================= */
  let maskDragging = false;

  function maskActive() {
    return !!(state.custom && state.customType === 'photo' &&
      state.placement === 'spot' && state.photoShape !== 'full');
  }
  function maskAdjCur() { return maskActive() ? state.maskAdj[state.photoShape] : null; }
  function maskEls() {
    const p = document.querySelector('.mockup-print.maskable');
    if (!p) return null;
    const sh = p.querySelector('.shape');
    const im = sh && sh.querySelector('img');
    return im ? { p, sh, im } : null;
  }
  /* límite tipo cover: la foto siempre cubre la forma completa */
  function clampMask() {
    const e = maskEls(), adj = maskAdjCur();
    if (!e || !adj) return;
    const s = state.designScale || 1;
    const r = e.sh.getBoundingClientRect();
    const bw = r.width / s, bh = r.height / s;
    const ar = (e.im.naturalWidth / e.im.naturalHeight) || 1;
    let cw = bw, ch = bw / ar;
    if (ch < bh) { ch = bh; cw = bh * ar; }
    const mx = Math.max(0, (cw * adj.z - bw) / 2);
    const my = Math.max(0, (ch * adj.z - bh) / 2);
    adj.x = Math.max(-mx, Math.min(mx, adj.x));
    adj.y = Math.max(-my, Math.min(my, adj.y));
  }
  function applyMaskTransform() {
    const e = maskEls(), adj = maskAdjCur();
    if (!e || !adj) return;
    e.im.style.transform = `translate(${adj.x}px, ${adj.y}px) scale(${adj.z})`;
  }
  function syncMaskZoomUI() {
    const adj = maskAdjCur();
    const sl = document.getElementById('maskZoom');
    if (adj && sl) sl.value = adj.z;
  }
  function setMaskZoom(z) {
    const adj = maskAdjCur();
    if (!adj) return;
    adj.z = Math.min(3, Math.max(1, z));
    clampMask(); applyMaskTransform(); syncMaskZoomUI();
  }

  function initMaskPan() {
    if (!maskActive()) return;
    const print = document.querySelector('.mockup-print');
    if (!print || !print.querySelector('.shape')) return;
    print.classList.add('maskable');
    const adj = maskAdjCur();
    clampMask(); applyMaskTransform(); syncMaskZoomUI();

    const pointers = new Map();
    let start = null, startDist = 0, startZ = 1;
    const S = () => state.designScale || 1;

    print.addEventListener('pointerdown', (e) => {
      print.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) {
        start = { x: e.clientX, y: e.clientY, ax: adj.x, ay: adj.y };
        maskDragging = true; print.classList.add('grabbing');
      } else if (pointers.size === 2) {
        const p = [...pointers.values()];
        startDist = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
        startZ = adj.z; start = null;
      }
      e.preventDefault();
    });
    print.addEventListener('pointermove', (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const p = [...pointers.values()];
        const d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
        if (startDist > 0) { adj.z = Math.min(3, Math.max(1, startZ * d / startDist)); clampMask(); applyMaskTransform(); syncMaskZoomUI(); }
      } else if (start) {
        adj.x = start.ax + (e.clientX - start.x) / S();
        adj.y = start.ay + (e.clientY - start.y) / S();
        clampMask(); applyMaskTransform();
      }
    });
    const end = (e) => {
      pointers.delete(e.pointerId);
      if (pointers.size === 0) { start = null; maskDragging = false; print.classList.remove('grabbing'); }
    };
    print.addEventListener('pointerup', end);
    print.addEventListener('pointercancel', end);
    print.addEventListener('wheel', (e) => {
      e.preventDefault();
      setMaskZoom(adj.z * (e.deltaY < 0 ? 1.08 : 0.92));
    }, { passive: false });
  }

  /* transform del diseño centrado: escala + inclinación 3D (para gorras de costado) */
  function spotTransform() {
    const t = model().tilt || {};
    const rx = t.rx || 0, ry = t.ry || 0;
    let rot = t.rot || 0;
    if (isGarment() && currentZone()) rot += currentZone().rot || 0;  // giro por zona (mangas)
    const persp = (rx || ry) ? 'perspective(520px) ' : '';
    return `${persp}rotateX(${rx}deg) rotateY(${ry}deg) rotate(${rot}deg) scale(${state.designScale})`;
  }

  /* contenido del estampado centrado: diseño (escalable/inclinable) + texto opcional */
  function spotContentHTML() {
    const design = `<div class="spot-design" style="transform:${spotTransform()}">${designLayerHTML()}</div>`;
    const t = state.text.trim();
    const text = t ? `<div class="ptext pos-${state.textPos}" style="font-family:${FONTS[state.textFont]};color:${state.textColor}">${esc(t)}</div>` : '';
    return design + text;
  }

  const product = () => (window.LEA_MOCKUPS || {})[state.prod];
  const model = () => product().models[state.mIdx] || product().models[0];
  const color = () => model().colors[state.cIdx] || model().colors[0];

  /* prendas: modelo con vistas (frente/espalda) y zonas de estampado */
  const isGarment = () => !!model().bases;
  const currentZone = () => (model().zones || []).find((z) => z.key === state.zone) || (model().zones || [])[0];
  // al cambiar de prenda/producto, dejar una zona y vista válidas
  function syncZone() {
    if (!isGarment()) return;
    const z = model().zones[0];
    state.zone = z.key; state.view = z.view;
  }

  /* ---- diseños de muestra (PNG en assets/designs, ya limpios) ---- */
  const designs = {
    pr:         { name: 'Patricio Rey', img: 'assets/designs/pr.png', cat: 'musica' },
    corazon:    { name: 'Corazón Redondos', img: 'assets/designs/corazon.png', cat: 'musica' },
    river:      { name: 'River Plate', img: 'assets/designs/river.png', cat: 'futbol' },
    boca:       { name: 'Boca Juniors', img: 'assets/designs/boca.png', cat: 'futbol' },
    messi:      { name: 'Messi', img: 'assets/designs/messi.png', cat: 'futbol' },
    arg:        { name: 'Argentina campeón', img: 'assets/designs/arg.png', cat: 'argentina' },
    mate:       { name: 'Mate argentino', img: 'assets/designs/mate.png', cat: 'argentina' },
    bob:        { name: 'Bob Esponja', img: 'assets/designs/bob.png', cat: 'series' },
    heisenberg: { name: 'Heisenberg', img: 'assets/designs/heisenberg.png', cat: 'series' },
    jordan:     { name: 'Jordan', img: 'assets/designs/jordan.png', cat: 'varios' },
    vibes:      { name: 'Good Vibes', img: 'assets/designs/vibes.png', cat: 'varios' },
    sillas:     { name: 'Sillas de plástico', img: 'assets/designs/sillas.png', cat: 'varios' },
  };
  // cada preset puede ser una imagen (img) o un SVG embebido (svg)
  const designHTML = (d) => (d.img ? `<img src="${d.img}" alt="${esc(d.name)}">` : d.svg);

  function isLight(hex) {
    const c = (hex || '').replace('#', '');
    if (c.length < 6) return true;
    const r = parseInt(c.substr(0, 2), 16), g = parseInt(c.substr(2, 2), 16), b = parseInt(c.substr(4, 2), 16);
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.55;
  }
  function designLayerHTML() {
    if (state.custom) {
      // foto con recorte en forma (círculo/corazón); si no, imagen entera (contain)
      if (state.customType === 'photo' && state.placement !== 'wrap' && state.photoShape !== 'full') {
        const a = state.maskAdj[state.photoShape];
        return `<div class="shape ${state.photoShape}"><img src="${state.custom}" style="transform:translate(${a.x}px, ${a.y}px) scale(${a.z})" alt="foto"></div>`;
      }
      return `<img src="${state.custom}" alt="diseño">`;
    }
    return designHTML(designs[state.design]);
  }

  /* =========================================================
     Procesado del diseño subido (todo en el navegador):
     - Si ya trae transparencia → es un sticker: solo se recortan
       los márgenes vacíos para que llene bien la zona.
     - Si no trae y el fondo es liso (logo guardado como JPG) →
       se borra el fondo por inundación desde los bordes y se
       recorta. Queda como estampado real.
     - Si es una foto (fondo complejo) → se enmarca en una forma
       (redondeada / círculo / corazón), como en el sublimado real.
     ========================================================= */
  function processUpload(dataURL, cb) {
    const img = new Image();
    img.onload = () => {
      const MAX = 1400;
      const k = Math.min(1, MAX / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * k));
      const h = Math.max(1, Math.round(img.naturalHeight * k));
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const ctx = cv.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      const id = ctx.getImageData(0, 0, w, h); const d = id.data;

      let hasAlpha = false;
      for (let i = 3; i < d.length; i += 4) { if (d[i] < 250) { hasAlpha = true; break; } }

      let type = 'sticker';
      if (!hasAlpha) {
        const px = (x, y) => { const i = (y * w + x) * 4; return [d[i], d[i + 1], d[i + 2]]; };
        const corners = [px(2, 2), px(w - 3, 2), px(2, h - 3), px(w - 3, h - 3)];
        const avg = [0, 1, 2].map((ch) => corners.reduce((a, c) => a + c[ch], 0) / 4);
        const uniform = corners.every((c) => Math.hypot(c[0] - avg[0], c[1] - avg[1], c[2] - avg[2]) < 32);
        if (uniform) {
          // fondo liso → borrarlo por inundación desde los bordes
          const TOL = 36; const seen = new Uint8Array(w * h); const stack = [];
          for (let x = 0; x < w; x++) { stack.push(x, (h - 1) * w + x); }
          for (let y = 0; y < h; y++) { stack.push(y * w, y * w + w - 1); }
          while (stack.length) {
            const p = stack.pop(); if (seen[p]) continue; seen[p] = 1;
            const i = p * 4;
            if (Math.hypot(d[i] - avg[0], d[i + 1] - avg[1], d[i + 2] - avg[2]) > TOL) continue;
            d[i + 3] = 0;
            const x = p % w, y = (p / w) | 0;
            if (x > 0) stack.push(p - 1);
            if (x < w - 1) stack.push(p + 1);
            if (y > 0) stack.push(p - w);
            if (y < h - 1) stack.push(p + w);
          }
          ctx.putImageData(id, 0, 0);
        } else {
          type = 'photo';
        }
      }

      if (type === 'sticker') {
        // recortar márgenes transparentes para que el arte llene la zona
        let minX = w, minY = h, maxX = -1, maxY = -1;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            if (d[(y * w + x) * 4 + 3] > 10) {
              if (x < minX) minX = x; if (x > maxX) maxX = x;
              if (y < minY) minY = y; if (y > maxY) maxY = y;
            }
          }
        }
        if (maxX - minX > 4 && maxY - minY > 4) {
          const pad = Math.round(Math.max(w, h) * 0.02);
          minX = Math.max(0, minX - pad); minY = Math.max(0, minY - pad);
          maxX = Math.min(w - 1, maxX + pad); maxY = Math.min(h - 1, maxY + pad);
          const cw = maxX - minX + 1, ch = maxY - minY + 1;
          const cv2 = document.createElement('canvas'); cv2.width = cw; cv2.height = ch;
          cv2.getContext('2d').drawImage(cv, minX, minY, cw, ch, 0, 0, cw, ch);
          cb(cv2.toDataURL('image/png'), type); return;
        }
      }
      cb(cv.toDataURL('image/png'), type);
    };
    img.src = dataURL;
  }
  function printStyle(p) {
    return `left:${p.x}%;top:${p.y}%;width:${p.w}%;height:${p.h}%;transform:translateZ(28px)` +
      (p.rotate ? ` rotate(${p.rotate}deg)` : '');
  }
  function maskCss(src) {
    return `-webkit-mask:url('${src}') center/contain no-repeat;mask:url('${src}') center/contain no-repeat;`;
  }

  /* ---- render ---- */
  /* =========================================================
     Estampa envolvente realista:
     - La imagen se DEFORMA con proyección cilíndrica (canvas):
       más alta en el centro, comprimida y arqueada en los bordes,
       con sombreado de curvatura horneado en los costados.
     - La capa se recorta con la SILUETA de la taza (máscara con
       la foto del producto), así el estampado termina justo
       donde termina la taza — nada de rectángulos flotando.
     ========================================================= */
  let wrapCache = { key: null, url: null };

  function wrapKey() {
    const z = model().wrap, w = Object.assign({}, model().warp || {});
    delete w.rotate; // rotar se aplica por CSS, no regenera el warp
    return state.custom.length + '|' + state.custom.slice(-40) + '|' + model().name +
      '|' + z.x + ',' + z.y + ',' + z.w + ',' + z.h + '|' + JSON.stringify(w);
  }

  function buildWrap(cb) {
    const zone = model().wrap;
    const img = new Image();
    img.onload = () => {
      const mk = document.querySelector('.mockup');
      const ratio = mk && mk.clientHeight
        ? (mk.clientWidth * zone.w / 100) / (mk.clientHeight * zone.h / 100)
        : 1.3;
      const cw = 900, chg = Math.max(200, Math.round(cw / ratio));
      const pad = Math.round(chg * 0.5);           // margen para que el arco no se corte
      const H = chg + 2 * pad;
      const cv = document.createElement('canvas'); cv.width = cw; cv.height = H;
      const ctx = cv.getContext('2d');

      const wp = model().warp || {};
      const arc = Math.PI * (wp.arc != null ? wp.arc : 0.86); // arco visible del cilindro
      const th = arc / 2, sinT = Math.sin(th), cosT = Math.cos(th);
      const SHADE = wp.shade != null ? wp.shade : 0.38;       // oscurecido lateral
      // curvas independientes: cuánto baja cada borde en el centro (en alturas).
      // compat: si no están, se derivan de arch/bulge viejos.
      const A = wp.arch != null ? wp.arch : 0;
      const B = wp.bulge != null ? wp.bulge : 0.09;
      const ARCH_TOP = wp.archTop != null ? wp.archTop : (A - B / 2);
      const ARCH_BOT = wp.archBot != null ? wp.archBot : (A + B / 2);

      const srcW = img.naturalWidth, srcH = img.naturalHeight;
      const sliceW = Math.max(1.5, srcW / cw * 2);
      for (let x = 0; x < cw; x++) {
        const t = (2 * x / (cw - 1)) - 1;          // -1..1 en pantalla
        const theta = Math.asin(Math.max(-1, Math.min(1, t * sinT))); // ángulo sobre el cilindro
        const s = 0.5 + theta / arc;                // posición real en el arte
        const f = 1 - t * t;                        // 1 centro → 0 borde
        const yTop = pad + ARCH_TOP * f * chg;
        const colH = Math.max(1, chg * (1 + (ARCH_BOT - ARCH_TOP) * f));
        ctx.drawImage(img, s * (srcW - 1), 0, sliceW, srcH, x, yTop, 1, colH);
      }
      // sombreado de curvatura en los costados (solo sobre el arte)
      ctx.globalCompositeOperation = 'source-atop';
      for (let x = 0; x < cw; x += 2) {
        const t = (2 * x / (cw - 1)) - 1;
        const theta = Math.asin(Math.max(-1, Math.min(1, t * sinT)));
        const k = (Math.cos(theta) - cosT) / (1 - cosT);
        const a = SHADE * (1 - k);
        if (a > 0.015) { ctx.fillStyle = `rgba(20,12,6,${a})`; ctx.fillRect(x, 0, 2, H); }
      }
      // lienzo trapezoidal: ancho propio de arriba y de abajo (sigue el cono
      // de la taza). perspTop/perspBot = cuánto se ensancha (+) o angosta (-)
      // cada borde. Compat: 'taper' viejo = ensanchar arriba.
      const pTop = wp.perspTop != null ? wp.perspTop : (wp.taper != null ? wp.taper : 0);
      const pBot = wp.perspBot != null ? wp.perspBot : 0;
      const pMid = wp.perspMid != null ? wp.perspMid : 0; // 0 = lados rectos
      let outCv = cv;
      if (pTop || pBot || pMid) {
        const cv2 = document.createElement('canvas'); cv2.width = cw; cv2.height = H;
        const c2 = cv2.getContext('2d');
        const sTop = 1 + pTop, sBot = 1 + pBot, sMid = 1 + (pTop + pBot) / 2 + pMid;
        for (let y = 0; y < H; y++) {
          const f = y / H;                       // 0 arriba → 1 abajo
          // curva cuadrática por arriba/medio/abajo → lados curvos (panza)
          const s = sTop * 2 * (f - 0.5) * (f - 1) - sMid * 4 * f * (f - 1) + sBot * 2 * f * (f - 0.5);
          c2.drawImage(cv, 0, y, cw, 1, (cw - cw * s) / 2, y, cw * s, 1);
        }
        outCv = cv2;
      }
      wrapCache = { key: wrapKey(), url: outCv.toDataURL('image/png') };
      cb();
    };
    img.src = state.custom;
  }

  /* la imagen del warp incluye 0.5·alto de margen arriba y abajo, así que
     se coloca al doble de alto y corrida medio alto hacia arriba */
  function wrapLayerHTML(zone, tone, base) {
    const top = zone.y - zone.h * 0.5;
    const h = zone.h * 2;
    const rot = (model().warp && model().warp.rotate) || 0;
    const t = model().tilt || {};
    const rx = t.rx || 0, ry = t.ry || 0;   // inclinación 3D (gorras de costado)
    const seam = t.seam || 0;               // pliegue central (costura de la gorra)
    const parts = [];
    if (rot) parts.push(`rotate(${rot}deg)`);
    if (rx || ry) parts.push(`rotateX(${rx}deg) rotateY(${ry}deg)`);
    const grpTf = parts.length ? `transform:${parts.join(' ')};` : '';
    const persp = (rx || ry) ? 'perspective:700px;' : '';
    // costura central: sombra + luz finita en el medio del panel, con multiply
    // para que "parta" el diseño como el pliegue real de una gorra.
    const seamHTML = seam ? `<div style="position:absolute;left:50%;top:0;width:2.5%;height:100%;transform:translateX(-50%);mix-blend-mode:multiply;background:linear-gradient(90deg,rgba(255,255,255,${(seam * 0.5).toFixed(3)}),rgba(0,0,0,${seam}) 45%,rgba(0,0,0,${seam}) 55%,rgba(255,255,255,${(seam * 0.5).toFixed(3)}))"></div>` : '';
    return `<div class="mockup-print ${tone}" style="left:0;top:0;width:100%;height:100%;${persp}transform:translateZ(28px);${maskCss(base)}">
      <div style="position:absolute;left:${zone.x}%;top:${top}%;width:${zone.w}%;height:${h}%;${grpTf}">
        <img src="${wrapCache.url}" alt="diseño" style="position:absolute;inset:0;width:100%;height:100%;object-fit:fill">
        ${seamHTML}
      </div>
    </div>`;
  }

  /* devuelve el HTML de la capa envolvente, o null si aún se está generando */
  function wrapPrint(tone, base) {
    if (wrapCache.key !== wrapKey()) {
      buildWrap(() => renderCanvas());
      return null;
    }
    return wrapLayerHTML(model().wrap, tone, base);
  }

  function renderMagic(m, c) {
    const isWrap = state.custom && state.placement === 'wrap' && !!model().wrap;
    // base negra real → el diseño va nítido (normal), no multiply (se comería en el negro)
    let printHTML;
    if (isWrap) {
      printHTML = wrapPrint('dark', c.base) || '';
    } else {
      const bigZone = state.custom && !(state.customType === 'photo' && state.photoShape !== 'full');
      const p = bigZone ? (model().wrap || model().print) : (c.print || model().print);
      printHTML = `<div class="mockup-print dark" style="${printStyle(p)}">${spotContentHTML()}</div>`;
    }
    if (CALIB) {
      // en calibración NO aplicamos el revelado: mostramos el diseño directo
      // (si no, cada cambio re-tapa la taza y no se puede calibrar)
      document.getElementById('canvas').innerHTML =
        `<div class="mockup">
          <img class="mockup-base" src="${c.base}" alt="${m.label}">
          ${printHTML}
          <div class="mockup-holo" style="${maskCss(c.base)}"></div>
          <div class="mockup-glare" style="${maskCss(c.base)}"></div>
        </div>`;
      initMaskPan();
      return;
    }
    document.getElementById('canvas').innerHTML =
      `<div class="mockup magic-mug">
        <img class="mockup-base" src="${c.base}" alt="${m.label}">
        ${printHTML}
        <div class="mug-coat" style="${maskCss(c.base)}"></div>
        <div class="mug-steam"><span></span><span></span><span></span></div>
        <div class="mockup-holo" style="${maskCss(c.base)}"></div>
        <div class="mockup-glare" style="${maskCss(c.base)}"></div>
        <div class="mug-hint">Tocá la taza para revelar 💧</div>
      </div>`;
    initMaskPan();
  }

  function renderCanvas() {
    const canvas = document.getElementById('canvas');
    const m = product();
    if (!m) { canvas.innerHTML = ''; return; }
    const c = color();
    if (m.magic) { renderMagic(m, c); return; }

    const garment = isGarment();
    // prendas: la base sale de la vista (frente/espalda); el resto, del color.
    const base = garment ? model().bases[state.view] : c.base;
    const isWrap = !garment && state.custom && state.placement === 'wrap' && !!model().wrap;
    // zona en modo centrado: imagen "completa"/sticker usa el cuerpo (para poder
    // agrandarla casi hasta la taza entera); círculo/corazón y presets, zona chica.
    const bigZone = state.custom && !(state.customType === 'photo' && state.photoShape !== 'full');
    const p = garment ? currentZone().print
      : (bigZone ? (model().wrap || c.print || model().print) : (c.print || model().print));
    // base blanca → diseño 'light' (multiply, se funde en la tela/cerámica).
    // color/metálica → 'dark' (nítido, no toma el color de la base).
    const tone = c.tone || (c.tint ? 'dark' : 'light');
    const mask = maskCss(base);
    const fx = [c.hue ? `hue-rotate(${c.hue}deg)` : '', c.fx || ''].filter(Boolean).join(' ');
    const hueCss = fx ? `filter:drop-shadow(0 22px 38px rgba(0,0,0,.5)) ${fx}` : '';
    const tintLayer = c.tint ? `<div class="mockup-tint" style="background:${c.tint};${mask}"></div>` : '';
    let printHTML;
    if (isWrap) {
      printHTML = wrapPrint(tone, base) || '';
    } else if (garment) {
      // prendas: capa a tamaño completo recortada con la silueta de la prenda
      // (si el diseño se sale de la tela, esa parte no se ve) + zona interior.
      printHTML =
        `<div class="mockup-print ${tone}" style="left:0;top:0;width:100%;height:100%;transform:translateZ(28px);${maskCss(base)}">
          <div class="print-zone" style="left:${p.x}%;top:${p.y}%;width:${p.w}%;height:${p.h}%">${spotContentHTML()}</div>
        </div>`;
    } else {
      printHTML = `<div class="mockup-print ${tone}" style="${printStyle(p)}">${spotContentHTML()}</div>`;
    }

    canvas.innerHTML =
      `<div class="mockup">
        <img class="mockup-base" src="${base}" alt="${m.label} ${model().name} ${c.name}" style="${hueCss}">
        ${tintLayer}
        ${printHTML}
        <div class="mockup-holo" style="${mask}"></div>
        <div class="mockup-glare" style="${mask}"></div>
      </div>`;
    initMaskPan();
  }

  function renderMsg() {
    const m = product(), mo = model(), c = color();
    const dn = state.custom ? 'mi diseño (adjunto)' : state.designName;
    const tx = state.text.trim() ? `\n• Texto: <b>“${esc(state.text.trim())}”</b>` : '';
    const zn = isGarment() && currentZone() ? `\n• Ubicación: <b>${currentZone().label}</b>` : '';
    document.getElementById('orderMsg').innerHTML =
      `¡Hola LEA! 👋 Quiero pedir:\n\n• Producto: <b>${m.label}</b>\n• Modelo: <b>${mo.name}</b>\n• Color: <b>${c.name}</b>${zn}\n• Diseño: <b>${dn}</b>${tx}\n\n¿Me pasás precio y tiempos? 🙌`;
  }

  /* ---- controles ---- */
  function buildModels() {
    const row = document.getElementById('modelRow');
    row.innerHTML = product().models.map((mo, i) =>
      `<button class="chip ${i === state.mIdx ? 'active' : ''}" data-i="${i}">${mo.name}</button>`).join('');
    row.querySelectorAll('.chip').forEach((el) => el.addEventListener('click', () => {
      row.querySelectorAll('.chip').forEach((s) => s.classList.remove('active'));
      el.classList.add('active');
      state.mIdx = +el.dataset.i;
      state.cIdx = 0;
      syncZone();
      buildColors();
      buildZones();
      updateControlRows();
      renderCanvas(); renderMsg();
    }));
  }

  /* prendas: botones de ubicación de la estampa (pecho, espalda, manga…) */
  function buildZones() {
    const row = document.getElementById('zoneRow');
    if (!row) return;
    if (!isGarment()) { row.innerHTML = ''; return; }
    row.innerHTML = model().zones.map((z) =>
      `<button class="chip ${z.key === state.zone ? 'active' : ''}" data-zone="${z.key}">${z.label}</button>`).join('');
    row.querySelectorAll('.chip').forEach((el) => el.addEventListener('click', () => {
      const z = model().zones.find((x) => x.key === el.dataset.zone);
      if (!z) return;
      state.zone = z.key; state.view = z.view;   // cambiar de zona cambia la vista sola
      row.querySelectorAll('.chip').forEach((s) => s.classList.remove('active'));
      el.classList.add('active');
      if (document.getElementById('calibPanel')) buildCalibPanel();  // recalibrar la nueva zona
      renderCanvas(); renderMsg();
    }));
  }

  function buildColors() {
    const row = document.getElementById('colorRow');
    row.innerHTML = model().colors.map((c, i) =>
      `<div class="sw ${i === state.cIdx ? 'active' : ''}" style="background:${c.sw}" data-i="${i}" title="${c.name}">${c.icon || ''}</div>`).join('');
    row.querySelectorAll('.sw').forEach((el) => el.addEventListener('click', () => {
      row.querySelectorAll('.sw').forEach((s) => s.classList.remove('active'));
      el.classList.add('active');
      state.cIdx = +el.dataset.i;
      renderCanvas(); renderMsg();
    }));
  }

  const freshAdj = () => ({ circle: { x: 0, y: 0, z: 1 }, heart: { x: 0, y: 0, z: 1 } });
  // refresca las miniaturas de forma (círculo/corazón) con la foto del cliente
  function refreshShapeThumbs(data) {
    document.querySelectorAll('#shapeRow .sthumb').forEach((x) => x.classList.toggle('active', x.dataset.shape === state.photoShape));
    document.querySelectorAll('#shapeRow .sthumb img').forEach((im) => { im.src = data; });
  }
  // aplica un diseño subido (fresh = recién subido: encuadre nuevo)
  function applyCustom(lc, fresh) {
    state.custom = lc.data; state.customType = lc.type;
    if (fresh) { state.photoShape = 'full'; state.designScale = 0.6; state.maskAdj = freshAdj(); }
    else {
      state.photoShape = lc.shape || 'full';
      state.designScale = lc.scale || 0.6;
      state.maskAdj = lc.maskAdj ? JSON.parse(JSON.stringify(lc.maskAdj)) : freshAdj();
    }
    const sz = document.getElementById('sizeIn'); if (sz) sz.value = state.designScale;
    refreshShapeThumbs(lc.data);
    document.querySelectorAll('#designRow .dz').forEach((s) => s.classList.remove('active'));
    const cd = document.getElementById('customDz'); if (cd) cd.classList.add('active');
    updateControlRows(); renderCanvas(); renderMsg();
  }
  // miniatura persistente de "tu diseño" (para volver a elegirlo sin re-subir)
  function ensureCustomChip() {
    let cd = document.getElementById('customDz');
    if (!cd) {
      cd = document.createElement('div');
      cd.className = 'dz customdz'; cd.id = 'customDz'; cd.title = 'Tu diseño';
      document.getElementById('dzUpload').insertAdjacentElement('afterend', cd);
      cd.addEventListener('click', () => { if (state.lastCustom) applyCustom(state.lastCustom, false); });
    }
    cd.innerHTML = `<img src="${state.lastCustom.data}" alt="tu diseño" style="width:100%;height:100%;object-fit:cover;border-radius:8px">`;
    if (state.custom) cd.classList.add('active');
  }

  /* diseños visibles según la categoría elegida */
  function designEntries() {
    return Object.entries(designs).filter(([, d]) =>
      state.designCat === 'todos' || (d.cat || 'varios') === state.designCat);
  }

  /* la tira se re-dibuja al cambiar de categoría o al llegar los de Lore */
  function renderDesignStrip() {
    const row = document.getElementById('designRow');
    if (!row) return;
    const upload = `<div class="dz upload" id="dzUpload"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 16V4M7 9l5-5 5 5M5 20h14"/></svg>Subí el tuyo</div>`;
    const items = designEntries().map(([k, d]) =>
      `<div class="dz ${!state.custom && k === state.design ? 'active' : ''}" data-key="${k}" data-name="${esc(d.name)}" title="${esc(d.name)}">${designHTML(d)}</div>`).join('');
    row.innerHTML = upload + items; // subir el tuyo, primero — es lo que más se usa
    if (state.lastCustom) ensureCustomChip();

    row.querySelectorAll('.dz[data-key]').forEach((el) => el.addEventListener('click', () => {
      // al pasar a un preset, guardo el encuadre del diseño subido para poder volver
      if (state.custom && state.lastCustom) {
        state.lastCustom.shape = state.photoShape;
        state.lastCustom.scale = state.designScale;
        state.lastCustom.maskAdj = JSON.parse(JSON.stringify(state.maskAdj));
      }
      row.querySelectorAll('.dz').forEach((s) => s.classList.remove('active'));
      el.classList.add('active');
      state.design = el.dataset.key; state.designName = el.dataset.name;
      state.custom = null; state.customType = null;
      state.designScale = 1;
      const sz = document.getElementById('sizeIn'); if (sz) sz.value = 1;
      updateControlRows();
      renderCanvas(); renderMsg();
    }));
    document.getElementById('dzUpload').addEventListener('click', () => document.getElementById('fileIn').click());
  }

  /* chips de categoría (solo las que tienen algún diseño) */
  function buildDesignCats() {
    const row = document.getElementById('designCatRow');
    if (!row) return;
    const cats = (window.LEA && LEA.designCategories) || [{ key: 'todos', label: 'Todos' }];
    const used = new Set(Object.values(designs).map((d) => d.cat || 'varios'));
    row.innerHTML = cats.filter((c) => c.key === 'todos' || used.has(c.key))
      .map((c) => `<button class="chip mini ${c.key === state.designCat ? 'active' : ''}" data-cat="${c.key}">${esc(c.label)}</button>`).join('');
    row.querySelectorAll('.chip').forEach((b) => b.addEventListener('click', () => {
      state.designCat = b.dataset.cat;
      row.querySelectorAll('.chip').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      renderDesignStrip();
      const dr = document.getElementById('designRow'); if (dr) dr.scrollLeft = 0;
    }));
  }

  /* suma los diseños que subió Lore a los que vienen en el código */
  async function loadRemoteDesigns() {
    if (!window.LEA || !LEA.listDesigns) return;
    try {
      await LEA.loadDesignCategories();
      const list = await LEA.listDesigns();
      list.forEach((d) => {
        designs['db-' + d.id] = { name: d.name, img: d.url, cat: d.category || 'varios' };
      });
    } catch (e) { /* si falla, quedan los del código */ }
    buildDesignCats();
    renderDesignStrip();
  }

  function buildDesigns() {
    renderDesignStrip();
    buildDesignCats();
    loadRemoteDesigns();
    document.getElementById('fileIn').addEventListener('change', (e) => {
      const f = e.target.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = (ev) => {
        processUpload(ev.target.result, (data, type) => {
          state.lastCustom = { data, type, shape: 'full', scale: 0.6, maskAdj: freshAdj() };
          ensureCustomChip();
          applyCustom(state.lastCustom, true);
        });
      };
      r.readAsDataURL(f);
    });

    // formas para fotos reales (miniaturas con la foto del cliente)
    document.querySelectorAll('#shapeRow .sthumb').forEach((ch) => ch.addEventListener('click', () => {
      document.querySelectorAll('#shapeRow .sthumb').forEach((x) => x.classList.remove('active'));
      ch.classList.add('active');
      state.photoShape = ch.dataset.shape;
      updateControlRows();
      renderCanvas();
      syncMaskZoomUI();
    }));

    // zoom del encuadre (fallback visible de la rueda/pellizco)
    const mz = document.getElementById('maskZoom');
    if (mz) mz.addEventListener('input', () => setMaskZoom(+mz.value));
    const zi = document.getElementById('maskZoomIn');
    if (zi) zi.addEventListener('click', () => { const a = maskAdjCur(); if (a) setMaskZoom(a.z + 0.15); });
    const zo = document.getElementById('maskZoomOut');
    if (zo) zo.addEventListener('click', () => { const a = maskAdjCur(); if (a) setMaskZoom(a.z - 0.15); });

    // ubicación: centrado vs toda la taza
    document.querySelectorAll('#placeRow .chip').forEach((ch) => ch.addEventListener('click', () => {
      state.placement = ch.dataset.place;
      updateControlRows();
      renderCanvas();
    }));

    // tamaño del diseño centrado
    document.getElementById('sizeIn').addEventListener('input', (e) => {
      state.designScale = +e.target.value;
      renderCanvas();
    });

    // texto
    const textIn = document.getElementById('textIn');
    textIn.addEventListener('input', () => {
      state.text = textIn.value;
      updateControlRows();
      renderCanvas(); renderMsg();
    });
    document.querySelectorAll('#textPosRow .chip').forEach((ch) => ch.addEventListener('click', () => {
      document.querySelectorAll('#textPosRow .chip').forEach((x) => x.classList.remove('active'));
      ch.classList.add('active'); state.textPos = ch.dataset.pos; renderCanvas();
    }));
    document.querySelectorAll('#textFontRow .fbtn').forEach((b) => b.addEventListener('click', () => {
      document.querySelectorAll('#textFontRow .fbtn').forEach((x) => x.classList.remove('active'));
      b.classList.add('active'); state.textFont = b.dataset.font; renderCanvas();
    }));
    document.querySelectorAll('#textColorRow .tc').forEach((s) => s.addEventListener('click', () => {
      document.querySelectorAll('#textColorRow .tc').forEach((x) => x.classList.remove('active'));
      s.classList.add('active'); state.textColor = s.dataset.col; renderCanvas();
    }));
  }

  /* =========================================================
     MODO CALIBRACIÓN — abrir con index.html?calibrar
     Panel con sliders en vivo para la zona (wrap) y la forma
     (warp) del modelo actual. Sin recargar ni subir nada:
     carga una grilla de prueba y redibuja con cada movimiento.
     ========================================================= */
  let calibModel = null;
  let calibZone = null;
  // objeto que edita cada slider: 'zone' → recuadro de la zona; 'zoneRoot' → la
  // zona misma (para 'rot'); si no, una prop del modelo (wrap/warp/print/tilt).
  function calibTarget(g) {
    if (g === 'zone') return currentZone().print;
    if (g === 'zoneRoot') return currentZone();
    return model()[g];
  }

  function initCalib() {
    if (!/[?&#]calibrar/.test(location.href)) return;
    // diseño de prueba (grilla + círculo) para ver la deformación
    const cv = document.createElement('canvas'); cv.width = 760; cv.height = 500;
    const c = cv.getContext('2d');
    c.fillStyle = '#fff'; c.fillRect(0, 0, 760, 500);
    c.strokeStyle = '#222'; c.lineWidth = 3;
    for (let gx = 0; gx <= 760; gx += 95) { c.beginPath(); c.moveTo(gx, 0); c.lineTo(gx, 500); c.stroke(); }
    for (let gy = 0; gy <= 500; gy += 95) { c.beginPath(); c.moveTo(0, gy); c.lineTo(760, gy); c.stroke(); }
    c.strokeStyle = '#c22'; c.lineWidth = 8; c.strokeRect(4, 4, 752, 492);
    c.fillStyle = '#2a6ec8'; c.beginPath(); c.arc(380, 250, 70, 0, 7); c.fill();
    state.custom = cv.toDataURL('image/png');
    state.customType = 'sticker';
    const chip = [...document.querySelectorAll('#prodChips .chip')].find((x) => x.dataset.prod === 'taza');
    if (chip) chip.click();
    buildCalibPanel();
    renderCanvas();
    document.getElementById('probador').scrollIntoView();
  }

  function buildCalibPanel() {
    let panel = document.getElementById('calibPanel');
    if (!panel) { panel = document.createElement('div'); panel.id = 'calibPanel'; document.body.appendChild(panel); }
    const mo = model();
    calibModel = mo.name;
    calibZone = state.zone;
    // el modo depende del producto: envolvente (tazas/mágicos) vs plano+inclinable (gorras) vs prenda (zonas)
    state.placement = mo.wrap ? 'wrap' : 'spot';

    let rows, copyFn, titleExtra = '';
    if (mo.bases) {
      // prenda: calibra el recuadro de la zona ACTUAL (cambiá de zona con los botones)
      const z = currentZone();
      if (z.rot == null) z.rot = 0;
      state.view = z.view;
      titleExtra = ' · ' + z.label;
      rows = [
        ['zone', 'x', -15, 95, 0.5, 'pos x'], ['zone', 'y', -15, 95, 0.5, 'pos y'],
        ['zone', 'w', 3, 85, 0.5, 'ancho'], ['zone', 'h', 3, 85, 0.5, 'alto'],
        ['zoneRoot', 'rot', -45, 45, 1, 'rotar °'],
      ];
      copyFn = () => 'zones: [\n' + mo.zones.map((z2) => {
        const r = z2.rot ? `rot: ${z2.rot}, ` : '';
        return `  { key: '${z2.key}', label: '${z2.label}', view: '${z2.view}', ${r}print: { x: ${z2.print.x}, y: ${z2.print.y}, w: ${z2.print.w}, h: ${z2.print.h} } },`;
      }).join('\n') + '\n],';
    } else if (mo.wrap) {
      if (!mo.warp) mo.warp = {};
      const w = mo.warp;
      if (w.archTop == null) { const A = w.arch || 0, B = w.bulge != null ? w.bulge : 0.09; w.archTop = +(A - B / 2).toFixed(3); w.archBot = +(A + B / 2).toFixed(3); }
      delete w.arch; delete w.bulge;
      if (w.arc == null) w.arc = 0.86;
      if (w.shade == null) w.shade = 0.38;
      if (w.perspTop == null) w.perspTop = (w.taper != null ? w.taper : 0);
      if (w.perspBot == null) w.perspBot = 0;
      if (w.perspMid == null) w.perspMid = 0;
      if (w.rotate == null) w.rotate = 0;
      delete w.taper;
      rows = [
        ['wrap', 'x', -10, 25, 1, 'zona x'], ['wrap', 'y', 0, 45, 1, 'zona y'],
        ['wrap', 'w', 30, 95, 1, 'zona ancho'], ['wrap', 'h', 30, 95, 1, 'zona alto'],
        ['warp', 'rotate', -25, 25, 0.5, 'rotar °'],
        ['warp', 'perspTop', -0.3, 0.35, 0.01, 'ancho arriba'],
        ['warp', 'perspMid', -0.3, 0.35, 0.01, 'ancho medio'],
        ['warp', 'perspBot', -0.3, 0.35, 0.01, 'ancho abajo'],
        ['warp', 'archTop', -0.15, 0.3, 0.005, 'curva arriba'],
        ['warp', 'archBot', -0.15, 0.3, 0.005, 'curva abajo'],
        ['warp', 'arc', 0.2, 1.0, 0.02, 'compresión'],
        ['warp', 'shade', 0, 0.7, 0.02, 'sombra lados'],
      ];
      copyFn = () => { const z = mo.wrap, wv = mo.warp;
        return `wrap: { x: ${z.x}, y: ${z.y}, w: ${z.w}, h: ${z.h} },\nwarp: { arc: ${wv.arc}, shade: ${wv.shade}, archTop: ${wv.archTop}, archBot: ${wv.archBot}, perspTop: ${wv.perspTop}, perspMid: ${wv.perspMid}, perspBot: ${wv.perspBot}, rotate: ${wv.rotate} },`; };
    } else {
      // productos planos (gorra/remera): posición del estampado + inclinación 3D
      if (!mo.print) mo.print = { x: 30, y: 30, w: 25, h: 22 };
      if (!mo.tilt) mo.tilt = { rx: 0, ry: 0, rot: 0 };
      rows = [
        ['print', 'x', -10, 70, 0.5, 'pos x'], ['print', 'y', -10, 70, 0.5, 'pos y'],
        ['print', 'w', 5, 60, 0.5, 'ancho'], ['print', 'h', 5, 60, 0.5, 'alto'],
        ['tilt', 'ry', -50, 50, 1, 'inclinar ↔'],
        ['tilt', 'rx', -50, 50, 1, 'inclinar ↕'],
        ['tilt', 'rot', -30, 30, 1, 'rotar °'],
      ];
      copyFn = () => { const z = mo.print, t = mo.tilt;
        return `print: { x: ${z.x}, y: ${z.y}, w: ${z.w}, h: ${z.h} },\ntilt: { rx: ${t.rx}, ry: ${t.ry}, rot: ${t.rot} },`; };
    }

    panel.innerHTML = `<b>🎛 Calibrando: ${mo.name}${titleExtra}</b>` + rows.map(([g, k, mn, mx, st, lbl]) =>
      `<label>${lbl}<input type="range" data-g="${g}" data-k="${k}" min="${mn}" max="${mx}" step="${st}" value="${calibTarget(g)[k]}"><input type="number" class="calibNum" data-g="${g}" data-k="${k}" step="${st}" value="${calibTarget(g)[k]}"></label>`
    ).join('') + `<button id="calibCopy" type="button">📋 Copiar valores</button>`;

    panel.querySelectorAll('input').forEach((inp) => inp.addEventListener('input', () => {
      const g = inp.dataset.g, k = inp.dataset.k;
      calibTarget(g)[k] = +inp.value;
      panel.querySelectorAll(`input[data-g="${g}"][data-k="${k}"]`).forEach((o) => { if (o !== inp) o.value = inp.value; });
      renderCanvas();
    }));
    panel.querySelector('#calibCopy').addEventListener('click', () => {
      navigator.clipboard.writeText(copyFn());
      const b = panel.querySelector('#calibCopy');
      b.textContent = '✅ Copiado — pegalo en mockups.js';
      setTimeout(() => { b.textContent = '📋 Copiar valores'; }, 1500);
    });
  }

  /* muestra/oculta 'Ubicación' (solo con diseño propio y modelo con zona
     envolvente) y 'Formas' (solo para fotos centradas) */
  function updateControlRows() {
    if (document.getElementById('calibPanel') && model().name !== calibModel) buildCalibPanel();
    const canWrap = !!model().wrap && !!state.custom;
    if (!canWrap && state.placement === 'wrap') state.placement = 'spot';
    const placeEl = document.getElementById('placeGroup');
    if (placeEl) placeEl.hidden = !canWrap;
    document.querySelectorAll('#placeRow .chip').forEach((ch) =>
      ch.classList.toggle('active', ch.dataset.place === state.placement));
    const zoneEl = document.getElementById('zoneGroup');
    if (zoneEl) zoneEl.hidden = !isGarment();
    const shapeEl = document.getElementById('shapeGroup');
    if (shapeEl) shapeEl.hidden = !(state.custom && state.customType === 'photo' && state.placement === 'spot');
    const mzRow = document.getElementById('maskZoomRow');
    if (mzRow) mzRow.hidden = !maskActive();
    const mh = document.getElementById('maskHint');
    if (mh) mh.hidden = !maskActive();
    // tamaño y texto: solo en modo centrado
    const spot = state.placement !== 'wrap';
    const sizeEl = document.getElementById('sizeRow');
    if (sizeEl) sizeEl.hidden = !spot;
    const textEl = document.getElementById('textBlock');
    if (textEl) textEl.hidden = !spot;
    const tt = document.getElementById('textTools');
    if (tt) tt.hidden = !(spot && state.text.trim());
  }

  document.getElementById('prodChips').querySelectorAll('.chip').forEach((c) => c.addEventListener('click', () => {
    document.querySelectorAll('#prodChips .chip').forEach((x) => x.classList.remove('active'));
    c.classList.add('active');
    state.prod = c.dataset.prod;
    state.mIdx = 0;
    state.cIdx = 0;
    syncZone();
    buildModels();
    buildColors();
    buildZones();
    updateControlRows();
    renderCanvas(); renderMsg();
  }));

  document.getElementById('waBtn').addEventListener('click', (e) => {
    e.preventDefault();
    const dn = state.custom ? 'mi diseño (adjunto)' : state.designName;
    const tx = state.text.trim() ? `, texto "${state.text.trim()}"` : '';
    const zn = isGarment() && currentZone() ? `, estampa en ${currentZone().label.toLowerCase()}` : '';
    const txt = `¡Hola LEA! Quiero pedir: ${product().label} modelo ${model().name}, color ${color().name}${zn}, diseño ${dn}${tx}. ¿Me pasás precio y tiempos?`;
    const phone = (window.LEA_CONFIG && window.LEA_CONFIG.WHATSAPP) || '';
    const base = phone && !/0000000/.test(phone) ? 'https://wa.me/' + phone : 'https://wa.me/';
    window.open(base + '?text=' + encodeURIComponent(txt), '_blank');
  });

  /* ---- efecto carta/tazo: tilt 3D + brillo + parallax ---- */
  function initTilt() {
    const stage = document.querySelector('.viz-stage');
    if (!stage || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const MAX = 14;
    function apply(rx, ry, px, py) {
      const mk = stage.querySelector('.mockup'); if (!mk) return;
      mk.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
      const g = mk.querySelector('.mockup-glare');
      if (g) { g.style.background = `radial-gradient(circle at ${px * 100}% ${py * 100}%, rgba(255,255,255,.4), rgba(255,255,255,0) 50%)`; g.style.opacity = 1; }
      const h = mk.querySelector('.mockup-holo');
      if (h) { h.style.backgroundPosition = `${px * 100}% ${py * 100}%`; h.style.opacity = .55; }
    }
    function reset() {
      const mk = stage.querySelector('.mockup'); if (!mk) return;
      mk.style.transform = 'rotateX(0deg) rotateY(0deg)';
      const g = mk.querySelector('.mockup-glare'); if (g) g.style.opacity = 0;
      const h = mk.querySelector('.mockup-holo'); if (h) h.style.opacity = 0;
    }
    stage.addEventListener('pointermove', (e) => {
      if (maskDragging) return; // no inclinar mientras se encuadra la foto
      const r = stage.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      apply((py - 0.5) * -2 * MAX, (px - 0.5) * 2 * MAX, px, py);
    });
    stage.addEventListener('pointerleave', reset);

    /* taza mágica: tocar/click revela u oculta el diseño */
    stage.addEventListener('click', (e) => {
      if (maskDragging || e.target.closest('.mockup-print.maskable')) return;
      const mm = stage.querySelector('.magic-mug');
      if (mm) mm.classList.toggle('revealed');
    });

    /* giroscopio en mobile (al tocar se activa; iOS pide permiso) */
    let gyroOn = false;
    function gyro(ev) {
      const gx = Math.max(-1, Math.min(1, (ev.gamma || 0) / 28));
      const gy = Math.max(-1, Math.min(1, ((ev.beta || 0) - 45) / 28));
      apply(gy * -MAX, gx * MAX, (gx + 1) / 2, (gy + 1) / 2);
    }
    function startGyro() {
      if (gyroOn) return;
      const DOE = window.DeviceOrientationEvent;
      if (!DOE) return;
      if (typeof DOE.requestPermission === 'function') {
        DOE.requestPermission().then((s) => { if (s === 'granted') { window.addEventListener('deviceorientation', gyro); gyroOn = true; } }).catch(() => {});
      } else { window.addEventListener('deviceorientation', gyro); gyroOn = true; }
    }
    stage.addEventListener('touchstart', startGyro, { passive: true });
  }

  /* INIT */
  syncZone(); buildModels(); buildColors(); buildZones(); buildDesigns(); updateControlRows(); renderCanvas(); renderMsg(); initTilt(); initCalib();
})();
