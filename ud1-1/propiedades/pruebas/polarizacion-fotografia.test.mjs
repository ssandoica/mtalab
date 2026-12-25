// node ud1-1/propiedades/pruebas/polarizacion-fotografia.test.mjs
import assert from 'node:assert/strict';
import { ESTADO_INICIAL, MONTAJES, RANGOS, calcular, valorValido } from '../polarizacion/lab.js';
import { componerTomas } from '../polarizacion/imagen.js';
let n=0; const ok=(x,m)=>{assert.ok(x,m);n++};const eq=(a,b)=>{assert.deepEqual(a,b);n++};
ok(MONTAJES.includes('fotografia'));
eq(ESTADO_INICIAL.fotografia,{escena:'objetos',filtro:0,conFiltro:true});
eq(RANGOS['fotografia.filtro'],[0,180,1]);
for (const escena of ['objetos','agua']) eq(valorValido('fotografia.escena',escena),escena);
assert.throws(()=>valorValido('fotografia.escena','vidrio'),RangeError);n++;
assert.throws(()=>valorValido('fotografia.theta',53),RangeError);n++;
assert.throws(()=>valorValido('fotografia.filtro',NaN),RangeError);n++;
for (const [a,b] of [[0,0],[90,90],[180,180],[200,20],[-30,150]]) eq(valorValido('fotografia.filtro',a),b);
eq(valorValido('fotografia.conFiltro',false),false);
const antes=calcular(ESTADO_INICIAL);
const despues=calcular({...ESTADO_INICIAL,montaje:'fotografia',fotografia:{escena:'agua',filtro:90,conFiltro:false}});
eq(despues,antes); // La fotografía no cambia las lecturas del montaje medible.
const a=new Uint8ClampedArray([200,90,30,255]), b=new Uint8ClampedArray([30,150,90,255]);
const destino=new Uint8ClampedArray(4);
for(const [giro,ref] of [[0,a],[90,b],[180,a]]) {
  eq(componerTomas(a,b,giro,{destino}),destino);
  ok(destino.every((v,i)=>Math.abs(v-ref[i])<=1));
}
eq(Array.from(componerTomas(a,b,null)),Array.from(componerTomas(a,b,45)));
console.log('polarización · modo fotografía: '+n+' comprobaciones correctas');
