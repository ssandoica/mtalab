import {ESCENAS_LUZ} from '../lab.js';
import * as F from '../fisica.js';
import {poblacion,COLORES} from './microscopia.js';

const commons='https://commons.wikimedia.org/wiki/File:';
const cc='https://creativecommons.org/licenses/';
const pd='https://creativecommons.org/publicdomain/mark/1.0/';
const local=id=>new URL('./fotos/'+id+'.jpg',import.meta.url).href;
export const FOTOS=Object.freeze({
 sol:{nombre:'Soleado',src:local('sol'),alt:'Parque soleado con árboles, bancos y sombras',autor:'MoWePhoto.de',fuente:commons+'Sunny_Day_at_Planten_un_Blomen.jpg',licencia:'CC BY 2.0',licenciaUrl:cc+'by/2.0/'},
 interior:{nombre:'Interior',src:new URL('../../propiedades/polarizacion/recursos/objetos_0.jpg',import.meta.url).href,alt:'Objetos cotidianos: móvil, ratón, cables y cajas de colores',autor:'Thskyt',fuente:commons+'Pol_filter_0_degrees.jpg',licencia:'CC BY 3.0',licenciaUrl:cc+'by/3.0/'},
 atardecer:{nombre:'Atardecer',src:local('atardecer'),alt:'Parque junto al agua al atardecer, con árboles a contraluz',autor:'Thechrisnat',fuente:commons+'Parksunset.jpg',licencia:'CC BY-SA 4.0',licenciaUrl:cc+'by-sa/4.0/'},
 luna:{nombre:'Noche con luna',src:local('luna'),alt:'Montañas nevadas y bosque iluminados por la luna',autor:'NPS / Patrick Myers',fuente:commons+'Snowy_Forest,_Dunes,_and_Cleveland_Peak_(49563405122).jpg',licencia:'Dominio público (NPS)',licenciaUrl:pd},
 estrellas:{nombre:'Noche sin luna',src:local('estrellas'),alt:'Cielo estrellado sobre las dunas y montañas de Great Sand Dunes',autor:'NPS / Patrick Myers',fuente:commons+'Big_Dipper_Constellation_Over_Dunes_(38836718054).jpg',licencia:'Dominio público (NPS)',licenciaUrl:pd}
});
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export function escenaPara(luminancia,anterior='interior'){
 return Object.keys(ESCENAS_LUZ).find(id=>ESCENAS_LUZ[id]===luminancia)??anterior;
}
// Mapa de actividad calculado por la física (fisica.retina.mapaActividad = mapaActividad(L) de fisica.js).
export function datosMapa(f,L){
 return f.retina?.mapaActividad??F.mapaActividad(L);
}
// Parámetros GRÁFICOS sin unidades físicas: no son predicción de agudeza ni exposición.
export function aspecto(f,comparando=false){
 const v=f.vision,c=clamp(v.pesoConos),ag=clamp(v.agudeza);
 const brillo=.70+.30*c+.12*clamp(f.adaptacion?.total??0);
 return comparando?{saturacion:1,periferiaBlur:0,centroBlur:0,brillo:1,centroBrillo:1}:
 {saturacion:clamp(v.saturacion),periferiaBlur:.45+.85*(1-ag),centroBlur:3.1*(1-c),brillo:clamp(brillo),centroBrillo:clamp(brillo*(.30+.70*c))};
}
// Muestras del centro a la periferia: mismo mosaico y mismas actividades del motor.
export const ZONAS_TIRA=Object.freeze([0,.5,2,4,8,12]);
export function celdasZona(map,e,n=30){
 const m=map.muestras.reduce((a,b)=>Math.abs(a.e-e)<=Math.abs(b.e-e)?a:b);
 return poblacion(F.mosaico(e),n).map(id=>({id,actividad:id==='baston'?m.bastones:m.conos}));
}
function colorCelda(id,actividad){
 const rgb=COLORES[id],tono=[rgb>>16&255,rgb>>8&255,rgb&255],v=Math.pow(clamp(actividad),.48);
 return 'rgb('+tono.map((c,i)=>Math.round([32,36,40][i]+v*(c-[32,36,40][i]))).join(',')+')';
}
function celda(ctx,id,actividad,x,y){
 const baston=id==='baston',c=colorCelda(id,actividad),v=clamp(actividad);
 ctx.save();ctx.translate(x,y);
 // Dibujos de los fotorreceptores en vista oblicua esquemática: cono cónico, bastón cilíndrico.
 ctx.fillStyle=c;ctx.strokeStyle=v>0?c:'#43505a';ctx.lineWidth=1.2;
 if(baston){ctx.beginPath();ctx.roundRect(-3,-13,6,16,2);ctx.fill();ctx.stroke()}
 else{ctx.beginPath();ctx.moveTo(-2,-13);ctx.quadraticCurveTo(-3,-6,-6,2);ctx.quadraticCurveTo(0,6,6,2);ctx.quadraticCurveTo(3,-6,2,-13);ctx.closePath();ctx.fill();ctx.stroke()}
 ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(0,6,baston?3:4,3.8,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(0,9);ctx.lineTo(0,12);ctx.stroke();
 if(v>0.02){ctx.strokeStyle='rgba(255,255,255,'+(.14+.24*Math.sqrt(v))+')';ctx.beginPath();ctx.moveTo(-1.5,-11);ctx.lineTo(-1.5,0);ctx.stroke()}
 ctx.restore();
}
export function pintarTira(host,map,seleccion){
 for(const b of host.querySelectorAll('[data-muestra-retina]')){
  const e=+b.dataset.muestraRetina,canvas=b.querySelector('canvas'),ctx=canvas.getContext('2d');if(!ctx)continue;
  const ids=celdasZona(map,e),w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);ctx.fillStyle='#111b23';ctx.fillRect(0,0,w,h);
  ids.forEach(({id,actividad},i)=>celda(ctx,id,actividad,12+(i%6)*23+((Math.floor(i/6)%2)*3),17+Math.floor(i/6)*30));
  b.setAttribute('aria-pressed',String(seleccion===e));
 }
}
export const HTML_ACTIVIDAD=`<section class="retina-actividad" aria-label="Actividad de la retina y percepción visual">
 <div class="retina-scene-selector" role="group" aria-label="Escena fotográfica">${Object.entries(FOTOS).map(([id,f])=>`<button data-luz="${id}" aria-pressed="false">${f.nombre}</button>`).join('')}</div>
 <div class="retina-activity-grid">
  <div class="retina-scene-card">
   <div class="retina-title"><h3>Así ves la escena</h3><span id="foto-label"></span></div>
   <div class="retina-photo" id="retina-photo" tabindex="0" role="group" aria-label="Punto de mirada. Pulsa en la foto o usa las flechas del teclado para moverlo.">
    <img id="escena-vision" alt=""><img id="escena-centro" alt="" aria-hidden="true"><span class="retina-gaze" aria-hidden="true"><span>Centro</span></span><span class="retina-periferia" aria-hidden="true"><span>Periferia</span></span>
    <p id="retina-foto-error" hidden>Fotografía no disponible.</p>
   </div>
   <div class="retina-photo-actions"><span class="small">Pulsa sobre la foto para cambiar dónde miras.</span><button id="mirada-centro">Centrar mirada</button><button id="foto-normal" aria-pressed="false">Ver foto original</button></div>
   <p class="credit" id="foto-credito"></p>
  </div>
  <div class="retina-map-card">
   <div class="retina-title"><h3>Fotorreceptores activos</h3></div>
   <div class="retina-map-labels"><span>Centro de la fóvea</span><span>Hacia la periferia →</span></div>
   <div id="retina-tira" class="retina-tira" role="group" aria-label="Muestras de la retina; pulsa para seleccionar una zona">
    ${ZONAS_TIRA.map(e=>`<button class="retina-muestra" data-muestra-retina="${e}" aria-pressed="false" aria-label="Seleccionar zona a ${String(e).replace('.',',')} milímetros del centro"><canvas width="148" height="152" aria-hidden="true"></canvas><span>${String(e).replace('.',',')} mm</span></button>`).join('')}
   </div>
   <div class="legend retina-map-legend"><span><i style="background:#e98b85"></i>Cono rojo</span><span><i style="background:#91ce96"></i>Cono verde</span><span><i style="background:#83aeea"></i>Cono azul</span><span><i style="background:#d9cdb5"></i>Bastón</span><span><i style="background:#202428;border:1px solid #536775"></i>Inactivo</span></div>
   <p class="retina-map-status" id="retina-mapa-estado" role="status"></p>
   <p class="small">Pulsa una muestra para seleccionar la zona. Brillo = actividad relativa de cada célula; muestras ampliadas, separación no a escala.</p>
  </div>
 </div>
 <p class="small retina-activity-note">Fotografías reales con exposición propia. La luminancia de cada escena es un valor del modelo, no una medición de la foto. Percepción y actividad ilustrativas.</p>
 </section>`;
export function crearActividad(host,onZona=()=>{}){
 const $=s=>host.querySelector(s), foto=$('#retina-photo'),base=$('#escena-vision'),centro=$('#escena-centro'),tira=$('#retina-tira'),error=$('#retina-foto-error');
 let escena='interior',cargada=null,x=50,y=50,ultimaL=null,ultimaZona=null,ultimoEstado='',comparando=false;
 function mirada(nx,ny){x=clamp(nx,5,95);y=clamp(ny,8,92);foto.style.setProperty('--mirada-x',x+'%');foto.style.setProperty('--mirada-y',y+'%');foto.style.setProperty('--periferia-x',(x>57?x-29:x+29)+'%');foto.style.setProperty('--periferia-y',y+'%');foto.dataset.miradaAbajo=String(y>74)}
 function punto(ev){const b=foto.getBoundingClientRect();if(b.width&&b.height)mirada(100*(ev.clientX-b.left)/b.width,100*(ev.clientY-b.top)/b.height)}
 foto.addEventListener('pointerdown',punto);
 foto.addEventListener('keydown',ev=>{const d={ArrowLeft:[-5,0],ArrowRight:[5,0],ArrowUp:[0,-5],ArrowDown:[0,5]}[ev.key];if(d){ev.preventDefault();mirada(x+d[0],y+d[1])}});
 $('#mirada-centro').onclick=()=>mirada(50,50);for(const b of tira.querySelectorAll('[data-muestra-retina]'))b.onclick=()=>onZona(+b.dataset.muestraRetina);mirada(50,50);
 base.onerror=()=>{error.hidden=false};base.onload=()=>{error.hidden=true};
 function actualizar(e,f){
  escena=escenaPara(e.luminancia,escena);
  if(cargada!==escena){const p=FOTOS[escena];cargada=escena;error.hidden=true;base.alt=p.alt;base.src=p.src;centro.src=p.src;
   const a=document.createElement('a'),b=document.createElement('a');for(const link of [a,b]){link.target='_blank';link.rel='noopener noreferrer'}
   a.href=p.fuente;a.textContent=p.autor;b.href=p.licenciaUrl;b.textContent=p.licencia;
   $('#foto-credito').replaceChildren('Foto: ',a,' · ',b,' · recorte de visualización y simulación.');
  }
  comparando=$('#foto-normal').getAttribute('aria-pressed')==='true';
  const p=aspecto(f,comparando);
  const k=JSON.stringify(p);
  if(k!==ultimoEstado){ultimoEstado=k;base.style.filter=`saturate(${p.saturacion*(comparando?1:.75)}) blur(${p.periferiaBlur}px) brightness(${p.brillo})`;
   centro.style.filter=`saturate(${p.saturacion}) blur(${p.centroBlur}px) brightness(${p.centroBrillo})`;centro.hidden=comparando;foto.dataset.comparando=String(comparando)}
  $('#foto-label').textContent=comparando?'Foto original':({fotopica:'Fotópica',mesopica:'Mesópica',escotopica:'Escotópica'})[f.vision.regimen];
  if(e.luminancia!==ultimaL||e.zonaRetina!==ultimaZona){
   ultimaL=e.luminancia;ultimaZona=e.zonaRetina;const map=datosMapa(f,e.luminancia);
   pintarTira(tira,map,e.zonaRetina);
   const resumen=map.resumen, texto=resumen.centroApagado?'El centro apenas responde. Mira un poco de reojo para aprovechar los bastones.':resumen.zonaActiva==='centro'?'Predomina el centro: los conos distinguen color y detalle.':resumen.zonaActiva==='periferia'?'Predomina la periferia: trabajan sobre todo los bastones, casi sin color.':'Responden conos y bastones: se pierde color y detalle.';
   $('#retina-mapa-estado').textContent=texto;tira.setAttribute('aria-label','Muestras de la retina. '+texto);
  }
 }
 return {actualizar,reiniciar(){escena='interior';mirada(50,50);$('#foto-normal').setAttribute('aria-pressed','false')}};
}

