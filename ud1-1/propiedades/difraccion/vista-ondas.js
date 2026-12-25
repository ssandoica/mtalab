import * as T from '../../../ud2-2/comun3d/vendor/three-mtalab.js';
import { campoHuygens } from '../difraccion.js';
import { W,H,rgb,pintarPared,escalaCubeta } from './visual.js';

export function crearVista(cont,api){
 const root=document.createElement('div');root.className='dif-visual';root.innerHTML='<div class="dif-vbar" role="group" aria-label="Vista del experimento"><button data-v="3d" aria-pressed="true">Banco 3D</button><button data-v="pared" aria-pressed="false">Pared</button><button data-v="ondas" aria-pressed="false">Ondas</button><label>Exposición <select aria-label="Exposición del patrón"><option value="1">×1</option><option value="4" selected>×4</option><option value="16">×16</option></select></label></div><div class="dif-stage"></div><div class="dif-caption"></div>';cont.append(root);
 const stage=root.querySelector('.dif-stage'),caption=root.querySelector('.dif-caption'),sel=root.querySelector('select');
 const wall=document.createElement('canvas'), wave=document.createElement('canvas');wave.setAttribute('aria-label','Frentes de onda antes y después de la abertura');wall.setAttribute('aria-label','Patrón de difracción en pared de 150 por 112,5 mm');
 const wallWrap=document.createElement('div');wallWrap.className='dif-wall';wallWrap.append(wall);stage.append(wallWrap,wave);wave.hidden=true;wallWrap.hidden=true;
 const aux=document.createElement('canvas');const ga=aux.getContext('2d');const g=wave.getContext('2d');let e=api.getEstado(),f=api.getFisica(),vista='3d',activo=false,raf=0,ult=0,t=0,campo=null,fieldKey='',wallKey='',exposure=4,dirty=true,dead=false;
 let renderer,scene,camera,controls,tex,plate,light,beam,spread,bench,apKey='',color,resize;
 const label=(txt,xyz)=>{const c=document.createElement('canvas');c.width=512;c.height=100;const q=c.getContext('2d');q.fillStyle='#132533eb';q.beginPath();q.roundRect(4,8,504,84,20);q.fill();q.fillStyle='#e7f2ff';q.font='600 35px sans-serif';q.textAlign='center';q.textBaseline='middle';q.fillText(txt,256,51);const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;const sp=new T.Sprite(new T.SpriteMaterial({map:tx,depthTest:false}));sp.position.set(...xyz);sp.scale.set(1.95,.38,1);scene.add(sp);return sp};
 function make3d(){
  renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(1.75,devicePixelRatio||1));renderer.domElement.setAttribute('aria-label','Banco óptico 3D con láser, abertura y pared');stage.prepend(renderer.domElement);
  scene=new T.Scene();scene.background=new T.Color(0x101b26);camera=new T.PerspectiveCamera(36,1,.1,80);camera.position.set(-7,5.8,10.5);
  controls=new T.OrbitControls(camera,renderer.domElement);controls.target.set(.1,1.15,0);controls.enablePan=false;controls.minDistance=5;controls.maxDistance=28;controls.maxPolarAngle=Math.PI*.48;controls.update();controls.addEventListener('change',()=>{dirty=true;if(!activo&&vista==='3d')draw()});
  scene.add(new T.HemisphereLight(0xcfe8ff,0x3a3541,2.1));const key=new T.DirectionalLight(0xffe6c6,2.9);key.position.set(-4,7,5);scene.add(key);const rim=new T.DirectionalLight(0x77bfff,2.1);rim.position.set(5,5,-4);scene.add(rim);
  const dark=new T.MeshStandardMaterial({color:0x202c38,metalness:.28,roughness:.5}),metal=new T.MeshStandardMaterial({color:0x8c9dad,metalness:.65,roughness:.3}),black=new T.MeshStandardMaterial({color:0x0d1520,metalness:.3,roughness:.44});
  const mesh=(geo,mat,parent,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m};
  const box=(p,w,h,d,m,x,y,z)=>mesh(new T.BoxGeometry(w,h,d),m,p,x,y,z),cyl=(p,r,h,m,x,y,z)=>mesh(new T.CylinderGeometry(r,r,h,40),m,p,x,y,z);
  bench=new T.Group();scene.add(bench);box(bench,10.1,.2,4.7,dark,0,-.12,0);for(const z of [-1.65,1.65])box(bench,9.7,.08,.14,metal,0,.03,z);
  // Tornillería y apoyos de instrumentos.
  for(let i=0;i<12;i++)for(const z of [-1.99,1.99])cyl(bench,.034,.013,black,-4.55+i*.83,.0,z);
  const Y=1.60,AX=-1.05,WX=4.4;
  function soporte(x){box(bench,.82,.16,1.15,black,x,.12,0);cyl(bench,.095,1.12,metal,x,.72,0);cyl(bench,.16,.17,black,x,1.23,0)}
  soporte(-4);soporte(AX);const laser=cyl(bench,.34,1.32,dark,-4,Y,0);laser.rotation.z=Math.PI/2;
  for(const x of [-4.6,-3.45]){const n=cyl(bench,.37,.14,metal,x,Y,0);n.rotation.z=Math.PI/2}
  const lit=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false});light=cyl(bench,.23,.04,lit,-3.30,Y,0);light.rotation.z=Math.PI/2;
  plate=new T.Group();plate.position.set(AX,Y,0);bench.add(plate);const ring=mesh(new T.TorusGeometry(.92,.07,12,56),metal,plate);ring.rotation.y=Math.PI/2;
  const holder=new T.Group();holder.name='abertura';plate.add(holder);
  // Pantalla: textura calculada en el plano yz, visible desde el láser.
  box(scene,.18,3.35,4.40,black,WX+.12,Y,0);box(scene,.06,3.25,4.30,metal,WX+.018,Y,0);
  tex=new T.CanvasTexture(wall);tex.colorSpace=T.SRGBColorSpace;
  const screen=mesh(new T.PlaneGeometry(4.16,3.12),new T.MeshBasicMaterial({map:tex,toneMapped:false}),scene,WX-.024,Y,0);screen.rotation.y=-Math.PI/2;
  for(const z of [-1.8,1.8]){box(scene,.60,.12,.65,black,WX,.07,z);box(scene,.12,.47,.12,metal,WX,.29,z)}
  const bm=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.27,depthWrite:false,blending:T.AdditiveBlending});beam=cyl(bench,.16,2.24,bm,-2.18,Y,0);beam.rotation.z=Math.PI/2;
  const sm=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.13,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending});spread=new T.Mesh(new T.BufferGeometry(),sm);bench.add(spread);
  label('Fuente de luz',[-4,2.28,0]);label('Abertura',[AX,2.8,0]);label('Pared a 1 m',[WX,3.49,0]);
  return {holder,black,mesh};
 }
 let parts;
 try{parts=make3d()}catch(err){console.warn('Difracción: WebGL no disponible; se conserva la pared y las ondas.',err);renderer?.domElement.remove();renderer?.dispose();renderer=null;vista='pared';root.querySelector('[data-v="3d"]').disabled=true;}
 function actualizar3d(){
  if(!renderer||!parts)return;const r=e.rendija,k=JSON.stringify([r.abertura,r.a,r.d,r.D,r.lambda]);if(k===apKey)return;apKey=k;
  color=new T.Color().setRGB(...rgb(r.lambda),T.SRGBColorSpace);light.material.color.copy(color);beam.material.color.copy(color);spread.material.color.copy(color);
  const {holder,black,mesh}=parts;for(const m of [...holder.children]){m.geometry.dispose();holder.remove(m)}
  const s=new T.Shape();s.moveTo(-.87,-.87);s.lineTo(.87,-.87);s.lineTo(.87,.87);s.lineTo(-.87,.87);s.closePath();
  const hole=(x,w,h)=>{const p=new T.Path();p.moveTo(x-w/2,-h/2);p.lineTo(x-w/2,h/2);p.lineTo(x+w/2,h/2);p.lineTo(x+w/2,-h/2);p.closePath();s.holes.push(p)};
  if(r.abertura==='circular'){const p=new T.Path();p.absarc(0,0,.07+.54*r.D/200,0,Math.PI*2,true);s.holes.push(p)}
  else{const w=.035+.49*r.a/150;if(r.abertura==='dos'){const d=.25+1.05*r.d/400;hole(-d/2,Math.min(w,d*.85),1.25);hole(d/2,Math.min(w,d*.85),1.25)}else hole(0,w,1.25)}
  const m=mesh(new T.ShapeGeometry(s,48),black,holder);m.rotation.y=-Math.PI/2;m.material.side=T.DoubleSide;
  // El haz dibujado se abre de forma esquemática; la pared lleva el cálculo exacto.
  const extent=Math.max(.07,Math.min(2.07,(f.patron.anchoCentral||f.unaRendija.anchoCentral)/150*2.08));const sy=1.6,x=-1.04,end=4.36,w=r.abertura==='circular'?extent:.12;
  const v=[x,sy,-.10,x,sy,.10,end,sy,-extent,x,sy,.10,end,sy,extent,end,sy,-extent,x,sy-.10,0,x,sy+.10,0,end,sy-w,0,x,sy+.10,0,end,sy+w,0,end,sy-w,0];
  spread.geometry.dispose();spread.geometry=new T.BufferGeometry();spread.geometry.setAttribute('position',new T.Float32BufferAttribute(v,3));
 }
 function prepararPared(){const {tipo,a,d,D,lambda,L}=f.abertura;const k=JSON.stringify([tipo,tipo==='circular'?D:a,tipo==='dos'?d:0,lambda,L])+'/'+exposure;if(k===wallKey)return;wallKey=k;pintarPared(wall,f,exposure);if(tex)tex.needsUpdate=true}
 function prepararCampo(){const k=JSON.stringify(f.cubeta);if(k===fieldKey)return;fieldKey=k;const c=escalaCubeta(f.cubeta,244);campo=campoHuygens({...c,ancho:360,alto:244,x0:82,emisoresPorLambda:2});campo.aberturas=c.aberturas;let max=0;for(let i=0;i<campo.re.length;i++)if(i%360>85)max=Math.max(max,Math.hypot(campo.re[i],campo.im[i]));campo.gain=1/(max*.60||1);aux.width=360;aux.height=244;campo.imagen=ga.createImageData(360,244)}
 function ondas(){
  prepararCampo();const b=stage.getBoundingClientRect(),D=Math.min(2,devicePixelRatio||1),w=b.width,h=b.height;if(w<2||h<2)return;if(wave.width!==Math.round(w*D)||wave.height!==Math.round(h*D)){wave.width=Math.round(w*D);wave.height=Math.round(h*D)}g.setTransform(D,0,0,D,0,0);g.fillStyle='#07101a';g.fillRect(0,0,w,h);
  const {re,im,imagen,gain,aberturas,fuentes}=campo,[r,gg,bb]=rgb(e.rendija.lambda).map(x=>255*x),co=Math.cos(t*7),si=Math.sin(t*7);
  for(let i=0;i<re.length;i++){const v=(re[i]*co+im[i]*si)*(i%360<82?1:gain),u=Math.pow(Math.min(1,Math.abs(v)),.8)*(v>=0?.92:.22),p=i*4;imagen.data[p]=7+r*u;imagen.data[p+1]=12+gg*u;imagen.data[p+2]=20+bb*u;imagen.data[p+3]=255}ga.putImageData(imagen,0,0);
  const scale=Math.min((w-18)/360,(h-48)/244),WW=360*scale,HH=244*scale,L=(w-WW)/2,top=(h-HH)/2,px=L+82*scale;g.drawImage(aux,L,top,WW,HH);g.strokeStyle='#8296a7';g.strokeRect(L,top,WW,HH);
  let y=top;g.fillStyle='#8191a0';for(const a of aberturas){const yy=top+(122+a.centro-a.ancho/2)*scale;g.fillRect(px-3,y,6,Math.max(0,yy-y));y=yy+a.ancho*scale}g.fillRect(px-3,y,6,top+HH-y);
  if(e.rendija.huygens){g.fillStyle='#fff';for(const fy of fuentes){g.beginPath();g.arc(px,top+(122+fy)*scale,2,0,Math.PI*2);g.fill()}}
  g.font='600 12px Manrope,sans-serif';g.fillStyle='#d5e5f2';g.fillText('Onda plana',L,top-9);g.fillText('Frentes de onda',px+12,top-9);
 }
 function draw(){if(dead)return;prepararPared();if(vista==='3d'&&renderer){actualizar3d();if(dirty){renderer.render(scene,camera);dirty=false}}else if(vista==='ondas')ondas()}
 function frame(ms){if(!activo||dead)return;const dt=Math.min(.05,(ms-(ult||ms))/1000);ult=ms;t+=dt;if(vista==='ondas')ondas();else if(dirty)draw();raf=requestAnimationFrame(frame)}
 function redimensionar(){const b=stage.getBoundingClientRect();if(b.width<2||b.height<2)return;if(renderer){renderer.setSize(b.width,b.height,false);camera.aspect=b.width/b.height;camera.fov=36+Math.max(0,1.45-camera.aspect)*24;camera.updateProjectionMatrix();dirty=true}draw()}
 function cambiar(v){vista=v;for(const b of root.querySelectorAll('[data-v]'))b.setAttribute('aria-pressed',String(b.dataset.v===v));if(renderer)renderer.domElement.hidden=v!=='3d';wallWrap.hidden=v!=='pared';wave.hidden=v!=='ondas';caption.textContent=v==='ondas'?'Vista cenital esquemática · relación abertura/λ reducida ×12; no a escala.':v==='pared'?'Pared frontal · 150 × 112,5 mm · exposición visual ×'+exposure:'Banco óptico · abertura y haz ampliados · patrón calculado · exposición visual ×'+exposure;dirty=true;redimensionar()}
 for(const b of root.querySelectorAll('[data-v]'))b.onclick=()=>cambiar(b.dataset.v);sel.onchange=()=>{exposure=+sel.value;wallKey='';cambiar(vista)};cambiar(vista);
 return {actualizar(est,fis){const ver=est.rendija.huygens&&!e.rendija.huygens;e=est;f=fis;dirty=true;if(ver)cambiar('ondas');else draw()},activar(si){if(si===activo)return;activo=si;ult=0;if(si)raf=requestAnimationFrame(frame);else cancelAnimationFrame(raf)},redimensionar,desmontar(){dead=true;activo=false;cancelAnimationFrame(raf);controls?.dispose();scene?.traverse(o=>{o.geometry?.dispose();if(o.material){const mats=Array.isArray(o.material)?o.material:[o.material];for(const m of mats){m.map?.dispose();m.dispose()}}});renderer?.dispose();renderer?.forceContextLoss();root.remove()}};
}
