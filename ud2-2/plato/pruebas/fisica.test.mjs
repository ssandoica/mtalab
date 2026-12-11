// Ejecutar: node ud2-2/plato/pruebas/fisica.test.mjs
import {readFile} from 'node:fs/promises';
const src=await readFile(new URL('../fisica.js',import.meta.url),'utf8');
const f=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
let n=0;const near=(a,b,t=1e-9,m='')=>{n++;if(!(Math.abs(a-b)<=t))throw Error(`${m} esperado ${b}, obtenido ${a}`)};
const ok=(c,m)=>{n++;if(!c)throw Error('Falla: '+m)};
const rejects=fn=>{n++;try{fn()}catch(e){if(e instanceof RangeError)return;throw e}throw Error('Debía rechazar')};

// Ejercicios 1-7 de las diapositivas 62-93
near(f.relacionDePasos(2),4,0,'Ej1');
near(f.trunc2(f.pasosDeRelacion(3)),1.58,0,'Ej2');
near(f.relacionEntreMedidas(240,40),6,0,'Ej3');near(f.trunc2(f.pasosDeRelacion(6)),2.58,0,'Ej3 pasos');
near(f.relacionASC(300,100),4,0,'Ej4 ASC');near(f.trunc2(f.pasosDeRelacion(300/100)),1.58,0,'Ej4 pasos');
near(f.relacionDePasos(3),8,0,'Ej5');
near(f.trunc2(f.pasosDeRelacion(10)),3.32,0,'Ej6');
near(f.relacionASC(160,80,20),2.6,1e-12,'Ej7');near(f.trunc2(f.pasosDeRelacion(2.6)),1.37,0,'Ej7 pasos');
near(f.relacionASC(2,1),3,0,'diap 58: 1 paso = 3:1 ASC');
near(f.pasosEnteros(4),2,0);near(f.pasosEnteros(8),3,0);
near(f.trunc2(2.999),2.99,0);near(f.trunc2(1.58),1.58,0);
rejects(()=>f.pasosDeRelacion(0));rejects(()=>f.relacionEntreMedidas(10,0));rejects(()=>f.relacionASC(1,0,0));

// Perfil: 50 % en el borde del haz, 10 % en el campo
for(const tipo of ['fresnel','pc','par','recorte','butanito']){
  const L={tipo,carro:0.3,lampara:'media',enfoque:0.5,nivel:100};const p=f.perfil(L);
  near(f.forma(p,p.hb),0.5,1e-9,tipo+' haz');near(f.forma(p,p.hf),0.1,1e-9,tipo+' campo');
}
// Rango de la Fresnel según la diap. 19 (8° a 50°): spot 10°, flood 50°
near(f.perfil({tipo:'fresnel',carro:0}).beamDeg,10);near(f.perfil({tipo:'fresnel',carro:1}).beamDeg,50);
// El PAR no tiene carro
near(f.perfil({tipo:'par',lampara:'estrecha',carro:1}).beamDeg,12);
// Conservación del flujo: integrar I sobre la esfera devuelve el flujo, en spot y en flood
for(const c of [0,1]){const L={tipo:'fresnel',carro:c,nivel:100,pos:[0,0,0],apunta:[0,0,1]};
  let s=0;const N=3000;for(let i=0;i<N;i++){const t=(i+.5)*(Math.PI/2)/N;s+=f.intensidad(L,[Math.sin(t),0,Math.cos(t)])*Math.sin(t)}
  near(2*Math.PI*s*(Math.PI/2)/N,12000,12000*2e-3,'flujo carro '+c)}
// Spot concentra: más pico que flood (diap. 18 y 21)
ok(f.intensidadPico({tipo:'fresnel',carro:0})>f.intensidadPico({tipo:'fresnel',carro:1})*10,'spot > flood');
// Cuadrado inverso para una luminaria puntual: el doble de distancia, la cuarta parte
const base={tipo:'pc',carro:0.5,nivel:100,apunta:[0,0,0]};
const E1=f.iluminanciaFoco({...base,pos:[0,0,2]},[0,0,0],[0,0,1]),E2=f.iluminanciaFoco({...base,pos:[0,0,4]},[0,0,0],[0,0,1]);
near(E1/E2,4,1e-9,'cuadrado inverso');
// Palas: no suben el pico y quitan luz fuera de su corte
const fr={tipo:'fresnel',carro:1,nivel:100,pos:[0,0,0],apunta:[0,0,1]};
const abiertas={...fr,palas:{sup:90,inf:90,izq:90,der:90}},algo={...fr,palas:{sup:90,inf:90,izq:90,der:30}},cerrada={...fr,palas:{sup:90,inf:90,izq:90,der:-20}};
near(f.intensidad(algo,[0,0,1]),f.intensidad(abiertas,[0,0,1]),1e-6,'pico igual');
for(let a=-1.2;a<=1.2;a+=0.1){const d=[Math.sin(a),0,Math.cos(a)];ok(f.intensidad(cerrada,d)<=f.intensidad(abiertas,d)+1e-9,'las palas no concentran')}
const lado=[-Math.sin(0.8),0,Math.cos(0.8)]; // derecha vista desde detrás del foco (que apunta a +z) = -x
ok(f.intensidad(cerrada,lado)<0.05*f.intensidad(abiertas,lado),'pala derecha corta');
ok(f.cortePala(90,fr)>f.cortePala(0,fr)&&f.cortePala(0,fr)>f.cortePala(-60,fr),'corte crece al abrir');
// Panel: lambertiano extenso, lejos se parece al cuadrado inverso, cerca no
const pan={tipo:'panel',nivel:100,apunta:[0,0,0]};
const Ef=d=>f.iluminanciaFoco({...pan,pos:[0,0,d]},[0,0,0],[0,0,1]);
near(Ef(8)/Ef(16),4,0.02,'panel lejos');ok(Ef(0.3)/Ef(0.6)<3.6,'panel cerca no cumple el cuadrado inverso');
// Difusor: menos luz en el sujeto y fuente aparente mayor
const conSeda={...base,tipo:'fresnel',carro:0.5,pos:[0,0,3],modificador:{tipo:'seda',distancia:0.6,tam:1}};
ok(f.iluminanciaFoco(conSeda,[0,0,0],[0,0,1])<f.iluminanciaFoco({...conSeda,modificador:null},[0,0,0],[0,0,1]),'difusor pierde luz');
ok(f.tamanoAparente(conSeda,[0,0,0])>5*f.tamanoAparente({...conSeda,modificador:null},[0,0,0]),'difusor agranda la fuente');
// Escena inicial
const e=f.estadoInicial();const m=f.metricas(e);
ok(m.iluminancia.clave>m.iluminancia.sombra,'clave > sombra');
near(f.medir(e,'izquierda','todas'),f.medir(e,'izquierda','clave')+f.medir(e,'izquierda','relleno'),1e-9,'suma de fuentes');
e.luminarias[1].encendida=false;near(f.medir(e,'derecha','relleno'),0,0,'relleno apagado');
// Ajustar el relleno para 4:1 entre fuentes en el lado de luz
// Regulando la clave con el dimmer se llega a 4:1 entre fuentes en el sujeto (reto 6)
const e2=f.estadoInicial();e2.luminarias[0].nivel=100;e2.luminarias[1].nivel=100;const F=f.medir(e2,'sujeto','relleno'),K100=f.medir(e2,'sujeto','clave');
e2.luminarias[0].nivel=100*4*F/K100;ok(e2.luminarias[0].nivel<=100,'4:1 alcanzable');near(f.medir(e2,'sujeto','clave')/f.medir(e2,'sujeto','relleno'),4,1e-6,'4:1 K/F en el sujeto');
var rad85;const m0=f.metricas(f.estadoInicial());ok(m0.iluminancia.porFuente.relleno.izquierda>0&&m0.iluminancia.porFuente.relleno.derecha>0,'el relleno llega a los dos lados');

// --- Casos de la revisión de GPT (docs/revision-gpt-fisica-plato.md) ---
// P1.1 Difusor en spot y flood: el flujo que llega al difusor de 1 × 1 m a 0,6 m es casi todo el emitido
for(const c of [0,1]){const L={tipo:'fresnel',carro:c,nivel:100,pos:[0,0,3],apunta:[0,0,0],modificador:{tipo:'seda',distancia:0.6,tam:1}};
  const Fi=f.flujoSobreDifusor(L);const p=f.perfil(L);const esperado=c===0?12000:null;
  if(esperado)near(Fi,12000,12000*0.01,'flujo sobre difusor spot');else ok(Fi>0.5*12000&&Fi<12000,'flujo sobre difusor flood (parte del haz se sale del marco)');}
// P1.2 Panel: no admite seda ni snoot (se ignoran) y el laboratorio no debe ofrecerlos
const pan0={tipo:'panel',nivel:100,pos:[0,0,3],apunta:[0,0,0]};
ok(!f.admite('panel','seda')&&!f.admite('panel','snoot'),'panel sin accesorios');
// P1.3 Recorte: cuchillas en 0 no tocan el haz
const rec={tipo:'recorte',enfoque:1,nivel:100,pos:[0,0,0],apunta:[0,0,1]};const pr=f.perfil(rec);const dirCampo=[0,Math.sin(pr.hf),Math.cos(pr.hf)];
near(f.intensidad({...rec,cuchillas:{sup:0,inf:0,izq:0,der:0}},dirCampo),f.intensidad(rec,dirCampo),1e-9,'cuchillas fuera');
ok(f.intensidad({...rec,cuchillas:{sup:0.3}},dirCampo)<0.1*f.intensidad(rec,dirCampo),'cuchilla superior corta');
// P1.3 Curva efectiva: refleja la pala, la nominal no cambia
const frc={tipo:'fresnel',carro:1,nivel:100,pos:[0,0,0],apunta:[0,0,1]};
const cN=f.curvaPerfil(frc),cP=f.curvaPerfil({...frc,palas:{der:-20}});
ok(cN.puntos.every((q,i)=>Math.abs(q[1]-cP.puntos[i][1])<1e-12),'nominal igual con palas');
ok(cP.puntos.some((q,i)=>q[2]<0.5*cN.puntos[i][2]),'efectiva muestra la pala');
ok(f.curvaPerfil({tipo:'panel',nivel:100,pos:[0,0,0],apunta:[0,0,1]}).maxDeg>=84,'el panel muestra su campo');
// P1.4 Tres relaciones distintas, y sin luz no hay lectura
const m4=f.metricas(f.estadoInicial());
near(m4.relacion.asc.valor,m4.relacion.fuentes.valor+1,1e-9,'ASC = K/F + 1 sin ambiente');
ok(Math.abs(m4.relacion.mejillas.valor-m4.relacion.fuentes.valor)>0.5,'mejillas distinto de K/F');
const eOff=f.estadoInicial();eOff.luminarias.forEach(l=>l.encendida=false);const mOff=f.metricas(eOff);
ok(mOff.relacion.fuentes.valor===null&&mOff.relacion.fuentes.estado==='sin lectura','0/0 sin lectura');
const eK=f.estadoInicial();eK.luminarias[1].encendida=false;ok(f.metricas(eK).relacion.fuentes.estado==='sin luz en el denominador','sin relleno');
// P2 Palas a 90° no tocan nada; butanito fijo
const but={tipo:'butanito',nivel:100,pos:[0,0,0],apunta:[0,0,1]};const d85=[Math.sin(rad85=85*Math.PI/180),0,Math.cos(85*Math.PI/180)];
near(f.intensidad({...but,palas:{sup:90,inf:90,izq:90,der:90}},d85),f.intensidad(but,d85),1e-12,'palas abiertas no cortan');
near(f.perfil({tipo:'butanito',carro:1}).beamDeg,50,0,'butanito sin carro');
// Posición coincidente: sin NaN
near(f.iluminanciaFoco({...frc,pos:[0,0,0]},[0,0,0],[0,0,1]),0,0,'punto en la fuente');
// Filtros (datos LEE): CTB completo convierte 3200 K en unos 5700 K; ½ CTB, en unos 4300 K; CTO completo, 6500 K en unos 3200 K
near(f.cctEfectiva({tipo:'fresnel',filtro:'ctb'}),5700,30,'CTB 3200→5700');
near(f.cctEfectiva({tipo:'fresnel',filtro:'ctb12'}),4300,60,'½ CTB 3200→4300');
near(f.cctEfectiva({tipo:'panel',cct:6500,filtro:'cto'}),3200,30,'CTO 6500→3200');
near(f.transmisionFiltro({tipo:'fresnel',filtro:'ctb'}),0.35,1e-12,'T CTB con tungsteno');
near(f.transmisionFiltro({tipo:'panel',cct:6500,filtro:'cto'}),0.554,1e-12,'T CTO con luz día');
// El filtro solo quita luz: misma forma de haz, iluminancia multiplicada por T
const fx={tipo:'fresnel',carro:0.5,nivel:100,pos:[0,0,2],apunta:[0,0,0]};
near(f.iluminanciaFoco({...fx,filtro:'cto'},[0,0,0],[0,0,1]),0.628*f.iluminanciaFoco(fx,[0,0,0],[0,0,1]),1e-9,'filtro multiplica');
near(f.perfil({...fx,filtro:'rojo'}).beamDeg,f.perfil(fx).beamDeg,0,'el filtro no cambia el haz');
// Color con luminancia 1 y un tungsteno más rojo que la luz día
const Y=c=>f.LUMA[0]*c[0]+f.LUMA[1]*c[1]+f.LUMA[2]*c[2];near(Y(f.colorLuz({tipo:'fresnel',filtro:'azul'})),1,1e-12,'Y=1');
ok(f.rgbDeCCT(3200)[0]/f.rgbDeCCT(3200)[2]>f.rgbDeCCT(5600)[0]/f.rgbDeCCT(5600)[2],'3200 K más cálida');
// Gobos: solo en el recorte, nunca suben la luz, el giro mueve el dibujo y el borde blando lo suaviza
{const r={tipo:'recorte',pos:[0,0,0],apunta:[0,0,1],enfoque:0,cuchillas:null};
for(const g of Object.keys(f.GOBOS))for(let a=-0.2;a<=0.2;a+=0.02)for(let b=-0.2;b<=0.2;b+=0.05){const d=f.vec.norm([a,b,1]);ok(f.intensidad({...r,gobo:g},d)<=f.intensidad(r,d)+1e-9,'gobo '+g+' no suma luz')}
ok(f.intensidad({...r,gobo:'ventana'},[0,0,1])<0.05*f.intensidad(r,[0,0,1]),'la cruz de la ventana tapa el centro');
const dv=f.vec.norm([0.08,0.08,1]);ok(f.intensidad({...r,gobo:'ventana'},dv)>0.9*f.intensidad(r,dv),'el cristal de la ventana deja pasar');
ok(Math.abs(f.intensidad({...r,gobo:'ventana',goboGiro:45},dv)-f.intensidad({...r,gobo:'ventana'},dv))>0.5*f.intensidad(r,dv),'girar el gobo mueve el dibujo');
const bd=f.vec.norm([0.004,0.08,1]),du=f.intensidad({...r,gobo:'ventana'},bd)/f.intensidad(r,bd),bl=f.intensidad({...r,gobo:'ventana',enfoque:1},bd)/f.intensidad({...r,enfoque:1},bd);
ok(du<0.05&&bl>du,'borde blando suaviza el gobo');
ok(f.intensidad({tipo:'fresnel',carro:0.5,pos:[0,0,0],apunta:[0,0,1],gobo:'ventana'},[0,0,1])===f.intensidad({tipo:'fresnel',carro:0.5,pos:[0,0,0],apunta:[0,0,1]},[0,0,1]),'la Fresnel ignora el gobo')}
// Iris: solo quita luz, cierra el campo en círculo y no toca el centro
{const r={tipo:'recorte',pos:[0,0,0],apunta:[0,0,1],enfoque:0,cuchillas:null};
for(let a=0;a<=0.3;a+=0.01){const d=f.vec.norm([a,0,1]);ok(f.intensidad({...r,iris:0.6},d)<=f.intensidad(r,d)+1e-9,'el iris no suma luz')}
near(f.intensidad({...r,iris:0.6},[0,0,1]),f.intensidad(r,[0,0,1]),1e-9,'el iris no cambia el centro');
const d1=f.vec.norm([0.12,0,1]),d2=f.vec.norm([0,0.12,1]);near(f.intensidad({...r,iris:0.6},d1),f.intensidad({...r,iris:0.6},d2),1e-9,'iris circular');
ok(f.intensidad({...r,iris:0.6},d1)<0.1*f.intensidad(r,d1),'el iris recorta fuera de su radio')}
console.log('fisica.js:',n,'comprobaciones correctas');
