import * as T from '../../../ud2-2/comun3d/vendor/three-mtalab.js';
import {orientacionAleatoria} from '../polarizacion.js';
export function crearVista(host,api){
 const root=document.createElement('div');root.style.cssText='position:relative;width:100%;height:100%;min-height:0';host.append(root);
 const bar=document.createElement('div');bar.style.cssText='position:absolute;top:10px;left:10px;right:10px;display:flex;gap:6px;flex-wrap:wrap;z-index:2';root.append(bar);
 const info=document.createElement('div');info.style.cssText='position:absolute;bottom:10px;left:12px;right:12px;color:#c5d8e7;font:12px Manrope,sans-serif;pointer-events:none;text-align:center';root.append(info);
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));renderer.domElement.style.cssText='display:block;width:100%;height:100%;touch-action:none';root.append(renderer.domElement);
 const scene=new T.Scene();scene.background=new T.Color(0x101c29);
 const camera=new T.PerspectiveCamera(34,1,.1,100);camera.position.set(-8.5,5.6,11.5);camera.lookAt(0,1.4,0);
 const controls=new T.OrbitControls(camera,renderer.domElement);controls.target.set(.5,1.4,0);controls.enablePan=false;controls.enableDamping=false;controls.minDistance=5;controls.maxDistance=20;controls.update();
 scene.add(new T.HemisphereLight(0xdcecff,0x39404a,2));
 const key=new T.DirectionalLight(0xfff0d7,3);key.position.set(-3,7,5);scene.add(key);
 const fill=new T.DirectionalLight(0x83bfff,1.5);fill.position.set(5,3,-5);scene.add(fill);
 const metal=new T.MeshStandardMaterial({color:0x8597a8,metalness:.8,roughness:.29}),black=new T.MeshStandardMaterial({color:0x202933,metalness:.35,roughness:.45}),glass=new T.MeshStandardMaterial({color:0x344653,metalness:.1,roughness:.23,transparent:true,opacity:.75,side:T.DoubleSide});
 const basic=c=>new T.MeshBasicMaterial({color:c});
 function mesh(geo,mat,parent,x=0,y=0,z=0){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m}
 const box=(p,w,h,d,m,x,y,z)=>mesh(new T.BoxGeometry(w,h,d),m,p,x,y,z);
 function cyl(p,r,h,m,x,y,z){return mesh(new T.CylinderGeometry(r,r,h,48),m,p,x,y,z)}
 box(scene,12,.18,4,black,0,-.12,0);
 for(const z of [-.42,.42])box(scene,10.8,.12,.16,metal,0,.1,z);
 const y=1.65;
 function soporte(x){box(scene,.7,.15,.95,black,x,.23,0);cyl(scene,.07,1.05,metal,x,.83,0)}
 soporte(-4.6);const lamp=cyl(scene,.48,1.1,black,-4.6,y,0);lamp.rotation.z=Math.PI/2;
 const lens=cyl(scene,.36,.05,basic(0xffe6ad),-4.02,y,0);lens.rotation.z=Math.PI/2;
 function filtro(x){
  const group=new T.Group();group.position.set(x,y,0);scene.add(group);soporte(x);
  const ring=mesh(new T.TorusGeometry(.92,.10,12,64),metal,group);ring.rotation.y=Math.PI/2;
  const disc=mesh(new T.CircleGeometry(.84,64),glass,group);disc.rotation.y=Math.PI/2;
  const rot=new T.Group();group.add(rot);
  for(let i=-4;i<=4;i++){const z=i*.16,l=Math.sqrt(.77*.77-z*z);box(rot,.025,l*2,.018,basic(i===0?0x75e4ef:0x557c8a),.025,0,z)}
  for(let i=0;i<36;i++){const a=i*Math.PI/18;const tick=box(group,.04,i%3===0?.12:.06,.025,black,.07,.91*Math.cos(a),.91*Math.sin(a));tick.rotation.x=a}
  box(rot,.08,.19,.09,basic(0x74e9ef),.08,.91,0);
  return {group,rot,disc,ring,x};
 }
 const A=filtro(-1.6),B=filtro(1.6);
 soporte(4.5);box(scene,.12,2.4,2.4,black,4.5,y,0);box(scene,.03,2.2,2.2,new T.MeshStandardMaterial({color:0xd9dfe2,roughness:1}),4.42,y,0);
 const spotMat=new T.MeshBasicMaterial({color:0xffd79a,transparent:true,opacity:1,depthWrite:false,blending:T.AdditiveBlending});const spot=mesh(new T.CircleGeometry(.52,64),spotMat,scene,4.395,y,0);spot.rotation.y=-Math.PI/2;
 const segments=[[-4,-1.6],[-1.6,1.6],[1.6,4.38]];
 const beams=segments.map(([a,b])=>{const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{intensity:{value:1}},vertexShader:'varying vec3 n; varying vec3 v; void main(){vec4 p=modelViewMatrix*vec4(position,1.0);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'uniform float intensity; varying vec3 n; varying vec3 v; void main(){float core=pow(abs(dot(normalize(n),normalize(v))),2.0);gl_FragColor=vec4(1.0,0.68+0.22*core,0.32+0.48*core,intensity*(0.035+0.38*core));}'});const m=cyl(scene,.23,b-a,mat,(a+b)/2,y,0);m.rotation.z=Math.PI/2;return m});
 const N=160; const sides=6; const dpr=()=>Math.min(2,window.devicePixelRatio||1);
 const waves=segments.map(()=>{const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(N*sides*18),3));const line=new T.Mesh(geo,new T.MeshBasicMaterial({color:0xffd17c,side:T.DoubleSide}));line.frustumCulled=false;scene.add(line);return line});
 const mini=document.createElement('canvas');mini.style.cssText='position:absolute;top:48px;left:8%;width:84%;height:20%;pointer-events:none;display:none;background:rgba(7,16,26,.78);border-radius:8px';root.append(mini);const mg=mini.getContext('2d');const meter=document.createElement('div');meter.style.cssText='position:absolute;right:12px;bottom:34px;background:#102633e8;border:1px solid #426477;border-radius:8px;padding:8px 12px;color:#e3f6ff;font:600 14px Manrope,sans-serif;pointer-events:none';root.append(meter);const front=document.createElement('canvas');front.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:none;background:#101c29;touch-action:none';root.append(front);const fg=front.getContext('2d');
 let estado=api.getEstado(),fisica=api.getFisica(),mode=0,active=false,raf=0,t=0,last=0,drag=null;
 const abort=new AbortController();const on=(el,n,f)=>el.addEventListener(n,f,{signal:abort.signal});
 const buttons=['Montaje','Campo eléctrico','De frente'].map((s,i)=>{const b=document.createElement('button');b.type='button';b.textContent=s;b.style.cssText='padding:7px 10px;border:1px solid #557080;border-radius:6px;background:#182b3a;color:#e5f4ff;font:12px Manrope,sans-serif';bar.append(b);on(b,'click',()=>{mode=i;render()});return b});
 function tramos(){const tr=fisica.banco.tramos;return [tr[0],tr.find(q=>q.tramo==='tras-polarizador')||tr[0],tr.at(-1)]}
 function vector(x,q){const k=Math.floor((x-t*1.7)/.85),ang=(q.plano===null?orientacionAleatoria(k):q.plano)*Math.PI/180;const e=.72*Math.sqrt(q.intensidad)*Math.sin((x-t*1.7)*Math.PI*5);return [e*Math.cos(ang),e*Math.sin(ang),k]}
 function frontal(qs){const w=front.width,h=front.height;fg.clearRect(0,0,w,h);const r=Math.min(w/8,h*.23);qs.forEach((q,i)=>{const x=w*(i+.5)/3,cy=h*.52;fg.strokeStyle='#456b80';fg.lineWidth=2;fg.beginPath();fg.arc(x,cy,r,0,Math.PI*2);fg.stroke();const [v,u]=vector(i*.85,q);const ang=(q.plano===null?orientacionAleatoria(Math.floor((i*.85-t*1.7)/.85)):q.plano)*Math.PI/180;if(q.plano!==null&&q.intensidad>1e-10){fg.strokeStyle='#8ba8ba';fg.setLineDash([5,5]);fg.beginPath();fg.moveTo(x-r*Math.sin(ang),cy+r*Math.cos(ang));fg.lineTo(x+r*Math.sin(ang),cy-r*Math.cos(ang));fg.stroke();fg.setLineDash([]);}fg.strokeStyle='#ffd17c';fg.lineWidth=3;fg.beginPath();fg.moveTo(x,cy);const ex=x+u*r/.72,ey=cy-v*r/.72;fg.lineTo(ex,ey);fg.stroke();if(Math.hypot(ex-x,ey-cy)>8){const a=Math.atan2(ey-cy,ex-x);fg.beginPath();fg.moveTo(ex-8*Math.cos(a-.5),ey-8*Math.sin(a-.5));fg.lineTo(ex,ey);fg.lineTo(ex-8*Math.cos(a+.5),ey-8*Math.sin(a+.5));fg.stroke()}fg.fillStyle='#d9e9f4';fg.font=Math.max(12*dpr(),w/65)+'px Manrope, sans-serif';fg.textAlign='center';fg.fillText(['Fuente','Entre filtros','Sensor'][i],x,cy+r+16*dpr());fg.fillText(q.intensidad<1e-10?'Sin luz':Math.round(q.intensidad*100)+' %',x,cy+r+33*dpr())})}
 function miniDraw(qs){const w=mini.width,h=mini.height,r=Math.min(w/8,h*.29);mg.clearRect(0,0,w,h);qs.forEach((q,i)=>{const x=w*(i+.5)/3,cy=h*.43;mg.strokeStyle='#527387';mg.lineWidth=dpr();mg.beginPath();mg.arc(x,cy,r,0,Math.PI*2);mg.stroke();const [v,u]=vector(i*.85,q);if(q.plano!==null&&q.intensidad>1e-10){const a=q.plano*Math.PI/180;mg.setLineDash([4*dpr(),3*dpr()]);mg.beginPath();mg.moveTo(x-r*Math.sin(a),cy+r*Math.cos(a));mg.lineTo(x+r*Math.sin(a),cy-r*Math.cos(a));mg.stroke();mg.setLineDash([])}mg.strokeStyle='#ffd17c';mg.lineWidth=2*dpr();mg.beginPath();mg.moveTo(x-u*r/.72,cy+v*r/.72);mg.lineTo(x+u*r/.72,cy-v*r/.72);mg.stroke();mg.fillStyle='#d9e9f4';mg.font=12*dpr()+'px Manrope,sans-serif';mg.textAlign='center';mg.fillText(q.intensidad<1e-10?'Sensor · sin luz':['Fuente','Entre filtros','Sensor'][i],x,h*.91)})} function render(){const qs=tramos();mini.style.display=mode===1?'block':'none';meter.style.display=mode===2?'none':'block';meter.textContent='Sensor · '+fisica.banco.porcentajeTotal+' %';if(mode===1)miniDraw(qs);A.group.position.z=estado.banco.conPolarizador?0:-1.45;B.group.position.z=estado.banco.conAnalizador?0:-1.45;A.rot.rotation.x=estado.banco.polarizador*Math.PI/180;B.rot.rotation.x=estado.banco.analizador*Math.PI/180;
 spot.visible=fisica.banco.total>1e-10;spotMat.opacity=Math.max(0,Math.min(1,fisica.banco.total));
 buttons.forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===mode));b.style.background=i===mode?'#276071':'#182b3a'});
 front.style.display=mode===2?'block':'none';renderer.domElement.style.visibility=mode===2?'hidden':'visible';
 info.textContent=mode===0?'Haz representado con fines didácticos · gira los anillos':mode===1?'Campo E · amplitud proporcional a √I · gira los anillos':'Vista transversal · intensidad respecto a la fuente';
 if(mode===2){frontal(qs);labelUpdate();return}
 segments.forEach(([a,b],i)=>{const q=qs[i];beams[i].material.uniforms.intensity.value=q.intensidad;waves[i].visible=mode===1&&q.intensidad>1e-10;const p=waves[i].geometry.attributes.position;for(let j=0;j<N;j++){const x=a+(b-a)*j/N,xx=a+(b-a)*(j+1)/N;const [v,u,k]=vector(x,q),[vv,uu,kk]=vector(xx,q);const valid=kk===k||q.plano!==null;const a0=[x,y+v,u],a1=valid?[xx,y+vv,uu]:a0;const radius=.022;for(let l=0;l<sides;l++){const a=l*2*Math.PI/sides,b=(l+1)*2*Math.PI/sides;const vertex=(idx,pt,ang)=>p.setXYZ(idx,pt[0],pt[1]+radius*Math.cos(ang),pt[2]+radius*Math.sin(ang));const idx=(j*sides+l)*6;vertex(idx,a0,a);vertex(idx+1,a1,a);vertex(idx+2,a1,b);vertex(idx+3,a0,a);vertex(idx+4,a1,b);vertex(idx+5,a0,b)}}p.needsUpdate=true});
 renderer.render(scene,camera);labelUpdate()}
 const labels=[[-4.6,'Fuente'],[-1.6,'Polarizador'],[1.6,'Analizador'],[4.5,'Sensor']].map(([x,name])=>{const el=document.createElement('span');el.style.cssText='position:absolute;pointer-events:none;color:#e3edf6;background:#10202cdd;padding:3px 6px;border-radius:4px;font:11px Manrope,sans-serif;white-space:nowrap;transform:translate(-50%,-50%)';root.append(el);return {x,name,el}});function labelUpdate(){const w=root.clientWidth,h=root.clientHeight;labels.forEach(({x,name,el},i)=>{const p=new T.Vector3(x,.35,0).project(camera);el.style.left=(p.x*.5+.5)*w+'px';el.style.top=(-p.y*.5+.5)*h+'px';el.style.display=mode===2||w<500?'none':'block';el.textContent=name+(i===1?' '+estado.banco.polarizador+'°':i===2?' '+estado.banco.analizador+'°':'')})} const ray=new T.Raycaster(),ndc=new T.Vector2();
 function setRay(e){const r=renderer.domElement.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ndc,camera)}
 on(renderer.domElement,'pointerdown',e=>{setRay(e);for(const [f,c] of [[A,'banco.polarizador'],[B,'banco.analizador']]){if(f.group.position.z===0&&!api.bloqueado(c)&&ray.intersectObjects([f.disc,f.ring]).length){drag={f,c,id:e.pointerId};controls.enabled=false;renderer.domElement.setPointerCapture(e.pointerId);break}}});
 on(renderer.domElement,'pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;setRay(e);const p=new T.Vector3();if(ray.ray.intersectPlane(new T.Plane(new T.Vector3(1,0,0),-drag.f.x),p))api.emitir(drag.c,Math.round((Math.atan2(p.z,p.y-y)*180/Math.PI+360)%180))});
 for(const n of ['pointerup','pointercancel','lostpointercapture'])on(renderer.domElement,n,()=>{drag=null;controls.enabled=true});
 controls.addEventListener('change',render);
 function resize(){const r=root.getBoundingClientRect(),w=Math.max(1,r.width),h=Math.max(1,r.height);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();mini.width=Math.round(w*.84*dpr());mini.height=Math.round(h*.20*dpr());front.width=Math.round(w*Math.min(2,window.devicePixelRatio||1));front.height=Math.round(h*Math.min(2,window.devicePixelRatio||1));camera.fov=w/h<1.2?52:34;camera.updateProjectionMatrix();render()}
 function loop(ms){if(!active)return;t+=Math.min(.05,(ms-(last||ms))/1000);last=ms;render();raf=requestAnimationFrame(loop)}
 resize();
 return {actualizar(e,f){estado=e;fisica=f;render()},activar(si){if(si===active)return;active=si;last=0;if(si)raf=requestAnimationFrame(loop);else cancelAnimationFrame(raf)},redimensionar:resize,desmontar(){active=false;cancelAnimationFrame(raf);abort.abort();controls.dispose();const mats=new Set();scene.traverse(o=>{o.geometry?.dispose();if(o.material)mats.add(o.material)});mats.forEach(m=>m.dispose());renderer.dispose();renderer.forceContextLoss();root.remove()}};
}
