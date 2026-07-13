/* =========================================================
   MOCKUPS — jerarquía del probador: PRODUCTO → MODELO → COLOR.

   Cada producto tiene:
     label  → nombre para el pedido de WhatsApp.
     magic  → true = efecto "revelado con calor".
     models → lista de modelos del producto:
        name   → nombre del modelo ("Glitter", "Con cuchara"…).
        print  → zona de estampado (en % de la imagen).
        colors → colores disponibles de ese modelo:
           name → nombre del color ("Roja", "Dorada"…).
           sw   → pinta el botoncito selector (hex o gradiente CSS).
           icon → (opcional) emoji en el botoncito (❤, ⚽).
           base → foto del producto (PNG transparente).
           tint → tiñe la base de ese color (multiply, para bases blancas).
           hue  → rota el tono de la foto N grados (para recolorear
                  acentos ya de color, ej. cuchara roja → verde con 120).
           tone → 'light' (diseño fundido/multiply) | 'dark' (nítido).
           print→ zona propia si esa foto difiere del modelo.

   ¿Foto nueva? Se recorta (rembg) y se suma como color de un modelo.
   PENDIENTE: fotos truckers reales, taza mágica/mate reales, chapitas
   mascota, y mejor foto de la taza fútbol (la actual es de 273px).
   ========================================================= */
// Colores de prendas: base blanca + teñido (multiply) para el resto.
// DTF imprime sobre cualquier color; esta es una selección para el probador.
var PRENDA_COLORS = [
  { name: 'Blanca', sw: '#f3f0ea' },
  { name: 'Negra', sw: '#1a1a1a', tint: '#1a1a1a' },
  { name: 'Gris', sw: '#6f6f6f', tint: '#6f6f6f' },
  { name: 'Azul', sw: '#2e4a8f', tint: '#2e4a8f' },
  { name: 'Celeste', sw: '#86b9d6', tint: '#86b9d6' },
  { name: 'Roja', sw: '#c0392b', tint: '#c0392b' },
  { name: 'Rosa', sw: '#d98cb3', tint: '#d98cb3' },
  { name: 'Verde', sw: '#3a8f5a', tint: '#3a8f5a' },
];

window.LEA_MOCKUPS = {
  // PRENDAS: cada modelo tiene bases por vista (frente/espalda) y zonas de
  // estampado; cada zona sabe en qué vista va y su recuadro (print, en %).
  prenda: {
    label: 'Prenda',
    models: [
      {
        name: 'Remera',
        bases: { frente: 'assets/mockups/remera-frente.png', espalda: 'assets/mockups/remera-espalda.png' },
        zones: [
          { key: 'pecho', label: 'Pecho', view: 'frente', print: { x: 31, y: 27, w: 38, h: 33 } },
          { key: 'pecho-chico', label: 'Pecho chico', view: 'frente', print: { x: 57, y: 28.5, w: 15, h: 13 } },
          { key: 'manga', label: 'Manga', view: 'frente', rot: -34, print: { x: 82.5, y: 26, w: 15, h: 12 } },
          { key: 'espalda', label: 'Espalda', view: 'espalda', print: { x: 31, y: 25, w: 38, h: 38 } },
        ],
        colors: PRENDA_COLORS,
      },
      {
        name: 'Polo',
        bases: { frente: 'assets/mockups/polo-frente.png', espalda: 'assets/mockups/polo-espalda.png' },
        zones: [
          { key: 'pecho', label: 'Pecho', view: 'frente', print: { x: 33, y: 40, w: 34, h: 26 } },
          { key: 'pecho-chico', label: 'Pecho chico', view: 'frente', print: { x: 28, y: 29.5, w: 16, h: 12 } },
          { key: 'manga', label: 'Manga', view: 'frente', rot: -22, print: { x: 82.5, y: 26.5, w: 14, h: 11 } },
          { key: 'espalda', label: 'Espalda', view: 'espalda', print: { x: 32, y: 29, w: 36, h: 36 } },
        ],
        colors: PRENDA_COLORS,
      },
      {
        name: 'Buzo',
        bases: { frente: 'assets/mockups/buzo-frente.png', espalda: 'assets/mockups/buzo-espalda.png' },
        zones: [
          { key: 'pecho', label: 'Pecho', view: 'frente', print: { x: 33, y: 36, w: 34, h: 22 } },
          { key: 'pecho-chico', label: 'Pecho chico', view: 'frente', print: { x: 60, y: 30.5, w: 14, h: 12 } },
          { key: 'manga', label: 'Manga', view: 'frente', rot: 3, print: { x: 82.5, y: 29.5, w: 13, h: 11 } },
          { key: 'espalda', label: 'Espalda', view: 'espalda', print: { x: 32, y: 40, w: 36, h: 28 } },
        ],
        colors: PRENDA_COLORS,
      },
      {
        name: 'Pantalón',
        bases: { frente: 'assets/mockups/pantalon-frente.png', espalda: 'assets/mockups/pantalon-espalda.png' },
        zones: [
          { key: 'pierna', label: 'Pierna', view: 'frente', print: { x: 64, y: 25.5, w: 34, h: 18 } },
          { key: 'atras', label: 'Atrás', view: 'espalda', print: { x: 8, y: 22, w: 32, h: 16 } },
        ],
        colors: PRENDA_COLORS,
      },
    ],
  },
  gorra: {
    label: 'Gorra',
    models: [
      {
        // trucker con frente blanco sublimable + malla de color (foto 3/4)
        // el diseño va CHICO como logo (no imagen entera) + inclinación 3/4 del panel
        name: 'Trucker',
        print: { x: 30, y: 24, w: 18, h: 17 },
        tilt: { rx: 1, ry: -35, rot: 16.5 },
        colors: [
          { name: 'Malla celeste', sw: '#4bb6d8', base: 'assets/mockups/gorra-trucker-blanca.png' },
        ],
      },
      {
        // trucker color completo
        name: 'Trucker color',
        print: { x: 35, y: 31, w: 18, h: 17 },
        tilt: { rx: 5, ry: -27, rot: 8 },
        colors: [
          { name: 'Amarilla', sw: '#e3c72f', base: 'assets/mockups/gorra-trucker-color.png', tone: 'dark' },
        ],
      },
      {
        // clásica / dad cap lavada
        name: 'Clásica',
        print: { x: 37, y: 33, w: 19, h: 16 },
        tilt: { rx: 18, ry: -30, rot: 20 },
        colors: [
          { name: 'Lavada', sw: '#3a3a3a', base: 'assets/mockups/gorra-dadcap.png', tone: 'dark' },
        ],
      },
    ],
  },
  taza: {
    label: 'Taza',
    models: [
      {
        name: 'Normal',
        print: { x: 21, y: 29, w: 31, h: 41 },
        wrap: { x: 2.6, y: 11, w: 66.5, h: 76 },
        warp: { arc: 0.2, shade: 0.36, archTop: 0.04, archBot: 0.08, perspTop: 0, perspMid: 0.01, perspBot: -0.12, rotate: -0.5 },
        colors: [
          { name: 'Blanca', sw: '#f3f0ea', base: 'assets/mockups/taza-blanca.png' },
          { name: 'Negra', sw: '#1a1a1a', base: 'assets/mockups/taza-blanca.png', tint: '#1a1a1a' },
          { name: 'Roja', sw: '#c0392b', base: 'assets/mockups/taza-blanca.png', tint: '#c0392b' },
          { name: 'Celeste', sw: '#86b9d6', base: 'assets/mockups/taza-blanca.png', tint: '#86b9d6' },
          { name: 'Rosa', sw: '#d98cb3', base: 'assets/mockups/taza-blanca.png', tint: '#d98cb3' },
        ],
      },
      {
        name: 'Corazón',
        print: { x: 19, y: 30, w: 29, h: 39 },
        wrap: { x: 4.3, y: 16, w: 58, h: 69 },
        warp: { arc: 0.86, shade: 0.38, archTop: -0.01, archBot: 0.035, perspTop: 0, perspBot: 0, rotate: 0.5 },
        colors: [
          { name: 'Blanca', sw: '#f3f0ea', icon: '❤', base: 'assets/mockups/taza-corazon.png' },
          { name: 'Rosa', sw: '#d98cb3', icon: '❤', base: 'assets/mockups/taza-corazon.png', tint: '#d98cb3' },
          { name: 'Roja', sw: '#c0392b', icon: '❤', base: 'assets/mockups/taza-corazon.png', tint: '#c0392b' },
        ],
      },
      {
        name: 'Fútbol',
        print: { x: 19, y: 30, w: 31, h: 41 },
        wrap: { x: 2, y: 14, w: 65, h: 73 },
        warp: { arc: 0.86, shade: 0.38, archTop: 0.04, archBot: 0.055, perspTop: 0, perspMid: 0, perspBot: -0.03, rotate: 0 },
        colors: [
          { name: 'Blanca', sw: '#f3f0ea', icon: '⚽', base: 'assets/mockups/taza-pelota.png' },
        ],
      },
      {
        name: 'Con cuchara',
        print: { x: 25, y: 35, w: 34, h: 37 },
        wrap: { x: 2, y: 22, w: 70, h: 61 },
        warp: { arc: 0.86, shade: 0.4, archTop: 0.03, archBot: 0.08, perspTop: 0, perspMid: 0.11, perspBot: -0.43, rotate: 0 },
        colors: [
          // base = foto naranja → 'Naranja' va sin teñir; el resto por hue-rotate
          { name: 'Naranja', sw: 'conic-gradient(#e2762d 0 50%, #f3f0ea 50% 100%)', base: 'assets/mockups/taza-cuchara-roja.png' },
          { name: 'Roja', sw: 'conic-gradient(#c0392b 0 50%, #f3f0ea 50% 100%)', base: 'assets/mockups/taza-cuchara-roja.png', hue: -22 },
          { name: 'Amarilla', sw: 'conic-gradient(#e3c72f 0 50%, #f3f0ea 50% 100%)', base: 'assets/mockups/taza-cuchara-roja.png', hue: 30, fx: 'saturate(1.1) brightness(1.4)' },
          { name: 'Celeste', sw: 'conic-gradient(#5bb6d8 0 50%, #f3f0ea 50% 100%)', base: 'assets/mockups/taza-cuchara-roja.png', hue: 170 },
          { name: 'Azul', sw: 'conic-gradient(#1e2a66 0 50%, #f3f0ea 50% 100%)', base: 'assets/mockups/taza-cuchara-roja.png', hue: 205, fx: 'contrast(1.3)' },
          { name: 'Negra', sw: 'conic-gradient(#1a1a1a 0 50%, #f3f0ea 50% 100%)', base: 'assets/mockups/taza-cuchara-roja.png', fx: 'saturate(0) contrast(1.6)' },
        ],
      },
      {
        name: 'Espejada',
        print: { x: 21, y: 30, w: 31, h: 39 },
        wrap: { x: 5.3, y: 11, w: 62, h: 74 },
        warp: { arc: 0.86, shade: 0.38, archTop: 0.045, archBot: 0.09, perspTop: 0, perspBot: -0.02, rotate: 0 },
        colors: [
          { name: 'Dorada', sw: 'linear-gradient(135deg, #f2d377, #c9912b 45%, #e8c060)', base: 'assets/mockups/taza-espejada-dorada.png', tone: 'dark' },
          { name: 'Plateada', sw: 'linear-gradient(135deg, #e8e8e8, #9a9a9a 45%, #d8d8d8)', base: 'assets/mockups/taza-espejada-dorada.png', fx: 'saturate(0.12) brightness(1.08)', tone: 'dark' },
        ],
      },
      {
        name: 'Glitter',
        print: { x: 22, y: 31, w: 30, h: 38 },
        wrap: { x: 7, y: 14, w: 59.5, h: 71 },
        warp: { arc: 0.86, shade: 0.38, archTop: -0.035, archBot: 0.06, perspTop: 0, perspMid: 0, perspBot: 0, rotate: 0 },
        colors: [
          { name: 'Plateada', sw: 'radial-gradient(circle at 35% 35%, #dcdcdc, #8a8a8a)', base: 'assets/mockups/taza-glitter-plateada.png', tone: 'dark' },
          { name: 'Dorada', sw: 'radial-gradient(circle at 35% 35%, #e8c877, #9a7124)', base: 'assets/mockups/taza-glitter-plateada.png', tint: '#c9912b' },
          { name: 'Roja', sw: 'radial-gradient(circle at 35% 35%, #d65a4a, #8e1f1f)', base: 'assets/mockups/taza-glitter-plateada.png', tint: '#a02020', tone: 'dark' },
          { name: 'Rosa', sw: 'radial-gradient(circle at 35% 35%, #e8a5cc, #b05585)', base: 'assets/mockups/taza-glitter-plateada.png', tint: '#c76da3' },
        ],
      },
    ],
  },
  magica: {
    label: 'Mágico',
    magic: true,
    models: [
      {
        name: 'Taza',
        print: { x: 22, y: 32, w: 29, h: 35 },
        wrap: { x: 6, y: 15, w: 59, h: 67 },
        warp: { arc: 0.86, shade: 0.4, archTop: 0.03, archBot: 0.07, perspTop: 0, perspMid: 0, perspBot: -0.03, rotate: -0.75 },
        colors: [
          { name: 'Negra', sw: '#1a1a1a', base: 'assets/mockups/taza-magica-negra.png' },
        ],
      },
      {
        name: 'Mate',
        print: { x: 30, y: 32, w: 41, h: 35 },
        wrap: { x: 5.5, y: 14, w: 89.5, h: 51 },
        warp: { arc: 0.86, shade: 0.42, archTop: 0.08, archBot: 0.12, perspTop: 0, perspMid: 0.05, perspBot: -0.14, rotate: 0 },
        colors: [
          { name: 'Negro', sw: '#1a1a1a', base: 'assets/mockups/mate-magico-negro.png' },
        ],
      },
    ],
  },
};
