// Geometrías propias de la maqueta. Todas las posiciones son las del modelo óptico en mm.
import * as T from '../../ud2-2/comun3d/vendor/three-mtalab.js';
import { GLOBO, ESQUEMA, zImagen, desenfoque } from './fisica.js';
const TAU=Math.PI*2;
const v=x=>new T.Vector3(...x);
export const IDS=['cornea','esclerotica','iris','pupila','cristalino','musculoCiliar','fibrasZonulares','humorVitreo','retina','fovea','nervioOptico'];
// Despiece axial; pupila y fóvea son regiones y acompañan a su estructura.
export const DESPIECE={cornea:-19,iris:-13,pupila:-13,cristalino:-6,fibrasZonulares:0,musculoCiliar:6,humorVitreo:14,retina:28,fovea:28,esclerotica:46,nervioOptico:55};
export const PADRE={pupila:'iris',fovea:'retina'};
export function desplazamiento(id,estado){
 const padre=PADRE[id]||id,des=estado.vista==='despiece'?estado.despiece??.7:0;
 return (DESPIECE[padre]||0)*des+(estado.extraidas?.[padre]||0);
}
export function geometriaRevolucion(p,{corte=false,segmentos=160}={}){
 const pol=p.perfil.slice();if(p.cerrado||p.id==='esclerotica')pol.push(pol[0]);
 const n=pol.length,xyz=[],uv=[],indices=[],inicio=corte?Math.PI:0,arco=corte?Math.PI:TAU;
 const rMax=Math.max(...pol.map(q=>q[0]))||1;
 for(let j=0;j<=segmentos;j++){const phi=inicio+arco*j/segmentos,c=Math.cos(phi),s=Math.sin(phi);for(let i=0;i<n;i++){
  const [r,z]=pol[i],x=r*c,y=r*s;xyz.push(x,y,z);
  if(p.id==='iris')uv.push(.5+x/(2*rMax),.5+y/(2*rMax));else{const theta=Math.atan2(r,z-GLOBO.centro);uv.push(phi/TAU,theta/Math.PI)}
 }}
 const hueco=p.hueco,centro=hueco?v(hueco.centro):null,dir=hueco?v(hueco.normal).normalize():null;
 const acepta=(a,b,c)=>{if(!hueco)return true;const q=new T.Vector3((xyz[a*3]+xyz[b*3]+xyz[c*3])/3,(xyz[a*3+1]+xyz[b*3+1]+xyz[c*3+1])/3,(xyz[a*3+2]+xyz[b*3+2]+xyz[c*3+2])/3).sub(centro);const axial=q.dot(dir);return Math.abs(axial)>2.5||q.addScaledVector(dir,-axial).length()>hueco.radio};
 const tri=(a,b,c)=>{if(acepta(a,b,c))indices.push(a,b,c)};
 for(let j=0;j<segmentos;j++)for(let i=0;i<n-1;i++){const a=j*n+i,b=(j+1)*n+i;tri(a,b,a+1);tri(b,b+1,a+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
// Caras de sección: cada semiperfil se rellena en el plano y=0, sin
// reconstruir ni alterar los radios del contrato.
// El cristalino tiene una sección continua: la unión de los dos
// semiperfiles elimina el segmento artificial sobre el eje óptico.
export function contornoSeccion(p){
 if(!p.perfil)return [];
 if(p.id==='cristalino'){
  return [[...p.perfil,...p.perfil.slice(1,-1).reverse().map(([r,z])=>[-r,z])]];
 }
 return [-1,1].map(signo=>p.perfil.map(([r,z])=>[r*signo,z]));
}
export function tapasCorte(p){
 return contornoSeccion(p).map(perfil=>{
  const forma=new T.Shape();for(let i=0;i<perfil.length;i++){const [r,z]=perfil[i];if(i)forma.lineTo(r,z);else forma.moveTo(r,z)}forma.closePath();
  const g=new T.ShapeGeometry(forma);g.rotateX(Math.PI/2);g.translate(0,.001,0);return g;
 });
}
// Tubos combinados: fibras y vasos, sin miles de objetos individuales.
export function tubos(trayectorias,radio,{lados=6,corte=false,radioEn=null}={}){
 const pts=[],uv=[],ind=[];
 for(const raw of trayectorias){if(raw.length<2)continue;
  const arr=raw.map(v);if(corte&&arr.every(q=>q.y>1e-5))continue;const base=pts.length/3;
  for(let i=0;i<arr.length;i++){
   const q=arr[i],t=arr[Math.min(arr.length-1,i+1)].clone().sub(arr[Math.max(0,i-1)]).normalize();
   const ref=Math.abs(t.z)<.92?new T.Vector3(0,0,1):new T.Vector3(0,1,0),n=new T.Vector3().crossVectors(t,ref).normalize(),b=new T.Vector3().crossVectors(t,n).normalize();
   const r=radioEn?radioEn(i,arr.length):radio;
   for(let j=0;j<=lados;j++){const a=TAU*j/lados;const z=q.clone().addScaledVector(n,Math.cos(a)*r).addScaledVector(b,Math.sin(a)*r);pts.push(z.x,z.y,z.z);uv.push(j/lados,i/(arr.length-1))}
  }
  const stride=lados+1;
  const tri=(a,b,c)=>{if(!corte||(pts[a*3+1]+pts[b*3+1]+pts[c*3+1])/3<=.002)ind.push(a,b,c)};
  for(let i=0;i<arr.length-1;i++)for(let j=0;j<lados;j++){const a=base+i*stride+j,b=a+stride;tri(a,a+1,b);tri(a+1,b+1,b)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();return g;
}
function semilla(n){return()=>{n=(Math.imul(n,1664525)+1013904223)|0;return(n>>>0)/4294967296}}
function esfera(theta,phi,R){return [R*Math.sin(theta)*Math.cos(phi),R*Math.sin(theta)*Math.sin(phi),GLOBO.centro+R*Math.cos(theta)]}
export function vasosEsclera(){
 const rng=semilla(82),paths=[];
 for(let i=0;i<13;i++){
  const phi=TAU*(i+rng()*.5)/13,theta0=2.57+rng()*.03,delta=.42+rng()*.6,curva=.12*(rng()-.5);const nod=[];
  for(let k=0;k<=24;k++){const t=k/24;nod.push(esfera(theta0-delta*t,phi+curva*Math.sin(t*7)+.035*Math.sin(t*13+i),GLOBO.escleraExt+.008))}
  paths.push(nod);
  for(const s of [-1,1]){const inicio=.2+rng()*.4,th=theta0-delta*inicio,p0=phi+curva*Math.sin(inicio*7)+.035*Math.sin(inicio*13+i),sub=[];
   for(let k=0;k<=12;k++){const t=k/12;sub.push(esfera(th-.22*t,p0+s*(.16*t+.045*Math.sin(t*4)),GLOBO.escleraExt+.013))}paths.push(sub)}
 }
 return paths;
}
export function vasosRetina(papila){
 const rng=semilla(773),p=v(papila.centro).sub(new T.Vector3(0,0,GLOBO.centro)).normalize(),ref=new T.Vector3(0,1,0),u=new T.Vector3().crossVectors(p,ref).normalize(),w=new T.Vector3().crossVectors(p,u).normalize(),R=GLOBO.retinaR-.018;
 const punto=(a,t,des=0)=>{const dir=u.clone().multiplyScalar(Math.cos(a+des)).addScaledVector(w,Math.sin(a+des));const q=p.clone().multiplyScalar(Math.cos(t)).addScaledVector(dir,Math.sin(t)).multiplyScalar(R);q.z+=GLOBO.centro;return [q.x,q.y,q.z]};
 const paths=[];
 for(let i=0;i<9;i++){const a=TAU*(i+rng()*.3)/9,l=.7+rng()*.62,arr=[];
  for(let k=0;k<=27;k++){const t=l*k/27;arr.push(punto(a,t,.09*Math.sin(t*6+i)*Math.min(1,t*3)))}paths.push(arr);
  for(const signo of [-1,1]){const start=.27+rng()*.3,sub=[];for(let k=0;k<=16;k++){const t=k/16,q=start+.45*t;sub.push(punto(a,q,.09*Math.sin(q*6+i)*Math.min(1,q*3)+signo*.28*t))}paths.push(sub)}
 }
 return paths;
}

// En corte solo se conservan las fibras próximas al plano central.
export function fibrasEnCorte(puntos,franja=.72){
 return puntos.filter(linea=>linea.every(p=>p[1]>=-franja&&p[1]<=.00001));
}
export const AMPLIACION_MANCHA=6;
export function focoVisual(distancia,A,diametro){
 const z=zImagen(distancia,A),mancha=desenfoque(distancia,A,diametro);
 const tipo=Math.abs(z-ESQUEMA.axial)<.05?'retina':z>ESQUEMA.axial?'detras':'delante';
 return {z,mancha,tipo,radioDibujo:mancha*AMPLIACION_MANCHA/2};
}
// Giro de la maqueta completa (no se modifica la geometría ni los ejes).
export function anguloDespiece(aspecto){
 return Math.max(0,Math.min(58,(1.5-aspecto)*85))*Math.PI/180;
}
