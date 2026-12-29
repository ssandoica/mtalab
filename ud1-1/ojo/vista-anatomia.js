import * as T from '../../ud2-2/comun3d/vendor/three-mtalab.js';
import {piezas,trazar,ESQUEMA,GLOBO} from './fisica.js';
import {IDS,PADRE,desplazamiento,geometriaRevolucion,tapasCorte,contornoSeccion,tubos,vasosEsclera,vasosRetina,fibrasEnCorte,focoVisual,anguloDespiece,AMPLIACION_MANCHA} from './geometria.js';
import {crearMateriales} from './materiales.js';
import {distanciaEncuadre,orientacionFrontal} from './encuadre.js';
import {distanciaDibujo,puntosDibujo,hacesVisibles,LIMITES_ACOMODACION,LIMITES_ACOMODACION_COMPACTA} from './experiencias/haz-visual.js';
const dinamicas=new Set(['iris','pupila','cristalino','musculoCiliar','fibrasZonulares','humorVitreo']);
const inicial={vista:'completo',despiece:.75,seleccion:null,aislada:false,extraidas:{},A:0,diametroPupila:4,rayos:false,distancia:Infinity,herramienta:'orbitar'};
const vector=a=>new T.Vector3(...a);
export function crearVistaAnatomia(host,{onSeleccion=()=>{},onExtraer=()=>{}}={}){
 let estado={...inicial},anterior=null,partes=null,activo=true,drag=null,down=null,frame=null,renderizados=0;
 const escena=new T.Scene();escena.background=new T.Color(0x101923);
 const cam=new T.PerspectiveCamera(35,1,.05,500),renderer=new T.WebGLRenderer({antialias:true,alpha:false});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.transmissionResolutionScale=.5;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 const canvas=renderer.domElement;canvas.style.cssText='display:block;width:100%;height:100%;touch-action:none';canvas.setAttribute('aria-label','Modelo anatómico tridimensional del ojo');host.append(canvas);
 const leyenda=document.createElement('div');leyenda.hidden=true;
 leyenda.style.cssText='position:absolute;bottom:12px;left:12px;max-width:calc(100% - 24px);padding:7px 10px;background:#101923da;border:1px solid #384c5c;border-radius:8px;color:#edcf94;font:12px system-ui;pointer-events:none;z-index:2';
 host.style.position='relative';host.append(leyenda);
 const controls=new T.OrbitControls(cam,canvas);controls.enablePan=true;controls.minDistance=5;controls.maxDistance=280;controls.enableDamping=false;controls.addEventListener('change',solicitarRender);
 escena.add(new T.HemisphereLight(0xc9e7ff,0x6a483d,1.65));
 for(const [color,p,pot] of [[0xffe6ce,[-28,44,35],3.1],[0x9bd3ff,[26,22,-25],2.2],[0xffe6c8,[-25,-15,25],.65]]){const l=new T.DirectionalLight(color,pot);l.position.set(...p);escena.add(l)}
 const modelo=new T.Group();modelo.quaternion.setFromRotationMatrix(new T.Matrix4().set(0,0,1,0,1,0,0,0,0,1,0,0,0,0,0,1));const orientacionBase=modelo.quaternion.clone();escena.add(modelo);
 const grupos={};for(const id of IDS){const g=new T.Group();modelo.add(g);grupos[id]=g}
 const rayos=new T.Group(),referencia=new T.Group();let ultimoHazCompacto=false;modelo.add(rayos,referencia);
 const zonaMarca=new T.Mesh(new T.RingGeometry(.19,.28,48),new T.MeshBasicMaterial({color:0xffe6aa,side:T.DoubleSide,depthTest:false,transparent:true,opacity:.95}));zonaMarca.renderOrder=14;zonaMarca.visible=false;modelo.add(zonaMarca);
 const {mats,corte,desmontar:limpiarMats}=crearMateriales();
 const papilaAmpliadaMat=new T.MeshStandardMaterial({color:0xf5c99b,emissive:0xc38f4f,emissiveIntensity:.13,roughness:.65,side:T.DoubleSide});
 const selectionMat=new T.MeshBasicMaterial({color:0x5bfcf4,side:T.DoubleSide,transparent:true,opacity:.85,depthWrite:false});
 const rayMat=new T.LineBasicMaterial({color:0x6af4fa,transparent:true,opacity:.92,depthTest:false});
 const lenteBorde=new T.LineBasicMaterial({color:0xe6b57d,transparent:true,opacity:.8,depthWrite:false});
 const extrapoladoMat=new T.LineDashedMaterial({color:0x9be6ef,dashSize:.28,gapSize:.18,transparent:true,opacity:.83,depthTest:false});
 const focoMat=new T.MeshBasicMaterial({color:0xffcb82,depthTest:false});
 const manchaMat=new T.LineBasicMaterial({color:0xffcb82,depthTest:false,transparent:true,opacity:.94});
 const rayFinalMat=new T.MeshBasicMaterial({color:0x6af4fa,depthTest:false,transparent:true});
 const objetoMat=new T.MeshBasicMaterial({color:0xffb965,depthTest:false});
 const puntaMat=new T.LineBasicMaterial({color:0xf8cb80,transparent:true,opacity:.88,depthTest:false});
 const referenciaMat=new T.LineDashedMaterial({color:0x7be9f5,dashSize:.22,gapSize:.13,depthTest:false,transparent:true,opacity:.95});
 const rayBloqueadoMat=new T.LineBasicMaterial({color:0x90c8ce,transparent:true,opacity:.38,depthTest:false});
 const clear=g=>{for(const o of [...g.children]){o.traverse(m=>m.geometry?.dispose());g.remove(o)}};
 function mesh(g,geo,mat,id,orden=0){const m=new T.Mesh(geo,mat);m.userData.id=id;m.renderOrder=orden;g.add(m);return m}
 function disco(g,p,mat,id,cut=false,offset=.025){const normal=vector(p.normal),m=mesh(g,new T.CircleGeometry(p.radio,80,cut?Math.PI:0,cut?Math.PI:Math.PI*2),mat,id,4);m.position.copy(vector(p.posicion||p.centro).addScaledVector(normal,offset));m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),normal);return m}
 function construir(id,cut){
  const p=partes[id],g=grupos[id];clear(g);
  if(p.tipo==='revolucion'){
    const material=cut&&id==='humorVitreo'?corte.humorVitreo:mats[id];
    mesh(g,geometriaRevolucion(p,{corte:cut,segmentos:dinamicas.has(id)?88:144}),material,id,id==='cornea'?3:id==='cristalino'?2:id==='humorVitreo'?1:0);
    // El vítreo no tiene tapa artificial: evita la banda frontal en el corte.
    if(cut&&id!=='humorVitreo')for(const geo of tapasCorte(p))mesh(g,geo,corte[id]||mats[id],id,id==='cristalino'?4:0);
    if(cut&&id==='cristalino')for(const contorno of contornoSeccion(p)){
      const perfil=[...contorno,contorno[0]].map(([r,z])=>new T.Vector3(r,.022,z));
      const borde=new T.Line(new T.BufferGeometry().setFromPoints(perfil),lenteBorde);borde.renderOrder=5;g.add(borde);
    }
    if(id==='esclerotica')mesh(g,tubos(vasosEsclera(),.028,{lados:5,corte:cut}),mats.vasoExterior,id);
    if(id==='retina'){mesh(g,tubos(vasosRetina(partes.nervioOptico.papila),.025,{lados:5,corte:cut}),mats.vasoRetina,id);
      // Al aislar la retina se oculta el nervio, pero su papila permanece visible en el fondo.
      if(!cut){const p=disco(g,partes.nervioOptico.papila,papilaAmpliadaMat,id,false,.075);p.userData.papilaAmpliada=true;p.visible=false;}
    }
  }else if(p.tipo==='fibras')mesh(g,tubos(cut?fibrasEnCorte(p.puntos):p.puntos,cut?.021:.034,{lados:6,corte:cut}),mats[id],id);
  else if(p.tipo==='tubo'){
    mesh(g,tubos([p.puntos],p.radio,{lados:32,corte:cut,radioEn:(i,n)=>i===0?p.papila.radio:p.radio*(.86+.14*Math.min(1,i/2))}),mats[id],id);
    disco(g,p.papila,mats.papila,id,cut);
  }else if(p.tipo==='marca')disco(g,p,mats[id],id,cut);
  else if(p.tipo==='abertura'){
    // La pupila es un hueco: solo borde de selección, nunca una tapa física.
    const m=mesh(g,new T.RingGeometry(Math.max(.01,p.radio-.045),p.radio+.045,80,1,cut?Math.PI:0,cut?Math.PI:Math.PI*2),selectionMat,id,6);
    m.position.set(...p.posicion);m.position.z-=.12;m.userData.borde=true;
    if(!cut){const d=disco(g,{...p,normal:[0,0,-1]},mats.pupila,id,false,.13);d.userData.aspecto=true;d.renderOrder=1;}
  }
 }
 function actualizarReferencia(){
  clear(referencia);
  if(!estado.mostrarReferencia||estado.A<.005||estado.vista!=='corte'||estado.aislada)return;
  for(const contorno of contornoSeccion(piezas(0,estado.diametroPupila).cristalino)){
   const pts=[...contorno,contorno[0]].map(([r,z])=>new T.Vector3(r,.038,z));
   const l=new T.Line(new T.BufferGeometry().setFromPoints(pts),referenciaMat);l.computeLineDistances();l.renderOrder=14;referencia.add(l);
  }
 }
 // La variante de pantalla estrecha solo afecta a la acomodación, no a Pupila.
 const hazCompacto=()=>!!estado.mostrarReferencia&&window.matchMedia('(max-width:550px)').matches;
 function actualizarHaz(){
  const h=estado.hazFisica,d=estado.distancia, f=estado.enfoqueFisica,compacta=hazCompacto();
  ultimoHazCompacto=compacta;
  if(Number.isFinite(d)){
   // Flecha esquemática; su tamaño también es gráfico, no un dato óptico.
   const z=-distanciaDibujo(d,compacta);
   const shape=new T.Shape();shape.moveTo(-.25,0);shape.lineTo(.25,0);shape.lineTo(.25,3.1);shape.lineTo(.85,3.1);shape.lineTo(0,4.2);shape.lineTo(-.85,3.1);shape.lineTo(-.25,3.1);shape.closePath();
   const geo=new T.ShapeGeometry(shape);const pos=geo.attributes.position;
   for(let i=0;i<pos.count;i++){const a=pos.getX(i),b=pos.getY(i);pos.setXYZ(i,b,.045,z+a)}geo.computeBoundingSphere();
   const obj=new T.Mesh(geo,objetoMat);obj.material.side=T.DoubleSide;obj.renderOrder=15;rayos.add(obj);
  }
  for(const haz of hacesVisibles(h,estado.mostrarPunta)){
   for(const [lista,bloqueado] of [[haz.rayos,false],[haz.bloqueados,true]])for(const r of lista){
    const pts=puntosDibujo(r,haz,d,compacta);if(pts.length<2)continue;
    const line=new T.Line(new T.BufferGeometry().setFromPoints(pts.map(([z,y])=>new T.Vector3(y,.025,z))),bloqueado?rayBloqueadoMat:haz.id==='punta'?puntaMat:rayMat);line.renderOrder=10;rayos.add(line);
    if(!bloqueado&&r.retina){
     const [z,y]=r.retina;
     if(haz.id==='eje'&&f?.posicion==='detras'&&f.zFoco>z){
      const [zp,yp]=r.puntos.at(-2);
      if(Math.abs(z-zp)>1e-8){const yf=y+(f.zFoco-z)*(y-yp)/(z-zp);const l=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(y,.025,z),new T.Vector3(yf,.025,f.zFoco)]),extrapoladoMat);l.computeLineDistances();l.renderOrder=10;rayos.add(l);}
     }
     const punto=new T.Mesh(new T.SphereGeometry(.038,8,6),rayFinalMat);punto.position.set(y,.03,z);punto.renderOrder=11;rayos.add(punto);
    }
   }
  }
  if(f?.posicion!=='sobre'&&Number.isFinite(f?.zFoco)){const foco=new T.Mesh(new T.SphereGeometry(.10,10,8),focoMat);foco.position.set(0,.065,f.zFoco);foco.renderOrder=12;rayos.add(foco);}
  leyenda.textContent=(d===Infinity?'Objeto lejano · rayos paralelos':'Flecha: objeto · distancia comprimida')+' · '+(f?.posicion==='detras'?'Foco detrás de la retina':f?.posicion==='delante'?'Foco delante de la retina':'Enfoque sobre la retina');
  leyenda.hidden=!!estado.mostrarReferencia; // En Acomodación, leyenda exterior al lienzo.
 }
 function actualizarRayos(){
  clear(rayos);leyenda.hidden=true;if(!estado.rayos||estado.aislada||estado.vista!=='corte'||Object.values(estado.extraidas).some(x=>Math.abs(x)>.01))return;
  // Escala de visibilidad ilustrativa del flujo de abertura (no mide la luminancia incidente).
  const luz=estado.luzRelativa;rayMat.opacity=Number.isFinite(luz)?Math.max(.22,Math.min(.95,.50+.35*Math.log1p(luz))):.92;rayFinalMat.transparent=Number.isFinite(luz);rayFinalMat.opacity=Number.isFinite(luz)?rayMat.opacity:1;
  if(estado.hazFisica){actualizarHaz();return;}
  const f=focoVisual(estado.distancia,estado.A,estado.diametroPupila);
  if(estado.enfoqueFisica)f.tipo=estado.enfoqueFisica.posicion==='sobre'?'retina':estado.enfoqueFisica.posicion;
  const d=estado.distancia,alturas=[-3.8,-2.5,-1.25,0,1.25,2.5,3.8],entrada=-10;
  for(const h of alturas){
    const tr=trazar({z:entrada,y:Number.isFinite(d)?h*(1+entrada/d):h,dz:1,dy:Number.isFinite(d)?h/d:0},estado.A,estado.diametroPupila);
    const line=new T.Line(new T.BufferGeometry().setFromPoints(tr.puntos.map(([z,y])=>new T.Vector3(y,.025,z))),Number.isFinite(luz)&&!tr.retina?rayBloqueadoMat:rayMat);line.renderOrder=10;rayos.add(line);
    if(tr.retina){const [z,y]=tr.retina;
      if(f.tipo==='detras'&&f.z>z&&Math.abs(z-tr.puntos.at(-2)[0])>1e-8){
       const [zp,yp]=tr.puntos.at(-2),yf=y+(f.z-z)*(y-yp)/(z-zp);
       const prolongacion=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(y,.025,z),new T.Vector3(yf,.025,f.z)]),extrapoladoMat);prolongacion.computeLineDistances();prolongacion.renderOrder=10;rayos.add(prolongacion);
      }
      const punto=new T.Mesh(new T.SphereGeometry(.065,10,8),rayFinalMat);punto.position.set(y,.03,z);punto.renderOrder=11;rayos.add(punto)}
  }
  if(f.tipo!=='retina'){
    const foco=new T.Mesh(new T.SphereGeometry(.11,12,8),focoMat);foco.position.set(0,.065,f.z);foco.renderOrder=12;rayos.add(foco);
    // Diámetro real multiplicado solo en la marca didáctica, no en los rayos.
    const r=f.radioDibujo,z=ESQUEMA.axial+.055,t=.19;
    const posiciones=[-r,.05,z,r,.05,z,-r,.05,z-t,-r,.05,z+t,r,.05,z-t,r,.05,z+t];
    const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(posiciones,3));
    const marca=new T.LineSegments(g,manchaMat);marca.renderOrder=13;rayos.add(marca);
    leyenda.textContent=(f.tipo==='detras'?'Foco detrás de la retina · prolongación discontinua':'Foco delante de la retina')+' · Mancha ampliada ×'+AMPLIACION_MANCHA;
  }else leyenda.textContent='Enfoque sobre la retina';
  leyenda.hidden=false;
 }
 function orientacion(){
  modelo.quaternion.copy(estado.retinaAmpliada||estado.encuadre==='pupila'?orientacionFrontal(orientacionBase):orientacionBase);
  if(estado.vista==='despiece'&&!estado.aislada)modelo.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),anguloDespiece(cam.aspect)));
 }
 function ajustarVista(){
  const movilAc=estado.encuadre==='acomodacion'&&hazCompacto(),fov=movilAc?18:35;if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}
  orientacion();if(estado.retinaAmpliada){enfocarRetina();return;}if(estado.encuadre==='pupila'){enfocarPupila();return;}if(estado.encuadre==='ciliar'){enfocarCiliar();return;}modelo.updateMatrixWorld(true);
  if(estado.encuadre==='acomodacion'){
   const limites=movilAc?LIMITES_ACOMODACION_COMPACTA:LIMITES_ACOMODACION;
   const caja=new T.Box3(vector(limites.min),vector(limites.max)).applyMatrix4(modelo.matrixWorld);
   aplicarEncuadre(caja,vector([0,0,1]),movilAc?.96:.94);return;
  }
  const box=new T.Box3();
  for(const id of IDS)if(grupos[id].visible&&grupos[id].children.length)box.expandByObject(grupos[id]);
  if(rayos.children.length)box.expandByObject(rayos);
  if(box.isEmpty())return;
  const c=box.getCenter(new T.Vector3()),s=box.getSize(new T.Vector3()),aspect=cam.aspect;
  const dir=vector(estado.aislada?[-.65,.24,.75]:estado.vista==='completo'?[-.82,.22,.59]:estado.vista==='despiece'?[-.11,.20,1]:[.02,.08,1]).normalize();
  const compacto=estado.vista==='despiece'&&!estado.aislada&&aspect<1.5;
  const distancia=estado.encuadre==='experiencia'?distanciaEncuadre(box,c,dir,aspect,cam.fov,.9):compacto?Math.max(s.y,s.x/Math.max(.45,aspect))*0.58/Math.tan(cam.fov*Math.PI/360)+5:Math.max(s.y,s.z*.64,s.x/Math.max(.45,aspect))*0.66/Math.tan(cam.fov*Math.PI/360)+8;
  controls.target.copy(c);cam.position.copy(c).addScaledVector(dir,distancia);cam.lookAt(c);controls.update();solicitarRender();
 }
 function actualizar(cambio={}){
  estado={...estado,...cambio,extraidas:cambio.extraidas??estado.extraidas};
  const cut=estado.vista==='corte',rebuild=!anterior||cut!==(anterior.vista==='corte'),dif=!anterior||estado.A!==anterior.A||estado.diametroPupila!==anterior.diametroPupila;
  if(rebuild||dif){partes=estado.piezasFisica||piezas(estado.A,estado.diametroPupila);for(const id of IDS)if(rebuild||(dinamicas.has(id)&&(estado.A!==anterior.A||id==='iris'||id==='pupila')))construir(id,cut)}
  const sel=PADRE[estado.seleccion]||estado.seleccion;
  for(const id of IDS){const g=grupos[id];g.position.z=desplazamiento(id,estado);g.visible=(!estado.aislada||id===sel||PADRE[id]===sel)&&(id!=='pupila'||estado.seleccion==='pupila'||(estado.vista==='completo'&&!estado.aislada&&!Object.values(estado.extraidas).some(x=>Math.abs(x)>.01)));if(id==='pupila')for(const m of g.children){if(m.userData.borde)m.visible=estado.seleccion==='pupila';if(m.userData.aspecto)m.visible=estado.vista==='completo'&&!estado.aislada&&!Object.values(estado.extraidas).some(x=>Math.abs(x)>.01)}}
  // Resalte discreto, sin sustituir el material anatómico.
  for(const id of IDS){const m=mats[id];if(m?.emissive){const resaltar=id===estado.seleccion&&!['cornea','cristalino','humorVitreo'].includes(id);m.emissive.setHex(resaltar?0x176c69:0);m.emissiveIntensity=resaltar?.22:0}}
  for(const m of grupos.retina.children)if(m.userData.papilaAmpliada)m.visible=!!estado.retinaAmpliada;
  const zona=estado.zonaRetina;
  zonaMarca.visible=Number.isFinite(zona)&&grupos.retina.visible;
  if(zonaMarca.visible){const a=zona/GLOBO.retinaR,dir=new T.Vector3(Math.sin(a),0,Math.cos(a));zonaMarca.position.copy(dir).multiplyScalar(GLOBO.retinaR-.08);zonaMarca.position.z+=GLOBO.centro+grupos.retina.position.z;zonaMarca.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),dir);}
  if(!anterior||dif||anterior.mostrarReferencia!==estado.mostrarReferencia||anterior.vista!==estado.vista||anterior.aislada!==estado.aislada)actualizarReferencia();
  if(!anterior||dif||anterior.mostrarPunta!==estado.mostrarPunta||!!anterior.hazFisica!==!!estado.hazFisica||anterior.luzRelativa!==estado.luzRelativa||anterior.rayos!==estado.rayos||anterior.vista!==estado.vista||anterior.aislada!==estado.aislada||anterior.distancia!==estado.distancia||anterior.extraidas!==estado.extraidas)actualizarRayos();
  if(!anterior||anterior.vista!==estado.vista||anterior.aislada!==estado.aislada||(estado.aislada&&estado.seleccion!==anterior.seleccion)||anterior.despiece!==estado.despiece||anterior.retinaAmpliada!==estado.retinaAmpliada||anterior.encuadre!==estado.encuadre||anterior.rayos!==estado.rayos||(estado.hazFisica&&estado.encuadre!=='acomodacion'&&anterior.distancia!==estado.distancia))ajustarVista();
  anterior={...estado};solicitarRender();
 }
 const resize=()=>{const r=host.getBoundingClientRect();if(!r.width||!r.height)return;cam.aspect=r.width/r.height;cam.updateProjectionMatrix();renderer.setSize(r.width,r.height,false);if(estado.hazFisica&&estado.mostrarReferencia&&ultimoHazCompacto!==hazCompacto())actualizarRayos();ajustarVista()};
 const obs=new ResizeObserver(resize);obs.observe(host);
 const picker=new T.Raycaster();
 function hit(e){
  const r=canvas.getBoundingClientRect();picker.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1),cam);
  return picker.intersectObjects(IDS.filter(id=>grupos[id].visible).map(id=>grupos[id]),true).find(h=>h.object.visible&&h.object.userData.id)?.object.userData.id;
 }
 function pointerdown(e){
  if(e.button!==0||drag)return;down={x:e.clientX,y:e.clientY,id:hit(e)};
  if(estado.herramienta==='extraer'&&down.id){
   const id=PADRE[down.id]||down.id,base=estado.extraidas[id]||0;
   modelo.updateMatrixWorld(true);const a=modelo.localToWorld(new T.Vector3(0,0,0)).project(cam),b=modelo.localToWorld(new T.Vector3(0,0,10)).project(cam),r=canvas.getBoundingClientRect();
   const dx=(b.x-a.x)*r.width/2/10,dy=-(b.y-a.y)*r.height/2/10,dd=dx*dx+dy*dy;
   if(dd>.01){controls.enabled=false;drag={id,base,dx,dy,dd,x:e.clientX,y:e.clientY,pointerId:e.pointerId};canvas.setPointerCapture(e.pointerId);e.stopImmediatePropagation();onSeleccion(down.id)}
  }
 }
 function pointermove(e){if(!drag||drag.pointerId!==e.pointerId)return;const d=drag,mm=((e.clientX-d.x)*d.dx+(e.clientY-d.y)*d.dy)/d.dd;onExtraer(d.id,Math.max(-55,Math.min(55,d.base+mm)))}
 function pointerup(e){if(drag){if(drag.pointerId!==e.pointerId)return;drag=null;controls.enabled=true;if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId)}else if(e.type==='pointerup'&&down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<6&&down.id)onSeleccion(down.id);down=null}
 canvas.addEventListener('pointerdown',pointerdown,true);canvas.addEventListener('pointermove',pointermove);canvas.addEventListener('pointerup',pointerup);canvas.addEventListener('pointercancel',pointerup);
 function solicitarRender(){if(!activo||frame!==null)return;frame=requestAnimationFrame(()=>{frame=null;if(activo){renderer.render(escena,cam);renderizados++}})}
 actualizar();resize();
 function getScreenPositions(){
  modelo.updateMatrixWorld(true);cam.updateMatrixWorld(true);const r=canvas.getBoundingClientRect(),posiciones={};
  for(const id of IDS)if(grupos[id].visible&&grupos[id].children.length){
    const c=new T.Box3().setFromObject(grupos[id]).getCenter(new T.Vector3()).project(cam);
    posiciones[id]={x:r.left+(c.x+1)*r.width/2,y:r.top+(1-c.y)*r.height/2};
  }
  return posiciones;
 }
 function aplicarEncuadre(box,dir,fill){
  if(box.isEmpty())return;const c=box.getCenter(new T.Vector3()),d=distanciaEncuadre(box,c,dir,cam.aspect,cam.fov,fill);controls.target.copy(c);cam.position.copy(c).addScaledVector(dir,d);cam.lookAt(c);controls.update();solicitarRender();
 }
 function direccionFrontal(){return vector([-1,0,0]);} // hacia el exterior, sobre −Z anatómico
 function enfocarRetina(){
  modelo.updateMatrixWorld(true);const box=new T.Box3().setFromObject(grupos.retina);aplicarEncuadre(box,direccionFrontal(),.81);
 }
 function enfocarPupila(){
  modelo.updateMatrixWorld(true);const box=new T.Box3().setFromObject(grupos.iris);aplicarEncuadre(box,direccionFrontal(),.80);
 }
 function enfocarCiliar(){
  modelo.updateMatrixWorld(true);const box=new T.Box3();for(const id of ['cristalino','musculoCiliar','fibrasZonulares'])box.expandByObject(grupos[id]);aplicarEncuadre(box,vector([.02,.08,1]).normalize(),.86);
 }
 function getCamara(){return {encuadre:estado.encuadre||'maqueta',aspect:cam.aspect,distancia:cam.position.distanceTo(controls.target),posicion:cam.position.toArray(),objetivo:controls.target.toArray()}}
 function getRetinaPositions(){
  modelo.updateMatrixWorld(true);cam.updateMatrixWorld(true);const r=canvas.getBoundingClientRect();const proyectar=p=>{const v=modelo.localToWorld(vector(p)).project(cam);return {x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2}};return {fovea:proyectar(partes.fovea.posicion),papila:proyectar(partes.nervioOptico.papila.centro),zona:proyectar(zonaMarca.position.toArray())};
 }
 return {actualizar,ajustarVista,enfocarRetina,enfocarCiliar,enfocarPupila,redimensionar:resize,getScreenPositions,getRetinaPositions,getCamara,getRenderCount:()=>renderizados,desmontar(){activo=false;cancelAnimationFrame(frame);obs.disconnect();controls.dispose();for(const g of Object.values(grupos))clear(g);clear(rayos);clear(referencia);limpiarMats();zonaMarca.geometry.dispose();zonaMarca.material.dispose();papilaAmpliadaMat.dispose();for(const m of [selectionMat,rayMat,rayFinalMat,rayBloqueadoMat,lenteBorde,extrapoladoMat,focoMat,manchaMat,objetoMat,puntaMat,referenciaMat])m.dispose();renderer.dispose();leyenda.remove();canvas.remove()}};
}



