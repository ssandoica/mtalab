// Cámara: dos escenas 3D y composición fotométrica de referencia.
import * as T from '../../../ud2-2/comun3d/vendor/three-mtalab.js';
import {componerFoto} from './imagen.js';
import {ANCHO,ALTO,dibujarEsquema,anguloDesdePunto} from './esquema-camara.js';
export const componerCapas = componerFoto;
const W=480,H=320;
export function crearVista(host,api){
 const lado=document.createElement('canvas'),visor=document.createElement('canvas'),esquema=document.createElement('canvas');
 const instrumentos=document.createElement('div'),cajaVisor=document.createElement('div'),estadoVisor=document.createElement('span'),compararBtn=document.createElement('button');
 instrumentos.className='pol-cam-instrumento';cajaVisor.className='pol-cam-visor-wrap';estadoVisor.className='pol-cam-indicador';compararBtn.className='pol-cam-comparar';compararBtn.type='button';
 lado.className='pol-lado';visor.className='pol-visor';esquema.className='pol-cam-esquema';visor.width=W;visor.height=H;esquema.width=ANCHO*2;esquema.height=ALTO*2;lado.width=ANCHO*2;lado.height=264;
 esquema.setAttribute('role','slider');esquema.setAttribute('aria-label','Ángulo de la cámara respecto a la normal');esquema.setAttribute('aria-valuemin','0');esquema.setAttribute('aria-valuemax','75');esquema.tabIndex=0;
 lado.setAttribute('role','slider');lado.setAttribute('aria-label','Giro del filtro polarizador');lado.setAttribute('aria-valuemin','0');lado.setAttribute('aria-valuemax','180');lado.tabIndex=0;
 visor.setAttribute('aria-label','Visor de cámara simulada. Mantén pulsada la imagen o la barra espaciadora para comparar sin filtro.');visor.tabIndex=0;
 instrumentos.append(esquema,lado);cajaVisor.append(visor,estadoVisor,compararBtn);host.append(instrumentos,cajaVisor);
 const g=lado.getContext('2d'),d=esquema.getContext('2d'),v=visor.getContext('2d'),img=v.createImageData(W,H);g.setTransform(2,0,0,2,0,0);d.setTransform(2,0,0,2,0,0);
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(W,H,false);
 const copy=document.createElement('canvas');copy.width=W;copy.height=H;const ctx=copy.getContext('2d',{willReadFrequently:true});
 const cam=new T.PerspectiveCamera(27,1.5,.05,150);
 let seed=42;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 const mat=(color,roughness=.8)=>new T.MeshStandardMaterial({color,roughness});
 function mesh(scene,geo,m,x,y,z){const o=new T.Mesh(geo,m);o.position.set(x,y,z);scene.add(o);return o}
 function box(scene,w,h,d,m,x,y,z){return mesh(scene,new T.BoxGeometry(w,h,d),m,x,y,z)}
 function scene(bg){const s=new T.Scene();s.background=new T.Color(bg);s.add(new T.HemisphereLight(0xe4efff,0x64513d,2));const l=new T.DirectionalLight(0xffe6c6,2.4);l.position.set(-5,12,8);s.add(l);return s}
 const water=scene(0x567c73),sky=scene(0x91bde1),shop=scene(0x303137),street=scene(0xa6c8df);
 box(water,100,.2,100,mat(0x756d50),0,-2.3,0);
 const stones=[0x81796a,0xb0a38b,0x575f59,0x9b856d].map(c=>mat(c));
 for(let i=0;i<420;i++){const o=mesh(water,new T.SphereGeometry(.2+rand()*.35,7,5),stones[i%4],(rand()-.5)*24,-2.15+rand()*.15,(rand()-.5)*24);o.scale.set(1+rand(),.35+rand()*.5,1+rand());o.rotation.set(rand()*3,rand()*3,rand()*3)}
 const leaf=mat(0x365b32);for(let i=0;i<90;i++){const o=mesh(water,new T.SphereGeometry(.15,8,6),leaf,(rand()-.5)*18,-1.85,(rand()-.5)*18);o.scale.set(.3,2+rand()*3,.7);o.rotation.z=(rand()-.5)*.8}
 for(let i=0;i<5;i++){const x=(i-2)*1.1,z=-1-i*.5;const m=mat(i%2?0xd4b777:0xb95b32);const o=mesh(water,new T.SphereGeometry(.24,16,10),m,x,-1.2,z);o.scale.set(2,.65,.45);const tail=mesh(water,new T.ConeGeometry(.18,.28,3),m,x-.55,-1.2,z);tail.rotation.z=-Math.PI/2}
 const cloud=new T.MeshBasicMaterial({color:0xe9f0f3});for(let i=0;i<65;i++){const o=mesh(sky,new T.SphereGeometry(1+rand()*2,12,8),cloud,(rand()-.5)*65,12+rand()*3,(rand()-.5)*65);o.scale.set(2,.25,1)}
 const trunk=mat(0x665342),foliage=[mat(0x34563b),mat(0x52754a)];for(let i=0;i<16;i++){const x=(i-8)*2;mesh(sky,new T.CylinderGeometry(.13,.25,5,8),trunk,x,2.5,-12);const o=mesh(sky,new T.SphereGeometry(2,12,8),foliage[i%2],x,5,-12);o.scale.y=1.5}
 box(shop,20,12,.3,mat(0xc5b49b),0,0,-8);box(shop,20,.2,20,mat(0x65594c),0,-2.3,-5);
 const wood=mat(0x705039);for(let j=0;j<3;j++){box(shop,9,.13,1.5,wood,0,-1.6+j*1.35,-4);for(let i=0;i<12;i++){const m=mat([0x8b3c2b,0x315c69,0xd4c19b,0x40533a][i%4]);box(shop,.35,.45+rand()*.35,.35,m,(i-5.5)*.65,-1.25+j*1.35,-4)}}
 for(let i=0;i<12;i++){const x=(i-6)*3;const h=5+rand()*5;box(street,2.9,h,2,mat([0xa98b72,0xc3b5a2,0x918b81][i%3]),x,h/2-2,12);for(let j=0;j<4;j++)for(let k=0;k<2;k++)box(street,.65,.85,.05,mat(0x384b5c),x+(k-.5)*1.2,j*1.3-1,10.97)}
 box(street,100,.2,100,mat(0x66696b),0,-2.2,0);
 let active=false;let state=api.getEstado(),cached='',layers=null,compare=false,pulsado=false,drag=null,dragCam=null;const abort=new AbortController();
 function capture(s,flip){renderer.render(s,cam);ctx.save();if(flip==='x'){ctx.translate(W,0);ctx.scale(-1,1)}if(flip==='y'){ctx.translate(0,H);ctx.scale(1,-1)}ctx.drawImage(renderer.domElement,0,0);ctx.restore();return ctx.getImageData(0,0,W,H).data}
 function renderLayers(c){const a=c.theta*Math.PI/180;const glass=c.medio==='vidrio';cam.fov=27;cam.updateProjectionMatrix();if(glass){cam.position.set(3*Math.sin(a),0,3*Math.cos(a));cam.lookAt(0,0,0);const f=capture(shop);cam.position.set(3*Math.sin(a),0,-3*Math.cos(a));cam.lookAt(0,0,0);return [capture(street,'x'),f]}cam.position.set(0,3*Math.cos(a)+.1,3*Math.sin(a));cam.lookAt(0,0,0);const f=capture(water);cam.position.set(0,-3*Math.cos(a)-.1,3*Math.sin(a));cam.lookAt(0,0,0);return [capture(sky,'y'),f]}
 function dibujarAnillo(c){
  const w=ANCHO,h=132,x=w/2,y=h*.48,r=43;g.clearRect(0,0,w,h);
  const fondo=g.createLinearGradient(0,0,w,h);fondo.addColorStop(0,'#1a2b36');fondo.addColorStop(1,'#0a141e');g.fillStyle=fondo;g.fillRect(0,0,w,h);
  const grad=g.createLinearGradient(x-r,y-r,x+r,y+r);grad.addColorStop(0,'#b1bec6');grad.addColorStop(.24,'#354554');grad.addColorStop(.55,'#1b252e');grad.addColorStop(1,'#8fa2ae');g.fillStyle=grad;g.beginPath();g.arc(x,y,r+6,0,7);g.fill();
  g.strokeStyle='#10181f';g.lineWidth=7;g.beginPath();g.arc(x,y,r,0,7);g.stroke();
  for(let i=0;i<60;i++){let a=i*Math.PI/30;g.strokeStyle=i%5===0?'#99aab5':'#687783';g.lineWidth=i%5===0?1.5:.7;g.beginPath();g.moveTo(x+(r+1)*Math.cos(a),y+(r+1)*Math.sin(a));g.lineTo(x+(r+5)*Math.cos(a),y+(r+5)*Math.sin(a));g.stroke()}
  const cristal=g.createRadialGradient(x-r*.35,y-r*.35,0,x,y,r);cristal.addColorStop(0,c.conFiltro?'#456977':'#89a5b2');cristal.addColorStop(.8,c.conFiltro?'#152b37':'#445c69');cristal.addColorStop(1,'#091117');g.fillStyle=cristal;g.beginPath();g.arc(x,y,r-5,0,7);g.fill();
  const a=c.filtro*Math.PI/180;g.lineWidth=3;g.strokeStyle=c.conFiltro?'#55e4eb':'#77909c';g.beginPath();g.moveTo(x-(r-8)*Math.cos(a),y+(r-8)*Math.sin(a));g.lineTo(x+(r-8)*Math.cos(a),y-(r-8)*Math.sin(a));g.stroke();g.fillStyle=g.strokeStyle;g.beginPath();g.arc(x+(r-8)*Math.cos(a),y-(r-8)*Math.sin(a),3,0,7);g.fill();
  g.textBaseline='middle';g.font='600 13px Manrope,sans-serif';g.textAlign='left';g.fillStyle='#cedde7';g.fillText('Polarizador',12,48);g.fillStyle='#9fb5c3';g.font='12px Manrope,sans-serif';g.fillText('Arrastra el anillo',12,66);g.textAlign='right';g.fillStyle='#54e5e9';g.font='700 21px JetBrains Mono,monospace';g.fillText(c.filtro+'°',w-14,50);g.font='12px Manrope,sans-serif';g.fillStyle='#b8cbd8';g.fillText(c.conFiltro?'Con filtro':'Sin filtro',w-14,72);
 }
 function draw(){
  if(!active)return;const c=state.camara,key=c.medio+':'+c.theta;if(key!==cached){layers=renderLayers(c);cached=key}
  const sin=!c.conFiltro||compare||pulsado;componerCapas(...layers,W,H,{medio:c.medio,theta:c.theta,filtro:sin?null:c.filtro},{destino:img.data});v.putImageData(img,0,0);
  dibujarEsquema(d,c);dibujarAnillo(c);
  const bg=api.bloqueado('camara.theta'),bf=api.bloqueado('camara.filtro')||!c.conFiltro;
  esquema.setAttribute('aria-valuenow',String(c.theta));esquema.setAttribute('aria-disabled',String(bg));esquema.tabIndex=bg?-1:0;
  lado.setAttribute('aria-valuenow',String(c.filtro));lado.setAttribute('aria-disabled',String(bf));lado.tabIndex=bf?-1:0;
  estadoVisor.textContent='Vista simulada · '+(sin?'sin filtro':'con filtro');compararBtn.disabled=!c.conFiltro;compararBtn.setAttribute('aria-pressed',String(compare||pulsado));compararBtn.textContent=compare?'Volver al filtro':'Comparar sin filtro';
 }
 const on=(el,n,f)=>el.addEventListener(n,f,{signal:abort.signal});
 function moverCamara(e){if(api.bloqueado('camara.theta'))return;const b=esquema.getBoundingClientRect(),theta=anguloDesdePunto(state.camara.medio,(e.clientX-b.left)*ANCHO/b.width,(e.clientY-b.top)*ALTO/b.height);if(theta!==null)api.emitir('camara.theta',Math.round(theta*2)/2)}
 function moverFiltro(e){if(!state.camara.conFiltro||api.bloqueado('camara.filtro'))return;const b=lado.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height*.48;if(Math.hypot(x,y)<5)return;const a=Math.atan2(-y,x)*180/Math.PI;api.emitir('camara.filtro',Math.round((a%180+180)%180))}
 on(esquema,'pointerdown',e=>{if(api.bloqueado('camara.theta'))return;dragCam=e.pointerId;esquema.setPointerCapture(e.pointerId);moverCamara(e)});
 on(esquema,'pointermove',e=>{if(dragCam===e.pointerId)moverCamara(e)});for(const n of ['pointerup','pointercancel','lostpointercapture'])on(esquema,n,()=>{dragCam=null});
 on(lado,'pointerdown',e=>{if(!state.camara.conFiltro||api.bloqueado('camara.filtro'))return;drag=e.pointerId;lado.setPointerCapture(e.pointerId);moverFiltro(e)});
 on(lado,'pointermove',e=>{if(drag===e.pointerId)moverFiltro(e)});for(const n of ['pointerup','pointercancel','lostpointercapture'])on(lado,n,()=>{drag=null});
 function teclado(el,control,max,paso){on(el,'keydown',e=>{const delta={ArrowLeft:-paso,ArrowDown:-paso,ArrowRight:paso,ArrowUp:paso,PageDown:-10,PageUp:10}[e.key];if(delta===undefined&&!['Home','End'].includes(e.key))return;e.preventDefault();if(api.bloqueado(control)||(control==='camara.filtro'&&!state.camara.conFiltro))return;const valor=state.camara[control.split('.')[1]];api.emitir(control,e.key==='Home'?0:e.key==='End'?max:Math.max(0,Math.min(max,valor+delta)))})}
 teclado(esquema,'camara.theta',75,.5);teclado(lado,'camara.filtro',180,1);
 on(compararBtn,'click',()=>{compare=!compare;pulsado=false;draw()});
 visor.style.touchAction='pan-y';on(visor,'pointerdown',e=>{if(!state.camara.conFiltro)return;pulsado=true;visor.setPointerCapture(e.pointerId);draw()});for(const n of ['pointerup','pointercancel','lostpointercapture'])on(visor,n,()=>{pulsado=false;draw()});
 on(visor,'keydown',e=>{if(e.code==='Space'){e.preventDefault();pulsado=true;draw()}});on(visor,'keyup',e=>{if(e.code==='Space'){e.preventDefault();pulsado=false;draw()}});on(visor,'blur',()=>{pulsado=false;draw()});
 visor.title='Mantén pulsado para comparar sin filtro';
 function redimensionar(){}
 redimensionar();return {actualizar(e){if(state.camara.conFiltro!==e.camara.conFiltro){compare=false;pulsado=false}state=e;draw()},activar(si){if(active===si)return;active=si;if(si)draw();else {compare=false;pulsado=false}},redimensionar,desmontar(){abort.abort();for(const s of [water,sky,shop,street])s.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});renderer.dispose();renderer.forceContextLoss();instrumentos.remove();cajaVisor.remove()}}
}
