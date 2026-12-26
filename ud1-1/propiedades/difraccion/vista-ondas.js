import * as T from '../../../ud2-2/comun3d/vendor/three-mtalab.js';
import { campoHuygens } from '../difraccion.js';
import { W,H,rgb,tinte,pintarPared,escalaCubeta,abertura3D,pintarLupa,radioHazUm,texturaImpacto,ESCALA_ABERTURA_3D,ALTO_RENDIJA_UM, xSonda, uSonda, textoSonda, guiasAnulacion, pintarFases, pintarPerfil, ondasRelativas } from './visual.js';

export function crearVista(cont,api){
 const root=document.createElement('div');root.className='dif-visual';root.innerHTML='<div class="dif-vbar" role="group" aria-label="Ajustes de visualización"><button type="button" data-lupa aria-pressed="true">Lupa</button><button type="button" data-perfil aria-pressed="false" hidden>Perfil</button><button type="button" data-zoom-pared aria-pressed="false" hidden>Ampliar ×4</button><button type="button" data-nodos aria-pressed="false" hidden>Zonas de anulación</button><label>Exposición <select aria-label="Exposición del patrón"><option value="1">×1</option><option value="4" selected>×4</option><option value="16">×16</option></select></label></div><div class="dif-stage"></div><div class="dif-caption"></div>';cont.append(root);
 const stage=root.querySelector('.dif-stage'),caption=root.querySelector('.dif-caption'),sel=root.querySelector('select');
 const wall=document.createElement('canvas'), wallZoom=document.createElement('canvas'), wave=document.createElement('canvas');wave.setAttribute('aria-label','Frentes de onda antes y después de la abertura');wall.setAttribute('aria-label','Patrón de difracción en pared de 150 por 112,5 mm');wallZoom.setAttribute('aria-label','Ampliación de la zona central de la pared');wallZoom.hidden=true;
 const wallWrap=document.createElement('div');wallWrap.className='dif-wall';wallWrap.innerHTML='<div class="dif-patron"><div class="dif-sonda-marca" hidden><span></span></div><div class="dif-escala-pared" hidden><span></span><span>0</span><span></span></div></div><div class="dif-perfil" hidden><div class="dif-perfil-leyenda"><span>Intensidad de las dos rendijas</span><span>Envolvente (una rendija)</span></div><canvas aria-label="Perfil de intensidad relativa y envolvente de difracción"></canvas></div><div class="dif-sonda-info" hidden><div class="dif-sonda-cab"><strong>Punto de prueba</strong><output data-sonda-x></output><span data-sonda-tipo></span><small data-amplitud-relativa>Amplitudes relativas</small></div><canvas aria-label="Ondas que llegan al punto de prueba y su suma"></canvas></div>';
 const patron=wallWrap.querySelector('.dif-patron'),marca=wallWrap.querySelector('.dif-sonda-marca'),panelSonda=wallWrap.querySelector('.dif-sonda-info'),panelPerfil=wallWrap.querySelector('.dif-perfil');
 const cvFases=panelSonda.querySelector('canvas'),cvPerfil=panelPerfil.querySelector('canvas'),bsPerfil=root.querySelector('[data-perfil]'),bsNodos=root.querySelector('[data-nodos]'),bsZoom=root.querySelector('[data-zoom-pared]'),escalaPared=patron.querySelector('.dif-escala-pared');
 patron.prepend(wall,wallZoom);stage.append(wallWrap,wave);wave.hidden=true;wallWrap.hidden=true;
 let mostrarPerfil=false,mostrarNodos=false,mostrarZoom=false,zoomKey='',arrastre=null,cacheNodos=[],claveNodos='';

 const lupa=document.createElement('div');lupa.className='dif-lupa';lupa.innerHTML='<canvas width="440" height="220" aria-label="Detalle ampliado de la abertura iluminada por el láser, escala de 100 micras"></canvas><small></small>';stage.append(lupa);
 const lc=lupa.querySelector('canvas'),lt=lupa.querySelector('small'),lb=root.querySelector('[data-lupa]');let mostrarLupa=!matchMedia('(max-width: 600px)').matches,lupaKey='';lb.setAttribute('aria-pressed',String(mostrarLupa));
 const rotulos=document.createElement('div');rotulos.className='dif-rotulos';stage.append(rotulos);const labels=[];
 const aux=document.createElement('canvas');const ga=aux.getContext('2d');const g=wave.getContext('2d');let e=api.getEstado(),f=api.getFisica(),vista='3d',activo=false,raf=0,ult=0,t=0,campo=null,fieldKey='',wallKey='',exposure=4,dirty=true,dead=false;
 const col=()=>tinte(e.rendija.lambda,e.rendija.color);
 let renderer,scene,camera,controls,tex,plate,light,beam,spread,bench,apKey='',color,resize;
 const label=(txt,xyz)=>{const el=document.createElement('span');el.textContent=txt;rotulos.append(el);labels.push({el,xyz:new T.Vector3(...xyz)})};
 function situarRotulos(){
  const {width:w,height:h}=stage.getBoundingClientRect();camera.updateMatrixWorld();const usados=[];
  for(const {el,xyz} of labels){const v=xyz.clone().project(camera),x=(v.x+1)*w/2,y=(1-v.y)*h/2;
   if(v.z>1||v.z<-1||x<0||x>w||y<0||y>h){el.hidden=true;continue}el.hidden=false;
   const xx=Math.max(el.offsetWidth/2+4,Math.min(w-el.offsetWidth/2-4,x));let yy=Math.max(15,y);
   for(const a of usados)if(Math.abs(xx-a.x)<(el.offsetWidth+a.w)/2+4&&Math.abs(yy-a.y)<25)yy=a.y+26;
   el.style.left=xx+'px';el.style.top=yy+'px';usados.push({x:xx,y:yy,w:el.offsetWidth});
  }
 }
 function actualizarLupa(){const r=e.rendija,k=JSON.stringify([r.abertura,r.a,r.d,r.D,r.lambda,!!r.color]);if(k===lupaKey)return;lupaKey=k;pintarLupa(lc,r);lt.textContent=r.abertura==='circular'?'Ø '+r.D+' µm':r.a+' µm de ancho'+(r.abertura==='dos'?' · '+r.d+' µm entre centros':'');}
 // Geometría de la escena. La pantalla representa la pared de 150 × 112,5 mm (textura imagenPared).
 const Y=2.25,AX=-1.05,WX=4.4,SW=5.4,SH=SW*.75,LX=-4;
 const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const q=c.getContext('2d'),gr=q.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.25,'rgba(255,255,255,.45)');gr.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=gr;q.fillRect(0,0,128,128);return c})();
 const impactoCv=document.createElement('canvas');impactoCv.width=impactoCv.height=256;
 const reflejoCv=document.createElement('canvas');reflejoCv.width=256;reflejoCv.height=64;
 let impacto,reflejo,brilloLaser,brilloAbertura,halo,usuarioMovio=false;
 function make3d(){
  renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(1.75,devicePixelRatio||1));renderer.domElement.setAttribute('aria-label','Banco óptico 3D con láser, abertura y pared');stage.prepend(renderer.domElement);
  // Laboratorio a oscuras: la luz de la escena es tenue para que el patrón sea lo más brillante.
  scene=new T.Scene();scene.background=new T.Color(0x05090e);camera=new T.PerspectiveCamera(36,1,.1,80);
  controls=new T.OrbitControls(camera,renderer.domElement);controls.enablePan=false;controls.minDistance=4;controls.maxDistance=26;controls.maxPolarAngle=Math.PI*.48;controls.addEventListener('start',()=>{usuarioMovio=true});controls.addEventListener('change',()=>{dirty=true;if(!activo&&vista==='3d')draw()});
  scene.add(new T.HemisphereLight(0x9fb8d0,0x1a1a22,.55));const key=new T.DirectionalLight(0xffe6c6,.75);key.position.set(-4,7,5);scene.add(key);const rim=new T.DirectionalLight(0x6fa8e8,.7);rim.position.set(5,5,-4);scene.add(rim);
  const dark=new T.MeshStandardMaterial({color:0x26313d,metalness:.3,roughness:.5}),metal=new T.MeshStandardMaterial({color:0x95a6b6,metalness:.7,roughness:.28}),black=new T.MeshStandardMaterial({color:0x0b1118,metalness:.35,roughness:.5});
  const mesh=(geo,mat,parent,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m};
  const box=(p,w,h,d,m,x,y,z)=>mesh(new T.BoxGeometry(w,h,d),m,p,x,y,z),cyl=(p,r,h,m,x,y,z)=>mesh(new T.CylinderGeometry(r,r,h,40),m,p,x,y,z);
  const aditivo=(o={})=>new T.MeshBasicMaterial(Object.assign({color:0xffffff,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false},o));
  bench=new T.Group();scene.add(bench);box(bench,10.1,.2,4.7,dark,0,-.12,0);for(const z of [-1.65,1.65])box(bench,9.7,.08,.14,metal,0,.03,z);
  for(let i=0;i<12;i++)for(const z of [-1.99,1.99])cyl(bench,.034,.013,black,-4.55+i*.83,.0,z);
  function soporte(x){box(bench,.82,.16,1.15,black,x,.12,0);cyl(bench,.095,Y-.48,metal,x,(Y-.48)/2+.2,0);cyl(bench,.16,.17,black,x,Y-.37,0)}
  soporte(LX);soporte(AX);const laser=cyl(bench,.34,1.32,dark,LX,Y,0);laser.rotation.z=Math.PI/2;
  for(const x of [LX-.6,LX+.55]){const n=cyl(bench,.37,.14,metal,x,Y,0);n.rotation.z=Math.PI/2}
  light=cyl(bench,1,.04,aditivo({opacity:1}),LX+.7,Y,0);light.rotation.z=Math.PI/2;
  plate=new T.Group();plate.position.set(AX,Y,0);bench.add(plate);const ring=mesh(new T.TorusGeometry(.92,.07,12,56),metal,plate);ring.rotation.y=Math.PI/2;
  const holder=new T.Group();holder.name='abertura';plate.add(holder);
  // Impacto del láser en la cara de entrada de la placa: placa iluminada y aberturas en negro (como la lupa).
  const impactoTex=new T.CanvasTexture(impactoCv);impactoTex.colorSpace=T.SRGBColorSpace;
  impacto=mesh(new T.PlaneGeometry(1,1),aditivo({map:impactoTex,side:T.DoubleSide}),plate,-.012,0,0);impacto.rotation.y=-Math.PI/2;
  // Pantalla mayor, marco y pies; la textura sigue siendo la pared de 150 × 112,5 mm.
  box(scene,.18,SH+.25,SW+.25,black,WX+.12,Y,0);box(scene,.06,SH+.14,SW+.14,metal,WX+.018,Y,0);
  tex=new T.CanvasTexture(wall);tex.colorSpace=T.SRGBColorSpace;
  const screen=mesh(new T.PlaneGeometry(SW,SH),new T.MeshBasicMaterial({map:tex,toneMapped:false}),scene,WX-.024,Y,0);screen.rotation.y=-Math.PI/2;
  for(const z of [-(SW/2-.35),SW/2-.35]){box(scene,.7,.12,.7,black,WX,.07,z);box(scene,.12,Y-SH/2,.12,metal,WX,(Y-SH/2)/2+.1,z)}
  // Luz que la pantalla devuelve sobre la mesa: perfil del patrón, difuminado y atenuado al alejarse.
  const reflejoTex=new T.CanvasTexture(reflejoCv);reflejoTex.colorSpace=T.SRGBColorSpace;
  reflejo=mesh(new T.PlaneGeometry(SW,2.4),aditivo({map:reflejoTex,opacity:.6}),scene,WX-1.25,.006,0);reflejo.rotation.x=-Math.PI/2;reflejo.rotation.z=-Math.PI/2;
  // Haz: núcleo y halo coaxiales, de la salida del láser a la placa.
  const largo=AX-(LX+.7);
  beam=cyl(bench,1,largo,aditivo({opacity:.55}),(AX+LX+.7)/2,Y,0);beam.rotation.z=Math.PI/2;
  halo=cyl(bench,1,largo,aditivo({opacity:.09}),(AX+LX+.7)/2,Y,0);halo.rotation.z=Math.PI/2;
  const sm=aditivo({opacity:.4,side:T.DoubleSide,vertexColors:true});spread=new T.Mesh(new T.BufferGeometry(),sm);bench.add(spread);
  const brillo=(x,y,z,s)=>{const sp=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(glowTex),blending:T.AdditiveBlending,depthWrite:false,transparent:true,toneMapped:false}));sp.position.set(x,y,z);sp.scale.set(s,s,1);scene.add(sp);return sp};
  brilloLaser=brillo(LX+.72,Y,0,.55);brilloAbertura=brillo(AX+.03,Y,0,.35);
  label('Láser',[LX,Y+.62,0]);label('Abertura',[AX,Y+1.18,0]);label('Pared · 1 m',[WX,Y+SH/2+.4,0]);
  encuadre();
  return {holder,black,mesh};
 }
 // Encuadre inicial: tres cuartos desde detrás de la abertura, con la pared como protagonista.
 function encuadre(){
  // Láser, abertura y pared a la vez; para ver el patrón de cerca está la vista Pared.
  const a=camera.aspect||1.6,estrecho=a<1.35;
  if(estrecho){camera.position.set(-13,3.5,7);controls.target.set(.55,1.9,0);camera.fov=29+Math.max(0,1.2-a)*30}
  else{camera.position.set(-8,4.5,6);controls.target.set(.1,1.9,0);camera.fov=31+Math.max(0,1.6-a)*14}
  camera.updateProjectionMatrix();controls.update();
 }
 function actualizar3d(){
  if(!renderer||!parts)return;const r=e.rendija,k=JSON.stringify([r.abertura,r.a,r.d,r.D,r.lambda,!!r.color]);if(k===apKey)return;apKey=k;
  color=new T.Color().setRGB(...tinte(r.lambda,r.color),T.SRGBColorSpace);for(const m of [light,beam,halo,brilloLaser,brilloAbertura])m.material.color.copy(color);
  const {holder,black,mesh}=parts;for(const m of [...holder.children]){m.geometry.dispose();holder.remove(m)}
  const s=new T.Shape();s.moveTo(-.87,-.87);s.lineTo(.87,-.87);s.lineTo(.87,.87);s.lineTo(-.87,.87);s.closePath();
  const hole=(x,w,h)=>{const p=new T.Path();p.moveTo(x-w/2,-h/2);p.lineTo(x-w/2,h/2);p.lineTo(x+w/2,h/2);p.lineTo(x+w/2,-h/2);p.closePath();s.holes.push(p)};
  const ab=abertura3D(r),K=ESCALA_ABERTURA_3D,rh=radioHazUm(r)*K;
  if(r.abertura==='circular'){const p=new T.Path();p.absarc(0,0,ab.diametro/2,0,Math.PI*2,true);s.holes.push(p)}
  else for(const z of ab.centros)hole(z,ab.ancho,ab.alto);
  const m=mesh(new T.ShapeGeometry(s,48),black,holder);m.rotation.y=-Math.PI/2;m.material.side=T.DoubleSide;
  // Haz más ancho que la abertura: la mayor parte de la luz se queda en la placa.
  beam.scale.set(rh*.55,1,rh*.55);halo.scale.set(rh*1.5,1,rh*1.5);light.scale.set(rh*.6,1,rh*.6);brilloLaser.scale.set(rh*9,rh*9,1);
  const lado=texturaImpacto(impactoCv,r)*K;impacto.scale.set(lado,lado,1);impacto.material.map.needsUpdate=true;
  const paso=r.abertura==='circular'?Math.PI*(r.D/2)**2:(r.abertura==='dos'?2:1)*r.a*ALTO_RENDIJA_UM,frac=Math.min(1,paso/(Math.PI*radioHazUm(r)**2));
  brilloAbertura.scale.setScalar(.12+.5*Math.sqrt(frac));brilloAbertura.material.opacity=.35+.65*Math.sqrt(frac);
  // Envolvente de los haces difractados: nace en cada abertura y llega a la zona central calculada.
  const extent=Math.max(.03,Math.min(SW/2-.03,(f.patron.anchoCentral||f.unaRendija.anchoCentral)/150*SW/2)),sy=Y,x=AX+.01,end=WX-.04;
  const v=[],col=[],c0=[color.r,color.g,color.b],c1=c0.map(q=>q*.28),P=(p,cc)=>{v.push(...p);col.push(...cc)};
  if(r.abertura==='circular'){
   const radio=ab.diametro/2,N=48;
   for(let i=0;i<N;i++){const a=i*2*Math.PI/N,b=(i+1)*2*Math.PI/N,A=[x,sy+radio*Math.cos(a),radio*Math.sin(a)],B=[x,sy+radio*Math.cos(b),radio*Math.sin(b)],C=[end,sy+extent*Math.cos(a),extent*Math.sin(a)],D=[end,sy+extent*Math.cos(b),extent*Math.sin(b)];P(A,c0);P(B,c0);P(C,c1);P(B,c0);P(D,c1);P(C,c1)}
  }else for(const z of ab.centros){
   // Abanico en el plano de difracción (perpendicular a las rendijas).
P([x,sy,z-ab.ancho/2],c0);P([x,sy,z+ab.ancho/2],c0);P([end,sy,-extent],c1);P([x,sy,z+ab.ancho/2],c0);P([end,sy,extent],c1);P([end,sy,-extent],c1);
  }
  spread.geometry.dispose();spread.geometry=new T.BufferGeometry();spread.geometry.setAttribute('position',new T.Float32BufferAttribute(v,3));spread.geometry.setAttribute('color',new T.Float32BufferAttribute(col,3));
 }
 // Reflejo en la mesa a partir de la imagen de la pared ya pintada.
 function actualizarReflejo(){
  if(!reflejo)return;const q=reflejoCv.getContext('2d'),n=reflejoCv.width,m=reflejoCv.height,I=f.patron.intensidad,P=f.pantalla,tipo=f.abertura.tipo;
  const perfil=new Float32Array(n);let total=0;for(let i=0;i<n;i++){let s=0;for(let j=0;j<4;j++){const x=(2*(i+(j+.5)/4)/n-1)*P;s+=Math.min(1,exposure*I(tipo==='circular'?Math.abs(x):x))}perfil[i]=s/4;total+=perfil[i]}
  const suave=new Float32Array(n);for(let i=0;i<n;i++){let s=0,c=0;for(let j=-6;j<=6;j++){const t=i+j;if(t>=0&&t<n){s+=perfil[t];c++}}suave[i]=s/c}
  const [R,G,B]=col().map(x=>x*255),im=q.createImageData(n,m);
  for(let y=0;y<m;y++){const fade=Math.pow(1-y/(m-1),1.6);for(let i=0;i<n;i++){const v=suave[i]*fade,p=4*(y*n+i);im.data[p]=R*v;im.data[p+1]=G*v;im.data[p+2]=B*v;im.data[p+3]=255}}
  q.putImageData(im,0,0);reflejo.material.map.needsUpdate=true;
 }
 let parts;
 try{parts=make3d()}catch(err){console.warn('Difracción: WebGL no disponible; se conserva la pared y las ondas.',err);renderer?.domElement.remove();renderer?.dispose();renderer=null;vista='pared';}
 function dibujarGrafico(cv,fn){
  const b=cv.getBoundingClientRect();if(b.width<2||b.height<2)return;const d=Math.min(2,devicePixelRatio||1),w=Math.round(b.width*d),h=Math.round(b.height*d);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}const q=cv.getContext('2d');q.setTransform(d,0,0,d,0,0);fn(q,b.width,b.height);
 }
 const semiVisible=()=>mostrarZoom&&f.sonda?f.pantalla/4:f.pantalla;
 function actualizarSonda(){
  const p=f.sonda,doble=!!p,visible=vista==='pared'&&doble;
  wallWrap.classList.toggle('dif-doble',doble);marca.hidden=!visible;escalaPared.hidden=!visible;wallZoom.hidden=!visible||!mostrarZoom;wall.hidden=visible&&mostrarZoom;bsZoom.hidden=!visible;bsZoom.setAttribute('aria-pressed',String(mostrarZoom));bsZoom.textContent=mostrarZoom?'Ver pared completa':'Ampliar ×4';panelSonda.hidden=!visible;panelPerfil.hidden=!visible||!mostrarPerfil;
  bsPerfil.hidden=!visible;bsPerfil.setAttribute('aria-pressed',String(mostrarPerfil));
  bsNodos.hidden=!(vista==='ondas'&&doble);bsNodos.setAttribute('aria-pressed',String(mostrarNodos));
  patron.classList.toggle('dif-sonda-activa',visible);
  if(!visible){patron.removeAttribute('role');patron.removeAttribute('tabindex');patron.removeAttribute('aria-label');return}
  const x=e.sonda?.x??0,P=semiVisible(),fuera=Math.abs(x)>P,bloqueado=api.bloqueado('sonda.x');
  patron.setAttribute('role','slider');patron.setAttribute('tabindex',bloqueado?'-1':'0');patron.setAttribute('aria-label','Punto de prueba en la pared. Arrastra o usa las flechas del teclado.');patron.setAttribute('aria-valuemin',String(fuera?-f.pantalla:-P));patron.setAttribute('aria-valuemax',String(fuera?f.pantalla:P));patron.setAttribute('aria-valuenow',String(x));patron.setAttribute('aria-disabled',String(bloqueado));
  const mm=x.toLocaleString('es-ES',{maximumFractionDigits:2});patron.setAttribute('aria-valuetext',mm+' mm. '+(fuera?'Punto fuera de la ampliación. ': '')+textoSonda(p));marca.hidden=fuera;marca.style.left=100*uSonda(x,P)+'%';const l=P.toLocaleString('es-ES');escalaPared.firstElementChild.textContent='−'+l+' mm';escalaPared.lastElementChild.textContent='+'+l+' mm';
  panelSonda.querySelector('[data-sonda-x]').textContent=mm+' mm';panelSonda.querySelector('[data-sonda-tipo]').textContent=fuera?'Punto fuera de la ampliación':textoSonda(p);panelSonda.querySelector('[data-amplitud-relativa]').hidden=p.minimoDifraccion;
  dibujarGrafico(cvFases,(q,w,h)=>pintarFases(q,w,h,ondasRelativas(p)));
  if(mostrarPerfil)dibujarGrafico(cvPerfil,(q,w,h)=>pintarPerfil(q,w,h,f,x,P));
 }
 function moverSonda(ev){const b=patron.getBoundingClientRect();if(b.width>0&&vista==='pared'&&f.sonda&&!api.bloqueado('sonda.x'))api.emitir('sonda.x',xSonda((ev.clientX-b.left)/b.width,semiVisible()))}
 patron.addEventListener('pointerdown',ev=>{if(!f.sonda||vista!=='pared'||api.bloqueado('sonda.x')||ev.button!==0)return;ev.preventDefault();patron.focus({preventScroll:true});arrastre=ev.pointerId;patron.setPointerCapture(ev.pointerId);moverSonda(ev)});
 patron.addEventListener('pointermove',ev=>{if(arrastre===ev.pointerId)moverSonda(ev)});
 const fin=ev=>{if(arrastre===ev.pointerId){arrastre=null;if(patron.hasPointerCapture(ev.pointerId))patron.releasePointerCapture(ev.pointerId)}};patron.addEventListener('pointerup',fin);patron.addEventListener('pointercancel',fin);patron.addEventListener('lostpointercapture',()=>{arrastre=null});
 patron.addEventListener('keydown',ev=>{if(!f.sonda||vista!=='pared'||api.bloqueado('sonda.x'))return;const x=e.sonda?.x??0,p=semiVisible(),paso=ev.shiftKey?1:.1;let v;
  switch(ev.key){case 'ArrowLeft':case 'ArrowDown':v=x-paso;break;case 'ArrowRight':case 'ArrowUp':v=x+paso;break;case 'PageUp':v=x+5;break;case 'PageDown':v=x-5;break;case 'Home':v=-p;break;case 'End':v=p;break;default:return}ev.preventDefault();api.emitir('sonda.x',Math.max(-p,Math.min(p,v)));
 });
 bsZoom.onclick=()=>{mostrarZoom=!mostrarZoom;actualizarLeyenda();draw()};bsPerfil.onclick=()=>{mostrarPerfil=!mostrarPerfil;actualizarSonda()};bsNodos.onclick=()=>{mostrarNodos=!mostrarNodos;bsNodos.setAttribute('aria-pressed',String(mostrarNodos));actualizarLeyenda();ondas()};
 function actualizarLeyenda(){if(vista==='ondas')caption.textContent='Vista cenital esquemática · no a escala'+(mostrarNodos&&f.sonda?' · líneas: anulación aproximada desde los centros':'');else if(vista==='pared')caption.textContent=f.sonda?'Arrastra el punto por las franjas · '+(mostrarZoom?'ampliación ×4 · ':'')+'exposición visual ×'+exposure:'Pared frontal · 150 × 112,5 mm · exposición visual ×'+exposure;}
 function prepararPared(){const {tipo,a,d,D,lambda,L}=f.abertura;const k=JSON.stringify([tipo,tipo==='circular'?D:a,tipo==='dos'?d:0,lambda,L,!!e.rendija.color])+'/'+exposure;if(k===wallKey)return;wallKey=k;pintarPared(wall,f,exposure,f.pantalla,col());if(tex)tex.needsUpdate=true;actualizarReflejo()}
 function prepararCampo(){const k=JSON.stringify(f.cubeta);if(k===fieldKey)return;fieldKey=k;const c=escalaCubeta(f.cubeta,244);campo=campoHuygens({...c,ancho:360,alto:244,x0:82,emisoresPorLambda:2});campo.aberturas=c.aberturas;campo.lambda=c.lambda;let max=0;for(let i=0;i<campo.re.length;i++)if(i%360>85)max=Math.max(max,Math.hypot(campo.re[i],campo.im[i]));campo.gain=1/(max*.60||1);aux.width=360;aux.height=244;campo.imagen=ga.createImageData(360,244)}
 function ondas(){
  prepararCampo();const b=stage.getBoundingClientRect(),D=Math.min(2,devicePixelRatio||1),w=b.width,h=b.height;if(w<2||h<2)return;if(wave.width!==Math.round(w*D)||wave.height!==Math.round(h*D)){wave.width=Math.round(w*D);wave.height=Math.round(h*D)}g.setTransform(D,0,0,D,0,0);g.fillStyle='#07101a';g.fillRect(0,0,w,h);
  const {re,im,imagen,gain,aberturas,fuentes}=campo,[r,gg,bb]=col().map(x=>255*x),co=Math.cos(t*7),si=Math.sin(t*7);
  for(let i=0;i<re.length;i++){const v=(re[i]*co+im[i]*si)*(i%360<82?1:gain),u=Math.pow(Math.min(1,Math.abs(v)),.8)*(v>=0?.92:.22),p=i*4;imagen.data[p]=7+r*u;imagen.data[p+1]=12+gg*u;imagen.data[p+2]=20+bb*u;imagen.data[p+3]=255}ga.putImageData(imagen,0,0);
  const scale=Math.min((w-18)/360,(h-48)/244),WW=360*scale,HH=244*scale,L=(w-WW)/2,top=(h-HH)/2,px=L+82*scale;g.drawImage(aux,L,top,WW,HH);g.strokeStyle='#8296a7';g.strokeRect(L,top,WW,HH);
  let y=top;g.fillStyle='#8191a0';for(const a of aberturas){const yy=top+(122+a.centro-a.ancho/2)*scale;g.fillRect(px-3,y,6,Math.max(0,yy-y));y=yy+a.ancho*scale}g.fillRect(px-3,y,6,top+HH-y);
  if(mostrarNodos&&aberturas.length===2){
   const clave=JSON.stringify([aberturas,campo.lambda]);if(clave!==claveNodos){claveNodos=clave;cacheNodos=guiasAnulacion(aberturas,campo.lambda,278,122)}
   g.save();g.beginPath();g.rect(px,top,WW-82*scale,HH);g.clip();g.strokeStyle='#c9f3ff';g.lineWidth=1.15;g.setLineDash([4,4]);for(const curva of cacheNodos){g.beginPath();for(let i=0;i<curva.length;i++){const [x,y]=curva[i],X=px+x*scale,Y=top+(122+y)*scale;if(i)g.lineTo(X,Y);else g.moveTo(X,Y)}g.stroke()}g.restore();
  }
  if(e.rendija.huygens){g.fillStyle='#fff';for(const fy of fuentes){g.beginPath();g.arc(px,top+(122+fy)*scale,2,0,Math.PI*2);g.fill()}}
  g.font='600 12px Manrope,sans-serif';g.fillStyle='#d5e5f2';g.fillText('Onda plana',L,top-9);g.fillText('Frentes de onda',px+12,top-9);
 }
 function draw(){if(dead)return;prepararPared();if(vista==='pared'&&f.sonda&&mostrarZoom){const k=wallKey+'/zoom4';if(k!==zoomKey){zoomKey=k;pintarPared(wallZoom,f,exposure,semiVisible(),col())}}actualizarSonda();if(vista==='3d'&&renderer){actualizar3d();actualizarLupa();if(dirty){renderer.render(scene,camera);situarRotulos();dirty=false}}else if(vista==='ondas')ondas();if(vista!=='3d')dirty=false}
 function frame(ms){if(!activo||dead)return;const dt=Math.min(.05,(ms-(ult||ms))/1000);ult=ms;t+=dt;if(vista==='ondas')ondas();else if(dirty)draw();raf=requestAnimationFrame(frame)}
 function redimensionar(){const b=stage.getBoundingClientRect();if(b.width<2||b.height<2)return;if(renderer&&vista==='3d'){renderer.setSize(b.width,b.height,false);camera.aspect=b.width/b.height;camera.updateProjectionMatrix();if(!usuarioMovio)encuadre();dirty=true}draw()}
 const avisoAnillos=()=>f.abertura.tipo==='circular'&&f.patron.radioPrimerAnillo<8?' · Los anillos se ven mejor en la vista Pared':'';
 function cambiar(v,opciones={}){if(v==='pared'&&typeof opciones.ampliar==='boolean')mostrarZoom=opciones.ampliar;if(v==='3d'&&!renderer)v='pared';vista=v;api.vistaCambiada?.(v,!!renderer);if(renderer)renderer.domElement.hidden=v!=='3d';wallWrap.hidden=v!=='pared';wave.hidden=v!=='ondas';rotulos.hidden=v!=='3d';lb.hidden=v!=='3d';lupa.hidden=v!=='3d'||!mostrarLupa;root.querySelector('.dif-vbar').hidden=v==='ondas'&&!f.sonda;root.classList.toggle('sin-ajustes',v==='ondas'&&!f.sonda);sel.closest('label').hidden=v==='ondas';caption.textContent=v==='ondas'?'Vista cenital esquemática · aberturas reducidas en relación con λ; no a escala.':v==='pared'?'Pared frontal · 150 × 112,5 mm · exposición visual ×'+exposure:'Banco óptico · abertura y haz ampliados · patrón calculado · exposición visual ×'+exposure+avisoAnillos();actualizarLeyenda();actualizarSonda();dirty=true;redimensionar()}
 lb.onclick=()=>{mostrarLupa=!mostrarLupa;lb.setAttribute('aria-pressed',String(mostrarLupa));lupa.hidden=!mostrarLupa||vista!=='3d'};sel.onchange=()=>{exposure=+sel.value;wallKey='';cambiar(vista)};cambiar(vista);
 return {seleccionar:cambiar,actualizar(est,fis){const ver=est.rendija.huygens&&!e.rendija.huygens,abCambio=est.rendija.abertura!==e.rendija.abertura;e=est;f=fis;dirty=true;if(ver)cambiar('ondas');else if(vista==='3d'||abCambio)cambiar(vista);else draw()},activar(si){if(si===activo)return;activo=si;ult=0;if(si)raf=requestAnimationFrame(frame);else cancelAnimationFrame(raf)},redimensionar,desmontar(){dead=true;activo=false;cancelAnimationFrame(raf);controls?.dispose();scene?.traverse(o=>{o.geometry?.dispose();if(o.material){const mats=Array.isArray(o.material)?o.material:[o.material];for(const m of mats){m.map?.dispose();m.dispose()}}});renderer?.dispose();renderer?.forceContextLoss();root.remove()}};
}

