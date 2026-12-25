import { W,H,pixelsPared,muestrearPared,escalaCubeta,rgb,abertura3D,ESCALA_ABERTURA_3D,radioHazUm,ALTO_RENDIJA_UM,xSonda,uSonda,textoSonda,guiasAnulacion,ondasRelativas } from '../difraccion/visual.js';
import { ESTADO_INICIAL,calcular,estadoVista } from '../difraccion/lab.js';
import { imagenPared,diferenciaCaminoCubeta,puntoPrueba } from '../difraccion.js';
import { crearSesionRetos } from '../difraccion/retos-ui.js';
import { RETOS } from '../difraccion/retos.js';
let n=0;const ok=(v,m)=>{n++;if(!v)throw Error(m)};
const e=(r={})=>({...ESTADO_INICIAL,rendija:{...ESTADO_INICIAL.rendija,...r}});
const color=rgb(550);const p=pixelsPared(new Float32Array([0,.017,.047,1]),color,1),p4=pixelsPared(new Float32Array([0,.017,.047,1]),color,4);
ok(p[0]===0&&p[1]===0&&p[2]===0&&p[3]===255,'negro y alfa');
ok(p4[5]>p[5]&&p4[9]>p[9]&&p4[13]===p[13],'exposición solo visual');
for(const abertura of ['una','dos','circular']){
 const f=calcular(e({abertura})),im=imagenPared(f.abertura,W,H,f.pantalla);
 ok(im[(H/2|0)*W+W/2]>.95,'centro brillante');
 if(abertura==='circular')ok(im[W/2]<im[(H/2|0)*W+W/2]*.1,'anillos 2D');
 else ok(im[W/2]===im[(H/2|0)*W+W/2],'franjas verticales');
 let sem=1234;const muestra=muestrearPared(f,()=> (sem=sem*16807%2147483647)/2147483647);
 let xx=0,yy=0;for(let i=0;i<5000;i++){const [x,y]=muestra();ok(x>=0&&x<1&&y>=0&&y<1,'muestra dentro de pared');xx+=(x-.5)**2;yy+=(y-.5)**2}
 if(abertura==='circular')ok(yy<.025*5000,'fotones agrupados radialmente');
 else ok(yy>.06*5000&&xx<yy,'franjas de fotones verticales');
}
for(const lambda of [400,550,700])for(const a of [10,100,150])for(const d of [170,400]){
 const c=calcular(e({abertura:'dos',a,d,lambda})).cubeta,s=escalaCubeta(c);
 for(const ab of s.aberturas)ok(Math.abs(ab.centro)+ab.ancho/2<122,'abertura visible');
 ok(Math.abs(s.aberturas[0].ancho/s.lambda-c.aberturas[0].ancho/c.lambdaPx)<1e-8,'relación abertura / lambda conservada');
}
// Una abertura que cabe no se altera. En los extremos se reduce toda la cubeta
// por el mismo factor, preservando centro, anchura y longitud de onda.
for(const lambda of [400,550,700])for(const a of [10,60,150])for(const d of [170,400]){
 const r=e({abertura:'dos',a,d,lambda}).rendija,c=calcular(e(r)).cubeta,s=escalaCubeta(c),ext=Math.max(...c.aberturas.map(a=>Math.abs(a.centro)+a.ancho/2));
 ok(s.lambda<=c.lambdaPx,'sin ampliación');if(ext<=114)ok(s.lambda===c.lambdaPx,'si cabe no se cambia');
 ok(s.aberturas.every(a=>Math.abs(a.centro)+a.ancho/2<=114.000001),'entra en cubeta');
 const b=abertura3D(r);
 ok(Math.abs(b.ancho/a-ESCALA_ABERTURA_3D)<1e-12&&Math.abs(b.separacion/d-ESCALA_ABERTURA_3D)<1e-12,'misma escala 3D de a y d');
 ok(b.radioHaz>=Math.hypot(b.separacion/2+b.ancho/2,b.alto/2)&&b.radioHaz<.16,'haz fino cubre las dos aberturas');
}
for(const D of [20,60,200]){
 const b=abertura3D(e({abertura:'circular',D}).rendija);
 ok(Math.abs(b.diametro/D-ESCALA_ABERTURA_3D)<1e-12,'diámetro con misma escala 3D');
 ok(b.radioHaz>b.diametro/2&&b.radioHaz<.16,'haz fino cubre agujero');
}
// Una única vista seleccionada y bloqueos que no impiden comparar banco, pared y ondas.
const vistas=['3d','pared','ondas','fotones'];
for(const montaje of ['ondas','fotones'])for(const vista of ['3d','pared','ondas'])for(const lock of [true,false]){
 const e=vistas.map(v=>estadoVista(v,montaje,vista,lock));
 ok(e.filter(v=>v.pulsado).length===1,'una vista seleccionada');
 ok(!e.find(v=>v.pulsado).desactivado,'vista activa disponible');
 for(let i=0;i<vistas.length;i++)ok(e[i].desactivado===(lock&&((vistas[i]==='fotones'?'fotones':'ondas')!==montaje)),'bloqueo de montaje, no de vista');
}
ok(estadoVista('3d','ondas','pared',false,false).desactivado,'sin WebGL se conserva la pared');
// Pruebas del controlador de práctica con la API real de estado/física y contador.
let estado=e(),listeners=new Set(),bloqueo=[],fotones=0;
const ctl={getState:()=>structuredClone(estado),getFisica:()=>calcular(estado),configurar:({bloquear})=>bloqueo=bloquear,
 setState(p){estado={...estado,...p,rendija:{...estado.rendija,...p.rendija},sonda:{...(estado.sonda||{x:0}),...p.sonda}};emit('api')},on:(x,f)=>listeners.add(f),off:(x,f)=>listeners.delete(f),contarFotones:()=>fotones,reiniciarFotones:()=>fotones=0};
function emit(origen){for(const f of listeners)f({origen,estado:ctl.getState()})}
const ses=crearSesionRetos(ctl);
const acciones={estrechar:{a:60},color:{lambda:650},dos:{abertura:'dos'},separar:{d:180},agujero:{abertura:'circular',D:70}};
for(const r of RETOS){ses.iniciar(r.id);ok(!ses.comprobar().ok,'no aceptar sin acción');ok(bloqueo.includes('montaje'),'bloqueo');if(r.id==='fotones')fotones=2000;else if(r.id==='oscuro'){estado.sonda={x:2.95};emit('usuario')}else{estado.rendija={...estado.rendija,...acciones[r.id]};emit('usuario')}ok(ses.comprobar().ok,r.id)}
ok(ses.getState().completados.length===RETOS.length,'todos los retos');ses.libre();ok(!bloqueo.length,'libre');ses.desmontar();ok(!listeners.size,'limpieza');
// Puesta en escena del banco: el haz siempre es más ancho que la abertura y la rendija dibujada mide lo mismo que en el 3D.
ok(Math.abs(ALTO_RENDIJA_UM-.14/ESCALA_ABERTURA_3D)<1e-9&&Math.abs(ALTO_RENDIJA_UM-350)<1e-6,'altura de la rendija coherente con el 3D');
for(let a=10;a<=150;a+=10){ok(radioHazUm({abertura:'una',a})>a/2,'haz mayor que una rendija');for(let d=a+20;d<=400;d+=20)ok(radioHazUm({abertura:'dos',a,d})>d/2+a/2,'haz cubre las dos rendijas')}
for(let D=20;D<=200;D+=10)ok(radioHazUm({abertura:'circular',D})>D/2,'haz mayor que el agujero');
// Sonda en la pared: la coordenada visual y la física son inversas.
for(let x=-75;x<=75;x+=.05)ok(Math.abs(xSonda(uSonda(x))-x)<1e-8,'mapeo reversible de la sonda');
ok(xSonda(-.1)===-75&&xSonda(1.1)===75,'límites de la pared');
const par={a:40,d:110,lambda:650,L:1};
ok(textoSonda(puntoPrueba(par,0))==='Se refuerzan al máximo','centro claro');
ok(textoSonda(puntoPrueba(par,2.95)).includes('anulan'),'franja de interferencia oscura');
ok(textoSonda(puntoPrueba(par,16.3)).includes('cada rendija'),'mínimo de difracción distinguido');
let puntos=0;
for(const lambda of [400,550,700])for(const a of [10,60,150])for(const d of [170,400]){
 const c=escalaCubeta(calcular(e({abertura:'dos',a,d,lambda})).cubeta),curvas=guiasAnulacion(c.aberturas,c.lambda,278,122);
 for(const curva of curvas)for(const [x,y] of curva){const p=diferenciaCaminoCubeta(c.aberturas,c.lambda,{x,y}),dif=Math.abs(p.enLambdas-(Math.floor(p.enLambdas)+.5));ok(dif<1e-8&&x>=0&&Math.abs(y)<=122,'línea guía de anulación en cubeta');puntos++}
}
ok(puntos>0,'hay guías en todo el conjunto');
// Ampliación central ×4: posición y cursor mantienen unidades físicas.
for(let x=-18.75;x<=18.75;x+=.05)ok(Math.abs(xSonda(uSonda(x,18.75),18.75)-x)<1e-8,'mapeo de sonda ampliada');
ok(Math.abs(uSonda(2.95,18.75)-.5-4*(uSonda(2.95,75)-.5))<1e-12,'separación visual x4');
const lejano=puntoPrueba(par,32.53),oscuro=puntoPrueba(par,20.68);
for(const p of [puntoPrueba(par,0),oscuro]){const o=ondasRelativas(p);ok(Math.max(...o.onda1.map(Math.abs))>.99&&Math.max(...o.onda2.map(Math.abs))>.99,'ondas comparables a escala relativa');if(p.minimoInterferencia)ok(Math.max(...o.suma.map(Math.abs))<.1,'cancelación visible')}
ok(lejano.minimoDifraccion&&ondasRelativas(lejano).suma.every(x=>x===0),'mínimo de difracción: señal plana');
console.log('difracción · visual y prácticas: '+n+' comprobaciones correctas');

