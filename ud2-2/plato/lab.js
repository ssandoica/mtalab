// MTA LAB · 2.2 · Plató 3D · laboratorio (interfaz + controlador). Contrato en docs/api-plato.md.
// export montar(host) → ctl. La página lo carga con import() al abrir su hash, como propagacion/lab.js en SoundLab.
import * as F from './fisica.js';
import { PAPEL } from './atrezo.js';
import * as G from './grupo.js';
import { lamina } from './planta.js';
import { crearPlato, MODELOS, MATERIALES, FONDOS, numeroF, luxCorrecto, CAMARA } from './escena.js';

const css = new URL('./plato.css', import.meta.url).href;
function cargarCss() { if (!document.querySelector(`link[href="${css}"]`)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = css; document.head.appendChild(l) } }
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
const fmt = (x, d = 0) => Number.isFinite(x) ? x.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d }) : '—';
const clon = o => JSON.parse(JSON.stringify(o));

// Diafragmas: pasos enteros (lo que se pide en las prácticas) y tercios para afinar la lectura.
const PASOS_F = [1, 1.4, 2, 2.8, 4, 5.6, 8, 11, 16, 22, 32, 45, 64];
export function lecturaF(E) {
  if (!(E > 0)) return { N: null, texto: 'sin luz' };
  const N = numeroF(E), s = 2 * Math.log2(N), t = Math.round(s * 3), entero = Math.floor(t / 3), resto = t - 3 * entero;
  if (entero < 0 || entero >= PASOS_F.length) return { N, pasosDesdeF1: s, texto: (entero < 0 ? 'por debajo de f/1' : 'por encima de f/64') };
  const base = PASOS_F[entero];
  return { N, pasosDesdeF1: s, texto: 'f/' + String(base).replace('.', ',') + (resto ? ' +' + resto + '/3' : '') };
}

function normalizarTipo(f) {
  const cat = F.FOCOS[f.tipo]; f.cct = cat.extensa && !cat.cctFija ? (f.cct ?? 5600) : null;
  f.carro = cat.carro ? (f.carro ?? 0.5) : null; f.lampara = cat.lamparas ? (f.lampara || 'media') : null; f.enfoque = f.tipo === 'recorte' ? (f.enfoque ?? 0) : 0;
  f.palas = cat.palas ? (f.palas || { sup: 90, inf: 90, izq: 90, der: 90 }) : null; f.cuchillas = cat.cuchillas ? (f.cuchillas || { sup: 0, inf: 0, izq: 0, der: 0 }) : null;
  f.gobo = f.tipo === 'recorte' ? (f.gobo ?? null) : null; f.iris = f.tipo === 'recorte' ? (f.iris ?? 0) : 0; f.goboGiro = f.gobo ? (f.goboGiro ?? 0) : 0;
  if (f.modificador && !F.admite(f.tipo, f.modificador.tipo)) f.modificador = null;
}
const IDS = ['clave', 'relleno', 'contraluz'];
const TIPOS = Object.fromEntries(Object.entries(F.FOCOS).map(([k, v]) => [k, v.nombre]));
const ETIQ = { clave: 'Clave', relleno: 'Relleno', contraluz: 'Contraluz' };

function estadoBase(completo = false) {
  const e = F.estadoInicial();
  e.luminarias.push({ id: 'contraluz', tipo: 'fresnel', encendida: false, nivel: 60, pos: [1.6, 2.2, -1.5], apunta: [0, 1.55, 0], carro: 0.3, lampara: null, enfoque: 0, palas: { sup: 90, inf: 90, izq: 90, der: 90 }, cuchillas: null, modificador: null });
  e.luminarias.find(l => l.id === 'relleno').nivel = 50;
  for (const f of e.luminarias) { f.cct = f.tipo === 'panel' ? 3200 : null; f.filtro = null; f.gobo = null; f.iris = 0 }
  if (!completo) e.luminarias = e.luminarias.filter(f => f.id === 'clave');
  e.modelo = 'marble_bust_01'; e.material = 'original'; e.fondo = 'blanco'; e.colocacionSujeto = { lateral: 0, distanciaFondo: -PAPEL.zPared }; e.giroSujeto = 0; e.separacionGrupo = 1; e.camara = { diafragma: 4, ev: 0, iso: CAMARA.iso, t: CAMARA.t, balance: 3200 };
  return e;
}
// Colocación alrededor del sujeto: azimut (0 = desde cámara, + hacia la derecha de la imagen), distancia horizontal y altura.
function colocacionDe(f, c) {
  const dx = f.pos[0] - c[0], dz = f.pos[2] - c[2], k = { azimut: deg(Math.atan2(dx, dz)), distancia: Math.hypot(dx, dz), altura: f.pos[1], pan: 0, tilt: 0 };
  // pan y tilt reales: diferencia entre hacia dónde apunta y la dirección al sujeto
  const a = F.vec.sub(f.apunta, f.pos), b = F.vec.sub(c, f.pos), az = v => Math.atan2(v[0], v[2]), el = v => Math.atan2(v[1], Math.hypot(v[0], v[2]));
  let dp = deg(az(a) - az(b)); dp = ((dp + 540) % 360) - 180; k.pan = clamp(dp, -180, 180); k.tilt = clamp(deg(el(a) - el(b)), -180, 180); return k;
}
function aplicarColocacion(f, c, k) {
  f.pos = k.referencia === 'fondo' ? [k.lateral, k.altura, PAPEL.zPared + k.alFondo] : [c[0] + Math.sin(rad(k.azimut)) * k.distancia, k.altura, c[2] + Math.cos(rad(k.azimut)) * k.distancia];
  const objetivo = k.objetivo === 'fondo' ? [0, 1.5, PAPEL.zPared] : c;
  const d = F.vec.sub(objetivo, f.pos), r = Math.hypot(d[0], d[2]), az = Math.atan2(d[0], d[2]) + rad(k.pan || 0), el = clamp(Math.atan2(d[1], r) + rad(k.tilt || 0), -Math.PI / 2, Math.PI / 2);
  f.apunta = [f.pos[0] + Math.sin(az) * Math.cos(el), f.pos[1] + Math.sin(el), f.pos[2] + Math.cos(az) * Math.cos(el)];
}

export function montar(host) {
  cargarCss();
  host.innerHTML = `<div class="pl-lab"><div class="pl-grid">
   <div class="pl-main"><div class="pl-view"><div class="pl-canvasbox"></div>
    <div class="pl-bar"><div class="pl-seg" role="group" aria-label="Vista">
      <button data-vista="plato" aria-pressed="true">Plató</button><button data-vista="camara" aria-pressed="false">Cámara</button><button data-vista="rostro" aria-pressed="false">Rostro</button></div>
     <label class="pl-chk"><input type="checkbox" data-k="haces"> Haces</label>
     <label class="pl-chk"><input type="checkbox" data-k="limpio"> Imagen limpia</label>
     <div class="pl-seg pl-seg-planta" role="group" aria-label="Planta"><button data-planta aria-pressed="false" title="Planta de iluminación del esquema actual">Planta</button></div></div>
    <div class="pl-planta" hidden><div class="pl-planta-bar">
      <label>Práctica <input type="text" data-planta-k="titulo" maxlength="60" placeholder="Esquema de iluminación"></label>
      <label>Alumno/a <input type="text" data-planta-k="alumno" maxlength="60"></label>
      <button type="button" data-planta-pdf>Descargar PDF</button><button type="button" data-planta-png>Descargar PNG</button></div>
     <div class="pl-planta-hoja"></div></div>
    <div class="pl-hud"></div><div class="pl-live" aria-live="polite"></div></div>
    <div class="pl-block pl-perfil"><h3>Perfil del haz</h3><div class="pl-seg pl-tabs" role="group" aria-label="Corte"><button data-corte="horizontal" aria-pressed="true">Horizontal</button><button data-corte="vertical" aria-pressed="false">Vertical</button></div><canvas class="pl-chart" width="900" height="220"></canvas>
     <p class="pl-note" data-o="haz"></p></div></div>
   <div class="pl-side">
    <div class="pl-block pl-duo"><h3>Sujeto y fondo</h3>
     <label class="pl-sel">Modelo <select data-k="modelo">${Object.entries(MODELOS).map(([k, m]) => `<option value="${k}">${m.nombre}</option>`).join('')}</select></label>
     <label class="pl-sel">Material <select data-k="material">${Object.entries(MATERIALES).map(([k, m]) => `<option value="${k}">${m}</option>`).join('')}</select></label>
     <label class="pl-sel">Fondo <select data-k="fondo">${Object.entries(FONDOS).map(([k, m]) => `<option value="${k}">${m.nombre}</option>`).join('')}<option value="otro">Otro color…</option></select></label>
     <label class="pl-sel pl-ancho" data-solo="fondoColor">Color del papel <input type="color" data-k="fondoColor" value="#8a6d4a"></label>
     <div class="pl-row pl-ancho"><span>Al fondo</span><input type="range" data-s="distanciaFondo" min="1" max="3.8" step="0.05"><output></output></div>
     <div class="pl-row pl-ancho"><span>Lateral</span><input type="range" data-s="lateral" min="-1.2" max="1.2" step="0.05"><output></output></div>
     <div class="pl-row pl-ancho"><span>Giro</span><input type="range" data-giro min="-180" max="180" step="1" aria-label="Giro del sujeto"><output></output></div>
     <button type="button" class="pl-ancho" data-giro-original>Orientación original</button>
     <div class="pl-row pl-ancho" data-solo="personas"><span>Separación</span><input type="range" data-sep min="0.6" max="2" step="0.05" aria-label="Separación entre personas"><output></output></div>
     <p class="pl-note pl-ancho">El giro solo mueve el sujeto: las luces se quedan donde están. Las luces vinculadas al sujeto y el rebote lo acompañan; las vinculadas al fondo permanecen en su sitio. El fotómetro no cuenta la luz que rebota en el fondo.</p></div>
    <div class="pl-block"><h3>Luminaria</h3>
     <div class="pl-focos" role="group" aria-label="Focos del plató" data-o="focos"></div>
     <p class="pl-note">Pulsa un foco para editarlo. En la vista Plató también puedes hacer clic sobre él y arrastrarlo; los deslizadores sirven para afinar las distancias.</p>
     <div class="pl-gestion"><select data-k="addLum" aria-label="Añadir luminaria"><option value="">+ Añadir luminaria…</option><option value="relleno">Relleno</option><option value="contraluz">Contraluz</option><option value="fondo">Fondo</option><option value="lateral">Lateral</option><option value="cenital">Cenital</option><option value="extra">Otra luminaria</option></select><button type="button" data-del-lum title="Eliminar el foco seleccionado">Eliminar</button></div>
     <label class="pl-sel" data-extra-name>Nombre <input type="text" data-k="nombreLum" maxlength="36"></label>
     <label class="pl-chk"><input type="checkbox" data-f="encendida"> Encendida</label>
     <label class="pl-sel">Tipo <select data-f="tipo">${Object.entries(TIPOS).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label>
     <div class="pl-row"><span>Dimmer</span><input type="range" data-f="nivel" min="0" max="100" step="1"><output></output></div>
     <div class="pl-row" data-solo="carro"><span>Carro</span><input type="range" data-f="carro" min="0" max="1" step="0.01"><output></output></div>
     <label class="pl-sel" data-solo="lampara">Lámpara <select data-f="lampara"><option value="estrecha">Estrecha</option><option value="media">Media</option><option value="ancha">Ancha</option></select></label>
     <label class="pl-sel" data-solo="enfoque">Gobo <select data-f="gobo"><option value="">Sin gobo</option>${Object.entries(F.GOBOS).map(([k, g]) => `<option value="${k}">${g.nombre}</option>`).join('')}</select></label>
     <div class="pl-row" data-solo="enfoque"><span>Iris</span><input type="range" data-f="iris" min="0" max="0.9" step="0.01"><output></output></div>
     <div class="pl-row" data-solo="gobo"><span>Giro del gobo</span><input type="range" data-f="goboGiro" min="0" max="180" step="1"><output></output></div>
     <div class="pl-row" data-solo="enfoque"><span>Borde</span><input type="range" data-f="enfoque" min="0" max="1" step="0.01"><output></output></div>
     <label class="pl-sel">Posición respecto a <select data-k="referencia"><option value="sujeto">Sujeto</option><option value="fondo">Fondo / plató</option></select></label>
     <div class="pl-row" data-solo="posSujeto"><span>Ángulo</span><input type="range" data-c="azimut" min="-180" max="180" step="1"><output></output></div>
     <div class="pl-row" data-solo="posSujeto"><span>Distancia horiz.</span><input type="range" data-c="distancia" min="0.6" max="4" step="0.05"><output></output></div>
     <div class="pl-row" data-solo="posFondo"><span>Dist. al fondo</span><input type="range" data-c="alFondo" min="0.15" max="6.8" step="0.05"><output></output></div>
     <div class="pl-row" data-solo="posFondo"><span>Lateral</span><input type="range" data-c="lateral" min="-3.5" max="3.5" step="0.05"><output></output></div><p class="pl-note" data-o="dreal"></p>
     <div class="pl-row"><span>Altura</span><input type="range" data-c="altura" min="0.4" max="3.2" step="0.05"><output></output></div>
     <label class="pl-sel">Apuntar a <select data-k="objetivo"><option value="sujeto">Sujeto</option><option value="fondo">Fondo</option></select></label>
      <div class="pl-row"><span>Pan</span><input type="range" data-c="pan" min="-180" max="180" step="1"><output></output></div>
      <div class="pl-row"><span>Tilt</span><input type="range" data-c="tilt" min="-180" max="180" step="1"><output></output></div>
     <p class="pl-note">Pan y tilt permiten desviar el haz del objetivo elegido.</p>
     <div class="pl-row" data-solo="cct"><span>Temperatura</span><input type="range" data-f="cct" min="2700" max="6500" step="100"><output></output></div>
     <p class="pl-note" data-solo="halogena" data-o="cctFija"></p>
     <label class="pl-sel">Filtro <select data-f="filtro"><option value="">Sin filtro</option><optgroup label="Corrección (LEE)">${['cto', 'cto12', 'cto14', 'ctb', 'ctb12', 'ctb14'].map(k => `<option value="${k}">${F.FILTROS[k].nombre}</option>`).join('')}</optgroup><optgroup label="Gelatinas de color (didácticas)">${['rojo', 'verde', 'azul', 'amarillo', 'magenta', 'cian'].map(k => `<option value="${k}">${F.FILTROS[k].nombre}</option>`).join('')}</optgroup></select></label>
     <p class="pl-note" data-o="color"></p>
     <details><summary>Ajustes avanzados</summary>
      <div data-solo="palas"><h3>Palas / viseras</h3><p class="pl-note">90°: abierta · 0°: paralela al haz · valores negativos: cierra.</p>${['sup', 'inf', 'izq', 'der'].map(l => `<div class="pl-row"><span>Pala ${({ sup: 'superior', inf: 'inferior', izq: 'izquierda', der: 'derecha' })[l]}</span><input type="range" data-pala="${l}" min="-90" max="90" step="1"><output></output></div>`).join('')}</div>
      <div data-solo="cuchillas">${['sup', 'inf', 'izq', 'der'].map(l => `<div class="pl-row"><span>Cuchilla ${({ sup: 'superior', inf: 'inferior', izq: 'izquierda', der: 'derecha' })[l]}</span><input type="range" data-cuch="${l}" min="0" max="0.5" step="0.01"><output></output></div>`).join('')}</div>
      <label class="pl-sel" data-solo="accesorio">Accesorio <select data-f="modificador"></select></label>
     </details></div>
    <div class="pl-block pl-meter"><h3>Fotómetro incidente</h3>
     <label class="pl-sel">Mide <select data-m="fuente"><option value="todas">Todas las luces</option><option value="clave">Solo clave</option><option value="relleno">Solo relleno</option><option value="contraluz">Solo contraluz</option></select></label>
     <label class="pl-sel">Dónde <select data-m="punto"><option value="sujeto">Cara, hacia cámara</option><option value="izquierda">Mejilla izquierda</option><option value="derecha">Mejilla derecha</option><option value="lateralIzq">Lateral izquierdo (90°)</option><option value="lateralDer">Lateral derecho (90°)</option><option value="posterior">Posterior · contraluz</option><option value="superior">Superior · cenital</option><option value="fondo">Fondo · centro</option></select></label>
     <div class="pl-lcd"><b data-o="f">—</b><small data-o="lux">— lx</small></div>
     <div class="pl-ratio" data-o="ratio"></div>
     <div class="pl-grupo" data-solo="personas"><table data-o="grupo"></table><p class="pl-note" data-o="uniformidad"></p>
      <p class="pl-note">Cada persona se mide delante de su cara, mirando hacia donde mira. La física no calcula las sombras que unas personas hacen sobre otras: la imagen sí las muestra. «Uniforme» (hasta 1/3 de paso) y «aceptable» (hasta 1 paso) son criterios de clase, no una norma.</p></div>
     <p class="pl-note">En grupos, los puntos posterior, superior y laterales corresponden a la persona de referencia. El receptor se orienta hacia fuera. Calibración didáctica: ISO 100, 1/50 s, C = 250 (receptor plano). Valores de modelo, no de focos reales.</p></div>
    <div class="pl-block"><h3>Rebote y ambiente</h3>
     <label class="pl-sel">Rebote <select data-k="rebote"><option value="">Ninguno</option><option value="blanco">Blanco</option><option value="plata">Plateado</option><option value="oro">Dorado</option></select></label>
     <div class="pl-row"><span>Luz ambiente</span><input type="range" data-k="ambiente" min="0" max="400" step="5"><output></output></div>
     <div data-solo="rebote"><div class="pl-row"><span>Ángulo rebote</span><input type="range" data-rb="azimut" min="-170" max="170" step="1"><output></output></div>
     <div class="pl-row"><span>Distancia rebote</span><input type="range" data-rb="distancia" min="0.5" max="2" step="0.05"><output></output></div></div>
     <p class="pl-note">Al activarlo aparece frente a la clave. Un solo rebote: recibe la luz directa de los focos.</p></div>
    <div class="pl-block"><h3>Cámara</h3>
     <label class="pl-sel">Balance de blancos <select data-k="balance"><option value="3200">3200 K (tungsteno)</option><option value="5600">5600 K (luz día)</option></select></label>
     <label class="pl-sel">Diafragma <select data-k="diafragma">${PASOS_F.slice(2, 10).map(n => `<option value="${n}">f/${String(n).replace('.', ',')}</option>`).join('')}</select></label>
     <div class="pl-row"><span>Ajuste fino</span><input type="range" data-k="ev" min="-2" max="2" step="0.333"><output></output></div>
     <p class="pl-note">ISO 100 · 1/50 s. La exposición no se ajusta sola: así se comparan bien los cambios de luz.</p></div>
   </div></div></div>`;
  const $ = s => host.querySelector(s), $$ = s => [...host.querySelectorAll(s)];
  let v;
  try { v = crearPlato($('.pl-canvasbox')) } catch (e) {
    console.error(e); const gl = (() => { try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false } })();
    $('.pl-canvasbox').innerHTML = gl ? '<p class="pl-error">No se ha podido montar el plató 3D. Recarga la página; si sigue fallando, avisa al profesor.</p>' : '<p class="pl-error">Este navegador no puede mostrar el plató 3D (WebGL no disponible). El fotómetro y la gráfica siguen funcionando.</p>';
  }
  let estado = estadoBase(), sel = 'clave', medida = { fuente: 'todas', punto: 'sujeto' }, oyentes = new Set(), listo = Promise.resolve(), corte = 'horizontal', genModelo = 0, vivo = true, cargando = false;
  const ac = new AbortController(), opt = { signal: ac.signal };
  window.addEventListener('resize', () => perfil(), opt);
  const col = new Map(); // colocación (azimut, distancia, altura, pan, tilt) por luminaria
  const centro = () => estado.geometria?.centro || [F.SUJETO.centro[0] + estado.colocacionSujeto.lateral, F.SUJETO.centro[1], F.SUJETO.centro[2] + PAPEL.zPared + estado.colocacionSujeto.distanciaFondo];
  const lum = id => estado.luminarias.find(l => l.id === id);
  let siguienteLum = 1;
  const nombreLum = f => f.nombre || ETIQ[f.id] || f.id;
  function sincronizarLuces() {
    const focos = $('[data-o=focos]'), select = $('[data-m=fuente]');
    // Un botón por foco, con un punto del color de su luz (gris si está apagado) y su tipo debajo.
    const firma = JSON.stringify(estado.luminarias.map(f => [f.id, nombreLum(f), f.tipo, f.encendida !== false && (f.nivel ?? 100) > 0, f.cct, f.filtro]));
    if (focos.dataset.firma !== firma) {
      focos.replaceChildren(...estado.luminarias.map(f => {
        const b = document.createElement('button'); b.type = 'button'; b.dataset.lum = f.id;
        const on = f.encendida !== false && (f.nivel ?? 100) > 0, c = F.colorLuz(f), m = Math.max(...c, 1e-6);
        const punto = document.createElement('i'); punto.style.background = on ? `rgb(${c.map(x => Math.round(255 * Math.pow(x / m, 1 / 2.2))).join(',')})` : '#4a4f58';
        const nombre = document.createElement('b'); nombre.textContent = nombreLum(f);
        const tipo = document.createElement('small'); tipo.textContent = (F.FOCOS[f.tipo]?.nombre || f.tipo).replace(/ \(.*\)/, '') + (on ? '' : ' · apagado');
        b.append(punto, nombre, tipo); b.title = 'Editar ' + nombreLum(f); return b }));
      select.replaceChildren(new Option('Todas las luces', 'todas'), ...estado.luminarias.map(f => new Option('Solo ' + nombreLum(f), f.id)));
      focos.dataset.firma = firma;
    }
    if (medida.fuente !== 'todas' && !lum(medida.fuente)) medida.fuente = 'todas';
    for (const b of focos.children) b.setAttribute('aria-pressed', String(b.dataset.lum === sel));
    select.value = medida.fuente;
    const extra = sel !== 'clave'; $('[data-del-lum]').disabled = !extra; $('[data-extra-name]').hidden = !extra;
    const n = $('[data-k=nombreLum]'); if (document.activeElement !== n) n.value = nombreLum(lum(sel));
  }
  function agregarLuz(rol) {
    const n = siguienteLum++, id = ['relleno','contraluz'].includes(rol) && !lum(rol) ? rol : 'extra-' + n, c = centro();
    const presets = { relleno: [35,2.4,1.8], contraluz:[140,2,2.6], fondo:[110,1.5,1.2], lateral:[90,2,1.8], cenital:[180,.6,3.2], extra:[45,2.4,2.2] };
    const [azimut,distancia,altura]=presets[rol] || presets.extra;
    const nombre = {relleno:'Relleno',contraluz:'Contraluz',fondo:'Fondo',lateral:'Lateral',cenital:'Cenital',extra:'Luz '+(n+1)}[rol];
    const k={azimut,distancia,altura,pan:0,tilt:0,objetivo:rol==='fondo'?'fondo':'sujeto'};
    if(rol==='fondo') { k.referencia='fondo'; k.lateral=1.6; k.alFondo=1.2; }
    const f={id,nombre:estado.luminarias.some(l=>nombreLum(l)===nombre)?nombre+' '+n:nombre,tipo:rol==='relleno'?'panel':rol==='fondo'?'panorama':'fresnel',encendida:true,nivel:40,carro:.5};
    normalizarTipo(f); aplicarColocacion(f,c,k); estado.luminarias.push(f); col.set(id,k); sel=id; cambio();
  }
  function eliminarLuz() {
    if (sel === 'clave') return; const id=sel; estado.luminarias=estado.luminarias.filter(f=>f.id!==id); col.delete(id); sel='clave'; if(medida.fuente===id) medida.fuente='todas'; cambio();
  }
  for (const f of estado.luminarias) col.set(f.id, colocacionDe(f, centro()));

  function colocarRebote() {
    const rb = estado.rebotes[0]; if (!rb) return; const c = centro();
    if (!rb.colocacion) rb.colocacion = { azimut: -(col.get('clave')?.azimut ?? -45), distancia: 0.9 }; // al activarlo, frente a la clave; después se queda donde está
    const az = rad(rb.colocacion.azimut), d = rb.colocacion.distancia;
    rb.pos = [c[0] + Math.sin(az) * d, c[1] - 0.1, c[2] + Math.cos(az) * d]; rb.normal = F.vec.norm(F.vec.sub(c, rb.pos)); rb.ancho = rb.alto = 0.9;
  }
  // Mueve busto y peana. Las luces y el rebote conservan su colocación respecto al busto.
  function moverSujeto(prev, recolocarLuces = true) {
    const cs = estado.colocacionSujeto, x = cs.lateral, z = PAPEL.zPared + cs.distanciaFondo, dx = cs.lateral - prev.lateral, dz = cs.distanciaFondo - prev.distanciaFondo;
    if (v) { v.moverSujeto(x, z); if (v.sujeto.centro && estado.geometria) estado.geometria = geoSujeto() }
    else if (estado.geometria && (dx || dz)) { const mv = p => { p[0] += dx; p[2] += dz }; mv(estado.geometria.centro); for (const q of Object.values(estado.geometria.puntos || {})) mv(q.pos) }
    if (recolocarLuces) recolocar();
  }
  // Gira el sujeto sobre el eje de la peana. No se recolocan las luces: el centro no cambia.
  // Geometría del sujeto que pasa al estado: centro, puntos de medida y, con personas, la lista de caras.
  function geoSujeto() { return clon({ centro: v.sujeto.centro, puntos: v.sujeto.puntos, personas: v.sujeto.personas || null }) }
  function girarSujeto() {
    if (v) { v.girarSujeto(estado.giroSujeto); if (v.sujeto.centro && estado.geometria) estado.geometria = geoSujeto() }
  }
  function recolocar() { colocarRebote(); for (const f of estado.luminarias) aplicarColocacion(f, centro(), col.get(f.id)) }
  function emitir() { const m = ctl.getMetrics(); for (const fn of oyentes) try { fn(ctl.getState(), m) } catch (e) { console.error(e) } }
  function pintar() {
    if (v) { v.diafragma = estado.camara.diafragma; v.ev = estado.camara.ev; v.balance(estado.camara.balance); v.seleccionar(sel); v.actualizar(estado) }
    sincronizarLuces(); leer(); controles(); perfil(); if (planta.abierta) dibujarPlanta();
  }
  // Planta de iluminación: lámina A4 (SVG) con la planta a escala y la ficha técnica. Se redibuja con cada cambio.
  const planta = { abierta: false, titulo: '', alumno: '' };
  const hoy = () => new Date().toLocaleDateString('es-ES');
  const laminaActual = () => lamina(estado, { titulo: planta.titulo, alumno: planta.alumno, fecha: hoy(), nombreLum, papel: PAPEL });
  function dibujarPlanta() { $('.pl-planta-hoja').innerHTML = laminaActual().svg }
  function abrirPlanta(si) {
    planta.abierta = si; $('.pl-planta').hidden = !si; $('[data-planta]').setAttribute('aria-pressed', String(si));
    $('.pl-view').classList.toggle('pl-con-planta', si); if (si) dibujarPlanta();
  }
  const nombreArchivo = ext => 'planta-iluminacion' + (planta.alumno ? '-' + planta.alumno.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') : '') + '.' + ext;
  function descargarPNG() {
    const { svg } = laminaActual(), img = new Image(), url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = 2480; c.height = 3508; // A4 a 300 ppp
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nombreArchivo('png'); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000) }, 'image/png');
    };
    img.src = url;
  }
  // PDF: se imprime la lámina en un marco oculto; el navegador ofrece «Guardar como PDF» en A4.
  function descargarPDF() {
    const { svg } = laminaActual(), fr = document.createElement('iframe');
    fr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.append(fr);
    const d = fr.contentDocument; d.open();
    d.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${nombreArchivo('pdf').replace('.pdf', '')}</title><style>@page{size:A4 portrait;margin:0}html,body{margin:0}svg{display:block;width:210mm;height:297mm}</style></head><body>${svg}</body></html>`);
    d.close(); setTimeout(() => { fr.contentWindow.focus(); fr.contentWindow.print(); setTimeout(() => fr.remove(), 60000) }, 150);
  }
  function leer() {
    const P = medida.punto, E = F.medir(estado, P, medida.fuente), L = lecturaF(E);
    v?.marcar(P==='fondo'?{pos:F.ZONAS_DERRAME.fondo.centro,normal:F.ZONAS_DERRAME.fondo.normal}:estado.geometria?.puntos?.[P] || null);
    $('[data-o=f]').textContent = L.texto; $('[data-o=lux]').textContent = E > 0 && E < 1 ? '<1 lx' : fmt(E) + ' lx';
    const r = F.metricas(estado).relacion, q = x => x.valor == null ? (x.estado === 'sin lectura' ? 'sin lectura' : 'falta luz') : fmt(x.valor, 2) + ':1 · ' + fmt(x.pasos, 2) + ' pasos';
    $('[data-o=ratio]').innerHTML = `<span title="Cada luz medida sola en la cara">Clave/relleno</span><b>${q(r.fuentes)}</b><span title="(clave + relleno + ambiente) / (relleno + ambiente)">ASC</span><b>${q(r.asc)}</b><span title="Mejilla iluminada / mejilla en sombra">Mejillas</span><b>${q(r.mejillas)}</b>`;
    { const pers = estado.geometria?.personas; if (pers?.length) {
      const r2 = G.medirPersonas(estado, pers, medida.fuente), u = r2.resumen, p2 = x => x == null ? '—' : fmt(x, 2);
      $('[data-o=grupo]').innerHTML = '<tr><th>Persona</th><th>lx</th><th>f</th><th>bajo la máx.</th></tr>' + r2.lecturas.map(l => `<tr><td>${l.nombre}</td><td>${l.lux > 0 && l.lux < 1 ? '<1' : fmt(l.lux)}</td><td>${l.N ? lecturaF(l.lux).texto : '—'}</td><td>${l.pasosBajoMax == null ? '—' : p2(l.pasosBajoMax) + ' pasos'}</td></tr>`).join('');
      $('[data-o=uniformidad]').textContent = u.pasos == null ? 'Uniformidad: ' + u.estado + '.' : `Uniformidad: ${u.estado}. Máxima/mínima ${p2(u.relacion)}:1 (${p2(u.pasos)} pasos); mínima/media ${p2(u.minSobreMedia)}.` } }
    $('.pl-live').innerHTML = `<b>${L.texto}</b> · ${$('[data-o=lux]').textContent}<br>K/F ${r.fuentes.valor == null ? '—' : fmt(r.fuentes.valor, 2) + ':1'}`;
    const ok = luxCorrecto(estado.camara.diafragma) / 2 ** estado.camara.ev;
    $('.pl-hud').textContent = `Cámara f/${String(estado.camara.diafragma).replace('.', ',')}${estado.camara.ev ? ' ' + (estado.camara.ev > 0 ? '+' : '') + fmt(estado.camara.ev, 1) + ' EV' : ''} → ${fmt(ok)} lx dan gris medio` + (v?.vista === 'plato' ? ' · luz de trabajo solo en esta vista' : '') + (cargando ? ' · cargando modelo…' : '');
  }
  function controles() {
    const f = lum(sel), cat = F.FOCOS[f.tipo], k = col.get(sel);
    $('[data-f=encendida]').checked = f.encendida !== false; $('[data-f=tipo]').value = f.tipo;
    const set = (s, val, txt) => { const el = $(s); if (!el) return; if (document.activeElement !== el) el.value = val; const o = el.parentElement.querySelector('output'); if (o) o.textContent = txt };
    set('[data-f=nivel]', f.nivel ?? 100, fmt(f.nivel ?? 100) + ' %');
    set('[data-f=carro]', f.carro ?? 0.5, f.carro <= 0.02 ? 'spot' : f.carro >= 0.98 ? 'flood' : fmt(F.perfil(f).beamDeg) + '°');
    $('[data-f=lampara]').value = f.lampara || 'media';
    set('[data-f=enfoque]', f.enfoque ?? 0, (f.enfoque ?? 0) < 0.3 ? 'duro' : (f.enfoque ?? 0) > 0.7 ? 'blando' : 'medio');
    set('[data-c=azimut]', k.azimut, fmt(k.azimut) + '°'); $('[data-o=dreal]').textContent = 'Distancia real al sujeto: ' + fmt(F.vec.len(F.vec.sub(centro(), f.pos)), 2) + ' m'; set('[data-c=distancia]', k.distancia, fmt(k.distancia, 2) + ' m'); set('[data-c=altura]', k.altura, fmt(k.altura, 2) + ' m');
    $('[data-k=objetivo]').value = k.objetivo || 'sujeto';
    $('[data-k=referencia]').value = k.referencia || 'sujeto';
    set('[data-c=alFondo]', k.alFondo ?? f.pos[2]-PAPEL.zPared, fmt(f.pos[2]-PAPEL.zPared,2)+' m');
    set('[data-c=lateral]', k.lateral ?? f.pos[0], fmt(f.pos[0],2)+' m');
    $('[data-o=dreal]').textContent += ' · Al fondo: '+fmt(f.pos[2]-PAPEL.zPared,2)+' m';
    set('[data-c=pan]', k.pan, fmt(k.pan) + '°'); set('[data-c=tilt]', k.tilt, fmt(k.tilt) + '°');
    for (const l of ['sup', 'inf', 'izq', 'der']) { const b = f.palas?.[l] ?? 90; set(`[data-pala=${l}]`, b, b >= 90 ? 'abierta' : fmt(b) + '°'); const q = f.cuchillas?.[l] ?? 0; set(`[data-cuch=${l}]`, q, q ? fmt(q * 100) + ' %' : 'fuera') }
    const mod = $('[data-f=modificador]'), opts = ['', ...F.ACCESORIOS[f.tipo]];
    mod.innerHTML = opts.map(o => `<option value="${o}">${o ? ({ gasa: 'Gasa', seda: 'Seda', snoot: 'Snoot' })[o] : 'Ninguno'}</option>`).join(''); mod.value = f.modificador?.tipo || '';
    set('[data-f=cct]', f.cct ?? 5600, fmt(f.cct ?? 5600) + ' K'); $('[data-f=filtro]').value = f.filtro || '';
    $('[data-o=color]').textContent = `Luz: ${fmt(F.cctEfectiva(f), 0)} K` + (f.filtro ? ` · el filtro deja pasar el ${fmt(100 * F.transmisionFiltro(f))} % de la luz` : '');
    $('[data-k=balance]').value = String(estado.camara.balance);
    const rb = estado.rebotes[0]; if (rb?.colocacion) { set('[data-rb=azimut]', rb.colocacion.azimut, fmt(rb.colocacion.azimut) + '°'); set('[data-rb=distancia]', rb.colocacion.distancia, fmt(rb.colocacion.distancia, 2) + ' m') }
    const vis = { posSujeto:k.referencia!=='fondo', posFondo:k.referencia==='fondo', rebote: !!rb?.activo, cct: !!cat.extensa && !cat.cctFija, halogena: !cat.extensa || !!cat.cctFija, carro: cat.carro, lampara: !!cat.lamparas, enfoque: f.tipo === 'recorte', palas: !!cat.palas, cuchillas: !!cat.cuchillas, accesorio: opts.length > 1, gobo: !!f.gobo, fondoColor: !FONDOS[estado.fondo], personas: !!estado.geometria?.personas?.length };
    $('[data-o=cctFija]').textContent = 'Temperatura nominal fija: ' + (cat.cctFija || 3200) + ' K';
    for (const el of $$('[data-solo]')) el.hidden = !vis[el.dataset.solo];
    $$('[data-lum]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lum === sel)));
    $('[data-k=modelo]').value = estado.modelo; $('[data-k=material]').value = estado.material; $('[data-k=fondo]').value = FONDOS[estado.fondo] ? estado.fondo : 'otro'; if (!FONDOS[estado.fondo]) $('[data-k=fondoColor]').value = estado.fondo;
    set('[data-giro]', estado.giroSujeto || 0, fmt(estado.giroSujeto || 0) + '°'); set('[data-sep]', estado.separacionGrupo, '×' + fmt(estado.separacionGrupo, 2));
    { const sp = $('[data-m=punto]'), pers = estado.geometria?.personas || [], firma = pers.map(p => p.id + p.nombre).join('|');
      if (sp.dataset.firma !== firma) { const val = sp.value; sp.querySelectorAll('[data-persona]').forEach(o => o.remove());
        for (const p of pers) { const o = new Option(p.nombre, p.id); o.dataset.persona = ''; sp.add(o) }
        sp.dataset.firma = firma; sp.value = [...sp.options].some(o => o.value === val) ? val : 'sujeto'; if (sp.value !== medida.punto) medida.punto = sp.value } }
    { const cs = estado.colocacionSujeto; set('[data-s=distanciaFondo]', cs.distanciaFondo, fmt(cs.distanciaFondo, 2) + ' m'); set('[data-s=lateral]', cs.lateral, fmt(cs.lateral, 2) + ' m'); set('[data-f=goboGiro]', f.goboGiro || 0, fmt(f.goboGiro || 0) + '°'); set('[data-f=iris]', f.iris || 0, f.iris ? 'cierra ' + fmt(f.iris * 100) + ' %' : 'abierto') } $('[data-f=gobo]').value = f.gobo || '';
    $('[data-k=rebote]').value = estado.rebotes[0]?.activo ? estado.rebotes[0].tipo : ''; set('[data-k=ambiente]', estado.ambiente || 0, fmt(estado.ambiente || 0) + ' lx');
    $('[data-k=diafragma]').value = String(estado.camara.diafragma); set('[data-k=ev]', estado.camara.ev, (estado.camara.ev > 0 ? '+' : '') + fmt(estado.camara.ev, 1) + ' EV');
  }
  function perfil() {
    const f = lum(sel), cv = $('.pl-chart'), dpr = Math.min(2, window.devicePixelRatio || 1), D = Math.max(0.3, F.vec.len(F.vec.sub(centro(), f.pos)));
    if (cv.clientWidth) { cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr) }
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, c = F.curvaPerfil(f, corte, undefined, D), px = n => n * dpr; $$('[data-corte]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.corte === corte)));
    g.clearRect(0, 0, W, H); g.font = px(11) + 'px JetBrains Mono, monospace'; const X = a => px(16) + (a + c.maxDeg) / (2 * c.maxDeg) * (W - px(32)), Y = y => H - px(18) - y * (H - px(30));
    g.strokeStyle = '#2c2f36'; g.lineWidth = 1; for (const y of [0, 0.1, 0.5, 1]) { g.beginPath(); g.moveTo(px(16), Y(y)); g.lineTo(W - px(16), Y(y)); g.stroke() }
    g.fillStyle = '#8e939d'; g.fillText('100 %', px(18), Y(1) - px(3)); g.fillText('50 %', px(18), Y(0.5) - px(3)); g.fillText('10 %', px(18), Y(0.1) - px(3));
    g.fillText('-' + fmt(c.maxDeg) + '°', px(16), H - px(4)); g.textAlign = 'right'; g.fillText(fmt(c.maxDeg) + '°', W - px(16), H - px(4)); g.textAlign = 'left';
    const linea = (i, color, w, dash) => { g.strokeStyle = color; g.lineWidth = w; g.setLineDash(dash); g.beginPath(); c.puntos.forEach((p, j) => j ? g.lineTo(X(p[0]), Y(p[i])) : g.moveTo(X(p[0]), Y(p[i]))); g.stroke(); g.setLineDash([]) };
    linea(1, '#8e939d', px(1.5), [px(5), px(4)]); linea(2, '#ff8a2a', px(2), []);
    const nota = f.modificador && F.DIFUSORES[f.modificador.tipo] ? ` Con difusor, la naranja es la luz que llega al sujeto (${fmt(D, 1)} m), difusor incluido.` : '';
    $('[data-o=haz]').textContent = (F.FOCOS[f.tipo].angular ? 'Distribución angular didáctica: perfil horizontal y vertical. ' : F.FOCOS[f.tipo].extensa ? 'Fuente extensa: emisión difusa (ley del coseno). ' : `Haz (50 %) ${fmt(c.beamDeg)}° · campo (10 %) ${fmt(c.fieldDeg)}°. `) + `Discontinua: óptica sola. Naranja: con palas, cuchillas y accesorios (relativo, no son lux).` + nota;
  }

  // Cambios rápidos de modelo: solo vale la última carga. El estado no cambia hasta que el modelo está listo.
  function ponerModelo(id) {
    if (!MODELOS[id]) return Promise.reject(new RangeError('Modelo desconocido: ' + id));
    const gen = ++genModelo; cargando = true; leer();
    const p = (async () => {
      if (!v) { estado.modelo = id; return }
      let e; try { e = await v.sujeto.cargar(id) } catch (err) { if (gen === genModelo && vivo) { cargando = false; $('.pl-hud').textContent = 'No se ha podido cargar el modelo. Vuelve a elegirlo para reintentar.' } throw err }
      if (!e || gen !== genModelo || !vivo) return;
      estado.modelo = id; estado.geometria = geoSujeto(); v.sujeto.ponerMaterial(estado.material);
      recolocar(); v.ponerVista(v.vista); cargando = false; pintar(); emitir();
    })();
    listo = p.catch(() => {}); return p;
  }

  // ---------- eventos ----------
  const cambio = () => { pintar(); emitir() };
  host.addEventListener('input', e => {
    const t = e.target, f = lum(sel), d = t.dataset;
    if (d.plantaK) { planta[d.plantaK] = t.value; dibujarPlanta(); return }
    if (d.f === 'nivel') f.nivel = +t.value;
    else if (d.f === 'carro') f.carro = +t.value;
    else if (d.f === 'enfoque') f.enfoque = +t.value;
    else if (d.f === 'goboGiro') f.goboGiro = +t.value;
    else if (d.f === 'iris') f.iris = +t.value;
    else if ('sep' in d) { estado.separacionGrupo = +t.value; if (v) { v.sujeto.separar(estado.separacionGrupo); if (v.sujeto.centro && estado.geometria) estado.geometria = geoSujeto() } }
    else if ('giro' in d) { estado.giroSujeto = +t.value; girarSujeto() }
    else if (d.s) { const prev = { ...estado.colocacionSujeto }; estado.colocacionSujeto[d.s] = +t.value; moverSujeto(prev) }
    else if (d.f === 'cct') f.cct = +t.value;
    else if (d.c) { col.get(sel)[d.c] = +t.value; aplicarColocacion(f, centro(), col.get(sel)) }
    else if (d.pala) f.palas = { ...(f.palas || {}), [d.pala]: +t.value };
    else if (d.cuch) f.cuchillas = { ...(f.cuchillas || {}), [d.cuch]: +t.value };
    else if (d.k === 'ev') estado.camara.ev = +t.value;
    else if (d.k === 'ambiente') estado.ambiente = +t.value;
    else if (d.rb) { const rb = estado.rebotes[0]; rb.colocacion = { ...(rb.colocacion || {}), [d.rb]: +t.value }; colocarRebote() }
    else return;
    pintar();
  }, opt);
  host.addEventListener('change', e => {
    const t = e.target, f = lum(sel), d = t.dataset;
    if (d.f === 'encendida') f.encendida = t.checked;
    else if (d.f === 'tipo') { f.tipo = t.value; normalizarTipo(f) }
    else if (d.f === 'lampara') f.lampara = t.value;
    else if (d.f === 'filtro') f.filtro = t.value || null;
    else if (d.f === 'gobo') f.gobo = t.value || null;
    else if (d.k === 'addLum') { if(t.value) agregarLuz(t.value); t.value=''; return }
    else if (d.k === 'nombreLum') { if (sel !== 'clave') f.nombre = t.value.trim().slice(0,36) || f.id }
    else if (d.k === 'seleccionLum') { if(lum(t.value)) sel=t.value; pintar(); return }
    else if (d.k === 'referencia') { const k=col.get(sel), c=centro(); if(t.value==='fondo'){k.lateral=f.pos[0];k.alFondo=f.pos[2]-PAPEL.zPared;k.referencia='fondo'}else{const dx=f.pos[0]-c[0],dz=f.pos[2]-c[2];k.azimut=deg(Math.atan2(dx,dz));k.distancia=Math.hypot(dx,dz);k.referencia='sujeto'} }
    else if (d.k === 'objetivo') { const k = col.get(sel); k.objetivo = t.value; k.pan = k.tilt = 0; aplicarColocacion(f, centro(), k) }
    else if (d.k === 'fondo') { estado.fondo = t.value === 'otro' ? $('[data-k=fondoColor]').value : t.value; v?.fondo(estado.fondo) }
    else if (d.k === 'fondoColor') { estado.fondo = t.value; v?.fondo(t.value) }
    else if (d.k === 'balance') estado.camara.balance = +t.value;
    else if (d.f === 'modificador') f.modificador = t.value ? (t.value === 'snoot' ? { tipo: 'snoot' } : { tipo: t.value, distancia: 0.6, tam: 1 }) : null;
    else if (d.k === 'modelo') { ponerModelo(t.value).catch(() => {}); return }
    else if (d.k === 'material') { estado.material = t.value; v?.sujeto.ponerMaterial(t.value) }
    else if (d.k === 'diafragma') estado.camara.diafragma = +t.value;
    else if (d.k === 'rebote') { const rb = estado.rebotes[0]; if (t.value && !rb.activo) rb.colocacion = null; rb.activo = !!t.value; if (t.value) rb.tipo = t.value; colocarRebote() }
    else if (d.k === 'haces') { if (v) { v.haces = t.checked; v.necesita = true } return }
    else if (d.k === 'limpio') { $('.pl-view').classList.toggle('pl-limpio', t.checked); if (v) { v.limpio = t.checked; v.necesita = true } return }
    else if (d.m) { medida[d.m] = t.value; leer(); return }
    cambio();
  }, opt);
  // Vista Plató: clic sobre un foco para seleccionarlo y arrastrar para moverlo por el plató a la misma altura.
  // Al empezar sobre un foco se desactiva el giro de la vista; los deslizadores se actualizan al mover.
  { const caja = $('.pl-canvasbox'); let arr = null, pend = 0, cuadro = 0;
    const ndc = e => { const r = caja.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1] };
    caja.addEventListener('pointerdown', e => {
      if (!v || v.vista !== 'plato' || e.button !== 0) return;
      const id = v.focoEn(...ndc(e)); if (!id || !lum(id)) return;
      arr = { id, x: e.clientX, y: e.clientY, movido: false }; v.controls.enabled = false; caja.setPointerCapture(e.pointerId);
      if (sel !== id) { sel = id; pintar() }
    }, { ...opt, capture: true });
    caja.addEventListener('pointermove', e => {
      if (!v || v.vista !== 'plato') return;
      if (!arr) { if (!pend && !e.buttons) pend = requestAnimationFrame(() => { pend = 0; caja.style.cursor = v.focoEn(...ndc(e)) ? 'grab' : '' }); return }
      if (!arr.movido && Math.hypot(e.clientX - arr.x, e.clientY - arr.y) < 4) return;
      arr.movido = true; caja.style.cursor = 'grabbing';
      const f = lum(arr.id), k = col.get(arr.id), p = f && k && v.puntoPlano(...ndc(e), f.pos[1]); if (!p) return;
      const x = clamp(p[0], -3.5, 3.5), z = clamp(p[1], PAPEL.zPared + 0.15, 4.2);
      if (k.referencia === 'fondo') { k.lateral = x; k.alFondo = z - PAPEL.zPared }
      else { const c = centro(), dx = x - c[0], dz = z - c[2]; k.azimut = deg(Math.atan2(dx, dz)); k.distancia = clamp(Math.hypot(dx, dz), 0.6, 4) }
      aplicarColocacion(f, centro(), k);
      if (!cuadro) cuadro = requestAnimationFrame(() => { cuadro = 0; cambio() });
    }, opt);
    const soltar = e => { if (!arr) return; if (v) v.controls.enabled = true; try { caja.releasePointerCapture(e.pointerId) } catch {} caja.style.cursor = 'grab'; const movido = arr.movido; arr = null; if (movido) cambio() };
    caja.addEventListener('pointerup', soltar, opt); caja.addEventListener('pointercancel', soltar, opt); }
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.vista && planta.abierta) abrirPlanta(false);
    if (b.dataset.vista) { $$('[data-vista]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); v?.ponerVista(b.dataset.vista) }
    if (b.hasAttribute('data-planta')) { abrirPlanta(!planta.abierta); return }
    if (b.hasAttribute('data-planta-png')) { descargarPNG(); return }
    if (b.hasAttribute('data-planta-pdf')) { descargarPDF(); return }
    if (b.hasAttribute('data-del-lum')) { eliminarLuz(); return }
    if (b.hasAttribute('data-giro-original')) { estado.giroSujeto = 0; girarSujeto(); cambio(); return }
    if (b.dataset.lum) { sel = b.dataset.lum; pintar() }
    if (b.dataset.corte) { corte = b.dataset.corte; perfil() }
    if (b.dataset.vista) leer();
  }, opt);

  // ---------- controlador (API) ----------
  const ctl = {
    listo: () => listo,
    cargando: () => cargando,
    getState: () => clon(estado),
    // Atómico: se valida todo sobre una copia y solo entonces se aplica. Ids fijos: clave, relleno, contraluz.
    setState(p = {}) {
      const cand = clon(estado), colCand = new Map([...col].map(([k, v]) => [k, { ...v }]));
      const num = (x, a, b, nombre) => { if (!Number.isFinite(+x)) throw new RangeError(nombre + ' no es un número'); return clamp(+x, a, b) };
      const vec3 = (x, nombre) => { if (!Array.isArray(x) || x.length !== 3 || !x.every(Number.isFinite)) throw new RangeError(nombre + ' debe ser [x, y, z]'); return x.slice() };
      if ('ambiente' in p) cand.ambiente = num(p.ambiente, 0, 2000, 'ambiente');
      if (p.camara) { if ('balance' in p.camara) { if (![3200, 5600].includes(+p.camara.balance)) throw new RangeError('Balance: 3200 o 5600'); cand.camara.balance = +p.camara.balance } if ('diafragma' in p.camara) cand.camara.diafragma = num(p.camara.diafragma, 1, 64, 'diafragma'); if ('ev' in p.camara) cand.camara.ev = num(p.camara.ev, -3, 3, 'ev') }
      if ('material' in p) { if (!MATERIALES[p.material]) throw new RangeError('Material desconocido: ' + p.material); cand.material = p.material }
      if ('fondo' in p) { if (!FONDOS[p.fondo] && !/^#[0-9a-f]{6}$/i.test(p.fondo)) throw new RangeError('Fondo: ' + Object.keys(FONDOS).join(', ') + ' o un color #rrggbb'); cand.fondo = p.fondo }
      if ('separacionGrupo' in p) cand.separacionGrupo = num(p.separacionGrupo, 0.6, 2, 'separacionGrupo');
      if ('giroSujeto' in p) cand.giroSujeto = num(p.giroSujeto, -180, 180, 'giroSujeto');
      if (p.colocacionSujeto) { const cs = p.colocacionSujeto; cand.colocacionSujeto = { lateral: 'lateral' in cs ? num(cs.lateral, -1.2, 1.2, 'lateral') : cand.colocacionSujeto.lateral, distanciaFondo: 'distanciaFondo' in cs ? num(cs.distanciaFondo, 1, 3.8, 'distanciaFondo') : cand.colocacionSujeto.distanciaFondo } }
      if ('modelo' in p && !MODELOS[p.modelo]) throw new RangeError('Modelo desconocido: ' + p.modelo);
      for (const q of p.luminarias || []) {
        if (!cand.luminarias.some(f => f.id === q.id)) {
          const nueva = estadoBase(true).luminarias.find(f=>f.id===q.id);
          if (!nueva) throw new RangeError('Luminaria no válida: ' + q.id);
          if(q.encendida===false) continue;
          cand.luminarias.push(nueva); const c=cand.geometria?.centro||F.SUJETO.centro; colCand.set(q.id,colocacionDe(nueva,c));
        }
        if (q.quitar) throw new RangeError('No se pueden quitar luminarias: usa encender(id, false)');
        const f = cand.luminarias.find(l => l.id === q.id);
        if ('tipo' in q) { if (!F.FOCOS[q.tipo]) throw new RangeError('Luminaria desconocida: ' + q.tipo); f.tipo = q.tipo }
        if ('encendida' in q) f.encendida = !!q.encendida;
        if ('nivel' in q) f.nivel = num(q.nivel, 0, 100, 'nivel');
        if ('carro' in q && q.carro != null) f.carro = num(q.carro, 0, 1, 'carro');
        if ('enfoque' in q) f.enfoque = num(q.enfoque, 0, 1, 'enfoque');
        if ('cct' in q) f.cct = q.cct == null ? null : num(q.cct, 2700, 6500, 'cct');
        if ('iris' in q) { if (+q.iris && (q.tipo ?? f.tipo) !== 'recorte') throw new RangeError('Solo el recorte tiene iris'); f.iris = num(q.iris, 0, 0.9, 'iris') }
        if ('goboGiro' in q) f.goboGiro = num(q.goboGiro, 0, 180, 'goboGiro');
        if ('gobo' in q) { if (q.gobo && !F.GOBOS[q.gobo]) throw new RangeError('Gobo desconocido: ' + q.gobo); if (q.gobo && (q.tipo ?? f.tipo) !== 'recorte') throw new RangeError('Solo el recorte admite gobo'); f.gobo = q.gobo || null }
        if ('filtro' in q) { if (q.filtro && !F.FILTROS[q.filtro]) throw new RangeError('Filtro desconocido: ' + q.filtro); f.filtro = q.filtro || null }
        if ('lampara' in q) { if (!['estrecha', 'media', 'ancha'].includes(q.lampara)) throw new RangeError('Lámpara no válida'); f.lampara = q.lampara }
        if (q.palas) for (const [l, b] of Object.entries(q.palas)) { if (!['sup', 'inf', 'izq', 'der'].includes(l)) throw new RangeError('Pala no válida: ' + l); f.palas = { ...(f.palas || {}), [l]: num(b, -90, 90, 'pala') } }
        if (q.cuchillas) for (const [l, b] of Object.entries(q.cuchillas)) { if (!['sup', 'inf', 'izq', 'der'].includes(l)) throw new RangeError('Cuchilla no válida: ' + l); f.cuchillas = { ...(f.cuchillas || {}), [l]: num(b, 0, 0.5, 'cuchilla') } }
        if ('modificador' in q) { const m = q.modificador; if (m && !F.admite(f.tipo, m.tipo)) throw new RangeError(`${F.FOCOS[f.tipo].nombre} no admite ${m.tipo}`); f.modificador = m ? (m.tipo === 'snoot' ? { tipo: 'snoot' } : { tipo: m.tipo, distancia: num(m.distancia ?? 0.6, 0.2, 2, 'distancia del difusor'), tam: num(m.tam ?? 1, 0.3, 2, 'tamaño del difusor') }) : null }
        normalizarTipo(f);
        if (q.pos) f.pos = vec3(q.pos, 'pos'); if (q.apunta) f.apunta = vec3(q.apunta, 'apunta');
        if (F.vec.len(F.vec.sub(f.apunta, f.pos)) < 1e-6) throw new RangeError('apunta no puede coincidir con pos');
        if (q.pos || q.apunta) colCand.set(f.id, colocacionDe(f, cand.geometria?.centro || F.SUJETO.centro));
      }
      for (const q of p.rebotes || []) { const r = cand.rebotes.find(x => x.id === q.id); if (!r) throw new RangeError('Rebote desconocido: ' + q.id); if ('tipo' in q && !F.REBOTES[q.tipo]) throw new RangeError('Tipo de rebote no válido'); if ('tipo' in q) r.tipo = q.tipo; if ('activo' in q) { if (q.activo && !r.activo) r.colocacion = null; r.activo = !!q.activo } if (q.colocacion) r.colocacion = { azimut: num(q.colocacion.azimut ?? r.colocacion?.azimut ?? 45, -180, 180, 'azimut'), distancia: num(q.colocacion.distancia ?? r.colocacion?.distancia ?? 0.9, 0.4, 3, 'distancia') } }
      const prevS = { ...estado.colocacionSujeto }, giroAntes = estado.giroSujeto; estado = cand; for (const [k, v2] of colCand) col.set(k, v2); moverSujeto(prevS, !!p.colocacionSujeto); if (estado.giroSujeto !== giroAntes) girarSujeto(); if (v && v.sujeto.separacion !== estado.separacionGrupo) { v.sujeto.separar(estado.separacionGrupo); if (v.sujeto.centro && estado.geometria) estado.geometria = geoSujeto() } colocarRebote();
      if (p.material) v?.sujeto.ponerMaterial(p.material);
      v?.fondo(estado.fondo);
      if (p.modelo && p.modelo !== estado.modelo) ponerModelo(p.modelo).catch(() => {});
      cambio(); return clon(estado);
    },
    reset() { estado = estadoBase(); siguienteLum = 1; medida.fuente = 'todas'; v?.girarSujeto(0); v?.sujeto.separar(1); v?.moverSujeto(0, PAPEL.zPared + estado.colocacionSujeto.distanciaFondo); if (v?.sujeto.centro) estado.geometria = geoSujeto(); col.clear(); for (const f of estado.luminarias) col.set(f.id, colocacionDe(f, F.SUJETO.centro)); sel = 'clave'; v?.sujeto.ponerMaterial('original'); v?.fondo('blanco'); ponerModelo(estado.modelo).catch(() => {}); pintar(); return clon(estado) },
    encender(id, on) { const f = lum(id); if (!f) throw new RangeError('Fuente desconocida: ' + id); f.encendida = !!on; cambio() },
    medir: (punto = 'sujeto', fuente = 'todas') => F.medir(estado, punto, fuente),
    lecturaF: E => lecturaF(E),
    getMetrics: () => F.metricas(estado),
    on(ev, fn) { if (ev === 'change') oyentes.add(fn) },
    off(ev, fn) { if (ev === 'change') oyentes.delete(fn) },
    desmontar() { vivo = false; genModelo++; ac.abort(); oyentes.clear(); v?.desmontar(); host.innerHTML = '' },
    _visor: v
  };
  if (v) v.arrancar();
  ponerModelo(estado.modelo).catch(() => {});
  return ctl;
}
