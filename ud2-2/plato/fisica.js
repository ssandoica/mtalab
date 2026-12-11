// MTA LAB · 2.2 Control de la iluminación · Plató 3D · modelo físico
// Sin DOM ni three.js: se puede probar con node (ver pruebas/fisica.test.mjs).
//
// Referencia docente: MTAE_UD2.2_Control_de_la_iluminacion.pptx (diap. 6, 18-31, 33-43, 45-60)
// y, solo para describir las luminarias, UD2.5 Tipos de proyectores.
//
// Unidades: metros, grados, candelas (cd), lúmenes (lm), lux (lx).
// Ejes: y hacia arriba, el sujeto mira hacia +z (hacia la cámara), suelo en y = 0.
//
// Todos los ángulos, flujos, transmisiones y reflectancias del catálogo son VALORES DIDÁCTICOS:
// no hay datos fotométricos de los focos del aula. El rango de ángulos sale de la diap. 19 (8° a 50°).
//
// Hipótesis del modelo:
// - Luminarias con óptica: fuente puntual con perfil radial I(θ) = Ipico · exp(-ln2·(θ/θh)^n).
//   θh = mitad del ángulo de haz (50 % del pico). El ángulo de campo (10 % del pico) fija n:
//   cuanto más se parece el campo al haz, más brusca es la caída (borde duro).
// - El flujo se conserva al abrir o cerrar el haz (diap. 18): Ipico = Φ / (2π ∫ f(θ) sen θ dθ).
// - Palas, cuchillas y snoot solo quitan luz. Nunca suben el pico (diap. 24).
// - Fuentes extensas (panel, difusor, rebote): superficie lambertiana dividida en parches,
//   cada parche como fuente puntual. Así el cuadrado inverso no se aplica a toda la fuente de golpe.
// - Un solo rebote: los reflectores reciben solo la luz directa de las luminarias.
// - El fotómetro mide con un receptor plano (ley del coseno). No tiene en cuenta la sombra
//   que proyecta la propia cara (nariz, pómulos): esa sombra solo se ve en el render.

export const LN2 = Math.log(2);

// ---------- utilidades ----------
const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.hypot(a[0], a[1], a[2]);
const norm = a => { const l = len(a); if (!(l > 0)) throw new RangeError('Vector nulo'); return mul(a, 1 / l) };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (e0, e1, x) => { if (e1 <= e0) return x < e0 ? 0 : 1; const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t) };
export const vec = { sub, add, mul, dot, cross, len, norm };

// Truncar a dos decimales sin redondear (método de clase de Sergio).
export function trunc2(x) { if (!Number.isFinite(x)) throw new RangeError('Número no finito'); return Math.trunc(x * 100 + (x >= 0 ? 1e-9 : -1e-9)) / 100 }

// ---------- relaciones de iluminación (diap. 56-60) ----------
function positive(x, label) { if (!Number.isFinite(x) || x <= 0) throw new RangeError(label + ' debe ser mayor que cero'); return x }
function nonneg(x, label) { if (!Number.isFinite(x) || x < 0) throw new RangeError(label + ' no puede ser negativo'); return x }
// Fórmula 1: relación = 2^Δ : 1
export function relacionDePasos(pasos) { if (!Number.isFinite(pasos)) throw new RangeError('Pasos no válidos'); return 2 ** pasos }
// Fórmula 3: Δ = log₂(relación)
export function pasosDeRelacion(relacion) { return Math.log2(positive(relacion, 'La relación')) }
// Relación entre dos medidas: clave / relleno (K/F)
export function relacionEntreMedidas(a, b) { return positive(a, 'La medida mayor') / positive(b, 'La medida menor') }
// Fórmula 2 (ASC): (clave + relleno) / relleno. Con ambiente se suma a los dos lados, como en el ejercicio 7.
export function relacionASC(clave, relleno, ambiente = 0) { nonneg(clave, 'La clave'); nonneg(relleno, 'El relleno'); nonneg(ambiente, 'El ambiente'); const sombra = positive(relleno + ambiente, 'Relleno más ambiente'); return (clave + sombra) / sombra }
// Pasos enteros más cercanos (en las prácticas de Sergio se piden pasos enteros)
export function pasosEnteros(relacion) { return Math.round(pasosDeRelacion(relacion)) }

// ---------- catálogo de luminarias (valores didácticos) ----------
// beam: [spot, flood] ángulo de haz completo en grados (si no hay carro, [x, x]).
// campoSobreHaz: ángulo de campo / ángulo de haz. Cerca de 1 → borde duro; mayor → borde suave.
// apertura: diámetro de la boca de salida en m (fija el tamaño aparente).
export const FOCOS = {
  fresnel: { nombre: 'Fresnel', carro: true, beam: [10, 50], campoSobreHaz: 1.7, apertura: 0.15, flujo: 12000, palas: true },
  pc: { nombre: 'PC (plano-convexo)', carro: true, beam: [8, 40], campoSobreHaz: 1.35, apertura: 0.15, flujo: 12000, palas: true },
  par: { nombre: 'PAR', carro: false, lamparas: { estrecha: 12, media: 24, ancha: 50 }, campoSobreHaz: 1.5, apertura: 0.2, flujo: 15000, palas: false },
  recorte: { nombre: 'Recorte (perfil)', carro: false, beam: [26, 26], campoSobreHaz: 1.1, enfoque: [1.04, 1.5], apertura: 0.15, flujo: 10000, palas: false, cuchillas: true },
  butanito: { nombre: 'Butanito (cuarzo)', carro: false, beam: [50, 50], campoSobreHaz: 1.9, apertura: 0.12, flujo: 14000, palas: true },
  panel: { nombre: 'Panel LED', carro: false, extensa: true, ancho: 0.6, alto: 0.3, flujo: 8000, palas: true },
  hmi: { nombre:'HMI Fresnel', carro:true, beam:[12,55], campoSobreHaz:1.55, apertura:.22, flujo:24000, palas:true, cctFija:5600 },
  hmipar: { nombre:'HMI PAR', carro:false, lamparas:{estrecha:12,media:28,ancha:55}, campoSobreHaz:1.5, apertura:.25, flujo:26000, palas:false, cctFija:5600 },
  pallas: { nombre:'Pallas (luz extensiva)', carro:false, beam:[75,75], campoSobreHaz:1.5, apertura:.32, flujo:15000, palas:true, angular:[90,65,0] },
  panorama: { nombre:'Panorama simétrico', carro:false, beam:[85,85], campoSobreHaz:1.5, apertura:.3, flujo:12000, palas:false, angular:[100,65,0] },
  panoramaSuelo: { nombre:'Panorama asimétrico · suelo', carro:false, beam:[70,70], campoSobreHaz:1.5, apertura:.3, flujo:12000, palas:false, angular:[100,60,30] },
  panoramaTecho: { nombre:'Panorama asimétrico · techo', carro:false, beam:[70,70], campoSobreHaz:1.5, apertura:.3, flujo:12000, palas:false, angular:[100,60,-30] },
  tuboLed: { nombre:'Tubo LED', carro:false, extensa:true, ancho:1.2, alto:.06, flujo:3000, palas:false },
  fluorescente: { nombre:'Pantalla fluorescente', carro:false, extensa:true, ancho:1.2, alto:.35, flujo:6500, palas:false, cctFija:5600 }
};
export const DIFUSORES = {
  gasa: { nombre: 'Gasa', transmision: 0.8, dispersion: 0.4 },
  seda: { nombre: 'Seda', transmision: 0.6, dispersion: 0.9 }
};
export const REBOTES = {
  blanco: { nombre: 'Blanco', reflectancia: 0.8, color: [1, 1, 1] },
  plata: { nombre: 'Plateado', reflectancia: 0.9, color: [1, 1, 1] },
  oro: { nombre: 'Dorado', reflectancia: 0.75, color: [1, 0.82, 0.55] }
};
export const SNOOT = { corte: 7, suavidad: 1.5 };

// ---------- temperatura de color y filtros ----------
// Color de un cuerpo negro en sRGB lineal (iluminante D65), con luminancia Y = 1. Calculado con colour-science
// (CIE 1931 2°, cuerpo negro de Planck, 360-830 nm). Cada 100 K de 1800 a 10000 K.
const CCT_RGB = [[1800,2.7709,0.5765,-0.0189],[1900,2.639,0.6138,-0.0],[2000,2.52,0.6471,0.0205],[2100,2.4121,0.677,0.0423],[2200,2.314,0.7038,0.0654],[2300,2.2246,0.728,0.0893],[2400,2.1427,0.7498,0.1141],[2500,2.0676,0.7696,0.1396],[2600,1.9986,0.7875,0.1655],[2700,1.9349,0.8038,0.1919],[2800,1.876,0.8186,0.2185],[2900,1.8214,0.8321,0.2452],[3000,1.7707,0.8444,0.2721],[3100,1.7236,0.8557,0.299],[3200,1.6796,0.8661,0.3259],[3300,1.6385,0.8756,0.3526],[3400,1.6001,0.8844,0.3792],[3500,1.5641,0.8924,0.4056],[3600,1.5303,0.8998,0.4318],[3700,1.4985,0.9066,0.4576],[3800,1.4686,0.9129,0.4832],[3900,1.4404,0.9188,0.5085],[4000,1.4138,0.9242,0.5335],[4100,1.3887,0.9291,0.5581],[4200,1.3649,0.9338,0.5823],[4300,1.3424,0.938,0.6062],[4400,1.321,0.942,0.6297],[4500,1.3007,0.9457,0.6528],[4600,1.2815,0.9491,0.6755],[4700,1.2632,0.9523,0.6978],[4800,1.2458,0.9553,0.7197],[4900,1.2292,0.9581,0.7413],[5000,1.2133,0.9606,0.7624],[5100,1.1983,0.963,0.7832],[5200,1.1838,0.9652,0.8035],[5300,1.1701,0.9673,0.8235],[5400,1.1569,0.9693,0.8431],[5500,1.1443,0.9711,0.8623],[5600,1.1322,0.9728,0.8812],[5700,1.1206,0.9743,0.8997],[5800,1.1095,0.9758,0.9178],[5900,1.0989,0.9772,0.9356],[6000,1.0887,0.9784,0.953],[6100,1.0789,0.9796,0.9701],[6200,1.0694,0.9808,0.9868],[6300,1.0604,0.9818,1.0032],[6400,1.0516,0.9828,1.0193],[6500,1.0432,0.9837,1.035],[6600,1.0351,0.9845,1.0505],[6700,1.0273,0.9853,1.0656],[6800,1.0198,0.9861,1.0805],[6900,1.0125,0.9867,1.095],[7000,1.0055,0.9874,1.1093],[7100,0.9988,0.988,1.1233],[7200,0.9922,0.9885,1.137],[7300,0.9859,0.9891,1.1504],[7400,0.9798,0.9895,1.1636],[7500,0.9739,0.99,1.1765],[7600,0.9682,0.9904,1.1892],[7700,0.9627,0.9908,1.2016],[7800,0.9573,0.9912,1.2138],[7900,0.9521,0.9915,1.2257],[8000,0.9471,0.9918,1.2374],[8100,0.9422,0.9921,1.2489],[8200,0.9375,0.9924,1.2602],[8300,0.9329,0.9926,1.2712],[8400,0.9284,0.9929,1.2821],[8500,0.9241,0.9931,1.2927],[8600,0.9199,0.9933,1.3032],[8700,0.9158,0.9934,1.3134],[8800,0.9118,0.9936,1.3235],[8900,0.908,0.9938,1.3333],[9000,0.9042,0.9939,1.343],[9100,0.9006,0.994,1.3525],[9200,0.897,0.9941,1.3619],[9300,0.8936,0.9942,1.371],[9400,0.8902,0.9943,1.38],[9500,0.887,0.9944,1.3889],[9600,0.8838,0.9945,1.3975],[9700,0.8807,0.9945,1.4061],[9800,0.8776,0.9946,1.4145],[9900,0.8747,0.9946,1.4227],[10000,0.8718,0.9947,1.4308]];
export function rgbDeCCT(K) {
  const k = clamp(K, 1800, 10000), i = Math.min(CCT_RGB.length - 2, Math.floor((k - 1800) / 100)), a = CCT_RGB[i], b = CCT_RGB[i + 1], t = (k - a[0]) / 100;
  return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t];
}
export const LUMA = [0.2126, 0.7152, 0.0722]; // luminancia Y desde sRGB lineal
// Filtros de corrección: datos de LEE Filters (mired shift y transmisión Y%, medida con fuente C 6774 K y con tungsteno 3200 K).
// La transmisión de ¼ CTO con tungsteno (82,6 %) no la hemos encontrado en una hoja de LEE con la fuente indicada.
// Gelatinas de color: filtros ideales (valores didácticos), cada uno deja pasar una parte de R, G y B.
export const FILTROS = {
  cto: { nombre: 'CTO completo (LEE 204)', tipo: 'ct', mired: 159, T: { dia: 0.554, tungsteno: 0.628 } },
  cto12: { nombre: '½ CTO (LEE 205)', tipo: 'ct', mired: 109, T: { dia: 0.708, tungsteno: 0.745 } },
  cto14: { nombre: '¼ CTO (LEE 206)', tipo: 'ct', mired: 64, T: { dia: 0.791, tungsteno: 0.826 } },
  ctb: { nombre: 'CTB completo (LEE 201)', tipo: 'ct', mired: -137, T: { dia: 0.34, tungsteno: 0.35 } },
  ctb12: { nombre: '½ CTB (LEE 202)', tipo: 'ct', mired: -78, T: { dia: 0.549, tungsteno: 0.532 } },
  ctb14: { nombre: '¼ CTB (LEE 203)', tipo: 'ct', mired: -35, T: { dia: 0.693, tungsteno: 0.705 } },
  rojo: { nombre: 'Rojo', tipo: 'color', rgb: [0.85, 0.03, 0.02] },
  verde: { nombre: 'Verde', tipo: 'color', rgb: [0.05, 0.8, 0.08] },
  azul: { nombre: 'Azul', tipo: 'color', rgb: [0.04, 0.08, 0.85] },
  amarillo: { nombre: 'Amarillo', tipo: 'color', rgb: [0.9, 0.85, 0.05] },
  magenta: { nombre: 'Magenta', tipo: 'color', rgb: [0.85, 0.05, 0.8] },
  cian: { nombre: 'Cian', tipo: 'color', rgb: [0.05, 0.8, 0.85] }
};
// Temperatura de la fuente: halógenas a 3200 K fijas; el panel LED se regula entre 2700 y 6500 K (rango didáctico).
export function cctFuente(f) { return FOCOS[f.tipo]?.cctFija ?? (FOCOS[f.tipo]?.extensa ? clamp(f.cct ?? 5600, 2700, 6500) : 3200) }
export function cctEfectiva(f) { const F = FILTROS[f.filtro], K = cctFuente(f); return F?.tipo === 'ct' ? 1e6 / (1e6 / K + F.mired) : K }
// Transmisión luminosa del filtro (0-1). No cambia el ángulo ni la forma del haz.
export function transmisionFiltro(f) {
  const F = FILTROS[f.filtro]; if (!F) return 1;
  if (F.tipo === 'ct') return cctFuente(f) < 4500 ? F.T.tungsteno : F.T.dia;
  const c = rgbDeCCT(cctFuente(f)); return (LUMA[0] * c[0] * F.rgb[0] + LUMA[1] * c[1] * F.rgb[1] + LUMA[2] * c[2] * F.rgb[2]) / (LUMA[0] * c[0] + LUMA[1] * c[1] + LUMA[2] * c[2]);
}
// Color de la luz que sale del filtro, en sRGB lineal con Y = 1 (la cantidad de luz la lleva la intensidad).
export function colorLuz(f) {
  const F = FILTROS[f.filtro]; let c = rgbDeCCT(cctEfectiva(f));
  if (F?.tipo === 'color') c = c.map((x, i) => x * F.rgb[i]);
  const Y = LUMA[0] * c[0] + LUMA[1] * c[1] + LUMA[2] * c[2]; return c.map(x => x / Y);
}
// Accesorios que admite cada luminaria en el laboratorio (nivel básico: solo los que tienen efecto en el modelo).
export const ACCESORIOS = {
  fresnel: ['gasa', 'seda', 'snoot'], pc: ['gasa', 'seda', 'snoot'], par: ['gasa', 'seda'],
  recorte: ['gasa', 'seda'], butanito: ['gasa', 'seda'], panel: [], hmi:['gasa','seda','snoot'], hmipar:['gasa','seda'], pallas:['gasa','seda'], panorama:[], panoramaSuelo:[], panoramaTecho:[], tuboLed:[], fluorescente:[]
};
export function admite(tipo, accesorio) { return (ACCESORIOS[tipo] || []).includes(accesorio) }
function modificadorActivo(f) { const m = f.modificador; return m && admite(f.tipo, m.tipo) ? m : null }
export const PALA_LARGO = 0.18; // m, didáctico

// ---------- gobos (solo recorte: van en la ventana de la óptica, junto a las cuchillas) ----------
// Plantillas didácticas. Cada una es una distancia con signo en coordenadas de la ventana
// (x, y normalizadas al borde del campo): > 0 deja pasar la luz, < 0 la tapa.
// El gobo solo quita luz; el enfoque (borde) suaviza sus bordes igual que los de las cuchillas.
const fr = (v, p) => ((v % p) + p) % p;
// Ramas y hojas: suma de ondas convertida en distancia aproximada al contorno (valor / pendiente, con la derivada
// exacta) para que su borde tenga la misma anchura óptica que los demás gobos.
function ramas(x, y) {
  const A = 7 * x + 2 * Math.sin(5 * y), B = 9 * y + 1.7 * x, C = 13 * (x + y), D = 29 * x + 3 * Math.sin(11 * y), E = 31 * y - 2 * x;
  const sA = Math.sin(A), cA = Math.cos(A), sB = Math.sin(B), cB = Math.cos(B), cC = Math.cos(C), sD = Math.sin(D), cD = Math.cos(D), sE = Math.sin(E), cE = Math.cos(E);
  const v = sA + sB + 0.6 * Math.sin(C) + 0.35 * sD * sE - 0.35;
  const gx = 7 * cA + 1.7 * cB + 7.8 * cC + 0.35 * (29 * cD * sE - 2 * sD * cE);
  const gy = 10 * Math.cos(5 * y) * cA + 9 * cB + 7.8 * cC + 0.35 * (33 * Math.cos(11 * y) * cD * sE + 31 * sD * cE);
  return v / Math.max(0.5, Math.hypot(gx, gy));
}
// Más gobos (misma convención: distancia aproximada al contorno, > 0 deja pasar la luz).
// Los dibujos caros (palmera, ruptura, ramas) se tabulan la primera vez en una rejilla de 768 × 768 que cubre la
// ventana y se leen con interpolación bilineal: la distancia varía suave, así que el borde no cambia de forma apreciable
// (paso de 0,003 frente a un semiancho de borde de 0,019 como mínimo) y la textura de 2048 px se calcula en una fracción
// del tiempo. Fotometría y textura leen la misma tabla.
function tabulado(fn, n = 768, R = 1.1) {
  let T = null; const k = (n - 1) / (2 * R);
  return (x, y) => {
    if (!T) { T = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) T[j * n + i] = fn(i / k - R, j / k - R) }
    const fx = Math.min(n - 1.001, Math.max(0, (x + R) * k)), fy = Math.min(n - 1.001, Math.max(0, (y + R) * k)), i = fx | 0, j = fy | 0, tx = fx - i, ty = fy - j, q = j * n + i;
    return (T[q] * (1 - tx) + T[q + 1] * tx) * (1 - ty) + (T[q + n] * (1 - tx) + T[q + n + 1] * tx) * ty;
  };
}
const cerca = (v, p) => v - p * Math.round(v / p); // distancia con signo al múltiplo de p más próximo
const hash = (i, j) => { const h = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return h - Math.floor(h) };

// Ventana de cuarterones: hoja de 3 × 3 vidrios con marco y junquillos.
function cuarterones(x, y) {
  const marco = Math.min(0.6 - Math.abs(x), 0.74 - Math.abs(y));
  const jx = Math.min(Math.abs(x - 0.2), Math.abs(x + 0.2)) - 0.024, jy = Math.min(Math.abs(y - 0.247), Math.abs(y + 0.247)) - 0.024;
  return Math.min(marco, jx, jy);
}

// Ventana de iglesia: arco de medio punto con parteluz, travesaño, óculo y vidriera emplomada en rombos.
function iglesia(x, y) {
  const a = 0.44, yb = -0.82, ys = 0.12;
  const rect = Math.min(a - Math.abs(x), y - yb, ys - y), arco = a - Math.hypot(x, y - ys);
  const hueco = Math.max(rect, arco);
  const parteluz = Math.abs(x) - 0.026;
  const travesano = Math.abs(y - ys) - 0.022;
  const oculo = Math.abs(Math.hypot(x, y - ys - 0.2) - 0.11) - 0.02;
  const plomo = y < ys ? Math.min(Math.abs(cerca(x + y, 0.16)), Math.abs(cerca(x - y, 0.16))) / Math.SQRT2 - 0.008 : Infinity;
  return Math.min(hueco, parteluz, travesano, oculo, plomo);
}

// Barrotes: rejas verticales redondas con dos pletinas horizontales.
function barrotes(x, y) {
  const b = Math.abs(cerca(x, 0.26)) - 0.04;
  const p = Math.min(Math.abs(y - 0.6), Math.abs(y + 0.6)) - 0.032;
  return Math.min(b, p);
}

// Palmera: hojas pinnadas que salen de una copa fuera del campo (arriba a la derecha). Cada hoja es un arco que se
// curva hacia abajo; los foliolos salen a los dos lados, inclinados hacia la punta, con longitud y anchura variables y
// algún hueco, como en una hoja real.
const HOJAS = (() => {
  const C = [0.86, 0.98], out = [];
  const datos = [[150, 1.25, 0.75], [182, 1.7, 0.55], [212, 1.95, 0.5], [243, 1.8, 0.55], [275, 1.5, -0.55], [310, 1.05, -0.7], [118, 0.8, 0.9], [345, 0.7, -0.9]];
  datos.forEach(([ang, largo, curv], k) => {
    const t = ang * Math.PI / 180, dir = [Math.cos(t), Math.sin(t)], n = [-dir[1], dir[0]], R = 1 / Math.abs(curv), sg = Math.sign(curv);
    const O = [C[0] + n[0] * R * sg, C[1] + n[1] * R * sg];
    out.push({ C, O, R, sg, a0: Math.atan2(C[1] - O[1], C[0] - O[0]), largo, folio: 0.3 + 0.08 * hash(k, 3), paso: 0.088 + 0.012 * hash(k, 7), k });
  });
  return out;
})();
function palmera(x, y) {
  let d = Infinity;
  for (const h of HOJAS) {
    const dx = x - h.O[0], dy = y - h.O[1], r = Math.hypot(dx, dy);
    let da = (Math.atan2(dy, dx) - h.a0) * h.sg; da = ((da % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
    const a = da * h.R, s = (h.R - r) * h.sg, as = Math.abs(s); // a: a lo largo del nervio; s: distancia al nervio
    if (a < -0.2 || a > h.largo + 0.5) continue;
    const u = Math.min(1, Math.max(0, a / h.largo));
    const nervio = Math.max(as - (0.014 - 0.009 * u), -a, a - h.largo);
    // Foliolos: rectas que salen del nervio barridas hacia la punta (pendiente k).
    const k = 0.9, e = a - k * as, j = Math.round(e / h.paso), m = e - j * h.paso, base = j * h.paso;
    const ub = base / h.largo, lado = s > 0 ? 1 : 0, rnd = hash(h.k * 131 + j, lado + 5);
    let L = h.folio * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, ub * 0.95 + 0.04))), 0.7) * (0.75 + 0.35 * rnd);
    if (rnd < 0.07 || base < 0.06 || base > h.largo) L = 0; // huecos y extremos sin foliolos
    const w = 0.036 * (1 - 0.8 * Math.min(1, as / Math.max(L, 1e-3))) + 0.003;
    const folio = L > 0 ? Math.max(Math.abs(m) / Math.hypot(1, k) - w, as - L) : Infinity;
    d = Math.min(d, nervio, folio);
  }
  return d;
}

// Ruptura (breakup): manchas irregulares a varias escalas para romper un fondo sin que se reconozca una forma.
// Ruido de valor con derivadas exactas, sumado en cuatro octavas giradas; la distancia es valor / pendiente.
function ruido(x, y) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const ux = fx * fx * fx * (fx * (fx * 6 - 15) + 10), uy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const dux = 30 * fx * fx * (fx * (fx - 2) + 1), duy = 30 * fy * fy * (fy * (fy - 2) + 1);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), dd = hash(i + 1, j + 1), k1 = b - a, k2 = c - a, k4 = a - b - c + dd;
  return [2 * (a + k1 * ux + k2 * uy + k4 * ux * uy) - 1, 2 * dux * (k1 + k4 * uy), 2 * duy * (k2 + k4 * ux)];
}
const OCTAVAS = [[5.1, 0, 1], [10.4, 0.6, 0.5], [21.1, 1.3, 0.22]].map(([f, g, amp], k) => ({ c: Math.cos(g) * f, s: Math.sin(g) * f, amp, o: 17.3 * k }));
function ruptura(x, y) {
  let v = -0.02, gx = 0, gy = 0;
  for (const q of OCTAVAS) {
    const X = q.c * x - q.s * y + q.o, Y = q.s * x + q.c * y - q.o, [n, nx, ny] = ruido(X, Y);
    v += q.amp * n; gx += q.amp * (q.c * nx + q.s * ny); gy += q.amp * (-q.s * nx + q.c * ny);
  }
  return v / Math.max(1.5, Math.hypot(gx, gy));
}

// Celosía: retícula con una estrella de ocho puntas (dos cuadrados cruzados) en cada módulo.
function celosia(x, y) {
  const p = 0.42, u = cerca(x, p) / p, v = cerca(y, p) / p, au = Math.abs(u), av = Math.abs(v);
  const reticula = 0.5 - Math.max(au, av), c1 = Math.abs(Math.max(au, av) - 0.26), c2 = Math.abs((au + av) / Math.SQRT2 - 0.26);
  return (Math.min(reticula, c1, c2) - 0.035) * p;
}
export const GOBOS = {
  ventana: { nombre: 'Ventana', d: (x, y) => Math.min(0.62 - Math.max(Math.abs(x), Math.abs(y) * 0.8), Math.abs(x) - 0.035, Math.abs(y) - 0.035) },
  persiana: { nombre: 'Persianas', d: (x, y) => { const s = fr(y, 0.22); return Math.min(s - 0.09, 0.22 - s) } },
  rejilla: { nombre: 'Rejilla', d: (x, y) => { const a = fr(x, 0.25), b = fr(y, 0.25); return Math.min(a - 0.04, 0.25 - a, b - 0.04, 0.25 - b) } },
  ramas: { nombre: 'Ramas y hojas', d: tabulado(ramas) },
  puntos: { nombre: 'Geométrico (puntos)', d: (x, y) => { const cx = Math.round(x / 0.32) * 0.32, cy = Math.round(y / 0.32) * 0.32; return 0.1 - Math.hypot(x - cx, y - cy) } },
  cuarterones: { nombre: 'Ventana de cuarterones', d: cuarterones },
  iglesia: { nombre: 'Ventana de iglesia', d: iglesia },
  barrotes: { nombre: 'Barrotes', d: barrotes },
  palmera: { nombre: 'Palmera', d: tabulado(palmera) },
  ruptura: { nombre: 'Ruptura (breakup)', d: tabulado(ruptura) },
  celosia: { nombre: 'Celosía', d: celosia },
};
// Anchura angular (grados) del paso de luz a sombra en la ventana del recorte. Gobo, cuchillas e iris están en el
// mismo plano focal, así que comparten borde: duro con el foco enfocado y más ancho al desenfocar (campo mayor).
export function bordeOptico(p) { return Math.max(0.3, (p.fieldDeg - p.beamDeg) / 2) }
// wMin: semiancho mínimo del borde en unidades de la ventana. Solo lo usa la textura de proyección para no dibujar
// bordes más finos que un texel (antialiasing); la fotometría llama con 0.
export function transmisionGobo(f, ph, pv, wMin = 0) {
  const g = GOBOS[f.gobo]; if (!g) return 1;
  const p = perfil(f), tf = Math.tan(rad(p.fieldDeg / 2)), x0 = Math.tan(rad(ph)) / tf, y0 = Math.tan(rad(pv)) / tf;
  const gr = rad(f.goboGiro || 0), x = x0 * Math.cos(gr) + y0 * Math.sin(gr), y = -x0 * Math.sin(gr) + y0 * Math.cos(gr); // giro del gobo en su soporte
  const w = Math.max(wMin, Math.tan(rad(bordeOptico(p) / 2)) / tf);
  return smooth(-w, w, g.d(x, y));
}

// ---------- perfil del haz ----------
// Memoria para objetos congelados: el mapa de la escena llama miles de veces con la misma luminaria
// (un objeto congelado no puede cambiar, así que el resultado guardado sigue valiendo).
const memo = new WeakMap();
function recordar(f, k, fn) { if (!Object.isFrozen(f)) return fn(); let m = memo.get(f); if (!m) memo.set(f, m = {}); return k in m ? m[k] : (m[k] = fn()) }
export function perfil(f) { return recordar(f, 'perfil', () => perfilSin(f)) }
function perfilSin(f) {
  const cat = FOCOS[f.tipo]; if (!cat) throw new RangeError('Luminaria desconocida: ' + f.tipo);
  if (cat.extensa) return { lambertiana: true, beamDeg: 120, fieldDeg: 2 * deg(Math.acos(0.1)), n: null };
  let beam;
  if (cat.lamparas) { beam = cat.lamparas[f.lampara || 'media']; if (!beam) throw new RangeError('Lámpara PAR desconocida') }
  else { const c = cat.carro ? clamp(f.carro ?? 0.5, 0, 1) : 0; beam = cat.beam[0] + (cat.beam[1] - cat.beam[0]) * c }
  let ratio = cat.campoSobreHaz;
  if (f.tipo === 'recorte') ratio = cat.enfoque[0] + (cat.enfoque[1] - cat.enfoque[0]) * clamp(f.enfoque ?? 0, 0, 1);
  const field = beam * ratio, hb = rad(beam / 2), hf = rad(field / 2);
  const n = Math.log(Math.log(10) / LN2) / Math.log(hf / hb);
  return { lambertiana: false, beamDeg: beam, fieldDeg: field, hb, hf, n };
}
export function forma(p, theta) { return p.lambertiana ? Math.max(0, Math.cos(theta)) : Math.exp(-LN2 * (theta / p.hb) ** p.n) }
const normCache = new Map();
function integralForma(p) {
  const key = p.lambertiana ? 'L' : p.hb.toFixed(6) + '|' + p.n.toFixed(6); if (normCache.has(key)) return normCache.get(key);
  let s = 0; const N = 4000, h = (Math.PI / 2) / N;
  for (let i = 0; i <= N; i++) { const t = i * h, w = i === 0 || i === N ? 1 : i % 2 ? 4 : 2; s += w * forma(p, t) * Math.sin(t) }
  const v = 2 * Math.PI * s * h / 3; normCache.set(key, v); return v;
}
export function flujoEfectivo(f) { return FOCOS[f.tipo].flujo * clamp((f.nivel ?? 100) / 100, 0, 1) }
// Intensidad de pico en cd: conserva el flujo al cambiar el ángulo.
// Panel (lambertiano): intensidad en el eje vista de lejos, I(0) = Φ/π.
export function intensidadPico(f) { return recordar(f, 'pico', () => picoSin(f)) }
function formaAngular(cat, h, v) { const [bh,bv,despl]=cat.angular; return Math.exp(-LN2*((h/(bh/2))**2+((v-despl)/(bv/2))**2)) }
function integralAngular(cat) { const key='angular:'+cat.angular.join(','); if(normCache.has(key)) return normCache.get(key); let sum=0; const N=90,M=180,dt=Math.PI/2/N,dp=2*Math.PI/M; for(let i=0;i<N;i++){const t=(i+.5)*dt, z=Math.cos(t), st=Math.sin(t); for(let j=0;j<M;j++){const p=(j+.5)*dp; sum+=formaAngular(cat,deg(Math.atan2(st*Math.cos(p),z)),deg(Math.atan2(st*Math.sin(p),z)))*st*dt*dp}} normCache.set(key,sum);return sum }
function picoSin(f) { const cat=FOCOS[f.tipo]; if(cat.angular) return flujoEfectivo(f)/integralAngular(cat); const p = perfil(f); return p.lambertiana ? flujoEfectivo(f) / Math.PI : flujoEfectivo(f) / integralForma(p) }

// ---------- marco local de la luminaria ----------
export function marco(f) { return recordar(f, 'marco', () => marcoSin(f)) }
function marcoSin(f) {
  const a = norm(sub(f.apunta, f.pos)); let r = cross(a, [0, 1, 0]);
  if (len(r) < 1e-6) r = [1, 0, 0]; r = norm(r); const u = cross(r, a); return { a, r, u };
}

// Palas: ángulo β de cada hoja respecto al eje (90 = abierta del todo, 0 = paralela al eje, -90 = cerrada).
// Devuelve el ángulo de corte desde el eje, en grados, visto desde la fuente (situada detrás de la boca).
export function cortePala(beta, f, lado = 'der') {
  const cat = FOCOS[f.tipo], L = PALA_LARGO;
  const R = (cat.extensa ? (lado === 'sup' || lado === 'inf' ? cat.alto : cat.ancho) : cat.apertura) / 2;
  const s = cat.extensa ? 0.02 : R / Math.tan(rad(60)); // fuente virtual detrás de la boca
  const b = rad(clamp(beta, -90, 90)), lat = R + L * Math.sin(b), ax = L * Math.cos(b) + s;
  return deg(Math.atan2(lat, ax));
}
function transmisionLateral(phi, corte, ancho) { return 1 - smooth(corte - ancho / 2, corte + ancho / 2, phi) }
// Una pala a 90° o más está plegada hacia fuera: no toca el haz.
function palaFuera(beta) { return beta == null || beta >= 90 }

// Lo que dejan pasar cuchillas, gobo e iris en la ventana del recorte (0…1) para la dirección (ph, pv) en grados
// respecto al eje y theta = ángulo al eje. wMin: ver transmisionGobo.
export function mascaraVentana(f, ph, pv, theta, wMin = 0) {
  if (!f.cuchillas && !f.gobo && !(f.iris > 0)) return 1;
  return recordar(f, 'mascara' + wMin, () => mascaraTan(f, wMin))(Math.tan(rad(ph)), Math.tan(rad(pv)), Math.tan(rad(theta)));
}
// La misma máscara como función de las tangentes (x = tan ph, y = tan pv, t = tan theta = hypot(x, y)), con todo lo
// que no depende de la dirección calculado una vez. La usa también la textura de proyección de escena.js.
export function mascaraTan(f, wMin = 0) {
  const p = perfil(f), borde = bordeOptico(p), tf = Math.tan(rad(p.fieldDeg / 2)), partes = [];
  if (f.cuchillas) {
    const lim = q => deg(Math.atan(tf * (1 - 2 * clamp(q ?? 0, 0, 0.5)))), C = f.cuchillas; // 0 = cuchilla fuera
    for (const [q, eje, signo] of [[C.sup, 1, 1], [C.inf, 1, -1], [C.der, 0, 1], [C.izq, 0, -1]]) if ((q ?? 0) > 0) { const L = lim(q); partes.push((x, y) => transmisionLateral(signo * deg(Math.atan(eje ? y : x)), L, borde)) }
  }
  const g = GOBOS[f.gobo];
  if (g) {
    const gr = rad(f.goboGiro || 0), c = Math.cos(gr), sn = Math.sin(gr), w = Math.max(wMin, Math.tan(rad(borde / 2)) / tf); // giro del gobo en su soporte
    partes.push((x, y) => { const x0 = x / tf, y0 = y / tf; return smooth(-w, w, g.d(x0 * c + y0 * sn, -x0 * sn + y0 * c)) });
  }
  // Iris: diafragma circular en la ventana. 0 = abierto; 0,9 = deja un 10 % del radio del campo.
  if (f.iris > 0) { const L = deg(Math.atan(tf * (1 - clamp(f.iris, 0, 0.9)))); partes.push((x, y, t) => transmisionLateral(deg(Math.atan(t ?? Math.hypot(x, y))), L, borde)) }
  return (x, y, t) => { let m = 1; for (const q of partes) { m *= q(x, y, t); if (m === 0) break } return m };
}

// Intensidad (cd) de una luminaria puntual en la dirección unitaria d (coordenadas del mundo).
export function intensidad(f, d) {
  const cat = FOCOS[f.tipo]; const p = perfil(f); const { a, r, u } = marco(f);
  const ca = dot(d, a); if (ca <= 0) return 0;
  const theta = Math.acos(clamp(ca, -1, 1));
  let I = intensidadPico(f) * forma(p, theta);
  const ph = deg(Math.atan2(dot(d, r), ca)), pv = deg(Math.atan2(dot(d, u), ca));
  if(cat.angular) I=intensidadPico(f)*formaAngular(cat,ph,pv);
  if (cat.palas && f.palas) {
    const ancho = deg(Math.atan(cat.apertura ? cat.apertura / (PALA_LARGO + 0.1) : 0.5)); // borde blando: palas pegadas a una fuente grande
    const P = f.palas;
    if (!palaFuera(P.sup)) I *= transmisionLateral(pv, cortePala(P.sup, f, 'sup'), ancho);
    if (!palaFuera(P.inf)) I *= transmisionLateral(-pv, cortePala(P.inf, f, 'inf'), ancho);
    if (!palaFuera(P.der)) I *= transmisionLateral(ph, cortePala(P.der, f, 'der'), ancho);
    if (!palaFuera(P.izq)) I *= transmisionLateral(-ph, cortePala(P.izq, f, 'izq'), ancho);
  }
  if (cat.cuchillas) I *= mascaraVentana(f, ph, pv, deg(theta));
  if (modificadorActivo(f)?.tipo === 'snoot') I *= transmisionLateral(deg(theta), SNOOT.corte, SNOOT.suavidad);
  return I;
}

// ---------- fuentes como parches ----------
// Devuelve una lista de emisores elementales {pos, tipo:'puntual'|'lambert', ...} para una luminaria.
function rejilla(centro, eu, ev, ancho, alto, N) {
  const out = []; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const s = ((i + 0.5) / N - 0.5) * ancho, t = ((j + 0.5) / N - 0.5) * alto; out.push(add(add(centro, mul(eu, s)), mul(ev, t)))
  } return out;
}
export const PARCHES = 6;
function difusorDe(f) { const m = modificadorActivo(f); return m && DIFUSORES[m.tipo] ? { ...DIFUSORES[m.tipo], distancia: m.distancia ?? 0.6, tam: m.tam ?? 1.0 } : null }

// Iluminancia directa (lx) de una luminaria sobre un punto con normal n. Incluye la transmisión del filtro.
export function iluminanciaFoco(f, punto, n) { return iluminanciaSinFiltro(f, punto, n) * transmisionFiltro(f) }
function iluminanciaSinFiltro(f, punto, n) {
  if (f.encendida === false) return 0;
  const cat = FOCOS[f.tipo]; const nn = norm(n);
  if (cat.extensa) {
    const { a, r, u } = marco(f), A = cat.ancho * cat.alto, L = flujoEfectivo(f) / (Math.PI * A), dA = A / PARCHES ** 2;
    let E = 0;
    for (const q of rejilla(f.pos, r, u, cat.ancho, cat.alto, PARCHES)) {
      const v = sub(punto, q), d = len(v); if (d < 1e-3) continue; const dir = mul(v, 1 / d);
      const ce = dot(dir, a), cr = -dot(dir, nn); if (ce <= 0 || cr <= 0) continue;
      let I = L * dA * ce;
      if (f.palas) I *= palasPanel(f, dir);
      E += I * cr / (d * d);
    }
    return E;
  }
  const D = difusorDe(f);
  const v = sub(punto, f.pos), d = len(v); if (d < 1e-6) return 0; const dir = mul(v, 1 / d), cr = -dot(dir, nn);
  let E = 0;
  if (!D) { if (cr > 0) E += intensidad(f, dir) * cr / (d * d); return E }
  // Con difusor: parte directa atenuada y parte dispersada desde la superficie del difusor (lambertiana).
  const { a, r, u } = marco(f), c = add(f.pos, mul(a, D.distancia));
  const t = D.distancia / dot(dir, a); const hit = add(f.pos, mul(dir, t));
  const dentro = dot(dir, a) > 0 && Math.abs(dot(sub(hit, c), r)) <= D.tam / 2 && Math.abs(dot(sub(hit, c), u)) <= D.tam / 2 && t < d;
  if (cr > 0) E += intensidad(f, dir) * cr / (d * d) * (dentro ? D.transmision * (1 - D.dispersion) : 1);
  const dA = D.tam * D.tam / PARCHES ** 2;
  for (const [q, Lq] of parchesDifusor(f, D, c, r, u, a)) {
    const vo = sub(punto, q), dout = len(vo); if (dout < 1e-3) continue; const diro = mul(vo, 1 / dout);
    const ce = dot(diro, a), crr = -dot(diro, nn); if (ce <= 0 || crr <= 0) continue;
    E += Lq * dA * ce * crr / (dout * dout);
  }
  return E;
}
// Luminancia de cada parche del difusor. Solo depende de la luminaria, así que se guarda en caché.
const cacheDifusor = new Map();
function parchesDifusor(f, D, c, r, u, a) {
  const key = JSON.stringify([f.tipo, f.carro, f.lampara, f.enfoque, f.nivel, f.palas, f.cuchillas, f.gobo, f.goboGiro, f.iris, f.modificador, f.pos, f.apunta]);
  let v = cacheDifusor.get(key); if (v) return v;
  const M = submuestras(f, D); v = [];
  for (const q of rejilla(c, r, u, D.tam, D.tam, PARCHES)) v.push([q, D.transmision * D.dispersion * irradianciaMedia(f, q, r, u, D.tam / PARCHES, M, a) / Math.PI]);
  if (cacheDifusor.size > 64) cacheDifusor.clear(); cacheDifusor.set(key, v); return v;
}
// Submuestreo del difusor: cada parche se divide hasta que la huella del haz quede bien muestreada.
function submuestras(f, D) {
  const p = perfil(f), radio = D.distancia * Math.tan(Math.min(p.hf, rad(80)));
  return clamp(Math.ceil((D.tam / PARCHES) / (radio / 4)), 1, 24);
}
function irradianciaMedia(f, centro, r, u, lado, M, a) {
  let s = 0; for (const q of rejilla(centro, r, u, lado, lado, M)) {
    const v = sub(q, f.pos), d = len(v), dir = mul(v, 1 / d); s += intensidad(f, dir) * Math.max(0, dot(dir, a)) / (d * d)
  } return s / (M * M);
}
// Flujo (lm) que llega al difusor: sirve para comprobar el balance.
export function flujoSobreDifusor(f) {
  const D = difusorDe(f); if (!D) return 0; const { a, r, u } = marco(f), c = add(f.pos, mul(a, D.distancia)), M = submuestras(f, D);
  let s = 0; for (const q of rejilla(c, r, u, D.tam, D.tam, PARCHES)) s += irradianciaMedia(f, q, r, u, D.tam / PARCHES, M, a);
  return s * D.tam * D.tam / PARCHES ** 2;
}
function palasPanel(f, dir) { // palas de un panel: mismo cálculo de corte con la boca del panel
  const { a, r, u } = marco(f), ca = dot(dir, a), ph = deg(Math.atan2(dot(dir, r), ca)), pv = deg(Math.atan2(dot(dir, u), ca)), P = f.palas, w = 8; let t = 1;
  if (!palaFuera(P.sup)) t *= transmisionLateral(pv, cortePala(P.sup, f, 'sup'), w);
  if (!palaFuera(P.inf)) t *= transmisionLateral(-pv, cortePala(P.inf, f, 'inf'), w);
  if (!palaFuera(P.der)) t *= transmisionLateral(ph, cortePala(P.der, f, 'der'), w);
  if (!palaFuera(P.izq)) t *= transmisionLateral(-ph, cortePala(P.izq, f, 'izq'), w);
  return t;
}

// Iluminancia que aporta un rebote (un solo rebote, luz directa de las luminarias).
export function iluminanciaRebote(rb, luminarias, punto, n) {
  if (rb.activo === false) return 0;
  const R = REBOTES[rb.tipo]; if (!R) throw new RangeError('Rebote desconocido: ' + rb.tipo);
  const nr = norm(rb.normal); let eu = cross(nr, [0, 1, 0]); if (len(eu) < 1e-6) eu = [1, 0, 0]; eu = norm(eu); const ev = cross(eu, nr);
  const dA = rb.ancho * rb.alto / PARCHES ** 2, nn = norm(n); let E = 0;
  for (const q of rejilla(rb.pos, eu, ev, rb.ancho, rb.alto, PARCHES)) {
    let Ein = 0; for (const f of luminarias) Ein += iluminanciaFoco(f, q, nr);
    const Lq = R.reflectancia * Ein / Math.PI;
    const v = sub(punto, q), d = len(v); if (d < 1e-3) continue; const dir = mul(v, 1 / d);
    const ce = dot(dir, nr), cr = -dot(dir, nn); if (ce <= 0 || cr <= 0) continue;
    E += Lq * dA * ce * cr / (d * d);
  }
  return E;
}

// ---------- intensidad efectiva (la misma para el render y para la gráfica) ----------
// Intensidad equivalente (cd) en la dirección dir vista a la distancia D: I = E·D², con un receptor
// perpendicular a la dirección. Incluye palas, cuchillas, snoot, difusor y el tamaño real del panel.
export function intensidadEfectiva(f, dir, D) {
  const d = norm(dir), P = add(f.pos, mul(d, D));
  return iluminanciaFoco(f.encendida === false ? { ...f, encendida: true } : f, P, mul(d, -1)) * D * D; // sin copiar si no hace falta: así vale la memoria de objetos congelados
}

// ---------- tamaño aparente ----------
// Ángulo (grados) que ocupa la superficie emisora vista desde el punto. Manda la dureza de la sombra (diap. 6-7).
export function tamanoAparente(f, punto) {
  const cat = FOCOS[f.tipo], D = difusorDe(f);
  let tam, centro = f.pos;
  if (cat.extensa) tam = Math.hypot(cat.ancho, cat.alto);
  else if (D && D.dispersion >= 0.5) { tam = D.tam * Math.SQRT2; centro = add(f.pos, mul(marco(f).a, D.distancia)) }
  else tam = cat.apertura;
  const d = len(sub(punto, centro)); return deg(2 * Math.atan(tam / 2 / d));
}

// ---------- escena por defecto y medidas ----------
export const SUJETO = { centro: [0, 1.5, 0] };
// Puntos de medida sobre la cabeza: mejillas a ±45° y frente. 'izquierda' = izquierda de la imagen (x < 0).
export const PUNTOS = {
  izquierda: { pos: [-0.065, 1.48, 0.055], normal: [-0.7071, 0, 0.7071] },
  derecha: { pos: [0.065, 1.48, 0.055], normal: [0.7071, 0, 0.7071] },
  sujeto: { pos: [0, 1.5, 0.11], normal: [0, 0, 1] }, // fotómetro incidente apuntando a cámara
  posterior: {pos:[0,1.5,-.11],normal:[0,0,-1]},
  superior: {pos:[0,1.65,0],normal:[0,1,0]},
  lateralIzq: {pos:[-.09,1.5,0],normal:[-1,0,0]},
  lateralDer: {pos:[.09,1.5,0],normal:[1,0,0]}
};
export const ZONAS_DERRAME = {
  fondo: { centro: [0, 1.4, -2.5], normal: [0, 0, 1], ancho: 4, alto: 2.8, eu: [1, 0, 0], ev: [0, 1, 0] },
  suelo: { centro: [0, 0, -0.6], normal: [0, 1, 0], ancho: 4, alto: 3.6, eu: [1, 0, 0], ev: [0, 0, 1] }
};

export function estadoInicial() {
  return {
    version: 1,
    exposicion: { fija: true, ev: 0 },
    ambiente: 0,
    luminarias: [
      { id: 'clave', tipo: 'fresnel', encendida: true, nivel: 40, pos: [-1.6, 2.1, 1.6], apunta: [0, 1.5, 0], carro: 0.5, lampara: null, enfoque: 0, palas: { sup: 90, inf: 90, izq: 90, der: 90 }, cuchillas: null, modificador: null },
      { id: 'relleno', tipo: 'panel', encendida: true, nivel: 100, pos: [0.9, 1.55, 2.2], apunta: [0, 1.5, 0], carro: null, lampara: null, enfoque: 0, palas: null, cuchillas: null, modificador: null }
    ],
    rebotes: [
      { id: 'rebote', tipo: 'blanco', activo: false, pos: [1.0, 1.3, 0.6], normal: [-0.85, 0.15, -0.5], ancho: 1.0, alto: 1.0 }
    ],
    modelo: 'cabeza'
  };
}

function fuentesIds(estado, fuente) {
  const ls = estado.luminarias;
  if (fuente == null || fuente === 'todas') return ls;
  const f = ls.filter(l => l.id === fuente); if (!f.length) throw new RangeError('Fuente desconocida: ' + fuente); return f;
}
// E (lx) en un punto con las fuentes indicadas. Los rebotes se cuentan con 'todas' o con su propio id.
export function medirPunto(estado, punto, n, fuente = 'todas') {
  let E = 0;
  const rebIds = estado.rebotes.map(r => r.id);
  if (rebIds.includes(fuente)) { const rb = estado.rebotes.find(r => r.id === fuente); return iluminanciaRebote(rb, estado.luminarias, punto, n) }
  for (const f of fuentesIds(estado, fuente)) E += iluminanciaFoco(f, punto, n);
  if (fuente == null || fuente === 'todas') { for (const rb of estado.rebotes) E += iluminanciaRebote(rb, estado.luminarias, punto, n); E += estado.ambiente || 0 }
  return E;
}
// punto: 'clave' | 'sombra' | 'izquierda' | 'derecha' | 'sujeto' | {pos, normal}
export function medir(estado, punto = 'sujeto', fuente = 'todas') {
  if (punto === 'clave' || punto === 'sombra') {
    const I = medir(estado, 'izquierda', 'todas'), D = medir(estado, 'derecha', 'todas');
    const lado = (I >= D) === (punto === 'clave') ? 'izquierda' : 'derecha';
    return medir(estado, lado, fuente);
  }
  const tabla = estado.geometria?.puntos || PUNTOS;
  const P = typeof punto === 'string' ? (punto==='fondo' ? {pos:ZONAS_DERRAME.fondo.centro,normal:ZONAS_DERRAME.fondo.normal} : tabla[punto]) : punto; if (!P) throw new RangeError('Punto desconocido: ' + punto);
  return medirPunto(estado, P.pos, P.normal, fuente);
}
function derrame(estado, zona) {
  const Z = ZONAS_DERRAME[zona], N = 9; let max = 0, sum = 0;
  for (const q of rejilla(Z.centro, Z.eu, Z.ev, Z.ancho, Z.alto, N)) { let E = 0; for (const f of estado.luminarias) E += iluminanciaFoco(f, q, Z.normal); max = Math.max(max, E); sum += E }
  return { maxLx: max, mediaLx: sum / N / N };
}
export function metricas(estado) {
  const lados = ['izquierda', 'derecha'].map(l => [l, medir(estado, l, 'todas')]);
  const [ladoClave] = lados[0][1] >= lados[1][1] ? lados[0] : lados[1];
  const ladoSombra = ladoClave === 'izquierda' ? 'derecha' : 'izquierda';
  const porFuente = {};
  for (const f of estado.luminarias) porFuente[f.id] = { izquierda: medir(estado, 'izquierda', f.id), derecha: medir(estado, 'derecha', f.id), sujeto: medir(estado, 'sujeto', f.id) };
  for (const r of estado.rebotes) porFuente[r.id] = { izquierda: medir(estado, 'izquierda', r.id), derecha: medir(estado, 'derecha', r.id), sujeto: medir(estado, 'sujeto', r.id) };
  const Ec = medir(estado, ladoClave), Es = medir(estado, ladoSombra);
  const luminarias = {};
  const centro = estado.geometria?.centro || SUJETO.centro;
  for (const f of estado.luminarias) {
    const p = perfil(f), d = len(sub(centro, f.pos));
    luminarias[f.id] = {
      tipo: f.tipo, encendida: f.encendida !== false, distanciaM: d,
      tamanoAparenteDeg: tamanoAparente(f, centro),
      haz: p.lambertiana ? { lambertiana: true, beamDeg: p.beamDeg, fieldDeg: p.fieldDeg, picoCd: intensidadPico(f), nota: 'fuente extensa: pico en el eje visto de lejos' } : { lambertiana: false, beamDeg: p.beamDeg, fieldDeg: p.fieldDeg, exponente: p.n, picoCd: intensidadPico(f) },
      diametroHazEnSujetoM: p.lambertiana ? null : 2 * d * Math.tan(rad(p.beamDeg / 2))
    };
  }
  return {
    unidades: { iluminancia: 'lx', angulo: '°', distancia: 'm', intensidad: 'cd' },
    lados: { clave: ladoClave, sombra: ladoSombra },
    iluminancia: { clave: Ec, sombra: Es, sujeto: medir(estado, 'sujeto'), porFuente },
    relacion: relaciones(estado, Ec, Es),
    luminarias,
    derrame: { fondo: derrame(estado, 'fondo'), suelo: derrame(estado, 'suelo') },
    nota: 'Valores didácticos calculados con el modelo de fisica.js; no son medidas de focos reales.'
  };
}
// Tres magnitudes distintas que no se deben confundir:
//  fuentes  = K/F medidas en 'sujeto' con cada fuente sola (diap. 51-52, fórmulas 1 y 3)
//  asc      = (K + F + A) / (F + A) con esas mismas lecturas (fórmula 2, diap. 58; ejercicio 7)
//  mejillas = contraste medido entre el lado de luz y el de sombra, todo encendido
function cociente(a, b) {
  if (!(a > 0) && !(b > 0)) return { valor: null, pasos: null, estado: 'sin lectura' };
  if (!(b > 0)) return { valor: null, pasos: null, estado: 'sin luz en el denominador' };
  return { valor: a / b, pasos: Math.log2(a / b), estado: 'ok' };
}
function relaciones(estado, Ec, Es) {
  const on = id => estado.luminarias.find(l => l.id === id && l.encendida !== false);
  const K = on('clave') ? medir(estado, 'sujeto', 'clave') : 0, F = on('relleno') ? medir(estado, 'sujeto', 'relleno') : 0, A = estado.ambiente || 0;
  const asc = cociente(K + F + A, F + A);
  return { fuentes: { ...cociente(K, F), clave: K, relleno: F }, asc: { ...asc, ambiente: A }, mejillas: cociente(Ec, Es) };
}
// Muestras del perfil para la gráfica 2D: I/Ipico frente al ángulo.
// 'nominal' = solo la óptica (beam y field no cambian con palas, diap. 24).
// 'efectiva' = con palas, cuchillas y snoot, en el plano horizontal o vertical de la luminaria, relativa al pico nominal.
export function curvaPerfil(f, plano = 'horizontal', pasos = 121, D = 3) {
  const p = perfil(f), maxDeg = FOCOS[f.tipo].angular ? 90 : Math.min(90, Math.max(30, p.fieldDeg / 2 + 10)), out = [];
  const g = { ...f, pos: [0, 0, 0], apunta: [0, 0, 1], nivel: 100, encendida: true };
  const cat=FOCOS[f.tipo]; const ref = (cat.angular ? intensidadPico(g) : intensidadEfectiva({ ...g, palas: null, cuchillas: null, modificador: null }, [0, 0, 1], D)) || 1;
  const { r, u } = marco(g), eje = plano === 'vertical' ? u : r;
  for (let i = 0; i < pasos; i++) {
    const t = -maxDeg + 2 * maxDeg * i / (pasos - 1), d = add(mul([0, 0, 1], Math.cos(rad(t))), mul(eje, Math.sin(rad(t))));
    out.push([t, cat.angular ? formaAngular(cat,plano==='vertical'?0:t,plano==='vertical'?t:0) : forma(p, Math.abs(rad(t))), intensidadEfectiva(g, d, D) / ref]);
  }
  return { plano, beamDeg: p.beamDeg, fieldDeg: p.fieldDeg, maxDeg, distancia: D, columnas: ['angulo', 'nominal', 'efectiva'], puntos: out };
}
