/* ---------- Anzeige ---------- */
let eigen=false;try{eigen=!!localStorage.getItem('eigen')}catch{}
let route='',stale=false,dl=null;
const go=r=>{if(location.hash==='#'+r)render();else location.hash=r};
/* Was jemand sehen darf, filtert schon die Datenbank. Hier verschwinden nur Knöpfe, für die das Recht fehlt. */
const FREI=['go','ui','month','copyfly','copyxi','look','zoom','zin','close','backup','konto','fdel','st','copyoffen','kfweg','zus','copynews','wja'];
const WOZU={news:'news',flyer:'prep',plan:'prep',prep:'prep',upimg:'prep',delimg:'prep',player:'players',bulk:'players',teams:'teams',team:'teams',match:'matches',result:'matches',league:'league',app:'matches',pick:'matches',bench:'matches',off:'matches',takexi:'matches',train:'trainings',trainbulk:'trainings',att:'trainings',allA:'trainings',week:'weeks',cash:'cash',paid:'cash',bpaid:'cash',beitrag:'cash',fines:'cash',kinst:'cash',stand:'cash',khinweis:'cash',spitz:'cash',rate:'ratings'};
function nurLesen(w){if(!ro)return;w.querySelectorAll('#imp').forEach(e=>e.closest('label').remove());if(!darf('matches'))w.querySelectorAll('select[data-c=form],select[data-c=cap]').forEach(e=>e.disabled=true);
  w.querySelectorAll('[data-a]').forEach(e=>{const a=e.dataset.a,n=a==='sheet'?e.dataset.n:a;if(FREI.includes(a)||['day','bzahl','katalog','kfilter'].includes(n)||WOZU[n]&&darf(WOZU[n]))return;if(e.classList.contains('btn')){e.remove();return}e.removeAttribute('data-a');e.classList.remove('hov');e.classList.add('fest');e.tabIndex=-1});
  w.querySelectorAll('.foot,.head>div').forEach(e=>{if(!e.textContent.trim())e.remove()})}
function render(){if(!ready)return;const r=(location.hash.slice(1)||'start'),i=r.indexOf('-'),v=i>0?r.slice(0,i):r,id=i>0?r.slice(i+1):'',k=V[v]?v:'start',m=$('#main'),ac=document.activeElement;
  stale=false;const key=ac&&m.contains(ac)&&ac.dataset?JSON.stringify(ac.dataset):'';if(route!==r){route=r;scrollTo(0,0)}
  const seg=[...m.querySelectorAll('.seg')].map(x=>x.scrollLeft);let out;try{out=V[k](id)}catch(e){console.error(e);out=empty('Hier ist etwas schiefgelaufen','Deine Daten sind gespeichert. Wechsle den Bereich oder öffne die App neu.')}m.innerHTML=out;nurLesen(m);
  m.querySelectorAll('.seg').forEach((x,i)=>x.scrollLeft=seg[i]||0);if(key){for(const e of m.querySelectorAll('button,select'))if(JSON.stringify(e.dataset)===key){e.focus({preventScroll:true});break}}
  const par={spiel:'spiele',spieler:'kader',einheit:'training',gegner:'tabelle'}[k]||k;$('#nav').innerHTML=NAV.filter(n=>n[0]!=='rollen'||!ro).map(([a,l,x])=>`<a href="#${a}" class="${x?'x':''}" ${a===par?'aria-current="page"':''}>${ic(a)}${l}</a>`).join('')+`<a href="#mehr" class="more" ${['mehr','tabelle','gegner','kalender','kasse','design','vorbereitung','einstellungen'].includes(k)?'aria-current="page"':''}>${ic('mehr')}Mehr</a>`;
  $('#club').textContent=cfg().team||'Trainer-App';const ba=$('#bar');ba.hidden=!note;ba.innerHTML=`<span>${h(note)}</span>`}
addEventListener('hashchange',()=>{if($('#dlg').open)close();render()});
/* ---------- Aktionen ---------- */
/* Der Flyer holt seine Zeilen aus Kalender und Spielplan. */
function flyRows(f){const o=[],inn=d=>d&&d>=f.von&&d<=f.bis;all('trainings').filter(t=>inn(t.date)).forEach(t=>o.push({d:t.date,z:t.time||'',w:!t.topic?'Training':/^training/i.test(t.topic)?t.topic:'Training: '+t.topic,o:t.place||'',k:/auftakt/i.test(t.topic||'')?'a':'t'}));
  all('matches').filter(m=>inn(m.date)&&m.flag!=='aus').forEach(m=>{const l=m.label||(m.flag==='nach'?'Nachholspiel':m.comp==='Liga'?'Punktspiel':m.comp);o.push({d:m.date,z:m.time||'',w:l+': '+teamName(m),o:m.place||(m.ha==='H'?'Heimspiel':m.ha==='A'?'auswärts':''),k:m.label?'a':'m'})});return o.sort((a,b)=>(a.d+a.z).localeCompare(b.d+b.z))}
const savePrep=o=>put('prep','main',{imgs:[],text:'',...S.prep.main,...o,team:cfg().team,look});
async function shrink(f,max=3000){const bm=await createImageBitmap(f),k=Math.min(1,max/Math.max(bm.width,bm.height)),c=document.createElement('canvas');c.width=Math.round(bm.width*k);c.height=Math.round(bm.height*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bm,0,0,c.width,c.height);return new Promise((y,n)=>c.toBlob(q=>q?y(q):n(),'image/jpeg',.9))}
const load=u=>new Promise((y,n)=>{const e=document.createElement('script');e.src=u;e.onload=y;e.onerror=n;document.head.append(e)});
/* PDF-Seiten werden zu Bildern, damit sie auf jedem Handy direkt sichtbar sind */
async function pdfPics(f){const u='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';if(!window.pdfjsLib){await load(u+'pdf.min.js');await load(u+'pdf.worker.min.js')}const d=await pdfjsLib.getDocument({data:await f.arrayBuffer(),isEvalSupported:false}).promise,o=[];
  for(let i=1;i<=Math.min(d.numPages,10);i++){const p=await d.getPage(i),v0=p.getViewport({scale:1}),v=p.getViewport({scale:2200/Math.max(v0.width,v0.height)}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;await p.render({canvasContext:c.getContext('2d'),viewport:v}).promise;o.push(await new Promise((y,n)=>c.toBlob(q=>q?y(q):n(),'image/jpeg',.9)))}return o}
async function addPics(files){
  toast('Plan wird hochgeladen …');let n=0;for(const f of files){const pdf=f.type==='application/pdf'||/\.pdf$/i.test(f.name),t=f.name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ').trim(),nice=/^(img|image|screenshot|pxl|dsc|photo|foto|whatsapp|\d)/i.test(t)?'':t.slice(0,80);let qs;try{qs=pdf?await pdfPics(f):[await shrink(f)]}catch(e){console.warn(e);toast(pdf?'Dieses PDF kann ich nicht öffnen. Mach bitte einen Screenshot davon und lade den hoch.':'Dieses Bild kann ich nicht lesen. Nimm bitte JPG, PNG oder PDF.');return}
    for(const [i,q] of qs.entries())try{const u=await as.upload(q,{type:'image/jpeg'});if(!savePrep({imgs:[...(S.prep.main?.imgs||[]),{id:u.id,t:nice&&qs.length>1?`${nice}, Seite ${i+1}`:nice}]}))return;n++}catch(e){toast(e?.code==='quota_or_state'?'Der Speicher für Bilder ist voll. Nimm zuerst einen alten Plan heraus.':'Das Hochladen hat nicht geklappt. Bitte noch einmal versuchen.');return}}
  toast(n>1?`${n} Bilder sind hochgeladen`:'Plan ist hochgeladen')}
async function setFoto(f){toast('Foto wird hochgeladen …');let q;try{q=await shrink(f,1800)}catch{toast('Dieses Bild kann ich nicht lesen. Nimm bitte JPG oder PNG.');return}
  try{const alt=S.settings.foto?.bild,u=await as.upload(q);if(put('settings','foto',{bild:u.id})){toast('Foto ist drin');if(alt)as.delete(alt).catch(()=>{})}}catch{toast('Das Hochladen hat nicht geklappt. Bitte noch einmal versuchen.')}}
const A={...RA,wja:()=>{wOk=true;try{localStorage.setItem('fde-ok','1')}catch{}render()},copynews:d=>newsKopieren(d.i),nfotoweg:()=>{const f=S.settings.trainerfoto;if(f&&put('settings','trainerfoto',null)){toast('Foto entfernt');if(f.bild)as.delete(f.bild).catch(()=>{})}},
delfoto:()=>{const o=S.settings.foto;let back=false;if(put('settings','foto',null)){toast('Foto entfernt',()=>{back=true;put('settings','foto',o)});setTimeout(()=>{if(!back)as.delete(o.bild).catch(()=>{})},9000)}},
zoom:d=>{const x=S.prep.main?.imgs?.[d.i];if(!x)return;cur={n:'zoom',a:{},s:{}};const g=$('#dlg');g.classList.add('zoom');g.innerHTML=`<button class="btn p zx" data-a="close">Schließen</button><div class="zs"><img src="${SGC.bild(x.id)}" alt="${h(x.t||'Vorbereitungsplan')}, groß" data-a="zin"></div>`;if(!g.open)g.showModal()},
zin:()=>$('.zs').classList.toggle('in'),
upimg:d=>{const m=[...S.prep.main.imgs],i=+d.i;[m[i-1],m[i]]=[m[i],m[i-1]];savePrep({imgs:m})},
delimg:d=>{const im=S.prep.main.imgs,x=im[d.i];let back=false;if(savePrep({imgs:im.filter((_,i)=>i!=d.i)})){toast('Plan herausgenommen',()=>{back=true;savePrep({imgs:[...(S.prep.main?.imgs||[]),x]})});setTimeout(()=>{if(!back)as?.delete(x.id).catch(()=>{})},9000)}},
look:d=>{setLook(d.v);if(ro){eigen=true;try{localStorage.setItem('eigen','1')}catch{}}const o={d:d.v,id:'look'};S.settings.look=o;if(!ro&&db&&ready){lookBusy=true;chain=chain.then(()=>db.doc('settings/look').set({d:look,id:'look'})).catch(()=>toast('Das Design gilt nur auf diesem Gerät, es konnte nicht gespeichert werden.')).then(()=>lookBusy=false);if(S.prep.main)savePrep({})}render()},
go:d=>{if(d.t)ui.mt=d.t;else if(d.v.startsWith('spiel-'))ui.mt=done(S.matches[d.v.slice(6)]||{})?'stat':'info';if($('#dlg').open)close();go(d.v)},ui:d=>{ui[d.k]=d.v;render()},sheet:d=>sheet(d.n,{i:d.i,p:d.p,s:d.s,k:d.k,d:d.d}),close,
fdel:()=>{const s=cur.s;close();s.d()},st:d=>{const e=document.getElementById(d.f);e.value=Math.max(0,(num(e.value)||0)+ +d.v*(cur.n==='app'&&d.f==='f2'?5:1));e.dispatchEvent(new Event('input',{bubbles:true}))},
att:d=>{const t=S.trainings[d.t],o={...t.att};o[d.p]===d.v?delete o[d.p]:o[d.p]=d.v;put('trainings',d.t,{...t,att:o})},
allA:d=>{const t=S.trainings[d.t],o={...t.att};squad().forEach(p=>{if(!o[p.id])o[p.id]=['Verletzt','Krank'].includes(p.status)?'V':zw(d.t)[p.id]==='N'?'E':'A'});if(put('trainings',d.t,{...t,att:o}))toast('Alle offenen auf „da“ gesetzt, Absagen auf E, Verletzte auf V',()=>put('trainings',d.t,t))},
pick:d=>{const {i,s}=cur.a,m=S.matches[i],xi={...m.xi},old=xi[s];for(const k in xi)if(d.p&&xi[k]===d.p){if(old&&k!==s)xi[k]=old;else delete xi[k]}if(d.p)xi[s]=d.p;else delete xi[s];close();put('matches',i,{...m,xi,bench:(m.bench||[]).filter(x=>x!==d.p)})},
off:d=>{const m=S.matches[d.m];if(put('matches',d.m,{...m,flag:'aus',orig:m.orig||m.date,date:'',time:''}))toast('Als ausgefallen markiert',()=>put('matches',d.m,m))},
bench:d=>{const m=S.matches[d.m];put('matches',d.m,{...m,bench:(m.bench||[]).filter(x=>x!==d.p)})},
takexi:d=>{const m=S.matches[d.m],o={...m.apps};Object.values(m.xi||{}).filter(P).forEach(p=>o[p]={...o[p],st:'S',min:90});(m.bench||[]).filter(P).forEach(p=>o[p]=o[p]?.g?{...o[p],st:'E',min:0}:{st:'B',min:0});put('matches',d.m,{...m,apps:o})},
copyfly:async()=>{const q=S.prep.main,f=q.flyer,t=`*${q.team}: ${f.titel}*\n${f.motto?f.motto+'\n':''}\n${flyRows(f).map(x=>`${fd(x.d)}${x.z?' '+x.z+' Uhr':''}: ${x.w}${x.o?', '+x.o:''}`).join('\n')}${f.fuss?'\n\n'+f.fuss:''}`;try{await navigator.clipboard.writeText(t);toast('Kopiert. Jetzt in WhatsApp einfügen.')}catch{toast('Kopieren wurde nicht erlaubt.')}},
copyxi:async d=>{const m=S.matches[d.m],xi=Object.keys(m.xi||{}).sort((a,b)=>a-b).map(k=>P(m.xi[k])).filter(Boolean),n=p=>(p.nr!=null?p.nr+' ':'')+p.name+(m.cap===p.id?' (K)':''),t=`${m.ha==='A'?'Auswärts bei':'Gegen'} ${teamName(m)}, ${fd(m.date)}${m.time?', '+m.time+' Uhr':''}${m.meet?'\nTreffpunkt: '+m.meet:''}\n\nStartelf (${m.form||FORM[0]}):\n${xi.map(n).join('\n')}\n\nBank:\n${(m.bench||[]).map(P).filter(Boolean).map(n).join('\n')||'–'}`;try{await navigator.clipboard.writeText(t);toast('Kopiert. Jetzt in WhatsApp einfügen.')}catch{toast('Kopieren wurde nicht erlaubt.')}},
paid:d=>zahlen(d.i,true),bpaid:d=>bZahlen(d.i,d.p),copyoffen:()=>offenKopieren(),kfweg:()=>{ui.kfa=ui.kfs=ui.kfp=ui.kfz='';ui.kn=0;render()},month:d=>{if(d.v==='0')ui.cal=today().slice(0,7);else{const [y,m]=ui.cal.split('-').map(Number),x=new Date(y,m-1+ +d.v,1);ui.cal=iso(x).slice(0,7)}render()},
backup:async()=>{try{await dl.save({filename:`Trainer-App Sicherung ${today()}.json`,data:JSON.stringify({app:'trainer',v:1,data:Object.fromEntries(COLS.map(c=>[c,S[c]]))},null,1)});toast('Sicherung gespeichert')}catch{toast('Die Sicherung wurde nicht gespeichert.')}},
konto:()=>location.href='./#konto'
};
document.addEventListener('click',e=>{const t=e.target.closest('[data-a]');if(t){e.preventDefault();A[t.dataset.a]?.(t.dataset)}else if(e.target===$('#dlg')&&!$('#ff'))close()});
document.addEventListener('submit',e=>{e.preventDefault();const c=cur;if(c?.s.s&&c.s.s()!==false&&cur===c)close()});
document.addEventListener('input',e=>{const t=e.target;if(t.type==='range')t.nextElementSibling.textContent=t.value;if(t.dataset.c==='fine'){const f=cfg().fines.find(x=>x[0]===t.value);if(f)$('#f3').value=String(f[1]).replace('.',',')}});
document.addEventListener('change',async e=>{const t=e.target,c=t.dataset.c;if(c==='ps'){ui.ps=t.value;render()}if(c==='ichbin'){ichBin=t.value;try{localStorage.setItem('ichbin',ichBin)}catch{}render()}if(c==='form'||c==='cap')put('matches',t.dataset.m,{...S.matches[t.dataset.m],[c]:t.value});
  if(t.id==='tfoto'&&t.files[0]){const f=t.files[0];t.value='';setFoto(f)}
  if(t.id==='pimg'&&t.files.length){const f=[...t.files];t.value='';addPics(f)}
  if(t.id==='imp'&&t.files[0]){try{const j=JSON.parse(await t.files[0].text());if(j.app!=='trainer')throw 0;let n=0;for(const c of COLS)for(const [i,o] of Object.entries(j.data[c]||{}))if(/^[\w-]+$/.test(i)&&o&&typeof o==='object'&&put(c,i,o))n++;toast(`${n} Einträge eingelesen`)}catch{toast('Das ist keine Sicherung aus dieser App.')}t.value=''}});
/* ---------- Start ---------- */
(async()=>{const slow=setTimeout(()=>{if(!ready)$('#load').textContent='Das Laden dauert länger als sonst. Bitte Internetverbindung prüfen, die App versucht es weiter.'},10000);
  const z=await SGC.start();ro=!z.trainer;ichName=z.name;SGC.recht(rechteNeu);db=z.db;as=z.as;dl=z.dl;if(ro)document.documentElement.classList.add('ro');
  const got=new Set;const fin=()=>{if(got.size===COLS.length&&!ready){clearTimeout(slow);ready=true;render()}};
  for(const c of COLS)db.collection(c).onSnapshot(s=>{const o={};s.docs.forEach(d=>o[d.id]={...d.data(),id:d.id});for(const p in pend){const [pc,pi]=p.split('/');if(pc===c){if(pend[p].o)o[pi]=pend[p].o;else delete o[pi]}}
    if(c==='settings'&&!lookBusy&&!(ro&&eigen)&&o.look?.d&&o.look.d!==look)setLook(o.look.d);
    S[c]=o;got.add(c);fin();
    if(ready){if($('#dlg').open||/^(SELECT|INPUT)$/.test(document.activeElement?.tagName))stale=true;else render()}});
})();
