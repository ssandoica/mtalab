import assert from 'node:assert/strict';
import {RETOS,preparar,evaluar} from '../practicas.js';
import {normalizar,metricas} from '../fisica.js';
import {TIPOS,generar,comprobar,parsear} from '../ejercicios.js';
const soluciones=[{regla:{a:1,b:4},crono:{a:1,b:3}},{medio:{activo:true,id:'agua'}},{regla:{a:7,b:9}},{amplitud:2},{vista:'frente',polarizacion:{tipo:'lineal',angulo:45}},{lambda:940e-9}];
let count=0;
for(const [i,r] of RETOS.entries()){const ini=preparar(r),bien=normalizar(ini,soluciones[i]);assert(!evaluar(r,ini,metricas(ini),r.correcta));assert(evaluar(r,bien,metricas(bien),r.correcta));count+=2;if(r.prediccion){assert(!evaluar(r,bien,metricas(bien),(r.correcta+1)%r.prediccion.length));count++}}
for(const [id] of TIPOS)for(let i=0;i<100;i++){const e=generar(id);assert(e.texto&&e.pasos.length);if(e.campos)for(const c of e.campos){assert(Number.isFinite(c.valor)&&comprobar(c,c.valor.toLocaleString('es-ES',{maximumFractionDigits:2,useGrouping:'always'})));assert(comprobar(c,(Math.trunc((c.valor+1e-12)*100)/100).toLocaleString('es-ES',{maximumFractionDigits:2,useGrouping:'always'})));assert(!comprobar(c,String(c.valor+1).replace('.',',')));assert(!comprobar(c,''));count+=4}else{assert(e.correcta>=0&&e.correcta<e.opciones.length);count++}}
for(const [entrada,valor] of [['200.000',200000],['225.563,91',225563.91],['200000',200000],['1,66',1.66],['1.67',1.67],['1.234.567',1234567],['2,4e3',2400]]){assert.equal(parsear(entrada),valor);count++}
assert(Number.isNaN(parsear('12.34,56')));count++;
for(const x of ['1,66','1,67']){assert(comprobar({valor:5/3},x));count++}
assert(!comprobar({valor:5/3},'1,68'));count++;
assert(comprobar({valor:200000},'200.000'));count++;
const medir=RETOS[0],sMedir=normalizar(preparar(medir),soluciones[0]);assert.match(medir.exito(sMedir,metricas(sMedir)),/300\.000 km\/s/);count++;
const agua=RETOS[1],sAgua=normalizar(preparar(agua),soluciones[1]);assert.match(agua.exito(sAgua,metricas(sAgua)),/225\.564 km\/s/);count++;
const ejVidrio=generar('medio',()=>.9);assert(ejVidrio.pasos[0].includes('200.000 km/s'));count++;
console.log('prácticas y generadores:',count,'comprobaciones correctas');
