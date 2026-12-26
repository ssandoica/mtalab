import assert from 'node:assert/strict';
import {piezas,GLOBO} from '../fisica.js';
import {IDS,DESPIECE,PADRE,desplazamiento,geometriaRevolucion,tapasCorte,tubos,vasosEsclera,vasosRetina} from '../geometria.js';
let n=0;const ok=(v)=>{assert.ok(v);n++};
function valida(g){const pos=g.attributes.position.array;ok(pos.length>0&&pos.length%3===0);ok(pos.every(Number.isFinite));ok(g.attributes.normal.array.every(Number.isFinite));if(g.index)ok(g.index.array.every(i=>i<pos.length/3));g.dispose()}
for(const A of [0,.25,.5,.75,1])for(const D of [2,4,8]){
 const all=piezas(A,D);ok(IDS.every(id=>all[id]));for(const p of Object.values(all)){
  if(p.tipo==='revolucion'){
    for(const corte of [false,true]){const g=geometriaRevolucion(p,{corte,segmentos:48});if(corte){const a=g.attributes.position.array;ok(a.every((v,i)=>i%3!==1||v<=.00001));for(const c of tapasCorte(p)){ok(c.attributes.position.array.every((v,i)=>i%3!==1||Math.abs(v)<.002));valida(c)}}valida(g)}
  }else if(p.tipo==='fibras'||p.tipo==='tubo'){valida(tubos(p.tipo==='fibras'?p.puntos:[p.puntos],p.radio||.034));valida(tubos(p.tipo==='fibras'?p.puntos:[p.puntos],p.radio||.034,{corte:true}))}
 }
}
for(const id of IDS){ok(Number.isFinite(DESPIECE[id]));ok(desplazamiento(id,{vista:'completo',extraidas:{}})===0);ok(desplazamiento(id,{vista:'despiece',despiece:.5,extraidas:{}})===DESPIECE[id]*.5);if(PADRE[id])ok(desplazamiento(id,{vista:'completo',extraidas:{[PADRE[id]]:13}})===13)}
const va=vasosEsclera(),vr=vasosRetina(piezas().nervioOptico.papila);ok(JSON.stringify(va)===JSON.stringify(vasosEsclera()));ok(va.flat().every(p=>Math.abs(Math.hypot(p[0],p[1],p[2]-GLOBO.centro)-GLOBO.escleraExt)<.02));ok(vr.flat().every(p=>Math.abs(Math.hypot(p[0],p[1],p[2]-GLOBO.centro)-GLOBO.retinaR)<.025));valida(tubos(va,.028));valida(tubos(vr,.025));
console.log('ojo · mallas, cortes, vasos y despiece:',n,'comprobaciones correctas');
