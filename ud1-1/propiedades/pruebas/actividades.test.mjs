import assert from 'node:assert/strict';
import {RETOS,evaluarReto,validarMedidas} from '../actividades.js';
import * as O from '../optica.js';
import * as E from '../ejercicios.js';
let n=0;
const metricas=s=>{let i=Math.abs(s.inc),t=O.snell(s.m1||1,s.m2||1.33,i);return{theta1:i,thetaR:i,theta2:t.theta2,total:t.total};};
const estados=[
 {inc:40},{surf:'mate'},{m2:1.33},{m2:1},{inc:40},{luz:'blanca'}
];
RETOS.forEach((r,j)=>{
 const ini={inc:40,m1:1,m2:1.33,surf:'espejo',luz:'blanca',...r.inicio},s={...ini,...estados[j]},m=metricas(s);
 const v=r.campos?Object.fromEntries(r.campos.map(([k])=>[k,m[k]])):r.correcta;
 assert.equal(evaluarReto(r,s,m,ini,v,false),false);n++;
 assert.equal(evaluarReto(r,s,m,ini,v,true),true);n++;
 assert.equal(evaluarReto(r,ini,metricas(ini),ini,v,true),false);n++;
 const bad=r.campos?Object.fromEntries(r.campos.map(([k])=>[k,m[k]+10])):(r.correcta+1)%r.opciones.length;
 assert.equal(evaluarReto(r,s,m,ini,bad,true),false);n++;
});
for(const indice of O.DESCONOCIDOS){
 const m={theta1:40,theta2:O.snell(1,indice,40).theta2,total:false};
 assert(validarMedidas(m,40,Math.round(m.theta2)));assert(!validarMedidas(m,40,m.theta2+5));n+=2;
 const e=E.generar('deMedida',Math.random,{m1:'aire',theta1:40,theta2:Math.round(m.theta2)});
 assert(E.comprobar(e,e.solucion).ok);n++;
}
assert(!validarMedidas({theta1:45,theta2:null,total:true},45,0));n++;
console.log('actividades: '+n+' comprobaciones correctas');
