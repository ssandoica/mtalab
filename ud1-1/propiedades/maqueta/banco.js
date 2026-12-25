import * as T from '../../../ud2-2/comun3d/vendor/three-mtalab.js';
import * as O from '../optica.js';
import {colorLambda} from '../../comun/luz.js';
export function montarBanco(host){
const $=id=>host.querySelector('#'+id), rad=a=>a*Math.PI/180, deg=a=>a*180/Math.PI, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const view=$('view'), overlay=$('overlay'), cx=overlay.getContext('2d'), R=3.48, H=.37, L=4.03;
const add=(a,b)=>a.map((x,i)=>x+b[i]), sub=(a,b)=>a.map((x,i)=>x-b[i]), mul=(a,s)=>a.map(x=>x*s), dot=(a,b)=>a[0]*b[0]+a[1]*b[1], norm=a=>Math.hypot(...a), unit=a=>mul(a,1/norm(a)), angle=O.dirDe, p=(a,h=H)=>new T.Vector3(a[0],h,-a[1]), signed=x=>((x+180)%360+360)%360-180;
const scene=new T.Scene();scene.background=new T.Color('#15232d');
const FAN=16, REF_LAMBDA=589.3, MIN_ROT=30-deg(Math.asin(O.nVidrio(REF_LAMBDA)/2));
let renderer;try{renderer=new T.WebGLRenderer({antialias:true})}catch(e){view.textContent='Este equipo no admite WebGL.';throw e;}renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.85;view.prepend(renderer.domElement);
const persp=new T.PerspectiveCamera(42,1,.1,100);persp.position.set(1.0,9.3,7.0);persp.lookAt(0,0,0);
const top=new T.OrthographicCamera(-6,6,5,-5,.1,100);top.position.set(0,15,0);top.up.set(0,0,-1);top.lookAt(0,0,0);
const orbit=new T.OrbitControls(persp,renderer.domElement);orbit.target.set(0,.15,0);orbit.minDistance=7;orbit.maxDistance=20;orbit.maxPolarAngle=1.28;orbit.enableDamping=false;
let camera=persp, tab='reflexion', drag=null, labels=[], arcs=[], current=[], picks=[], source=[0,0], geom, panelSpots=[], lastRot=0, topZoom=1, forcedMeasure=false, locked=new Set(), listeners=new Set(), prismPlan={paths:[],fan:[],screen:null};
scene.add(new T.HemisphereLight(0xc9eaff,0x263346,1.35));let light=new T.DirectionalLight(0xffe6ce,1.65);light.position.set(-5,8,4);scene.add(light);let rim=new T.DirectionalLight(0x5bcfff,1.8);rim.position.set(3,5,-6);scene.add(rim);let warm=new T.DirectionalLight(0xffc48d,.95);warm.position.set(-6,3,-2);scene.add(warm);
function tex(w,h,draw){let c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;}
const env=tex(1024,512,(g,w,h)=>{g.fillStyle='#242830';g.fillRect(0,0,w,h);for(const [x,y,r,c] of [[260,150,155,'#e1efff'],[760,180,120,'#fff0d9'],[505,40,120,'#afcbed']]){let s=g.createRadialGradient(x,y,0,x,y,r);s.addColorStop(0,c);s.addColorStop(1,'#24283000');g.fillStyle=s;g.fillRect(x-r,y-r,r*2,r*2);}});env.mapping=303;scene.environment=env;
const backTex=tex(512,256,(g,w,h)=>{let grad=g.createRadialGradient(w*.52,h*.5,4,w*.52,h*.5,w*.54);grad.addColorStop(0,'#426171');grad.addColorStop(.55,'#1b303e');grad.addColorStop(1,'#0b1720');g.fillStyle=grad;g.fillRect(0,0,w,h);});scene.background=backTex;
const tableTex=tex(512,512,(g,w)=>{g.fillStyle='#24282c';g.fillRect(0,0,w,w);for(let y=32;y<w;y+=64)for(let x=32;x<w;x+=64){let r=g.createRadialGradient(x-1,y-1,2,x,y,10);r.addColorStop(0,'#08090c');r.addColorStop(.63,'#0c0e12');r.addColorStop(.83,'#565b64');r.addColorStop(1,'#24282c');g.fillStyle=r;g.beginPath();g.arc(x,y,10,0,7);g.fill();}});tableTex.wrapS=tableTex.wrapT=T.RepeatWrapping;tableTex.repeat.set(5,4);
const mat=(color,roughness=.55,metalness=.1)=>new T.MeshStandardMaterial({color,roughness,metalness});
function mesh(g,m,x=0,y=0,z=0,parent=scene){let o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o;}
function box(w,h,d,m,x=0,y=0,z=0,parent=scene){return mesh(new T.BoxGeometry(w,h,d),m,x,y,z,parent);}
box(12,.47,10,new T.MeshStandardMaterial({color:0xffffff,map:tableTex,roughness:.8,metalness:.18}),0,-.27,0);
box(12.1,.10,10.1,mat(0x141920),0,-.54,0);
mesh(new T.CylinderGeometry(R+.08,R+.12,.18,96),mat(0x202830,.39,.7),0,.08,0);
const dialTex=tex(2048,2048,(g,w)=>{let r=w*.495;g.translate(w/2,w/2);g.fillStyle='#ece8dc';g.beginPath();g.arc(0,0,r,0,7);g.fill();g.strokeStyle='#929792';g.lineWidth=2;for(let k=1;k<=5;k++){g.beginPath();g.arc(0,0,r*k/6,0,7);g.stroke()}g.textAlign='center';g.textBaseline='middle';g.font='700 54px sans-serif';for(let a=0;a<360;a++){let v=rad(a-90),major=a%10===0,mid=a%5===0;g.strokeStyle=a%90===0?'#364c54':'#3e4d54';g.lineWidth=major?8:mid?4:1.9;let len=major?.077:mid?.047:.022;g.beginPath();g.moveTo(Math.cos(v)*r,Math.sin(v)*r);g.lineTo(Math.cos(v)*r*(1-len),Math.sin(v)*r*(1-len));g.stroke();if(major){let value=Math.min(a%180,180-a%180);g.fillStyle='#233039';g.fillText(String(value),Math.cos(v)*r*.865,Math.sin(v)*r*.865);}}g.strokeStyle='#75868b';g.lineWidth=3;g.beginPath();g.moveTo(-r*.76,0);g.lineTo(r*.76,0);g.moveTo(0,-r*.76);g.lineTo(0,r*.76);g.stroke();g.fillStyle='#1b313b';g.beginPath();g.arc(0,0,8,0,7);g.fill();});
const dial=mesh(new T.CircleGeometry(R,96),new T.MeshStandardMaterial({map:dialTex,roughness:.8,metalness:0}),0,.18,0);dial.rotation.x=-Math.PI/2;
const ring=mesh(new T.TorusGeometry(R+.34,.055,12,100),mat(0x43515b,.4,.8),0,.08,0);ring.rotation.x=Math.PI/2;
const apparatus=new T.Group();scene.add(apparatus);
function label(text,a,color='#e4edf4',h=.75){labels.push({text,a,color,h});}
function line(a,b,color,alpha=1,r=.018,h=H,halo=false,additive=false){let A=p(a,h),B=p(b,h),d=B.clone().sub(A);if(d.length()<.001)return;let m;
 if(halo)m=new T.ShaderMaterial({uniforms:{color:{value:new T.Color(color)},k:{value:alpha}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,vertexShader:'varying vec3 vN; varying vec3 vV; void main(){vec4 p=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'uniform vec3 color; uniform float k; varying vec3 vN; varying vec3 vV; void main(){float c=abs(dot(normalize(vN),normalize(vV)));gl_FragColor=vec4(color*k*pow(c,2.5),1.);}'});
 else m=new T.MeshBasicMaterial({color,transparent:additive||alpha<1,opacity:alpha,depthWrite:!additive&&alpha===1,toneMapped:false,blending:additive?T.AdditiveBlending:T.NormalBlending});
 let o=mesh(new T.CylinderGeometry(r,r,d.length(),10,1,halo),m,0,0,0,apparatus);o.position.copy(A.clone().add(B).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
}
function rgb(l){if(l==='blanca')return 0xfff1dc;if(typeof l==='object')return 0xff4242;let [r,g,b]=colorLambda(l*1e-9).rgb;return new T.Color().setRGB(r,g,b,T.SRGBColorSpace);}
function edge(a,b,r=4.6){let d=sub(b,a),dd=dot(d,d),bb=2*dot(a,d),cc=dot(a,a)-r*r,ds=bb*bb-4*dd*cc;return ds<0||dd===0?b:add(a,mul(d,clamp((-bb+Math.sqrt(ds))/(2*dd),0,1)));}
function beam(a,b,color,brillo){
 if(norm(sub(b,a))<.001||brillo<=0)return;
 const alpha=clamp(brillo,0,1), width=.019+.021*alpha;
 if(tab==='dispersion')prismPlan.paths.push({a:[...a],b:[...b],color:'#'+new T.Color(color).getHexString(),alpha});
 // Núcleo y halo aditivos. El ancho y la opacidad disminuyen con la energía del tramo.
 line(a,b,color,alpha,width,H,false,true);line(a,b,color,alpha*.65,width*3.3,H,true);
 let d=sub(b,a),dd=dot(d,d),bb=2*dot(a,d),cc=dot(a,a)-(R-.04)**2,disc=bb*bb-4*dd*cc;
 if(tab!=='dispersion'&&disc>=0&&dd>0){let root=Math.sqrt(disc),lo=Math.max(0,(-bb-root)/(2*dd)),hi=Math.min(1,(-bb+root)/(2*dd));if(hi>lo)line(add(a,mul(d,lo)),add(a,mul(d,hi)),color,Math.max(alpha,.12),.014+.010*alpha,.196);}
}
function normalLine(ch){let u=ch.normal;for(let k=-13;k<13;k++){let a=add(ch.punto,mul(u,k*.23));line(a,add(a,mul(u,.12)),0x536e78,.86,.009,.205);}}
function laser(a,d,color){
 let l=new T.Group();l.position.copy(p(a,H));l.rotation.y=rad(O.anguloDe(d));apparatus.add(l);
 const dark=mat(0x252d36,.34,.72),metal=mat(0x8795a1,.25,.85),black=mat(0x101419,.75,.22);
 const cyl=(r1,r2,len,x,m)=>{let o=mesh(new T.CylinderGeometry(r1,r2,len,32),m,x,0,0,l);o.rotation.z=Math.PI/2;return o;};
 cyl(.17,.17,.76,-.38,dark);cyl(.194,.194,.065,-.73,metal);cyl(.19,.19,.12,-.07,metal);cyl(.15,.15,.035,.005,black);
 if(tab==='dispersion'&&$('luz').value==='blanca'){box(.025,.15,.025,new T.MeshBasicMaterial({color,toneMapped:false}),.027,0,0,l);}
 else cyl(.061,.061,.022,.028,new T.MeshBasicMaterial({color,toneMapped:false}));
 let glow=mesh(new T.SphereGeometry(.076,16,12),new T.MeshBasicMaterial({color,transparent:true,opacity:.22,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}),.04,0,0,l);
 box(.75,.10,.53,dark,-.37,-.245,0,l);box(.19,.20,.24,metal,-.40,-.125,0,l);
 mesh(new T.CylinderGeometry(.065,.065,.09,18),mat(0x36e2e8,.3,.3),-.4,.19,0,l);
 l.scale.set(1.48,1.45,1.6);
 // La boca mantiene el mismo punto de emisión; el cuerpo crece hacia fuera.
 const haloTex=tex(64,64,(ctx,w,h)=>{let g=ctx.createRadialGradient(w/2,h/2,1,w/2,h/2,w/2);g.addColorStop(0,'#ffffffdd');g.addColorStop(.24,'#ffffff70');g.addColorStop(1,'#ffffff00');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);});
 let sprite=new T.Sprite(new T.SpriteMaterial({map:haloTex,color,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,opacity:.8}));sprite.scale.set(.42,.42,1);sprite.position.set(.03,0,0);l.add(sprite);
 picks.push({o:l,kind:'laser'});label(tab==='dispersion'?'Fuente con rendija':'Fuente',add(a,mul(d,-1.15)),'#eaf4fb',1.0);
}
function prismGlass(){return new T.MeshPhysicalMaterial({color:'#e6f4ff',transmission:.94,roughness:.035,thickness:.45,ior:1.517,specularIntensity:1,envMapIntensity:3,clearcoat:1,clearcoatRoughness:.02,attenuationColor:'#eef8ff',attenuationDistance:20});}
function glass(n){return new T.MeshPhysicalMaterial({color:n===1.33?0x84b9dd:0xbfe5d6,transmission:.87,roughness:.07,thickness:.35,ior:n,envMapIntensity:1.3,transparent:true,opacity:.81,depthWrite:false});}
function solid(v,m,h=.57){let shape=new T.Shape();v.forEach((a,i)=>i?shape.lineTo(...a):shape.moveTo(...a));shape.closePath();let geo=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false});geo.rotateX(-Math.PI/2);geo.translate(0,.185,0);let o=mesh(geo,m,0,0,0,apparatus);o.add(new T.LineSegments(new T.EdgesGeometry(geo,25),new T.LineBasicMaterial({color:0xa6cbd3,transparent:true,opacity:.8})));return o;}
function prismEdges(vertices,h){
 const base=.185,topY=base+h;
 const m=new T.MeshStandardMaterial({color:0xc2e9f4,roughness:.25,metalness:.18,transparent:true,opacity:.8,emissive:0x326273,emissiveIntensity:.28});
 function rim(a,b){let d=b.clone().sub(a);let o=mesh(new T.CylinderGeometry(.019,.019,d.length(),8),m.clone(),0,0,0,apparatus);o.position.copy(a.clone().add(b).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());}
 for(let i=0;i<vertices.length;i++){let a=vertices[i],b=vertices[(i+1)%vertices.length];rim(p(a,topY),p(b,topY));rim(p(a,base),p(b,base));rim(p(a,base),p(a,topY));}
 m.dispose();
}
function semiVertices(rot,r,side=-1){return Array.from({length:65},(_,i)=>mul(angle(rot+side*i*180/64),r));}
function grabHeight(){return tab==='refraccion'?.91:.25;}
function grab(a,kind){let h=grabHeight();if(tab==='refraccion')mesh(new T.CylinderGeometry(.045,.065,h-.22,16),mat(0x82919b,.3,.7),a[0],(.22+h)/2,-a[1],apparatus);let o=mesh(new T.CylinderGeometry(.15,.16,.13,24),mat(0x36e2e8,.32,.5),a[0],h,-a[1],apparatus);picks.push({o,kind,handle:true});}
function dispose(){while(apparatus.children.length){let o=apparatus.children[0];apparatus.remove(o);o.traverse(m=>{m.geometry?.dispose();m.material?.map?.dispose();m.material?.dispose()})}}
// Solo se amplía el abanico del haz principal al salir del prisma. El trazado físico
// y sus lecturas permanecen intactos, incluso en vista cenital.
const mainExit=tramos=>tramos.filter(t=>t.tipo==='refractado'&&t.n===1&&!t.choque).sort((a,b)=>b.brillo-a.brillo)[0];
function screen(main,all,white){
 if(!main)return [];
 const central=unit(sub(main.b,main.a)), theta=O.anguloDe(central),t=[-central[1],central[0]],center=add(main.a,mul(central,2.95)),width=2.85;
 prismPlan.screen={center:[...center],t:[...t],normal:[...central],width};
 let s=new T.Group();s.position.copy(p(center,.59));s.rotation.y=rad(O.anguloDe(t));apparatus.add(s);
 box(width,1.22,.09,mat(0xe4e2d7,.85),0,0,0,s);box(width+.18,.13,.62,mat(0x343a42,.3,.6),0,-.61,0,s);label('Pantalla',center,'#e9f4f6',1.31);
 let spots=[];
 for(let seg of all){
  let real=O.anguloDe(sub(seg.b,seg.a)),delta=signed(real-theta);
  // No mezclar salidas de otra cara o de un rebote interno con el abanico principal.
  if(white&&(seg.generacion!==main.generacion||Math.abs(delta)>8))continue;
  let v=angle(theta+delta*(white?FAN:1)),den=dot(v,central);
  if(den<=.01)continue;let f=dot(sub(center,seg.a),central)/den;if(f<=0)continue;
  let q=add(seg.a,mul(v,f)),offset=dot(sub(q,center),t);
  if(Math.abs(offset)>width/2-.06){seg.displayEnd=edge(seg.a,add(seg.a,mul(v,60)),5.6);continue;}
  let pos=add(q,mul(central,-.055));spots.push({lambda:seg.lambda,offset,brillo:seg.brillo,pos:[...pos]});seg.displayEnd=pos;
 }
 // Una textura difusora, no decenas de geometrías luminosas que se solapan.
 const a=spots.filter(x=>typeof x.lambda==='number').sort((x,y)=>x.offset-y.offset);
 if(a.length){const texture=tex(1024,128,(g,w,h)=>{
   g.fillStyle='#080b10';g.fillRect(0,0,w,h);
   const x=o=>(o/width+.5)*w;
   if(a.length===1){g.fillStyle='#'+rgb(a[0].lambda).getHexString();g.fillRect(x(a[0].offset)-3,19,6,h-38);}
   else{let left=x(a[0].offset),right=x(a.at(-1).offset);if(right-left<1)right=left+1;
    let grad=g.createLinearGradient(left,0,right,0);for(let v of a)grad.addColorStop(clamp((x(v.offset)-left)/(right-left),0,1),'#'+rgb(v.lambda).getHexString());
    g.fillStyle=grad;g.fillRect(left,19,right-left,h-38);}
  });
  mesh(new T.PlaneGeometry(width,.28),new T.MeshBasicMaterial({map:texture,toneMapped:false,side:T.DoubleSide}),0,H-.59,-.054,s);
 }
 return spots;
}
function fanMesh(candidates){
 prismPlan.fan=candidates.filter(t=>t.displayEnd).map(t=>({a:[...t.a],b:[...t.displayEnd],lambda:t.lambda}));
 const pos=[],col=[],peak=Math.max(.001,...candidates.map(x=>x.brillo));
 for(let seg of candidates){if(!seg.displayEnd)continue;let a=p(seg.a,H),b=p(seg.displayEnd,H),c=rgb(seg.lambda);
  // Color lineal y peso por lámina: no mezclar 81 cilindros de intensidad plena.
  let k=.12*Math.pow(seg.brillo/peak,.6),src=[c.r*k*.16,c.g*k*.16,c.b*k*.16],dst=[c.r*k,c.g*k,c.b*k];
  const a0=[a.x,a.y-.025,a.z],a1=[a.x,a.y+.025,a.z],b0=[b.x,b.y-.10,b.z],b1=[b.x,b.y+.10,b.z];
  pos.push(...a0,...b0,...b1,...a0,...b1,...a1);col.push(...src,...dst,...dst,...src,...dst,...src);
 }
 if(pos.length){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:true}),0,0,0,apparatus);}
}
function degrees(a){return a==null?'—':a.toFixed(1).replace('.',',')+'°';}
function drawBand(spots){let g=$('band').getContext('2d'),w=g.canvas.width,h=g.canvas.height;g.fillStyle='#10131e';g.fillRect(0,0,w,h);let a=spots.filter(x=>typeof x.lambda==='number').sort((x,y)=>x.offset-y.offset);if(!a.length)return; if(a.length===1){g.fillStyle='#'+rgb(a[0].lambda).getHexString();g.fillRect(w/2-3,0,6,h);return;}let min=a[0].offset,max=a.at(-1).offset;for(let j=0;j<a.length;j++){let v=a[j],x=(v.offset-min)/(max-min||1)*(w-8)+4,prev=j?((a[j-1].offset-min)/(max-min||1)*(w-8)+4+x)/2:0,next=j<a.length-1?((a[j+1].offset-min)/(max-min||1)*(w-8)+4+x)/2:w;g.fillStyle='#'+rgb(v.lambda).getHexString();g.fillRect(prev,0,next-prev+1,h);}}
function update(){
 dispose();labels=[];arcs=[];picks=[];panelSpots=[];prismPlan={paths:[],fan:[],screen:null};
 const i=+$('inc').value,rot=+$('giro').value,mode=$('mont').value,n1=+$('m1').value,n2=+$('m2').value,semi=tab==='refraccion'&&mode==='semicilindro',white=tab==='dispersion'&&$('luz').value==='blanca',lambda=tab==='dispersion'?(white?'blanca':+$('luz').value):tab==='reflexion'&&$('surf').value==='cromatica'?'blanca':650;
 lastRot=rot;let d=angle(tab==='dispersion'?i:rot+(semi?90:270)+i),a=mul(d,-L);source=a;
 $('incv').textContent=(tab==='dispersion'?i:Math.abs(i))+'°';$('incv').parentElement.firstChild.textContent=tab==='dispersion'?'Giro de la fuente ':'Ángulo de incidencia ';$('girov').parentElement.firstChild.textContent=tab==='dispersion'?'Giro del prisma ':'Giro de la superficie ';$('girov').textContent=Number(rot.toFixed(2)).toLocaleString('es-ES')+'°';
 $('m1').previousElementSibling.textContent=semi?'Medio exterior':'Medio incidente';$('m2').previousElementSibling.textContent=semi?'Material del semicilindro':'Medio de salida';dial.rotation.set(-Math.PI/2,0,rad(rot));laser(a,d,rgb(lambda));let surface,clip=4.65;
 if(tab==='reflexion'){
   geom=O.MONTAJES.reflexion($('surf').value,rot);let e=geom.elementos[0];surface=new T.Group();surface.rotation.y=rad(rot);apparatus.add(surface);let type=e.tipo,col=type==='cromatica'?0xa51c29:type==='mate'?0x9a9c9b:0xa5b5c3;
   let m=mat(col,type==='espejo'?.12:type==='mixta'?.43:.88,type==='espejo'?.96:.1);let surf=box(6,.63,.11,m,0,.50,0,surface);picks.push({o:surf,kind:'surface'});label('Superficie',mul(angle(rot),2.1),'#e2edf4',.99);
 }else if(tab==='refraccion'){
   geom=semi?O.MONTAJES.semicilindro(n2,n1,rot):O.MONTAJES.interfaz(n1,n2,rot);
   const v=semiVertices(rot,semi?3:R,-1), v2=semiVertices(rot,R,1);let block=solid(v,glass(n2));picks.push({o:block,kind:'medium2'});
   if(n1!==1&&!semi){let b=solid(v2,glass(n1));picks.push({o:b,kind:'medium1'});}
   let text1=$('m1').selectedOptions[0].textContent,text2=$('m2').selectedOptions[0].textContent;
   label(text1,mul(angle(rot+90),2.72),'#e6f4f8',.8);label(text2,mul(angle(rot-90),2.72),'#baf2ed',.9);
 }else{
   geom=O.MONTAJES.prisma(rot);let block=solid(geom.elementos[0].vertices,prismGlass(),.95);prismEdges(geom.elementos[0].vertices,.95);picks.push({o:block,kind:'surface'});label('Prisma',[0,0],'#c5efff',1.38);clip=6;
 }
 if(tab!=='dispersion'){grab(mul(angle(rot),3.12),'surface');grab(mul(angle(rot+180),3.12),'surface');}else grab(mul(angle(rot+90),1.92),'surface');
 const threshold=tab==='reflexion'?.009:tab==='refraccion'?.005:.05,rayo={origen:a,dir:O.anguloDe(d)};
 current=O.trazar(geom,{...rayo,lambda:white?REF_LAMBDA:lambda},{umbral:tab==='dispersion'?.005:threshold});
 const main=tab==='dispersion'?mainExit(current):null;
 if(white){
  let packs=O.trazarEspectro(geom,rayo,Array.from({length:81},(_,j)=>380+j*5),{umbral:threshold});
  let candidates=packs.map(x=>mainExit(x.tramos)).filter(Boolean).map(x=>({...x}));
  panelSpots=screen(main,candidates,true);
  // Una sola trayectoria blanca de referencia en el interior; nunca 81 haces superpuestos.
  for(const t of current){if(t===main)continue;if(t.brillo<.05&&!(t.tipo==='reflejado'&&t.generacion===1))continue;let vis=t.tipo==='reflejado'&&t.generacion===1?Math.max(.16,t.brillo):t.brillo;beam(t.a,edge(t.a,t.b,clip),rgb('blanca'),vis);}
  fanMesh(candidates);
 }else{
  const principal=main?{...main}:null;panelSpots=screen(main,principal?[principal]:[],false);
  for(const t of current){
   const firstBoundary=tab==='refraccion'&&(t.generacion<=1||semi&&norm(t.a)<.01);
   if(tab==='refraccion'&&!firstBoundary&&t.brillo<.05)continue;
   if(tab==='dispersion'&&t.brillo<.05&&!(t.tipo==='reflejado'&&t.generacion===1))continue;
   const b=t===main&&principal?.displayEnd?principal.displayEnd:edge(t.a,t.b,clip);
   // Un reflejo débil sigue siendo visible didácticamente; no modifica su brillo físico.
   let vis=t.tipo==='difuso'?Math.min(.4,t.brillo*6):firstBoundary&&t.tipo==='reflejado'?Math.max(.32,t.brillo):tab==='dispersion'&&t.generacion===1&&t.tipo==='reflejado'?Math.max(.16,t.brillo):t.brillo;
   beam(t.a,b,rgb(t.lambda),vis);
  }
 }
 let ch=O.angulosMedibles(current), primary=semi?ch.find(c=>norm(c.punto)<.01):ch[0];let out=null;
 if(tab!=='dispersion'&&primary){normalLine(primary);let incident=current.find(t=>t.choque&&norm(sub(t.choque.punto,primary.punto))<1e-5),ni=primary.normal;let a0=O.anguloDe(ni),a1=O.anguloDe(sub(incident.a,primary.punto));arcs.push({p:primary.punto,start:a0,end:a1,r:.93,color:'#b55d07',name:'θ₁',v:primary.theta_i});for(let [type,value,color,r] of [['reflejado',primary.theta_r,'#008189',1.32],['refractado',primary.theta_t,'#3758ae',1.12]]){if(value==null)continue;let t=current.find(t=>t.tipo===type&&norm(sub(t.a,primary.punto))<1e-5);if(t){let start=type==='refractado'?a0+180:a0,end=O.anguloDe(sub(t.b,t.a));arcs.push({p:primary.punto,start,end,r,color,name:type==='reflejado'?'θr':'θ₂',v:value});}}
 label('Normal',add(primary.punto,mul(ni,2.85)),'#d7e8ef',.24);out=tab==='reflexion'?primary.theta_r:primary.theta_t;}
 if(tab==='dispersion'&&main)out=Math.abs(signed(O.anguloDe(sub(main.b,main.a))-O.anguloDe(d)));
 let hidden=$('medir').checked;$('incv').style.visibility=hidden?'hidden':'visible';$('readI').parentElement.firstChild.textContent=tab==='dispersion'?'Giro de fuente':'Incidencia';$('readI').textContent=hidden?'···':degrees(tab==='dispersion'?i:primary?.theta_i);$('rlabel').firstChild.textContent=tab==='dispersion'?'Desviación':tab==='reflexion'?'Reflexión':'Refracción';$('readR').textContent=hidden?'···':primary?.total?'Sin rayo refractado':degrees(out);$('readR').classList.toggle('long',!hidden&&!!primary?.total);
 $('note').textContent=tab==='dispersion'?(main?(white?'Luz blanca: apertura del abanico dibujada ×16. La desviación se calcula a escala real (referencia 589,3 nm).':'Luz monocromática: desviación real, sin ampliación.'):'No se detecta un rayo de salida en esta posición.'):primary?.total?'En esta posición solo se observa el rayo reflejado.':tab==='refraccion'?'Ángulos respecto a la normal. El reflejo débil se realza para visualizarlo.':$('surf').value==='cromatica'?'En este modelo, la superficie refleja radiación entre 600 y 780 nm. Ángulos respecto a la normal.':'Ángulos respecto a la normal.';$('spectrum').hidden=tab!=='dispersion'||!panelSpots.length;drawBand(panelSpots);render();
}
function project(a,h){let v=p(a,h).project(camera);return [(v.x+1)*overlay.clientWidth/2,(1-v.y)*overlay.clientHeight/2];}
// Las láminas 3D y la superficie vertical de la pantalla se ven de canto en Medir.
// En cenital dibujamos su proyección ortográfica sobre el mismo plano óptico.
function drawPrismPlan(){
 if(camera!==top||tab!=='dispersion')return;
 cx.save();cx.globalCompositeOperation='source-over';cx.lineJoin='round';cx.lineCap='round';
 const xy=a=>project(a,H),spectral=l=>'#'+rgb(l).getHexString();
 function stroke(a,b,color,width,alpha=1){cx.globalAlpha=alpha;cx.strokeStyle=color;cx.lineWidth=width;cx.beginPath();cx.moveTo(...xy(a));cx.lineTo(...xy(b));cx.stroke();cx.globalAlpha=1;}
 if(geom?.elementos?.[0]?.vertices){
  const vs=geom.elementos[0].vertices;cx.fillStyle='#849bb444';cx.strokeStyle='#435d72';cx.lineWidth=1.6;cx.beginPath();vs.forEach((v,i)=>i?cx.lineTo(...xy(v)):cx.moveTo(...xy(v)));cx.closePath();cx.fill();cx.stroke();
 }
 const fan=prismPlan.fan.slice().sort((a,b)=>a.lambda-b.lambda);
 // Las bandas adyacentes comparten los extremos de las mismas trayectorias ampliadas.
 // No rellenar huecos si una longitud de onda no sale por la cara principal.
 for(let i=1;i<fan.length;i++){
  const a=fan[i-1],b=fan[i];if(b.lambda-a.lambda>5.01)continue;
  cx.fillStyle=spectral((a.lambda+b.lambda)/2);cx.globalAlpha=.92;cx.beginPath();
  cx.moveTo(...xy(a.a));cx.lineTo(...xy(a.b));cx.lineTo(...xy(b.b));cx.lineTo(...xy(b.a));cx.closePath();cx.fill();
  // Una línea fina evita huecos de antialias entre cuñas contiguas.
  cx.strokeStyle=cx.fillStyle;cx.lineWidth=.65;cx.stroke();
 }
 cx.globalAlpha=1;
 if(fan.length){for(const t of [fan[0],fan.at(-1)]){stroke(t.a,t.b,'#29394c',2.4,.85);stroke(t.a,t.b,spectral(t.lambda),1.25,1);}}
 for(const t of prismPlan.paths){
  const width=1.4+1.8*t.alpha;
  stroke(t.a,t.b,'#293647',width+1.6,.38+.55*t.alpha);
  stroke(t.a,t.b,t.color,width,.42+.58*t.alpha);
 }
 const sc=prismPlan.screen;
 if(sc){
  const face=add(sc.center,mul(sc.normal,-.055)),at=x=>add(face,mul(sc.t,x));
  stroke(at(-sc.width/2),at(sc.width/2),'#101924',10,1);
  const a=panelSpots.slice().sort((a,b)=>a.offset-b.offset);
  if(a.length===1){const q=xy(a[0].pos);cx.fillStyle=spectral(a[0].lambda);cx.beginPath();cx.arc(...q,4,0,Math.PI*2);cx.fill();}
  else if(a.length>1){
   for(let i=1;i<a.length;i++){const lo=a[i-1],hi=a[i];if(Math.abs(hi.lambda-lo.lambda)>5.01)continue;const p0=xy(lo.pos),p1=xy(hi.pos);let g=cx.createLinearGradient(...p0,...p1);g.addColorStop(0,spectral(lo.lambda));g.addColorStop(1,spectral(hi.lambda));cx.strokeStyle=g;cx.lineWidth=7;cx.beginPath();cx.moveTo(...p0);cx.lineTo(...p1);cx.stroke();}
  }
 }
 cx.restore();
}
function render(){
 renderer.render(scene,camera);let w=overlay.clientWidth,h=overlay.clientHeight;cx.clearRect(0,0,w,h);cx.font='600 12px Manrope,system-ui';cx.textAlign='center';cx.textBaseline='middle';
 drawPrismPlan();
 const occupied=[];
 function pill(text,x,y,bg,fg){
  let m=cx.measureText(text).width+14,hh=22;const fits=(u,v)=>!occupied.some(b=>Math.abs(u-b.x)<(m+b.w)/2+4&&Math.abs(v-b.y)<(hh+b.h)/2+4);
  const clip=(u,v)=>[clamp(u,m/2+3,w-m/2-3),clamp(v,hh/2+3,h-hh/2-3)];
  let q=clip(x,y),best=q; if(!fits(...q)){for(let r=25;r<=90;r+=13){let found=false;for(let deg of [90,-90,0,180,45,135,-45,-135]){let c=clip(x+r*Math.cos(rad(deg)),y+r*Math.sin(rad(deg)));if(fits(...c)){best=c;found=true;break;}}if(found)break;}}
  let [u,v]=best;occupied.push({x:u,y:v,w:m,h:hh});
  if(Math.hypot(u-x,v-y)>16){cx.strokeStyle=fg;cx.globalAlpha=.6;cx.beginPath();cx.moveTo(x,y);cx.lineTo(u,v);cx.stroke();cx.globalAlpha=1;}
  cx.fillStyle=bg;cx.beginPath();cx.roundRect(u-m/2,v-hh/2,m,hh,5);cx.fill();cx.fillStyle=fg;cx.fillText(text,u,v);
 }
 for(let a of arcs){let delta=signed(a.end-a.start);cx.strokeStyle=a.color;cx.lineWidth=2;cx.beginPath();for(let j=0;j<=32;j++){let v=add(a.p,mul(angle(a.start+delta*j/32),a.r)),q=project(v,.205);j?cx.lineTo(...q):cx.moveTo(...q);}cx.stroke();}
 for(let a of arcs){let delta=signed(a.end-a.start),q=project(add(a.p,mul(angle(a.start+delta/2),1.75)),.21);pill($('medir').checked?a.name:a.name+' '+degrees(a.v),...q,'#f0eee3',a.color);}
 for(let l of labels){
 let anchor=l.a;
 if(camera===top&&tab==='dispersion'){
  if(l.text==='Pantalla'&&prismPlan.screen)anchor=add(prismPlan.screen.center,mul(prismPlan.screen.normal,.66));
  if(l.text==='Prisma'&&geom?.elementos?.[0]?.vertices){
   const v=geom.elementos[0].vertices.slice().sort((a,b)=>b[1]-a[1])[0];anchor=add(v,[0,.36]);
  }
 }
 let q=project(anchor,l.h);if(camera===top&&tab==='dispersion'&&l.text==='Pantalla'){q[1]=Math.min(overlay.clientHeight-13,Math.max(13,q[1]));let center=project(prismPlan.screen?.center||anchor,l.h);if(Math.hypot(q[0]-center[0],q[1]-center[1])<40){q[0]=center[0]+(center[0]>overlay.clientWidth/2?-55:55);q[1]=center[1]+(center[1]>overlay.clientHeight/2?-34:34);}}pill(l.text,...q,'#08131de8',l.color);
}
}
function resize(){let w=view.clientWidth,h=view.clientHeight;renderer.setSize(w,h,false);overlay.width=w;overlay.height=h;persp.aspect=w/h;let d=Math.max(1,1.15/persp.aspect);persp.fov=deg(2*Math.atan(Math.tan(rad(42/2))*d));persp.updateProjectionMatrix();let aspect=w/h,halfY=Math.max(tab==='dispersion'?5.0:4.7,(tab==='dispersion'?5.35:4.85)/aspect);top.left=-halfY*aspect;top.right=halfY*aspect;top.top=halfY;top.bottom=-halfY;top.zoom=topZoom;top.updateProjectionMatrix();render();}
function selectTab(t){tab=t;topZoom=1;host.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===t)));$('reflect').hidden=t!=='reflexion';$('refract').hidden=t!=='refraccion';$('disperse').hidden=t!=='dispersion';$('montaje').textContent='Banco óptico · '+({reflexion:'Reflexión',refraccion:'Refracción',dispersion:'Dispersión'}[t]);$('inc').value=t==='dispersion'?0:40;$('giro').value=t==='dispersion'?MIN_ROT:0;$('task').textContent=({reflexion:'Compara el ángulo de llegada y de salida. Prueba después una superficie mate.',refraccion:'Cambia los medios y observa si el rayo se acerca o se aleja de la normal.',dispersion:'Compara la luz blanca y la luz de un solo color en la pantalla.'}[t]);update();resize();}
host.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{if(!locked.has('tab')){selectTab(b.dataset.tab);emit('usuario','tab');}});host.querySelectorAll('input,select').forEach(e=>e.addEventListener('input',()=>{if(e.id==='giro'&&tab!=='dispersion')$('inc').value=clamp(+$('inc').value+lastRot-(+$('giro').value),-75,75);update();emit('usuario',e.id);}));
function setCamera(c){camera=c;$('zoomTools').hidden=c!==top;orbit.enabled=c===persp;$('persp').setAttribute('aria-pressed',String(c===persp));$('top').setAttribute('aria-pressed',String(c===top));render();}
$('top').onclick=()=>{setCamera(top);emit('usuario','camera')};$('persp').onclick=()=>{if(!forcedMeasure){setCamera(persp);emit('usuario','camera')}};orbit.addEventListener('change',render);
function zoomTop(f){if(camera!==top)return;topZoom=clamp(topZoom*f,1,2.4);top.zoom=topZoom;top.updateProjectionMatrix();render();}
$('zoomIn').onclick=()=>zoomTop(1.25);$('zoomOut').onclick=()=>zoomTop(.8);
renderer.domElement.addEventListener('wheel',e=>{if(camera===top){e.preventDefault();zoomTop(Math.exp(-e.deltaY*.0015));}},{passive:false});

$('reset').onclick=()=>{if(locked.size||forcedMeasure)return;removeUnknown();$('m1').value=1;$('m2').value=1.33;$('surf').value='espejo';$('luz').value='blanca';$('mont').value='interfaz';$('medir').checked=false;selectTab(tab);emit('usuario','reset')};
const caster=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),-H);
function cast(e){let bb=renderer.domElement.getBoundingClientRect();caster.setFromCamera(new T.Vector2((e.clientX-bb.left)/bb.width*2-1,1-(e.clientY-bb.top)/bb.height*2),camera);}
function changeDrag(e){cast(e);let v=new T.Vector3();if(!caster.ray.intersectPlane(plane,v))return;let a=O.anguloDe([v.x,-v.z]),rot=+$('giro').value,semi=tab==='refraccion'&&$('mont').value==='semicilindro';if(drag.kind==='laser'){if(locked.has('inc'))return;$('inc').value=clamp(signed(a-(tab==='dispersion'?180:rot+(semi?270:90))),-75,75);}else if(drag.kind==='surface'){if(locked.has('giro'))return;$('giro').value=clamp(drag.rot+signed(a-drag.a),-35,35);if(tab!=='dispersion')$('inc').value=clamp(+$('inc').value+lastRot-(+$('giro').value),-75,75);}update();emit('usuario',drag.kind==='laser'?'inc':'giro');}
renderer.domElement.addEventListener('pointerdown',e=>{cast(e);let hit=[];for(let k of picks){let h=caster.intersectObject(k.o,true)[0];if(h)hit.push({kind:k.kind,dist:h.distance,handle:k.handle});}hit.sort((a,b)=>(Number(!!b.handle)-Number(!!a.handle))||a.dist-b.dist);if(!hit.length)return;let kind=hit[0].kind;if(locked.has(({laser:'inc',surface:'giro',medium1:'m1',medium2:'m2'})[kind]))return;if(kind==='medium1'||kind==='medium2'){drag={kind,x:e.clientX,y:e.clientY};orbit.enabled=false;}else{let v=new T.Vector3();caster.ray.intersectPlane(plane,v);drag={kind,rot:+$('giro').value,a:O.anguloDe([v.x,-v.z])};orbit.enabled=false;}e.stopImmediatePropagation();renderer.domElement.setPointerCapture(e.pointerId);},true);
renderer.domElement.addEventListener('pointermove',e=>{if(drag&&['laser','surface'].includes(drag.kind))changeDrag(e);});function release(e){if(drag&&drag.kind.startsWith('medium')&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<9){let s=$(drag.kind==='medium1'?'m1':'m2');s.selectedIndex=(s.selectedIndex+1)%s.options.length;update();emit('usuario',s.id);}drag=null;orbit.enabled=camera===persp;}renderer.domElement.addEventListener('pointerup',release);renderer.domElement.addEventListener('pointercancel',()=>{drag=null;orbit.enabled=camera===persp});
const observer=new ResizeObserver(resize);observer.observe(view);update();resize();
function removeUnknown(){host.querySelectorAll('option[data-unknown]').forEach(x=>x.remove());}
function getState(){return {tab,inc:+$('inc').value,giro:+$('giro').value,medir:$('medir').checked,camera:camera===top?'medir':'perspectiva',surf:$('surf').value,mont:$('mont').value,m1:+$('m1').value,m2:+$('m2').value,luz:$('luz').value,unknown:!!$('m2').selectedOptions[0]?.dataset.unknown};}
function getMetrics(){const s=getState(),cs=O.angulosMedibles(current),p=s.tab==='refraccion'&&s.mont==='semicilindro'?cs.find(c=>norm(c.punto)<.01):cs[0];return {theta1:p?.theta_i??null,thetaR:p?.theta_r??null,theta2:p?.theta_t??null,total:!!p?.total};}
function emit(origen,control){let e={origen,control,estado:getState(),metricas:getMetrics()};for(const fn of listeners)fn(e);}
function setState(s={}){
 if(s.tab)selectTab(s.tab);
 if(s.unknown===false)removeUnknown();
 if(s.unknown===true&&s.m2!=null){removeUnknown();let opt=new Option('Medio desconocido',String(s.m2));opt.dataset.unknown='1';$('m2').add(opt);}
 for(const key of ['inc','giro','surf','mont','m1','m2','luz'])if(s[key]!=null)$(key).value=String(s[key]);
 if(s.medir!=null)$('medir').checked=!!s.medir;
 if(s.camera)setCamera(s.camera==='medir'?top:persp);
 update();emit('api','estado');
}
function configurar({bloquear=[],medicion=false}={}){
 locked=new Set(bloquear);forcedMeasure=medicion;const tip=host.querySelector('.tip');if(tip)tip.hidden=locked.size>0||forcedMeasure;
 for(const id of ['inc','giro','surf','mont','m1','m2','luz'])$(id).disabled=locked.has(id);
 host.querySelectorAll('[data-tab]').forEach(b=>b.disabled=locked.has('tab'));
 $('medir').disabled=forcedMeasure;$('persp').disabled=forcedMeasure;$('reset').disabled=locked.size>0||forcedMeasure;
 if(forcedMeasure){$('medir').checked=true;setCamera(top);}
 update();
}
const ctl={getState,getMetrics,setState,configurar,on:(e,fn)=>{if(e==='change')listeners.add(fn)},off:(e,fn)=>listeners.delete(fn),listo:()=>Promise.resolve(),desmontar:()=>{observer.disconnect();listeners.clear();orbit.dispose();dispose();scene.traverse(o=>{o.geometry?.dispose();if(o.material){o.material.map?.dispose();o.material.dispose();}});env.dispose();backTex.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();}, getTramos:()=>current,getArcs:()=>arcs.map(a=>({...a})),getZoom:()=>topZoom,getPanelSpots:()=>panelSpots.map(s=>({...s})),getPrismPlan:()=>JSON.parse(JSON.stringify(prismPlan)),getScreenPositions:()=>{const r=renderer.domElement.getBoundingClientRect(),toClient=(a,h)=>{const [x,y]=project(a,h);return{x:x+r.left,y:y+r.top};};let d=unit(mul(source,-1));return{center:toClient([0,0],.18),laser:toClient(add(source,mul(d,-.56)),H),surface:toClient(mul(angle(+$('giro').value+(tab==='dispersion'?90:0)),tab==='dispersion'?1.92:3.12),grabHeight())};}};return ctl;
}
