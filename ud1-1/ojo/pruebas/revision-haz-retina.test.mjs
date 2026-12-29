import assert from 'node:assert/strict';
import * as T from '../../../ud2-2/comun3d/vendor/three-mtalab.js';
import {distanciaEncuadre} from '../encuadre.js';
import {haz,piezas,mapaActividad,enfoque} from '../fisica.js';
import {ESCENAS_LUZ,DISTANCIAS,crearLaboratorio} from '../lab.js';
import {puntosDibujo,distanciaDibujo,hacesVisibles,origenDibujo,LIMITES_ACOMODACION,LIMITES_ACOMODACION_COMPACTA} from '../experiencias/haz-visual.js';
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
for(let i=0;i<DISTANCIAS.length-1;i++)ok(distanciaDibujo(DISTANCIAS[i])>distanciaDibujo(DISTANCIAS[i+1]));
ok(diameterText(0)==='Menos de 0,001 mm');ok(diameterText(.293722)==='0,29 mm');ok(diameterText(.0186)==='0,019 mm');ok(diameterText(.0012)==='0,001 mm');
ok(distanciaDibujo(100)===8&&distanciaDibujo(6000)===41&&distanciaDibujo(Infinity)===45);
// Marco fijo: los puntos extremos de TODOS los haces y focos caben en el mismo
// volumen y la proyección en pantalla del objeto cambia monótonamente, no la cámara.
const cajaLocal=new T.Box3(new T.Vector3(...LIMITES_ACOMODACION.min),new T.Vector3(...LIMITES_ACOMODACION.max));
const orientation=new T.Matrix4().set(0,0,1,0,1,0,0,0,0,1,0,0,0,0,0,1);
const caja=cajaLocal.clone().applyMatrix4(orientation),dir=new T.Vector3(0,0,1),centro=caja.getCenter(new T.Vector3());
for(const [w,h] of [[320,332],[700,440]]){
 const cam=new T.PerspectiveCamera(35,w/h,.05,500),d=distanciaEncuadre(caja,centro,dir,w/h,35,.94);
 cam.position.copy(centro).addScaledVector(dir,d);cam.lookAt(centro);cam.updateMatrixWorld(true);
 let anterior=-Infinity;
 for(const distancia of DISTANCIAS){
  // El origen del infinito es el extremo de entrada del haz, no una flecha.
  const punto=new T.Vector3(0,.045,-distanciaDibujo(distancia)).applyMatrix4(orientation).project(cam);
  const x=(punto.x+1)*w/2;ok(Math.abs(punto.x)<.94);if(Number.isFinite(anterior))ok(x-anterior>8);anterior=x;
  for(const A of [0,.5,1]) for(const D of [2,4,8]){
   const h=haz(distancia,A,D);
   ok(cajaLocal.containsPoint(new T.Vector3(0,0,enfoque(distancia,A,D).zFoco)));
   for(const g of h.haces) for(const r of [...g.rayos,...g.bloqueados]){
    for(const [z,y] of puntosDibujo(r,g,distancia)){
     const local=new T.Vector3(y,.025,z);ok(cajaLocal.containsPoint(local));
     const p=local.applyMatrix4(orientation).project(cam);ok(Math.abs(p.x)<.95&&Math.abs(p.y)<.95);
    }
   }
  }
 }
}
// Variante compacta: conserva los mismos puntos físicos y la cámara fija.
ok(distanciaDibujo(100,true)===5&&distanciaDibujo(6000,true)===22&&distanciaDibujo(Infinity,true)===25);
for(let i=0;i<DISTANCIAS.length-1;i++)ok(distanciaDibujo(DISTANCIAS[i],true)>distanciaDibujo(DISTANCIAS[i+1],true));
const localCompacta=new T.Box3(new T.Vector3(...LIMITES_ACOMODACION_COMPACTA.min),new T.Vector3(...LIMITES_ACOMODACION_COMPACTA.max));
const compacta=localCompacta.clone().applyMatrix4(orientation),centroCompacto=compacta.getCenter(new T.Vector3());
for(const [w,h] of [[300,195],[340,223],[480,280]]){
 const cam=new T.PerspectiveCamera(18,w/h,.05,500),d=distanciaEncuadre(compacta,centroCompacto,dir,w/h,18,.96);
 cam.position.copy(centroCompacto).addScaledVector(dir,d);cam.lookAt(centroCompacto);cam.updateMatrixWorld(true);
 let anterior=-Infinity;
 for(const distancia of DISTANCIAS){
  const punto=new T.Vector3(0,.045,-distanciaDibujo(distancia,true)).applyMatrix4(orientation).project(cam);
  const x=(punto.x+1)*w/2;ok(Math.abs(punto.x)<.96);if(Number.isFinite(anterior))ok(x-anterior>5);anterior=x;
  for(const A of [0,.5,1]) for(const D of [2,4,8]){
   const h=haz(distancia,A,D);
   ok(localCompacta.containsPoint(new T.Vector3(0,0,enfoque(distancia,A,D).zFoco)));
   for(const g of h.haces) for(const r of [...g.rayos,...g.bloqueados]){
    const pts=puntosDibujo(r,g,distancia,true);
    assert.deepEqual(pts.slice(1),r.puntos.slice(1));n++;
    for(const [z,y] of pts){
     const local=new T.Vector3(y,.025,z);ok(localCompacta.containsPoint(local));
     const p=local.applyMatrix4(orientation).project(cam);ok(Math.abs(p.x)<.97&&Math.abs(p.y)<.97);
    }
   }
  }
 }
}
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

