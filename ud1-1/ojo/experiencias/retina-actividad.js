import {ESCENAS_LUZ} from '../lab.js';
import * as F from '../fisica.js';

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
// La vista consume el mapa de Claude cuando está disponible. Antes de integrar su rama,
// la vista previa dibuja las densidades y pesos ya publicados, sin alterar el motor.
export function datosMapa(f,L){
 const oficial=f.mapaActividad??f.retina?.mapaActividad??(typeof F.mapaActividad==='function'?F.mapaActividad(L):null);
 if(oficial){
  const lista=Array.isArray(oficial)?oficial:oficial.muestras;
  if(Array.isArray(lista)&&lista.length>1){
   const muestras=lista.map((m,i)=>({e:m.e??m.excentricidad??i*12/(lista.length-1),conos:m.conos,bastones:m.bastones,total:m.total}));
   if(muestras.every(m=>[m.e,m.conos,m.bastones,m.total].every(Number.isFinite)))return {muestras,resumen:oficial.resumen??oficial};
  }
 }
 const {pesoConos,pesoBastones,regimen}=f.vision;
 return {muestras:Array.from({length:241},(_,i)=>{const e=i*.05,d=F.densidad(e),conos=d.conos*pesoConos,bastones=d.bastones*pesoBastones;return {e,conos,bastones,total:conos+bastones}}),
 resumen:{zonaActiva:regimen==='fotopica'?'centro':regimen==='escotopica'?'periferia':'ambas',centroApagado:regimen==='escotopica'}};
}
// Parámetros GRÁFICOS sin unidades físicas: no son predicción de agudeza ni exposición.
export function aspecto(f,comparando=false){
 const v=f.vision,c=clamp(v.pesoConos),ag=clamp(v.agudeza);
 const brillo=.70+.30*c+.12*clamp(f.adaptacion?.total??0);
 return comparando?{saturacion:1,periferiaBlur:0,centroBlur:0,brillo:1,centroBrillo:1}:
 {saturacion:clamp(v.saturacion),periferiaBlur:.45+.85*(1-ag),centroBlur:3.1*(1-c),brillo:clamp(brillo),centroBrillo:clamp(brillo*(.30+.70*c))};
}
// Proyección esquemática radial: el centro está ampliado para que se distinga.
function color(m){
 const c=clamp(m.conos),b=clamp(m.bastones),total=clamp(m.total);
 // Amarillo cálido = conos, turquesa = bastones, azul casi negro = inactivo.
 const peso=(c+b)||1, intensidad=Math.pow(total,.82);
 return 'rgb('+[12,19,28].map((x,i)=>Math.round(x+intensidad*((c*[255,182,89][i]+b*[70,223,204][i])/peso-x))).join(',')+')';
}
function dibujar(canvas,map){
 const ctx=canvas.getContext('2d');if(!ctx)return;
 const w=canvas.width,h=canvas.height,cx=w/2,cy=h/2,r=w*.465;
 ctx.clearRect(0,0,w,h);
 const grad=ctx.createRadialGradient(cx,cy,0,cx,cy,r);
 const max=map.muestras.at(-1).e||12;
 for(const m of map.muestras)grad.addColorStop(Math.sqrt(clamp(m.e/max)),color(m));
 ctx.fillStyle=grad;ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle='#55737a';ctx.lineWidth=1.5;ctx.stroke();
 // Aros discretos, sin escala numérica: distinguir el centro y la periferia.
 ctx.strokeStyle='#e3ece960';ctx.setLineDash([3,5]);ctx.lineWidth=1.3;
 for(const rr of [.13,.52,.78]){ctx.beginPath();ctx.arc(cx,cy,r*rr,0,Math.PI*2);ctx.stroke()}
 ctx.setLineDash([]);
 ctx.strokeStyle='#e9efea';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(cx-7,cy);ctx.lineTo(cx+7,cy);ctx.moveTo(cx,cy-7);ctx.lineTo(cx,cy+7);ctx.stroke();
}
export const HTML_ACTIVIDAD=`<section class="retina-actividad" aria-label="Actividad de la retina y percepción visual">
 <div class="retina-scene-selector" role="group" aria-label="Escena fotográfica">${Object.entries(FOTOS).map(([id,f])=>`<button data-luz="${id}" aria-pressed="false">${f.nombre}</button>`).join('')}</div>
 <div class="retina-activity-grid">
  <div class="retina-scene-card">
   <div class="retina-title"><h3>Así ves la escena</h3><span id="foto-label"></span></div>
   <div class="retina-photo" id="retina-photo" tabindex="0" role="group" aria-label="Punto de mirada. Pulsa en la foto o usa las flechas del teclado para moverlo.">
    <img id="escena-vision" alt=""><img id="escena-centro" alt="" aria-hidden="true"><span class="retina-gaze" aria-hidden="true"></span>
    <p id="retina-foto-error" hidden>Fotografía no disponible.</p>
   </div>
   <div class="retina-photo-actions"><span class="small">Pulsa sobre la foto para cambiar dónde miras.</span><button id="mirada-centro">Centrar mirada</button><button id="foto-normal" aria-pressed="false">Ver foto original</button></div>
   <p class="credit" id="foto-credito"></p>
  </div>
  <div class="retina-map-card">
   <div class="retina-title"><h3>Mapa de actividad</h3></div>
   <canvas id="retina-mapa" width="420" height="420" role="img" aria-label="Mapa esquemático de actividad relativa de conos y bastones"></canvas>
   <div class="retina-map-labels"><span>Centro · fóvea</span><span>Alrededor · periferia</span></div>
   <div class="legend retina-map-legend"><span><i style="background:#ffb659"></i>Conos</span><span><i style="background:#46dfcc"></i>Bastones</span><span><i style="background:#131e29;border:1px solid #536775"></i>Poca actividad</span></div>
   <p class="retina-map-status" id="retina-mapa-estado" role="status"></p>
   <p class="small">Mapa esquemático: centro ampliado para distinguirlo.</p>
  </div>
 </div>
 <p class="small retina-activity-note">Fotografías reales con exposición propia. La luminancia de cada escena es un valor del modelo, no una medición de la foto. Percepción y actividad ilustrativas.</p>
 </section>`;
export function crearActividad(host){
 const $=s=>host.querySelector(s), foto=$('#retina-photo'),base=$('#escena-vision'),centro=$('#escena-centro'),canvas=$('#retina-mapa'),error=$('#retina-foto-error');
 let escena='interior',cargada=null,x=50,y=50,ultimaL=null,ultimoEstado='',comparando=false;
 function mirada(nx,ny){x=clamp(nx,0,100);y=clamp(ny,0,100);foto.style.setProperty('--mirada-x',x+'%');foto.style.setProperty('--mirada-y',y+'%')}
 function punto(ev){const b=foto.getBoundingClientRect();if(b.width&&b.height)mirada(100*(ev.clientX-b.left)/b.width,100*(ev.clientY-b.top)/b.height)}
 foto.addEventListener('pointerdown',punto);
 foto.addEventListener('keydown',ev=>{const d={ArrowLeft:[-5,0],ArrowRight:[5,0],ArrowUp:[0,-5],ArrowDown:[0,5]}[ev.key];if(d){ev.preventDefault();mirada(x+d[0],y+d[1])}});
 $('#mirada-centro').onclick=()=>mirada(50,50);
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
  if(e.luminancia!==ultimaL){
   ultimaL=e.luminancia;const map=datosMapa(f,e.luminancia);
   dibujar(canvas,map);
   const resumen=map.resumen, texto=resumen.centroApagado?'El centro apenas responde. Mira un poco de reojo para aprovechar los bastones.':resumen.zonaActiva==='centro'?'Predomina el centro: los conos distinguen color y detalle.':'Responden conos y bastones: se pierde color y detalle.';
   $('#retina-mapa-estado').textContent=texto;canvas.setAttribute('aria-label','Mapa de actividad. '+texto);
  }
 }
 return {actualizar,reiniciar(){escena='interior';mirada(50,50);$('#foto-normal').setAttribute('aria-pressed','false')}};
}
