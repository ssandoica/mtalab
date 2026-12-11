// MTA LAB · 2.2 · Plató 3D · escena three.js (solo dibuja).
// Los números (intensidades, perfiles, palas) salen de fisica.js para que render y fotómetro cuadren:
// cada luminaria es una SpotLight con intensidad en candelas y una textura proyectada (map)
// calculada con fisica.intensidad(), que ya incluye perfil, palas, cuchillas y snoot.
// Sombras: VSM con desenfoque según el tamaño aparente de la fuente (aproximación documentada).
import * as T from '../comun3d/vendor/three-mtalab.js';
import * as F from './fisica.js';
import { DISPOSICIONES, montarDisposicion } from './personas.js';
import { materiales, malla, estudio, peana, pieTripode, cuerpo, horquilla, crearPalas, orientarPalas, bastidorDifusor, panelRebote, materialHaz, PAPEL } from './atrezo.js';

export { T };
const rad = d => d * Math.PI / 180;
const BASE = new URL('./modelos/', import.meta.url).href;

// Calibración de la cámara virtual (didáctica): ISO 100, 1/50 s, constante incidente C = 250.
// Con el diafragma de cámara a f/N, un gris del 18 % bien expuesto recibe E = N²·C/(t·ISO) lux.
export const CAMARA = { iso: 100, t: 1 / 50, C: 250 };
export function luxCorrecto(N) { return N * N * CAMARA.C / (CAMARA.t * CAMARA.iso) }
export function numeroF(E) { return Math.sqrt(E * CAMARA.t * CAMARA.iso / CAMARA.C) }
function exposicionRender(N) { return Math.PI / luxCorrecto(N) } // un gris 18 % iluminado con E correcto sale a 0,18

// ---------- modelos (CC0, ver modelos/CREDITOS.md) ----------
// altura: tamaño al que se escala el modelo (m). cara: altura relativa (0-1) de la cara dentro del modelo.
export const MODELOS = {
  marble_bust_01: { nombre: 'Busto romano', archivo: 'marble_bust_01/marble_bust_01_1k.gltf', altura: 0.52, cara: 0.66, giro: -12 },
  lion_head: { nombre: 'León', archivo: 'lion_head/lion_head_1k.gltf', altura: 0.46, cara: 0.55, giro: 0 },
  mothman: { nombre: 'Mothman', archivo: 'mothman/mothman.glb', altura: 0.75, cara: 0.80, giro: 0 },
  mammoth: { nombre: 'Mamut', archivo: 'mammoth/mammoth.glb', altura: 0.6, cara: 0.62, giro: 0, rostro: { alto: 0.56, encuadre: 0.75 } }, // la cabeza con trompa y colmillos ocupa más que una cara
  velociraptor: { nombre: 'Velociraptor', archivo: 'velociraptor/velociraptor.glb', altura: 0.75, cara: 0.85, giro: -60 }
};
// Colores de papel de fondo. Solo cambian el aspecto: el fotómetro no cuenta la luz que rebota en el fondo.
export const FONDOS = { blanco: { nombre: 'Blanco', color: '#d6d7d9' }, gris: { nombre: 'Gris medio', color: '#7b7c7f' }, negro: { nombre: 'Negro', color: '#1c1c1e' }, verde: { nombre: 'Croma verde', color: '#2f9a4c' }, azul: { nombre: 'Croma azul', color: '#2a55b0' }, rojo: { nombre: 'Rojo', color: '#a8262b' } };
export const MATERIALES = { original: 'Original', escayola: 'Blanco mate (escayola)', gris: 'Gris neutro mate' };
// Disposiciones de personas como sujetos más (sin peana). Clave 'p:<disposición>'.
for (const [k, d] of Object.entries(DISPOSICIONES)) MODELOS['p:' + k] = { nombre: 'Personas · ' + d.nombre, personas: k };
const ALTURA_PEANA = 1.1; // la base de cada modelo se apoya aquí; la cara queda hacia 1,4-1,6 m

// ---------- atrezo (aspecto) ----------
// Estudio, soportes, cuerpos de luminaria, palas y accesorios viven en atrezo.js. Aquí solo se colocan.
// ---------- textura de perfil (map) calculada con la física ----------
// Se muestrea fisica.intensidadEfectiva() a la distancia del sujeto: así el render incluye palas (también las
// del panel), cuchillas, snoot, difusor y el tamaño real del panel, igual que el fotómetro.
// Ángulo (grados) más allá del cual la luminaria ya no da luz apreciable (< 1 % del pico; a la vista no se nota).
function alcanceAngular(f, D) {
  const g = { ...f, pos: [0, 0, 0], apunta: [0, 0, 1], nivel: 100 }, { r, u } = F.marco(g); let pico = 0, alcance = 0;
  const muestras = [];
  for (let t = 0; t <= 88; t += 1) for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, s = Math.sin(rad(t)), c = Math.cos(rad(t));
    const d = [r[0] * s * Math.cos(a) + u[0] * s * Math.sin(a), r[1] * s * Math.cos(a) + u[1] * s * Math.sin(a), c]; const I = F.intensidadEfectiva(g, d, D); muestras.push([t, I]); if (I > pico) pico = I }
  for (const [t, I] of muestras) if (I > pico * 0.01) alcance = Math.max(alcance, t);
  return alcance;
}
// Resolución de las texturas de proyección del recorte con gobo, cuchillas o iris. En pantallas pequeñas basta 1024.
const RES_VENTANA = typeof matchMedia === 'function' && matchMedia('(max-width: 700px)').matches ? 1024 : 2048;
let anisotropia = 1;
function mapaPerfil(f, angulo, D, rapido = false) {
  const cat = F.FOCOS[f.tipo], g = Object.freeze({ ...f, pos: [0, 0, 0], apunta: [0, 0, 1], nivel: 100 });
  const tn = Math.tan(angulo), { r, u } = F.marco(g);
  const ventana = !!cat.cuchillas && (f.gobo || f.cuchillas || f.iris > 0) && !(f.modificador?.tipo === 'seda');
  if (ventana) return mapaVentana(g, tn, r, u, D, rapido);
  const n = cat.extensa || f.modificador?.tipo === 'seda' ? 48 : cat.cuchillas && !rapido ? 256 : 96, data = new Uint8Array(n * n * 4), vals = new Float32Array(n * n); let max = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n * 2 - 1) * tn, y = ((j + 0.5) / n * 2 - 1) * tn;
    const d = F.vec.norm([r[0] * x + u[0] * y, r[1] * x + u[1] * y, 1]);
    const I = F.intensidadEfectiva(g, d, D); vals[j * n + i] = I; if (I > max) max = I;
  }
  for (let k = 0; k < n * n; k++) { const c = max > 0 ? Math.round(255 * vals[k] / max) : 0; data[4 * k] = data[4 * k + 1] = data[4 * k + 2] = c; data[4 * k + 3] = 255 }
  const tex = new T.DataTexture(data, n, n); tex.colorSpace = T.NoColorSpace; tex.magFilter = T.LinearFilter; tex.minFilter = T.LinearFilter; tex.needsUpdate = true;
  return { tex, max }; // max en candelas al 100 % del dimmer
}
// Recorte con gobo, cuchillas o iris: la intensidad sin la ventana varía despacio y se calcula en una rejilla de 128;
// la máscara de la ventana (F.mascaraTan, la misma que usa la fotometría) se evalúa a resolución alta. Producto de ambas.
// Antialiasing: el borde nunca baja de ~1,5 texels (wMin) y la textura lleva mipmaps y filtrado anisótropo para
// que no escalone en el fondo ni parpadee al verla en escorzo.
function mapaVentana(g, tn, r, u, D, rapido) {
  const nb = 128, base = new Float32Array(nb * nb), g0 = Object.freeze({ ...g, gobo: null, cuchillas: null, iris: 0 });
  for (let j = 0; j < nb; j++) for (let i = 0; i < nb; i++) {
    const x = (i / (nb - 1) * 2 - 1) * tn, y = (j / (nb - 1) * 2 - 1) * tn;
    base[j * nb + i] = F.intensidadEfectiva(g0, F.vec.norm([r[0] * x + u[0] * y, r[1] * x + u[1] * y, 1]), D);
  }
  const n = rapido ? 256 : RES_VENTANA, tf = Math.tan(F.perfil(g).fieldDeg / 2 * Math.PI / 180);
  const mascara = F.mascaraTan(g, 0.75 * (2 * tn / n) / tf), vals = new Float32Array(n * n), data = new Uint8Array(n * n * 4); let max = 0;
  for (let j = 0; j < n; j++) {
    const y = ((j + 0.5) / n * 2 - 1) * tn, fj = (y / tn + 1) / 2 * (nb - 1), j0 = Math.min(nb - 2, Math.floor(fj)), tj = fj - j0;
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n * 2 - 1) * tn, fi = (x / tn + 1) / 2 * (nb - 1), i0 = Math.min(nb - 2, Math.floor(fi)), ti = fi - i0, k0 = j0 * nb + i0;
      const b = (base[k0] * (1 - ti) + base[k0 + 1] * ti) * (1 - tj) + (base[k0 + nb] * (1 - ti) + base[k0 + nb + 1] * ti) * tj;
      const I = b > 0 ? b * mascara(x, y) : 0; vals[j * n + i] = I; if (I > max) max = I;
    }
  }
  for (let k = 0; k < n * n; k++) { const c = max > 0 ? Math.round(255 * vals[k] / max) : 0; data[4 * k] = data[4 * k + 1] = data[4 * k + 2] = c; data[4 * k + 3] = 255 }
  const tex = new T.DataTexture(data, n, n); tex.colorSpace = T.NoColorSpace; tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = anisotropia; tex.needsUpdate = true;
  return { tex, max };
}
function mapaCoseno() {
  const n = 32, data = new Uint8Array(n * n * 4), tn = Math.tan(rad(85));
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = ((i + .5) / n * 2 - 1) * tn, y = ((j + .5) / n * 2 - 1) * tn, c = Math.round(255 / Math.hypot(x, y, 1)), k = 4 * (j * n + i); data[k] = data[k + 1] = data[k + 2] = c; data[k + 3] = 255 }
  const t = new T.DataTexture(data, n, n); t.colorSpace = T.NoColorSpace; t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t;
}

// ---------- fuentes grandes: varias luces repartidas por la superficie emisora ----------
// Una SpotLight es un punto y da sombras de borde duro. Para un panel, un difusor o un rebote se reparte la luz en
// 4 luces con sombra situadas en la superficie: la penumbra sale de la geometría real, no de un desenfoque.
const UMBRAL_EXTENSA = 8; // grados de tamaño aparente a partir de los que se reparte
class Emisor {
  constructor(scene) { this.scene = scene; this.luces = [] }
  ajustar(n, mapa, mapSize) {
    while (this.luces.length < n) { const l = new T.SpotLight('#fff', 0, 0, rad(30), 0, 2); l.castShadow = true; l.shadow.mapSize.set(mapSize, mapSize); l.shadow.bias = -0.0015; l.shadow.normalBias = 0.02; l.shadow.camera.near = 0.3; l.shadow.camera.far = 14; this.scene.add(l, l.target); this.luces.push(l) }
    while (this.luces.length > n) { const l = this.luces.pop(); this.scene.remove(l, l.target); l.dispose() }
    for (const l of this.luces) l.map = mapa;
  }
  // centro, ejes r y u, tamaño (ancho, alto), dirección a, ángulo, intensidad total, color
  colocar({ centro, r, u, ancho, alto, a, angulo, I, color, radio }) {
    const k = this.luces.length, off = k === 4 ? [[-1, -1], [1, -1], [-1, 1], [1, 1]] : [[0, 0]];
    this.luces.forEach((l, i) => {
      const [sx, sy] = off[i], p = F.vec.add(F.vec.add(centro, F.vec.mul(r, sx * ancho * 0.28)), F.vec.mul(u, sy * alto * 0.28));
      l.position.set(...p); l.target.position.set(...F.vec.add(p, a)); l.target.updateMatrixWorld();
      l.angle = angulo; l.penumbra = 0; l.intensity = I / k; l.color.copy(color); l.shadow.radius = radio; l.shadow.blurSamples = 12;
    });
  }
  quitar() { for (const l of this.luces) { this.scene.remove(l, l.target); l.dispose() } this.luces = [] }
}

// ---------- una luminaria ----------
class Luminaria {
  constructor(v, f) {
    this.v = v; this.id = f.id; this.raiz = new T.Group(); v.scene.add(this.raiz); this.lentes = [];
    this.luz = new T.SpotLight('#ffffff', 0, 0, rad(30), 0, 2);
    this.luz.castShadow = true; this.luz.shadow.mapSize.set(1024, 1024); this.luz.shadow.bias = -0.0015; this.luz.shadow.normalBias = 0.02; this.luz.shadow.camera.near = 0.5; this.luz.shadow.camera.far = 14; // cerca del emisor para cubrir también rayos muy oblicuos
    v.scene.add(this.luz, this.luz.target); this.tipo = null; this.firma = ''; this.mapa = null; this.emisor = new Emisor(v.scene);
  }
  construir(tipo) {
    this.raiz.traverse(o => { if (o.isMesh) o.geometry.dispose() }); this.lentes.forEach(l => l.dispose()); this.raiz.clear(); this.lentes = []; this.tipo = tipo;
    this.pie = pieTripode(this.raiz, [0, 0, 0], 0);
    this.cuerpoG = new T.Group(); this.cuerpoG.add(cuerpo(tipo, this.lentes));
    this.palas = F.FOCOS[tipo].palas ? crearPalas(tipo) : null; if (this.palas) this.cuerpoG.add(this.palas.grupo);
    this.giro = new T.Group(); this.giro.add(horquilla(tipo), this.cuerpoG); this.raiz.add(this.giro);
    this.haz = new T.Mesh(new T.ConeGeometry(1, 1, 48, 1, true).translate(0, -0.5, 0).rotateX(-Math.PI / 2), this.v.matHaz); this.raiz.add(this.haz);
    const b = bastidorDifusor(); this.difusor = b.g; this.difusorTela = b.tela; this.difusor.visible = false; this.raiz.add(this.difusor);
    this.pieDifusor = pieTripode(this.raiz, [0, 0, 0], 0); this.pieDifusor.g.visible = false;
    // Las piezas del propio foco no proyectan sombra: la luz sale de dentro de la carcasa y se taparía a sí misma.
    this.raiz.traverse(o => { if (o.isMesh) o.castShadow = false });
  }
  actualizar(f) {
    if (this.tipo !== f.tipo) this.construir(f.tipo);
    const on = f.encendida !== false && (f.nivel ?? 100) > 0, [x, y, z] = f.pos, a = F.vec.norm(F.vec.sub(f.apunta, f.pos));
    this.base = [x, z]; this.pie.g.position.set(x, 0, z); this.pie.ajustar(y - (F.FOCOS[f.tipo].extensa ? Math.max(.18,F.FOCOS[f.tipo].alto/2+.1) : 0.26));
    this.giro.position.set(x, y, z); this.giro.rotation.set(0, Math.atan2(a[0], a[2]), 0);
    this.cuerpoG.rotation.set(-Math.asin(Math.max(-1, Math.min(1, a[1]))), 0, 0);
    if (this.palas) orientarPalas(this.palas, f.palas);
    const p = F.perfil(f), D = Math.max(0.3, F.vec.len(F.vec.sub(this.v.centro, f.pos)));
    const mt = f.modificador?.tipo, angulo0 = F.FOCOS[f.tipo].angular || p.lambertiana || mt === 'seda' ? rad(85) : mt === 'gasa' ? Math.min(rad(80), rad(Math.max(60, p.fieldDeg))) : Math.min(rad(85), rad(Math.max(6, p.fieldDeg * 0.85)));
    // El cono que dibuja three.js no pasa del ángulo hasta donde la física da luz (más 2°).
    // Fuera de la cámara de sombras (puntos muy abiertos y cercanos a la boca) three.js ilumina sin máscara;
    // con el cono recortado ahí no llega luz. Así el límite cercano puede seguir en 0,5 m sin el aro del VSM.
    const angulo = Math.min(angulo0, rad(Math.max(6, alcanceAngular(f, D) + 2)));
    const firma = JSON.stringify([f.tipo, f.carro, f.lampara, f.enfoque, f.palas, f.cuchillas, f.gobo, f.goboGiro, f.iris, f.modificador, Math.round(D * 20)]);
    if (firma !== this.firma) {
      // El recorte necesita un mapa fino (bordes de cuchillas, iris y gobos) que tarda ~0,1 s: mientras se arrastra
      // un control se usa uno de 96 px y, cuando para, se afina. El pico (cd) sale igual en los dos.
      const fino = f.tipo === 'recorte', rapido = fino && this.firma && this.tipoMapa === f.tipo;
      this.mapa?.dispose(); const m = mapaPerfil(f, angulo, D, rapido); this.mapa = m.tex; this.pico = m.max; this.firma = firma; this.tipoMapa = f.tipo;
      clearTimeout(this.afinar);
      if (rapido) this.afinar = setTimeout(() => { if (this.firma !== firma || !this.mapa) return; const mf = mapaPerfil(f, angulo, D); this.mapa.dispose(); this.mapa = mf.tex; if (this.luz.map) this.luz.map = mf.tex; for (const l of this.emisor.luces) l.map = mf.tex; this.v.necesita = true }, 180);
    }
    this.luz.angle = angulo; this.luz.penumbra = 0;
    this.luz.position.set(x, y, z); this.luz.target.position.set(...f.apunta); this.luz.target.updateMatrixWorld();
    this.luz.intensity = on ? this.pico * (f.nivel ?? 100) / 100 : 0; // candelas (three.js r155+ usa unidades físicas)
    const c = F.colorLuz(f), g = this.v.ganancias; this.luz.color.setRGB(c[0] * g[0], c[1] * g[1], c[2] * g[2], T.LinearSRGBColorSpace);
    for (const l of this.lentes) l.emissive.setRGB(Math.min(1, c[0] * g[0] / 2), Math.min(1, c[1] * g[1] / 2), Math.min(1, c[2] * g[2] / 2), T.LinearSRGBColorSpace);
    const md = f.modificador, dif = md && F.DIFUSORES[md.tipo] && F.admite(f.tipo, md.tipo);
    this.difusor.visible = this.pieDifusor.g.visible = !!dif;
    if (dif) { const t = md.tam ?? 1, c = F.vec.add(f.pos, F.vec.mul(a, md.distancia ?? 0.6)); this.difusor.position.set(...c); this.difusor.lookAt(...f.pos); this.difusor.scale.set(t, t, 1); this.difusorTela.material.opacity = md.tipo === 'seda' ? 0.8 : 0.45; this.pieDifusor.g.position.set(c[0], 0, c[2]); this.pieDifusor.ajustar(c[1] - t / 2) }
    const tam = F.tamanoAparente(f, this.v.centro);
    this.luz.shadow.radius = Math.min(6, 1.5 + tam * 0.4); this.luz.shadow.blurSamples = 16;
    // Fuente grande (panel o difusor que dispersa mucho): la luz se reparte en 4 puntos de la superficie emisora
    const grande = F.FOCOS[f.tipo].extensa || (dif && F.DIFUSORES[md.tipo].dispersion >= 0.5);
    if (on && grande && tam > UMBRAL_EXTENSA && this.v.reservarMuestras()) {
      const { r, u } = F.marco(f), cat = F.FOCOS[f.tipo];
      const centro = dif && !cat.extensa ? F.vec.add(f.pos, F.vec.mul(a, md.distancia ?? 0.6)) : f.pos;
      const [w, h] = cat.extensa ? [cat.ancho, cat.alto] : [md.tam ?? 1, md.tam ?? 1];
      this.emisor.ajustar(4, this.mapa, 512);
      this.emisor.colocar({ centro, r, u, ancho: w, alto: h, a, angulo, I: this.luz.intensity, color: this.luz.color, radio: 2 });
      this.luz.intensity = 0; this.luz.castShadow = false; this.luz.map = null;
    } else { this.emisor.ajustar(0); this.luz.castShadow = on && this.v.reservarSombra(); this.luz.map = on && this.v.reservarPerfil() ? this.mapa : null }
    this.brillo = on ? (f.nivel ?? 100) / 100 : 0;
    const d = Math.max(1, D * 1.05), ang = p.lambertiana ? 50 : (f.modificador?.tipo === 'snoot' ? Math.min(p.beamDeg / 2, 8) : p.beamDeg / 2), k = Math.tan(rad(ang)) * d; // el haz visible llega hasta el sujeto
    this.haz.visible = this.v.haces && on; this.haz.position.set(x, y, z); this.haz.lookAt(...f.apunta); this.haz.scale.set(k, k, d);
  }
  quitar() { clearTimeout(this.afinar); this.emisor.quitar(); this.raiz.traverse(o => { if (o.isMesh) o.geometry.dispose() }); this.lentes.forEach(l => l.dispose()); this.v.scene.remove(this.raiz, this.luz, this.luz.target); this.mapa?.dispose(); this.luz.dispose() }
}

// ---------- rebote: panel visible y fuente secundaria lambertiana (un solo rebote, como en fisica.js) ----------
class Rebote {
  constructor(v) {
    this.v = v; const p = panelRebote(); this.malla = p.g; this.panel = p; this.pie = pieTripode(null, [0, 0, 0], 0); v.scene.add(this.pie.g);
    this.mapa = mapaCoseno(); this.emisor = new Emisor(v.scene); v.scene.add(this.malla);
  }
  actualizar(rb, luminarias) {
    const on = rb && rb.activo !== false; this.malla.visible = this.pie.g.visible = on; if (!on) { this.emisor.ajustar(0); return }
    const R = F.REBOTES[rb.tipo], n = F.vec.norm(rb.normal);
    this.malla.position.set(...rb.pos); this.malla.lookAt(...F.vec.add(rb.pos, n)); this.malla.scale.set(rb.ancho, rb.alto, 1);
    this.panel.ponerTipo(rb.tipo); this.pie.g.position.set(rb.pos[0], 0, rb.pos[2]); this.pie.ajustar(rb.pos[1] - rb.alto / 2 * Math.abs(n[1] < 0.9 ? 1 : 0));
    let Ein = 0; const cin = [0, 0, 0];
    for (const f of luminarias) { const E = F.iluminanciaFoco(f, rb.pos, n), c = F.colorLuz(f); Ein += E; for (let i = 0; i < 3; i++) cin[i] += E * c[i] }
    if (Ein > 0) for (let i = 0; i < 3; i++) cin[i] /= Ein; else cin.fill(1); // el rebote devuelve el color de la luz que recibe, teñido por su superficie
    let r = F.vec.cross(n, [0, 1, 0]); r = F.vec.len(r) < 1e-6 ? [1, 0, 0] : F.vec.norm(r); const u = F.vec.cross(r, n);
    this.emisor.ajustar(this.v.reservarMuestras() ? 4 : 1, this.mapa, 512);
    const g = this.v.ganancias, col = new T.Color().setRGB(cin[0] * R.color[0] * g[0], cin[1] * R.color[1] * g[1], cin[2] * R.color[2] * g[2], T.LinearSRGBColorSpace);
    this.emisor.colocar({ centro: F.vec.add(rb.pos, F.vec.mul(n, 0.02)), r, u, ancho: rb.ancho, alto: rb.alto, a: n, angulo: rad(85), I: R.reflectancia * Ein * rb.ancho * rb.alto / Math.PI, color: col, radio: this.emisor.luces.length === 1 ? 5 : 2 }); // I0 = L·A con L = ρE/π
  }
  quitar() { this.emisor.quitar(); this.v.scene.remove(this.malla, this.pie.g); this.mapa.dispose() }
}

// ---------- sujeto: carga bajo demanda, escala, encuadre y puntos de medida ----------
class Sujeto {
  // pivote: grupo que gira el modelo sobre el eje vertical de la peana
  constructor(v) { this.v = v; this.grupo = new T.Group(); v.scene.add(this.grupo); this.pivote = new T.Group(); this.grupo.add(this.pivote); this.giro = 0; this.cache = new Map(); this.id = null; this.material = 'original'; this.neutros = {}; this.gen = 0; this.vivo = true }
  async cargar(id) {
    const cfg = MODELOS[id]; if (!cfg) throw new RangeError('Modelo desconocido: ' + id);
    const gen = ++this.gen; let entrada = this.cache.get(id);
    if (!entrada && cfg.personas) {
      const cont = new T.Group(), g = await montarDisposicion(cont, cfg.personas, [0, 0, 0], { separacion: this.separacion });
      if (gen !== this.gen || !this.vivo) { g.quitar(); return null }
      const mallas = []; cont.traverse(o => { if (o.isSkinnedMesh) { o.userData.original = o.material; mallas.push(o) } });
      entrada = { obj: cont, mallas, cfg, personas: g }; this.cache.set(id, entrada);
    }
    if (!entrada) {
      const gltf = await new T.GLTFLoader().loadAsync(BASE + cfg.archivo);
      if (gen !== this.gen || !this.vivo) { gltf.scene.traverse(o => { if (o.isMesh) { o.geometry.dispose(); for (const m of [o.material].flat()) { for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) m[k]?.dispose(); m.dispose() } } }); return null } // carga antigua: se descarta
      const obj = gltf.scene; obj.rotation.y = rad(cfg.giro);
      let box = new T.Box3().setFromObject(obj); const s = cfg.altura / box.getSize(new T.Vector3()).y; obj.scale.setScalar(s);
      box = new T.Box3().setFromObject(obj); const c = apoyo(obj, box);
      obj.position.set(-c.x, ALTURA_PEANA - box.min.y, -c.z);
      const mallas = []; obj.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.userData.original = o.material; mallas.push(o) } });
      entrada = { obj, mallas, cfg }; this.cache.set(id, entrada);
    }
    if (gen !== this.gen || !this.vivo) return null;
    if (this.id && this.id !== id) { const prev = this.cache.get(this.id); if (prev) this.pivote.remove(prev.obj); this.liberar(this.id) }
    this.id = id; this.pivote.add(entrada.obj); if (this.v.isla) this.v.isla.visible = !cfg.personas; this.ponerMaterial(this.material); this.calcularPuntos(); return entrada;
  }
  liberar(id) { // solo guardamos en memoria el modelo actual
    const e = this.cache.get(id); if (!e) return;
    if (e.personas) { for (const k of Object.keys(this.neutros)) if (e.mallas.some(m => k.endsWith('|' + m.uuid))) { this.neutros[k].dispose(); delete this.neutros[k] } e.personas.quitar(); this.cache.delete(id); return }
    for (const m of e.mallas) { m.geometry.dispose(); for (const mat of [m.userData.original].flat()) { for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) mat[k]?.dispose(); mat.dispose() } }
    for (const k of Object.keys(this.neutros)) if (e.mallas.some(m => k.endsWith('|' + m.uuid))) { this.neutros[k].dispose(); delete this.neutros[k] }
    this.cache.delete(id);
  }
  ponerMaterial(tipo) {
    this.material = tipo; const e = this.cache.get(this.id); if (!e) return;
    for (const m of e.mallas) {
      const orig = m.userData.original;
      if (tipo === 'original') { m.material = orig; continue }
      const color = tipo === 'escayola' ? '#e9e6df' : '#777777'; // gris ≈ 18 % de reflectancia en sRGB 0,47 aprox.
      const key = tipo + '|' + m.uuid;
      if (!this.neutros[key]) this.neutros[key] = new T.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0, normalMap: orig.normalMap || null });
      m.material = this.neutros[key];
    }
    this.v.necesita = true;
  }
  // Puntos de medida: se buscan sobre la superficie del modelo lanzando rayos hacia la cara.
  calcularPuntos() {
    this.grupo.updateMatrixWorld(true);
    if (this.cache.get(this.id)?.personas) return this.puntosPersonas(this.cache.get(this.id));
    const e = this.cache.get(this.id), box = new T.Box3().setFromObject(e.obj), size = box.getSize(new T.Vector3());
    // Centro = eje de la peana (no la caja del modelo): así girar el sujeto no mueve el punto al que apuntan las luces.
    const eje = this.pivote.getWorldPosition(new T.Vector3()), g = this.giro;
    const yc = box.min.y + size.y * e.cfg.cara, centro = new T.Vector3(eje.x, yc, eje.z);
    const ray = new T.Raycaster(), puntos = {};
    const tirar = (az, nombre) => {
      // Si el rayo no toca el modelo (cuellos finos, animales girados), se prueba algo más arriba o abajo.
      for (const dy of [0, 0.04, -0.04, 0.08, -0.08, 0.14, -0.14, 0.2, -0.2]) {
        const o = centro.clone(); o.y += dy * size.y;
        const dir = new T.Vector3(Math.sin(rad(az + g)), 0, Math.cos(rad(az + g)));
        ray.set(o.clone().addScaledVector(dir, 3), dir.clone().negate()); const hit = ray.intersectObject(e.obj, true)[0];
        if (!hit) continue;
        const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
        if (n.dot(dir) < 0) n.negate(); // normal hacia fuera, del lado desde el que se mira
        puntos[nombre] = { pos: hit.point.toArray(), normal: n.toArray() }; return;
      }
      // Último recurso: un punto en la caja del modelo con la normal hacia el observador
      const dir = [Math.sin(rad(az + g)), 0, Math.cos(rad(az + g))];
      puntos[nombre] = { pos: [centro.x + dir[0] * size.x / 2, centro.y, centro.z + dir[2] * size.z / 2], normal: dir };
    };
    tirar(0, 'sujeto'); tirar(-40, 'izquierda'); tirar(40, 'derecha');
    tirar(180,'posterior'); tirar(-90,'lateralIzq'); tirar(90,'lateralDer');
    // Receptor plano orientado hacia la fuente trasera o lateral, no según la inclinación local de la malla.
    for(const [id,az] of [['posterior',180],['lateralIzq',-90],['lateralDer',90]]) puntos[id].normal=[Math.sin(rad(az+g)),0,Math.cos(rad(az+g))];
    const arriba=new T.Vector3(0,1,0), origen=new T.Vector3(centro.x,box.max.y+1,centro.z);ray.set(origen,arriba.clone().negate());const altoHit=ray.intersectObject(e.obj,true)[0];
    puntos.superior={pos:altoHit?altoHit.point.toArray():[centro.x,box.max.y,centro.z],normal:[0,1,0]};
    if (puntos.sujeto) puntos.sujeto.normal = [0, 0, 1]; // fotómetro incidente mirando a cámara (aunque el sujeto esté girado)
    this.centro = centro.toArray(); this.puntos = puntos; this.personas = null; this.v.centro = this.centro;
    this.medio = box.getCenter(new T.Vector3());
    this.alto = size.y; this.ancho = size.x; this.caja = box.clone();
    this.cara = centro.clone();
    // La cabeza del velociraptor está desplazada del eje de apoyo. Estimar su centro con la banda superior de la geometría.
    let hocico=null; if(this.id==='velociraptor') { const cabeza=new T.Box3(), p=new T.Vector3(), limite=box.min.y+size.y*.86, banda=[]; e.obj.traverse(o=>{if(!o.isMesh)return;const a=o.geometry.attributes.position;if(!a)return;for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);if(p.y>=limite){cabeza.expandByPoint(p);banda.push(p.clone())}}});if(!cabeza.isEmpty()){this.cara=cabeza.getCenter(new T.Vector3()); let dm=0; for(const q of banda){const dd=Math.hypot(q.x-this.cara.x,q.z-this.cara.z); if(dd>dm){dm=dd;hocico=q}}} }
    this.caraEncuadre = this.id==='velociraptor' ? Math.max(.30,size.y*.55) : size.y*((e.cfg.rostro?.encuadre)||.45);
    // Rostro: centro de la cabeza y dirección hacia la que mira, con el giro aplicado. La cámara de Rostro se pone
    // delante de esa dirección, así se ve la cara aunque el sujeto esté girado.
    { const fw = new T.Vector3(Math.sin(rad(this.giro)), 0, Math.cos(rad(this.giro))); let objetivo, frente = fw.clone();
      // Velociraptor: la cabeza mira hacia la punta del hocico (el punto de la banda superior más alejado de su centro).
      if (this.id === 'velociraptor') { objetivo = this.cara.clone(); const h = hocico ? hocico.clone().sub(objetivo).setY(0) : new T.Vector3(); if (h.length() > 0.03) frente = h.normalize() }
      else { const P = new T.Vector3(...puntos.sujeto.pos); objetivo = P.addScaledVector(fw, -Math.min(0.12, size.y * 0.15)); if (e.cfg.rostro) objetivo.y = box.min.y + size.y * e.cfg.rostro.alto }
      this.rostro = { objetivo, frente: frente.toArray() } }
  }
  // Personas: un punto delante de cada cara (mirando hacia donde mira la persona). La persona más cercana al eje
  // hace de «sujeto» para el fotómetro, las relaciones y los retos; sus mejillas son los puntos izquierda/derecha.
  puntosPersonas(e) {
    const eje = this.pivote.getWorldPosition(new T.Vector3());
    const lista = e.personas.miembros.map((m, i) => ({ id: 'persona-' + i, nombre: m.nombre, punto: m.punto() }));
    let ci = 0, mejor = Infinity;
    lista.forEach((p, i) => { const d = Math.hypot(p.punto.pos[0] - eje.x, p.punto.pos[2] - eje.z); if (d < mejor) { mejor = d; ci = i } });
    const pc = lista[ci].punto, n = pc.normal, cabeza = [pc.pos[0] - n[0] * 0.11, pc.pos[1] - 0.03, pc.pos[2] - n[2] * 0.11];
    const mejilla = grados => { const a = rad(grados), d = [n[0] * Math.cos(a) + n[2] * Math.sin(a), 0, -n[0] * Math.sin(a) + n[2] * Math.cos(a)];
      return { pos: [cabeza[0] + d[0] * 0.085, cabeza[1], cabeza[2] + d[2] * 0.085], normal: d } };
    const puntos = { sujeto: { pos: pc.pos.slice(), normal: [0, 0, 1] }, izquierda: mejilla(-40), derecha: mejilla(40), posterior:mejilla(180),lateralIzq:mejilla(-90),lateralDer:mejilla(90),superior:{pos:[cabeza[0],pc.pos[1]+.12,cabeza[2]],normal:[0,1,0]} };
    for (const p of lista) puntos[p.id] = p.punto;
    const yc = lista.reduce((a, p) => a + p.punto.pos[1], 0) / lista.length;
    const box = new T.Box3().setFromObject(e.obj, true), size = box.getSize(new T.Vector3());
    this.centro = [eje.x, yc, eje.z]; this.puntos = puntos; this.personas = lista; this.v.centro = this.centro;
    this.medio = box.getCenter(new T.Vector3()); this.alto = size.y; this.ancho = size.x; this.caja = box.clone(); this.caraEncuadre=.5;
    this.cara = new T.Vector3(...pc.pos);
    this.rostro = { objetivo: new T.Vector3(pc.pos[0] - n[0] * 0.09, pc.pos[1], pc.pos[2] - n[2] * 0.09), frente: [n[0], 0, n[2]] };
  }
  // Separación del grupo (factor sobre las distancias de la disposición).
  separar(f) {
    this.separacion = f; const e = this.cache.get(this.id);
    if (e?.personas) { e.personas.separar(f); this.calcularPuntos(); this.v.necesita = true }
  }
  // Gira el modelo sobre el eje vertical de la peana (grados, 0 = orientación original). Las luces no se mueven.
  girar(grados) {
    this.giro = +grados || 0; this.pivote.rotation.y = rad(this.giro);
    if (this.id && this.cache.get(this.id)) this.calcularPuntos();
    this.v.necesita = true;
  }
}

// Punto de apoyo del modelo: centro de los vértices más bajos (patas, base del busto), no el de la caja entera.
// Así un animal con cola o cuello largo queda con las patas en el centro de la peana.
function apoyo(obj, box) {
  const lim = box.min.y + (box.max.y - box.min.y) * 0.03, v = new T.Vector3(), suma = new T.Vector3(); let n = 0;
  obj.updateMatrixWorld(true);
  obj.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position; const paso = Math.max(1, Math.floor(p.count / 20000));
    for (let i = 0; i < p.count; i += paso) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (v.y <= lim) { suma.add(v); n++ } } });
  return n ? suma.divideScalar(n) : box.getCenter(new T.Vector3());
}

// ---------- visor ----------
export function crearPlato(host) {
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: !!window.__capturas }); anisotropia = Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 1);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.VSMShadowMap;
  renderer.toneMapping = T.NeutralToneMapping; renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.domElement.className = 'pl-canvas'; host.appendChild(renderer.domElement);
  const scene = new T.Scene(); scene.background = new T.Color('#0f1113');
  const camera = new T.PerspectiveCamera(40, 1, 0.05, 60);
  const controls = new T.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.maxPolarAngle = Math.PI / 2 - 0.02; controls.minDistance = 0.6; controls.maxDistance = 10;
  const isla = peana(ALTURA_PEANA); scene.add(estudio(), isla); scene.fog = new T.Fog('#0f1113', 9, 18);
  const ambiente = new T.AmbientLight('#ffffff', 0); scene.add(ambiente);
  // Luz de trabajo: solo en la vista del plató, para ver el equipo. No cuenta en el fotómetro ni en la vista de cámara.
  const trabajo = new T.HemisphereLight('#d8dde3', '#2a2b2d', 0); scene.add(trabajo);
  const techo = new T.DirectionalLight('#e8ecf2', 0); techo.position.set(2, 6, 4); scene.add(techo); // luz de trabajo cenital, solo vista del plató
  const perfilado = new T.DirectionalLight('#cfd8e6', 0); perfilado.position.set(-4, 3.5, -4); scene.add(perfilado); // recorta el equipo negro contra el fondo oscuro
  // Marca discreta en el suelo bajo la luminaria seleccionada (solo vista del plató)
  const marca = new T.Mesh(new T.RingGeometry(0.3, 0.33, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ff8a2a', transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false })); marca.position.y = 0.006; marca.renderOrder = 2; scene.add(marca);
  const v = { renderer, scene, camera, controls, luminarias: new Map(), vista: 'plato', haces: false, necesita: true, diafragma: 4, ev: 0, centro: F.SUJETO.centro.slice(), ganancias: [1, 1, 1] };
  // Balance de blancos de la cámara: ganancias por canal (verde = 1) para que una fuente a esa temperatura salga neutra.
  v.fondo = k => { const c = FONDOS[k]?.color || (/^#[0-9a-f]{6}$/i.test(k) ? k : null); if (!c) return; const m = materiales().papel; m.color.set(c); v.necesita = true };
  v.girarSujeto = g => { v.sujeto.girar(g); if(v.vista!=='plato')v.ponerVista(v.vista); };
  v.moverSujeto = (x, z) => {
    const s = v.sujeto, dx = x - s.grupo.position.x, dz = z - s.grupo.position.z; if (!dx && !dz) return;
    s.grupo.position.set(x, 0, z); isla.position.set(x, 0, z); s.grupo.updateMatrixWorld(true);
    const mv = p => { p[0] += dx; p[2] += dz };
    if (s.id && s.cache.get(s.id)) s.calcularPuntos();
    else if (s.centro) { mv(s.centro); for (const q of Object.values(s.puntos)) mv(q.pos); s.medio.x += dx; s.medio.z += dz; s.cara.x += dx; s.cara.z += dz }
    v.centro = s.centro || [F.SUJETO.centro[0] + x, F.SUJETO.centro[1], F.SUJETO.centro[2] + z]; if(v.vista!=='plato')v.ponerVista(v.vista); v.necesita = true;
  };
  // Marcador del punto donde mide el fotómetro: esfera pequeña y una varilla en la dirección del receptor.
  const marcador = new T.Group(), matM = new T.MeshBasicMaterial({ color: '#ff8a2a', toneMapped: false });
  marcador.add(new T.Mesh(new T.SphereGeometry(0.007, 16, 10), matM), new T.Mesh(new T.CylinderGeometry(0.0018, 0.0018, 0.04, 8).translate(0, 0.02, 0).rotateX(Math.PI / 2), matM));
  marcador.visible = false; scene.add(marcador);
  v.marcar = (pt) => { v.punto = pt; if (pt) { marcador.position.set(...pt.pos); marcador.lookAt(pt.pos[0] + pt.normal[0], pt.pos[1] + pt.normal[1], pt.pos[2] + pt.normal[2]) } v.necesita = true };
  // Qué foco hay bajo el puntero (coordenadas normalizadas de -1 a 1). Ignora el haz visible.
  const rayo = new T.Raycaster();
  v.focoEn = (x, y) => {
    rayo.setFromCamera(new T.Vector2(x, y), camera); let mejor = null, dmin = Infinity;
    for (const [id, L] of v.luminarias) {
      const objs = []; L.raiz.traverse(o => { if (o.isMesh && o !== L.haz && o.visible) objs.push(o) });
      const hit = rayo.intersectObjects(objs, false)[0]; if (hit && hit.distance < dmin) { dmin = hit.distance; mejor = id }
    }
    return mejor;
  };
  // Punto del plano horizontal a la altura dada bajo el puntero (para arrastrar focos sin cambiar su altura).
  const plano = new T.Plane(new T.Vector3(0, 1, 0), 0), corte = new T.Vector3();
  v.puntoPlano = (x, y, altura) => { rayo.setFromCamera(new T.Vector2(x, y), camera); plano.constant = -altura; return rayo.ray.intersectPlane(plano, corte) ? [corte.x, corte.z] : null };
  v.seleccionar = id => { v.seleccion = id; v.necesita = true };
  v.balance = K => { const w = F.rgbDeCCT(K); v.ganancias = [w[1] / w[0], 1, w[1] / w[2]] };
  v.matHaz = materialHaz(); v.isla = isla; v.sujeto = new Sujeto(v); v.sujeto.separacion = 1; v.rebote = new Rebote(v);
  v.ponerVista = (nombre) => {
    v.vista = nombre; const c = new T.Vector3(...v.centro), alto = v.sujeto.alto || 0.5;
    if (nombre === 'plato') { camera.fov = 40; camera.position.set(0.4, 4.1, 5.0); controls.target.set(-0.2, 0.95, -0.6) }
    else {
      const s=v.sujeto, t=nombre==='rostro'?(s.rostro?.objetivo.clone()||s.cara?.clone()||c):(s.medio?.clone()||c), aspect=Math.max(.1,camera.aspect);
      let distancia=3, pendiente;
      if(nombre==='rostro'){
        // La cámara se pone delante de la cara; si a 3 m se saldría del ciclorama, se acerca y abre el ángulo.
        const fr=s.rostro?s.rostro.frente:[0,0,1], lim=(p,d,a,b)=>d>1e-6?(b-p)/d:d<-1e-6?(a-p)/d:Infinity;
        distancia=Math.max(1,Math.min(3,lim(t.x,fr[0],-2,2),lim(t.z,fr[2],PAPEL.zPared+0.4,4)));
        pendiente=(s.caraEncuadre||alto*.45)*.5/Math.min(1,aspect)/distancia;}
      else if(s.caja){distancia=Math.max(3,s.caja.max.z-t.z+1); pendiente=0; for(const x of [s.caja.min.x,s.caja.max.x])for(const y of [s.caja.min.y,s.caja.max.y])for(const z of [s.caja.min.z,s.caja.max.z]){const d=t.z+distancia-z;pendiente=Math.max(pendiente,Math.abs(y-t.y)/d,Math.abs(x-t.x)/(d*aspect));} pendiente*=1.18;}
      else pendiente=Math.max(alto,(s.ancho||alto)/aspect)*.625/distancia;
      camera.fov=2*Math.atan(Math.max(.01,pendiente))*180/Math.PI; const fr=nombre==='rostro'&&s.rostro?s.rostro.frente:[0,0,1]; camera.position.set(t.x+fr[0]*distancia,t.y,t.z+fr[2]*distancia);controls.target.copy(t);
    }
    camera.updateProjectionMatrix(); controls.update(); controls.enabled = nombre === 'plato'; v.necesita = true;
  };
  v.ajustar = () => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; if(v.vista!=='plato')v.ponerVista(v.vista); else camera.updateProjectionMatrix(); v.necesita = true };
  // Cada SpotLight activa consume hasta dos samplers (perfil y sombra).
  // Reservamos ocho para los materiales glTF y otros mapas del shader.
  // En GPUs de 16 unidades, cuatro fuentes de luz caben sin perder texturas del sujeto.
  let muestrasExtra = 0, sombras = 0, perfiles = 0;
  v.reservarSombra = () => sombras-- > 0;
  v.reservarPerfil = () => perfiles-- > 0;
  v.reservarMuestras = () => { if (muestrasExtra < 3) return false; muestrasExtra -= 3; return true };
  v.actualizar = (estado) => {
    const activas = estado.luminarias.filter(f => f.encendida !== false && (f.nivel ?? 100) > 0).length + (estado.rebotes?.[0] && estado.rebotes[0].activo !== false ? 1 : 0);
    const presupuesto = Math.max(0, renderer.capabilities.maxTextures - 8);
    // Prioriza perfiles de las primeras fuentes y después sombras; las restantes siguen iluminando.
    perfiles = Math.min(activas, Math.floor(presupuesto / 2)); sombras = Math.min(activas, presupuesto - perfiles);
    muestrasExtra = Math.max(0, Math.floor(presupuesto / 2) - activas);
    const vivos = new Set();
    for (const f of estado.luminarias) { let L = v.luminarias.get(f.id); if (!L) { L = new Luminaria(v, f); v.luminarias.set(f.id, L) } L.actualizar(f); vivos.add(f.id) }
    for (const [id, L] of v.luminarias) if (!vivos.has(id)) { L.quitar(); v.luminarias.delete(id) }
    v.rebote.actualizar(estado.rebotes?.[0], estado.luminarias.filter(f => f.encendida !== false));
    ambiente.intensity = estado.ambiente || 0; // con unidades físicas, AmbientLight de intensidad E da la misma salida que E lux sobre un difusor
    v.necesita = true;
  };
  v.render = () => {
    const enCamara = v.vista !== 'plato', exp = exposicionRender(v.diafragma) * 2 ** v.ev;
    renderer.toneMappingExposure = exp;
    const lt = enCamara ? 0 : luxCorrecto(v.diafragma); trabajo.intensity = lt * 0.7; techo.intensity = lt * 0.45; perfilado.intensity = lt * 0.35;
    marcador.visible = !!v.punto && v.vista === 'plato' && !v.limpio;
    const Ls = v.luminarias.get(v.seleccion); marca.visible = !enCamara && !!Ls; if (Ls) marca.position.set(Ls.base[0], 0.006, Ls.base[1]);
    for (const L of v.luminarias.values()) { L.haz.visible = v.haces && !enCamara && L.brillo > 0; for (const l of L.lentes) l.emissiveIntensity = L.brillo * 0.9 / exp }
    renderer.render(scene, camera); v.necesita = false;
  };
  let raf = 0; const bucle = () => { raf = requestAnimationFrame(bucle); if (controls.enabled && controls.update()) v.necesita = true; if (v.necesita) v.render() };
  controls.addEventListener('change', () => { v.necesita = true });
  const ro = new ResizeObserver(() => v.ajustar()); ro.observe(host);
  v.arrancar = () => { v.ajustar(); v.ponerVista(v.vista); if (!raf) bucle() };
  v.parar = () => { cancelAnimationFrame(raf); raf = 0 };
  v.desmontar = () => {
    v.parar(); ro.disconnect(); controls.dispose(); v.sujeto.vivo = false; v.sujeto.gen++; v.rebote.quitar();
    for (const L of v.luminarias.values()) L.quitar();
    if (v.sujeto.id) v.sujeto.liberar(v.sujeto.id); Object.values(v.sujeto.neutros).forEach(m => m.dispose());
    scene.traverse(o => { if (o.isMesh) o.geometry.dispose() });
    renderer.dispose(); renderer.domElement.remove();
  };
  return v;
}
