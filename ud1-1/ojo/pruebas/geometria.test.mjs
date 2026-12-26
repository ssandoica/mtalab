import assert from 'node:assert/strict';
import {piezas,GLOBO,acomodacionPara,ESQUEMA,desenfoque,zImagen} from '../fisica.js';
import {IDS,DESPIECE,PADRE,desplazamiento,geometriaRevolucion,tapasCorte,contornoSeccion,tubos,vasosEsclera,vasosRetina,fibrasEnCorte,focoVisual,anguloDespiece,AMPLIACION_MANCHA} from '../geometria.js';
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
// Corte: menos fibras, solo la franja junto al plano. El modelo original sigue completo.
for(const a of [0,.5,1]){
 const todas=piezas(a).fibrasZonulares.puntos,visibles=fibrasEnCorte(todas);
 ok(todas.length===144);ok(visibles.length>=4&&visibles.length<=10);
 ok(visibles.every(l=>l.every(p=>p[1]>=-.72&&p[1]<=.00001)));
 valida(tubos(visibles,.021,{lados:6,corte:true}));
}
for(const d of [250,1000,Infinity])for(const a of [0,.1,.25,.5,.75,1,acomodacionPara(d).A])for(const D of [2,4,8]){
 const f=focoVisual(d,a,D);ok(f.z===zImagen(d,a));ok(f.mancha===desenfoque(d,a,D));ok(f.radioDibujo===f.mancha*AMPLIACION_MANCHA/2);
 ok(f.tipo==='retina'?Math.abs(f.z-ESQUEMA.axial)<.05:f.tipo==='detras'?f.z-ESQUEMA.axial>=.05:ESQUEMA.axial-f.z>=.05);
}
ok(focoVisual(250,0,4).tipo==='detras');ok(focoVisual(250,acomodacionPara(250).A,4).tipo==='retina');ok(focoVisual(250,1,4).tipo==='delante');
ok(focoVisual(250,0,8).radioDibujo>focoVisual(250,0,2).radioDibujo);
ok(focoVisual(1000,0,2).tipo==='detras'&&focoVisual(1000,0,8).tipo==='detras');
ok(anguloDespiece(1.8)===0);ok(anguloDespiece(.8)>anguloDespiece(1.2));ok(anguloDespiece(.5)<=Math.PI*58/180);
// La tapa del cristalino no tiene una unión dibujada sobre el eje.
for(const a of [0,.25,.5,.75,1]){
 const p=piezas(a).cristalino,[c]=contornoSeccion(p);
 ok(contornoSeccion(p).length===1);ok(tapasCorte(p).length===1);
 ok(c.some(pt=>pt[0]>0)&&c.some(pt=>pt[0]<0));
 ok(c.filter(pt=>pt[0]===0).length===2);
 ok(c.every((pt,i)=>pt[0]!==0||c[(i+1)%c.length][0]!==0));
}
console.log('ojo · mallas, cortes, vasos y despiece:',n,'comprobaciones correctas');
