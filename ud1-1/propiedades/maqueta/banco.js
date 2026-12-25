import * as T from '../../../ud2-2/comun3d/vendor/three-mtalab.js';
const $=id=>document.getElementById(id), rad=a=>a*Math.PI/180, deg=a=>a*180/Math.PI;
const view=$('view'), overlay=$('overlay'), cx=overlay.getContext('2d');
const scene=new T.Scene();scene.background=new T.Color('#07121e');
const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));view.prepend(renderer.domElement);
const persp=new T.PerspectiveCamera(42,1,.1,100);persp.position.set(6,8,11);persp.lookAt(0,0,0);
const top=new T.OrthographicCamera(-7,7,5,-5,.1,100);top.position.set(0,15,0);top.up.set(0,0,-1);top.lookAt(0,0,0);
const controls=new T.OrbitControls(persp,renderer.domElement);controls.target.set(0,0,0);controls.minDistance=7;controls.maxDistance=24;controls.maxPolarAngle=Math.PI/2-.15;controls.enableDamping=false;
let camera=persp, tab='reflexion', dragging=false, labels=[], rays=[];
scene.add(new T.HemisphereLight(0xbde9ff,0x293443,2.1));let light=new T.DirectionalLight(0xffe6c9,2.5);light.position.set(-5,8,4);scene.add(light);let rim=new T.DirectionalLight(0x43cfff,1.2);rim.position.set(3,5,-6);scene.add(rim);
const mat=(color,roughness=.55,metalness=.1)=>new T.MeshStandardMaterial({color,roughness,metalness});
function box(w,h,d,m,x=0,y=0,z=0,parent=scene){let mesh=new T.Mesh(new T.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);parent.add(mesh);return mesh;}
box(12,.4,8.7,mat(0x263645,.85,.25),0,-.23,0);
box(12.1,.10,8.8,mat(0x111c2a),0,-.47,0);
const grid=new T.Group();scene.add(grid);
const points=[];for(let x=-5.7;x<=5.7;x+=.3)for(let y=-4.05;y<=4.05;y+=.3){points.push(x,.006,-y,x+.025,.006,-y+.025);}
let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));grid.add(new T.LineSegments(g,new T.LineBasicMaterial({color:0x536273,transparent:true,opacity:.45})));
const apparatus=new T.Group();scene.add(apparatus);
const p=(a,h=.55)=>new T.Vector3(a[0],h,-a[1]);
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]], mul=(a,s)=>[a[0]*s,a[1]*s], dot=(a,b)=>a[0]*b[0]+a[1]*b[1], angle=a=>[Math.cos(rad(a)),Math.sin(rad(a))], cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
function line(a,b,color,alpha=1,r=.025,h=.55){const A=p(a,h),B=p(b,h),d=B.clone().sub(A);if(d.length()<.001)return;const m=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),8),new T.MeshBasicMaterial({color,transparent:alpha<1,opacity:alpha,depthWrite:alpha===1}));m.position.copy(A.clone().add(B).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());apparatus.add(m);}
function beam(a,b,color,alpha=1,r=.023){line(a,b,color,alpha,r);line(a,b,color,alpha*.10,r*3.4);rays.push({a,b,color});}
function marker(a,b,color){line(a,b,color,.58,.012,.59);}
function label(text,a,color='#d9e7f2',h=.8){labels.push({text,a,color,h});}
function extend(a,d){let ts=[];for(let i=0;i<2;i++){if(Math.abs(d[i])>1e-8){let edge=(i===0?5.7:4.15)*Math.sign(d[i]);let t=(edge-a[i])/d[i];if(t>0)ts.push(t)}}return add(a,mul(d,Math.min(...ts)));}
function refract(d,n,n1,n2){let c=-dot(d,n),eta=n1/n2,k=1-eta*eta*(1-c*c);return k<0?null:add(mul(d,eta),mul(n,eta*c-Math.sqrt(k)));}
function laser(a,d){let l=new T.Group();l.position.copy(p(a,.55));l.rotation.y=Math.atan2(d[1],d[0]);apparatus.add(l);box(.78,.32,.37,mat(0x222e3c,.3,.45),-.35,0,0,l);box(.09,.27,.29,mat(0x667581,.4,.7),.02,0,0,l);box(.025,.11,.11,new T.MeshBasicMaterial({color:0xff9990}),.08,0,0,l);box(.50,.07,.53,mat(0x141d2a),-.34,-.5,0,l);box(.13,.5,.13,mat(0x5c7283,.35,.7),-.34,-.22,0,l);label('Láser',a,'#e0e9f4',1.0);}
function intersection(a,d,v,w){let e=add(w,mul(v,-1)),den=cross(d,e);if(Math.abs(den)<1e-9)return null;let f=add(v,mul(a,-1)),t=cross(f,e)/den,u=cross(f,d)/den;return t>1e-5&&u>=-1e-8&&u<=1+1e-8?{t,p:add(a,mul(d,t)),e}:null;}
function prismTrace(a,d,vertices,n){let out=[],inside=false;for(let q=0;q<5;q++){let hit=vertices.map((v,i)=>intersection(a,d,v,vertices[(i+1)%3])).filter(Boolean).sort((a,b)=>a.t-b.t)[0];if(!hit){if(!inside)out.push([a,extend(a,d)]);break;}out.push([a,hit.p]);let normal=[-hit.e[1],hit.e[0]],length=Math.hypot(...normal);normal=mul(normal,1/length);if(dot(d,normal)>0)normal=mul(normal,-1);let t=refract(d,normal,inside?n:1,inside?1:n);if(t){inside=!inside;d=t}else d=add(d,mul(normal,-2*dot(d,normal)));a=add(hit.p,mul(d,.0001));}return out;}
function dispose(){while(apparatus.children.length){let o=apparatus.children[0];apparatus.remove(o);o.traverse(m=>{m.geometry?.dispose();m.material?.dispose()})}}
function update(){
 dispose();labels=[];rays=[];
 const i=+$('inc').value, rot=+$('giro').value, tangent=angle(rot), normal=angle(rot+90), origin=[0,0];
 $('incv').textContent=(tab==='dispersion'?i-40:i)+'°';$('incv').parentElement.firstChild.textContent=tab==='dispersion'?'Giro de la fuente ':'Ángulo de incidencia ';$('girov').parentElement.firstChild.textContent=tab==='dispersion'?'Giro del prisma ':'Giro de la superficie ';$('girov').textContent=rot+'°';$('readI').textContent=tab==='dispersion'?(i-40)+'°':i+'°';$('readI').parentElement.firstChild.textContent=tab==='dispersion'?'Giro de la fuente':'Incidencia';
 let d=angle(rot+270+i), a=mul(d,-3.3), r=add(d,mul(normal,-2*dot(d,normal)));
 let color=tab==='dispersion'?0xffffff:tab==='reflexion'&&$('surf').value==='cromatica'?0xffffff:0xff5353;
 if(tab==='dispersion'){
   let vertices=[[-1.2,-.8],[1.2,-.8],[0,1.28]].map(v=>add(mul(tangent,v[0]),mul(normal,v[1])));
   const shape=new T.Shape();vertices.forEach((v,j)=>j?shape.lineTo(v[0],v[1]):shape.moveTo(v[0],v[1]));shape.closePath();
   const prism=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.8,bevelEnabled:false}),new T.MeshPhysicalMaterial({color:0xa7deff,transparent:true,opacity:.28,roughness:.08,metalness:.1,side:T.DoubleSide,depthWrite:false}));prism.rotation.x=-Math.PI/2;prism.position.y=.12;apparatus.add(prism);
   let ed=new T.LineSegments(new T.EdgesGeometry(prism.geometry),new T.LineBasicMaterial({color:0x93d9ed,transparent:true,opacity:.7}));prism.add(ed);
   d=angle(i-40);a=mul(d,-4.65);laser(a,d);
   const colors=[[400,0x9270ff],[450,0x567dff],[490,0x39d9ff],[532,0x46ff69],[580,0xffed56],[610,0xffa43e],[650,0xff5555]];
   let selected=$('luz').value==='blanca'?colors:colors.filter(v=>v[0]===+$('luz').value);
   for(const [wl,c] of selected){const path=prismTrace(a,d,vertices,1.5+.012*(589/wl)**2-.012);path.forEach(([b,e],j)=>beam(b,e,j===0&&selected.length>1?0xffffff:c,j===0&&selected.length>1?1/selected.length:1,.018));}
   label('Prisma',origin,'#bdeeff',1.15);$('readR').textContent='—';$('rlabel').firstChild.textContent='Salida';$('note').textContent='La separación cromática del dibujo es provisional; se usará la dispersión del vidrio óptico.';
 }else{
   laser(a,d);beam(a,origin,color);marker(mul(normal,-2.5),mul(normal,2.5),0xa8c6df);
   let surface=new T.Group();surface.rotation.y=rad(rot);apparatus.add(surface);
   if(tab==='reflexion'){
     const type=$('surf').value, c=type==='cromatica'?0x9a232a:type==='mate'?0x53606d:0x8497a7;
     box(4.4,.8,.13,mat(c,type==='espejo'?.13:.85,type==='espejo'?.85:.06),0,.4,0,surface);box(4.7,.1,.55,mat(0x273c4d),0,.05,0,surface);
     if(type!=='mate')beam(origin,extend(origin,r),type==='cromatica'?0xff5353:color,type==='mixta'?.58:1);
     if(type==='mate'||type==='mixta'||type==='cromatica'){for(let k=-75;k<=75;k+=15){let v=angle(rot+90+k);beam(origin,extend(origin,v),type==='cromatica'?0xff5353:color,.28*Math.cos(rad(k)),.012)}}
     label('Superficie',mul(tangent,1.9));$('rlabel').firstChild.textContent='Reflexión';$('readR').textContent=type==='mate'||type==='cromatica'?'—':i+'°';$('note').textContent='Ángulos respecto a la normal.';
   }else{
     let m1=+$('m1').value,m2=+$('m2').value,t=refract(d,normal,m1,m2);
     let glass=new T.MeshPhysicalMaterial({color:m2===1?0x9bb7c8:0x6abdd9,transparent:true,opacity:m2===1?.06:.19,roughness:.2,depthWrite:false});
     box(5.3,.77,2.7,glass,0,.4,1.35,surface);box(5.3,.05,.04,new T.MeshBasicMaterial({color:0x80b5cc}),0,.93,0,surface);
     beam(origin,extend(origin,r),color,t?.28:1);if(t)beam(origin,extend(origin,t),color);
     label($('m1').selectedOptions[0].textContent,mul(normal,2.0),'#e1e9f4');label($('m2').selectedOptions[0].textContent,mul(normal,-2.0),'#b2e8f5');
     $('rlabel').firstChild.textContent='Refracción';$('readR').textContent=t?Math.abs(deg(Math.acos(Math.max(-1,Math.min(1,-dot(t,normal)))))).toFixed(1).replace('.',',')+'°':'—';$('note').textContent=t?'Ángulos respecto a la normal.':'No aparece un rayo refractado en este montaje.';
   }
   label('Normal',mul(normal,2.5),'#a8c6df');label('Incidente',mul(a,.52),'#ffb4ad');if(tab==='reflexion'&&$('surf').value!=='mate')label('Reflejado',mul(r,2.1),'#ffb4ad');
 }
 render();
}
function project(a,h){let v=p(a,h).project(camera);return [(v.x+1)*overlay.clientWidth/2,(1-v.y)*overlay.clientHeight/2];}
function render(){renderer.render(scene,camera);let w=overlay.clientWidth,h=overlay.clientHeight;cx.clearRect(0,0,w,h);cx.font='600 12px system-ui';cx.textAlign='center';cx.textBaseline='middle';
 for(const l of labels){let [x,y]=project(l.a,l.h),m=cx.measureText(l.text).width+14;cx.fillStyle='#07121edf';cx.fillRect(x-m/2,y-11,m,22);cx.fillStyle=l.color;cx.fillText(l.text,x,y);}
 if(camera===top&&tab!=='dispersion'){let i=+$('inc').value, rot=+$('giro').value,[x,y]=project([0,0],.55),[ex,ey]=project(angle(rot+90),.55),rr=Math.hypot(ex-x,ey-y)*.95;cx.strokeStyle='#e2d4a9';cx.lineWidth=1.5;cx.beginPath();cx.arc(x,y,rr,rad(-rot-180),rad(-rot));cx.stroke();for(let j=0;j<=180;j+=5){let v=rad(-rot-180+j),big=j%10===0;cx.beginPath();cx.moveTo(x+Math.cos(v)*rr,y+Math.sin(v)*rr);cx.lineTo(x+Math.cos(v)*(rr-(big?8:4)),y+Math.sin(v)*(rr-(big?8:4)));cx.stroke();}cx.fillStyle='#f9dfaa';cx.fillText('0°',x,y-rr-10);}
}
function resize(){let w=view.clientWidth,h=view.clientHeight;renderer.setSize(w,h,false);overlay.width=w;overlay.height=h;persp.aspect=w/h;persp.updateProjectionMatrix();let aspect=w/h;let halfY=Math.max(4.8,6.6/aspect);top.left=-halfY*aspect;top.right=halfY*aspect;top.top=halfY;top.bottom=-halfY;top.updateProjectionMatrix();render();}
const selectTab=t=>{tab=t;document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===t)));$('reflect').hidden=t!=='reflexion';$('refract').hidden=t!=='refraccion';$('disperse').hidden=t!=='dispersion';$('montaje').textContent='Banco óptico · '+({reflexion:'Reflexión',refraccion:'Refracción',dispersion:'Dispersión'}[t]);$('task').textContent=({reflexion:'Cambia la inclinación del láser y compara el ángulo de llegada con el de salida. Después sustituye el espejo por una superficie mate.',refraccion:'Cambia de aire a agua y a vidrio. Observa si el rayo se acerca o se aleja de la normal.',dispersion:'Haz pasar luz blanca y luego luz de un solo color por el prisma. Compara los recorridos.'}[t]);$('hint').textContent=t==='dispersion'?'Gira el prisma y cambia la fuente. La vista Medir muestra el recorrido cenital.':'Arrastra el láser en la vista Medir para cambiar el ángulo de incidencia.';update();};
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>selectTab(b.dataset.tab));document.querySelectorAll('input,select').forEach(e=>e.addEventListener('input',update));
function setCamera(c){camera=c;controls.enabled=c===persp;$('persp').setAttribute('aria-pressed',String(c===persp));$('top').setAttribute('aria-pressed',String(c===top));render();}
$('top').onclick=()=>setCamera(top);$('persp').onclick=()=>setCamera(persp);controls.addEventListener('change',render);
$('reset').onclick=()=>{$('inc').value=40;$('giro').value=0;$('m1').value=1;$('m2').value=1.33;$('surf').value='espejo';$('luz').value='blanca';update()};
function drag(e){let bb=renderer.domElement.getBoundingClientRect(),x=(e.clientX-bb.left)/bb.width*2-1,y=1-(e.clientY-bb.top)/bb.height*2;let v=new T.Vector3(x,y,0).unproject(top),a=deg(Math.atan2(-v.z,v.x)),rot=+$('giro').value;let i=((a-rot-90+540)%360)-180;$('inc').value=Math.max(0,Math.min(75,i));update();}
renderer.domElement.addEventListener('pointerdown',e=>{if(camera!==top||tab==='dispersion')return;let i=+$('inc').value,rot=+$('giro').value,a=mul(angle(rot+270+i),-3.3),[x,y]=project(a,.55),b=renderer.domElement.getBoundingClientRect();if(Math.hypot(e.clientX-b.left-x,e.clientY-b.top-y)>45)return;dragging=true;renderer.domElement.setPointerCapture(e.pointerId);drag(e);});renderer.domElement.addEventListener('pointermove',e=>{if(dragging)drag(e)});renderer.domElement.addEventListener('pointerup',()=>dragging=false);renderer.domElement.addEventListener('pointercancel',()=>dragging=false);
new ResizeObserver(resize).observe(view);update();resize();
