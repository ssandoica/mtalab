import * as T from '../../ud2-2/comun3d/vendor/three-mtalab.js';
// Ajuste geométrico del encuadre, no óptica del ojo: proyectar las ocho esquinas
// del volumen de interés sobre la base de cámara. fill es la fracción útil del visor.
export function distanciaEncuadre(box,centro,direccion,aspect,fov=35,fill=.88){
 const d=direccion.clone().normalize(),right=new T.Vector3().crossVectors(new T.Vector3(0,1,0),d).normalize(),up=new T.Vector3().crossVectors(d,right).normalize();
 const tanV=Math.tan(fov*Math.PI/360)*fill,tanH=tanV*Math.max(.1,aspect);let distancia=0;
 for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
  const p=new T.Vector3(x,y,z).sub(centro),proy=Math.max(Math.abs(p.dot(right))/tanH,Math.abs(p.dot(up))/tanV);distancia=Math.max(distancia,p.dot(d)+proy);
 }
 return Math.max(5,distancia+.15);
}
// La maqueta orienta el eje óptico sobre +X del mundo. En la vista frontal,
// giramos el modelo (no el up de OrbitControls) para que el X anatómico quede horizontal.
export function orientacionFrontal(base){return base.clone().premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2))}
