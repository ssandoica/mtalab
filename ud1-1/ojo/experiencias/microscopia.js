import * as T from '../../../ud2-2/comun3d/vendor/three-mtalab.js';
// Mosaico ilustrativo y estable: la mezcla de tipos procede exclusivamente de física.retina.mosaico.
export const COLORES={rojo:0xe98b85,verde:0x91ce96,azul:0x83aeea,baston:0xd9cdb5};
const INACTIVO=0x202428;
// Codificación visual (no fotometría): el color de identificación solo aparece al responder.
export function aspectoActividad(id,vision){
 const peso=Math.max(0,Math.min(1,id==='baston'?vision.pesoBastones:vision.pesoConos));
 const color=new T.Color(INACTIVO).lerp(new T.Color(COLORES[id]),peso);
 return {peso,color:color.getHex(),emision:.68*peso};
}
function rng(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296}}
export function poblacion(mosaico,n=168){
 const conos=Math.round(mosaico.fraccionConos*n),nAzul=Math.round(conos*mosaico.conos.azul),nRojo=Math.round((conos-nAzul)*mosaico.conos.rojo/(mosaico.conos.rojo+mosaico.conos.verde||1)),nVerde=conos-nAzul-nRojo;
 const ids=[...Array(nRojo).fill('rojo'),...Array(nVerde).fill('verde'),...Array(nAzul).fill('azul'),...Array(n-conos).fill('baston')];const aleatorio=rng(631);
 for(let i=ids.length-1;i>0;i--){const j=Math.floor(aleatorio()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]]}return ids;
}
function perfil(tipo){
 // Del extremo sináptico (base) al segmento externo; forma diferenciable incluso sin color.
 return (tipo==='baston'?[[0,0],[.12,0],[.19,.12],[.14,.28],[.15,.50],[.24,.65],[.24,.98],[.16,1.12],[.145,1.23],[.145,2.50],[.10,2.58],[0,2.58]]:[[0,0],[.18,0],[.27,.15],[.19,.37],[.22,.55],[.35,.76],[.33,1.04],[.26,1.20],[.29,1.37],[.14,2.12],[.035,2.24],[0,2.25]]).map(p=>new T.Vector2(...p));
}
export function crearMicroscopia(host){
 const escena=new T.Scene();escena.background=new T.Color(0x101923);escena.fog=new T.Fog(0x101923,25,48);
 const cam=new T.PerspectiveCamera(38,1,.1,80);cam.position.set(13,15,20);
 const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;
 const canvas=renderer.domElement;canvas.style.cssText='display:block;width:100%;height:100%;touch-action:none';canvas.setAttribute('aria-label','Mosaico tridimensional de conos y bastones');host.append(canvas);
 const controles=new T.OrbitControls(cam,canvas);controles.target.set(0,.8,0);controles.enableDamping=false;controles.minDistance=7;controles.maxDistance=42;controles.maxPolarAngle=Math.PI*.49;controles.update();
 escena.add(new T.HemisphereLight(0xffead8,0x38212b,2.2));for(const [pos,color,intensidad] of [[[-7,12,10],0xffe6be,3],[[9,8,-9],0xa7cdff,2]]){const l=new T.DirectionalLight(color,intensidad);l.position.set(...pos);escena.add(l)}
 const base=new T.Mesh(new T.BoxGeometry(13,.45,10),new T.MeshStandardMaterial({color:0x874c46,roughness:.7}));base.position.y=-.24;escena.add(base);
 const grupo=new T.Group();escena.add(grupo);const geo={cono:new T.LatheGeometry(perfil('cono'),14),baston:new T.LatheGeometry(perfil('baston'),12)};
 const mats=Object.fromEntries(Object.entries(COLORES).map(([id,c])=>[id,new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.1,roughness:.46,metalness:0})]));
 let frame=null,activo=true,clave='',renders=0;
 function render(){if(!activo||frame!==null)return;frame=requestAnimationFrame(()=>{frame=null;if(activo&&host.clientWidth&&host.clientHeight){renderer.render(escena,cam);renders++}})}
 function redimensionar(){const {width,height}=host.getBoundingClientRect();if(!width||!height)return;cam.aspect=width/height;cam.updateProjectionMatrix();renderer.setSize(width,height,false);render()}
 const obs=new ResizeObserver(redimensionar);obs.observe(host);controles.addEventListener('change',render);
 function actualizar(f){const ids=poblacion(f.retina.mosaico),nueva=ids.join(',');if(nueva!==clave){clave=nueva;grupo.clear();const random=rng(876);for(let i=0;i<ids.length;i++){const id=ids[i],col=i%14,fila=Math.floor(i/14),m=new T.Mesh(geo[id==='baston'?'baston':'cono'],mats[id]);m.position.set((col-6.5)*.84+(fila%2?.18:-.18)+(random()-.5)*.12,0,(fila-5.5)*.78+(random()-.5)*.12);m.scale.y=.94+random()*.12;m.rotation.y=random()*Math.PI;m.rotation.z=(random()-.5)*.08;grupo.add(m)}}
 for(const [id,m] of Object.entries(mats)){const a=aspectoActividad(id,f.vision);m.color.setHex(a.color);m.emissive.setHex(COLORES[id]);m.emissiveIntensity=a.emision;}
 render();}
 return {actualizar,redimensionar,ajustarVista(){cam.position.set(13,15,20);controles.target.set(0,.8,0);controles.update();render()},getRenderCount:()=>renders,getActividad:()=>Object.fromEntries(Object.entries(mats).map(([id,m])=>[id,{color:m.color.getHex(),emision:m.emissiveIntensity}])),desmontar(){activo=false;cancelAnimationFrame(frame);obs.disconnect();controles.dispose();Object.values(geo).forEach(g=>g.dispose());Object.values(mats).forEach(m=>m.dispose());base.geometry.dispose();base.material.dispose();renderer.dispose();canvas.remove()}};
}
