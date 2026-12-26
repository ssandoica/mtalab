import assert from 'node:assert/strict';
import * as T from '../../../ud2-2/comun3d/vendor/three-mtalab.js';
import {distanciaEncuadre,orientacionFrontal} from '../encuadre.js';
import {aspectoActividad,COLORES,poblacion} from '../experiencias/microscopia.js';
import {crearLaboratorio,ESCENAS_LUZ} from '../lab.js';
import {piezas} from '../fisica.js';
let n=0;const ok=v=>{assert.ok(v);n++};
const lab=crearLaboratorio();lab.usuario('luminancia',ESCENAS_LUZ.interior);const dia=lab.getFisica().vision;lab.usuario('luminancia',ESCENAS_LUZ.estrellas);const noche=lab.getFisica().vision;lab.usuario('luminancia',ESCENAS_LUZ.atardecer);const inter=lab.getFisica().vision;
for(const id of ['rojo','verde','azul','baston']){
 const a=aspectoActividad(id,dia),b=aspectoActividad(id,noche),c=aspectoActividad(id,inter),on=id==='baston'?b:a,off=id==='baston'?a:b;
 ok(on.peso===1&&on.color===COLORES[id]&&on.emision>.6);ok(off.peso===0&&off.color===0x202428&&off.emision===0);ok(c.peso>0&&c.peso<1&&c.emision>0&&c.emision<on.emision);ok(c.color!==on.color&&c.color!==off.color);
}
lab.usuario('zonaRetina',0);let f=lab.getFisica();ok(poblacion(f.retina.mosaico).every(id=>id!=='baston'&&aspectoActividad(id,noche).peso===0));lab.usuario('zonaRetina',8);f=lab.getFisica();ok(poblacion(f.retina.mosaico).some(id=>id==='baston'&&aspectoActividad(id,noche).peso===1));
// La orientación frontal lleva los puntos anatómicos a una misma altura de pantalla.
const base=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().set(0,0,1,0,1,0,0,0,0,1,0,0,0,0,0,1));const frontal=orientacionFrontal(base),p=piezas(0,4);
const c=new T.Vector3(...p.fovea.posicion).applyQuaternion(frontal),a=new T.Vector3(...p.nervioOptico.papila.centro).applyQuaternion(frontal);
ok(Math.abs(c.y-a.y)<1e-8);ok(a.z<c.z);ok(Math.abs(p.nervioOptico.papila.radio*2-1.8)<1e-8);
// Comprueba el encuadre de las ocho esquinas con la cámara Three real.
const cajas=[new T.Box3(new T.Vector3(-10,-12,-12),new T.Vector3(27,12,12)),new T.Box3(new T.Vector3(1,-6,-6),new T.Vector3(8,6,6)),new T.Box3(new T.Vector3(3,-6,-6),new T.Vector3(4,6,6))];
const aspectos=[.75,1,1.30,1.65,2.1],dirs=[new T.Vector3(.02,.08,1).normalize(),new T.Vector3(-1,0,0)];
for(const aspect of aspectos)for(const dir of dirs)for(const box of cajas){const centro=box.getCenter(new T.Vector3()),d=distanciaEncuadre(box,centro,dir,aspect,35,.88),cam=new T.PerspectiveCamera(35,aspect,.05,500);cam.position.copy(centro).addScaledVector(dir,d);cam.lookAt(centro);cam.updateMatrixWorld(true);ok(Number.isFinite(d));let max=0;for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){const q=new T.Vector3(x,y,z).project(cam);max=Math.max(max,Math.abs(q.x),Math.abs(q.y));ok(Math.abs(q.x)<=.880001&&Math.abs(q.y)<=.880001)}ok(max>.84)}
for(const aspect of aspectos){const dir=dirs[0],general=distanciaEncuadre(cajas[0],cajas[0].getCenter(new T.Vector3()),dir,aspect,35,.90),detalle=distanciaEncuadre(cajas[1],cajas[1].getCenter(new T.Vector3()),dir,aspect,35,.86);ok(detalle<general*.8)}
console.log(`ojo · actividad y encuadres: ${n} comprobaciones correctas`);
