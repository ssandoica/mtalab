// Cámara: dos escenas 3D y composición fotométrica de referencia.
import * as T from '../../../ud2-2/comun3d/vendor/three-mtalab.js';
import {componerFoto} from './imagen.js';
export const componerCapas = componerFoto;
const W=480,H=320;
export function crearVista(host,api){
 const lado=document.createElement('canvas'),visor=document.createElement('canvas');
 lado.className='pol-lado';visor.className='pol-visor';visor.width=W;visor.height=H;
 lado.setAttribute('aria-label','Cámara y anillo polarizador girable');visor.setAttribute('aria-label','Visor fotográfico');
 host.append(lado,visor);
 const g=lado.getContext('2d'),v=visor.getContext('2d'),img=v.createImageData(W,H);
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
 let active=false;let state=api.getEstado(),cached='',layers=null,compare=false,drag=false;const abort=new AbortController();
 function capture(s,flip){renderer.render(s,cam);ctx.save();if(flip==='x'){ctx.translate(W,0);ctx.scale(-1,1)}if(flip==='y'){ctx.translate(0,H);ctx.scale(1,-1)}ctx.drawImage(renderer.domElement,0,0);ctx.restore();return ctx.getImageData(0,0,W,H).data}
 function renderLayers(c){const a=c.theta*Math.PI/180;const glass=c.medio==='vidrio';cam.fov=27;cam.updateProjectionMatrix();if(glass){cam.position.set(3*Math.sin(a),0,3*Math.cos(a));cam.lookAt(0,0,0);const f=capture(shop);cam.position.set(3*Math.sin(a),0,-3*Math.cos(a));cam.lookAt(0,0,0);return [capture(street,'x'),f]}cam.position.set(0,3*Math.cos(a)+.1,3*Math.sin(a));cam.lookAt(0,0,0);const f=capture(water);cam.position.set(0,-3*Math.cos(a)-.1,3*Math.sin(a));cam.lookAt(0,0,0);return [capture(sky,'y'),f]}
 function draw(){if(!active)return;const c=state.camara,key=c.medio+':'+c.theta;if(key!==cached){layers=renderLayers(c);cached=key}componerCapas(...layers,W,H,{medio:c.medio,theta:c.theta,filtro:c.conFiltro&&!compare?c.filtro:null},{destino:img.data});v.putImageData(img,0,0);
 const w=lado.width,h=lado.height,x=w/2,y=h*.48,r=Math.min(w,h)*.24;g.fillStyle='#07101a';g.fillRect(0,0,w,h);g.fillStyle='#263743';g.beginPath();g.roundRect(x-r*1.65,y-r*1.15,r*3.3,r*2.3,r*.2);g.fill();g.fillStyle='#435565';g.fillRect(x-r*.6,y-r*1.45,r*1.2,r*.4);const grad=g.createRadialGradient(x-r*.2,y-r*.2,0,x,y,r);grad.addColorStop(0,'#52778a');grad.addColorStop(.7,'#162a38');grad.addColorStop(1,'#080e15');g.fillStyle=grad;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();g.strokeStyle='#8c9ca8';g.lineWidth=r*.08;g.stroke();const a=c.filtro*Math.PI/180;g.strokeStyle=c.conFiltro?'#5ce5e9':'#677783';g.lineWidth=3;g.beginPath();g.moveTo(x-r*Math.cos(a),y+r*Math.sin(a));g.lineTo(x+r*Math.cos(a),y-r*Math.sin(a));g.stroke();g.fillStyle='#dceaf5';g.textAlign='center';g.font=Math.max(12,w*.045)+'px Manrope,sans-serif';g.fillText('Polarizador · '+c.filtro+'°',x,h*.82);g.fillText('Incidencia · '+c.theta+'°',x,h*.91)}
 const on=(el,n,f)=>el.addEventListener(n,f,{signal:abort.signal});lado.style.touchAction='none';on(lado,'pointerdown',e=>{if(api.bloqueado('camara.filtro'))return;drag=true;lado.setPointerCapture(e.pointerId)});on(lado,'pointermove',e=>{if(!drag)return;const b=lado.getBoundingClientRect();const a=Math.atan2(-(e.clientY-b.top-b.height*.48),e.clientX-b.left-b.width/2)*180/Math.PI;api.emitir('camara.filtro',Math.round((a%180+180)%180))});for(const n of ['pointerup','pointercancel','lostpointercapture'])on(lado,n,()=>drag=false);
 visor.style.touchAction='none';on(visor,'pointerdown',e=>{compare=true;visor.setPointerCapture(e.pointerId);draw()});for(const n of ['pointerup','pointercancel','lostpointercapture'])on(visor,n,()=>{compare=false;draw()});visor.title='Mantén pulsado para comparar sin filtro';
 function redimensionar(){const b=lado.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);lado.width=Math.max(1,b.width*d);lado.height=Math.max(1,b.height*d);draw()}
 redimensionar();return {actualizar(e){state=e;draw()},activar(si){active=si;if(si)draw()},redimensionar,desmontar(){abort.abort();for(const s of [water,sky,shop,street])s.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});renderer.dispose();renderer.forceContextLoss();lado.remove();visor.remove()}}
}
