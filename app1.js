/* ---------- Grundlagen ---------- */
const $=s=>document.querySelector(s),h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),today=()=>iso(new Date());
const D=s=>{const [y,m,d]=String(s).split('-').map(Number);return new Date(y,m-1,d)};
const fd=(s,o={weekday:'short',day:'2-digit',month:'2-digit'})=>/^\d{4}-\d\d-\d\d$/.test(s||'')?D(s).toLocaleDateString('de-DE',o):'ohne Datum';
const n1=v=>v==null?'–':v.toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1}),eur=v=>(+v||0).toLocaleString('de-DE',{style:'currency',currency:'EUR'});
const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7),num=v=>v===''||v==null||isNaN(+String(v).replace(',','.'))?null:+String(v).replace(',','.');
const days=s=>Math.round((D(s)-D(today()))/864e5),sum=a=>a.reduce((x,y)=>x+y,0),avg=a=>a.length?sum(a)/a.length:null;
const POS=['Tor','Abwehr','Mittelfeld','Sturm'],STAT=['Fit','Verletzt','Krank','Gesperrt','Urlaub','Abgang'],COMP=['Liga','Pokal','Testspiel','Turnier'];
const CRIT=['Passspiel','Ballkontrolle','Abschluss','Stellungsspiel','Zweikampf','Spielverständnis','Schnelligkeit','Ausdauer','Kraft','Einsatz','Teamgeist','Konzentration'],GRP=['Technik','Taktik','Athletik','Mentalität'];
const crit=(i,p)=>i===2&&p?.pos==='Tor'?'Torwartspiel':CRIT[i];
const FORM=['4-2-3-1','4-4-2','4-3-3','4-1-4-1','3-5-2','5-3-2','3-4-3'];
const FINES=[['Zu spät zum Training',3],['Zu spät zum Treffpunkt',5],['Unentschuldigt gefehlt',10],['Ausrüstung vergessen',3],['Gelbe Karte (Meckern)',10],['Rote Karte',25],['Monatsbeitrag',5]];
const PHASE=['Vorbereitung','Hinrunde','Winterpause','Rückrunde','Sommerpause'];
const COLS=['settings','players','matches','teams','league','ratings','trainings','cash','weeks','prep','zus','news'];
const S={};COLS.forEach(c=>S[c]={});
/* Wer was ändern darf. Die Datenbank prüft es noch einmal selbst. */
const RECHT={players:'kader',ratings:'bewertung',matches:'spiele',league:'spiele',teams:'spiele',trainings:'training',weeks:'training',cash:'kasse',prep:'vorbereitung',news:'news'};let rechte=[];const darf=c=>!ro||rechte.includes(RECHT[c]);
let ro=true,as=null,db=null,ready=false,note='',ui={mt:'info',mf:'next',pf:'Alle',ps:'pos',cal:today().slice(0,7),tt:'tab'};
const cfg=()=>({team:'',season:'2026/27',yellow:5,goalPts:null,goalRank:null,ded:0,fines:FINES,w:{},...S.settings.main,...(S.cash.cfg?.fines?{fines:S.cash.cfg.fines}:{})});
const all=c=>Object.values(S[c]),P=id=>S.players[id],byDate=(a,b)=>((a.date||'9999')+(a.time||'')).localeCompare((b.date||'9999')+(b.time||''));
const squad=()=>all('players').filter(p=>p.status!=='Abgang').sort((a,b)=>POS.indexOf(a.pos)-POS.indexOf(b.pos)||(a.nr??99)-(b.nr??99)||a.name.localeCompare(b.name));
/* ---------- Speichern ---------- */
let chain=Promise.resolve();const pend={};
function put(c,id,o){if(!darf(c)){toast('Dafür hast du kein Recht. Frag deinen Trainer.');return false}if(!ready){toast('Bitte kurz warten, die Daten laden noch.');return false}
  const path=c+'/'+id;if(o){o={...o,id};S[c][id]=o}else delete S[c][id];
  if(pend[path]){pend[path].o=o}else{const j=pend[path]={o};chain=chain.then(()=>flush(path,j))}
  render();return true}
async function flush(path,j){for(let t=0;t<3;t++){const o=j.o;try{const r=db.doc(path);o?await r.set(JSON.parse(JSON.stringify(o))):await r.delete();if(j.o!==o){t=-1;continue}delete pend[path];return}catch(e){if(e?.code!=='unavailable'&&e?.code!=='resource_exhausted'||t===2){delete pend[path];toast(e?.code==='quota_exceeded'?'Der Speicher ist voll. Die Änderung wurde nicht gesichert.':'Nicht gespeichert. Bitte Verbindung prüfen und noch einmal versuchen.');return}await new Promise(r=>setTimeout(r,800*(t+1)+Math.random()*400))}}}
function del(c,id,msg){const o=S[c][id];if(put(c,id,null))toast(msg||'Gelöscht',()=>put(c,id,o))}
let tt;function toast(m,undo){const t=$('#toast');t.innerHTML=`<span>${h(m)}</span>`;if(undo){const b=document.createElement('button');b.textContent='Rückgängig';b.onclick=()=>{undo();t.hidden=true};t.append(b)}t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,undo?8000:4500);if($('#dlg').open)$('#dlg').append(t);else document.body.append(t)}
/* ---------- Rechnen ---------- */
const done=m=>m.gf!=null&&m.ga!=null,res=m=>!done(m)?'':m.gf>m.ga?'S':m.gf===m.ga?'U':'N',RC={S:'win',U:'draw',N:'loss'};
const liga=()=>all('matches').filter(m=>m.comp==='Liga'&&done(m)).sort(byDate);
/* Alle Ligaspiele einer Mannschaft aus ihrer Sicht, das neueste zuletzt */
function games(id){const l=[];liga().forEach(m=>{if(id==='me')l.push({date:m.date,round:m.round,o:m.team,home:m.ha!=='A',gf:m.gf,ga:m.ga});else if(m.team===id)l.push({date:m.date,round:m.round,o:'me',home:m.ha==='A',gf:m.ga,ga:m.gf})});
  if(id!=='me')all('league').forEach(x=>{if(!done(x))return;if(x.h===id)l.push({date:x.date,round:x.round,o:x.a,home:true,gf:x.gf,ga:x.ga});else if(x.a===id)l.push({date:x.date,round:x.round,o:x.h,home:false,gf:x.ga,ga:x.gf})});
  return l.sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999')||(a.round||0)-(b.round||0))}
const tn=id=>id==='me'?cfg().team||'Meine Mannschaft':S.teams[id]?.name||'?',WORT={S:'Sieg',U:'Unentschieden',N:'Niederlage'};
const dots=id=>{const g=games(id).slice(-5);return `<span class="dots" role="img" aria-label="Letzte Spiele, neuestes zuletzt: ${g.map(x=>WORT[res(x)]).join(', ')||'keine'}">${g.map(x=>`<i class="d${res(x)}"></i>`).join('')}</span>`};
const gameRow=g=>`<div><i class="dot d${res(g)}" aria-hidden="true"></i><span class="g">${g.home?'gegen':'bei'} <b>${h(tn(g.o))}</b><br><span class="mut sm">${g.date?fd(g.date):''}${g.round?`${g.date?' · ':''}${h(g.round)}. Spieltag`:''}</span></span><span class="num ${RC[res(g)]}" style="font-size:25px" aria-label="${WORT[res(g)]} ${g.gf} zu ${g.ga}">${g.gf}:${g.ga}</span></div>`;
function table(){const t={me:{id:'me',name:cfg().team||'Meine Mannschaft',ded:cfg().ded}};all('teams').forEach(x=>t[x.id]={id:x.id,name:x.name,ded:x.ded});
  Object.values(t).forEach(x=>{const o=S.teams[x.id]?.base||{},g=k=>+o[k]||0;Object.assign(x,{sp:g('s')+g('u')+g('n'),s:g('s'),u:g('u'),n:g('n'),gf:g('gf'),ga:g('ga')})});
  const add=(a,b,x,y)=>{if(!t[a]||!t[b])return;for(const [k,f,g] of [[a,x,y],[b,y,x]]){const r=t[k];r.sp++;r.gf+=f;r.ga+=g;f>g?r.s++:f===g?r.u++:r.n++}};
  liga().forEach(m=>add('me',m.team,m.gf,m.ga));all('league').forEach(l=>done(l)&&add(l.h,l.a,l.gf,l.ga));
  return Object.values(t).map(x=>({...x,p:x.s*3+x.u-(x.ded||0)})).sort((a,b)=>b.p-a.p||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf||a.name.localeCompare(b.name))}
function stats(id,comp){const r={sp:0,s:0,min:0,g:0,a:0,y:0,yr:0,r:0,n:null},ns=[];all('matches').forEach(m=>{const x=m.apps?.[id];if(!x||comp&&m.comp!==comp)return;if(x.st!=='B'&&x.st!=='T'){r.sp++;if(x.st==='S')r.s++}for(const k of ['min','g','a','y','yr','r'])r[k]+=+x[k]||0;if(x.n)ns.push(+x.n)});r.n=avg(ns);
  let A=0,T=0;all('trainings').forEach(t=>{const v=t.att?.[id];if(v==='A'){A++;T++}else if(v==='E'||v==='U')T++});r.q=T?A/T:null;return r}
const grp=v=>[0,1,2,3].map(i=>avg(v.slice(i*3,i*3+3).filter(x=>x!=null)));
function total(r){const g=grp(r.v),w=cfg().w[P(r.pid)?.pos]||[25,25,25,25];let a=0,b=0;g.forEach((x,i)=>{if(x!=null){a+=x*w[i];b+=+w[i]}});return b?a/b:null}
const ratings=id=>all('ratings').filter(r=>r.pid===id).sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id)),last=id=>ratings(id).at(-1),score=id=>{const r=last(id);return r?total(r):null};
const yel=id=>stats(id,'Liga').y,warnY=id=>{const l=cfg().yellow,y=yel(id);return !l||!y?'':y%l===0?'Gelbsperre prüfen':y%l===l-1?'Nächste Gelbe bringt Sperre':''};
const teamName=m=>S.teams[m.team]?.name||m.opp||'Gegner offen';
const open=id=>sum(offene().filter(x=>x.pid===id).map(x=>x.a));
const bday=p=>{if(!/^\d{4}-\d\d-\d\d$/.test(p.born||''))return null;const b=D(p.born),n=D(today());let x=new Date(n.getFullYear(),b.getMonth(),b.getDate());if(x<n)x=new Date(n.getFullYear()+1,b.getMonth(),b.getDate());return{d:Math.round((x-n)/864e5),age:x.getFullYear()-b.getFullYear()}};
const monday=s=>{const d=D(s);d.setDate(d.getDate()-(d.getDay()+6)%7);return iso(d)};
/* ---------- Bausteine ---------- */
const I={news:'M4 10v4h3l9 5V5l-9 5zM19 9c1.500 1.500 1.500 4.500 0 6M8 14l1 6h3l-1-4',rollen:'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-5 3-7 7-7s7 2 7 7M16 4a4 4 0 0 1 0 7M18 14c3 1 4 3 4 7',vorbereitung:'M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4M15.500 8.500h.01',design:'M12 3a9 9 0 1 0 0 18c2 0 2-2 1-3s0-3 2-3h3a3 3 0 0 0 3-3c0-5-4-9-9-9zM7.500 11h.01M11 7.500h.01M15.500 8.500h.01',start:'M3 11l9-8 9 8v10h-6v-6H9v6H3z',spiele:'M4 5h16v14H4zM12 5v14M4 9h3v6H4M20 9h-3v6h3',kader:'M8 3L3 6l2 5 2-1v11h10V10l2 1 2-5-5-3c-1 2-7 2-8 0z',training:'M9 4h6v3H9zM15 5h4v16H5V5h4M8.500 14l2.500 2.500 4.500-5',tabelle:'M4 20V10h5v10M9 20V4h6v16M15 20v-7h5v7z',kalender:'M4 6h16v15H4zM4 11h16M8 3v5M16 3v5',kasse:'M3 7h18v13H3zM3 7l12-4v4M16 13h2',mehr:'M5 12h.01M12 12h.01M19 12h.01',einstellungen:'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4'};
const NAV=[['start','Start'],['news','News',1],['spiele','Spiele'],['kader','Kader'],['training','Training'],['tabelle','Tabelle',1],['kalender','Kalender',1],['vorbereitung','Vorbereitung',1],['kasse','Kasse',1],['rollen','Rollen',1],['design','Design',1],['einstellungen','Einstellungen',1]];
const ic=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"${k==='mehr'?' style="stroke-width:4"':''}><path d="${I[k]}"/></svg>`;
const b=(a,t,c='',x='')=>`<button class="btn ${c}" data-a="${a}" ${x}>${t}</button>`;
const head=(t,r='')=>`<div class="head"><h1>${t}</h1><div>${r}</div></div>`;
const empty=(t,p,r='')=>`<div class="empty"><h2>${t}</h2><p>${p}</p>${r}</div>`;
const seg=(k,o)=>`<div class="seg">${o.map(([v,l])=>`<button data-a="ui" data-k="${k}" data-v="${v}" aria-pressed="${ui[k]===v}">${l}</button>`).join('')}</div>`;
const shirt=p=>`<span class="shirt" aria-hidden="true">${h(p.nr??'')}</span>`;
const stTag=p=>p.status&&p.status!=='Fit'?`<span class="tag ${p.status==='Urlaub'?'draw':'loss'}">${h(p.status)}</span>`:'';
const KIND={liga:['Liga','Liga'],nach:['Nachholspiel','Nachholspiele'],aus:['Ausgefallen','Ausgefallen'],offen:['Noch nicht angesetzt','Noch nicht angesetzt'],pokal:['Pokal','Pokal'],test:['Testspiel','Testspiele'],turnier:['Turnier','Turniere']};
const kind=m=>m.flag==='aus'&&!done(m)?'aus':!m.date&&!done(m)?'offen':m.flag==='nach'?'nach':{Liga:'liga',Pokal:'pokal',Turnier:'turnier'}[m.comp]||'test';
const isK=(m,k)=>kind(m)===k||k==='offen'&&kind(m)==='aus'&&!m.date;
const kTag=m=>Object.keys(KIND).filter(k=>isK(m,k)).map(k=>`<span class="kt k-${k}">${KIND[k][0]}</span>`).join(' '),sd=s=>fd(s,{day:'2-digit',month:'2-digit',year:'numeric'});
const matchRow=m=>`<button class="hov mr k-${kind(m)}" data-a="go" data-v="spiel-${h(m.id)}"><span class="g"><b>${m.ha==='A'?'bei ':''}${h(teamName(m))}</b><br><span class="mut sm">${kind(m)==='aus'?(m.orig?'War am '+sd(m.orig)+', ':'')+'neuer Termin offen':!m.date?h(m.comp):fd(m.date)+(m.time?', '+h(m.time)+' Uhr':'')}${m.round?` · ${h(m.round)}. Spieltag`:''}${kind(m)==='nach'&&m.orig?`<br>Ursprünglich am ${sd(m.orig)}`:''}</span><br>${kTag(m)}</span>${done(m)?`<span class="num ${RC[res(m)]}" style="font-size:27px">${m.gf}:${m.ga}</span>`:see('antworten')?`<span class="mut sm">${ja(m.id)} Zusagen</span>`:''}</button>`;
/* ---------- Ansichten ---------- */
