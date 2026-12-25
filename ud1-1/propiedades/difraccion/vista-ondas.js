import * as T from '../../../ud2-2/comun3d/vendor/three-mtalab.js';
import { campoHuygens } from '../difraccion.js';
import { W,H,rgb,pintarPared,escalaCubeta,abertura3D,pintarLupa } from './visual.js';

export function crearVista(cont,api){
 const root=document.createElement('div');root.className='dif-visual';root.innerHTML='<div class="dif-vbar" role="group" aria-label="Vista del experimento"><button data-v="3d" aria-pressed="true">Banco 3D</button><button data-v="pared" aria-pressed="false">Pared</button><button data-v="ondas" aria-pressed="false">Ondas</button><button type="button" data-lupa aria-pressed="true">Lupa</button><label>Exposición <select aria-label="Exposición del patrón"><option value="1">×1</option><option value="4" selected>×4</option><option value="16">×16</option></select></label></div><div class="dif-stage"></div><div class="dif-caption"></div>';cont.append(root);
 const stage=root.querySelector('.dif-stage'),caption=root.querySelector('.dif-caption'),sel=root.querySelector('select');
 const wall=document.createElement('canvas'), wave=document.createElement('canvas');wave.setAttribute('aria-label','Frentes de onda antes y después de la abertura');wall.setAttribute('aria-label','Patrón de difracción en pared de 150 por 112,5 mm');
 const wallWrap=document.createElement('div');wallWrap.className='dif-wall';wallWrap.append(wall);stage.append(wallWrap,wave);wave.hidden=true;wallWrap.hidden=true;
 const lupa=document.createElement('div');lupa.className='dif-lupa';lupa.innerHTML='<span>Detalle de la abertura</span><canvas width="440" height="220" aria-label="Detalle ampliado, escala de 100 micras"></canvas><small></small>';stage.append(lupa);
 const lc=lupa.querySelector('canvas'),lt=lupa.querySelector('small'),lb=root.querySelector('[data-lupa]');let mostrarLupa=true,lupaKey='';
 const rotulos=document.createElement('div');rotulos.className='dif-rotulos';stage.append(rotulos);const labels=[];
 const aux=document.createElement('canvas');const ga=aux.getContext('2d');const g=wave.getContext('2d');let e=api.getEstado(),f=api.getFisica(),vista='3d',activo=false,raf=0,ult=0,t=0,campo=null,fieldKey='',wallKey='',exposure=4,dirty=true,dead=false;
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
 function actualizarLupa(){const r=e.rendija,k=JSON.stringify([r.abertura,r.a,r.d,r.D,r.lambda]);if(k===lupaKey)return;lupaKey=k;pintarLupa(lc,r);lt.textContent=r.abertura==='circular'?'Ø '+r.D+' µm':r.a+' µm de ancho'+(r.abertura==='dos'?' · '+r.d+' µm entre centros':'');}
 function make3d(){
  renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(1.75,devicePixelRatio||1));renderer.domElement.setAttribute('aria-label','Banco óptico 3D con láser, abertura y pared');stage.prepend(renderer.domElement);
  scene=new T.Scene();scene.background=new T.Color(0x101b26);camera=new T.PerspectiveCamera(36,1,.1,80);camera.position.set(-8.8,4.7,9.3);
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
  const lit=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false});light=cyl(bench,1,.04,lit,-3.30,Y,0);light.rotation.z=Math.PI/2;
  plate=new T.Group();plate.position.set(AX,Y,0);bench.add(plate);const ring=mesh(new T.TorusGeometry(.92,.07,12,56),metal,plate);ring.rotation.y=Math.PI/2;
  const holder=new T.Group();holder.name='abertura';plate.add(holder);
  // Pantalla: textura calculada en el plano yz, visible desde el láser.
  box(scene,.18,3.35,4.40,black,WX+.12,Y,0);box(scene,.06,3.25,4.30,metal,WX+.018,Y,0);
  tex=new T.CanvasTexture(wall);tex.colorSpace=T.SRGBColorSpace;
  const screen=mesh(new T.PlaneGeometry(4.16,3.12),new T.MeshBasicMaterial({map:tex,toneMapped:false}),scene,WX-.024,Y,0);screen.rotation.y=-Math.PI/2;
  for(const z of [-1.8,1.8]){box(scene,.60,.12,.65,black,WX,.07,z);box(scene,.12,.47,.12,metal,WX,.29,z)}
  const bm=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.27,depthWrite:false,blending:T.AdditiveBlending});beam=cyl(bench,1,2.24,bm,-2.18,Y,0);beam.rotation.z=Math.PI/2;
  const sm=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.13,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending});spread=new T.Mesh(new T.BufferGeometry(),sm);bench.add(spread);
  label('Láser',[-4,2.24,0]);label('Abertura',[AX,2.78,0]);label('Pared · 1 m',[WX,3.48,0]);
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
  const ab=abertura3D(r);
  if(r.abertura==='circular'){const p=new T.Path();p.absarc(0,0,ab.diametro/2,0,Math.PI*2,true);s.holes.push(p)}
  else for(const z of ab.centros)hole(z,ab.ancho,ab.alto);
  const m=mesh(new T.ShapeGeometry(s,48),black,holder);m.rotation.y=-Math.PI/2;m.material.side=T.DoubleSide;
  beam.scale.set(ab.radioHaz,1,ab.radioHaz);light.scale.set(ab.radioHaz,1,ab.radioHaz);
  // Envolvente esquemática de los haces: nace en cada abertura, llega a la zona central calculada.
  // El claroscuro y los anillos se calculan independientemente en la textura de la pared.
  const extent=Math.max(.025,Math.min(2.07,(f.patron.anchoCentral||f.unaRendija.anchoCentral)/150*2.08));const sy=1.6,x=-1.04,end=4.36;
  const v=[];
  if(r.abertura==='circular'){
   const radio=ab.diametro/2,N=48;
   for(let i=0;i<N;i++){const a=i*2*Math.PI/N,b=(i+1)*2*Math.PI/N,A=[x,sy+radio*Math.cos(a),radio*Math.sin(a)],B=[x,sy+radio*Math.cos(b),radio*Math.sin(b)],C=[end,sy+extent*Math.cos(a),extent*Math.sin(a)],D=[end,sy+extent*Math.cos(b),extent*Math.sin(b)];v.push(...A,...B,...C,...B,...D,...C)}
  }else for(const z of ab.centros){
   v.push(x,sy,z-ab.ancho/2,x,sy,z+ab.ancho/2,end,sy,-extent,x,sy,z+ab.ancho/2,end,sy,extent,end,sy,-extent);
  }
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
 function draw(){if(dead)return;prepararPared();if(vista==='3d'&&renderer){actualizar3d();actualizarLupa();if(dirty){renderer.render(scene,camera);situarRotulos();dirty=false}}else if(vista==='ondas')ondas()}
 function frame(ms){if(!activo||dead)return;const dt=Math.min(.05,(ms-(ult||ms))/1000);ult=ms;t+=dt;if(vista==='ondas')ondas();else if(dirty)draw();raf=requestAnimationFrame(frame)}
 function redimensionar(){const b=stage.getBoundingClientRect();if(b.width<2||b.height<2)return;if(renderer){renderer.setSize(b.width,b.height,false);camera.aspect=b.width/b.height;camera.fov=36+Math.max(0,1.65-camera.aspect)*29;camera.updateProjectionMatrix();dirty=true}draw()}
 function cambiar(v){vista=v;for(const b of root.querySelectorAll('[data-v]'))b.setAttribute('aria-pressed',String(b.dataset.v===v));if(renderer)renderer.domElement.hidden=v!=='3d';wallWrap.hidden=v!=='pared';wave.hidden=v!=='ondas';rotulos.hidden=v!=='3d';lb.hidden=v!=='3d';lupa.hidden=v!=='3d'||!mostrarLupa;caption.textContent=v==='ondas'?'Vista cenital esquemática · aberturas reducidas en relación con λ; no a escala.':v==='pared'?'Pared frontal · 150 × 112,5 mm · exposición visual ×'+exposure:'Banco óptico · abertura y haz ampliados · patrón calculado · exposición visual ×'+exposure;dirty=true;redimensionar()}
 lb.onclick=()=>{mostrarLupa=!mostrarLupa;lb.setAttribute('aria-pressed',String(mostrarLupa));lupa.hidden=!mostrarLupa||vista!=='3d'};for(const b of root.querySelectorAll('[data-v]'))b.onclick=()=>cambiar(b.dataset.v);sel.onchange=()=>{exposure=+sel.value;wallKey='';cambiar(vista)};cambiar(vista);
 return {actualizar(est,fis){const ver=est.rendija.huygens&&!e.rendija.huygens;e=est;f=fis;dirty=true;if(ver)cambiar('ondas');else draw()},activar(si){if(si===activo)return;activo=si;ult=0;if(si)raf=requestAnimationFrame(frame);else cancelAnimationFrame(raf)},redimensionar,desmontar(){dead=true;activo=false;cancelAnimationFrame(raf);controls?.dispose();scene?.traverse(o=>{o.geometry?.dispose();if(o.material){const mats=Array.isArray(o.material)?o.material:[o.material];for(const m of mats){m.map?.dispose();m.dispose()}}});renderer?.dispose();renderer?.forceContextLoss();root.remove()}};
}
