// MTA LAB · Fotografías reales · dos tomas alineadas, sin medición del ángulo de incidencia.
import { componerTomas } from './imagen.js';
const W = 900, H = 600;
const ESCENAS = {
  objetos: { nombre: 'Reflejos sobre objetos', autor: 'Thskyt', detalle: 'Observa la pantalla del teléfono y el ratón.', nota: 'CC BY 3.0', urls: [
    ['Toma 0°', 'https://commons.wikimedia.org/wiki/File:Pol_filter_0_degrees.jpg'],
    ['Toma 90°', 'https://commons.wikimedia.org/wiki/File:Pol_filter_90_degrees.jpg'],
    ['Licencia CC BY 3.0', 'https://creativecommons.org/licenses/by/3.0/']
  ] },
  agua: { nombre: 'Agua y superficies húmedas', autor: 'Andrew Norman', detalle: 'Observa los reflejos en el barro húmedo.', nota: 'Dominio público', urls: [
    ['Fotografía original', 'https://commons.wikimedia.org/wiki/File:Mudflats-polariser.jpg']
  ] }
};
export function crearVista(host, api) {
  host.innerHTML = `
    <div class="pol-foto-visor">
      <div class="pol-foto-marco">
        <canvas width="${W}" height="${H}" tabindex="0" aria-label="Fotografía interactiva. Mantén pulsada la imagen o la barra espaciadora para comparar sin filtro."></canvas>
        <span class="pol-foto-estado" aria-hidden="true"></span>
        <div class="pol-foto-carga" role="status" hidden></div>
      </div>
      <button type="button" class="pol-foto-comparar" aria-pressed="false">Comparar sin filtro</button>
    </div>
    <div class="pol-foto-mando">
      <div class="pol-foto-anillo" role="slider" aria-label="Giro del filtro fotográfico" aria-valuemin="0" aria-valuemax="180" aria-valuenow="0" tabindex="0">
        <div class="pol-foto-cristal"><div class="pol-foto-eje"></div></div>
      </div>
      <strong class="pol-foto-grados">0°</strong><small>Gira el filtro</small>
      <p class="pol-foto-observar"></p>
    </div>
    <div class="pol-foto-notas">
      <p>Giros intermedios calculados a partir de dos fotografías reales. La vista sin filtro es una estimación con exposición compensada.<span class="pol-foto-agua" hidden> Las tomas de agua tienen exposiciones diferentes: comparación solo visual.</span></p>
      <details><summary>Créditos de las fotografías</summary><p class="pol-foto-autor"></p><div class="pol-foto-fuentes"></div><p>Imágenes alineadas, recortadas y adaptadas para MTA LAB. <a class="pol-foto-creditos" target="_blank" rel="noopener">Créditos y modificaciones</a>.</p></details>
    </div>`;
  const q = s => host.querySelector(s), canvas = q('canvas'), g = canvas.getContext('2d'), img = g.createImageData(W,H);
  const anillo = q('.pol-foto-anillo'), eje = q('.pol-foto-eje'), carga = q('.pol-foto-carga'), estadoVisual = q('.pol-foto-estado'), boton = q('.pol-foto-comparar');
  q('.pol-foto-creditos').href = new URL('./recursos/CREDITOS.md', import.meta.url).href;
  const abort = new AbortController(), cache = new Map(), on = (el,n,f) => el.addEventListener(n,f,{signal:abort.signal});
  let state = api.getEstado(), activo = false, destruido = false, raf = 0, drag = null, pulsado = false, comparar = false;
  let escenaActual = null, capas = null, pendiente = null;
  function cargarFoto(escena, giro) {
    return new Promise((resolve,reject) => {
      const foto = new Image();
      foto.onload = () => {
        try {
          const aux = document.createElement('canvas'); aux.width = W; aux.height = H;
          const ctx = aux.getContext('2d', {willReadFrequently:true});
          ctx.drawImage(foto,0,0,W,H); resolve(ctx.getImageData(0,0,W,H).data);
        } catch(e) { reject(e) }
      };
      foto.onerror = () => reject(new Error('No se pudo cargar la fotografía.'));
      foto.src = new URL('./recursos/'+escena+'_'+giro+'.jpg',import.meta.url).href;
    });
  }
  function cargarPareja(escena) {
    if (!cache.has(escena)) cache.set(escena, Promise.all([cargarFoto(escena,0),cargarFoto(escena,90)]).catch(e=>{cache.delete(escena);throw e}));
    return cache.get(escena);
  }
  function fuentes(escena) {
    const s = ESCENAS[escena]; q('.pol-foto-observar').textContent = s.detalle;
    q('.pol-foto-autor').textContent = s.autor+' · '+s.nota;
    q('.pol-foto-agua').hidden = escena !== 'agua';
    const links = q('.pol-foto-fuentes'); links.replaceChildren();
    for (const [label,url] of s.urls) { const a = document.createElement('a'); a.href=url; a.textContent=label; a.target='_blank'; a.rel='noopener'; links.append(a) }
  }
  function seleccionar(escena) {
    escenaActual = escena; capas = null; comparar = false; pulsado = false;
    canvas.style.visibility = 'hidden'; carga.hidden = false; carga.textContent = 'Cargando fotografías…';
    fuentes(escena);
    const solicitud = pendiente = cargarPareja(escena);
    solicitud.then(datos => {
      if (destruido || pendiente !== solicitud || escenaActual !== escena) return;
      capas = datos; carga.hidden = true; canvas.style.visibility = ''; pintar();
    }).catch(() => {
      if (destruido || pendiente !== solicitud) return;
      carga.textContent = 'No se pudieron cargar las fotografías.';
      const retry=document.createElement('button');retry.type='button';retry.textContent='Reintentar';retry.onclick=()=>seleccionar(escena);carga.append(retry);
    });
  }
  function pintar() {
    if (!activo || destruido) return;
    const c = state.fotografia;
    if (escenaActual !== c.escena) seleccionar(c.escena);
    const sin = !c.conFiltro || comparar || pulsado, giro = c.filtro, disabled = !c.conFiltro || api.bloqueado('fotografia.filtro');
    eje.style.transform = 'rotate('+(-giro)+'deg)';
    anillo.classList.toggle('sin-filtro',sin); anillo.setAttribute('aria-valuenow',String(giro)); anillo.setAttribute('aria-disabled',String(disabled)); anillo.tabIndex = disabled ? -1 : 0;
    q('.pol-foto-grados').textContent = giro+'°'; boton.disabled = !c.conFiltro; boton.setAttribute('aria-pressed',String(comparar||pulsado));
    boton.textContent = comparar ? 'Volver al filtro' : 'Comparar sin filtro';
    estadoVisual.textContent = sin ? 'Sin filtro · estimación' : (giro===0||giro===90||giro===180) ? 'Toma real · '+(giro===180?0:giro)+'°' : 'Giro simulado · '+giro+'°';
    if (!capas) return;
    componerTomas(capas[0],capas[1],sin?null:giro,{destino:img.data}); g.putImageData(img,0,0);
  }
  function pedirDibujo() { if(activo&&!destruido&&!raf) raf=requestAnimationFrame(()=>{raf=0;pintar()}) }
  function girar(e) {
    if (!state.fotografia.conFiltro || api.bloqueado('fotografia.filtro')) return;
    const b = anillo.getBoundingClientRect(), x=e.clientX-b.left-b.width/2, y=e.clientY-b.top-b.height/2;
    if (Math.hypot(x,y)<8) return;
    api.emitir('fotografia.filtro', Math.round((Math.atan2(-y,x)*180/Math.PI%180+180)%180));
  }
  on(anillo,'pointerdown',e=>{if(!state.fotografia.conFiltro||api.bloqueado('fotografia.filtro'))return;drag=e.pointerId;anillo.setPointerCapture(e.pointerId);girar(e)});
  on(anillo,'pointermove',e=>{if(e.pointerId===drag)girar(e)});
  for(const n of ['pointerup','pointercancel','lostpointercapture'])on(anillo,n,()=>{drag=null});
  on(anillo,'keydown',e=>{const delta={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1,PageDown:-10,PageUp:10}[e.key];if(delta===undefined&&!['Home','End'].includes(e.key))return;e.preventDefault();if(!state.fotografia.conFiltro||api.bloqueado('fotografia.filtro'))return;api.emitir('fotografia.filtro',e.key==='Home'?0:e.key==='End'?180:Math.max(0,Math.min(180,state.fotografia.filtro+delta)))});
  on(boton,'click',()=>{comparar=!comparar;pulsado=false;pedirDibujo()});
  on(canvas,'pointerdown',e=>{if(!state.fotografia.conFiltro)return;pulsado=true;canvas.setPointerCapture(e.pointerId);pedirDibujo()});
  for(const n of ['pointerup','pointercancel','lostpointercapture'])on(canvas,n,()=>{pulsado=false;pedirDibujo()});
  on(canvas,'keydown',e=>{if(e.code==='Space'){e.preventDefault();if(state.fotografia.conFiltro){pulsado=true;pedirDibujo()}}});
  on(canvas,'keyup',e=>{if(e.code==='Space'){e.preventDefault();pulsado=false;pedirDibujo()}});
  on(canvas,'blur',()=>{pulsado=false;pedirDibujo()});
  return {
    actualizar(e) { if(state.fotografia.conFiltro!==e.fotografia.conFiltro) {comparar=false;pulsado=false} state=e;pedirDibujo() },
    activar(si) {if(activo===si)return;activo=si;if(si)pedirDibujo();else{comparar=false;pulsado=false;if(raf){cancelAnimationFrame(raf);raf=0}}},
    redimensionar() {}, 
    desmontar(){destruido=true;if(raf)cancelAnimationFrame(raf);abort.abort();cache.clear();capas=null;host.replaceChildren()}
  };
}
