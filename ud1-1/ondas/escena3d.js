// MTA LAB · 1.1 · Laboratorio 01 · visor 3D de la onda electromagnética (Claude).
// Dibuja lo que calcula fisica.js; no hace física propia. Ejes: x = propagación, y = vertical, z = horizontal.
import * as T from '../../ud2-2/comun3d/vendor/three-mtalab.js';
import * as O from './fisica.js';
import * as L from '../comun/luz.js';

const ESC_A = 0.95;           // unidades de escena por unidad de amplitud
const N_FLECHAS = 48;         // flechas por campo (cada 0,25 u, 12 por longitud de onda)
const N_CURVA = 260;          // puntos de las curvas envolventes
const COLOR_B = new T.Color('#a9dfff'); // contraste frío para distinguir B de la onda espectral E
const NEUTRO = new T.Color('#9aa4b8'); // onda no visible
const CENTRO = new T.Vector3(O.LARGO / 2, 0, 0);
const VISTAS = {
  perspectiva: { pos: [2.4, 4.1, 11.6], obj: [6.1, -0.05, 0] },
  lateral: { pos: [6, 0.3, 13.2], obj: [6, 0, 0] },
  cenital: { pos: [6, 13.2, 0.02], obj: [6, 0, 0] },
  frente: { pos: [O.LARGO + 3.6, 0.12, 0.02], obj: [0, 0, 0] },
};

// Flecha unitaria (a lo largo de +Y) como lista de triángulos: cilindro y cono de 10 lados.
function plantillaFlecha(rCuerpo = 0.022, rPunta = 0.075, hPunta = 0.2) {
  const pos = [], nor = [], seg = 10;
  const anillo = (y, r, k) => { const a = 2 * Math.PI * k / seg; return [Math.cos(a) * r, y, Math.sin(a) * r] };
  for (let k = 0; k < seg; k++) {
    const a0 = anillo(0, rCuerpo, k), a1 = anillo(0, rCuerpo, k + 1), b0 = anillo(1, rCuerpo, k), b1 = anillo(1, rCuerpo, k + 1);
    const n0 = [a0[0] / rCuerpo, 0, a0[2] / rCuerpo], n1 = [a1[0] / rCuerpo, 0, a1[2] / rCuerpo];
    pos.push(...a0, ...b0, ...a1, ...a1, ...b0, ...b1); nor.push(...n0, ...n0, ...n1, ...n1, ...n0, ...n1);
    const c0 = anillo(1, rPunta, k), c1 = anillo(1, rPunta, k + 1), tip = [0, 1 + hPunta, 0], s = rPunta / hPunta;
    const m0 = new T.Vector3(c0[0], s * rPunta, c0[2]).normalize(), m1 = new T.Vector3(c1[0], s * rPunta, c1[2]).normalize();
    pos.push(...c0, ...tip, ...c1); nor.push(m0.x, m0.y, m0.z, (m0.x + m1.x) / 2, m0.y, (m0.z + m1.z) / 2, m1.x, m1.y, m1.z);
    pos.push(...c0, ...c1, 0, 1, 0); nor.push(0, -1, 0, 0, -1, 0, 0, -1, 0);
  }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), hPunta };
}

// Conjunto de flechas en una sola geometría dinámica: cada fotograma se recolocan en la CPU (pocos miles de vértices).
function crearFlechas(material, n, plantilla) {
  const v = plantilla.pos.length / 3, geo = new T.BufferGeometry();
  const P = new Float32Array(n * v * 3), N = new Float32Array(n * v * 3);
  geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setAttribute('normal', new T.BufferAttribute(N, 3));
  const mesh = new T.Mesh(geo, material); mesh.frustumCulled = false;
  const q = new T.Quaternion(), arriba = new T.Vector3(0, 1, 0), dir = new T.Vector3(), p = new T.Vector3(), nn = new T.Vector3();
  // Coloca la flecha i en (x, 0, 0) apuntando a (0, vy, vz) con longitud |v| (sin punta si es muy corta).
  mesh.colocar = (i, x, vy, vz) => {
    const len = Math.hypot(vy, vz), o = i * v * 3;
    if (len < 1e-4) { P.fill(0, o, o + v * 3); for (let k = 0; k < v; k++) P[o + 3 * k] = x; return }
    dir.set(0, vy / len, vz / len); q.setFromUnitVectors(arriba, dir);
    const cuerpo = Math.max(0, len - plantilla.hPunta), esc = len < plantilla.hPunta * 1.2 ? len / (plantilla.hPunta * 1.2) : 1;
    for (let k = 0; k < v; k++) {
      const yy = plantilla.pos[3 * k + 1];
      p.set(plantilla.pos[3 * k] * esc, yy <= 1 ? yy * cuerpo : cuerpo + (yy - 1) * esc, plantilla.pos[3 * k + 2] * esc).applyQuaternion(q);
      P[o + 3 * k] = p.x + x; P[o + 3 * k + 1] = p.y; P[o + 3 * k + 2] = p.z;
      nn.set(plantilla.nor[3 * k], plantilla.nor[3 * k + 1], plantilla.nor[3 * k + 2]).applyQuaternion(q);
      N[o + 3 * k] = nn.x; N[o + 3 * k + 1] = nn.y; N[o + 3 * k + 2] = nn.z;
    }
  };
  mesh.listo = () => { geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true };
  return mesh;
}

// Tubo dinámico por una lista de puntos (curva envolvente de la punta de los vectores).
function crearTubo(material, n, r, lados = 6) {
  const geo = new T.BufferGeometry(), P = new Float32Array(n * lados * 3), idx = [];
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < lados; k++) { const a = i * lados + k, b = i * lados + (k + 1) % lados, c = a + lados, d = b + lados; idx.push(a, c, b, b, c, d) }
  geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setIndex(idx);
  const mesh = new T.Mesh(geo, material); mesh.frustumCulled = false;
  const t = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), ref = new T.Vector3(1, 0, 0);
  mesh.trazar = pts => { // pts: Float32Array n*3
    for (let i = 0; i < n; i++) {
      const i0 = Math.max(0, i - 1), i1 = Math.min(n - 1, i + 1);
      t.set(pts[3 * i1] - pts[3 * i0], pts[3 * i1 + 1] - pts[3 * i0 + 1], pts[3 * i1 + 2] - pts[3 * i0 + 2]).normalize();
      a.crossVectors(t, Math.abs(t.x) > 0.9 ? new T.Vector3(0, 1, 0) : ref).normalize(); b.crossVectors(t, a);
      for (let k = 0; k < lados; k++) {
        const g = 2 * Math.PI * k / lados, c = Math.cos(g) * r, s = Math.sin(g) * r, o = (i * lados + k) * 3;
        P[o] = pts[3 * i] + a.x * c + b.x * s; P[o + 1] = pts[3 * i + 1] + a.y * c + b.y * s; P[o + 2] = pts[3 * i + 2] + a.z * c + b.z * s;
      }
    }
    geo.attributes.position.needsUpdate = true;
  };
  return mesh;
}

// Halo suave en espacio de pantalla, sin bloom de pantalla completa ni geometría voluminosa.
// La línea física sigue siendo el tubo central; este halo es exclusivamente un tratamiento visual.
// Dos vértices por muestra, con normales 2D calculadas en el shader a partir de sus vecinas.
function crearHalo(n, color, radio, opacidad) {
  const geo = new T.BufferGeometry(), p = new Float32Array(n * 6), a = new Float32Array(n * 6), b = new Float32Array(n * 6);
  const lados = new Float32Array(n * 2), idx = [];
  for (let i = 0; i < n; i++) {
    lados[2 * i] = -1; lados[2 * i + 1] = 1;
    if (i < n - 1) { const j = 2 * i; idx.push(j, j + 2, j + 1, j + 1, j + 2, j + 3) }
  }
  geo.setAttribute('position', new T.BufferAttribute(p, 3));
  geo.setAttribute('anterior', new T.BufferAttribute(a, 3));
  geo.setAttribute('siguiente', new T.BufferAttribute(b, 3));
  geo.setAttribute('lado', new T.BufferAttribute(lados, 1)); geo.setIndex(idx);
  const mat = new T.ShaderMaterial({
    uniforms: { tono: { value: color.clone() }, resolucion: { value: new T.Vector2(600, 400) }, radio: { value: radio }, fuerza: { value: opacidad } },
    vertexShader: `
      attribute vec3 anterior; attribute vec3 siguiente; attribute float lado;
      uniform vec2 resolucion; uniform float radio; varying float vLado;
      void main() {
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        vec4 a = projectionMatrix * modelViewMatrix * vec4(anterior, 1.0);
        vec4 b = projectionMatrix * modelViewMatrix * vec4(siguiente, 1.0);
        vec2 d = (b.xy / max(abs(b.w), 0.001) - a.xy / max(abs(a.w), 0.001)) * resolucion;
        float m = length(d); vec2 perpendicular = m > 0.0001 ? vec2(-d.y, d.x) / m : vec2(0.0, 1.0);
        p.xy += perpendicular * lado * radio * 2.0 / resolucion * p.w;
        gl_Position = p; vLado = lado;
      }`,
    fragmentShader: `
      uniform vec3 tono; uniform float fuerza; varying float vLado;
      void main() {
        float x = abs(vLado);
        float alpha = fuerza * exp(-4.5 * x*x) * (1.0 - smoothstep(0.70, 1.0, x));
        gl_FragColor = vec4(tono, alpha);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false,
  });
  const mesh = new T.Mesh(geo, mat); mesh.frustumCulled = false;
  mesh.trazar = pts => {
    for (let i = 0; i < n; i++) {
      const k = 3 * i, antes = 3 * Math.max(0, i - 1), despues = 3 * Math.min(n - 1, i + 1);
      for (let j = 0; j < 2; j++) for (let c = 0; c < 3; c++) {
        const o = 6 * i + 3 * j + c; p[o] = pts[k + c]; a[o] = pts[antes + c]; b[o] = pts[despues + c];
      }
    }
    for (const attr of ['position', 'anterior', 'siguiente']) geo.attributes[attr].needsUpdate = true;
  };
  return mesh;
}

// Lámina luminosa entre el eje y la curva: degradado de negro (sin aporte, mezcla aditiva) a color en la punta.
function crearLamina(n) {
  const geo = new T.BufferGeometry(), P = new Float32Array(n * 2 * 3), C = new Float32Array(n * 2 * 3), idx = [];
  for (let i = 0; i < n - 1; i++) { const a = 2 * i; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3) }
  geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setAttribute('color', new T.BufferAttribute(C, 3)); geo.setIndex(idx);
  const mat = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
  const mesh = new T.Mesh(geo, mat); mesh.frustumCulled = false;
  mesh.trazar = (pts, color, fuerza) => {
    for (let i = 0; i < n; i++) {
      const o = 6 * i; P[o] = pts[3 * i]; P[o + 1] = 0; P[o + 2] = 0; P[o + 3] = pts[3 * i]; P[o + 4] = pts[3 * i + 1]; P[o + 5] = pts[3 * i + 2];
      const h = Math.min(1, Math.hypot(pts[3 * i + 1], pts[3 * i + 2]) / (ESC_A * 1.1)) * fuerza;
      C[o] = C[o + 1] = C[o + 2] = 0; C[o + 3] = color.r * h; C[o + 4] = color.g * h; C[o + 5] = color.b * h;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  };
  return mesh;
}

function etiqueta(texto, color = '#e9edf5', tam = 0.5) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), px = 64;
  g.font = `700 ${px}px Manrope, system-ui, sans-serif`; const w = Math.ceil(g.measureText(texto).width) + 24;
  c.width = w; c.height = px + 24; g.font = `700 ${px}px Manrope, system-ui, sans-serif`; g.textBaseline = 'middle';
  g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = 10; g.fillStyle = color; g.fillText(texto, 12, c.height / 2);
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
  const s = new T.Sprite(new T.SpriteMaterial({ map: tex, depthWrite: false, transparent: true }));
  s.scale.set(tam * c.width / c.height, tam, 1); s.renderOrder = 10; return s;
}

export function crearVisor(caja, { alMoverSonda } = {}) {
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = T.SRGBColorSpace; renderer.setClearColor('#070d16');
  const lienzo = renderer.domElement; lienzo.className = 'on-canvas'; lienzo.setAttribute('aria-label', 'Visor 3D de la onda electromagnética'); caja.append(lienzo);
  const scene = new T.Scene(); scene.fog = new T.Fog('#070d16', 17, 44);
  const camera = new T.PerspectiveCamera(42, 1, 0.1, 200);
  const controls = new T.OrbitControls(camera, lienzo); controls.enableDamping = true; controls.dampingFactor = 0.08; controls.minDistance = 4; controls.maxDistance = 40;
  scene.add(new T.HemisphereLight('#dfe8ff', '#101318', 0.9)); const sol = new T.DirectionalLight('#ffffff', 1.4); sol.position.set(-4, 9, 7); scene.add(sol);

  // Suelo de referencia y eje de propagación.
  { const fina = [], principal = [], y = -2.05;
    for (let x = -2; x <= O.LARGO + 2.001; x += 0.5) (x % 2 === 0 ? principal : fina).push(x, y, -4, x, y, 4);
    for (let z = -4; z <= 4.001; z += 0.5) (z % 2 === 0 ? principal : fina).push(-2, y, z, O.LARGO + 2, y, z);
    for (const [g, color, opacity] of [[fina, '#16303c', 0.36], [principal, '#295064', 0.57]]) {
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(g, 3));
      scene.add(new T.LineSegments(geo, new T.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false })))
    }
  }
  const eje = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, O.LARGO + 1.6, 8), new T.MeshBasicMaterial({ color: '#8b96aa' }));
  eje.rotation.z = Math.PI / 2; eje.position.set(O.LARGO / 2 + 0.3, 0, 0); scene.add(eje);
  const puntaEje = new T.Mesh(new T.ConeGeometry(0.07, 0.24, 14), new T.MeshBasicMaterial({ color: '#c9d1df' })); puntaEje.rotation.z = -Math.PI / 2; puntaEje.position.set(O.LARGO + 1.2, 0, 0); scene.add(puntaEje);
  const etX = etiqueta('propagación (x)', '#aeb7c7', 0.3); etX.position.set(O.LARGO + 1.5, -0.55, 0); etX.center.set(0, 0.5); scene.add(etX);

  // Campos.
  const plantilla = plantillaFlecha();
  const matE = new T.MeshStandardMaterial({ color: '#33ff77', emissive: '#33ff77', emissiveIntensity: 0.78, roughness: 0.35, metalness: 0.05 });
  const matB = new T.MeshStandardMaterial({ color: COLOR_B, emissive: COLOR_B, emissiveIntensity: 0.55, roughness: 0.4, metalness: 0.05, transparent: true, opacity: 0.9 });
  const flechasE = crearFlechas(matE, N_FLECHAS, plantilla), flechasB = crearFlechas(matB, N_FLECHAS, plantilla);
  const curvaE = crearTubo(new T.MeshBasicMaterial({ color: '#33ff77', toneMapped: false }), N_CURVA, 0.032), curvaB = crearTubo(new T.MeshBasicMaterial({ color: COLOR_B, toneMapped: false }), N_CURVA, 0.025);
  const haloE = crearHalo(N_CURVA, new T.Color('#33ff77'), 15, 0.42), haloB = crearHalo(N_CURVA, COLOR_B, 11, 0.32);
  const laminaE = crearLamina(N_CURVA), laminaB = crearLamina(N_CURVA);
  const grupoE = new T.Group(), grupoB = new T.Group();
  grupoE.add(laminaE, haloE, curvaE, flechasE); grupoB.add(laminaB, haloB, curvaB, flechasB); scene.add(grupoE, grupoB);
  const etE = etiqueta('E', '#e9edf5', 0.55), etB = etiqueta('B', '#dfe7f5', 0.5); scene.add(etE, etB);
  const ptsE = new Float32Array(N_CURVA * 3), ptsB = new Float32Array(N_CURVA * 3);

  // Medio: bloque translúcido desde la interfaz hasta el final.
  const matMedio = new T.MeshStandardMaterial({ color: '#4aa3ff', transparent: true, opacity: 0.1, roughness: 0.15, metalness: 0, depthWrite: false, side: T.DoubleSide });
  const medio = new T.Group(), cajaM = new T.Mesh(new T.BoxGeometry(1, 3.6, 3.6), matMedio);
  const bordes = new T.LineSegments(new T.EdgesGeometry(cajaM.geometry), new T.LineBasicMaterial({ color: '#7cc4ff', transparent: true, opacity: 0.35 }));
  const cara = new T.Mesh(new T.PlaneGeometry(3.6, 3.6), new T.MeshBasicMaterial({ color: '#7cc4ff', transparent: true, opacity: 0.08, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }));
  cara.rotation.y = Math.PI / 2; medio.add(cajaM, bordes, cara); scene.add(medio);
  let etMedio = null;

  // Sonda: anillo perpendicular al eje que se arrastra a lo largo de x, con la traza de la punta de E.
  const sonda = new T.Group();
  const anillo = new T.Mesh(new T.TorusGeometry(1.55, 0.018, 8, 90), new T.MeshBasicMaterial({ color: '#ffb066', transparent: true, opacity: 0.9 }));
  const disco = new T.Mesh(new T.CircleGeometry(1.55, 64), new T.MeshBasicMaterial({ color: '#ffb066', transparent: true, opacity: 0.05, side: T.DoubleSide, depthWrite: false }));
  const asa = new T.Mesh(new T.SphereGeometry(0.13, 20, 14), new T.MeshStandardMaterial({ color: '#ff9a3c', emissive: '#ff7a1a', emissiveIntensity: 0.6 }));
  asa.position.y = 1.55; anillo.rotation.y = disco.rotation.y = Math.PI / 2; sonda.add(anillo, disco, asa); scene.add(sonda);
  const etSonda = etiqueta('sonda', '#ffb066', 0.3); etSonda.position.set(0, 1.95, 0); sonda.add(etSonda);
  const N_TRAZA = 120, traza = new Float32Array(N_TRAZA * 3), geoTraza = new T.BufferGeometry(); let iTraza = 0, llenaTraza = 0;
  geoTraza.setAttribute('position', new T.BufferAttribute(traza, 3)); geoTraza.setDrawRange(0, 0);
  const lineaTraza = new T.Line(geoTraza, new T.LineBasicMaterial({ color: '#ffd29a', transparent: true, opacity: 0.85 })); lineaTraza.frustumCulled = false; scene.add(lineaTraza);
  const flechaSonda = crearFlechas(new T.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.6 }), 1, plantillaFlecha(0.04, 0.11, 0.26)); scene.add(flechaSonda);

  // Marcas de la regla en 3D (las mismas que en la gráfica espacial).
  const matRegla = new T.LineBasicMaterial({ color: '#ffcf8a', transparent: true, opacity: 0.7 });
  const marcas = [0, 1].map(() => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, -1.9, 0, 0, 1.9, 0], 3)); const l = new T.Line(g, matRegla); scene.add(l); return l });
  const barraRegla = (() => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 1.75, 0, 1, 1.75, 0], 3)); const l = new T.Line(g, matRegla); scene.add(l); return l })();

  // Vistas con transición suave.
  let tween = null;
  function ponerVista(nombre, inmediata = false) {
    const v = VISTAS[nombre] || VISTAS.perspectiva, p1 = new T.Vector3(...v.pos), o1 = new T.Vector3(...v.obj);
    if (inmediata) { camera.position.copy(p1); controls.target.copy(o1); controls.update(); tween = null; return }
    tween = { p0: camera.position.clone(), o0: controls.target.clone(), p1, o1, t0: performance.now(), d: 650 };
  }
  ponerVista('perspectiva', true);

  // Arrastre de la sonda sobre el plano que contiene el eje x y mira lo más posible a la cámara.
  const rayo = new T.Raycaster(), ndc = new T.Vector2(), plano = new T.Plane(), corte = new T.Vector3(); let arrastrando = false;
  const aNdc = e => { const r = lienzo.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1) };
  const enSonda = e => { aNdc(e); rayo.setFromCamera(ndc, camera); return rayo.intersectObjects([asa, anillo], false).length > 0 };
  const xDeRayo = e => {
    aNdc(e); rayo.setFromCamera(ndc, camera); const d = new T.Vector3().subVectors(camera.position, controls.target); d.x = 0;
    if (d.lengthSq() < 1e-6) d.set(0, 1, 0); plano.setFromNormalAndCoplanarPoint(d.normalize(), new T.Vector3(0, 0, 0));
    return rayo.ray.intersectPlane(plano, corte) ? corte.x : null;
  };
  const opt = { passive: true };
  lienzo.addEventListener('pointerdown', e => { if (e.button !== 0 || !enSonda(e)) return; arrastrando = true; controls.enabled = false; lienzo.setPointerCapture(e.pointerId) }, { capture: true });
  lienzo.addEventListener('pointermove', e => {
    if (arrastrando) { const x = xDeRayo(e); if (x != null) alMoverSonda?.(Math.min(O.LARGO, Math.max(0, x))); return }
    if (!e.buttons) lienzo.style.cursor = enSonda(e) ? 'grab' : '';
  }, opt);
  const soltar = e => { if (!arrastrando) return; arrastrando = false; controls.enabled = true; try { lienzo.releasePointerCapture(e.pointerId) } catch {} };
  lienzo.addEventListener('pointerup', soltar, opt); lienzo.addEventListener('pointercancel', soltar, opt);

  function redimensionar() { const w = caja.clientWidth || 600, h = caja.clientHeight || 400; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); for (const halo of [haloE, haloB]) halo.material.uniforms.resolucion.value.set(w, h) }
  const ro = new ResizeObserver(redimensionar); ro.observe(caja); redimensionar();

  let clave = '', colorOnda = new T.Color('#33ff77');
  // Actualiza lo que no cambia en cada fotograma (color, medio, capas, regla).
  function configurar(e, m) {
    const k = [e.lambda, e.medio.activo, e.medio.id, e.medio.x, e.capas.E, e.capas.B, e.regla.a, e.regla.b, e.vista].join('|'); if (k === clave) return; clave = k;
    etX.visible = e.vista !== 'frente';
    colorOnda = m.color.visible ? new T.Color().setRGB(...m.color.rgb, T.SRGBColorSpace) : NEUTRO.clone();
    // Realce para que los extremos oscuros del visible no desaparezcan sobre el fondo.
    const hsl = {}; colorOnda.getHSL(hsl); if (hsl.l < 0.45) colorOnda.setHSL(hsl.h, hsl.s, 0.45);
    for (const mat of [matE, curvaE.material]) { mat.color.copy(colorOnda); if (mat.emissive) mat.emissive.copy(colorOnda) }
    haloE.material.uniforms.tono.value.copy(colorOnda);
    caja.parentElement?.style.setProperty('--on-colE', '#' + colorOnda.getHexString());
    grupoE.visible = etE.visible = e.capas.E; grupoB.visible = etB.visible = e.capas.B;
    medio.visible = e.medio.activo;
    if (e.medio.activo) {
      const ancho = O.LARGO + 0.8 - e.medio.x; cajaM.scale.x = ancho; bordes.scale.x = ancho; cajaM.position.x = bordes.position.x = ancho / 2; medio.position.x = e.medio.x;
      const tinte = { agua: '#4aa3ff', vidrio: '#9fe3da', aire: '#c8d4e6' }[e.medio.id] || '#4aa3ff'; matMedio.color.set(tinte); matMedio.opacity = e.medio.id === 'aire' ? 0.04 : 0.11;
      if (etMedio) medio.remove(etMedio);
      etMedio = etiqueta(`${m.medio.nombre} · n = ${L.coma(m.medio.n)}`, '#bfe0ff', 0.32); etMedio.position.set(0.15, -2.2, 1.8); etMedio.center.set(0, 0.5); medio.add(etMedio);
    }
    for (const [i, x] of [e.regla.a, e.regla.b].entries()) marcas[i].position.x = x;
    const pr = barraRegla.geometry.attributes.position; pr.setX(0, e.regla.a); pr.setX(1, e.regla.b); pr.needsUpdate = true;
    llenaTraza = 0; iTraza = 0;
  }

  // Dibuja el instante t (segundos de escena).
  function fotograma(e, m) {
    configurar(e, m);
    for (let i = 0; i < N_FLECHAS; i++) {
      const x = (i + 0.5) * O.LARGO / N_FLECHAS, { E, B } = O.campo(e, x, e.tiempo.t);
      flechasE.colocar(i, x, E[0] * ESC_A, E[1] * ESC_A); flechasB.colocar(i, x, B[0] * ESC_A * 0.8, B[1] * ESC_A * 0.8);
    }
    flechasE.listo(); flechasB.listo();
    let maxE = 0, xE = 0, maxB = 0, xB = 0;
    for (let i = 0; i < N_CURVA; i++) {
      const x = i * O.LARGO / (N_CURVA - 1), { E, B } = O.campo(e, x, e.tiempo.t), o = 3 * i;
      ptsE[o] = ptsB[o] = x; ptsE[o + 1] = E[0] * ESC_A; ptsE[o + 2] = E[1] * ESC_A; ptsB[o + 1] = B[0] * ESC_A * 0.8; ptsB[o + 2] = B[1] * ESC_A * 0.8;
      const aE = Math.hypot(E[0], E[1]), aB = Math.hypot(B[0], B[1]);
      if (x > 1 && x < O.LARGO - 1 && aE > maxE) { maxE = aE; xE = i } if (x > 1 && x < O.LARGO - 1 && aB > maxB) { maxB = aB; xB = i }
    }
    curvaE.trazar(ptsE); curvaB.trazar(ptsB); haloE.trazar(ptsE); haloB.trazar(ptsB);
    laminaE.trazar(ptsE, colorOnda, 0.60); laminaB.trazar(ptsB, COLOR_B, 0.34);
    // El halo acompaña a la amplitud sin añadir valores ni modificar la escala física.
    const brillo = Math.min(1, Math.max(0.30, e.amplitud / 1.4));
    haloE.material.uniforms.fuerza.value = 0.55 * brillo; haloB.material.uniforms.fuerza.value = 0.42 * brillo;
    const sitio = (et, pts, i, k) => et.position.set(pts[3 * i], pts[3 * i + 1] * k + Math.sign(pts[3 * i + 1] || 1) * 0.25, pts[3 * i + 2] * k);
    sitio(etE, ptsE, xE, 1.12); sitio(etB, ptsB, xB, 1.12);
    // Sonda y su traza (últimos instantes de la punta de E en ese punto).
    sonda.position.x = e.sonda.x; lineaTraza.position.x = e.sonda.x;
    const cs = m.sonda.E; flechaSonda.colocar(0, e.sonda.x, cs[0] * ESC_A, cs[1] * ESC_A); flechaSonda.listo();
    if (e.tiempo.reproduciendo || llenaTraza === 0) {
      traza[3 * iTraza] = 0; traza[3 * iTraza + 1] = cs[0] * ESC_A; traza[3 * iTraza + 2] = cs[1] * ESC_A;
      iTraza = (iTraza + 1) % N_TRAZA; llenaTraza = Math.min(N_TRAZA, llenaTraza + 1);
      // Reordena en orden temporal para la línea.
      const orden = new Float32Array(N_TRAZA * 3); for (let k = 0; k < llenaTraza; k++) { const s = (iTraza - llenaTraza + k + N_TRAZA) % N_TRAZA; orden.set(traza.subarray(3 * s, 3 * s + 3), 3 * k) }
      geoTraza.attributes.position.array.set(orden); geoTraza.attributes.position.needsUpdate = true; geoTraza.setDrawRange(0, llenaTraza);
      traza.set(orden); iTraza = llenaTraza % N_TRAZA;
    }
    if (tween) {
      const u = Math.min(1, (performance.now() - tween.t0) / tween.d), s = u * u * (3 - 2 * u);
      camera.position.lerpVectors(tween.p0, tween.p1, s); controls.target.lerpVectors(tween.o0, tween.o1, s); if (u >= 1) tween = null;
    }
    controls.update(); renderer.render(scene, camera);
  }

  function destruir() {
    ro.disconnect(); controls.dispose();
    scene.traverse(o => { o.geometry?.dispose?.(); const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; for (const mt of ms) { mt.map?.dispose?.(); mt.dispose?.() } });
    renderer.dispose(); renderer.forceContextLoss?.(); lienzo.remove();
  }
  return { fotograma, ponerVista, destruir, renderer, camera, controls, lienzo };
}
