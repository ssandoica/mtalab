import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {crearLaboratorio,ESCENAS_LUZ} from '../lab.js';
import {FOTOS,escenaPara,datosMapa,aspecto} from '../experiencias/retina-actividad.js';
let n=0;const ok=v=>{assert.ok(v);n++};
const lab=crearLaboratorio();
for(const [id,L] of Object.entries(ESCENAS_LUZ)){
 const p=FOTOS[id];ok(escenaPara(L)===id);ok(existsSync(fileURLToPath(p.src)));ok(p.autor&&p.fuente&&p.licenciaUrl);
 lab.usuario('luminancia',L);const f=lab.getFisica(),map=datosMapa(f,L),a=aspecto(f);
 ok(map.muestras.length>1);ok(map.muestras.every(m=>[m.e,m.conos,m.bastones,m.total].every(Number.isFinite)));
 ok(a.brillo>=0&&a.brillo<=1);ok(a.saturacion>=0&&a.saturacion<=1);
 ok(aspecto(f,true).centroBlur===0);ok(aspecto(f,true).centroBrillo===1);
}
lab.usuario('luminancia',ESCENAS_LUZ.sol);let f=lab.getFisica(),m=datosMapa(f,ESCENAS_LUZ.sol);
ok(m.muestras[0].conos>m.muestras.at(-1).conos);ok(m.muestras.every(x=>x.bastones===0));ok(aspecto(f).centroBlur<aspecto(f).periferiaBlur);
lab.usuario('luminancia',ESCENAS_LUZ.estrellas);f=lab.getFisica();m=datosMapa(f,ESCENAS_LUZ.estrellas);
ok(m.muestras[0].total===0);ok(m.muestras.some(x=>x.bastones>0));ok(m.muestras.every(x=>x.conos===0));ok(aspecto(f).saturacion===0);ok(aspecto(f).centroBlur>aspecto(f).periferiaBlur);ok(aspecto(f).centroBrillo<aspecto(f).brillo);
lab.usuario('luminancia',ESCENAS_LUZ.atardecer);f=lab.getFisica();m=datosMapa(f,ESCENAS_LUZ.atardecer);ok(m.muestras.some(x=>x.conos>0&&x.bastones>0));
ok(escenaPara(.04,'luna')==='luna');
console.log(`retina · fotografías, mapa y aspecto visual: ${n} comprobaciones correctas`);
