import * as T from '../../ud2-2/comun3d/vendor/three-mtalab.js';
// Texturas procedimentales originales. Representan aspecto anatómico, no microfotografías.
const TAU=Math.PI*2;
function rng(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296}}
export function pintarIris(cv){
 const n=cv.width,g=cv.getContext('2d'),im=g.createImageData(n,n),random=rng(219),radiales=Array.from({length:512},()=>random());
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const dx=(x+.5-n/2)/(n/2),dy=(y+.5-n/2)/(n/2),r=Math.hypot(dx,dy),t=(Math.atan2(dy,dx)+Math.PI)/TAU,idx=Math.min(511,Math.floor(t*512));
  const fibra=.52+.28*Math.sin(t*TAU*107+r*11+4*radiales[idx])+.13*Math.sin(t*TAU*43-r*23)+.1*Math.sin(t*TAU*229+r*41);
  const anillo=Math.exp(-(((r-.40)/.16)**2)),externo=Math.max(0,Math.min(1,(r-.83)/.17)),interior=Math.max(0,Math.min(1,(.27-r)/.18)),nse=(random()-.5)*8,canal=.72+.27*fibra;
  const k=(y*n+x)*4;im.data[k]=(65+69*anillo+48*fibra)*canal*(1-.63*externo)*(1-.60*interior)+nse;
  im.data[k+1]=(88+36*anillo+47*fibra)*canal*(1-.67*externo)*(1-.62*interior)+nse;
  im.data[k+2]=(78+6*anillo+38*fibra)*canal*(1-.67*externo)*(1-.62*interior)+nse;im.data[k+3]=255;
 }
 g.putImageData(im,0,0)
}
export function pintarOrganico(cv,base,variacion=12,seed=91){
 const g=cv.getContext('2d'),w=cv.width,h=cv.height,im=g.createImageData(w,h),random=rng(seed);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=(y*w+x)*4,onda=Math.sin(x*.085+y*.067)*.23+Math.sin(y*.031-x*.037)*.17+(random()-.5)*.8;for(let c=0;c<3;c++)im.data[k+c]=base[c]+variacion*onda;im.data[k+3]=255}g.putImageData(im,0,0);
}
function textura(draw,n=512){const c=document.createElement('canvas');c.width=c.height=n;draw(c);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
export function crearMateriales(){
 const iris=textura(pintarIris,768),esclera=textura(c=>pintarOrganico(c,[231,222,210],17)),retina=textura(c=>pintarOrganico(c,[173,70,42],23)),ciliar=textura(c=>pintarOrganico(c,[145,62,47],35));
 const fis=(o)=>new T.MeshPhysicalMaterial({side:T.DoubleSide,...o}),std=(o)=>new T.MeshStandardMaterial({side:T.DoubleSide,...o});
 const mats={
  esclerotica:fis({map:esclera,color:0xfff8ef,roughness:.43,metalness:0,clearcoat:.32,clearcoatRoughness:.29}),
  cornea:fis({color:0xe9f9ff,roughness:.075,clearcoat:1,clearcoatRoughness:.025,transmission:.72,ior:1.377,thickness:.45,transparent:true,opacity:.48,depthWrite:false}),
  iris:std({map:iris,roughness:.63,metalness:0,color:0xffffff}),
  pupila:new T.MeshBasicMaterial({color:0x070b0b,side:T.DoubleSide,transparent:true,opacity:1,depthWrite:false}),
  cristalino:fis({color:0xfff0d7,roughness:.09,clearcoat:.8,clearcoatRoughness:.05,transmission:.74,ior:1.42,thickness:.6,transparent:true,opacity:.52,depthWrite:false}),
  musculoCiliar:std({map:ciliar,roughness:.58,metalness:0}),
  fibrasZonulares:std({color:0xffe6bc,roughness:.54,transparent:true,opacity:.9}),
  humorVitreo:fis({color:0xe5f5ff,roughness:.17,transmission:.8,ior:1.336,thickness:.6,transparent:true,opacity:.10,depthWrite:false}),
  retina:fis({map:retina,roughness:.52,clearcoat:.24,clearcoatRoughness:.38}),
  fovea:std({color:0x803326,roughness:.67}),
  nervioOptico:fis({color:0xf0c6a9,roughness:.62,clearcoat:.12}),
  vasoExterior:std({color:0xa95052,roughness:.7,transparent:true,opacity:.66}),
  vasoRetina:std({color:0x8e3030,roughness:.62}),
  papila:std({color:0xf4a46e,roughness:.6})
 };
 const corte={esclerotica:std({color:0xd9c7b1,roughness:.7}),retina:std({color:0xdf8054,roughness:.68}),iris:std({color:0x674430,roughness:.7}),musculoCiliar:std({color:0xb86a4b,roughness:.68}),cornea:fis({color:0xdff4fd,transparent:true,opacity:.32,roughness:.17,depthWrite:false}),cristalino:fis({color:0xffe6ba,transparent:true,opacity:.35,roughness:.19,depthWrite:false}),humorVitreo:std({color:0xc2ecf6,transparent:true,opacity:.055,depthWrite:false})};
 return {mats,corte,desmontar(){for(const m of [...Object.values(mats),...Object.values(corte)])m.dispose();for(const t of [iris,esclera,retina,ciliar])t.dispose()}};
}
