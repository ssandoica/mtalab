import assert from 'node:assert/strict';
import * as D from '../fisica.js';
import {RETOS,preparar,evaluar} from '../practicas.js';
import {TIPOS,generar,comprobar} from '../ejercicios.js';
const soluciones=[{pestana:'continuo'},{energia:.8},{pestana:'absorcion'},{comparar:true},{fuenteB:'lps'},{fuenteB:'ledRGB'}];
let count=0;
for(const [i,r] of RETOS.entries()){
 const ini=preparar(r),bien={...ini,...soluciones[i]};
 assert(!evaluar(r,ini,r.correcta,true));assert(!evaluar(r,bien,r.correcta,false));assert(evaluar(r,bien,r.correcta,true));assert(!evaluar(r,bien,(r.correcta+1)%r.opciones.length,true));count+=4;
}
for(const [id] of TIPOS)for(let j=0;j<100;j++){
 const e=generar(id,D);
 assert(e.texto&&e.pasos.length>=2&&e.patrones.length);
 assert(comprobar(e,e.correcta));assert(!comprobar(e,(e.correcta+1)%e.opciones.length));assert(!comprobar(e,null));count+=4;
 for(const p of e.patrones){assert.equal(p.datos.length,800);assert(p.datos.every(v=>Number.isFinite(v)&&v>=0&&v<=1));assert(Math.max(...p.datos)>.99);count+=3}
}
console.log('Espectro: '+count+' comprobaciones de retos y ejercicios correctas');
