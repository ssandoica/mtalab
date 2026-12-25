import assert from 'node:assert/strict';
import {RETOS,preparar,evaluar} from '../practicas.js';
import {normalizar,metricas} from '../fisica.js';
import {TIPOS,generar,comprobar,parsear} from '../ejercicios.js';
const soluciones={amplitud:{amplitud:2},limites:{lambda:780e-9},azul470:{lambda:470e-9},wifi:{lambda:.125},ir:{lambda:940e-9}};
let count=0;
assert.deepEqual(TIPOS.map(([id])=>id),['frecuencia','lambda','unidades','interpretar']);count++;
for(const r of RETOS){
 const ini=preparar(r),bien=normalizar(ini,soluciones[r.id]),visitas=new Set(r.id==='limites'?['corto','largo']:[]);
 assert(!evaluar(r,ini,metricas(ini),r.correcta));assert(evaluar(r,bien,metricas(bien),r.correcta,visitas));count+=2;
 if(r.prediccion){assert(!evaluar(r,bien,metricas(bien),(r.correcta+1)%r.prediccion.length,visitas));count++}
}
const lim=RETOS.find(r=>r.id==='limites'),ini=preparar(lim),low=normalizar(ini,{lambda:380e-9}),high=normalizar(ini,{lambda:780e-9});
assert.deepEqual(lim.visitas(metricas(low)),['corto']);assert.deepEqual(lim.visitas(metricas(high)),['largo']);assert.deepEqual(lim.visitas(metricas(normalizar(ini,{lambda:381e-9}))),['corto']);
assert(!evaluar(lim,high,metricas(high),lim.correcta,new Set(['largo'])));assert(!evaluar(lim,high,metricas(high),lim.correcta));count+=5;
for(const [id] of TIPOS)for(let i=0;i<100;i++){
 const e=generar(id);assert(e.texto&&e.pasos.length);
 if(e.campos)for(const c of e.campos){
  assert(Number.isFinite(c.valor)&&comprobar(c,String(c.valor).replace('.',',')));
  if(c.exacto){
   assert(!comprobar(c,'0'));assert(!comprobar(c,String(c.valor*1.1).replace('.',',')));count+=2;
  }else{
   assert(comprobar(c,c.valor.toLocaleString('es-ES',{maximumFractionDigits:2,useGrouping:'always'})));
   assert(comprobar(c,(Math.trunc((c.valor+1e-12)*100)/100).toLocaleString('es-ES',{maximumFractionDigits:2,useGrouping:'always'})));
   assert(!comprobar(c,String(c.valor+1).replace('.',',')));count+=3;
  }
  assert(!comprobar(c,''));count+=2;
 }else{assert(e.correcta>=0&&e.correcta<e.opciones.length);assert.equal(new Set(e.opciones).size,e.opciones.length);count+=2;}
}
for(const [entrada,valor] of [['200.000',200000],['225.563,91',225563.91],['200000',200000],['1,66',1.66],['1.67',1.67],['1.234.567',1234567],['2,4e3',2400],['4,7e-7',4.7e-7],['4,7·10^-7',4.7e-7],['4,7·10⁻⁷',4.7e-7],['4,7 × 10⁻⁷',4.7e-7]]){assert.equal(parsear(entrada),valor);count++}
assert(Number.isNaN(parsear('12.34,56')));assert(Number.isNaN(parsear('2e999')));count+=2;
for(const x of ['1,66','1,67']){assert(comprobar({valor:5/3},x));count++}
assert(!comprobar({valor:5/3},'1,68'));assert(!comprobar({valor:450},'450,01'));assert(comprobar({valor:200000},'200.000'));count+=3;
for(const r of [0,.3,.6,.9]){const e=generar('unidades',()=>r);assert(e.campos[0].exacto);assert(comprobar(e.campos[0],String(e.campos[0].valor).replace('.',',')));count+=2}
console.log('prácticas y generadores:',count,'comprobaciones correctas');
