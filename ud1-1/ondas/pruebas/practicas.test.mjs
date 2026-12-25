import assert from 'node:assert/strict';
import {RETOS,preparar,evaluar} from '../practicas.js';
import {normalizar,metricas} from '../fisica.js';
import {TIPOS,generar,comprobar} from '../ejercicios.js';
const soluciones=[{regla:{a:1,b:4},crono:{a:1,b:3}},{medio:{activo:true,id:'agua'}},{regla:{a:7,b:9}},{amplitud:2},{vista:'frente',polarizacion:{tipo:'lineal',angulo:45}},{lambda:940e-9}];
let count=0;
for(const [i,r] of RETOS.entries()){const ini=preparar(r),bien=normalizar(ini,soluciones[i]);assert(!evaluar(r,ini,metricas(ini),r.correcta));assert(evaluar(r,bien,metricas(bien),r.correcta));count+=2;if(r.prediccion){assert(!evaluar(r,bien,metricas(bien),(r.correcta+1)%r.prediccion.length));count++}}
for(const [id] of TIPOS)for(let i=0;i<100;i++){const e=generar(id);assert(e.texto&&e.pasos.length);if(e.campos)for(const c of e.campos){assert(Number.isFinite(c.valor)&&comprobar(c,String(c.valor).replace('.',',')));assert(!comprobar(c,String(c.valor+1)));assert(!comprobar(c,''));count+=3}else{assert(e.correcta>=0&&e.correcta<e.opciones.length);count++}}
console.log('prácticas y generadores:',count,'comprobaciones correctas');
