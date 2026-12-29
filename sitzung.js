/* Anmeldung und Datenbank. Der Schlüssel hier ist öffentlich, den Zugriff regelt die Datenbank selbst. */
window.SGC=(()=>{
const U='https://yugpqxkxwkzwjrcwtkqf.supabase.co',K='sb_publishable_P9boOLKFLXhUn61yDhgXXA_qvgf7zKP',S='sgc-sitzung';
let sit=null;try{sit=JSON.parse(localStorage.getItem(S))}catch{}
const merke=x=>{sit=x&&{a:x.access_token,r:x.refresh_token,b:Date.now()+(x.expires_in-60)*1e3,id:x.user.id};try{sit?localStorage.setItem(S,JSON.stringify(sit)):localStorage.removeItem(S)}catch{}};
const ruf=async(weg,o={},mit)=>{const h={apikey:K,...o.h};if(!o.roh)h['Content-Type']='application/json';if(mit)h.Authorization='Bearer '+sit.a;const r=await fetch(U+weg,{method:o.m||(o.b?'POST':'GET'),headers:h,body:o.roh||o.b&&JSON.stringify(o.b)});if(r.ok&&o.blob)return r.blob();const t=await r.text();let j=null;try{j=t?JSON.parse(t):null}catch{}if(!r.ok)throw{s:r.status,c:j&&(j.error_code||j.code)||''};return j};
/* Ein anderes Fenster kann den Schlüssel schon erneuert haben, dann gilt dessen Stand */
let lauf=null;const frisch=()=>lauf||(lauf=(async()=>{try{const n=JSON.parse(localStorage.getItem(S));if(n&&n.r!==sit.r&&n.b>Date.now()){sit=n;return}}catch{}merke(await ruf('/auth/v1/token?grant_type=refresh_token',{b:{refresh_token:sit.r}}))})().finally(()=>lauf=null));
const mit=async(weg,o)=>{if(!sit)throw{s:401};if(Date.now()>sit.b)await frisch();try{return await ruf(weg,o,1)}catch(e){if(e.s!==401)throw e;await frisch();return ruf(weg,o,1)}};
const api=(weg,b)=>mit('/rest/v1/'+weg,{b});
const raus=()=>location.replace('./'),weg=e=>e&&(e.s===400||e.s===401||e.s===403);
const ich=async()=>(await api('mitglieder?select=name,rolle,gesperrt,rollen&id=eq.'+sit.id))[0];
/* ---------- Daten der App ---------- */
let D=null,R=null,n=-1,takt=0,offen=0,recht=null,zk=Promise.resolve();const hoerer=[],zu=x=>!x||x.gesperrt||x.rolle!=='trainer'&&x.rollen.every(q=>q==='inaktiv');
const melde=([c,f])=>f({docs:Object.entries(D[c]||{}).map(([id,d])=>({id,data:()=>d}))});
const laden=async()=>{if(offen)return;const t=takt,r=await api('rpc/app_laden',{});if(r.n==null)return raus();if(offen||t!==takt)return;if(r.n!==n){n=r.n;D=r.d;recht&&recht(r.r);hoerer.forEach(melde)}};
const schauen=async()=>{if(document.hidden||!sit)return;try{if(n<0)return await laden();const r=await api('app_stand?select=n');if(!r.length)return raus();if(r[0].n!==n)await laden()}catch(e){if(weg(e))raus()}};
const schreib=async(o,pfad)=>{offen++;takt++;try{await mit('/rest/v1/app_daten'+pfad,o)}catch(e){n=-1;setTimeout(schauen,1500);throw{code:!e.s||e.s>=500?'unavailable':e.s===429?'resource_exhausted':'fehler'}}finally{offen--;takt++}};
const db={collection:c=>({onSnapshot:f=>{hoerer.push([c,f]);if(D)melde([c,f])}}),
  doc:p=>{const [c,i]=p.split('/');return{set:d=>schreib({m:'POST',h:{Prefer:'resolution=merge-duplicates,return=minimal'},b:{sammlung:c,id:i,daten:d}},''),delete:()=>schreib({m:'DELETE'},`?sammlung=eq.${c}&id=eq.${encodeURIComponent(i)}`)}}};
/* Zu- und Absagen laufen der Reihe nach über eine eigene Funktion der Datenbank */
const zusage=b=>{offen++;takt++;const p=zk.then(()=>api('rpc/zusage',b)).catch(e=>{n=-1;setTimeout(schauen,1500);throw e}).finally(()=>{offen--;takt++});zk=p.catch(()=>{});return p};
/* ---------- Bilder ---------- */
const B={},LEER='data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=';
const bild=i=>{if(i==='wappen')return'wappen.webp?v=2';if(B[i])return B[i];B[i]=LEER;mit('/storage/v1/object/authenticated/bilder/'+i,{blob:1}).then(b=>{B[i]=URL.createObjectURL(b);render()}).catch(()=>{delete B[i]});return LEER};
const as={upload:async q=>{const id=crypto.randomUUID()+'.jpg';await mit('/storage/v1/object/bilder/'+id,{m:'POST',roh:q,h:{'Content-Type':'image/jpeg'}});B[id]=URL.createObjectURL(q);return{id}},delete:i=>mit('/storage/v1/object/bilder/'+i,{m:'DELETE'})};
const dl={save:async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5e3)}};
const start=async()=>{if(!sit){raus();return new Promise(()=>{})}for(;;){try{const x=await ich();if(zu(x)){raus();return new Promise(()=>{})}setInterval(schauen,2e4);document.addEventListener('visibilitychange',schauen);setTimeout(schauen);return{trainer:x.rolle==='trainer',name:x.name||'',db,as,dl}}catch(e){if(weg(e)){raus();return new Promise(()=>{})}await new Promise(r=>setTimeout(r,4e3))}}};
return{start,zu,zusage,recht:f=>recht=f,bild,api,ruf,merke,ich,weg,da:()=>!!sit,wer:()=>sit&&sit.id}
})();
