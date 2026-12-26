import assert from 'node:assert/strict';
import {haz,piezas,mapaActividad} from '../fisica.js';
import {ESCENAS_LUZ,DISTANCIAS,crearLaboratorio} from '../lab.js';
import {puntosDibujo,distanciaDibujo,hacesVisibles,origenDibujo} from '../experiencias/haz-visual.js';
import {ZONAS_TIRA,celdasZona} from '../experiencias/retina-actividad.js';
import {diameterText} from '../experiencias/acomodacion-detalle.js';
let n=0;const ok=v=>{assert.ok(v);n++};
for(const d of DISTANCIAS)for(const A of [0,.5,1])for(const D of [2,4,8]){
 const h=haz(d,A,D);
 ok(hacesVisibles(h).length===1&&hacesVisibles(h)[0].id==='eje');ok(hacesVisibles(h,true).length===2);
 for(const grupo of h.haces)for(const r of [...grupo.rayos,...grupo.bloqueados]){
  const pts=puntosDibujo(r,grupo,d);ok(pts.length===r.puntos.length);
  assert.deepEqual(pts.slice(1),r.puntos.slice(1));n++;
  ok(pts.every(p=>p.every(Number.isFinite)));
  if(d===Infinity){const [a,b]=pts;ok(Math.abs((b[1]-a[1])/(b[0]-a[0])-grupo.direccion[1]/grupo.direccion[0])<1e-10)}
  else{assert.deepEqual(pts[0],origenDibujo(grupo,d));n++;ok(-pts[0][0]<d)}
 }
}
for(let i=1;i<DISTANCIAS.length-1;i++)ok(distanciaDibujo(DISTANCIAS[i])>distanciaDibujo(DISTANCIAS[i+1]));
ok(diameterText(0)==='Menos de 0,01 mm');ok(diameterText(.293722)==='0,29 mm');
const espesor=p=>Math.abs(p.cristalino.perfil.at(-1)[1]-p.cristalino.perfil[0][1]);ok(espesor(piezas(1))>espesor(piezas(0)));
const lab=crearLaboratorio();
for(const L of Object.values(ESCENAS_LUZ)){
 lab.usuario('luminancia',L);const map=lab.getFisica().retina.mapaActividad;
 for(const e of ZONAS_TIRA){
  const c=celdasZona(map,e),m=map.muestras.find(x=>Math.abs(x.e-e)<1e-8);
  ok(c.length===30);ok(c.every(x=>x.actividad===(x.id==='baston'?m.bastones:m.conos)));
  if(e===0)ok(c.every(x=>x.id!=='baston'));
 }
}
const sol=mapaActividad(ESCENAS_LUZ.sol),noche=mapaActividad(ESCENAS_LUZ.estrellas),tarde=mapaActividad(ESCENAS_LUZ.atardecer);
ok(celdasZona(sol,0).every(x=>x.actividad>0));ok(celdasZona(noche,0).every(x=>x.actividad===0));
ok(celdasZona(noche,4).some(x=>x.id==='baston'&&x.actividad>.5));ok(celdasZona(sol,4).filter(x=>x.id==='baston').every(x=>x.actividad===0));
ok(celdasZona(tarde,.5).some(x=>x.id!=='baston'&&x.actividad>0));ok(celdasZona(tarde,4).some(x=>x.id==='baston'&&x.actividad>0));
console.log(`ojo · rayos de contrato, mancha y tira de fotorreceptores: ${n} comprobaciones correctas`);
