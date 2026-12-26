// MTA LAB · 1.1 · El ojo humano · física y geometría (sin DOM). Contrato: docs/kickoff-ojo.md.
// Unidades: mm. Eje óptico +Z (la luz avanza hacia +Z), z = 0 en el vértice anterior de la córnea.
// Perfiles de revolución: [[r, z], …] con r ≥ 0, alrededor del eje Z (LatheGeometry: su eje Y = Z óptico).
// Ojo derecho; nasal = −X, arriba = +Y.

// ---------- ojo esquemático (Gullstrand-Le Grand; Visual Optics Lab, Univ. of Arizona) ----------
export const ESQUEMA = Object.freeze({
  relajado: Object.freeze({ corneaA: 7.8, corneaP: 6.5, nCornea: 1.3771, eCornea: 0.55, camara: 3.05, nAcuoso: 1.3374, cristA: 10.2, cristP: -6.0, nCrist: 1.42, eCrist: 4.0, nVitreo: 1.336 }),
  acomodado: Object.freeze({ corneaA: 7.8, corneaP: 6.5, nCornea: 1.3771, eCornea: 0.55, camara: 2.65, nAcuoso: 1.3374, cristA: 6.0, cristP: -5.5, nCrist: 1.427, eCrist: 4.5, nVitreo: 1.336 }),
  axial: 24.197,          // vértice de la córnea → retina (los dos estados)
  radioRetinaOptico: -13.4, // solo informativo: la retina anatómica es la de GLOBO (en el eje coincide el vértice)
});
const num = (x, q) => { if (!Number.isFinite(x)) throw new RangeError(q + ' no es un número finito') };
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// Acomodación A ∈ [0,1]: curvaturas (1/R), espesores e índice interpolados linealmente; axial constante.
export function estadoOptico(A = 0) {
  num(A, 'A'); A = clamp(A, 0, 1); const r = ESQUEMA.relajado, c = ESQUEMA.acomodado;
  const camara = lerp(r.camara, c.camara, A), eCrist = lerp(r.eCrist, c.eCrist, A);
  const cristA = 1 / lerp(1 / r.cristA, 1 / c.cristA, A), cristP = 1 / lerp(1 / r.cristP, 1 / c.cristP, A), nCrist = lerp(r.nCrist, c.nCrist, A);
  const zCristA = r.eCornea + camara, zCristP = zCristA + eCrist;
  return { A, corneaA: r.corneaA, corneaP: r.corneaP, nCornea: r.nCornea, eCornea: r.eCornea, camara, nAcuoso: r.nAcuoso, cristA, cristP, nCrist, eCrist, nVitreo: r.nVitreo, zCristA, zCristP, vitreo: ESQUEMA.axial - zCristP };
}
// Superficies refractoras: vértice z, radio R (centro en z + R) e índice después.
export function superficies(A = 0) {
  const o = estadoOptico(A);
  return [
    { id: 'corneaAnterior', z: 0, R: o.corneaA, n: o.nCornea },
    { id: 'corneaPosterior', z: o.eCornea, R: o.corneaP, n: o.nAcuoso },
    { id: 'cristalinoAnterior', z: o.zCristA, R: o.cristA, n: o.nCrist },
    { id: 'cristalinoPosterior', z: o.zCristP, R: o.cristP, n: o.nVitreo },
  ];
}

// ---------- globo anatómico ----------
// La esclerótica exterior es una esfera de R 12 (Atchison y Smith: «approximately 12 mm») que pasa por el borde
// exterior de la córnea en el limbo. La retina interior es concéntrica y su vértice coincide con el óptico (z = axial).
// LIMBO_R: radio del limbo (Ø ≈ 11,7 mm, valor típico; por confirmar).
export const LIMBO_R = 5.85, ESCLERA_R = 12, ESPESOR_RETINA = 0.32;
const zEsfera = (zc, R, r, delante) => zc + (delante ? -1 : 1) * Math.sqrt(Math.max(0, R * R - r * r));
export const GLOBO = (() => {
  const s = ESQUEMA.relajado, zcA = s.corneaA, zcP = s.eCornea + s.corneaP;
  const limboExt = [LIMBO_R, zEsfera(zcA, s.corneaA, LIMBO_R, true)];            // borde exterior de la córnea
  const centro = limboExt[1] + Math.sqrt(ESCLERA_R ** 2 - LIMBO_R ** 2);          // centro del globo (z)
  const retinaR = ESQUEMA.axial - centro, escleraInt = retinaR + ESPESOR_RETINA;    // la retina toca la esclerótica (sin coroides)
  // Borde interior del limbo: corte de la esfera interior de la córnea con la esfera interior de la esclerótica.
  const z = (escleraInt ** 2 - s.corneaP ** 2 - centro ** 2 + zcP ** 2) / (2 * (zcP - centro)), r = Math.sqrt(s.corneaP ** 2 - (z - zcP) ** 2);
  return Object.freeze({ centro, escleraExt: ESCLERA_R, escleraInt, retinaR, limboExt, limboInt: [r, z], polo: centro + ESCLERA_R });
})();
// Radio interior del globo (pared de la esclerótica) a la altura z.
export const radioParedInterior = z => Math.sqrt(Math.max(0, GLOBO.escleraInt ** 2 - (z - GLOBO.centro) ** 2));

// ---------- trazado de rayos (plano meridional z-y, exacto con Snell) ----------
function cortaEsfera(p, d, zc, R, lado) {        // lado: −1 → corte con z < zc, +1 → z > zc
  const oz = p[0] - zc, oy = p[1], b = oz * d[0] + oy * d[1], c = oz * oz + oy * oy - R * R, disc = b * b - c;
  if (disc < 0) return null; const s = Math.sqrt(disc);
  for (const t of [-b - s, -b + s]) if (t > 1e-9 && (p[0] + t * d[0] - zc) * lado >= 0) return t;
  return null;
}
function refracta(d, nrm, n1, n2) {
  let [nz, ny] = nrm; if (d[0] * nz + d[1] * ny > 0) { nz = -nz; ny = -ny }
  const eta = n1 / n2, ci = -(d[0] * nz + d[1] * ny), k = 1 - eta * eta * (1 - ci * ci); if (k < 0) return null;
  const f = eta * ci - Math.sqrt(k); return [eta * d[0] + f * nz, eta * d[1] + f * ny];
}
// rayo: { z, y, dz, dy } en el aire, delante de la córnea. Ø: diámetro de la pupila (mm).
// Devuelve { puntos: [[z, y], …], estado: 'retina' | 'iris' | 'fuera', retina: [z, y] | null }.
// Los rayos terminan en la RETINA ANATÓMICA (esfera de GLOBO), que en el eje coincide con el vértice óptico.
// modo 'paraxial' (por defecto, el que se dibuja): los rayos cortan las superficies reales, pero se desvían con la
// refracción paraxial, sin aberración esférica (las superficies esféricas del modelo la exageran; el ojo real tiene
// superficies asféricas). modo 'exacto': Snell exacto en cada superficie esférica.
export function trazar(rayo, A = 0, diametroPupila = 4, { modo = 'paraxial' } = {}) {
  num(rayo?.z, 'z'); num(rayo?.y, 'y'); num(rayo?.dz, 'dz'); num(rayo?.dy, 'dy');
  let p = [rayo.z, rayo.y], d = [rayo.dz, rayo.dy]; const m = Math.hypot(d[0], d[1]); d = [d[0] / m, d[1] / m];
  const puntos = [p.slice()], sup = superficies(A), iris = pupila3D(A, diametroPupila); let n = 1;
  for (let i = 0; i < sup.length; i++) {
    const s = sup[i], zc = s.z + s.R, t = cortaEsfera(p, d, zc, Math.abs(s.R), s.R > 0 ? -1 : 1); if (t === null) return { puntos, estado: 'fuera', retina: null };
    const q = [p[0] + t * d[0], p[1] + t * d[1]];
    if (i === 2 && Math.abs(p[1] + (iris.z - p[0]) / d[0] * d[1]) > iris.radio) { const zi = iris.z; puntos.push([zi, p[1] + (zi - p[0]) / d[0] * d[1]]); return { puntos, estado: 'iris', retina: null } }
    if (Math.abs(q[1]) > (i < 2 ? LIMBO_R : radioCristalino(A))) return { puntos: [...puntos, q], estado: 'fuera', retina: null };
    let nd; if (modo === 'exacto') nd = refracta(d, [(q[0] - zc) / Math.abs(s.R), q[1] / Math.abs(s.R)], n, s.n);
    else { const u = d[1] / d[0], u2 = (n * u - q[1] * (s.n - n) / s.R) / s.n, m2 = Math.hypot(1, u2); nd = [1 / m2, u2 / m2] }
    if (!nd) return { puntos: [...puntos, q], estado: 'fuera', retina: null };
    puntos.push(q); p = q; d = nd; n = s.n;
  }
  const t = cortaEsfera(p, d, GLOBO.centro, GLOBO.retinaR, 1); if (t === null) return { puntos, estado: 'fuera', retina: null };
  const r = [p[0] + t * d[0], p[1] + t * d[1]]; puntos.push(r); return { puntos, estado: 'retina', retina: r };
}

// ---------- haz de rayos desde un objeto (para dibujar la acomodación) ----------
// Objeto: una flecha con la base en el eje a distancia d (mm; Infinity = lejos) y la punta vista a `angulo` grados
// sobre el eje (tamaño angular fijo, para que el haz oblicuo se vea a cualquier distancia; es una elección didáctica).
// Para cada punto (base 'eje' y 'punta') se lanzan rayos hacia toda la córnea; los que pasan la pupila llegan a la
// retina (n rayos repartidos, incluidos los dos marginales) y se devuelven además algunos que para el iris.
// Marcha paraxial (sin aberraciones), coherente con enfoque(). Distancias reales: comprimirlas al dibujar es cosa de la vista.
export const HAZ = Object.freeze({ angulo: 5, rayos: 7, muestras: 241, alcance: 5.5 });
export function haz(d = Infinity, A = 0, diametroPupila = 4, { n = HAZ.rayos, angulo = HAZ.angulo } = {}) {
  if (d !== Infinity) { num(d, 'd'); if (d <= 0) throw new RangeError('d > 0') }
  num(angulo, 'angulo'); const tg = Math.tan(angulo * Math.PI / 180);
  const uno = (id, alto) => {
    const origen = d === Infinity ? null : [-d, d * alto];
    const sup = superficies(A), ip = pupila3D(A, diametroPupila);
    // Marcha paraxial pura (y, u) entre planos de vértice: así el haz coincide con zImagen y desenfoque. Cada punto se
    // dibuja sobre la superficie real (sagita en esa altura) y el último tramo corta la retina anatómica de GLOBO.
    const lanza = yc => {
      let y = yc, u = origen ? (yc - origen[1]) / d : -alto, n = 1, zPrev = 0;
      const puntos = [origen ? origen.slice() : [-30, yc + 30 * alto]];
      for (let i = 0; i < sup.length; i++) {
        const s = sup[i]; if (i) y += u * (s.z - zPrev);
        if (i === 2) { const yi = y - u * (s.z - ip.z); if (Math.abs(yi) > ip.radio) { puntos.push([ip.z, yi]); return { puntos, estado: 'iris', retina: null } } }
        if (Math.abs(y) > (i < 2 ? LIMBO_R : radioCristalino(A))) return { puntos, estado: 'fuera', retina: null };
        const zc = s.z + s.R; puntos.push([zEsfera(zc, Math.abs(s.R), Math.abs(y), s.R > 0), y]);
        u = (n * u - y * (s.n - n) / s.R) / s.n; n = s.n; zPrev = s.z;
      }
      const m = Math.hypot(1, u), t = cortaEsfera([zPrev, y], [1 / m, u / m], GLOBO.centro, GLOBO.retinaR, 1);
      if (t === null) return { puntos, estado: 'fuera', retina: null };
      const r = [zPrev + t / m, y + t * u / m]; puntos.push(r); return { puntos, estado: 'retina', retina: r };
    };
    const todos = []; for (let i = 0; i < HAZ.muestras; i++) { const yc = -HAZ.alcance + 2 * HAZ.alcance * i / (HAZ.muestras - 1); todos.push({ yc, ...lanza(yc) }) }
    const pasan = todos.filter(r => r.estado === 'retina'), iris = todos.filter(r => r.estado === 'iris');
    const elige = (lista, k) => lista.length <= k ? lista : Array.from({ length: k }, (_, i) => lista[Math.round(i * (lista.length - 1) / (k - 1))]);
    const rayos = elige(pasan, n).map(r => ({ puntos: r.puntos, retina: r.retina }));
    const arriba = iris.filter(r => r.yc > (pasan[0]?.yc ?? 0)), abajo = iris.filter(r => r.yc < (pasan[0]?.yc ?? 0));
    const bloqueados = [...elige(abajo.slice(-12), 2), ...elige(arriba.slice(0, 12), 2)].map(r => ({ puntos: r.puntos }));
    const ys = rayos.map(r => r.retina[1]), zs = rayos.map(r => r.retina[0]);
    const centroRetina = ys.length ? [zs.reduce((a, b) => a + b) / zs.length, ys.reduce((a, b) => a + b) / ys.length] : null;
    const mancha = ys.length ? Math.max(...ys) - Math.min(...ys) : null;
    return { id, origen, direccion: origen ? null : [1, -alto], rayos, bloqueados, centroRetina, mancha };
  };
  const eje = uno('eje', 0), punta = uno('punta', tg);
  return { d, angulo, haces: [eje, punta], invertida: !!punta.centroRetina && punta.centroRetina[1] < 0 };
}

// ---------- enfoque (paraxial) ----------
// Posición z (mm) de la imagen de un punto del eje a distancia d delante de la córnea (Infinity = lejos).
export function zImagen(d, A = 0) {
  let y, u; if (d === Infinity) { y = 1; u = 0 } else { num(d, 'd'); if (d <= 0) throw new RangeError('d > 0'); y = d * 1e-3; u = 1e-3 }
  let n = 1, zPrev = 0, primera = true;
  for (const s of superficies(A)) { if (!primera) y += u * (s.z - zPrev); primera = false; const nu = n * u - y * (s.n - n) / s.R; u = nu / s.n; n = s.n; zPrev = s.z }
  return zPrev - y / u;
}
// Distancia (mm, delante de la córnea) que queda enfocada en la retina para una acomodación A.
export function distanciaEnfocada(A = 0) {
  const ret = ESQUEMA.axial, f = d => zImagen(d, A) - ret;
  if (f(Infinity) >= 0) return Infinity;          // enfoca el infinito o más allá: se toma como «lejos»
  let lo = 20, hi = 1e9; if (f(lo) < 0) return lo;
  for (let i = 0; i < 200; i++) { const mid = Math.sqrt(lo * hi); if (f(mid) > 0) lo = mid; else hi = mid }
  return Math.sqrt(lo * hi);
}
export const PUNTO_PROXIMO = distanciaEnfocada(1);
// Acomodación necesaria para enfocar un objeto a distancia d (mm). Fuera de alcance: devuelve 1 y alcanzable = false.
export function acomodacionPara(d) {
  if (d !== Infinity) { num(d, 'd'); if (d <= 0) throw new RangeError('d > 0') }
  const g = A => zImagen(d, A) - ESQUEMA.axial; if (g(0) <= 0) return { A: 0, alcanzable: true };
  if (g(1) > 0) return { A: 1, alcanzable: false };
  let lo = 0, hi = 1; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (g(m) > 0) lo = m; else hi = m }
  return { A: (lo + hi) / 2, alcanzable: true };
}
// Diámetro de la mancha de desenfoque en la retina (mm), paraxial (sin aberraciones): rayo marginal desde un punto del eje
// que pasa por el borde de la pupila. Es proporcional al diámetro de la pupila (profundidad de campo, diapositiva 75).
export function desenfoque(d, A = 0, diametroPupila = 4) {
  if (d !== Infinity) { num(d, 'd'); if (d <= 0) throw new RangeError('d > 0') }
  const ip = pupila3D(A, diametroPupila), sup = superficies(A);
  const marcha = (y, u) => { let n = 1, zPrev = 0, yIris = null; for (let i = 0; i < sup.length; i++) { const s = sup[i]; if (i) y += u * (s.z - zPrev); if (i === 2 && yIris === null) yIris = y - u * (s.z - ip.z); u = (n * u - y * (s.n - n) / s.R) / s.n; n = s.n; zPrev = s.z } return { yIris, yRet: y + u * (ESQUEMA.axial - zPrev) } };
  const m = d === Infinity ? marcha(1, 0) : marcha(d, 1);
  return 2 * Math.abs(m.yRet * ip.radio / m.yIris);
}

// ---------- pupila ----------
// Diámetro según la luminancia L (cd/m²): Moon y Spencer (1944), D = 4,9 − 3·tanh(0,4·log10 L) (Watson y Yellott 2012).
export function pupila(L) { num(L, 'L'); if (L <= 0) throw new RangeError('L > 0'); return 4.9 - 3 * Math.tanh(0.4 * Math.log10(L)) }
// Dinámica (apuntes, diapositiva 75): se contrae en ≈0,3 s y se dilata en ≈1,5 s. Exponencial que alcanza el 90 % en ese tiempo.
export const TIEMPO_PUPILA = Object.freeze({ contraccion: 0.3, dilatacion: 1.5 });
export function pasoPupila(actual, objetivo, dt) {
  num(actual, 'Ø'); num(objetivo, 'Ø objetivo'); num(dt, 'dt'); if (dt < 0) throw new RangeError('dt ≥ 0');
  const t90 = objetivo < actual ? TIEMPO_PUPILA.contraccion : TIEMPO_PUPILA.dilatacion, tau = t90 / Math.LN10;
  return objetivo + (actual - objetivo) * Math.exp(-dt / tau);
}

// ---------- visión según la luminancia (CIE 191:2010: mesópica entre 0,005 y 5 cd/m²) ----------
export const LIMITES_VISION = Object.freeze({ escotopica: 0.005, fotopica: 5 });
export function vision(L) {
  num(L, 'L'); if (L <= 0) throw new RangeError('L > 0'); const { escotopica: a, fotopica: b } = LIMITES_VISION;
  const t = clamp((Math.log10(L) - Math.log10(a)) / (Math.log10(b) - Math.log10(a)), 0, 1);
  const regimen = L < a ? 'escotopica' : L > b ? 'fotopica' : 'mesopica';
  // Pesos cualitativos para la escena (no son una medida): en escotópica solo bastones, sin color y con poco detalle.
  return { regimen, pesoConos: t, pesoBastones: 1 - t, saturacion: t, agudeza: 0.25 + 0.75 * t };
}
// Adaptación (apuntes, diapositiva 76): a la luz rápida, a la oscuridad lenta. Cualitativa (0 → 1), sin cifras en la interfaz.
export function adaptacion(t, sentido = 'oscuridad') {
  num(t, 't'); if (t < 0) throw new RangeError('t ≥ 0');
  if (sentido === 'luz') return 1 - Math.exp(-t / 1);
  if (sentido === 'oscuridad') { const conos = 0.3 * (1 - Math.exp(-t / 60)), bastones = 0.7 * (1 - Math.exp(-Math.max(0, t - 300) / 600)); return conos + bastones }
  throw new RangeError("sentido: 'luz' | 'oscuridad'");
}
// Reparto de fotorreceptores según la excentricidad sobre la retina (mm desde el centro de la fóvea), normalizado a 1 en el
// máximo de cada tipo. Forma ajustada a Curcio et al. (1990, J Comp Neurol 292:497): la densidad de conos cae un orden de
// magnitud a 1 mm del centro y los conos siguen presentes, con densidad baja, en toda la retina; la zona sin bastones mide
// 0,35 mm de diámetro y los bastones son más densos en un anillo a la excentricidad de la papila (≈4 mm en este modelo).
// Es una curva de forma, no una tabla de datos: la interfaz no muestra cifras de densidad.
export const ZONA_SIN_BASTONES = 0.175;
export function densidad(e) {
  num(e, 'excentricidad'); e = Math.abs(e);
  const conos = 0.04 + 0.96 * Math.exp(-e / 0.35);
  const x = e - ZONA_SIN_BASTONES, bastones = x <= 0 ? 0 : Math.min(1, (1 - Math.exp(-x / 1.1)) / (1 - Math.exp(-(4 - ZONA_SIN_BASTONES) / 1.1))) * Math.exp(-Math.max(0, e - 4) / 12);
  return { conos, bastones };
}
// Composición del mosaico para la vista microscópica (cualitativa): fracción de conos y, dentro de ellos, rojo/verde/azul.
// Azules ≈7 % de los conos y ausentes en el centro de la fóvea (Curcio et al. 1991); rojo y verde se reparten a partes iguales
// porque su proporción varía mucho entre personas. Vocabulario de los apuntes: conos rojo, verde y azul.
export function mosaico(e) {
  const d = densidad(e), wc = d.conos, wb = d.bastones * (e > 1 ? 1 : e), fraccionConos = wc / (wc + 3 * wb || 1);
  const azul = Math.abs(e) < 0.05 ? 0 : 0.07;
  return { fraccionConos: Math.min(1, fraccionConos), conos: { rojo: (1 - azul) / 2, verde: (1 - azul) / 2, azul } };
}
// Mapa de actividad de la retina para una luminancia L (cd/m²): para cada excentricidad (mm desde la fóvea), la actividad
// de conos y bastones = densidad (forma de Curcio et al. 1990) × peso del régimen de visión (vision(L)). Cualitativo, sin cifras
// en la interfaz. resumen.zonaActiva (si una zona duplica a la otra) compara el centro (≤ 0,5 mm) con la periferia (3-8 mm); centroApagado si el centro casi
// no responde (de noche: solo hay conos en la fóvea y los conos no trabajan).
export const ZONAS_MAPA = Object.freeze({ centro: 0.5, periferia: [3, 8] });
export function mapaActividad(L, eMax = 12, paso = 0.05) {
  num(L, 'L'); if (L <= 0) throw new RangeError('L > 0'); num(eMax, 'eMax'); num(paso, 'paso');
  const v = vision(L), muestras = [];
  for (let i = 0, n = Math.round(eMax / paso); i <= n; i++) {
    const e = i * paso, d = densidad(e), conos = d.conos * v.pesoConos, bastones = d.bastones * v.pesoBastones;
    muestras.push({ e, conos, bastones, total: Math.min(1, conos + bastones) });
  }
  const media = (a, b) => { const m = muestras.filter(x => x.e >= a && x.e <= b); return m.reduce((s, x) => s + x.total, 0) / m.length };
  const centro = media(0, ZONAS_MAPA.centro), periferia = media(...ZONAS_MAPA.periferia);
  const zonaActiva = centro > 2 * periferia ? 'centro' : periferia > 2 * centro ? 'periferia' : 'ambas';
  return { muestras, resumen: { regimen: v.regimen, zonaActiva, centroApagado: centro < 0.1, centro, periferia } };
}
// Adaptación con sus dos partes (conos rápidos, bastones lentos), para dibujar la curva. Cualitativa, sin cifras en la interfaz.
export function adaptacionDetalle(t) {
  num(t, 't'); if (t < 0) throw new RangeError('t ≥ 0');
  return { conos: 0.3 * (1 - Math.exp(-t / 60)), bastones: 0.7 * (1 - Math.exp(-Math.max(0, t - 300) / 600)) };
}

// ---------- enfoque e imagen ----------
// Dónde se forma la imagen de un objeto respecto a la retina. 'sobre' si la mancha es ≤ TOLERANCIA_ENFOQUE (mm).
export const TOLERANCIA_ENFOQUE = 0.02;
export function enfoque(d, A = 0, diametroPupila = 4) {
  const zFoco = zImagen(d, A), mancha = desenfoque(d, A, diametroPupila), dz = zFoco - ESQUEMA.axial;
  return { zFoco, dz, mancha, posicion: mancha <= TOLERANCIA_ENFOQUE ? 'sobre' : dz > 0 ? 'detras' : 'delante' };
}
// Imagen en la retina de un objeto de altura h (mm) a distancia d (mm): altura con signo (negativa = invertida), paraxial.
export function imagenRetina(h, d, A = 0) {
  num(h, 'h'); num(d, 'd'); if (d <= 0) throw new RangeError('d > 0');
  // Rayo desde la punta del objeto que pasa por el vértice de la córnea, seguido paraxialmente hasta la retina.
  let y = 0, u = -h / d, n = 1, zPrev = 0, primera = true;
  for (const s of superficies(A)) { if (!primera) y += u * (s.z - zPrev); primera = false; u = (n * u - y * (s.n - n) / s.R) / s.n; n = s.n; zPrev = s.z }
  const altura = y + u * (ESQUEMA.axial - zPrev);
  return { altura, invertida: altura * h < 0, aumento: altura / h };
}

// ---------- piezas (perfiles y posiciones en mm) ----------
// Estructura uniforme: { id, nombre, tipo, cerrado, posicion:[x,y,z], eje:[x,y,z], perfil?, puntos?, radio?, normal? }
//   tipo 'revolucion': perfil [[r,z]] alrededor de `eje` desde `posicion` (cerrado: el perfil es un contorno cerrado).
//   tipo 'fibras': puntos = [[[x,y,z], …], …] (cada fibra es una polilínea ya deformada).
//   tipo 'tubo': puntos = eje del tubo [[x,y,z], …] y radio.
//   tipo 'marca' / 'abertura': centro en posicion, normal y radio (fóvea, papila, pupila).
const arco = (zc, R, r0, r1, delante, n = 32) => { const out = []; for (let i = 0; i <= n; i++) { const r = r0 + (r1 - r0) * i / n; out.push([r, zEsfera(zc, R, r, delante)]) } return out };
const arcoAng = (zc, R, a0, a1, n = 64) => { const out = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; out.push([R * Math.sin(a), zc + R * Math.cos(a)]) } return out };
// Radio ecuatorial del cristalino: 4,5 mm relajado → 4,3 mm acomodado (visual, por confirmar).
export const radioCristalino = A => lerp(4.5, 4.3, clamp(A, 0, 1));
function perfilCristalino(A) {
  const o = estadoOptico(A), re = radioCristalino(A), ant = arco(o.zCristA + o.cristA, o.cristA, 0, re, true), post = arco(o.zCristP + o.cristP, Math.abs(o.cristP), re, 0, false);
  return { perfil: [...ant, ...post], ecuador: [re, (ant.at(-1)[1] + post[0][1]) / 2], borde: post[0][1] - ant.at(-1)[1] };
}
const zCristalinoEn = (A, r) => { const o = estadoOptico(A); return zEsfera(o.zCristA + o.cristA, o.cristA, Math.min(r, radioCristalino(A)), true) };
// Iris: anillo algo cónico. Raíz fija en la pared (z = 3,6) y borde pupilar apoyado sobre el cristalino (0,05 mm delante).
export const IRIS = Object.freeze({ zRaiz: 3.6, holgura: 0.05, grosor: 0.4 });
export function pupila3D(A = 0, diametro = 4) {
  num(diametro, 'Ø'); const r = clamp(diametro / 2, 0.5, 4.2); return { z: zCristalinoEn(A, r) - IRIS.holgura, radio: r };
}
// Músculo ciliar: anillo pegado a la pared interior; su borde interior r_c baja al contraerse (6,4 → 5,8 mm; visual).
export const CILIAR = Object.freeze({ z: 5.5, semialto: 1.3, rInterior: [6.4, 5.8] });
export const rCiliar = A => lerp(CILIAR.rInterior[0], CILIAR.rInterior[1], clamp(A, 0, 1));
// Fibras zonulares: longitud en reposo = distancia en el ojo relajado; con A > 0 sobra longitud y se comban.
export const FIBRAS = Object.freeze({ n: 72, muestras: 16 });
function flechaPara(cuerda, largo) {   // flecha h de un arco senoidal de cuerda c y longitud largo (bisección)
  if (largo <= cuerda) return 0; const L = h => { let s = 0, pv = [0, 0]; for (let i = 1; i <= 64; i++) { const x = cuerda * i / 64, y = h * Math.sin(Math.PI * i / 64); s += Math.hypot(x - pv[0], y - pv[1]); pv = [x, y] } return s };
  let lo = 0, hi = largo; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (L(m) < largo) lo = m; else hi = m } return (lo + hi) / 2;
}
export function piezas(A = 0, diametroPupila = 4) {
  num(A, 'A'); A = clamp(A, 0, 1); const G = GLOBO, s = ESQUEMA.relajado, o = estadoOptico(A);
  const P = (id, nombre, tipo, extra) => ({ id, nombre, tipo, cerrado: false, posicion: [0, 0, 0], eje: [0, 0, 1], ...extra });
  // Córnea: arco exterior → cara del limbo → arco interior. Comparte exactamente la cara del limbo con la esclerótica.
  const cornea = [...arco(s.corneaA, s.corneaA, 0, G.limboExt[0], true), ...arco(s.eCornea + s.corneaP, s.corneaP, G.limboInt[0], 0, true)];
  // Esclerótica: desde la cara del limbo hasta el hueco del nervio óptico (ángulo del nervio respecto al polo posterior).
  const aExt = Math.asin(G.limboExt[0] / G.escleraExt), aInt = Math.asin(G.limboInt[0] / G.escleraInt), aExtL = Math.PI - aExt, aIntL = Math.PI - aInt;
  const escleraPerfil = [...arcoAng(G.centro, G.escleraExt, aExtL, 0), ...arcoAng(G.centro, G.escleraInt, 0, aIntL)];
  // Retina: casquete del polo posterior hasta φ_max (por confirmar), entre la esfera interior y la pared.
  const phiMax = RETINA.phiMax * Math.PI / 180, retina = [...arcoAng(G.centro, G.retinaR, 0, phiMax), ...arcoAng(G.centro, G.escleraInt, phiMax, 0)];
  const crist = perfilCristalino(A);
  // Humor vítreo: del cristalino posterior a la retina, cerrado por delante en el borde de la retina.
  const borde = [G.retinaR * Math.sin(phiMax), G.centro + G.retinaR * Math.cos(phiMax)];
  const postCrist = arco(o.zCristP + o.cristP, Math.abs(o.cristP), 0, radioCristalino(A), false);
  const vitreo = [...postCrist, [rCiliar(A), CILIAR.z + CILIAR.semialto], borde, ...arcoAng(G.centro, G.retinaR, phiMax, 0)];
  // Iris (cónico): borde pupilar sobre el cristalino, raíz en la pared.
  const pu = pupila3D(A, diametroPupila), rRaiz = radioParedInterior(IRIS.zRaiz) - 0.02;
  const zFr = IRIS.zRaiz - IRIS.grosor, iris = [[pu.radio, pu.z], [rRaiz, IRIS.zRaiz], [radioParedInterior(zFr) - 0.02, zFr], [pu.radio, pu.z - IRIS.grosor * 0.6]];
  // Músculo ciliar: contorno cerrado entre r_c(A) y la pared.
  const rc = rCiliar(A), ciliar = [];
  for (let i = 0; i <= 24; i++) { const a = Math.PI * i / 24, z = CILIAR.z - CILIAR.semialto * Math.cos(a), rw = radioParedInterior(z) - 0.01; ciliar.push([rw - (rw - rc) * Math.sin(a), z]) }
  for (let i = 23; i >= 1; i--) { const z = CILIAR.z - CILIAR.semialto * Math.cos(Math.PI * i / 24); ciliar.push([radioParedInterior(z) - 0.01, z]) }
  // Fibras: dos haces (anterior y posterior) del borde del cristalino al borde interior del ciliar. Su longitud en reposo es la
  // del ojo relajado (tensas, rectas); con A > 0 sobra longitud y se comban (flecha calculada a partir de esa longitud).
  const haces = [], fibras = [];
  for (const lado of [-1, 1]) {
    const desde = B => { const e = perfilCristalino(B).ecuador; return [e[0] - 0.05, e[1] + lado * 0.3] }, hasta = B => [rCiliar(B), CILIAR.z + lado * 0.4];
    const a0 = desde(0), b0 = hasta(0), largo = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]), ini = desde(A), fin = hasta(A);
    const cuerda = Math.hypot(fin[0] - ini[0], fin[1] - ini[1]), h = flechaPara(cuerda, largo), nr = -(fin[1] - ini[1]) / cuerda * lado, nz = (fin[0] - ini[0]) / cuerda * lado;
    haces.push({ lado: lado < 0 ? 'anterior' : 'posterior', largo, cuerda, flecha: h });
    for (let k = 0; k < FIBRAS.n; k++) {
      const th = 2 * Math.PI * (k + (lado > 0 ? 0.5 : 0)) / FIBRAS.n, c = Math.cos(th), sn = Math.sin(th), linea = [];
      for (let i = 0; i <= FIBRAS.muestras; i++) { const t = i / FIBRAS.muestras, b = h * Math.sin(Math.PI * t), r = ini[0] + (fin[0] - ini[0]) * t + nr * b, z = ini[1] + (fin[1] - ini[1]) * t + nz * b; linea.push([r * c, r * sn, z]) }
      fibras.push(linea);
    }
  }
  const h = Math.max(...haces.map(x => x.flecha));
  // Fóvea y nervio óptico.
  const fovea = { centro: [0, 0, ESQUEMA.axial], normal: [0, 0, -1], radio: FOVEA.diametro / 2 };
  const ang = NERVIO.distanciaFovea / G.retinaR, dir = [-Math.sin(ang), 0, Math.cos(ang)];   // hacia el lado nasal (−X)
  const papila = { centro: [G.retinaR * dir[0], 0, G.centro + G.retinaR * dir[2]], normal: dir.map(v => -v), radio: NERVIO.papila / 2 };
  const salida = [G.escleraExt * dir[0], 0, G.centro + G.escleraExt * dir[2]], ejeNervio = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8 * NERVIO.largo; ejeNervio.push([salida[0] + dir[0] * t, 0, salida[2] + dir[2] * t]) }
  ejeNervio.unshift(papila.centro);
  return {
    cornea: P('cornea', 'Córnea', 'revolucion', { cerrado: true, perfil: cornea }),
    esclerotica: P('esclerotica', 'Esclerótica', 'revolucion', { cerrado: false, perfil: escleraPerfil, hueco: { centro: salida, radio: NERVIO.radio, normal: dir } }),
    iris: P('iris', 'Iris', 'revolucion', { cerrado: true, perfil: iris }),
    pupila: P('pupila', 'Pupila', 'abertura', { posicion: [0, 0, pu.z], normal: [0, 0, 1], radio: pu.radio }),
    cristalino: P('cristalino', 'Cristalino', 'revolucion', { cerrado: true, perfil: crist.perfil, ecuador: crist.ecuador }),
    musculoCiliar: P('musculoCiliar', 'Músculo ciliar', 'revolucion', { cerrado: true, perfil: ciliar, rInterior: rc }),
    fibrasZonulares: P('fibrasZonulares', 'Fibras zonulares', 'fibras', { puntos: fibras, haces, tension: 1 - A, flecha: h }),
    humorVitreo: P('humorVitreo', 'Humor vítreo', 'revolucion', { cerrado: true, perfil: vitreo }),
    retina: P('retina', 'Retina', 'revolucion', { cerrado: true, perfil: retina, hueco: { centro: papila.centro, radio: papila.radio, normal: papila.normal } }),
    fovea: P('fovea', 'Fóvea', 'marca', { posicion: fovea.centro, normal: fovea.normal, radio: fovea.radio }),
    nervioOptico: P('nervioOptico', 'Nervio óptico', 'tubo', { puntos: ejeNervio, radio: NERVIO.radio, papila }),
  };
}
export const RETINA = Object.freeze({ phiMax: 123 });                                  // hasta z ≈ 7 mm, junto al ciliar (ora serrata); visual
export const FOVEA = Object.freeze({ diametro: 1.5 });                                // Webvision: 1,2–1,5 mm
export const NERVIO = Object.freeze({ distanciaFovea: 4, papila: 1.8, radio: 1.6, largo: 8 }); // papila a 3-4 mm nasal (Wikipedia); radio y largo visuales
