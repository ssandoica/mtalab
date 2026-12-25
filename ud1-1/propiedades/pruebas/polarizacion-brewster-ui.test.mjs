// node ud1-1/propiedades/pruebas/polarizacion-brewster-ui.test.mjs
// Prueba de interfaz con DOM/Canvas mínimos; no sustituye a la validación visual en navegador.
import assert from 'node:assert/strict';
import { crearVista } from '../polarizacion/vista-camara.js';
import { calcular, ESTADO_INICIAL } from '../polarizacion/lab.js';
import { geometriaCamara,ANCHO,ALTO } from '../polarizacion/esquema-camara.js';
let n=0;const eq=(a,b)=>{assert.deepEqual(a,b);n++};const ok=x=>{assert.ok(x);n++};
const ctx=new Proxy({}, {get(t,k){if(k in t)return t[k];if(k==='createLinearGradient')return()=>({addColorStop(){}});return()=>{}},set(t,k,v){t[k]=v;return true}});
function nodo(rect={left:0,top:0,width:100,height:100}){
 const attrs={},listeners=new Map();return {style:{},textContent:'',attrs,tabIndex:0,classList:{toggle(){}},getContext:()=>ctx,getBoundingClientRect:()=>rect,setPointerCapture(){},setAttribute(k,v){attrs[k]=v},addEventListener(k,f){listeners.set(k,f)},fire(k,props={}){listeners.get(k)?.({preventDefault(){},pointerId:1,...props})}};
}
const selectores=['canvas','.pol-ref-anillo','.pol-foto-eje','[role=meter]','[data-ref-giro]','[data-ref-label]','[data-ref-pct]','[data-ref-barra]'];
const nodos=Object.fromEntries(selectores.map(s=>[s,nodo(s==='canvas'?{left:0,top:0,width:ANCHO,height:ALTO}:undefined)]));
let quitado=false,html='';const host={set innerHTML(x){html=x},querySelector(s){return nodos[s]},replaceChildren(){quitado=true}};
let estado=structuredClone(ESTADO_INICIAL),locks=[],vista;
const api={getEstado:()=>estado,getFisica:()=>calcular(estado),bloqueado:c=>locks.includes(c),emitir(c,v){estado.camara[c.split('.')[1]]=v;vista.actualizar(estado,calcular(estado))}};
vista=crearVista(host,api);vista.activar(true);
ok(!html.includes('pol-visor'));ok(html.includes('Reflejo que llega a la cámara'));
eq(nodos['canvas'].attrs['aria-valuenow'],'30');eq(nodos['[data-ref-pct]'].textContent,Math.round(calcular(estado).camara.reflejoRestante*100)+' %');
const [x,y]=geometriaCamara('agua',53).camara;
nodos.canvas.fire('pointerdown',{clientX:x,clientY:y});nodos.canvas.fire('pointerup');eq(estado.camara.theta,53);
nodos['.pol-ref-anillo'].fire('pointerdown',{clientX:50,clientY:0});nodos['.pol-ref-anillo'].fire('pointerup');eq(estado.camara.filtro,90);
eq(nodos['[role=meter]'].attrs['aria-valuenow'],'0');eq(nodos['[data-ref-pct]'].textContent,'0 %');
nodos.canvas.fire('keydown',{key:'Home'});eq(estado.camara.theta,0);eq(nodos['[data-ref-pct]'].textContent,'50 %');
nodos['.pol-ref-anillo'].fire('keydown',{key:'ArrowRight'});eq(estado.camara.filtro,91);eq(nodos['[data-ref-pct]'].textContent,'50 %');
estado.camara.conFiltro=false;vista.actualizar(estado,calcular(estado));eq(nodos['[data-ref-pct]'].textContent,'100 %');eq(nodos['.pol-ref-anillo'].attrs['aria-disabled'],'true');
nodos['.pol-ref-anillo'].fire('keydown',{key:'Home'});eq(estado.camara.filtro,91);
locks=['camara.theta'];vista.actualizar(estado,calcular(estado));nodos.canvas.fire('keydown',{key:'End'});eq(estado.camara.theta,0);
eq(nodos.canvas.attrs['aria-disabled'],'true');vista.desmontar();ok(quitado);
console.log('polarización · esquema Brewster: '+n+' comprobaciones de interfaz correctas');
