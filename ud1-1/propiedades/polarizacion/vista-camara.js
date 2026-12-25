// MTA LAB · Ángulo de Brewster: esquema de reflexión, sin recrear una fotografía.
// Las fotografías reales se encuentran en su propio montaje.
import {ANCHO,ALTO,dibujarEsquema,anguloDesdePunto} from './esquema-camara.js';
export {componerFoto as componerCapas} from './imagen.js'; // compatibilidad con pruebas previas
const limitar=(x,max)=>Math.max(0,Math.min(max,x));
export function crearVista(host,api){
  host.innerHTML=`
    <canvas class="pol-cam-esquema" width="${ANCHO*2}" height="${ALTO*2}" role="slider" aria-label="Ángulo de la cámara respecto a la normal" aria-valuemin="0" aria-valuemax="75" tabindex="0"></canvas>
    <div class="pol-ref-mando">
      <div class="pol-ref-filtro">
        <div class="pol-foto-anillo pol-ref-anillo" role="slider" aria-label="Giro del filtro polarizador" aria-valuemin="0" aria-valuemax="180" tabindex="0"><div class="pol-foto-cristal"><div class="pol-foto-eje"></div></div></div>
        <div><strong data-ref-giro>0°</strong><small>Gira el filtro</small></div>
      </div>
      <div class="pol-ref-comparacion">
        <h3>Reflejo que llega a la cámara</h3>
        <div class="pol-ref-etiqueta"><span>Sin filtro</span><strong>100 %</strong></div>
        <div class="pol-ref-medidor" aria-hidden="true"><div class="pol-ref-barra pol-ref-total"></div></div>
        <div class="pol-ref-etiqueta"><span data-ref-label>Con filtro</span><strong data-ref-pct>—</strong></div>
        <div class="pol-ref-medidor" role="meter" aria-label="Porcentaje de reflejo que llega a la cámara" aria-valuemin="0" aria-valuemax="100"><div class="pol-ref-barra" data-ref-barra></div></div>
        <small>Comparación para el mismo ángulo de incidencia.</small>
      </div>
    </div>`;
  const q=s=>host.querySelector(s), esquema=q('canvas'),anillo=q('.pol-ref-anillo'),eje=q('.pol-foto-eje'),medidor=q('[role=meter]');
  const g=esquema.getContext('2d');g.setTransform(2,0,0,2,0,0);
  let estado=api.getEstado(),fisica=api.getFisica(),activo=false,dragCam=null,dragFiltro=null;const abort=new AbortController();
  const on=(el,n,f)=>el.addEventListener(n,f,{signal:abort.signal});
  function dibujar(){
    if(!activo)return;
    const c=estado.camara,p=limitar(fisica.camara.reflejoRestante*100,100);
    dibujarEsquema(g,c);
    const bg=api.bloqueado('camara.theta'),bf=api.bloqueado('camara.filtro')||!c.conFiltro;
    esquema.setAttribute('aria-valuenow',String(c.theta));esquema.setAttribute('aria-disabled',String(bg));esquema.tabIndex=bg?-1:0;
    anillo.setAttribute('aria-valuenow',String(c.filtro));anillo.setAttribute('aria-disabled',String(bf));anillo.tabIndex=bf?-1:0;
    eje.style.transform='rotate('+(-c.filtro)+'deg)';anillo.classList.toggle('sin-filtro',!c.conFiltro);
    q('[data-ref-giro]').textContent=c.filtro+'°';q('[data-ref-label]').textContent=c.conFiltro?'Con filtro':'Filtro retirado';
    q('[data-ref-pct]').textContent=Math.round(p)+' %';q('[data-ref-barra]').style.width=p+'%';medidor.setAttribute('aria-valuenow',String(Math.round(p)));
  }
  function moverCamara(e){
    if(api.bloqueado('camara.theta'))return;
    const b=esquema.getBoundingClientRect(),theta=anguloDesdePunto(estado.camara.medio,(e.clientX-b.left)*ANCHO/b.width,(e.clientY-b.top)*ALTO/b.height);
    if(theta!==null)api.emitir('camara.theta',Math.round(theta*2)/2);
  }
  function moverFiltro(e){
    if(!estado.camara.conFiltro||api.bloqueado('camara.filtro'))return;const b=anillo.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;
    if(Math.hypot(x,y)<5)return;const a=Math.atan2(-y,x)*180/Math.PI;api.emitir('camara.filtro',Math.round((a%180+180)%180));
  }
  on(esquema,'pointerdown',e=>{if(api.bloqueado('camara.theta'))return;dragCam=e.pointerId;esquema.setPointerCapture(e.pointerId);moverCamara(e)});
  on(esquema,'pointermove',e=>{if(dragCam===e.pointerId)moverCamara(e)});
  for(const n of ['pointerup','pointercancel','lostpointercapture'])on(esquema,n,()=>{dragCam=null});
  on(anillo,'pointerdown',e=>{if(!estado.camara.conFiltro||api.bloqueado('camara.filtro'))return;dragFiltro=e.pointerId;anillo.setPointerCapture(e.pointerId);moverFiltro(e)});
  on(anillo,'pointermove',e=>{if(dragFiltro===e.pointerId)moverFiltro(e)});
  for(const n of ['pointerup','pointercancel','lostpointercapture'])on(anillo,n,()=>{dragFiltro=null});
  function teclado(el,control,max,paso){on(el,'keydown',e=>{const delta={ArrowLeft:-paso,ArrowDown:-paso,ArrowRight:paso,ArrowUp:paso,PageDown:-10,PageUp:10}[e.key];if(delta===undefined&&!['Home','End'].includes(e.key))return;e.preventDefault();if(api.bloqueado(control)||(control==='camara.filtro'&&!estado.camara.conFiltro))return;const v=estado.camara[control.split('.')[1]];api.emitir(control,e.key==='Home'?0:e.key==='End'?max:limitar(v+delta,max))})}
  teclado(esquema,'camara.theta',75,.5);teclado(anillo,'camara.filtro',180,1);
  return {actualizar(e,f){estado=e;fisica=f;dibujar()},activar(si){activo=si;if(si)dibujar()},redimensionar(){},desmontar(){abort.abort();host.replaceChildren()}};
}
