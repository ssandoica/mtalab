// Retos experimentales del 01 básico. No dependen de instrumentos, medios ni polarización.
import { estadoInicial } from './fisica.js';
import { VISIBLE } from '../comun/luz.js';
const cerca=(a,b,t=.01)=>Number.isFinite(a)&&Math.abs(a/b-1)<=t;
const cercaNm=(lambda,nm,t=2)=>Number.isFinite(lambda)&&Math.abs(lambda*1e9-nm)<=t;
const limites=m=>m.color.visible
  ? [cercaNm(m.lambda,VISIBLE.min*1e9,3)?'corto':null,cercaNm(m.lambda,VISIBLE.max*1e9,3)?'largo':null].filter(Boolean)
  : [];
export const RETOS=[
 {id:'amplitud',titulo:'Cambiar el brillo',texto:'Duplica la amplitud inicial, sin modificar la longitud de onda. Compara los campos y elige qué ha sucedido.',estado:{amplitud:1},bloquear:['onda'],prediccion:['El color cambia y la frecuencia baja.','La intensidad se duplica.','La intensidad se cuadruplica y el color se conserva.'],correcta:2,ok:(s,m)=>cerca(s.amplitud,2,.005)&&cerca(m.intensidadRelativa,4,.015),exito:()=> 'A pasa de 1 a 2. La intensidad relativa pasa de 1 a 4; el color se conserva.'},
 {id:'limites',titulo:'Los límites del visible',texto:'Explora la franja ampliada de luz visible. Lleva la marca a ambos extremos y elige de qué color es cada uno, de menor a mayor longitud de onda.',estado:{lambda:532e-9},bloquear:[],visitas:limites,prediccion:['Rojo y violeta.','Violeta y rojo.','Azul y verde.'],correcta:1,ok:(_s,_m,v)=>v.has('corto')&&v.has('largo'),exito:()=> 'El intervalo aproximado va del violeta (380 nm) al rojo (780 nm).'},
 {id:'azul470',titulo:'Una luz de 470 nm',texto:'Ajusta la longitud de onda a 470 nm. Mira el indicador y elige su color.',estado:{lambda:532e-9},bloquear:[],prediccion:['Verde.','Rojo.','Azul.','Violeta.'],correcta:2,ok:(_s,m)=>cercaNm(m.lambda,470)&&m.color.visible&&m.color.nombre==='azul',exito:()=> '470 nm corresponde a la zona azul del espectro visible.'},
 {id:'wifi',titulo:'¿Se ve el wifi?',texto:'Encuentra la señal de 2,4 GHz. Observa dónde aparece respecto a la luz visible y elige la respuesta.',estado:{lambda:532e-9},bloquear:[],prediccion:['Sí, es luz azul.','No, es una onda electromagnética fuera del visible.','No, porque no es una onda electromagnética.'],correcta:1,ok:(_s,m)=>cerca(m.f,2.4e9,.01)&&!m.color.visible&&m.region.id==='micro',exito:()=> '2,4 GHz corresponde a microondas (λ ≈ 12,5 cm), fuera del visible.'},
 {id:'ir',titulo:'Luz que no vemos',texto:'Parte del láser rojo y cambia al mando a distancia. Compara sus longitudes de onda. ¿Por qué vemos uno y no el otro?',estado:{lambda:650e-9},bloquear:[],prediccion:['El mando emite infrarrojo, fuera de la zona visible.','El mando no emite ondas electromagnéticas.','El láser y el mando tienen la misma longitud de onda.'],correcta:0,ok:(_s,m)=>cercaNm(m.lambda,940,3)&&!m.color.visible&&m.region.id==='ir',exito:()=> 'El láser de 650 nm es rojo; el mando de 940 nm emite infrarrojo, invisible para nuestros ojos.'}
];
export function preparar(r){const s=estadoInicial();for(const [k,v] of Object.entries(r.estado))s[k]=v&&typeof v==='object'?{...s[k],...v}:v;return s}
export function evaluar(r,s,m,respuesta,visitas=new Set()){return r.ok(s,m,visitas)&&(!r.prediccion||Number.isInteger(respuesta)&&respuesta===r.correcta)}
export function montarPracticas(host,ctl){
 const realizados=new Set();let activo=null,interaccion=false,visitas=new Set();
 host.innerHTML='<details class="panel onda-guia"><summary>Práctica guiada <span data-score>0 / '+RETOS.length+'</span></summary><div class="reto-list" data-list></div><p data-text>Elige una experiencia o sigue explorando libremente.</p><p data-visitas class="muted" hidden></p><div data-pred hidden><label>Respuesta <select data-respuesta aria-label="Respuesta"></select></label></div><div class="row"><button class="btn primary" data-check disabled>Comprobar reto</button><button class="btn" data-free>Exploración libre</button><button class="btn" data-reset>Reiniciar retos</button></div><p class="feedback" data-feedback aria-live="polite"></p></details>';
 const $=s=>host.querySelector(s),list=$('[data-list]'),pred=$('[data-pred]'),sel=$('[data-respuesta]'),feedback=$('[data-feedback]');
 for(const r of RETOS){const b=document.createElement('button');b.type='button';b.className='btn';b.dataset.reto=r.id;b.textContent=r.titulo;b.setAttribute('aria-pressed','false');list.append(b)}
 function pintarVisitas(){const el=$('[data-visitas]');el.hidden=!activo?.visitas;el.textContent=activo?.visitas?'Extremos visitados: '+visitas.size+' / 2':''}
 function pintar(){host.querySelectorAll('[data-reto]').forEach(b=>{b.setAttribute('aria-pressed',String(activo?.id===b.dataset.reto));b.dataset.ok=String(realizados.has(b.dataset.reto));b.textContent=(realizados.has(b.dataset.reto)?'✓ ':'')+RETOS.find(r=>r.id===b.dataset.reto).titulo});$('[data-score]').textContent=realizados.size+' / '+RETOS.length;pintarVisitas()}
 function salir(){activo=null;interaccion=false;visitas.clear();ctl.configurar({bloquear:[]});pred.hidden=true;$('[data-check]').disabled=true;$('[data-text]').textContent='Elige una experiencia o sigue explorando libremente.';feedback.textContent='';pintar()}
 function empezar(r){activo=r;interaccion=false;visitas=new Set();ctl.configurar({bloquear:[]});ctl.setState(preparar(r));ctl.configurar({bloquear:r.bloquear});pred.hidden=!r.prediccion;sel.replaceChildren(new Option('Elige una respuesta',''));(r.prediccion||[]).forEach((t,i)=>sel.add(new Option(t,String(i))));$('[data-text]').textContent=r.texto;$('[data-check]').disabled=false;feedback.textContent='';pintar()}
 const cambio=e=>{
   if(!activo||e.origen!=='usuario')return;
   const relevante=activo.id==='amplitud'?e.claves.includes('amplitud'):e.claves.includes('lambda');
   if(!relevante)return;interaccion=true;feedback.textContent='';
   for(const v of activo.visitas?.(e.metricas)||[])visitas.add(v);pintarVisitas();
 };
 ctl.on('change',cambio);
 sel.onchange=()=>{feedback.textContent=''};
 list.onclick=e=>{const b=e.target.closest('[data-reto]');if(b)empezar(RETOS.find(r=>r.id===b.dataset.reto))};
 $('[data-check]').onclick=()=>{if(!activo)return;const s=ctl.getState(),m=ctl.getMetrics(),resp=sel.value===''?null:Number(sel.value);if(interaccion&&evaluar(activo,s,m,resp,visitas)){realizados.add(activo.id);feedback.textContent=activo.exito(s,m);feedback.style.color='var(--accent)';pintar()}else{feedback.textContent='Aún no se cumple el reto. Revisa los ajustes y tu respuesta.';feedback.style.color='var(--warn)'}};
 $('[data-free]').onclick=salir;$('[data-reset]').onclick=()=>{realizados.clear();salir()};
 return ()=>{ctl.off('change',cambio);host.replaceChildren()};
}
