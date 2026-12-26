{
// Site settings live in config.js (admin email, notification topic). See README.md.
const CFG=Object.assign({adminEmail:'',notifyTopic:'',formspreeId:'',replyHours:24},window.PB_CONFIG||{});
const ADMIN_EMAIL=CFG.adminEmail||'';
// ───────── data ─────────
const TOPICS=[
 {id:'t102',name:'Novelty and prior art (§102)',mpep:'MPEP 2120–2159, 706.02',v:['01-novelty-and-prior-art-102','set2-01-novelty-and-prior-art-102']},
 {id:'t103',name:'Obviousness (§103)',mpep:'MPEP 2141–2145',v:['02-obviousness-103','set2-02-obviousness-103']},
 {id:'t112',name:'Claims and §112',mpep:'MPEP 2161–2185',v:['03-claims-and-112','set2-03-claims-and-112']},
 {id:'filing',name:'Filing requirements and fees',mpep:'MPEP 500s',v:['04-filing-requirements-and-fees','set2-04-filing-and-application-format']},
 {id:'spec',name:'Specification and claim format',mpep:'MPEP 600s',v:['05-specification-and-claim-format']},
 {id:'priority',name:'Priority, benefit and PCT',mpep:'MPEP 200s, 1800s',v:['06-priority-benefit-and-pct','set2-05-priority-and-pct']},
 {id:'oa',name:'Office actions, deadlines and RCE',mpep:'MPEP 700s',v:['07-office-actions-and-rce','set2-06-office-actions-and-deadlines']},
 {id:'restrict',name:'Restriction and double patenting',mpep:'MPEP 800s',v:['08-restriction-and-double-patenting']},
 {id:'ids',name:'Duty of disclosure and IDS',mpep:'MPEP 2000s, 609',v:['09-duty-of-disclosure-and-ids','set2-07-duty-of-disclosure-and-ids']},
 {id:'appeals',name:'Appeals and petitions',mpep:'MPEP 1000s, 1200s',v:['10-appeals-and-petitions','set2-08-appeals-issue-and-maintenance']},
 {id:'issue',name:'Issue, patent term and maintenance fees',mpep:'MPEP 1300s, 2500s, 2700s',v:['11-issue-patent-term-and-maintenance-fees','set2-08-appeals-issue-and-maintenance']},
 {id:'reissue',name:'Reissue and certificates of correction',mpep:'MPEP 1400s',v:['reissue-and-certificates-of-correction','set2-09-reissue']},
 {id:'reexam',name:'Reexamination and interferences',mpep:'MPEP 2200s, 2300s',v:['12-reexamination-and-interferences','set2-10-reexamination']},
 {id:'ethics',name:'Practitioner ethics and representation',mpep:'37 CFR Part 11, MPEP 400s',v:['13-practitioner-ethics-and-representation','set2-11-practitioner-ethics']},
];
const TN=Object.fromEntries(TOPICS.map(t=>[t.id,t.name]));
const VTITLE={'set2-08-appeals-issue-and-maintenance':'Appeals, issue and maintenance','set2-04-filing-and-application-format':'Filing and application format','set2-06-office-actions-and-deadlines':'Office actions and deadlines'};
const VIDEOS=[];
TOPICS.forEach(t=>t.v.forEach(v=>{if(!VIDEOS.some(x=>x.id===v))VIDEOS.push({id:v,topic:t.id,part:v.startsWith('set2')?2:1,title:VTITLE[v]||t.name})}));
// Emphasis videos: short reviews of the exam patterns on the Exam patterns page
const EMPH=[['emphasis-01-obviousness','Obviousness patterns','t103',117],['emphasis-02-claims-112-eligibility','Claims, 112 and eligibility patterns','t112',102],['emphasis-03-aia-prior-art','AIA and prior art patterns','t102',138],['emphasis-04-pct-international','PCT and international patterns','priority',119],['emphasis-05-priority-continuations','Priority and continuing application patterns','priority',117],['emphasis-06-filing-papers','Oath, inventorship and assignment patterns','filing',129],['emphasis-07-final-rce-interviews','Final rejection, RCE and interview patterns','oa',97],['emphasis-08-appeals-new-grounds','Appeals and new ground of rejection patterns','appeals',89],['emphasis-09-reexamination','Reexamination patterns','reexam',78],['emphasis-10-trials-third-party','IPR, PGR and third-party submission patterns','reexam',101],['emphasis-11-fees-ids-special','Fees, IDS and special status patterns','issue',114]].map(([id,title,topic,len],i)=>({id,title,topic,len,n:i+1,part:'E'}));
EMPH.forEach(e=>VIDEOS.push(e));
const vPart=x=>x.part==='E'?'Emphasis video '+x.n:'Part '+x.part;
let PATTERNS=[];
const MON={'01':'January','04':'April','08':'August','10':'October','11':'November'};
const EXAMS=['1997-08','1998-08','1999-04','1999-11'].flatMap(ym=>['am','pm'].map(s=>{const [y,m]=ym.split('-');return {id:`${ym}-${s}`,label:`${MON[m]} ${y}, ${s==='am'?'morning':'afternoon'}`,ans:y==='1997'?'1997-08-answers':undefined}}));['2000','2001','2002','2003'].forEach(y=>['04','10'].forEach(m=>['am','pm'].forEach(s=>EXAMS.push({id:`${y}-${m}-${s}`,label:`${MON[m]} ${y}, ${s==='am'?'morning':'afternoon'}`}))));
const EXL=Object.fromEntries(EXAMS.map(e=>[e.id,e.label]));EXL.pred='Predicted question';EXL.adm='Added by the admin';let PRED=[];
let BANK=[],BYID={},RETIRED=[];

// ───────── helpers ─────────
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid8=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);
const fmtT=s=>{s=Math.max(0,Math.floor(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0')};
const fmtD=t=>new Date(t).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
function notify(msg,t='',undo){const el=document.createElement('div');el.className='n '+t;el.textContent=msg;if(undo){const b=document.createElement('button');b.textContent='Undo';b.onclick=()=>{undo();el.remove()};el.appendChild(b)}$('#notif').appendChild(el);setTimeout(()=>el.remove(),undo?7000:3500)}
const qLabel=q=>q.exam.startsWith('u:')?`${(S.d.uploads[q.exam.slice(2)]||{}).name||'Uploaded exam'}, Q${q.n}`:`${EXL[q.exam]}, ${q.nl||'Q'+q.n}`;

// ───────── storage: this browser first, account sync when available ─────────
const LK='pbsc.v1';
const KINDS=['notes','review','stats','uploads','topics','finals','prog','decks','projects','vids'];
const S={d:{notes:{},review:{},stats:{},uploads:{},topics:{},finals:{},prog:{},decks:{},projects:{},vids:{}},db:null,uid:null,synced:false,
 load(){try{const j=JSON.parse(localStorage.getItem(LK)||'null');if(j)Object.assign(this.d,j);KINDS.forEach(k=>{this.d[k]=this.d[k]||{}})}catch(e){}},
 soonT:{},pend:{},
 // for state that changes often (progress, place in a session): saved here at once, sent to the account a few seconds later
 flush(){if(!this.synced)return;for(const k of Object.keys(this.pend)){clearTimeout(this.soonT[k]);delete this.pend[k];const [kind,id]=k.split('|');try{this.col().doc(kind[0]+'_'+id).set({kind,item:this.d[kind][id]}).catch(syncFail)}catch(e){}}},
 putSoon(kind,id,obj){this.d[kind][id]=obj;this.saveLocal();if(!this.synced)return;const k=kind+'|'+id;this.pend[k]=1;clearTimeout(this.soonT[k]);
   this.soonT[k]=setTimeout(()=>{delete this.pend[k];this.col().doc(kind[0]+'_'+id).set({kind,item:this.d[kind][id]}).catch(syncFail)},3000)},
 saveLocal(){try{localStorage.setItem(LK,JSON.stringify(this.d))}catch(e){}},
 col(){return this.db.collection('data/users/'+this.uid)},
 async put(kind,id,obj){this.d[kind][id]=obj;this.saveLocal();refreshCounts();if(this.synced){try{await this.col().doc(kind[0]+'_'+id).set({kind,item:obj})}catch(e){syncFail(e)}}},
 async del(kind,id){delete this.d[kind][id];this.saveLocal();refreshCounts();if(this.synced){try{await this.col().doc(kind[0]+'_'+id).delete()}catch(e){syncFail(e)}}},
 statT:null,
 stat(qid,ok,pick,ms){const s=this.d.stats[qid]||{w:0,c:0};ok?s.c++:s.w++;s.ok=ok?1:0;s.p=pick;s.t=Date.now();if(ms>0){s.ms=Math.round(ms);s.tt=(s.tt||0)+Math.round(ms);s.tn=(s.tn||0)+1}this.d.stats[qid]=s;this.saveLocal();if(typeof logStudy==='function')logStudy(ms>0?Math.min(ms,900000):(pick?90000:0));if(typeof renderOverall==='function')renderOverall();if(typeof renderQMap==='function'&&curView==='practice')clearTimeout(window._qmT),window._qmT=setTimeout(renderQMap,300);
   if(this.synced){clearTimeout(this.statT);this.statT=setTimeout(()=>{this.col().doc('stats').set({kind:'stats',item:this.d.stats}).catch(syncFail);pubStats()},2500)}}
};
function syncFail(e){if(e&&e.code==='invalid_argument'){S.synced=false;$('#sync-st').textContent='This browser (your account is view-only here)'}}
S.load();
// every answer letter the USPTO accepted for a question (q.a plus any extra letters in q.aa)
function accL(q){return [...new Set(((q.a||'')+(q.aa||'')).replace(/[^A-E]/g,''))].sort()}
function okAns(q,k){return q.a==='*'||(!!k&&accL(q).includes(k))}
function ansTxt(q){const l=accL(q);return l.length>1?l.map(x=>'('+x+')').join(l.length>2?', ':' or ').replace(/, (\([A-E]\))$/,', or $1'):'('+q.a+')'}
const PG=()=>S.d.prog.main||(S.d.prog.main={});
function savePG(){S.putSoon('prog','main',PG())}
const CM=()=>S.d.prog.cards||(S.d.prog.cards={});
function saveCM(){S.putSoon('prog','cards',CM())}
let GEN=false;
// minutes studied each day, for the time-to-finish estimate
function logStudy(ms){if(!(ms>0))return;const g=PG(),d=new Date().toLocaleDateString('en-CA');g.days=g.days||{};g.days[d]=(g.days[d]||0)+Math.round(ms);
 const ks=Object.keys(g.days).sort();while(ks.length>90)delete g.days[ks.shift()];savePG()}
const VLEN={'emphasis-01-obviousness':117,'emphasis-02-claims-112-eligibility':102,'emphasis-03-aia-prior-art':138,'emphasis-04-pct-international':119,'emphasis-05-priority-continuations':117,'emphasis-06-filing-papers':129,'emphasis-07-final-rce-interviews':97,'emphasis-08-appeals-new-grounds':89,'emphasis-09-reexamination':78,'emphasis-10-trials-third-party':101,'emphasis-11-fees-ids-special':114,'01-novelty-and-prior-art-102':140,'02-obviousness-103':127,'03-claims-and-112':126,'04-filing-requirements-and-fees':132,'05-specification-and-claim-format':117,'06-priority-benefit-and-pct':138,'07-office-actions-and-rce':130,'08-restriction-and-double-patenting':125,'09-duty-of-disclosure-and-ids':142,'10-appeals-and-petitions':126,'11-issue-patent-term-and-maintenance-fees':143,'12-reexamination-and-interferences':135,'13-practitioner-ethics-and-representation':147,'reissue-and-certificates-of-correction':244,'set2-01-novelty-and-prior-art-102':125,'set2-02-obviousness-103':124,'set2-03-claims-and-112':123,'set2-04-filing-and-application-format':128,'set2-05-priority-and-pct':137,'set2-06-office-actions-and-deadlines':126,'set2-07-duty-of-disclosure-and-ids':141,'set2-08-appeals-issue-and-maintenance':120,'set2-09-reissue':123,'set2-10-reexamination':101,'set2-11-practitioner-ethics':94};

// progress saved in this browser and in the account are combined, never replaced: videos watched and study days are joined,
// and the newer unfinished set is kept. Returns null when the browser has nothing the account lacks.
function mergeProg(r,l){if(!l||typeof l!=='object')return null;const m={...r};let ch=false;
 for(const [k,v] of Object.entries(l)){const rv=r[k];
  if(rv===undefined||rv===null){m[k]=v;ch=true}
  else if(k==='watched'&&typeof v==='object'){const u={...rv,...v};if(Object.keys(u).length>Object.keys(rv).length){m[k]=u;ch=true}}
  else if(k==='days'&&typeof v==='object'){const u={...rv};for(const [d,ms] of Object.entries(v))if(!(u[d]>=ms)){u[d]=ms;ch=true}m[k]=u}
  else if(k==='sess'&&v&&(v.at||0)>(rv.at||0)){m[k]=v;ch=true}
  else if(k!=='sess'&&k!=='watched'&&k!=='days'&&typeof v==='object'&&v&&typeof rv==='object'&&!Array.isArray(v)){const u={...v,...rv};if(Object.keys(u).length>Object.keys(rv).length){m[k]=u;ch=true}}}
 return ch?m:null}
async function initSync(){
 if(!window.claude||!claude.use)return;
 claude.use('tts').then(t=>{NAR.t=t}).catch(()=>{});
 try{
  const [db,user]=await Promise.all([claude.use('db'),claude.use('user')]);
  U.user=user;
  if(user){try{U.owner=!!(await user.isOwner());U.admin=U.owner||!!(await user.canEdit())}catch(e){}
    if(U.admin){document.body.classList.add('is-admin');$('#nav-admin').hidden=false;$('#nav-stats').hidden=false;$('#nav-qedit').hidden=false;initAdmin(db);initStats(db)} }
  if(db)initQEdits(db);
  if(!db||!user)return;
  const id=await user.id(); if(!id)return;
  S.db=db;S.uid=id;U.id=id;initAsk();initNotifyCfg(db);initBilling(db);loadNews(db);initProfile();
  let first=true;const tm=setTimeout(()=>{if(first)$('#sync-st').textContent='This browser (account not reachable yet)'},10000);
  S.col().onSnapshot(async snap=>{
   if(snap.metadata.fromCache||S.firstBusy)return;
   const remote=Object.fromEntries(KINDS.map(k=>[k,{}]));
   snap.docs.forEach(d=>{const x=d.data();if(!x||!remote[x.kind])return;if(x.kind==='stats')remote.stats=x.item||{};else remote[x.kind][d.id.slice(2)]=x.item});
   if(first){first=false;S.firstBusy=true;let moved=0;clearTimeout(tm);S.synced=true;
     // first contact: copy anything saved only in this browser up to the account
     for(const k of KINDS.filter(k=>k!=='stats'))for(const [i,o] of Object.entries(S.d[k])){const m=k==='prog'&&remote[k][i]?mergeProg(remote[k][i],o):null;if(m===null&&remote[k][i])continue;remote[k][i]=m||o;if(k!=='prog')moved++;try{await S.col().doc(k[0]+'_'+i).set({kind:k,item:remote[k][i]})}catch(e){syncFail(e);S.firstBusy=false;return}}
     for(const [q,s] of Object.entries(S.d.stats)){const r=remote.stats[q];if(!r||(s.c||0)+(s.w||0)>(r.c||0)+(r.w||0)){remote.stats[q]=s;moved++}}
     if(Object.keys(remote.stats).length)S.col().doc('stats').set({kind:'stats',item:remote.stats}).catch(syncFail);
     $('#sync-st').textContent=window.PB_ACCOUNT?'Your account, on every device':'Your Claude account, on every device';setTimeout(pubStats,1500);S.firstBusy=false;if(moved)setTimeout(()=>notify('Your progress from this browser was added to your account.'),800)}
   for(const k of Object.keys(S.pend)){const [kind,id]=k.split('|');if(S.d[kind]&&S.d[kind][id])remote[kind][id]=S.d[kind][id]}
   S.d=remote;S.saveLocal();refreshCounts();applyMode(true);rerenderData();prepFromUrl(true);
  },e=>{clearTimeout(tm);$('#sync-st').textContent='Progress saved in this browser'});
 }catch(e){}
}
const U={user:null,id:null,owner:false,admin:false};let PJ_DEL=null,PAGES=[],PAGES_IN=false,HP_EDIT=null,HP_DEL=null;let BILL={on:true,price:30,cur:'usd',max:10,pbOn:true,pbPrice:30,pbFree:20,pbTrial:0,pbUp:200,pbUpMonths:6},SUB=null,BILL_OLD=false,SUBS_ALL={},PJ_PEND=null,PJ_LAST='';
const PAID_ST=['active','trialing','comp','past_due'];


// ───────── routing ─────────
const VIEWS=['myvids','home','preps','profile','qedit','patterns','flash','faq','stats','start','topics','videos','practice','exams','notes','review','upload','mpep','admin'];
let curView='start';
function route(){let v=(location.hash||(PREP_AT_LOAD&&!PREP_URL_DONE?'#start':'#home')).slice(1);if(!VIEWS.includes(v))v='home';curView=v;document.body.classList.toggle('at-home',['home','preps','profile'].includes(v));
 document.querySelectorAll('.view').forEach(x=>x.classList.toggle('active',x.id==='v-'+v));
 document.querySelectorAll('#nav a').forEach(a=>a.classList.toggle('active',a.dataset.v===v));document.querySelectorAll('#tabbar [data-tv]').forEach(a=>a.classList.toggle('active',a.dataset.tv===v));sideMenu(false);
 if(v==='qedit'){$('#qe-t').innerHTML='<option value="all">All topics</option>'+TOPICS.map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join('');renderQEdit()}if(v==='notes')renderNotes();if(v==='review')renderReview();if(v==='start')renderProgress();if(v==='upload')renderUploads();if(v==='preps')renderProj();if(v==='profile')renderProfile();if(v==='home')renderHome();if(v==='myvids')renderMyVids();if(v==='practice')updCount();if(v==='topics')renderTopics();if(v==='stats')renderStats();if(v==='flash')renderFlash();if(v==='patterns')renderPatterns();if(v==='start'){renderResume();renderPlans()}if(v==='practice'&&!P)renderResume();if(v==='faq'&&!$('#howto').src)loadInto($('#howto'),'how-to-use-this-site',$('#howto-st'),false);
 updAskCtx();if(typeof pbGate==='function')pbGate();window.scrollTo(0,0)}
addEventListener('hashchange',route);
// phone: the side menu opens as a sheet from the Menu button in the bottom bar
function sideMenu(open){const sd=$('#side'),b=$('#tb-menu');if(!sd||!b)return;sd.classList.toggle('open',!!open);b.setAttribute('aria-expanded',open?'true':'false')}
$('#tb-menu')&&$('#tb-menu').addEventListener('click',()=>sideMenu(!$('#side').classList.contains('open')));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#side')&&$('#side').classList.contains('open'))sideMenu(false)});
$('#side')&&$('#side').addEventListener('click',e=>{if(e.target.closest('nav a'))sideMenu(false)});
function go(v){if(location.hash==='#'+v)route();else location.hash=v}
function rerenderData(){if(typeof renderProj==='function'&&curView==='upload')renderProj();renderFinals();renderResume();renderOverall();if(curView==='flash')renderFlash();if(curView==='topics')renderTopics();if(curView==='notes')renderNotes();if(curView==='review')renderReview();if(curView==='start')renderProgress();if(curView==='upload')renderUploads();fillSources();fillTopicSel();}
// Each exam page keeps its own notes and Review later list: an item carries sc, the page it was made on
// ('pb' for patent bar prep, the exam prep's or exam page's id, or 'local' for an exam prep not saved yet).
function SC(){return GEN?(PG().proj||'local'):'pb'}
function scOf(x){if(!x)return 'pb';if(x.sc)return x.sc;const r=String((x.ref&&x.ref.id)||x.id||'');return /^u:/.test(r)?'gen?':'pb'}
function inSc(x){const s=scOf(x);return s==='gen?'?GEN:s===SC()}
function scNotes(){return Object.values(S.d.notes).filter(inSc)}
function scReview(){return Object.entries(S.d.review).filter(([i,x])=>inSc(x))}
function reScope(from,to){for(const k of ['notes','review'])for(const [i,x] of Object.entries(S.d[k]))if(x&&x.sc===from)S.put(k,i,{...x,sc:to})}
function refreshCounts(){$('#c-notes').textContent=scNotes().length;$('#c-review').textContent=scReview().length}

// ───────── progress ─────────
function renderProgress(){renderOverall();
 const st=S.d.stats,by={},AM=qMap();let tot=0,ok=0;
 for(const [qid,s] of Object.entries(st)){const q=AM[qid];if(!q||(GEN!==q.exam.startsWith('u:')))continue;const t=q.t||'other';by[t]=by[t]||{c:0,w:0};by[t].c+=s.c;by[t].w+=s.w;ok+=s.c;tot+=s.c+s.w}
 const tl=GEN?Object.keys(by).map(k=>({id:k,name:k})):TOPICS;
 const rows=tl.map(t=>({t,...(by[t.id]||{c:0,w:0})})).filter(r=>r.c+r.w).sort((a,b)=>a.c/(a.c+a.w)-b.c/(b.c+b.w));
 $('#prog-sum').textContent=tot?`${ok} of ${tot} answers right (${Math.round(ok/tot*100)}%). Weakest topics first.`:'Answer a few questions and your weakest topics show up here.';
 $('#prog').innerHTML=rows.slice(0,8).map(r=>{const p=Math.round(r.c/(r.c+r.w)*100);return `<div class="trow"><a href="#practice" data-topic="${esc(r.t.id)}">${esc(TN[r.t.id]||r.t.name)}</a><div class="bar"><i style="width:${p}%;background:${p>=70?'var(--green)':p>=50?'var(--amber)':'var(--red)'}"></i></div><span class="n">${p}%</span></div>`}).join('');
 const g=$('#prog-sum-g');if(g)g.innerHTML=esc($('#prog-sum').textContent)+$('#prog').innerHTML;
 renderFocus();renderQMapStart();
}
$('#prog-sum-g').addEventListener('click',e=>{const a=e.target.closest('[data-topic]');if(a){fillTopicSel();$('#p-topic').value=a.dataset.topic;updCount()}});
['#focus','#focus-g'].forEach(sel=>{const el=$(sel);if(el)el.addEventListener('click',e=>{const a=e.target.closest('[data-topic]');if(a){fillTopicSel();$('#p-topic').value=a.dataset.topic;updCount()}})});
$('#prog').addEventListener('click',e=>{const a=e.target.closest('[data-topic]');if(a){fillTopicSel();$('#p-topic').value=a.dataset.topic;updCount()}});

// ───────── videos ─────────
let curVid=null;
function renderPlaylist(){
 $('#plist').innerHTML=`<div class="vgroup emph-g">Emphasis videos: exam patterns</div>`+EMPH.map(x=>`<button class="vitem" data-v="${x.id}" data-t="${x.topic}"><span class="pill amber" style="margin-right:6px">Emphasis ${x.n}</span>${esc(x.title)}<small>${fmtT(x.len)} · the patterns that keep showing up on the exam</small></button>`).join('')+TOPICS.map(t=>`<div class="vgroup">${esc(t.name)}</div>`+t.v.map(v=>{const x=VIDEOS.find(y=>y.id===v);return `<button class="vitem" data-v="${v}" data-t="${t.id}">${x.part===1?'Part 1':'Part 2'}: ${esc(x.title)}<small>${x.part===1?'Questions from the 2002 to 2003 exams':'Questions from the 2000 to 2001 exams'}</small></button>`}).join('')).join('');
}
// Media is fetched and handed to the player as blob: URLs, which the viewer's frame always allows.
const MEDIA={};
// Paid files (questions, videos, PDFs) can live in private storage on your own site: backend.js then sets
// window.PB_CONTENT, which hands out short-lived links only to paying students and the admin.
async function srcUrl(path){const C=window.PB_CONTENT;if(!C||!(await C.isPrivate(path)))return path;return (await C.url(path))||path}
async function getJSON(path,js,g){const u=await srcUrl(path);const tries=u&&u!==path?[u,path]:[path];for(const t of tries){try{const r=await fetch(t);if(r.ok)return await r.json()}catch(e){}}try{await loadScript(js);return window[g]||null}catch(e){return null}}
let PREVIEW=null;
async function mediaUrl(path,type,onp){if(MEDIA[path])return MEDIA[path];
 const su=await srcUrl(path);if(!su)throw new Error('locked');const r=await fetch(su);if(!r.ok)throw new Error('HTTP '+r.status);
 const total=+r.headers.get('content-length')||0;let blob;
 if(r.body&&r.body.getReader){const rd=r.body.getReader(),parts=[];let got=0;for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;if(onp)onp(got,total)}blob=new Blob(parts,{type})}
 else blob=new Blob([await r.arrayBuffer()],{type});
 return MEDIA[path]=URL.createObjectURL(blob)}
async function loadInto(el,id,stEl,auto){const tok=Symbol();el._tok=tok;
 el.removeAttribute('src');el.innerHTML='';el.load();
 if(stEl)stEl.textContent='Loading video…';
 try{const v=await mediaUrl(`videos/${id}.mp4`,'video/mp4',(g,t)=>{if(stEl&&el._tok===tok)stEl.textContent=t?`Loading video… ${Math.round(g/t*100)}%`:`Loading video… ${(g/1048576).toFixed(1)} MB`});
  if(el._tok!==tok)return;el.onerror=()=>{if(el._tok===tok&&stEl)diagnose(id,stEl)};el.oncanplay=null;el.src=v;
  try{const c=await mediaUrl(`captions/${id}.txt`,'text/vtt');if(el._tok===tok){const tr=document.createElement('track');tr.kind='captions';tr.srclang='en';tr.label='English';tr.default=true;tr.src=c;el.appendChild(tr);setTimeout(()=>{if(el.textTracks[0])el.textTracks[0].mode='showing'},50)}}catch(e){}
  if(stEl)stEl.textContent='';if(auto)el.play().catch(()=>{});
 }catch(e){ // fallback: let the player load the file itself, trying the usual folder layouts in turn
  if(el._tok!==tok)return;
  const set2=id.startsWith('set2-')?['videos/set2-2000-2001/','set2-2000-2001/','patent-bar-videos/set2-2000-2001/']:[];
  const tries=['videos/',...set2,'','patent-bar-videos/','Videos/'].map(d=>d+id+'.mp4');let k=0;
  const next=()=>{if(el._tok!==tok)return;if(k>=tries.length){if(stEl)diagnose(id,stEl);return}el.src=tries[k++];if(auto)el.play().catch(()=>{})};
  el.onerror=next;el.oncanplay=()=>{if(stEl&&el._tok===tok)stEl.textContent=''};
  const tr=document.createElement('track');tr.kind='captions';tr.srclang='en';tr.label='English';tr.default=true;tr.src=`captions/${id}.txt`;el.appendChild(tr);
  if(stEl)stEl.textContent='Loading video…';next()}}
// Says why a video failed: missing file, a Git LFS pointer instead of the video, or a file the browser cannot play.
async function diagnose(id,stEl){const u=new URL('videos/'+id+'.mp4',location.href).href;let why='';
 try{const r=await fetch(u,{cache:'no-store'});const len=+r.headers.get('content-length')||0;const ct=r.headers.get('content-type')||'';
  if(!r.ok)why=`The server answered ${r.status}${r.status===404?' (no file at this address)':''}.`;
  else{const head=new Uint8Array(await r.clone().arrayBuffer()).slice(0,200);const txt=new TextDecoder().decode(head);
   if(txt.startsWith('version https://git-lfs'))why='The file in your repository is a Git LFS pointer, not the video. GitHub Pages cannot serve LFS files: upload the .mp4 again without LFS.';
   else why=`The file is there (${len?Math.round(len/1024)+' KB':'size unknown'}, type ${ct||'unknown'}) but this browser could not play it.`}}
 catch(e){why='The browser could not request the file ('+(e.message||e)+').'}
 stEl.innerHTML=`This video could not load from <a href="${esc(u)}" target="_blank" rel="noopener">${esc(u)}</a>. ${esc(why)}`}
function playVideo(id,topic,auto,fromQueue,start){const x=VIDEOS.find(v=>v.id===id);if(!x)return;if(!GEN&&!pbOk()&&VIDEOS[0]&&id!==VIDEOS[0].id){if(auto&&!fromQueue&&!start)pbPay('videos');else if(!auto)pbPay('videos');return}curVid={...x,topic:topic||x.topic};const el=$('#vid');
 el.onloadedmetadata=start>5?()=>{el.onloadedmetadata=null;try{el.currentTime=Math.min(start,(el.duration||start+1)-1)}catch(e){}}:null;
 loadInto(el,id,$('#v-load'),auto);
 if(fromQueue||auto){const g=PG();g.vid={id,topic:curVid.topic,t:start||0};savePG()}
 $('#v-title').textContent=`${vPart(x)}: ${x.title}`;
 $('#v-sub').textContent=`${TN[curVid.topic]} · ${TOPICS.find(t=>t.id===curVid.topic).mpep}`;
 document.querySelectorAll('.vitem').forEach(b=>b.classList.toggle('cur',b.dataset.v===id&&b.dataset.t===curVid.topic));
 if(!fromQueue&&typeof buildQueue==='function')buildQueue(id,curVid.topic);
 setTimeout(()=>{const n=vQueue&&vQueue[0];if(n&&$('#v-auto').checked)mediaUrl(`videos/${n.v}.mp4`,'video/mp4').catch(()=>{})},4000)}
$('#plist').addEventListener('click',e=>{const b=e.target.closest('.vitem');if(b)playVideo(b.dataset.v,b.dataset.t,true)});
$('#v-note').onclick=()=>{if(!curVid)return;const t=$('#vid').currentTime;openDrawer({k:'video',id:curVid.id,t,label:`Video: ${curVid.title} (${vPart(curVid)}) at ${fmtT(t)}`},`${curVid.title} at ${fmtT(t)}`)};
$('#v-flag').onclick=()=>{if(!curVid)return;flag({k:'video',id:curVid.id,label:`Video: ${curVid.title} (${vPart(curVid)})`})};
$('#v-prac').onclick=()=>{if(!curVid)return;$('#p-topic').value=curVid.topic;go('practice');updCount()};

// ───────── practice ─────────
function fillSources(){const sel=$('#p-src'),cur=sel.value;
 sel.innerHTML=(GEN?`<option value="all">${isPage(curProj())?"All exams on this page":"All my uploaded exams"}</option>`:`<option value="all">All questions (past exams and predicted)</option><option value="past">All past exams (1997 to 2003)</option><option value="y9799">Only the 1997 to 1999 exams (${BANK.filter(q=>q.exam<'2000').length})</option><option value="y0003">Only the 2000 to 2003 exams (${BANK.filter(q=>q.exam>='2000'&&q.exam<'2004').length})</option><option value="pred">Predicted questions for today's exam${PRED.length?' ('+PRED.length+')':''}</option>${BANK.some(q=>q.exam==='adm')?`<option value="adm">Added by the admin (${BANK.filter(q=>q.exam==='adm').length})</option>`:''}`+EXAMS.map(e=>`<option value="${e.id}">${e.label}</option>`).join(''))+Object.entries(S.d.uploads).filter(([i,u])=>upSide(u)).map(([i,u])=>`<option value="u:${i}">My upload: ${esc(u.name)}</option>`).join('');
 if([...sel.options].some(o=>o.value===cur))sel.value=cur;}
function upTopics(){const s=new Set();Object.values(S.d.uploads).filter(upSide).forEach(u=>(u.qs||[]).forEach(q=>{if(q.t)s.add(q.t)}));return [...s].sort()}
function fillTopicSel(){const sel=$('#p-topic'),cur=sel.value;sel.innerHTML=`<option value="all">All topics</option>`+(GEN?(upTopics().length?`<optgroup label="Topics in my uploads">`+upTopics().map(t=>`<option value="${esc(t)}">${esc(TN[t]||t)}</option>`).join('')+'</optgroup>':''):`<optgroup label="Exam topics">`+TOPICS.map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join('')+'</optgroup>')+(Object.keys(S.d.topics).length?`<optgroup label="My topics">`+Object.entries(S.d.topics).map(([i,t])=>`<option value="my:${i}">${esc(t.name)}</option>`).join('')+'</optgroup>':'');if([...sel.options].some(o=>o.value===cur))sel.value=cur}
fillTopicSel();
let QMAP=null,QMAPn=-1;
// ───────── what to focus on (from % correct) ─────────
const TIPS={
 t102:'Learn the AIA prior art categories in 102(a)(1) and (a)(2) and the one-year grace period exceptions in 102(b) (MPEP 2152 to 2154). For older applications, know pre-AIA 102(a) to (g).',
 t103:'Work through the Graham factors and the KSR rationales (MPEP 2141 to 2143), and how to answer an obviousness rejection with evidence such as unexpected results (MPEP 716, 2145).',
 t112:'Keep written description, enablement and definiteness apart (MPEP 2161 to 2174). Drill means-plus-function claims (2181) and dependent claim rules (608.01(n)).',
 filing:'Know what gets a filing date (MPEP 601.01(a)), what can be filed later with a surcharge, and the fee discounts: 60% for small entity, 80% for micro entity (MPEP 509).',
 spec:'Learn the parts of the specification and their order (MPEP 608.01), the drawing rules (608.02), and that an amendment cannot add new matter (2163.06).',
 priority:'Drill the deadlines: 12 months for foreign priority (6 for designs), 30 months for PCT national stage, and how to claim benefit under 37 CFR 1.55 and 1.78 (MPEP 211, 213, 1893).',
 oa:'Know the 3-month shortened period and extensions up to 6 months (MPEP 710, 711), when a final rejection is proper (706.07), and what you can file after final, including an RCE (706.07(h), 714.12).',
 restrict:'Know when a restriction is proper (MPEP 803), how election works (818), and the difference between statutory and nonstatutory double patenting and terminal disclaimers (804).',
 ids:'Learn the IDS time windows and what each needs under 37 CFR 1.97 (MPEP 609), and who owes the duty of candor under 37 CFR 1.56 (MPEP 2001).',
 appeals:'Learn the appeal steps and deadlines in 37 CFR 41.31 to 41.41 (MPEP 1204 to 1207) and which issues go by petition instead of appeal (MPEP 1002.02, 1201).',
 issue:'Know the 3-month issue fee period that cannot be extended (MPEP 1306), the maintenance fee windows at 3.5, 7.5 and 11.5 years with a 6-month grace period (2504 to 2506), and patent term adjustment basics (2730).',
 reissue:'Know the 2-year limit for broadening reissues, the error requirement and the recapture rule (MPEP 1412), and when a certificate of correction is enough instead (1480 to 1485).',
 reexam:'Know who can ask for ex parte reexamination, the substantial new question test (MPEP 2242), and the steps that follow (2245 to 2251). Interferences only matter for pre-AIA applications.',
 ethics:'Read the main 37 CFR Part 11 rules: conflicts of interest (11.107), confidentiality (11.106), client funds (11.115) and signatures (11.18).'};
function topicTip(id){return TIPS[id]||'Re-read the plain explanation on each question you missed in this topic, then practise it again with "Only ones I missed" ticked.'}
function lvl(p){return p<60?{k:'red',t:'Focus here'}:p<75?{k:'amber',t:'Keep practising'}:{k:'green',t:'Strong'}}
function focusData(){const st=S.d.stats,AM=qMap(),by={},law={pre:{c:0,w:0},cur:{c:0,w:0}};let ok=0,tot=0,tt=0,tn=0,missed=0;
 for(const [qid,s] of Object.entries(st)){const q=AM[qid];if(!q||q.law==='old'||(GEN!==q.exam.startsWith('u:')))continue;const t=q.t||'other';
  by[t]=by[t]||{c:0,w:0};by[t].c+=s.c;by[t].w+=s.w;ok+=s.c;tot+=s.c+s.w;if(s.tn){tt+=s.tt;tn+=s.tn}if(s.w>0)missed++;
  if(!GEN){const L=q.law==='pre'?law.pre:law.cur;L.c+=s.c;L.w+=s.w}}
 const tl=GEN?Object.keys(by).map(k=>({id:k,name:k})):TOPICS;
 const rows=tl.map(t=>{const b=by[t.id]||{c:0,w:0},n=b.c+b.w;return {id:t.id,name:TN[t.id]||t.name,n,p:n?Math.round(b.c/n*100):null}});
 return {rows,ok,tot,pct:tot?Math.round(ok/tot*100):0,avg:tn?tt/tn/1000:0,tn,law,missed}}
function focusTips(f){const tips=[];
 if(f.tot<20)tips.push(`Answer at least 20 questions (you have ${f.tot}) so the advice below rests on enough answers. A mixed set of 20 from "All topics" is a good start.`);
 if(f.tot){if(f.pct<70){const gap=Math.ceil((0.7*f.tot-f.ok)/0.3);tips.push(`You are at ${f.pct}% and the pass mark is 70%. Spend most of your time on the "Focus here" topics: watch the topic video, then practise that topic in Study mode and read the plain explanation on every miss.`+(gap>0&&f.tot>=20?` About ${gap} more right answers in a row would put you at 70%.`:''))}
  else tips.push(`You are at ${f.pct}%, above the 70% pass mark. Keep it there under exam conditions: take Timed sessions and the four final exams.`)}
 if(f.missed)tips.push(`You have missed ${f.missed} question${f.missed>1?'s':''} at least once. Tick "Only ones I missed" on Practice and redo them until they stick.`);
 if(f.tn>=5&&f.avg>TARGET)tips.push(`Your average is ${fmtT(f.avg)} a question, slower than the 3:36 exam pace. Read the last sentence of the question first, cross out choices you can rule out, and mark hard questions to come back to.`);
 else if(f.tn<5&&f.tot>=10)tips.push('Turn on "Time each question" so you can see whether your pace is ready for the real exam (about 3:36 a question).');
 if(!GEN){const P_=f.law.pre,C=f.law.cur,pn=P_.c+P_.w,cn=C.c+C.w;
  if(pn>=5&&cn>=5){const pp=Math.round(P_.c/pn*100),cp=Math.round(C.c/cn*100);
   if(pp+15<cp)tips.push(`You get ${pp}% of the pre-AIA questions right, against ${cp}% on current law. Review the pre-AIA §102 categories and the March 16, 2013 dividing line (MPEP 2159).`);
   else if(cp+10<pp)tips.push(`You do better on pre-AIA questions (${pp}%) than on current law (${cp}%). Read the "Updated for current law" notes after each answer, since the real exam tests today's rules.`)}}
 const un=f.rows.filter(r=>!r.n);if(!GEN&&un.length&&f.tot)tips.push(`Not tried yet: ${un.slice(0,4).map(r=>r.name).join('; ')}${un.length>4?` and ${un.length-4} more`:''}. Do 10 questions in each so nothing on the exam is new.`);
 return tips}
function renderFocus(){const el=$(GEN?'#focus-g':'#focus');if(!el)return;const f=focusData();
 const rs=f.rows.filter(r=>r.n>=3).sort((a,b)=>a.p-b.p);
 let h='';
 if(!rs.length)h+='<p class="small muted">Answer at least 3 questions in a topic and it shows up here with a rating and a tip.</p>';
 else h+='<div class="focus-list">'+rs.map(r=>{const L=lvl(r.p);return `<div class="frow"><div class="frow-h"><a href="#practice" data-topic="${esc(r.id)}">${esc(r.name)}</a><span class="pill ${L.k}">${L.t}</span><span class="fn">${r.p}% of ${r.n}</span></div>${L.k!=='green'?`<div class="small">${esc(topicTip(r.id))}</div>`:''}</div>`}).join('')+'</div>';
 const tips=focusTips(f);if(tips.length)h+=`<h4 style="margin:14px 0 6px">How to raise your score</h4><ul class="tips">${tips.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`;
 el.innerHTML=h}
function examFocus(rows){const by={};rows.forEach(x=>{if(!x.has)return;const t=x.q.t||'other';by[t]=by[t]||{c:0,n:0};by[t].n++;if(x.r)by[t].c++});
 const rs=Object.entries(by).map(([id,b])=>({id,name:TN[id]||id,n:b.n,p:Math.round(b.c/b.n*100)})).filter(r=>r.p<75).sort((a,b)=>a.p-b.p||b.n-a.n).slice(0,3);
 if(!rs.length)return '<p class="small">No weak topics in this set: every topic was at 75% or better. Move on to a timed final exam.</p>';
 return '<div class="focus-list">'+rs.map(r=>`<div class="frow"><div class="frow-h"><b>${esc(r.name)}</b><span class="pill ${lvl(r.p).k}">${r.p}% (${Math.round(r.p*r.n/100)} of ${r.n})</span></div><div class="small">${esc(topicTip(r.id))}</div></div>`).join('')+'</div>'}
function qMap(){const n=BANK.length+Object.values(S.d.uploads).reduce((a,u)=>a+(u.qs||[]).length,0)+Object.keys(S.d.uploads).join().length+(GEN?.5:0);if(!QMAP||QMAPn!==n){QMAP=Object.fromEntries(RETIRED.concat(allQs()).map(q=>[q.id,q]));BANK.concat(RETIRED).forEach(q=>(q.dups||[]).forEach(d=>{if(!QMAP[d])QMAP[d]=q}));QMAPn=n}return QMAP}
function upSide(u){return !!u&&(u.gen!==false)===GEN} // uploads made inside an exam prep never show on patent bar prep, and the other way round
function allQs(){const up=[];for(const [i,u] of Object.entries(S.d.uploads))if(upSide(u))(u.qs||[]).forEach(q=>up.push({...q,id:`u:${i}:${q.n}`,exam:'u:'+i}));return BANK.concat(up)}
function getPool(){const t=$('#p-topic').value,src=$('#p-src').value,mi=$('#p-missed').checked,fl=$('#p-flag').checked;
 const my=t.startsWith('my:')?new Set((S.d.topics[t.slice(3)]||{}).qids||[]):null;
 return allQs().filter(q=>(my?true:(src==='all'?GEN===q.exam.startsWith('u:'):src==='past'?!GEN&&!q.exam.startsWith('u:')&&q.exam!=='pred':src==='y9799'?!GEN&&q.exam<'2000':src==='y0003'?!GEN&&q.exam>='2000'&&q.exam<'2004':q.exam===src))&&(t==='all'||(my?my.has(q.id):q.t===t))&&(!mi||(S.d.stats[q.id]||{}).w>0)&&(!fl||S.d.review['q_'+q.id]))}
function updCount(){const n=getPool().length;$('#p-count').textContent=n+' question'+(n===1?'':'s');renderQMap()}
function qStatus(q){const st=S.d.stats;let s=null;[q.id,...(q.dups||[])].forEach(id=>{const x=st[id];if(x&&(!s||(x.t||0)>(s.t||0)))s=x});
 if(!s)return 'new';if('ok' in s)return s.ok?'ok':'bad';if(q.a==='*')return 'ok';if(q.a&&s.p&&s.p!=='self')return okAns(q,s.p)?'ok':'bad';return s.w>s.c?'bad':'ok'}
const QSN={ok:'right',bad:'missed',new:'not tried'};
function mapBar(qs,attr){const c={ok:0,bad:0,new:0};qs.forEach(q=>c[qStatus(q)]++);const n=qs.length||1;
 return `<div class="mapbar">${['ok','bad','new'].map(k=>c[k]?`<button class="mb ${k}" style="flex:${c[k]}" ${attr}="${k}" title="${c[k]} ${QSN[k]}: click to practise them">${c[k]/n>.06?`${c[k]} ${QSN[k]}`:''}</button>`:'').join('')}</div>
 <div class="maplegend small"><span><i class="ok"></i>${c.ok} right (${Math.round(c.ok/n*100)}%)</span><span><i class="bad"></i>${c.bad} missed</span><span><i class="new"></i>${c.new} not tried</span></div>`}
let QMV=[];
function renderQMap(){const el=$('#qmap');if(!el)return;const pool=getPool();
 const qs=GEN?pool:TOPICS.flatMap(t=>pool.filter(q=>q.t===t.id)).concat(pool.filter(q=>!TN[q.t]));QMV=qs;
 if(!qs.length){el.innerHTML='<p class="small muted">No questions match the filters above.</p>';return}
 let h=mapBar(qs,'data-mst');let last=null;
 h+=`<details class="mapgrid-d" ${localStorage.getItem('pbsc.mapopen')==='0'?'':'open'}><summary>Every question, one square each. Click a square to open that question.</summary><div class="mapgrid">`;
 qs.forEach((q,i)=>{if(!GEN&&q.t!==last){last=q.t;h+=`<div class="mg-h">${esc(TN[q.t]||q.t||'Other')}</div>`}const st=qStatus(q);h+=`<button class="sq ${st}" data-mq="${i}" title="${esc(qLabel(q))}: ${QSN[st]}" aria-label="${esc(qLabel(q))}, ${QSN[st]}"></button>`});
 el.innerHTML=h+'</div></details>'}
function openFromMap(st,i){const qs=QMV.filter(q=>qStatus(q)===st);const at=i==null?0:Math.max(0,qs.indexOf(QMV[i]));if(!qs.length)return;
 startPractice(qs,'study');P.i=at;renderQ();notify(`${qs.length} ${QSN[st]} question${qs.length>1?'s':''}. Use the bar at the top of each question to jump between them.`);$('#p-area').scrollIntoView({behavior:'smooth'})}
$('#qmap').addEventListener('click',e=>{const m=e.target.closest('[data-mst]'),q=e.target.closest('[data-mq]');
 if(m)openFromMap(m.dataset.mst);if(q){const i=+q.dataset.mq;openFromMap(qStatus(QMV[i]),i)}});
$('#qmap').addEventListener('toggle',e=>{if(e.target.matches('.mapgrid-d'))localStorage.setItem('pbsc.mapopen',e.target.open?'1':'0')},true);
function renderQMapStart(){const el=$(GEN?'#qmap-sg':'#qmap-s');if(!el||!BANK.length)return;const qs=allQs().filter(q=>GEN===q.exam.startsWith('u:'));el.innerHTML=qs.length?mapBar(qs,'data-sst'):''}
['#qmap-s','#qmap-sg'].forEach(sel=>{const el=$(sel);if(el)el.addEventListener('click',e=>{const m=e.target.closest('[data-sst]');if(!m)return;go('practice');setTimeout(()=>{$('#p-topic').value='all';$('#p-src').value='all';$('#p-missed').checked=false;$('#p-flag').checked=false;updCount();openFromMap(m.dataset.sst)},60)})});
['#p-topic','#p-src','#p-missed','#p-flag'].forEach(s=>$(s).addEventListener('change',updCount));
let P=null,timerI=null;
function order(pool,how){
 if(how==='seq')return pool.slice().sort((a,b)=>a.exam.localeCompare(b.exam)||a.n-b.n);
 if(how==='rand'){const a=pool.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
 // smart: weighted shuffle, missed and unseen first
 return pool.map(q=>{const s=S.d.stats[q.id];const w=s?(1+s.w*2)/(1+s.c):1.5;return {q,k:Math.pow(Math.random(),1/w)}}).sort((a,b)=>b.k-a.k).map(x=>x.q)}
const TARGET=216; // seconds a question on the real exam: 6 hours for 100 questions
function clockMs(){return P.acc+(P.run?Date.now()-P.run:0)}
function qMs(id){return (P.qt[id]||0)+(P.run&&P.cq===id?Date.now()-P.run:0)}
function clockStop(){if(P.run){const d=Date.now()-P.run;P.acc+=d;if(P.cq)P.qt[P.cq]=(P.qt[P.cq]||0)+d;P.run=0}}
function clockGo(id){clockStop();P.cq=id;if(!P.paused&&!P.done)P.run=Date.now()}
function startPractice(qs,mode,final,shuf){
 clearInterval(timerI);if(shuf===undefined){const sb=$('#p-shuf');shuf=!!(sb&&sb.checked)}
 if(!qs.length){$('#p-area').innerHTML='<div class="empty card" style="margin-top:16px">No questions match. Loosen the filters above.</div>';return}
 if(mode==='exam'&&!final)qs=qs.slice(0,50);
 P={qs,i:0,mode,final:final||0,ans:{},fl:{},qt:{},acc:0,run:0,cq:null,paused:false,limit:qs.length*TARGET,done:false,timed:mode==='exam'||$('#p-qtimer').checked,locked:{},shuf:!!shuf,ord:{}};
 timerI=setInterval(tick,1000);
 renderQ();}
$('#p-start').onclick=()=>startPractice(order(getPool(),$('#p-order').value),$('#p-mode').value);
// Quick start buttons: one press starts a sensible set
document.addEventListener('click',e=>{const b=e.target.closest('[data-quick]');if(!b)return;const k=b.dataset.quick;
 const side=allQs().filter(q=>GEN===String(q.exam).startsWith('u:'));
 if(!side.length){notify(GEN?'Upload an exam first, then practise it here.':'The questions are still loading. Try again in a moment.','warn');return}
 let qs,mode='study';
 if(k==='missed'){qs=side.filter(q=>qStatus(q)==='bad');if(!qs.length){notify('No missed questions yet. Nice work. Try 20 mixed questions instead.');return}qs=order(qs,'rand')}
 else if(k==='timed'){qs=order(side,'smart').slice(0,50);mode='exam'}
 else qs=order(side,'smart').slice(0,20);
 startPractice(qs,mode);const a=$('#p-area');a&&a.scrollIntoView({behavior:'smooth',block:'start'})});
function tick(){if(!P||P.done){clearInterval(timerI);return}
 const q=P.qs[P.i];const el=$('#p-timer');if(el)el.textContent=fmtT(P.limit-clockMs()/1000);
 const qe=$('#q-clock');if(qe&&q){const sec=qMs(q.id)/1000;qe.textContent=fmtT(sec);qe.parentElement.classList.toggle('over',sec>TARGET)}
 if(P.mode==='exam'&&P.limit-clockMs()/1000<=0)finishExam()}
function timerBar(q){if(!P.timed)return '';const sec=qMs(q.id)/1000;
 return `<div class="qtimer ${sec>TARGET?'over':''}"><span>This question <b id="q-clock">${fmtT(sec)}</b> <span class="muted">· aim for ${fmtT(TARGET)} or less</span></span><button class="btn btn-sm ${P.paused?'btn-green':'btn-ghost'}" id="q-pause">${P.paused?'Resume timer':'Pause timer'}</button>${P.paused?'<span class="small" style="color:var(--amber);font-weight:600">Paused. Take your time to think.</span>':''}</div>`}
const LAWN={pre:'Pre-AIA rule. Still tested for applications filed before March 16, 2013.',upd:"Today's law",old:'Retired rule. Not tested any more.'};
function lawPill(q){return (q.site?'<span class="pill amber lawp" title="The 1997 answer key has no answer for this question, so Claim to Pass wrote this answer from the current MPEP">Answer written by Claim to Pass</span>':'')+(q.pred?'<span class="pill green lawp" title="A new question written for today\'s exam, based on the exam patterns">Predicted</span>':'')+(q.law==='pre'?'<span class="pill amber lawp" title="Tests the pre-AIA rule, which still applies to older applications">Pre-AIA</span>':q.law==='upd'?'<span class="pill lawp" title="The question was updated for current law">Updated for current law</span>':q.law==='old'?'<span class="pill red lawp">Retired rule</span>':'')}
function explain(q){let h='';
 if(q.e)h+=`<div class="ex-sec"><div class="ex-h">In plain words</div>${esc(q.e)}</div>`;
 if(q.nw)h+=`<div class="ex-sec ex-law ${q.law||''}"><div class="ex-h">${esc(LAWN[q.law]||"Today's law")}</div>${esc(q.nw)}</div>`;
 if(q.m)h+=`<div class="ex-mpep"><b>Where in the MPEP:</b> ${esc(q.m)} <a href="https://www.uspto.gov/web/offices/pac/mpep/index.html" target="_blank" rel="noopener">Open the MPEP</a></div>`;
 if(q.x&&!q.pred)h+=q.e?`<details class="ex-off"><summary>Official USPTO model answer</summary><div>${esc(q.x)}</div></details>`:`<div class="ex-sec">${esc(q.x)}</div>`;
 if(accL(q).length>1)h+=`<div class="small muted" style="margin-top:6px">The USPTO accepted ${esc(ansTxt(q))} on the original exam, so each of them is marked correct here.</div>`;
 return h||'<div class="ex-sec">No model answer was provided for this question.</div>'}
// answer choices in a shuffled order (letters stay the same, so explanations still match). A choice that names
// other choices ("Both (A) and (B)", "All of the above") stays at the end.
function chOrder(q){const ks=Object.keys(q.c);if(!P.shuf)return ks;P.ord=P.ord||{};const o=P.ord[q.id];if(o&&o.length===ks.length&&o.every(k=>q.c[k]!==undefined))return o;
 const ref=k=>/of the above|\(([A-E])\)|\b(both|neither)\b/i.test(q.c[k]);const mv=ks.filter(k=>!ref(k)),st=ks.filter(ref);
 for(let i=mv.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[mv[i],mv[j]]=[mv[j],mv[i]]}return P.ord[q.id]=mv.concat(st)}
// ───────── compare similar questions: close in wording and topic, but with a different answer ─────────
const STOPW=new Set('a an and are as at be been but by can could did do does for from had has have he her his if in into is it its may might must no not of on or other our shall she should such than that the their them then there these they this those to under upon was were what when where which while who will with would you your following true false correct incorrect statement statements question best answer which'.split(' '));
let SIMX=null;
function simTok(s){return String(s||'').toLowerCase().replace(/[^a-z0-9§.]+/g,' ').split(' ').map(w=>w.replace(/\.+$/,'')).filter(w=>w.length>2&&!STOPW.has(w))}
function simVec(ws,idf){const tf={};ws.forEach(w=>tf[w]=(tf[w]||0)+1);let n=0;const v={};for(const [w,c] of Object.entries(tf)){const x=(1+Math.log(c))*(idf[w]||0);if(x>0){v[w]=x;n+=x*x}}n=Math.sqrt(n)||1;for(const w in v)v[w]/=n;return v}
function simCos(a,b){let s=0;const [x,y]=Object.keys(a).length<Object.keys(b).length?[a,b]:[b,a];for(const w in x)if(y[w])s+=x[w]*y[w];return s}
function simCites(m){const out=new Set();String(m||'').split(/;/).forEach(c=>{c=c.trim().replace(/\s+/g,' ');if(!c)return;const k=c.replace(/^(MPEP|35 U\.S\.C\.|37 CFR|37 C\.F\.R\.)\s*§?\s*/i,(x)=>x.toUpperCase().replace(/[\s.§]/g,'')+' ');out.add(k);const base=k.replace(/\(.*$/,'').replace(/^(MPEP )(\d+)\.\d+$/,'$1$2');if(base!==k)out.add(base);const mm=/^MPEP (\d+)/.exec(k);if(mm&&mm[1].length===4)out.add('MPEP '+mm[1].slice(0,3)+'x')});return out}
function simBuild(){const qs=BANK.filter(q=>q.c&&q.a&&q.a!=='*'&&q.c[q.a]);const df={};
 const docOf=q=>{const t=simTok(q.q+' '+Object.values(q.c).join(' '));const bi=[];for(let i=1;i<t.length;i++)bi.push(t[i-1]+'_'+t[i]);return t.concat(bi)};
 const toks=qs.map(q=>{const t=docOf(q);new Set(t).forEach(w=>df[w]=(df[w]||0)+1);return t});
 const N=qs.length,idf={};for(const [w,c] of Object.entries(df))idf[w]=c>=N*0.4||c<2?0:Math.log(N/c);
 const atk=qs.map(q=>simTok(q.c[q.a]));const adf={};atk.forEach(t=>new Set(t).forEach(w=>adf[w]=(adf[w]||0)+1));const aidf={};for(const [w,c] of Object.entries(adf))aidf[w]=Math.log(N/c);
 SIMX={qs,idf,vec:new Map(qs.map((q,i)=>[q.id,simVec(toks[i],idf)])),avec:new Map(qs.map((q,i)=>[q.id,simVec(atk[i],aidf)])),cite:new Map(qs.map(q=>[q.id,simCites(q.m)]))}}
function similarQs(q,k=4){if(!SIMX||SIMX.n!==BANK.length){simBuild();SIMX.n=BANK.length}const v=SIMX.vec.get(q.id),av=SIMX.avec.get(q.id),ct=SIMX.cite.get(q.id)||new Set();if(!v)return [];
 const same=new Set([q.id,...(q.dups||[])]);
 const sc=SIMX.qs.filter(x=>!same.has(x.id)&&!(x.dups||[]).includes(q.id)&&!(q.f&&x.f===q.f)).map(x=>{const xc=SIMX.cite.get(x.id);let inter=0;ct.forEach(c=>{if(xc.has(c))inter++});const cs=ct.size&&xc.size?inter/Math.min(ct.size,xc.size):0;
   let s=0.6*simCos(v,SIMX.vec.get(x.id))+0.4*Math.min(1,cs);if(x.t===q.t)s+=0.05;const ad=av?simCos(av,SIMX.avec.get(x.id)):0;return {x,s,diff:ad<0.45}}).sort((a,b)=>b.s-a.s).filter((r,i)=>r.s>0.2||(i<3&&r.s>0.12)).slice(0,12);
 const d=sc.filter(r=>r.diff),o=sc.filter(r=>!r.diff);return d.slice(0,k).concat(d.length<k?o.slice(0,k-d.length):[])}
function simKeys(q,x){const a=SIMX.vec.get(q.id)||{},b=SIMX.vec.get(x.id)||{};const only=(p,r)=>Object.entries(p).filter(([w])=>!r[w]&&!w.includes('_')&&!/^[\d.§]+$/.test(w)).sort((m,n)=>n[1]-m[1]).slice(0,4).map(([w])=>w);return {here:only(a,b),there:only(b,a)}}
function renderCompare(q,keep){const el=$('#q-cmp');if(!el)return;if(!keep&&el.dataset.q===q.id&&!el.hidden){el.hidden=true;el.innerHTML='';el.dataset.q='';P.cmp=null;return}P.cmp=q.id;
 const rs=similarQs(q);el.dataset.q=q.id;el.hidden=false;
 if(!rs.length){el.innerHTML='<div class="cmp-h"><b>Similar questions</b></div><p class="small muted">No close match for this question yet.</p>';return}
 const study=P.mode==='study'&&P.ans[q.id]===undefined;
 el.innerHTML=`<div class="cmp-h"><b>Similar questions to compare</b><button class="btn btn-ghost btn-sm" id="cmp-x">Close</button></div><p class="small muted">These are worded like this one, but the answer comes out differently. Look for the fact or rule that changes the result.${study?' Their answers are shown, not this one\'s.':''}</p><div class="cmp-grid">`+rs.map(({x,diff})=>{const kd=simKeys(q,x);
  return `<div class="cmp-c"><div class="small muted">${esc(qLabel(x))} · ${esc(TN[x.t]||'')}${diff?' · <b style="color:var(--amber)">Different answer</b>':''}</div>
  ${x.f?`<details class="small"><summary>Facts</summary>${esc(x.f)}</details>`:''}<div class="cmp-q">${esc(x.q)}</div>
  <div class="cmp-a"><b>Answer (${esc(x.a)}):</b> ${esc(x.c[x.a])}</div>
  ${x.e?`<div class="small"><b>Why:</b> ${esc(x.e)}</div>`:''}${x.m?`<div class="small muted">Where in the MPEP: ${esc(x.m)}</div>`:''}
  ${kd.there.length?`<div class="small cmp-k"><b>Words in that question, not this one:</b> ${kd.there.map(esc).join(', ')}</div>`:''}
  <details class="small"><summary>All choices</summary>${Object.entries(x.c).map(([k,v])=>`<div${k===x.a?' style="font-weight:600;color:var(--green)"':''}>(${k}) ${esc(v)}</div>`).join('')}</details></div>`}).join('')+'</div>'}
function setSt(x){const a=P.ans[x.id];if(a===undefined)return '';if(P.mode==='exam'&&!P.done)return 'ans';if(a==='self-ok')return 'ok';if(a==='self-bad')return 'bad';if(!x.a||a==='reveal')return 'ans';return okAns(x,a)?'ok':'bad'}
function setBar(pc,nAns){const sts=P.qs.map(setSt),nOk=sts.filter(x=>x==='ok').length,nBad=sts.filter(x=>x==='bad').length;
 return `<div class="qprog"><div class="segbar" role="group" aria-label="Questions in this set">${P.qs.map((x,i)=>`<button class="seg ${sts[i]} ${i===P.i?'cur':''}" data-qi="${i}" title="Question ${i+1}: ${sts[i]==='ok'?'right':sts[i]==='bad'?'missed':sts[i]==='ans'?'answered':'not answered yet'}" aria-label="Go to question ${i+1}"></button>`).join('')}</div><span class="small muted" style="white-space:nowrap">${nAns} of ${P.qs.length} answered${P.mode==='exam'&&!P.done?'':` · <b style="color:var(--green)">${nOk} right</b> · <b style="color:var(--red)">${nBad} missed</b>`}</span></div>`}
// "How to approach this question": built only from the wording, the dates and the topic. It never reads the answer key.
const APT={
 t102:['Find the date that counts for the claims: the U.S. filing date, or a priority or benefit date that was properly claimed.','For each reference or event, note who made it (the inventor or someone else), where it happened, and when.','Match each event to the part of §102 it could fall under, such as before the invention, more than a year before filing, or an earlier-filed U.S. application or patent. For questions on today\'s law, use AIA §102(a)(1), (a)(2) and the (b) exceptions.','Ask whether something in the facts could remove the reference, such as an affidavit, common ownership or an earlier priority date.'],
 t103:['Write down what the claim has that the main reference lacks.','Ask whether another reference or common knowledge supplies it, and whether there is a reason to combine them.','Look for evidence in the facts that could rebut obviousness, such as unexpected results tied to the claim.','Before arguing obviousness, check that each reference is prior art at all.'],
 t112:['Decide which part of §112 is in play: written description and enablement (now 112(a)), definiteness (112(b)), dependent claims (112(d)) or means-plus-function (112(f)).','Read the claim term by term and check each one against what the specification supports.','For a dependent claim, check that it refers back properly and narrows the claim it depends on.'],
 filing:['List what was filed and when: specification, claims, drawings, fees, oath or declaration.','Separate what is needed for a filing date from what can be filed later with a surcharge.','Note how each paper was sent, because that decides the date it counts as filed.'],
 spec:['Find which part of the application the question is about: title, abstract, summary, drawings, description or claims.','Recall the format rule for that part, then test each choice against it.','Remember that an amendment can never add new matter.'],
 priority:['Line up every earlier application with its filing date and country.','Check each time limit, such as 12 months for a foreign or provisional priority claim (6 months for designs), and copendency for a continuation.','Ask whether the earlier application actually supports the claims in question.'],
 oa:['Find the mailing date of the Office action and the period it set.','Count to the end of that period, then add any extension months. Nothing can go past six months from the mailing date.','Check whether the action was final, because that limits what a reply may contain.'],
 restrict:['Decide whether this is about restriction (more than one invention in one application) or double patenting (two patents on the same or obvious inventions).','For double patenting, ask whether the claims are identical (statutory) or obvious variants (nonstatutory), because the fixes differ.','For restriction, note what was elected and whether the election was made with traverse.'],
 ids:['Note who knew of the information and when they learned of it.','Find where the application stands: before the first action, after it, after allowance, or after the issue fee.','Each of those stages has its own requirements, such as a statement, a fee, or both.'],
 appeals:['Put the steps in order: final rejection, notice of appeal, brief, examiner\'s answer, reply brief, decision.','Check the time limit for the step the question asks about.','Ask whether the issue goes to the Board, or is a petition to the Director instead.'],
 issue:['Note the dates that matter: filing, allowance, issue fee, grant.','For patent term, start from the earliest U.S. nonprovisional filing date relied on, then add or subtract any adjustment.','For maintenance fees, count from the grant date: 3½, 7½ and 11½ years, with a six-month grace period after each.'],
 reissue:['Ask whether the reissue broadens any claim, and if so, whether it was filed within two years of grant.','Identify the error being corrected and who must sign.','Check whether it tries to recapture something given up during the original prosecution.'],
 reexam:['Identify who filed the request: the patent owner or a third party.','Check what the request may be based on: patents and printed publications.','Ask whether the step in the question is allowed at that stage of the proceeding.'],
 ethics:['Find the duty at stake: to the client, to the USPTO, or about fees and conflicts.','Ask who the practitioner represents and whether the client agreed.','Decide whether the conduct is something a practitioner must do, may do, or must not do.']
};
const AP_MO=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'],AP_MN=['Jan','Feb','Mar','Apr','May','June','July','Aug','Sept','Oct','Nov','Dec'];
const AP_ABBR=/(?:\b[A-Z]|U\.S|C\.F\.R|U\.S\.C|\bNo|\bInc|\bCorp|\bCo|\bLtd|\bMr|\bMrs|\bMs|\bDr|\bSt|\bv|\be\.g|\bi\.e|\bal|\bU\.K|\bJr|\bSr)\.$/;
function apBreaks(t){const r=[];const re=/[.?!;:]\s+(?=[A-Z(“"])/g;let m;while((m=re.exec(t)))if(!AP_ABBR.test(t.slice(Math.max(0,m.index-8),m.index+1)))r.push(m.index+m[0].length);return r}
function apCtx(t,i,j,last){const br=apBreaks(t);let s0=0;for(const b of br){if(b<=i)s0=b;else break}s0=Math.max(s0,last);
 let before=t.slice(s0,i).replace(/^[\s,;]+/,'').replace(/[\s,(]+$/,'').replace(/\b(on|in|of|by|dated|since|from|until|before|after|at|as of)$/i,'').trim();
 if(i-s0>120)before='…'+before.slice(-110).replace(/^\S*\s/,'');
 if(before.split(/\s+/).filter(Boolean).length>=3)return before;
 let e=br.find(b=>b>j)||t.length;let after=t.slice(j,e).replace(/^[\s,]+/,'').replace(/[\s.;:,]+$/,'');
 if(after.length>110)after=after.slice(0,108).replace(/\s\S*$/,'')+'…';
 return (before&&!/^(?:and|but|then|or|on|in|by|as of|(?:in|by) (?:early|late|mid))$/i.test(before)?before+' … ':'')+after}
function apDates(t){const re=/\b(?:(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day,?\s+)?(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept|Sep|Oct|Nov|Dec)\.?\s+(?:(\d{1,2})(?:st|nd|rd|th)?,?\s+)?(\d{4})\b|\b(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})\b/g;
 const out=[],seen=new Set();let m,wd=false,last=0;
 while((m=re.exec(t))){const mo=AP_MO.indexOf((m[2]||m[6]).slice(0,3).toLowerCase()),d=m[2]?(m[3]?+m[3]:0):+m[5],y=+(m[4]||m[7]);if(mo<0||y<1950||y>2100||d>31)continue;if(m[1])wd=true;
  const ctx=apCtx(t,m.index,m.index+m[0].length,last);last=m.index+m[0].length;
  const key=y*400+mo*32+d+'|'+ctx;if(seen.has(key))continue;seen.add(key);
  out.push({k:y*400+mo*32+d,lab:(AP_MN[mo]+(d?' '+d:'')+', '+y).replace(/^(\w+), /,'$1 '),ctx})}
 out.sort((a,b)=>a.k-b.k);return {ds:out,wd}}
function approach(q){
 const st=q.q||'',all=((q.f||'')+' '+st),last=(st.match(/[^.?!]*\?\s*$/)||[st.slice(-260)])[0],cs=Object.values(q.c||{}),tips=[];
 if(/\b(NOT|not|EXCEPT|except|incorrect|false|never|least likely)\b/.test(last))tips.push('The question turns on a negative word ("not", "except", "false" or "incorrect"). You are looking for the one choice that does not fit. Read the question twice before you pick.');
 if(/\bI\.\s[\s\S]*\bII\.\s/.test(st)||cs.some(c=>/\bI{1,3}\b(,| and| only)/.test(c)))tips.push('Mark each numbered statement (I, II, III) true or false on its own first, then find the choice that matches your list.');
 if(cs.some(c=>/^(All|None|Both)\b|of the above|\([A-E]\) and \([A-E]\)|^[A-E] and [A-E]\b/i.test(c.trim())))tips.push('Some choices combine other choices. Decide on each single choice first, then check the combined ones.');
 if(/\b(best|most)\b/i.test(last))tips.push('More than one choice may be partly right. Pick the one that fits every fact given, not just some of them.');
 if(/\b(latest|last|earliest)\s+(possible\s+)?(date|day)\b|what (is|was) the (date|filing date)|\bexpire|\bdate of abandonment|when (does|should|must|will|is)\b/i.test(last))tips.push('This is a date question. Build a short timeline from the dates below and count months and days carefully.');
 if(/_{3,}/.test(st))tips.push('Read each choice in the blank and check that the whole sentence is then correct.');
 if(q.f)tips.push('The facts box is shared with other questions. Only some of those facts matter here, so highlight the ones this question asks about.');
 if(cs.length&&Math.max(...cs.map(c=>c.length))>260)tips.push('The choices are long. Compare them side by side, because they often differ in only a few words.');
 if(!tips.length)tips.push('Say in one sentence what the question asks before you read the choices.');
 const add=[];
 if(/Express Mail|certificate of (mailing|transmission)|facsimile|\bfax(ed)?\b|first[- ]class mail|postmark/i.test(all))add.push('Note how each paper was sent (regular mail, Express Mail, a certificate of mailing, fax). Each method has its own rule for the date the paper counts.');
 if(/extension of time|one-month extension|two-month extension|\bextension\b/i.test(all)&&q.t!=='oa')add.push('For any extension, count the extra months from the end of the original period, and keep within six months of the mailing date.');
 if(/small entity/i.test(all))add.push('For small entity status, look at everyone who holds or must receive rights in the invention, including licensees.');
 if(/\b(Rule|CFR|C\.F\.R\.)\s*(§\s*)?1\.131\b|\b131 (affidavit|declaration)/i.test(all))add.push('A Rule 131 affidavit works only against some references. Check what kind of reference it is, its date, and whether it claims the same invention.');
 if(/\bPCT\b|international application/i.test(all)&&q.t!=='priority')add.push('Track the PCT dates: the priority date, the international filing date, and 30 months from the priority date for the U.S. national stage.');
 if(/\b(means|step) for\b/i.test(all)&&q.t!=='t112')add.push('For a "means for" or "step for" element, find the matching structure or acts in the specification and their equivalents.');
 const steps=(APT[q.t]||[]).concat(add).slice(0,6);
 const {ds,wd}=apDates(all);
 const m=[...new Set(String(q.m||'').split(/;\s*/).map(s=>s.trim()).filter(Boolean))].slice(0,5),tp=TOPICS.find(x=>x.id===q.t);
 const ex=/^(\d{4})-(\d{2})/.exec(q.exam||'');
 let h=`<div class="apbox"><div class="plain-h"><b>How to approach this question</b><span class="small muted">Steps only. It does not give the answer.</span></div>`;
 h+=`<div class="ap-sec"><div class="ap-h">What it asks</div><ul>${tips.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div>`;
 if(ds.length>=2)h+=`<div class="ap-sec"><div class="ap-h">Dates in the question, in order</div><ol class="ap-tl">${ds.map(d=>`<li><b>${esc(d.lab)}</b>${d.ctx?` <span class="muted">${esc(d.ctx.length>120?d.ctx.slice(0,118)+'…':d.ctx)}</span>`:''}</li>`).join('')}</ol>${wd?'<p class="small muted">A weekday is named. If a deadline lands on a weekend or federal holiday, it moves to the next business day.</p>':''}</div>`;
 if(steps.length)h+=`<div class="ap-sec"><div class="ap-h">Steps${tp?' for '+esc(tp.name.split(' (')[0].toLowerCase()):''}</div><ol>${steps.map(t=>`<li>${esc(t)}</li>`).join('')}</ol></div>`;
 h+=`<div class="ap-sec"><div class="ap-h">Then</div><ul>${cs.length>1?'<li>Cross out (✕) any choice that conflicts with a date or fact in the question, then compare what is left.</li>':''}${ex&&!q.pred?`<li>This question is from the ${['January','February','March','April','May','June','July','August','September','October','November','December'][+ex[2]-1]} ${ex[1]} exam. Answer it under the rules of that time. The explanation notes anything that has changed since.</li>`:''}${m.length||tp?`<li>Where to read more: ${esc(m.length?m.join(', '):tp.mpep)}.</li>`:''}</ul></div>`;
 return h+'</div>'}
function renderQ(){
 const q=P.qs[P.i];if(P.cq!==q.id&&!(P.mode==='study'&&P.ans[q.id]!==undefined))clockGo(q.id);else if(P.cq!==q.id){clockStop();P.cq=q.id}
 const a=P.ans[q.id],study=P.mode==='study',hasC=q.c&&Object.keys(q.c).length>1,show=study&&a!==undefined,lock=!study&&!P.done&&a!==undefined;
 const right=x=>okAns(q,x);P.xo=P.xo||{};P.hl=P.hl||{};const xo=P.xo[q.id]||{},hl=P.hl[q.id]||{};
 let ch='';
 if(hasC)ch=chOrder(q).map(k=>[k,q.c[k]]).map(([k,v])=>{let cls='';if(show){if(right(k)&&(k===a||q.a!=='*'))cls='ok';if(k===a&&!right(k))cls='bad'}else if(k===a)cls='sel';const x=!show&&xo[k];return `<div class="chrow"><button class="choice ${cls} ${x?'xo':''}" data-k="${k}" ${show||lock?'disabled':''}><b>${k}</b><span>${esc(v)}</span></button>${show||lock?'':`<button class="xbtn" data-xo="${k}" title="${x?'Bring this choice back':'Cross out this choice'}" aria-label="${x?'Undo cross out of':'Cross out'} choice ${k}">${x?'↺':'✕'}</button>`}</div>`}).join('')+(lock?'<div class="small muted lockmsg">Your answer is locked until you finish this exam, so it cannot be changed.</div>':'');
 else ch=show?'':`<button class="btn btn-ghost" id="q-reveal">Reveal answer</button>`;
 let ex='';
 if(show){const ok=hasC?right(a):a==='self-ok';
  ex=`<div class="expl ${ok?'':'bad'}"><b>${hasC?(ok?'Correct.':'Not quite.')+(q.a==='*'?' The USPTO accepted every answer for this question.':q.a?(accL(q).length>1?` The USPTO accepted ${ansTxt(q)}.`:` The answer is (${q.a}).`):''):'Answer'}</b>${explain(q)}${P.timed&&P.qt[q.id]?`<div class="small" style="margin-top:8px"><b>Your time:</b> ${fmtT(P.qt[q.id]/1000)} ${P.qt[q.id]/1000>TARGET?'(over the 3:36 exam pace)':'(within the exam pace)'}</div>`:''}</div>`;
  if(!hasC&&a==='reveal')ex+=`<div class="row" style="margin-top:10px"><button class="btn btn-green btn-sm" data-self="ok">I got it right</button><button class="btn btn-red btn-sm" data-self="bad">I got it wrong</button></div>`;}
 const flagged=!!S.d.review['q_'+q.id]&&inSc(S.d.review['q_'+q.id]);
 P.miShow=P.miShow||{};const miS=(PG().mi||{})[q.id];if(q.mi&&study&&show&&miS&&P.miShow[q.id]===undefined)P.miShow[q.id]=true;
 const miOpen=!!(q.mi&&P.miShow[q.id]),miCan=q.mi&&(study||P.done||P.miOpt);
 const miBtn=miCan?`<button class="hbtn hbtn-mi" id="q-mi" aria-pressed="${miOpen?'true':'false'}" title="One short sentence with the key rule and the answer">💡 Main idea</button>`:'';
 const miNudge=q.mi&&study&&!show&&miS&&!miOpen?`<div class="mi-nudge"><span aria-hidden="true">🧠</span><div><b>Do you remember the main idea?</b> You have seen this one before${miS.ok?'':' and asked to be reminded'}. Say it to yourself, then answer. <button class="hbtn" id="q-mi2">Peek at it</button></div></div>`:'';
 const mtOpen=!!(P.mtShow&&P.mtShow[q.id]);
  const miBox=miOpen?`<div class="mibox" role="note" aria-label="Main idea"><div class="mi-h"><b>💡 Main idea</b>${show||P.done?'':'<span class="small muted">This tells you the answer.</span>'}</div><div class="mi-t">${esc(q.mi)}</div>${q.mt?`<div class="mt-row"><button class="hbtn hbtn-mt" id="q-mt" aria-pressed="${mtOpen?'true':'false'}" aria-expanded="${mtOpen?'true':'false'}">🪄 How to remember</button></div>${mtOpen?`<div class="mtbox" role="note" aria-label="Memory trick"><span class="mt-l">Memory trick</span><div class="mt-t">${esc(q.mt)}</div></div>`:''}`:''}${P.mode==='study'||P.done?`<div class="mi-r"><span class="small muted">${miS?(miS.ok?'Last time you said you had it.':'Last time you asked to be reminded.')+' ':''}Will you remember it?</span><button class="hbtn${miS&&miS.ok?' on':''}" data-mi="ok">Got it</button><button class="hbtn${miS&&!miS.ok?' on':''}" data-mi="no">Not yet, remind me</button></div>`:''}</div>`:'';
 const top=P.mode==='exam'?`<div class="row" style="justify-content:space-between;margin-top:16px"><span class="pill amber">${P.final?'Final exam '+P.final:'Timed session'} · ${Object.keys(P.ans).length} of ${P.qs.length} answered</span><label class="chk mi-opt small" title="Off at the start of every timed session and final. When on, each question gets a Main idea button, which shows the answer."><input type="checkbox" id="q-mi-opt" ${P.miOpt?'checked':''}> Main idea help</label><span><span class="small muted">Time left </span><span class="timer" id="p-timer">${fmtT(P.limit-clockMs()/1000)}</span></span><button class="btn btn-red btn-sm" id="q-finish">Finish and score</button></div><div class="palette">${P.qs.map((x,i)=>`<button data-i="${i}" class="${P.ans[x.id]!==undefined?'done':''} ${i===P.i?'cur':''} ${P.fl[x.id]?'flag':''}" aria-label="Question ${i+1}">${i+1}</button>`).join('')}</div>`:'';
 const nAns=Object.keys(P.ans).length,pc=Math.round(nAns/P.qs.length*100);
 $('#p-area').innerHTML=top+`<div class="q-card">
  ${setBar(pc,nAns)}
  <div class="q-top"><b class="q-num">Question ${P.i+1}<span class="muted" style="font-weight:500"> of ${P.qs.length}</span></b><span class="q-topic">${esc(TN[q.t]||q.t||'Uploaded question')}</span><span>${P.final?'':esc(qLabel(q))}</span>${lawPill(q)}<span class="small muted" id="q-saved" title="Your answers, highlights, cross-outs and time are saved as you go. If the page closes, press Continue on Start here or Practice to pick up where you left off." style="margin-left:auto;color:var(--green)"></span></div>
  ${q.f?`<div class="facts-box"><b>Facts for this question</b><br><span data-hl="f">${hlText(q.f,hl.f)}</span></div>`:''}
  ${timerBar(q)}${miNudge}${study||P.done?`<div class="helps" role="group" aria-label="Help with this question"><span class="helps-l">Stuck?</span>${miBtn}${q.pl?`<button class="hbtn" id="q-plain" aria-pressed="${P.plainOn?'true':'false'}">Say it simply</button>`:''}<button class="hbtn" id="q-ap" aria-pressed="${P.apOn?'true':'false'}">How to approach it</button>${hasC?`<button class="hbtn" id="q-cmp-b" aria-pressed="${P.cmp===q.id?'true':'false'}">Compare similar</button>`:''}</div>${miBox}${q.pl&&P.plainOn?`<div class="plainbox"><div class="plain-h"><b>In plain words</b><span class="small muted">The real exam uses the original wording below.</span></div>${esc(q.pl)}</div>`:''}${P.apOn?approach(q):''}`:(P.miOpt&&q.mi?`<div class="helps" role="group" aria-label="Main idea help"><span class="helps-l">Help:</span>${miBtn}</div>${miBox}`:'')}<div class="q-text" data-hl="q">${hlText(q.q,hl.q)}</div>${hasC&&!show?`<div class="qtools small muted">Select words in the question to highlight them. Press ✕ to cross out a choice you have ruled out.${(hl.q||[]).length||(hl.f||[]).length||Object.values(xo).some(Boolean)?' <button class="btn btn-ghost btn-sm" id="q-clr">Clear marks</button>':''}</div>`:''}${ch}${ex}
  <div class="q-actions">
   <button class="btn btn-ghost btn-sm" id="q-prev" ${P.i?'':'disabled'}>Previous</button>
   <button class="btn btn-blue btn-sm" id="q-next">${P.i<P.qs.length-1?'Next question':(P.mode==='exam'?'Finish and score':'Done')}</button>
   <button class="btn btn-ghost btn-sm" id="q-flag">${flagged?'On Review later list':'Review later'}</button>
   <button class="btn btn-ghost btn-sm" id="q-note">Send to my notes</button>
   <button class="btn btn-ghost btn-sm" id="q-topic">Add to my topic</button>
   ${P.mode==='exam'?`<button class="btn btn-ghost btn-sm" id="q-mark">${P.fl[q.id]?'Unmark':'Mark to revisit'}</button>`:''}
   ${q.t&&TN[q.t]&&study?`<button class="btn btn-ghost btn-sm" id="q-vid">Watch the ${esc(TN[q.t].split(' (')[0].toLowerCase())} video</button>`:''}
  </div><div id="q-tpick"></div><div id="q-cmp" class="cmp" hidden></div></div>`;
 if(P.cmp===q.id&&(study||P.done))renderCompare(q,true);updAskCtx();saveSess();const sv=$('#q-saved');if(sv)sv.textContent='✓ Saved';}
// highlighting and crossing out
function hlText(t,rs){if(!rs||!rs.length)return esc(t);const m=[...rs].sort((a,b)=>a[0]-b[0]);let out='',p=0;for(const [a,b] of m){if(b<=p)continue;const s0=Math.max(a,p);out+=esc(t.slice(p,s0))+`<mark class="hl" data-r="${s0}">${esc(t.slice(s0,b))}</mark>`;p=b}return out+esc(t.slice(p))}
function offIn(el,node,off){let n=0;const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let c;while((c=w.nextNode())){if(c===node)return n+off;n+=c.length}return n}
function addHl(kind,a,b){const q=P.qs[P.i];const h=P.hl[q.id]=P.hl[q.id]||{};let rs=(h[kind]||[]).concat([[a,b]]).sort((x,y)=>x[0]-y[0]);const m=[];for(const r of rs){const l=m[m.length-1];if(l&&r[0]<=l[1])l[1]=Math.max(l[1],r[1]);else m.push([...r])}h[kind]=m}
function hlPop(){const pop=$('#hlpop');const sel=getSelection();if(!P||!sel||sel.isCollapsed||!sel.rangeCount){pop.hidden=true;return}
 const r=sel.getRangeAt(0);const el=r.commonAncestorContainer.nodeType===1?r.commonAncestorContainer.closest('[data-hl]'):r.commonAncestorContainer.parentElement.closest('[data-hl]');
 if(!el||!$('#p-area').contains(el)){pop.hidden=true;return}
 let a=offIn(el,r.startContainer,r.startOffset),b=offIn(el,r.endContainer,r.endOffset);const T=el.textContent;while(a>0&&/\w/.test(T[a-1]))a--;while(b<T.length&&/\w/.test(T[b]))b++;if(b-a<1){pop.hidden=true;return}
 const rc=r.getBoundingClientRect();pop.style.left=Math.max(8,Math.min(innerWidth-130,rc.left+rc.width/2-55))+'px';pop.style.top=Math.max(8,rc.top-44)+'px';pop.hidden=false;pop._hl={kind:el.dataset.hl,a,b}}
document.addEventListener('selectionchange',()=>{clearTimeout(hlPop.t);hlPop.t=setTimeout(hlPop,120)});
$('#hlpop').addEventListener('mousedown',e=>e.preventDefault());
$('#hlpop').onclick=()=>{const h=$('#hlpop')._hl;if(!h||!P)return;addHl(h.kind,h.a,h.b);getSelection().removeAllRanges();$('#hlpop').hidden=true;renderQ()};
addEventListener('scroll',()=>{if(!$('#hlpop').hidden)hlPop()},{passive:true});
$('#p-area').addEventListener('click',e=>{
 if(!P)return;const q=P.qs[P.i],t=e.target;
 const xb=t.closest('[data-xo]');if(xb){const k=xb.dataset.xo;const o=P.xo[q.id]=P.xo[q.id]||{};if(P.mode==='exam'&&P.ans[q.id]!==undefined)return;o[k]=!o[k];renderQ();return}
 const mk=t.closest('mark.hl');if(mk&&getSelection().isCollapsed){const el=mk.closest('[data-hl]'),h=P.hl[q.id]||{},a=+mk.dataset.r;h[el.dataset.hl]=(h[el.dataset.hl]||[]).filter(r=>!(a>=r[0]&&a<r[1]));renderQ();return}
 if(t.id==='q-clr'){delete P.hl[q.id];delete P.xo[q.id];renderQ();return}
 const c=t.closest('.choice');if(c&&!c.disabled){const k=c.dataset.k;if(!pbCanAnswer(q)){pbPay('questions');return}
   if(P.mode==='study'){clockStop();P.ans[q.id]=k;if(q.a)S.stat(q.id,okAns(q,k),k,P.timed?P.qt[q.id]:0)}else if(P.ans[q.id]===undefined)P.ans[q.id]=k;renderQ();return}
 const pi=t.closest('.palette button');if(pi){P.i=+pi.dataset.i;renderQ();return}
 const mr=t.closest('[data-mi]');if(mr){const g=PG();g.mi=g.mi||{};const ok=mr.dataset.mi==='ok';g.mi[q.id]={ok:ok?1:0,at:Date.now()};const ks=Object.keys(g.mi);if(ks.length>1500)ks.sort((x,y)=>g.mi[x].at-g.mi[y].at).slice(0,ks.length-1500).forEach(k=>delete g.mi[k]);savePG();if(!ok&&!S.d.review['q_'+q.id])S.put('review','q_'+q.id,{k:'q',id:q.id,label:'Question: '+qLabel(q),at:Date.now()});notify(ok?'Nice. We will check you remember it next time you see this question.':'Added to Review later. We will ask you to recall it next time.');renderQ();return}
 const sb=t.closest('[data-self]');if(sb){S.stat(q.id,sb.dataset.self==='ok','self',P.timed?P.qt[q.id]:0);P.ans[q.id]='self-'+sb.dataset.self;notify('Saved to your progress.');renderQ();return}
 switch(t.id){
  case 'q-reveal':clockStop();P.ans[q.id]='reveal';renderQ();break;
  case 'q-pause':if(P.paused){P.paused=false;if(!(P.mode==='study'&&P.ans[q.id]!==undefined))P.run=Date.now()}else{clockStop();P.paused=true}renderQ();break;
  case 'q-prev':P.i--;renderQ();break;
  case 'q-next':if(P.i<P.qs.length-1){P.i++;renderQ();window.scrollTo({top:$('#p-area').offsetTop-70})}else if(P.mode==='exam')finishExam();else{clockStop();P.done=true;clearSess();const ts=Object.values(P.qt).filter(x=>x>0);$('#p-area').innerHTML=`<div class="empty card" style="margin-top:16px">Set finished.${ts.length?` Average time: ${fmtT(ts.reduce((a,b)=>a+b,0)/ts.length/1000)} a question, against the 3:36 exam pace.`:''} Check your progress on the Start page or start another set.</div>`}break;
  case 'q-flag':toggleFlag({k:'q',id:q.id,label:'Question: '+qLabel(q)});renderQ();break;
  case 'q-note':openDrawer({k:'q',id:q.id,label:'Question: '+qLabel(q)},qLabel(q),`Q: ${q.q.slice(0,300)}${q.q.length>300?'…':''}\n${q.a&&P.mode==='study'&&P.ans[q.id]!==undefined?'Answer: '+ansTxt(q)+'\n':''}\nMy note: `);break;
  case 'q-topic':showTopicPick(q);break;
  case 'q-mt':P.mtShow=P.mtShow||{};P.mtShow[q.id]=!P.mtShow[q.id];renderQ();if(P.mtShow[q.id]){const mb=$('.mtbox');mb&&mb.scrollIntoView({behavior:'smooth',block:'nearest'})}break;
  case 'q-mi':case 'q-mi2':P.miShow=P.miShow||{};P.miShow[q.id]=!P.miShow[q.id];renderQ();if(P.miShow[q.id]){const mb=$('.mibox');mb&&mb.scrollIntoView({behavior:'smooth',block:'nearest'})}break;
  case 'q-mi-opt':P.miOpt=t.checked;if(!P.miOpt)P.miShow={};renderQ();break;
  case 'q-plain':P.plainOn=!P.plainOn;renderQ();if(P.plainOn){const pb=$('.plainbox');pb&&pb.scrollIntoView({behavior:'smooth',block:'nearest'})}break;
  case 'q-cmp-b':renderCompare(q);t.setAttribute('aria-pressed',P.cmp===q.id?'true':'false');$('#q-cmp').hidden||$('#q-cmp').scrollIntoView({behavior:'smooth',block:'start'});break;
  case 'q-ap':P.apOn=!P.apOn;renderQ();if(P.apOn){const pb=$('.apbox');pb&&pb.scrollIntoView({behavior:'smooth',block:'nearest'})}break;
  case 'cmp-x':{P.cmp=null;const c=$('#q-cmp');c.hidden=true;c.innerHTML='';c.dataset.q='';const b=$('#q-cmp-b');b&&b.setAttribute('aria-pressed','false');break}
  case 'q-tadd':{const v=$('#q-tsel').value;let id=v;if(v==='__new'){const nm=$('#q-tnew').value.trim();if(!nm){notify('Name the new topic.','warn');break}id=newTopic(nm)}addToTopic(id,q.id);$('#q-tpick').innerHTML='';break}
  case 'q-mark':P.fl[q.id]=!P.fl[q.id];renderQ();break;
  case 'q-vid':{const tp=TOPICS.find(x=>x.id===q.t);go('videos');playVideo(tp.v[0],tp.id,false);break}
  case 'q-finish':finishExam();break;
 }});
function finishExam(){if(!P||P.done)return;clockStop();P.done=true;clearInterval(timerI);clearSess();
 let ok=0,scored=0;const rows=P.qs.map((q,i)=>{const a=P.ans[q.id];const has=!!q.a;const r=has&&okAns(q,a);if(has){scored++;if(r)ok++;if(a!==undefined)S.stat(q.id,r,a,P.qt[q.id]);else S.stat(q.id,false,'',P.qt[q.id])}
  return {q,i,a,r,has}});
 const pct=scored?Math.round(ok/scored*100):0,used=Math.round(P.acc/1000);const slow=rows.filter(x=>(P.qt[x.q.id]||0)/1000>TARGET).length;
 if(P.final){const f=S.d.finals[P.final]||{h:[]};const h=[...(f.h||[]),{s:ok,n:scored,t:used,at:Date.now()}].slice(-20);S.put('finals',String(P.final),{best:Math.max(f.best||0,ok),n:scored,h});renderFinals()}
 $('#p-area').innerHTML=`<div class="card" style="margin-top:16px"><h3>Score: ${ok} of ${scored} (${pct}%)</h3><p class="${pct>=70?'':'muted'}">${pct>=70?'That is a passing score on the real exam scale.':'The passing mark is 70%. Review the misses below, then try again.'} Time used: ${fmtT(used)} of ${fmtT(P.limit)}, an average of ${fmtT(used/Math.max(1,Object.values(P.qt).filter(x=>x>0).length))} for each question you opened. ${slow?`${slow} question${slow>1?'s':''} took longer than the 3:36 exam pace.`:'Every question was within the 3:36 exam pace.'}</p></div>
 <div class="card" style="margin-top:12px"><h3>What to focus on next</h3>${examFocus(rows)}<p class="small muted" style="margin-top:8px">Your full breakdown, with tips for every topic, is under "What to focus on" on Start here.</p></div>
 <div class="tbl" style="margin-top:12px"><table><thead><tr><th>#</th><th>Question</th><th>You</th><th>Answer</th><th>Time</th><th></th></tr></thead><tbody>${rows.map(x=>`<tr><td>${x.i+1}</td><td>${esc(x.q.q.slice(0,140))}${x.q.q.length>140?'…':''}</td><td>${x.a?esc(x.a):'none'}</td><td>${x.has?`<span class="pill ${x.r?'green':'red'}">${esc(x.q.a==='*'?'any':accL(x.q).join(' or '))}</span>`:'n/a'}</td><td style="white-space:nowrap;${(P.qt[x.q.id]||0)/1000>TARGET?'color:var(--red);font-weight:600':''}">${P.qt[x.q.id]?fmtT(P.qt[x.q.id]/1000):'–'}</td><td><button class="btn btn-ghost btn-sm" data-rev="${x.i}">Review</button></td></tr>`).join('')}</tbody></table></div>`;}
$('#p-area').addEventListener('click',e=>{const g=e.target.closest('[data-qi]');if(g&&P){if(P.done&&P.mode==='exam'){P.mode='study';P.timed=true}P.i=+g.dataset.qi;renderQ();return}});
$('#p-area').addEventListener('click',e=>{const b=e.target.closest('[data-rev]');if(b&&P&&P.done){P.mode='study';P.timed=true;P.i=+b.dataset.rev;renderQ()}});

// ───────── my study topics ─────────
function newTopic(name){const id=uid8();S.put('topics',id,{id,name,desc:'',notes:'',qids:[],at:Date.now()});fillTopicSel();return id}
function addToTopic(id,qid){const t=S.d.topics[id];if(!t)return;if(t.qids.includes(qid)){notify(`Already in "${t.name}".`);return}S.put('topics',id,{...t,qids:[...t.qids,qid]});notify(`Added to "${t.name}".`)}
function showTopicPick(q){const ts=Object.entries(S.d.topics);
 $('#q-tpick').innerHTML=`<div class="row" style="margin-top:10px"><select id="q-tsel" style="max-width:260px" aria-label="Choose one of your topics">${ts.map(([i,t])=>`<option value="${i}">${esc(t.name)}</option>`).join('')}<option value="__new">New topic…</option></select><input type="text" id="q-tnew" placeholder="New topic name" style="max-width:240px;${ts.length?'display:none':''}"><button class="btn btn-blue btn-sm" id="q-tadd">Add</button></div>`;
 if(!ts.length)$('#q-tsel').value='__new';
 $('#q-tsel').onchange=()=>{$('#q-tnew').style.display=$('#q-tsel').value==='__new'?'':'none'}}
let openTopic=null;
function topicStats(ids){let c=0,w=0;ids.forEach(i=>{const s=S.d.stats[i];if(s){c+=s.c;w+=s.w}});return c+w?Math.round(c/(c+w)*100)+'% right':'not started'}
function renderTopics(){
 const cnt={};BANK.forEach(q=>{(cnt[q.t]=cnt[q.t]||[]).push(q.id)});
 $('#tp-built').innerHTML=TOPICS.map(t=>`<div class="card"><h3>${esc(t.name)}</h3><p class="small muted">${esc(t.mpep)} · ${(cnt[t.id]||[]).length} questions · ${topicStats(cnt[t.id]||[])}</p><div class="row" style="margin-top:10px"><button class="btn btn-blue btn-sm" data-tpr="${t.id}">Practise</button><button class="btn btn-ghost btn-sm" data-tpv="${t.id}">Watch video</button></div></div>`).join('');
 const mine=Object.values(S.d.topics).sort((a,b)=>a.at-b.at);
 $('#tp-mine').innerHTML=mine.length?mine.map(t=>`<div class="card"><h3>${esc(t.name)}</h3><p class="small muted">${t.qids.length} question${t.qids.length===1?'':'s'} · ${topicStats(t.qids)}</p>${t.desc?`<p class="small">${esc(t.desc)}</p>`:''}<div class="row" style="margin-top:10px"><button class="btn btn-blue btn-sm" data-tpr="my:${t.id}" ${t.qids.length?'':'disabled'}>Practise</button><button class="btn btn-ghost btn-sm" data-tpo="${t.id}">Open and edit</button></div></div>`).join(''):'<p class="muted small">You have not made any topics yet. Create one above, or use "Add to my topic" on any practice question.</p>';
 renderTopicDetail()}
function renderTopicDetail(){const t=S.d.topics[openTopic];const el=$('#tp-detail');if(!t){el.innerHTML='';return}
 if(el.dataset.open===t.id&&el.contains(document.activeElement)){renderTopicQs(t);return}
 el.dataset.open=t.id;
 el.innerHTML=`<div class="card" style="margin-top:18px"><div class="row" style="justify-content:space-between"><h3 style="margin:0">Edit topic</h3><div class="row"><button class="btn btn-ghost btn-sm" id="tpd-del">Delete topic</button><button class="btn btn-ghost btn-sm" id="tpd-close">Close</button></div></div>
  <div class="grid g2"><div><label class="f" for="tpd-name">Name</label><input type="text" id="tpd-name" value="${esc(t.name)}"><label class="f" for="tpd-desc">What this topic covers</label><input type="text" id="tpd-desc" value="${esc(t.desc)}"><label class="f" for="tpd-notes">Study notes for this topic</label><textarea id="tpd-notes" rows="8">${esc(t.notes)}</textarea><p class="small muted">Saved automatically.</p></div>
  <div><label class="f" for="tpd-q">Add questions: search every question by word, rule or MPEP section</label><div class="row"><input type="search" id="tpd-q" placeholder="For example: terminal disclaimer, 1.136, reissue" style="flex:1"><select id="tpd-t" style="max-width:200px" aria-label="Limit search to an exam topic"><option value="">Any exam topic</option>${TOPICS.map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select></div><div id="tpd-res" class="list" style="max-height:300px;overflow:auto;margin-top:8px"></div></div></div>
  <h3 style="margin-top:16px">Questions in this topic</h3><div id="tpd-qs"></div></div>`;
 renderTopicQs(t)}
function renderTopicQs(t){$('#tpd-qs').innerHTML=t.qids.length?`<div class="tbl"><table class="stack"><thead><tr><th>Question</th><th>From</th><th></th></tr></thead><tbody>${t.qids.map(i=>{const q=BYID[i]||allQs().find(x=>x.id===i);return q?`<tr><td>${esc(q.q.slice(0,170))}…</td><td>${esc(qLabel(q))}</td><td><button class="btn btn-ghost btn-sm" data-tprm="${esc(i)}">Remove</button></td></tr>`:''}).join('')}</tbody></table></div>`:'<p class="small muted">No questions yet. Search on the right and press Add.</p>'}
function searchTopicQs(){const t=S.d.topics[openTopic];if(!t)return;const s=$('#tpd-q').value.trim().toLowerCase(),tt=$('#tpd-t').value;
 if(s.length<2&&!tt){$('#tpd-res').innerHTML='';return}
 const res=allQs().filter(q=>(!tt||q.t===tt)&&(!s||(q.q+' '+Object.values(q.c||{}).join(' ')+' '+q.x).toLowerCase().includes(s))).slice(0,40);
 $('#tpd-res').innerHTML=res.length?res.map(q=>`<div class="nitem" style="cursor:default"><p style="-webkit-line-clamp:3;color:var(--text2)">${esc(q.q)}</p><div class="row" style="justify-content:space-between"><span class="small muted">${esc(qLabel(q))}</span>${t.qids.includes(q.id)?'<span class="pill green">Added</span>':`<button class="btn btn-blue btn-sm" data-tpa="${esc(q.id)}">Add</button>`}</div></div>`).join(''):'<p class="small muted">No matches.</p>'}
let tpT=null;
$('#v-topics').addEventListener('input',e=>{const t=S.d.topics[openTopic];if(!t)return;
 if(e.target.id==='tpd-q'){searchTopicQs();return}
 if(['tpd-name','tpd-desc','tpd-notes'].includes(e.target.id)){clearTimeout(tpT);tpT=setTimeout(()=>{const x=S.d.topics[openTopic];S.put('topics',x.id,{...x,name:$('#tpd-name').value.trim()||'Untitled topic',desc:$('#tpd-desc').value,notes:$('#tpd-notes').value});fillTopicSel()},700)}});
$('#v-topics').addEventListener('change',e=>{if(e.target.id==='tpd-t')searchTopicQs()});
$('#v-topics').addEventListener('click',e=>{const g=a=>e.target.closest('['+a+']');let b;
 if(e.target.id==='tp-add'){const nm=$('#tp-name').value.trim();if(!nm){notify('Type a topic name first.','warn');return}openTopic=newTopic(nm);$('#tp-name').value='';renderTopics();$('#tp-detail').scrollIntoView({behavior:'smooth'});return}
 if(b=g('data-tpr')){$('#p-topic').value=b.dataset.tpr;if(b.dataset.tpr.startsWith('my:'))$('#p-src').value='all';go('practice');updCount();return}
 if(b=g('data-tpv')){const tp=TOPICS.find(x=>x.id===b.dataset.tpv);go('videos');playVideo(tp.v[0],tp.id,false);return}
 if(b=g('data-tpo')){openTopic=b.dataset.tpo;$('#tp-detail').dataset.open='';renderTopicDetail();$('#tp-detail').scrollIntoView({behavior:'smooth'});return}
 const t=S.d.topics[openTopic];if(!t)return;
 if(b=g('data-tpa')){S.put('topics',t.id,{...t,qids:[...t.qids,b.dataset.tpa]});b.outerHTML='<span class="pill green">Added</span>';renderTopicQs(S.d.topics[t.id]);return}
 if(b=g('data-tprm')){S.put('topics',t.id,{...t,qids:t.qids.filter(x=>x!==b.dataset.tprm)});renderTopicQs(S.d.topics[t.id]);return}
 if(e.target.id==='tpd-close'){openTopic=null;renderTopicDetail();return}
 if(e.target.id==='tpd-del'){const x=t;S.del('topics',x.id);openTopic=null;renderTopics();fillTopicSel();notify('Topic deleted.','',()=>{S.put('topics',x.id,x);renderTopics();fillTopicSel()})}});

// ───────── final exams ─────────
let FINALS=[];
function renderFinals(){const el=$('#finals');if(!el)return;
 el.innerHTML=[1,2,3,4].map(n=>{const f=S.d.finals[n];const last=f&&f.h&&f.h[f.h.length-1];return `<div class="exam"><h4>Final exam ${n}</h4><p class="small muted">50 questions · 3 hours</p><p class="small" style="margin:6px 0">${f?`Best ${f.best} of ${f.n} (${Math.round(f.best/f.n*100)}%) · last ${last.s}/${last.n} on ${fmtD(last.at)}`:'Not taken yet'}</p><button class="btn btn-blue btn-sm" data-final="${n}" ${FINALS.length?'':'disabled'}>${f?'Take it again':'Start'}</button></div>`}).join('')}
$('#finals').addEventListener('click',e=>{const b=e.target.closest('[data-final]');if(!b)return;if(!GEN&&!pbOk()){pbPay('finals');return}const n=+b.dataset.final;clearInterval(timerI);P=null;
 $('#p-area').innerHTML=`<div class="card" style="margin-top:16px;max-width:820px"><h3>Final exam ${n}: directions</h3><ul class="facts small">
 <li>This session has 50 multiple-choice questions, each worth one point, and you have 3 hours. On the real exam there are two sessions like this one, 100 questions in all, and 90 of them are graded.</li>
 <li>Pick the one most correct answer. If (A) through (D) are all correct and (E) is "All of the above," (E) is the answer. If two or more choices are correct, the answer is the choice that includes every correct one.</li>
 <li>Unless the question says otherwise, assume you are a registered patent practitioner, and that patents and applications are regular utility ones.</li>
 <li>Do not assume facts the question does not give you. Unanswered questions score zero, so answer every one.</li>
 <li>Use the number grid to jump between questions and "Mark to revisit" to come back later. The clock pauses only when you press Pause timer, which you cannot do on the real exam.</li>
 <li>The questions come from the 1997 to 2003 USPTO exams and are graded against the USPTO model answers of that time.</li></ul>
 <label class="chk" style="margin-top:10px"><input type="checkbox" id="fx-shuf" ${S.d.finals[n]?'checked':''}> Shuffle the answer choices${S.d.finals[n]?' (recommended, since you have taken this exam before)':''}</label>
 <div class="row" style="margin-top:12px"><button class="btn btn-blue" id="fx-go" data-n="${n}">Begin final exam ${n}</button><button class="btn btn-ghost" id="fx-cancel">Cancel</button></div></div>`;
 $('#p-area').scrollIntoView({behavior:'smooth'})});
$('#p-area').addEventListener('click',e=>{if(e.target.id==='fx-go'){const n=+e.target.dataset.n;startPractice(FINALS[n-1].map(i=>BYID[i]).filter(Boolean),'exam',n,!!($('#fx-shuf')||{}).checked)}if(e.target.id==='fx-cancel')$('#p-area').innerHTML=''});

// ───────── review later ─────────
function flag(it){const id=it.k+'_'+it.id;if(S.d.review[id]&&inSc(S.d.review[id])){notify('Already on your Review later list.');return}S.put('review',id,{...it,sc:SC(),at:Date.now()});notify('Added to Review later.')}
function toggleFlag(it){const id=it.k+'_'+it.id;if(S.d.review[id]&&inSc(S.d.review[id])){S.del('review',id);notify('Removed from Review later.')}else flag(it)}
function renderReview(){const items=scReview().sort((a,b)=>b[1].at-a[1].at);
 $('#r-list').innerHTML=items.length?`<div class="tbl"><table class="stack"><thead><tr><th>Item</th><th>Added</th><th></th></tr></thead><tbody>${items.map(([id,x])=>`<tr><td>${esc(x.label)}${x.k==='q'&&BYID[x.id]?`<br><span class="small muted">${esc(BYID[x.id].q.slice(0,160))}…</span>`:''}</td><td>${fmtD(x.at)}</td><td><div class="row"><button class="btn btn-blue btn-sm" data-open="${esc(id)}">Open</button><button class="btn btn-ghost btn-sm" data-done="${esc(id)}">Remove</button></div></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty card">Nothing flagged yet. Use Review later on any question, video or exam PDF.</div>'}
$('#r-list').addEventListener('click',e=>{const o=e.target.closest('[data-open]'),d=e.target.closest('[data-done]');
 if(o)openRef(S.d.review[o.dataset.open]);
 if(d){const id=d.dataset.done,x=S.d.review[id];S.del('review',id);renderReview();notify('Removed.','',()=>{S.put('review',id,x);renderReview()})}});
$('#r-prac').onclick=()=>{const qs=scReview().map(x=>x[1]).filter(x=>x.k==='q').map(x=>BYID[x.id]||allQs().find(q=>q.id===x.id)).filter(Boolean);go('practice');startPractice(qs,'study')};
function openRef(r){if(!r)return;
 if(r.k==='q'){const q=BYID[r.id]||allQs().find(x=>x.id===r.id);if(q){go('practice');startPractice([q],'study')}}
 else if(r.k==='video'){go('videos');playVideo(r.id,null,false);if(r.t){const v=$('#vid');v.addEventListener('loadedmetadata',()=>{v.currentTime=r.t},{once:true})}}
 else if(r.k==='pdf'){go('exams');openPdf(r.id,r.page)}}

// ───────── notes ─────────
let drawerRef=null,curNote=null;
function openDrawer(ref,title,body){drawerRef=ref;$('#d-ref').textContent=ref?ref.label:'General note';$('#d-title').value=title||'';$('#d-body').value=body||'';$('#drawer').classList.add('open');setTimeout(()=>$('#d-body').focus(),50)}
$('#d-close').onclick=()=>$('#drawer').classList.remove('open');
$('#d-save').onclick=()=>{const b=$('#d-body').value.trim(),t=$('#d-title').value.trim();if(!b&&!t){notify('Write something first.','warn');return}
 const id=uid8();S.put('notes',id,{id,title:t||'Untitled note',body:b,ref:drawerRef,sc:SC(),at:Date.now(),up:Date.now()});$('#drawer').classList.remove('open');notify('Saved to My notes.');if(curView==='exams')renderPdfNotes()};
function renderNotes(){const s=$('#n-search').value.toLowerCase();
 const ns=scNotes().filter(n=>!s||(n.title+' '+n.body+' '+(n.ref?n.ref.label:'')).toLowerCase().includes(s)).sort((a,b)=>b.up-a.up);
 $('#n-list').innerHTML=ns.length?ns.map(n=>`<div class="nitem ${curNote===n.id?'cur':''}" data-n="${n.id}" tabindex="0"><h4>${esc(n.title)}</h4>${n.ref?`<span class="ref">${esc(n.ref.label)}</span>`:''}<p>${esc(n.body)}</p></div>`).join(''):'<div class="empty card">No notes yet. Use "Send to my notes" on a question, "Add note" under a video, or New note.</div>';
 if(curNote&&!(S.d.notes[curNote]&&inSc(S.d.notes[curNote])))curNote=null;const n=S.d.notes[curNote];
 if(n&&$('#n-edit').contains(document.activeElement)&&$('#ne-t'))return;
 $('#n-edit').innerHTML=n?`<div class="card"><input type="text" id="ne-t" value="${esc(n.title)}" aria-label="Note title">${n.ref?`<button class="ref" id="ne-ref">${esc(n.ref.label)}: open</button>`:''}<textarea id="ne-b" rows="16" style="margin-top:8px" aria-label="Note text">${esc(n.body)}</textarea><div class="row" style="margin-top:8px;justify-content:space-between"><span class="small muted">Saved automatically · ${fmtD(n.up)}</span><button class="btn btn-ghost btn-sm" id="ne-del">Delete note</button></div></div>`:(ns.length?'<div class="empty card">Pick a note to read or edit it.</div>':'');}
$('#n-search').addEventListener('input',renderNotes);
$('#n-list').addEventListener('click',e=>{const it=e.target.closest('[data-n]');if(it){curNote=it.dataset.n;renderNotes()}});
$('#n-list').addEventListener('keydown',e=>{if(e.key==='Enter'){const it=e.target.closest('[data-n]');if(it){curNote=it.dataset.n;renderNotes()}}});
let editT=null;
$('#n-edit').addEventListener('input',()=>{const n=S.d.notes[curNote];if(!n)return;clearTimeout(editT);editT=setTimeout(()=>{S.put('notes',n.id,{...n,title:$('#ne-t').value.trim()||'Untitled note',body:$('#ne-b').value,up:Date.now()});
 const li=document.querySelector(`[data-n="${n.id}"]`);if(li){li.querySelector('h4').textContent=$('#ne-t').value||'Untitled note';li.querySelector('p').textContent=$('#ne-b').value}},700)});
$('#n-edit').addEventListener('click',e=>{const n=S.d.notes[curNote];if(!n)return;
 if(e.target.id==='ne-del'){S.del('notes',n.id);curNote=null;renderNotes();notify('Note deleted.','',()=>{S.put('notes',n.id,n);curNote=n.id;renderNotes()})}
 if(e.target.id==='ne-ref')openRef(n.ref)});
$('#n-new').onclick=()=>{const id=uid8();S.put('notes',id,{id,title:'New note',body:'',ref:null,sc:SC(),at:Date.now(),up:Date.now()});curNote=id;renderNotes();setTimeout(()=>{const t=$('#ne-t');if(t){t.focus();t.select()}},30)};
$('#n-copy').onclick=async()=>{const txt=scNotes().sort((a,b)=>a.at-b.at).map(n=>`${n.title}\n${n.ref?'['+n.ref.label+']\n':''}${n.body}`).join('\n\n----\n\n');
 try{await navigator.clipboard.writeText(txt);notify('All notes copied. Paste them into any document.')}catch(e){notify('Copy was blocked by the browser.','err')}};

// ───────── exam PDFs ─────────
if(window.pdfjsLib)pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
let curPdf=null;
$('#exam-grid').innerHTML=EXAMS.map(e=>`<div class="exam"><h4>${e.label}</h4><div class="row"><button class="btn btn-blue btn-sm" data-pdf="${e.id}-questions">Questions</button><button class="btn btn-ghost btn-sm" data-pdf="${e.ans||e.id+'-answers'}">Model answers</button><button class="btn btn-ghost btn-sm" data-ex="${e.id}">Practise it</button></div></div>`).join('');
$('#exam-grid').addEventListener('click',e=>{const b=e.target.closest('[data-pdf]');if(b)openPdf(b.dataset.pdf);const x=e.target.closest('[data-ex]');if(x){$('#p-src').value=x.dataset.ex;$('#p-topic').value='all';$('#p-order').value='seq';go('practice');updCount()}});
function pdfLabel(id){if(id.startsWith('up:'))return 'Uploaded PDF: '+((S.d.uploads[id.slice(3)]||{}).name||'');if(id==='1997-08-answers')return 'August 1997 model answers (morning and afternoon)';const m=id.match(/^(\d{4}-\d\d-(am|pm))-(questions|answers)$/);return m?`${EXL[m[1]]} ${m[3]==='questions'?'questions':'model answers'}`:id}
async function openPdf(id,page){
 const url=id.startsWith('up:')?await idbGet(id.slice(3)):await srcUrl(`exams/${id}.pdf`);if(!url){pbPay('view');return}
 if(!window.pdfjsLib){notify('The PDF viewer could not load. Use Open PDF in new tab.','err');if(!id.startsWith('up:'))window.open(url,'_blank');return}
 curPdf={id,page:1};
 $('#viewer-area').innerHTML=`<div class="viewer"><div><div class="row" style="justify-content:space-between;margin-bottom:8px"><h3 style="margin:0">${esc(pdfLabel(id))}</h3><div class="row">${id.startsWith('up:')?'':`<a class="btn btn-ghost btn-sm" href="${esc(url)}" target="_blank" rel="noopener">Open PDF in new tab</a>`}<button class="btn btn-ghost btn-sm" id="pv-close">Close</button></div></div><div class="pdfwrap" id="pdfwrap"><p style="color:#fff;padding:20px">Loading pages…</p></div></div>
 <div class="side"><div class="card"><h3>Notes on this PDF</h3><p class="small muted">Notes are tagged with the page you are on.</p><label class="f" for="pv-page">Page</label><input type="text" id="pv-page" inputmode="numeric" value="1"><textarea id="pv-note" rows="5" style="margin-top:8px" placeholder="Type a note about this page"></textarea><div class="row" style="margin-top:8px"><button class="btn btn-blue btn-sm" id="pv-save">Save note</button><button class="btn btn-ghost btn-sm" id="pv-flag">Review this page later</button></div></div><div class="list" id="pv-notes"></div></div></div>`;
 $('#viewer-area').scrollIntoView({behavior:'smooth'});
 renderPdfNotes();
 if(!url){$('#pdfwrap').innerHTML='<p style="color:#fff;padding:20px">This PDF is stored in another browser. Upload it again here to view it.</p>';return}
 try{const doc=await pdfjsLib.getDocument(url).promise;const wrap=$('#pdfwrap');wrap.innerHTML='';
  const io=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){const n=+en.target.dataset.p;if(!en.target.dataset.r){en.target.dataset.r=1;drawPage(doc,n,en.target)}if(curPdf){curPdf.page=n;const pi=$('#pv-page');if(pi&&document.activeElement!==pi)pi.value=n}}}),{root:wrap,threshold:.35});
  for(let i=1;i<=doc.numPages;i++){const c=document.createElement('canvas');c.dataset.p=i;c.width=612;c.height=792;wrap.appendChild(c);io.observe(c)}
  if(page)setTimeout(()=>{const c=wrap.querySelector(`canvas[data-p="${page}"]`);if(c)c.scrollIntoView()},300);
 }catch(e){$('#pdfwrap').innerHTML=`<p style="color:#fff;padding:20px">Could not show this PDF here. ${id.startsWith('up:')?'':'Use "Open PDF in new tab".'}</p>`}}
async function drawPage(doc,n,c){const p=await doc.getPage(n);const w=Math.min(1000,$('#pdfwrap').clientWidth-24)||800;const v0=p.getViewport({scale:1});const sc=w/v0.width*(window.devicePixelRatio||1);const v=p.getViewport({scale:sc});c.width=v.width;c.height=v.height;c.style.width=w+'px';await p.render({canvasContext:c.getContext('2d'),viewport:v}).promise}
function renderPdfNotes(){if(!curPdf||!$('#pv-notes'))return;const ns=Object.values(S.d.notes).filter(n=>n.ref&&n.ref.k==='pdf'&&n.ref.id===curPdf.id).sort((a,b)=>(a.ref.page||0)-(b.ref.page||0));
 $('#pv-notes').innerHTML=ns.map(n=>`<div class="nitem"><span class="ref" data-pg="${n.ref.page||1}">Page ${n.ref.page||1}</span><p style="-webkit-line-clamp:6">${esc(n.body)}</p></div>`).join('')||'<p class="small muted">No notes on this PDF yet.</p>'}
$('#viewer-area').addEventListener('click',e=>{
 if(e.target.id==='pv-close'){$('#viewer-area').innerHTML='';curPdf=null}
 if(e.target.id==='pv-save'){const b=$('#pv-note').value.trim();if(!b)return;const pg=parseInt($('#pv-page').value)||curPdf.page;const id=uid8();
  S.put('notes',id,{id,title:`${pdfLabel(curPdf.id)}, page ${pg}`,body:b,ref:{k:'pdf',id:curPdf.id,page:pg,label:`${pdfLabel(curPdf.id)}, page ${pg}`},sc:'pb',at:Date.now(),up:Date.now()});$('#pv-note').value='';renderPdfNotes();notify('Note saved.')}
 if(e.target.id==='pv-flag'){const pg=parseInt($('#pv-page').value)||curPdf.page;flag({k:'pdf',id:curPdf.id+'#'+pg,page:pg,label:`${pdfLabel(curPdf.id)}, page ${pg}`})}
 const pg=e.target.closest('[data-pg]');if(pg){const c=document.querySelector(`#pdfwrap canvas[data-p="${pg.dataset.pg}"]`);if(c)c.scrollIntoView({behavior:'smooth'})}});

// IndexedDB for uploaded PDFs (this browser only)
function idb(){return new Promise((res,rej)=>{try{const r=indexedDB.open('pbsc',1);r.onupgradeneeded=()=>r.result.createObjectStore('pdf');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}})}
async function idbPut(k,blob){try{const d=await idb();await new Promise((res,rej)=>{const t=d.transaction('pdf','readwrite');t.objectStore('pdf').put(blob,k);t.oncomplete=res;t.onerror=rej})}catch(e){}}
async function idbGet(k){try{const d=await idb();const b=await new Promise((res,rej)=>{const r=d.transaction('pdf').objectStore('pdf').get(k);r.onsuccess=()=>res(r.result);r.onerror=rej});return b?URL.createObjectURL(b):null}catch(e){return null}}

// ───────── uploads ─────────
let pending=null;
async function pdfText(file){if(!window.pdfjsLib)throw new Error('the PDF reader could not load');const doc=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;let out='';
 for(let i=1;i<=doc.numPages;i++){const p=await doc.getPage(i);const tc=await p.getTextContent();let lastY=null,line='';
  for(const it of tc.items){const y=Math.round(it.transform[5]);if(lastY!==null&&Math.abs(y-lastY)>2){out+=line+'\n';line=''}line+=(line&&!line.endsWith(' ')&&!it.str.startsWith(' ')?' ':'')+it.str;lastY=y}out+=line+'\n\n'}return out}
function parseQs(txt){const qs=[];let pos=0;
 for(let n=1;n<=300;n++){const re=new RegExp(`(^|\\n)\\s{0,8}${n}[.)]\\s+`,'g');re.lastIndex=pos;const m=re.exec(txt);if(!m){if(n===1)continue;break}qs.push({n,s:m.index+m[0].length});pos=re.lastIndex}
 return qs.map((x,i)=>{let b=txt.slice(x.s,i+1<qs.length?qs[i+1].s:txt.length).replace(new RegExp(`\\n\\s{0,8}${x.n+1}[.)]\\s*$`),'');
  const parts=('\n'+b).split(/\n\s*\(?([A-E])[).]\s+/);const c={};for(let j=1;j<parts.length-1;j+=2)c[parts[j]]=parts[j+1].replace(/\s+/g,' ').trim();
  return {n:x.n,q:parts[0].replace(/\s+/g,' ').trim(),c,a:'',x:''}}).filter(q=>q.q)}
function parseKey(txt){const k={};const re=/(^|\n)\s*(\d{1,3})[.)]?\s*(?:ANSWER\s*[:.]?\s*)?\(?([A-E])\)?(?=[\s.,:]|$)([^\n]*(?:\n(?!\s*\d{1,3}[.)]?\s*(?:ANSWER|\(?[A-E]\)?[\s.,:]))[^\n]*)*)/gi;let m;
 while((m=re.exec(txt)))if(!k[m[2]])k[m[2]]={a:m[3].toUpperCase(),x:(m[3]+m[4]).replace(/\s+/g,' ').trim().length>3?('('+m[3].toUpperCase()+')'+m[4]).replace(/\s+/g,' ').trim():''};return k}
async function readTable(file){const name=file.name.toLowerCase();let rows;
 if(name.endsWith('.csv')||name.endsWith('.txt')&&false){rows=csvRows(await file.text())}
 else{if(!window.XLSX)await new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';s.onload=res;s.onerror=rej;document.head.appendChild(s)});
  const wb=XLSX.read(await file.arrayBuffer());rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:''})}
 return rows.map((r,i)=>{const o={};for(const [k,v] of Object.entries(r))o[k.toLowerCase().trim()]=String(v??'').trim();const c={};
  ['a','b','c','d','e'].forEach(L=>{const v=o[L]||o['choice_'+L]||o['option_'+L];if(v)c[L.toUpperCase()]=v});
  const ans=(o.answer||o.correct||'').trim();const a=/^\(?[A-Ea-e]\)?$/.test(ans)?ans.replace(/[()]/g,'').toUpperCase():'';
  return {n:i+1,q:o.question||'',c,a:Object.keys(c).length?a:'',x:Object.keys(c).length?(o.explanation||o.hint||''):[ans,o.explanation||o.hint].filter(Boolean).join('\n\n'),ut:o.topic||''}}).filter(q=>q.q)}
function csvRows(t){const rows=[];let row=[],c='',q=false;for(let i=0;i<t.length;i++){const ch=t[i];if(q){if(ch==='"'&&t[i+1]==='"'){c+='"';i++}else if(ch==='"')q=false;else c+=ch}else if(ch==='"')q=true;else if(ch===','){row.push(c);c=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&t[i+1]==='\n')i++;row.push(c);rows.push(row);row=[];c=''}else c+=ch}
 if(c||row.length){row.push(c);rows.push(row)}const h=rows.shift()||[];return rows.filter(r=>r.some(x=>x.trim())).map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]??''])))}
$('#u-go').onclick=async()=>{const f=$('#u-q').files[0],k=$('#u-a').files[0];if(!f){notify('Choose a question file first.','warn');return}
 $('#u-prev').textContent='Reading…';
 try{let qs,isPdf=/\.pdf$/i.test(f.name);
  if(isPdf||/\.txt$/i.test(f.name)){const txt=isPdf?await pdfText(f):await f.text();qs=parseQs(txt);const key=parseKey(k?(/\.pdf$/i.test(k.name)?await pdfText(k):await k.text()):'');
    if(!k){const inl=parseKey(txt.split(/answer key|answers/i).slice(1).join('\n'));Object.assign(key,inl)}
    qs.forEach(q=>{if(key[q.n]){q.a=key[q.n].a;q.x=key[q.n].x}})}
  else qs=await readTable(f);
  if(!qs.length){$('#u-prev').innerHTML='No numbered questions were found. If this is a scanned PDF, it has no text to read; try a CSV instead.';return}
  const nm=$('#u-name').value.trim()||f.name.replace(/\.[^.]+$/,'');
  qs.forEach(q=>{if(!q.t){const s=(q.ut||'')+' '+q.q;q.t=GEN?((q.ut||'').trim()||nm):guessTopic(s)}});
  pending={file:isPdf?f:null,qs,name:nm};
  const wa=qs.filter(q=>q.a).length,wc=qs.filter(q=>Object.keys(q.c).length>1).length;
  $('#u-prev').innerHTML=`<p><b>${qs.length}</b> questions found, <b>${wc}</b> with choices, <b>${wa}</b> with an answer.</p>${wa?'':'<p class="notice" style="margin:8px 0">No answers were found, so you will check your own answers. Add an answer key file to grade automatically.</p>'}<div class="facts-box" style="max-height:240px;margin-top:8px">${qs.slice(0,3).map(q=>`<p><b>${q.n}.</b> ${esc(q.q.slice(0,200))}${Object.keys(q.c).length?'<br>'+Object.entries(q.c).map(([L,v])=>`(${L}) ${esc(v.slice(0,70))}`).join('<br>'):''}${q.a?`<br><b>Answer: ${esc(q.a)}</b>`:''}</p>`).join('')}</div><button class="btn btn-green" id="u-save" style="margin-top:10px">Save "${esc(pending.name)}"</button>`;
 }catch(e){$('#u-prev').textContent='Could not read that file: '+(e.message||e)}};
$('#u-prev').addEventListener('click',async e=>{if(e.target.id!=='u-save'||!pending)return;const id=uid8();
 if(pending.file)await idbPut(id,pending.file);
 await S.put('uploads',id,{name:pending.name,qs:pending.qs.map(({n,q,c,a,x,t})=>({n,q,c,a,x,t})),pdf:!!pending.file,gen:GEN,at:Date.now()});
 notify('Saved. Practise it on the Practice page, or study it as flashcards.');fillTopicSel();applyMode(true);renderOverall();pending=null;$('#u-prev').textContent='Saved.';$('#u-q').value='';$('#u-a').value='';$('#u-name').value='';fillSources();renderUploads()});
function renderUploads(){const us=Object.entries(S.d.uploads).filter(([i,u])=>upSide(u));
 $('#u-list').innerHTML=us.length?`<div class="tbl"><table class="stack"><thead><tr><th>Exam</th><th>Questions</th><th>Added</th><th></th></tr></thead><tbody>${us.map(([i,u])=>`<tr><td>${esc(u.name)}</td><td>${(u.qs||[]).length}</td><td>${fmtD(u.at)}</td><td><div class="row"><button class="btn btn-blue btn-sm" data-up="${i}">Practise</button><button class="btn btn-ghost btn-sm" data-upf="${i}">Flashcards</button>${u.pdf?`<button class="btn btn-ghost btn-sm" data-upv="${i}">View PDF with notes</button>`:''}<button class="btn btn-ghost btn-sm" data-upd="${i}">Delete</button></div></td></tr>`).join('')}</tbody></table></div>`:'None yet.'}
$('#u-list').addEventListener('click',e=>{const p=e.target.closest('[data-up]'),v=e.target.closest('[data-upv]'),d=e.target.closest('[data-upd]'),fc=e.target.closest('[data-upf]');
 if(fc){FC.deck='up:'+fc.dataset.upf;FC.view='study';FC.i=0;FC.list=null;go('flash')}
 if(p){fillSources();$('#p-src').value='u:'+p.dataset.up;$('#p-topic').value='all';go('practice');updCount()}
 if(v){go('exams');openPdf('up:'+v.dataset.upv)}
 if(d){const id=d.dataset.upd,u=S.d.uploads[id];S.del('uploads',id);renderUploads();fillSources();notify('Deleted.','',()=>{S.put('uploads',id,u);renderUploads();fillSources()})}});
const KW=[['ethics',/practitioner|disciplin|client|conflict|misconduct|attorney|agent/i],['reissue',/reissue|certificate of correction/i],['reexam',/reexamin|interference|inter partes|derivation/i],['restrict',/restriction|double patenting|terminal disclaimer|election/i],['ids',/information disclosure|duty of (candor|disclosure)|\bIDS\b/i],['appeals',/appeal|board|petition|PTAB/i],['issue',/issue fee|maintenance fee|patent term/i],['priority',/priority|PCT|provisional|continuation|foreign/i],['t103',/obvious|103/i],['t102',/anticipat|102|on sale|public use|prior art|novel/i],['t112',/112|indefinite|written description|enablement|claim/i],['oa',/office action|final rejection|amendment|extension of time|RCE/i],['filing',/fee|filing date|small entity|oath|declaration/i]];
function guessTopic(s){for(const [k,r] of KW)if(r.test(s))return k;return 'filing'}

// ───────── ask admin ─────────
let askMine=null;
function updAskCtx(){const row=$('#ask-ctx-row');let lbl='';
 if(curView==='practice'&&P&&P.qs[P.i])lbl='Attach the question I am on ('+qLabel(P.qs[P.i])+')';
 else if(curView==='videos'&&curVid)lbl='Attach the video I am watching';
 else if(curView==='exams'&&curPdf)lbl='Attach the PDF I am reading ('+pdfLabel(curPdf.id)+', page '+curPdf.page+')';
 row.hidden=!lbl;$('#ask-ctx-lbl').textContent=lbl}
function askCtx(){if($('#ask-ctx-row').hidden||!$('#ask-ctx').checked)return null;
 if(curView==='practice'&&P){const q=P.qs[P.i];return {k:'q',id:q.id,label:qLabel(q),text:q.q.slice(0,600)}}
 if(curView==='videos'&&curVid)return {k:'video',id:curVid.id,label:`${curVid.title} (${vPart(curVid)}) at ${fmtT($('#vid').currentTime)}`};
 if(curView==='exams'&&curPdf)return {k:'pdf',id:curPdf.id,label:`${pdfLabel(curPdf.id)}, page ${curPdf.page}`};return null}
$('#askbtn').onclick=()=>{const p=$('#askpanel');const o=p.classList.toggle('open');$('#askbtn').setAttribute('aria-expanded',o);$('#askbtn').textContent=o?'Close':'Ask admin';if(o){updAskCtx();setTimeout(()=>$('#ask-txt').focus(),30)}};
function initAsk(){try{S.db.doc('asks/'+U.id).onSnapshot(s=>{askMine=s.exists?s.data():null;renderAskMine()},()=>{})}catch(e){}}
function renderAskMine(){const it=(askMine&&askMine.items)||[];
 const loc=!S.db||!U.id;const all=loc?(PG().asks||[]):it;
 $('#ask-mine').innerHTML=all.length?'<h3 style="margin-top:14px">Your questions</h3>'+all.slice().reverse().map(x=>`<div class="thread"><div class="small muted">${fmtD(x.at)}${x.ctx?' · '+esc(x.ctx.label):''}</div>${esc(x.text)}${x.reply?`<div class="reply"><b>Admin:</b> ${esc(x.reply.text)}</div>`:`<div class="small muted">${loc?(x.contact?'Sent. The reply comes by email to '+esc(x.contact)+'.':'Sent. Leave an email next time so the admin can write back.'):'Waiting for a reply. The admin replies within '+CFG.replyHours+' hours.'}</div>`}</div>`).join(''):''}
$('#ask-send').onclick=async()=>{const text=$('#ask-txt').value.trim();if(!text){$('#ask-st').textContent='Type your question first.';return}
 const item={id:uid8(),text,ctx:askCtx(),contact:$('#ask-contact').value.trim(),at:Date.now()};
 if(!S.db||!U.id){
  if(CFG.notifyTopic||CFG.formspreeId){$('#ask-send').disabled=true;$('#ask-st').textContent='Sending…';
   const ok=await sendOutside(item);$('#ask-send').disabled=false;
   if(ok){const g=PG();g.asks=[...(g.asks||[]),item].slice(-30);savePG();$('#ask-txt').value='';$('#ask-st').textContent=`Sent. The admin replies within ${CFG.replyHours} hours${item.contact?', by email':''}.`;renderAskMine()}
   else $('#ask-st').textContent='Could not send right now. Check your connection and try again.';return}
  if(ADMIN_EMAIL){$('#ask-st').innerHTML=`Email your question to <b>${esc(ADMIN_EMAIL)}</b>. <button class="btn btn-ghost btn-sm" id="ask-copy">Copy question</button>`;$('#ask-copy').onclick=()=>navigator.clipboard.writeText(text+(item.ctx?'\n\n['+item.ctx.label+']':'')).then(()=>notify('Copied.')).catch(()=>{})}else $('#ask-st').textContent='Sending questions works on the Claude-hosted version of this site, when you are signed in. Your question was not sent.';return}
 $('#ask-send').disabled=true;$('#ask-st').textContent='Sending…';
 try{const ref=S.db.doc('asks/'+U.id);const s=await ref.get();const items=s.exists?[...(s.data().items||[])]:[];items.push(item);await ref.set({items,up:Date.now()});
  $('#ask-txt').value='';$('#ask-st').textContent=`Sent. The admin replies within ${CFG.replyHours} hours, and the reply shows up below.`;pingAdmin()}
 catch(e){$('#ask-st').textContent=e&&e.code==='invalid_argument'?'Your access to this page is view-only, so questions cannot be sent from here. Ask the person who shared it for Contributor access.':'Could not send right now. Try again in a minute.'}
 $('#ask-send').disabled=false};

// ───────── admin ─────────
let asksAll=[];
function initAdmin(db){if(!db)return;try{db.collection('asks').onSnapshot(async snap=>{asksAll=snap.docs.map(d=>({uid:d.id,...d.data()}));renderAdmin()},e=>{$('#a-list').textContent='Could not load questions.'})}catch(e){}
 $('#nw-go').onclick=async()=>{const t=$('#nw-t').value.trim(),b=$('#nw-b').value.trim(),u=$('#nw-u').value.trim();if(!t){notify('Add a headline.','warn');return}
  try{await db.collection('news').add({t,b,u:u.startsWith('https://')?u:'',at:Date.now()});$('#nw-t').value=$('#nw-b').value=$('#nw-u').value='';notify('Update posted.')}catch(e){notify('Could not post.','err')}}}
async function renderAdmin(){const all=[];asksAll.forEach(d=>(d.items||[]).forEach(x=>all.push({...x,uid:d.uid})));all.sort((a,b)=>(!!a.reply-!!b.reply)||b.at-a.at);
 let names={};try{if(U.user&&U.user.profiles)names=await U.user.profiles([...new Set(all.map(x=>x.uid))])}catch(e){}
 $('#a-list').innerHTML=all.length?all.map(x=>`<div class="thread"><div class="small muted">${esc((names[x.uid]&&names[x.uid].name)||'A student')} · ${fmtD(x.at)}${x.contact?' · reach at '+esc(x.contact):''}${x.ctx?' · '+esc(x.ctx.label):''}</div><p>${esc(x.text)}</p>${x.ctx&&x.ctx.text?`<div class="facts-box small">${esc(x.ctx.text)}</div>`:''}${x.reply?`<div class="reply"><b>Your reply:</b> ${esc(x.reply.text)}</div>`:`<textarea rows="2" data-rt="${esc(x.uid)}|${esc(x.id)}" placeholder="Write a reply"></textarea><button class="btn btn-blue btn-sm" data-rs="${esc(x.uid)}|${esc(x.id)}" style="margin-top:6px">Send reply</button>`}</div>`).join(''):'<p class="muted">No questions yet.</p>'}
$('#a-list').addEventListener('click',async e=>{const b=e.target.closest('[data-rs]');if(!b||!S.db)return;const [u,i]=b.dataset.rs.split('|');const ta=document.querySelector(`[data-rt="${CSS.escape(b.dataset.rs)}"]`);const txt=ta.value.trim();if(!txt)return;
 b.disabled=true;try{const ref=S.db.doc('asks/'+u);const s=await ref.get();if(!s.exists)return;const d=s.data();const items=(d.items||[]).map(x=>x.id===i?{...x,reply:{text:txt,at:Date.now()}}:x);await ref.set({...d,items});notify('Reply sent.')}catch(err){notify('Could not send the reply.','err');b.disabled=false}});
function loadNews(db){try{db.collection('news').orderBy('at','desc').limit(30).onSnapshot(s=>{
 $('#news-admin').innerHTML=s.docs.map(d=>{const x=d.data();return `<div class="card" style="padding:12px;margin-bottom:10px;border-left:4px solid var(--accent)"><div class="small muted">${fmtD(x.at)} · from the admin</div><b>${esc(x.t)}</b><p class="small">${esc(x.b||'')}</p>${x.u&&String(x.u).startsWith('https://')?`<a class="small" href="${esc(x.u)}" target="_blank" rel="noopener">Read more</a>`:''}${U.admin?`<button class="btn btn-ghost btn-sm" data-nd="${esc(d.id)}" style="margin-left:8px">Delete</button>`:''}</div>`}).join('')},()=>{})}catch(e){}
 $('#news-admin').addEventListener('click',e=>{const b=e.target.closest('[data-nd]');if(b)db.collection('news').doc(b.dataset.nd).delete().catch(()=>{})})}

// ───────── profile / username ─────────
let ME={name:''};
async function initProfile(){$('#me-edit').hidden=false;
 try{const d=await S.db.doc('data/users/'+U.id+'/profile').get();if(d.exists)ME={...d.data()}}catch(e){}
 if(!ME.name){try{const m=await U.user.me();ME.suggest=(m&&m.name)||''}catch(e){}}
 showMe();if(!ME.name&&!ME.skipped)openNameBox();else pubStats()}
function showMe(){$('#me-name').textContent=ME.name||'Signed in, no username yet';umRender();if(curView==='profile')renderProfile()}
function openNameBox(){$('#nb-name').value=ME.name||ME.suggest||'';$('#namebox').classList.add('open');setTimeout(()=>$('#nb-name').focus(),50)}
$('#me-edit').onclick=openNameBox;
$('#nb-skip').onclick=async()=>{$('#namebox').classList.remove('open');ME.skipped=true;try{await S.db.doc('data/users/'+U.id+'/profile').set({...ME})}catch(e){}};
$('#nb-save').onclick=async()=>{const n=$('#nb-name').value.trim().replace(/\s+/g,' ').slice(0,40);if(n.length<2){notify('Use at least 2 characters.','warn');return}
 ME={...ME,name:n};delete ME.skipped;try{await S.db.doc('data/users/'+U.id+'/profile').set(ME)}catch(e){}$('#namebox').classList.remove('open');showMe();pubStats();notify('Username saved.')};
// Summary the admin can read: username, totals by topic, missed questions. Never notes.
let pubBusy=false;
async function pubStats(){if(!S.db||!U.id||pubBusy)return;pubBusy=true;
 const by={},miss={};let c=0,w=0,last=0;
 for(const [qid,x] of Object.entries(S.d.stats)){const q=BYID[qid];if(!q)continue;const t=q.t;by[t]=by[t]||{c:0,w:0};by[t].c+=x.c;by[t].w+=x.w;c+=x.c;w+=x.w;if(x.w)miss[qid]=x.w;last=Math.max(last,x.t||0)}
 try{await S.db.doc('stats/'+U.id).set({name:ME.name||'',c,w,by,miss,last,up:Date.now()})}catch(e){}pubBusy=false}

// ───────── admin question editing (shared with every student) ─────────
// Edits live in cfg/qe_<id>, added questions in cfg/qa_<id>. Admin writes; everyone reads.
let QE={},QA={},QORIG={},QE_DB=null,QE_SEL=null;
const QFIELDS=['q','f','c','a','aa','e','m','nw','t','pl','mi','mt'];
function initQEdits(db){QE_DB=db;try{db.collection('cfg').onSnapshot(snap=>{const e={},a={};snap.docs.forEach(d=>{const x=d.data();if(d.id==='text'){TXT=x||{};applyTxt()}else if(d.id.startsWith('qe_'))e[d.id.slice(3)]=x;else if(d.id.startsWith('qa_'))a[d.id.slice(3)]=x});QE=e;QA=a;applyQEdits()},()=>{})}catch(e){}}
function applyQEdits(){if(!BANK.length&&!RETIRED.length){setTimeout(applyQEdits,500);return}
 // restore originals, then apply current edits
 for(const [id,o] of Object.entries(QORIG)){const q=BYID[id];if(q){QFIELDS.forEach(k=>delete q[k]);Object.assign(q,o)}}QORIG={};
 for(const [id,ed] of Object.entries(QE)){const q=BYID[id];if(!q)continue;QORIG[id]=Object.fromEntries(QFIELDS.filter(k=>k in q).map(k=>[k,q[k]]));QFIELDS.forEach(k=>{if(k in ed)q[k]=ed[k]});q.edited=ed.at||1}
 BANK=BANK.filter(q=>q.exam!=='adm');Object.keys(BYID).forEach(k=>{if(BYID[k].exam==='adm')delete BYID[k]});
 const add=Object.values(QA).filter(q=>q&&q.id&&q.q).sort((a,b)=>(a.at||0)-(b.at||0)).map((q,i)=>({...q,exam:'adm',n:i+1,law:'ok'}));
 BANK=BANK.concat(add);add.forEach(q=>BYID[q.id]=q);QMAP=null;
 $('#hbadge').textContent=BANK.length+' questions loaded';$('#s-q').textContent=BANK.length;fillSources();if(typeof updCount==='function')updCount();
 if(curView==='qedit')renderQEdit();if(P&&!P.done&&curView==='practice'){P.qs=P.qs.map(x=>BYID[x.id]||x);renderQ()}}
function qeList(){const f=($('#qe-q').value||'').trim().toLowerCase(),t=$('#qe-t').value,w=$('#qe-w').value;
 let qs=BANK.concat(RETIRED);if(t!=='all')qs=qs.filter(q=>q.t===t);if(w==='edited')qs=qs.filter(q=>QE[q.id]);if(w==='added')qs=qs.filter(q=>q.exam==='adm');
 if(f)qs=qs.filter(q=>q.id.toLowerCase().includes(f)||(q.q+' '+Object.values(q.c||{}).join(' ')+' '+(q.e||'')).toLowerCase().includes(f));return qs}
function renderQEdit(){const el=$('#qe-list');if(!el)return;if(!U.admin){el.innerHTML='<p class="muted">This page is for the site admin only.</p>';return}
 const qs=qeList();$('#qe-n').textContent=`${qs.length} question${qs.length===1?'':'s'} · ${Object.keys(QE).length} edited · ${Object.keys(QA).length} added by you`;
 el.innerHTML=qs.slice(0,60).map(q=>`<div class="thread"><div class="small muted">${esc(q.exam==='adm'?'Added by you':qLabel(q))} · ${esc(TN[q.t]||q.t)} · answer ${esc(q.a||'–')}${QE[q.id]?' · <span class="pill amber">edited</span>':''}${q.law==='old'?' · <span class="pill red">retired</span>':''}</div>${esc(q.q.slice(0,180))}${q.q.length>180?'…':''} <button class="btn btn-ghost btn-sm" data-qe="${esc(q.id)}">Edit</button></div>`).join('')+(qs.length>60?`<p class="small muted">Showing 60 of ${qs.length}. Search to narrow it down.</p>`:'')||'<p class="muted">No questions match.</p>'}
function qeForm(q,isNew){QE_SEL=isNew?null:q.id;const c=q.c||{};
 $('#qe-form').innerHTML=`<h3>${isNew?'Add a new question':'Edit '+esc(q.exam==='adm'?'your question':qLabel(q))}</h3>
 ${isNew?'':`<p class="small muted">Your changes replace what students see the next time their page loads (open pages update on their own). ${QE[q.id]?'This question has your edits. Press "Undo my edits" to go back to the original.':''}</p>`}
 <label class="f">Topic</label><select id="qe-ft">${TOPICS.map(t=>`<option value="${t.id}" ${q.t===t.id?'selected':''}>${esc(t.name)}</option>`).join('')}</select>
 <label class="f">Facts shared by several questions (optional)</label><textarea id="qe-ff" rows="2">${esc(q.f||'')}</textarea>
 <label class="f">Question</label><textarea id="qe-fq" rows="4">${esc(q.q||'')}</textarea>
 ${['A','B','C','D','E'].map(k=>`<label class="f">Choice ${k}${k==='E'?' (leave empty if there are only four)':''}</label><input type="text" id="qe-c${k}" value="${esc(c[k]||'')}">`).join('')}
 <label class="f">Correct answer</label><select id="qe-fa">${['A','B','C','D','E'].map(k=>`<option ${q.a===k?'selected':''}>${k}</option>`).join('')}</select><label class="f">Other answers the USPTO also accepted (optional, letters only, for example B or BE)</label><input id="qe-faa" value="${esc((q.aa||'').replace(q.a,''))}" maxlength="4" style="max-width:140px">
 <label class="f">Plain explanation shown after answering</label><textarea id="qe-fe" rows="3">${esc(q.e||'')}</textarea>
 <label class="f">Where in the MPEP</label><input type="text" id="qe-fm" value="${esc(q.m||'')}" placeholder="MPEP § 2152.01">
 <label class="f">Today's law note (optional)</label><textarea id="qe-fn" rows="2">${esc(q.nw||'')}</textarea>
 <label class="f">Plain words, shown by "Say it simply" (optional; keep every date and fact, and don't hint at the answer)</label><textarea id="qe-fp" rows="3">${esc(q.pl||'')}</textarea>
 <label class="f">Main idea, shown by the "Main idea" button (optional; one short, simple sentence with the key rule and the answer)</label><textarea id="qe-fmi" rows="2">${esc(q.mi||'')}</textarea>
 <label class="f">How to remember, shown by the "How to remember" button inside the main idea (optional; a short memory trick such as a picture, rhyme or number hook)</label><textarea id="qe-fmt" rows="2">${esc(q.mt||'')}</textarea>
 <div class="row" style="margin-top:12px"><button class="btn btn-blue" id="qe-save" data-new="${isNew?1:''}" data-id="${esc(q.id||'')}">${isNew?'Add for students':'Save for students'}</button>
 ${!isNew&&QE[q.id]?'<button class="btn btn-ghost" id="qe-undo">Undo my edits</button>':''}${!isNew&&q.exam==='adm'?'<button class="btn btn-red" id="qe-del">Delete this question</button>':''}<button class="btn btn-ghost" id="qe-cancel">Close</button></div>`;
 $('#qe-form').hidden=false;$('#qe-form').scrollIntoView({behavior:'smooth'})}
function qeRead(){const c={};['A','B','C','D','E'].forEach(k=>{const v=$('#qe-c'+k).value.trim();if(v)c[k]=v});
 return {t:$('#qe-ft').value,f:$('#qe-ff').value.trim(),q:$('#qe-fq').value.trim(),c,a:$('#qe-fa').value,aa:[...new Set($('#qe-faa').value.toUpperCase().replace(/[^A-E]/g,''))].filter(k=>k!==$('#qe-fa').value).join(''),e:$('#qe-fe').value.trim(),m:$('#qe-fm').value.trim(),nw:$('#qe-fn').value.trim(),pl:$('#qe-fp').value.trim(),mi:$('#qe-fmi').value.trim(),mt:$('#qe-fmt').value.trim()}}
async function qeSave(b){const x=qeRead();if(!x.q){notify('Type the question first.','warn');return}if(Object.keys(x.c).length<2){notify('Add at least two choices.','warn');return}if(!x.c[x.a]){notify(`The correct answer (${x.a}) has no text.`,'warn');return}
 if(!x.f)delete x.f;if(!x.nw)delete x.nw;if(!x.pl)delete x.pl;b.disabled=true;
 try{if(b.dataset.new){const id='adm-'+uid8();await QE_DB.doc('cfg/qa_'+id).set({...x,id,at:Date.now()});notify('Question added. Students see it under "Added by the admin" and in its topic.')}
  else{const id=b.dataset.id,orig=QORIG[id]||BYID[id];const diff={};QFIELDS.forEach(k=>{const a=JSON.stringify(x[k]??''),o=JSON.stringify(orig[k]??'');if(a!==o)diff[k]=x[k]??''});
   if(BYID[id]&&BYID[id].exam==='adm'){await QE_DB.doc('cfg/qa_'+id).set({...QA[id],...x,id,up:Date.now()})}
   else if(!Object.keys(diff).length&&!QE[id]){notify('Nothing changed.');b.disabled=false;return}
   else await QE_DB.doc('cfg/qe_'+id).set({...diff,at:Date.now()});notify('Saved. Students see the new wording when their page loads.')}
  $('#qe-form').hidden=true}catch(e){notify('Could not save. Check that you are signed in as the admin.','err')}b.disabled=false}
$('#v-qedit')&&$('#v-qedit').addEventListener('click',async e=>{const t=e.target;
 const ed=t.closest('[data-qe]');if(ed){qeForm(BYID[ed.dataset.qe],false);return}
 if(t.id==='qe-new')qeForm({t:'t102',c:{}},true);
 if(t.id==='qe-save')qeSave(t);
 if(t.id==='qe-cancel')$('#qe-form').hidden=true;
 if(t.id==='qe-undo'&&QE_SEL){try{await QE_DB.doc('cfg/qe_'+QE_SEL).delete();notify('Back to the original wording.');$('#qe-form').hidden=true}catch(e){notify('Could not undo.','err')}}
 if(t.id==='qe-del'&&QE_SEL){const id=QE_SEL,keep=QA[id];try{await QE_DB.doc('cfg/qa_'+id).delete();$('#qe-form').hidden=true;notify('Question deleted.','',()=>QE_DB.doc('cfg/qa_'+id).set(keep))}catch(e){notify('Could not delete.','err')}}});
['#qe-q','#qe-t','#qe-w'].forEach(sel=>{const el=$(sel);if(el)el.addEventListener(sel==='#qe-q'?'input':'change',renderQEdit)});

// ───────── admin: edit the site's own text (headings, paragraphs, FAQ answers) ─────────
// Each fixed piece of text gets a key like "v-start/p3". Changes live in cfg/text; the admin writes, everyone reads.
var TXT={},TXT_ON=false;
const TXT_SEL='h2,h3,h4,p,summary,li,label.f,.stat span';
function txtKeys(){if(txtKeys.done)return;txtKeys.done=1;
 document.querySelectorAll('main section.view').forEach(sec=>{const c={};sec.querySelectorAll(TXT_SEL).forEach(el=>{
  let up=el.parentElement,dyn=!!el.id;while(up&&up!==sec){if(up.id){dyn=true;break}up=up.parentElement}if(dyn)return; // skip anything inside a part the site redraws
  if(el.querySelector('input,select,textarea,button,svg,video,img')||!el.textContent.trim())return;
  if([...el.querySelectorAll('*')].some(ch=>!/^(B|I|EM|STRONG|A|BR|CODE)$/.test(ch.tagName)))return;
  const tag=el.tagName.toLowerCase();c[tag]=(c[tag]||0)+1;el.dataset.tk=sec.id+'/'+tag+c[tag];el.dataset.tko=el.innerHTML})})}
function txtClean(html){const t=document.createElement('template');t.innerHTML=html;
 const walk=n=>{[...n.childNodes].forEach(ch=>{if(ch.nodeType===3)return;if(ch.nodeType!==1){ch.remove();return}walk(ch);
  const tg=ch.tagName;if(/^(B|I|EM|STRONG|BR|CODE)$/.test(tg)){[...ch.attributes].forEach(a=>ch.removeAttribute(a.name));return}
  if(tg==='A'){const h=ch.getAttribute('href')||'';[...ch.attributes].forEach(a=>ch.removeAttribute(a.name));if(/^(https?:|#|mailto:)/i.test(h))ch.setAttribute('href',h);if(/^https?:/i.test(h)){ch.setAttribute('target','_blank');ch.setAttribute('rel','noopener')}return}
  ch.replaceWith(...ch.childNodes)})};walk(t.content);return t.innerHTML.replace(/&nbsp;/g,' ').trim()}
function applyTxt(){txtKeys();document.querySelectorAll('[data-tk]').forEach(el=>{const v=TXT[el.dataset.tk];const want=typeof v==='string'?txtClean(v):el.dataset.tko;if(el.innerHTML!==want&&document.activeElement!==el)el.innerHTML=want});renderTxtAdmin()}
function txtEdit(on){if(!U.admin)return;TXT_ON=on;txtKeys();document.body.classList.toggle('txt-edit',on);
 document.querySelectorAll('[data-tk]').forEach(el=>{if(on){el.setAttribute('contenteditable','true');el.setAttribute('spellcheck','true')}else{el.removeAttribute('contenteditable');el.removeAttribute('spellcheck')}});
 let bar=$('#txtbar');if(on&&!bar){bar=document.createElement('div');bar.id='txtbar';bar.className='txtbar';bar.innerHTML='<b>Editing site text.</b> <span>Click any heading or paragraph with a dashed outline and type. Each change saves when you click away.</span><button class="btn btn-blue btn-sm" id="txt-done">Done</button>';document.body.appendChild(bar);bar.querySelector('#txt-done').onclick=()=>txtEdit(false)}
 if(bar)bar.hidden=!on;renderTxtAdmin()}
async function txtSave(el){const k=el.dataset.tk;const v=txtClean(el.innerHTML);const orig=txtClean(el.dataset.tko);const next={...TXT};
 if(!v||v===orig)delete next[k];else next[k]=v;if(JSON.stringify(next)===JSON.stringify(TXT))return;
 try{await QE_DB.doc('cfg/text').set({...next});TXT=next;notify(v&&v!==orig?'Saved. Everyone sees the new text.':'Back to the original text.')}catch(e){notify('Could not save. Check that you are signed in as the admin.','err')}}
document.addEventListener('focusout',e=>{const el=e.target.closest&&e.target.closest('[data-tk][contenteditable]');if(el&&TXT_ON)txtSave(el)});
document.addEventListener('click',e=>{if(!TXT_ON)return;const el=e.target.closest('[data-tk][contenteditable]');if(el&&(el.tagName==='SUMMARY'||e.target.closest('a')))e.preventDefault()},true);
document.addEventListener('keydown',e=>{if(TXT_ON&&e.key==='Enter'&&e.target.closest&&e.target.closest('[data-tk][contenteditable]')&&!/^(P|LI)$/.test(e.target.tagName)){e.preventDefault();e.target.blur()}});
function renderTxtAdmin(){const el=$('#txt-list');if(!el)return;const ks=Object.keys(TXT||{}).filter(k=>typeof TXT[k]==='string');
 const b=$('#txt-toggle');if(b)b.textContent=TXT_ON?'Stop editing':'Edit text on the site';
 el.innerHTML=ks.length?`<p class="small muted">${ks.length} piece${ks.length>1?'s':''} of text changed:</p>`+ks.map(k=>{const o=document.querySelector(`[data-tk="${CSS.escape(k)}"]`);return `<div class="thread"><div class="small muted">${esc(VNAME[k.split('/')[0].slice(2)]||k.split('/')[0])}</div>${esc((o?o.textContent:TXT[k]).slice(0,140))} <button class="btn btn-ghost btn-sm" data-txtgo="${esc(k)}">Show</button><button class="btn btn-ghost btn-sm" data-txtreset="${esc(k)}">Put back the original</button></div>`}).join(''):'<p class="small muted">No text changed yet.</p>'}
var VNAME={start:'Start here',topics:'Study topics',videos:'Topic videos',patterns:'Exam patterns',practice:'Practice questions',flash:'Flashcards',exams:'Exam PDFs',notes:'My notes',review:'Review later',upload:'Upload an exam',mpep:'MPEP and updates',faq:'Help and FAQ',admin:'Admin inbox',stats:'Admin statistics',qedit:'Edit questions'};
document.addEventListener('click',async e=>{const t=e.target;if(!U.admin)return;
 if(t.id==='txt-toggle'){txtEdit(!TXT_ON);if(TXT_ON)notify('Go to any page and click the text you want to change.');return}
 const g=t.closest('[data-txtgo]');if(g){const k=g.dataset.txtgo;go(k.split('/')[0].slice(2));setTimeout(()=>{const o=document.querySelector(`[data-tk="${CSS.escape(k)}"]`);if(o){const d=o.closest('details');if(d)d.open=true;o.scrollIntoView({block:'center'});o.classList.add('txt-flash');setTimeout(()=>o.classList.remove('txt-flash'),1600)}},120);return}
 const r=t.closest('[data-txtreset]');if(r){const k=r.dataset.txtreset,old=TXT[k],next={...TXT};delete next[k];try{await QE_DB.doc('cfg/text').set(next);TXT=next;applyTxt();notify('Back to the original text.','',async()=>{await QE_DB.doc('cfg/text').set({...TXT,[k]:old})})}catch(err){notify('Could not save.','err')}}});

// ───────── admin statistics ─────────
let statsAll=[];
function initStats(db){try{db.collection('stats').onSnapshot(s=>{statsAll=s.docs.map(d=>({uid:d.id,...d.data()}));if(curView==='stats')renderStats()},()=>{})}catch(e){}}
$('#st-search')&&$('#st-search').addEventListener('input',()=>renderStats());
function renderStats(){renderTxtAdmin();if(!U.admin){$('#st-kpi').innerHTML='<p class="muted">This page is for the site admin only.</p>';$('#st-topics').innerHTML=$('#st-qs').innerHTML=$('#st-users').innerHTML='';return}
 const us=statsAll.filter(u=>u.c+u.w>0);const tot=us.reduce((a,u)=>a+u.c+u.w,0),ok=us.reduce((a,u)=>a+u.c,0);const wk=Date.now()-7*864e5;
 $('#st-kpi').innerHTML=[[statsAll.length,'people signed in to the site'],[us.length,'students who have practised'],[us.filter(u=>u.last>wk).length,'active in the last 7 days'],[tot.toLocaleString(),'answers given'],[tot?Math.round(ok/tot*100)+'%':'–','answered correctly overall']].map(([n,l])=>`<div class="card"><b style="font:600 30px Lora,serif">${esc(n)}</b><div class="small muted">${esc(l)}</div></div>`).join('');
 const bt={};us.forEach(u=>{for(const [t,x] of Object.entries(u.by||{})){bt[t]=bt[t]||{c:0,w:0,n:0};bt[t].c+=x.c;bt[t].w+=x.w;bt[t].n++}});
 const tr=Object.entries(bt).filter(([t,x])=>TN[t]&&x.c+x.w).map(([t,x])=>({t,...x,r:x.w/(x.c+x.w)})).sort((a,b)=>b.r-a.r);
 $('#st-topics').innerHTML=tr.length?tr.map(x=>{const p=Math.round(x.r*100);return `<div class="trow"><span>${esc(TN[x.t])}<br><span class="small muted">${x.c+x.w} answers · ${x.n} students</span></span><div class="bar"><i style="width:${p}%;background:${p>=50?'var(--red)':p>=30?'var(--amber)':'var(--green)'}"></i></div><span class="n">${p}% wrong</span></div>`}).join(''):'<p class="muted small">No answers yet.</p>';
 const mq={};us.forEach(u=>{for(const [q,n] of Object.entries(u.miss||{})){mq[q]=mq[q]||{n:0,s:0};mq[q].n+=n;mq[q].s++}});
 const top=Object.entries(mq).filter(([q])=>BYID[q]).sort((a,b)=>b[1].s-a[1].s||b[1].n-a[1].n).slice(0,12);
 $('#st-qs').innerHTML=top.length?top.map(([q,x])=>`<div class="thread"><div class="small muted">${esc(qLabel(BYID[q]))} · missed by ${x.s} student${x.s>1?'s':''} · answer ${esc(BYID[q].a)}</div>${esc(BYID[q].q.slice(0,160))}… <button class="btn btn-ghost btn-sm" data-stq="${esc(q)}">Open</button></div>`).join(''):'<p class="muted small">No misses yet.</p>';
 const f=($('#st-search').value||'').toLowerCase();
 const rows=statsAll.filter(u=>!f||(u.name||'').toLowerCase().includes(f)).sort((a,b)=>(b.last||b.up||0)-(a.last||a.up||0));renderBillAdmin();
 $('#st-users').innerHTML=rows.length?`<div class="tbl"><table class="stack"><thead><tr><th>Username</th><th>Answers</th><th>Correct</th><th>Weakest topic</th><th>Last active</th><th>Patent bar plan</th><th>Saving plan</th></tr></thead><tbody>${rows.map(u=>{const t=Object.entries(u.by||{}).filter(([k,x])=>TN[k]&&x.c+x.w>=3).sort((a,b)=>b[1].w/(b[1].c+b[1].w)-a[1].w/(a[1].c+a[1].w))[0];return `<tr><td>${esc(u.name||'No username yet')}</td><td>${u.c+u.w}</td><td>${u.c+u.w?Math.round(u.c/(u.c+u.w)*100)+'%':'–'}</td><td>${t?esc(TN[t[0]]):'–'}</td><td>${u.last?fmtD(u.last):'–'}</td>${['pb','proj'].map(pl=>{const x=subOf(SUBS_ALL[u.uid],pl);const lab=!x?'None':x.status==='comp'?'Free access':planOk(x)?'Paying':'Ended';return `<td>${lab} <button class="btn btn-ghost btn-sm" data-comp="${esc(u.uid)}" data-plan="${pl}">${x&&x.status==='comp'?'Remove free access':'Give free access'}</button></td>`}).join('')}</tr>`}).join('')}</tbody></table></div>`:'<p class="muted small">No students yet.</p>'}
$('#st-qs').addEventListener('click',e=>{const b=e.target.closest('[data-stq]');if(b){go('practice');startPractice([BYID[b.dataset.stq]],'study')}});

// ───────── video autoplay ─────────
let vQueue=[];
function buildQueue(startId,startTopic){const seq=[];const isE=startId.startsWith('emphasis-');if(isE)EMPH.forEach(e=>seq.push({v:e.id,t:e.topic}));TOPICS.forEach(t=>t.v.forEach(v=>seq.push({v,t:t.id})));if(!isE)EMPH.forEach(e=>seq.push({v:e.id,t:e.topic}));
 let i=seq.findIndex(x=>x.v===startId&&x.t===startTopic);if(i<0)i=seq.findIndex(x=>x.v===startId);
 let rest=seq.filter((x,j)=>j!==i&&!(x.v===startId));
 if($('#v-shuf').checked){for(let k=rest.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[rest[k],rest[j]]=[rest[j],rest[k]]}}
 else rest=seq.slice(i+1).filter(x=>x.v!==startId).concat(seq.slice(0,Math.max(0,i)).filter(x=>x.v!==startId));
 const seen=new Set([startId]);vQueue=rest.filter(x=>!seen.has(x.v)&&seen.add(x.v));showUpNext()}
function showUpNext(){const n=vQueue[0];const nx=n&&VIDEOS.find(v=>v.id===n.v);$('#v-upnext').textContent=$('#v-auto').checked&&nx?'Up next: '+nx.title+' ('+vPart(nx)+')':''}
$('#vid').addEventListener('ended',()=>{if(!$('#v-auto').checked)return;const n=vQueue.shift();if(n){playVideo(n.v,n.t,true,true);showUpNext()}});
$('#v-auto').addEventListener('change',showUpNext);
$('#v-shuf').addEventListener('change',()=>{if(curVid)buildQueue(curVid.id,curVid.topic)});
$('#v-all').onclick=()=>{if($('#v-shuf').checked){const r=VIDEOS[Math.floor(Math.random()*VIDEOS.length)];playVideo(r.id,r.topic,true)}else playVideo(VIDEOS[0].id,TOPICS[0].id,true)};

// ───────── progress, resume and study mode ─────────
function applyMode(quiet){const was=GEN;GEN=PG().mode==='gen';document.body.classList.toggle('gen',GEN);if(typeof pbGate==='function'&&typeof BANK!=='undefined')setTimeout(pbGate,0);
 const pn=prepName();$('#h-title').textContent=GEN?pn:'Patent Bar Prep';document.title=GEN?'Claim to Pass: '+pn:'Claim to Pass: Patent Bar Prep';const onPg=GEN&&isPage(curProj());document.body.classList.toggle('on-page',onPg);if($('#prep-nm')){$('#prep-nm').textContent=GEN?pn:'Patent bar prep';$('#prep-l').textContent=GEN&&!onPg?'My exam prep':'Exam page';$('#prep-all').hidden=!GEN||onPg;$('#prep-adm').innerHTML=onPg&&U.admin?'<div class="notice small" style="margin-top:8px">You are editing this exam page. Upload exams to it, then press Save page for students.<div class="row" style="margin-top:6px"><button class="btn btn-blue btn-sm" id="pg-save">Save page for students</button></div></div>':''}prepUrl();umRender();refreshCounts();
 const nu=Object.values(S.d.uploads).filter(upSide).reduce((a,u)=>a+(u.qs||[]).length,0);
 if(GEN)$('#hbadge').textContent=nu?nu+' of your questions loaded':'Upload an exam to begin';else if(BANK.length)$('#hbadge').textContent=PREVIEW?PREVIEW.total+' questions (free preview)':BANK.length+' questions loaded';
 if(was!==GEN||!quiet){fillSources();fillTopicSel();if(typeof updCount==='function'&&BANK)updCount();renderOverall();renderResume();if(curView==='start')renderProgress();if(curView==='flash'){FC.deck=null;renderFlash()}}
 if(GEN&&['videos','exams','mpep','topics'].includes(curView)&&!quiet)go('start')}
function setMode(m){const g=PG();if((g.mode||'pb')===m)return;g.mode=m;savePG();P=null;clearInterval(timerI);$('#p-area').innerHTML='';applyMode(false);
 notify(m==='gen'?'Opened '+prepName()+'.':'Back to your patent bar prep.')}
// ───────── exam preps: each one the user creates opens on its own page, under the name the user gave it ─────────
function prepName(){const c=typeof curProj==='function'?curProj():null;return (c&&S.d.projects[c]&&S.d.projects[c].name)||PG().projName||'My exam prep'}
function isPage(id){return /^c_/.test(String(id||''))}
function prepUrl(){if(!PREP_URL_DONE&&PREP_AT_LOAD)return;try{const u=new URL(location.href),c=GEN?(curProj()||'local'):null;if((u.searchParams.get('prep')||null)===c)return;if(c)u.searchParams.set('prep',c);else u.searchParams.delete('prep');history.replaceState(history.state,'',u)}catch(e){}}
// a link with ?prep=<id> opens that exam prep's page
// (the site's own address opens the patent bar prep; ?prep=local is an exam prep not saved to the account)
var PREP_AT_LOAD=(()=>{try{return new URL(location.href).searchParams.get('prep')}catch(e){return null}})(),PREP_URL_DONE=false;
function prepFromUrl(remote){if(PREP_URL_DONE)return;const id=PREP_AT_LOAD;
 if(!id){PREP_URL_DONE=true;if(GEN){PG().mode='pb';savePG();applyMode(false)}return}
 if(id==='local'){PREP_URL_DONE=true;if(!curProj()&&!GEN){PG().mode='gen';savePG();applyMode(false)}else prepUrl();return}
 if(id===PG().proj){PREP_URL_DONE=true;if(!GEN){PG().mode='gen';savePG();applyMode(false)}else prepUrl();return}
 if(isPage(id)){if(!PAGES_IN)return;PREP_URL_DONE=true;if(pageOk(id.slice(2))&&S.db)pjGo('page',id.slice(2));else{prepUrl();go('home');notify('Get access to that exam page to open it.','warn')}return}
 if(S.d.projects[id]&&canSave()){PREP_URL_DONE=true;pjGo('open',id);return}
 if(remote){PREP_URL_DONE=true;prepUrl()}}
function enterPrep(){P=null;clearInterval(timerI);$('#p-area').innerHTML='';PG().mode='gen';savePG();applyMode(false);go('start')}
function leavePrep(){setMode('pb');go('start')}
$('#prep-back')&&($('#prep-back').onclick=leavePrep);
// ───────── Claim to Pass home: the exam pages the admin makes (each with its own price) and the student's own exam preps ─────────
function pageOk(id){const p=PAGES.find(x=>x.id===id);return U.admin||!!(p&&!(+p.price>=0.5))||planOk(subOf(SUB,'c_'+id))}
function pagePrice(p){return +p.price>=0.5?money(+p.price)+' a month':'Free'}
function openPb(){if(GEN)setMode('pb');go('start')}
async function openPage(id){if(!pageOk(id)){notify('Get access to open this exam page.','warn');return}if(!S.db){notify('Sign in to open this exam page.','warn');return}if(curProj()==='c_'+id){enterPrep();return}await pjGo('page',id)}
function renderHome(){const el=$('#home-pages');if(!el)return;const A=window.PB_ACCOUNT,live=!!(A&&A.checkout),inn=!!(A&&A.signedIn&&A.signedIn());
 const cards=[];const pbIn=pbOk();
 cards.push(`<div class="hp"><h4>Patent bar prep</h4><div class="hp-p">${BILL.pbOn===false?'Free':esc(pbPriceTxt())}</div><div class="hp-d">The USPTO registration exam: topic videos, ${BANK.length||845} practice questions from past exams, predicted questions, flashcards and four timed final exams.</div><div class="row"><button class="btn btn-blue btn-sm" data-home-open="pb">Open</button><span class="pill ${pbIn?'green':'amber'}">${pbIn?(U.admin?'Admin':'You have access'):(+BILL.pbFree>0?BILL.pbFree+' free questions to try':'Not subscribed')}</span></div></div>`);
 PAGES.filter(p=>p.on||U.admin).forEach(p=>{const ok=pageOk(p.id),ed=U.admin&&HP_EDIT===p.id;
  let btns=ok?`<button class="btn btn-blue btn-sm" data-home-open="c_${p.id}">Open</button>`:(!live?'<span class="small muted">Payments open on the site\'s own web address.</span>':`<button class="btn btn-blue btn-sm" data-plan-buy="c_${p.id}">${inn?'Get access for '+money(+p.price)+' a month':'Sign in to get access'}</button>`);
  const st=U.admin?`<span class="pill ${p.on?'green':'amber'}">${p.on?'Shown to students':'Hidden from students'}</span>`:ok?'<span class="pill green">You have access</span>':'';
  cards.push(`<div class="hp"><h4>${esc(p.name)}</h4><div class="hp-p">${esc(pagePrice(p))}</div><div class="hp-d">${esc(p.desc||'')}${p.nq?` <span class="small muted">${p.nq} questions.</span>`:''}</div><div class="row">${btns}${st}${U.admin?`<button class="btn btn-ghost btn-sm" data-home-edit="${p.id}">${ed?'Close':'Edit'}</button>`:''}</div>${ed?`<div class="hp-ed"><label class="f" for="hp-n">Name</label><input type="text" id="hp-n" maxlength="60" value="${esc(p.name)}"><label class="f" for="hp-d">Description</label><textarea id="hp-d" rows="2" maxlength="300">${esc(p.desc||'')}</textarea><label class="f" for="hp-pr">Price a month (0 for free)</label><input type="number" id="hp-pr" min="0" max="999" step="0.01" value="${+p.price||0}"><label class="chk"><input type="checkbox" id="hp-on" ${p.on?'checked':''}> Show to students on the home page</label><div class="row"><button class="btn btn-blue btn-sm" data-home-save="${p.id}">Save</button><button class="btn btn-ghost btn-sm" data-home-del="${p.id}">${HP_DEL===p.id?'Press again to delete':'Delete page'}</button></div></div>`:''}</div>`)});
 el.innerHTML=cards.join('');
 const ad=$('#home-adm');if(ad)ad.innerHTML=U.admin?`<div class="card" style="margin-top:14px"><h3 style="margin:0">Create an exam page</h3><p class="small muted" style="margin:4px 0 8px">Only you can make and edit exam pages. Each one gets its own price. After you create it, it opens so you can upload its exams; press Save page for students when it is ready, then tick Show to students.</p><div class="hp-ed" style="max-width:560px"><label class="f" for="hpn-n">Name</label><input type="text" id="hpn-n" maxlength="60" placeholder="For example: FE Civil exam"><label class="f" for="hpn-d">Description</label><textarea id="hpn-d" rows="2" maxlength="300" placeholder="What the page covers"></textarea><label class="f" for="hpn-pr">Price a month (0 for free)</label><input type="number" id="hpn-pr" min="0" max="999" step="0.01" value="30"><div class="row"><button class="btn btn-blue btn-sm" id="hpn-go">Create and open</button></div></div></div>`:'';
 const mi=$('#home-mine');if(mi){const ps=Object.entries(S.d.projects).filter(([k])=>!isPage(k)).sort((a,b)=>(b[1].up||0)-(a[1].up||0)),cur=curProj(),loose=!cur&&(!wsEmpty()||!!PG().projName);
  const rows=[];if(loose)rows.push(`<div class="hm-row"><div><b>${esc(prepName())}</b> <span class="small muted">Not saved to your account</span></div><button class="btn btn-blue btn-sm" data-home-prep="loose">Open</button></div>`);
  ps.forEach(([i,p])=>rows.push(`<div class="hm-row"><div><b>${esc(p.name)}</b> <span class="small muted">${p.nq||0} questions</span></div><button class="btn btn-blue btn-sm" data-home-prep="${i}">Open</button></div>`));
  mi.innerHTML=rows.join('')+`<a class="btn btn-ghost btn-sm" href="#preps">${rows.length?'Manage or create exam preps':'Create an exam prep'}</a>`}}
async function savePageList(L){await S.db.doc('cfg/pages').set({list:L,up:Date.now()})}
$('#v-home')&&$('#v-home').addEventListener('click',async e=>{const t=e.target;if(t.disabled)return;
 const o=t.closest('[data-home-open]');if(o){const k=o.dataset.homeOpen;if(k==='pb')openPb();else await openPage(k.slice(2));return}
 const pr=t.closest('[data-home-prep]');if(pr){const k=pr.dataset.homePrep;if(k==='loose'||k===curProj())enterPrep();else if(!canSave())go('preps');else await pjGo('open',k);return}
 const ed=t.closest('[data-home-edit]');if(ed){HP_EDIT=HP_EDIT===ed.dataset.homeEdit?null:ed.dataset.homeEdit;HP_DEL=null;renderHome();return}
 const sv=t.closest('[data-home-save]');if(sv&&U.admin){const id=sv.dataset.homeSave,n=$('#hp-n').value.trim().replace(/\s+/g,' ').slice(0,60),pr=Math.round((parseFloat($('#hp-pr').value)||0)*100)/100;
  if(n.length<2){notify('Give the page a name.','warn');return}if(pr&&!(pr>=0.5&&pr<=999)){notify('Set a price between 0.50 and 999, or 0 for free.','warn');return}
  try{await savePageList(PAGES.map(p=>p.id===id?{...p,name:n,desc:$('#hp-d').value.trim().slice(0,300),price:pr,on:$('#hp-on').checked}:p));HP_EDIT=null;notify('Saved. A new price applies to new subscribers.')}catch(err){notify('Could not save.','err')}return}
 const dl=t.closest('[data-home-del]');if(dl&&U.admin){const id=dl.dataset.homeDel;if(HP_DEL!==id){HP_DEL=id;renderHome();return}
  try{await savePageList(PAGES.filter(p=>p.id!==id));try{await S.db.doc('pages/'+id).delete()}catch(e){}HP_DEL=HP_EDIT=null;notify('Exam page deleted.')}catch(err){notify('Could not delete.','err')}return}
 if(t.id==='hpn-go'&&U.admin){const n=$('#hpn-n').value.trim().replace(/\s+/g,' ').slice(0,60),pr=Math.round((parseFloat($('#hpn-pr').value)||0)*100)/100;
  if(n.length<2){notify('Give the page a name.','warn');return}if(pr&&!(pr>=0.5&&pr<=999)){notify('Set a price between 0.50 and 999, or 0 for free.','warn');return}
  const id=Math.random().toString(36).slice(2,8)+Date.now().toString(36).slice(-4);
  try{await savePageList([...PAGES,{id,name:n,desc:$('#hpn-d').value.trim().slice(0,300),price:pr,on:false,at:Date.now()}]);PAGES=[...PAGES.filter(p=>p.id!==id),{id,name:n,price:pr,on:false}];await pjGo('page',id);go('upload')}catch(err){notify('Could not create the page.','err')}}});
// admin: save the exams in this page's workspace for students
async function savePage(){const id=String(curProj()||'').slice(2);if(!U.admin||!isPage(curProj()))return;
 const up=Object.fromEntries(wsUps().map(([i,u])=>{const {page,...r}=u;return [i,r]}));const vs=Object.entries(wsSnap().vids),vids=Object.fromEntries(vs.filter(([i,v])=>v.url).map(([i,v])=>{const {page,...r}=v;return [i,r]})),skipped=vs.length-Object.keys(vids).length;
 try{await S.db.doc('pages/'+id).set({uploads:up,vids,at:Date.now()});if(skipped)notify(skipped+' video'+(skipped>1?'s were':' was')+' uploaded as a file, which stays in your browser. Add it as a link (YouTube, Vimeo or a video address) so students can watch it.','warn');await savePageList(PAGES.map(p=>p.id===id?{...p,ne:Object.keys(up).length,nq:Object.values(up).reduce((a,u)=>a+(u.qs||[]).length,0),up:Date.now()}:p));notify('Saved. Students with access see these exams now.')}catch(e){notify('Could not save the page. If it is very large, split it into smaller exams.','err')}}
document.addEventListener('click',e=>{if(e.target.id==='pg-save')savePage()});
// ───────── videos in an exam prep: a link (works on every device) or a file kept in this browser ─────────
function vidEmbed(u){try{const x=new URL(u);if(x.protocol!=='https:')return null;const h=x.hostname.replace(/^www\.|^m\./,'');
 let y=null;if(h==='youtu.be')y=x.pathname.slice(1);else if(/(^|\.)youtube\.com$/.test(h))y=x.searchParams.get('v')||(x.pathname.match(/\/(embed|shorts|live)\/([\w-]{6,})/)||[])[2];
 if(y&&/^[\w-]{6,20}$/.test(y))return {k:'frame',src:'https://www.youtube-nocookie.com/embed/'+y};
 const v=h==='vimeo.com'&&(x.pathname.match(/^\/(\d{5,})/)||[])[1];if(v)return {k:'frame',src:'https://player.vimeo.com/video/'+v};
 if(/\.(mp4|webm|ogg|ogv|mov|m4v)$/i.test(x.pathname))return {k:'video',src:x.href};return {k:'link',src:x.href}}catch(e){return null}}
let MV_OPEN=null;
async function renderMyVids(){const el=$('#mv-list');if(!el)return;const canAdd=!isPage(curProj())||U.admin;$('#mv-add').hidden=!canAdd;
 $('#mv-h').textContent=prepName()+': videos';
 const vs=Object.entries(S.d.vids||{}).filter(([i,v])=>v&&v.gen).sort((a,b)=>(a[1].at||0)-(b[1].at||0));
 if(!vs.length){el.innerHTML=`<p class="muted">${canAdd?'No videos yet. Add one above.':'No videos on this page yet.'}</p>`;return}
 el.innerHTML=vs.map(([i,v])=>`<div class="card mv" style="margin-bottom:12px"><div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap"><b>${esc(v.name)}</b><div class="row">${v.url?'':'<span class="pill">In this browser only</span>'}<button class="btn btn-ghost btn-sm" data-mv-play="${i}">${MV_OPEN===i?'Close':'Watch'}</button>${canAdd?`<button class="btn btn-ghost btn-sm" data-mv-del="${i}">Delete</button>`:''}</div></div><div class="mv-p" id="mvp-${i}"></div></div>`).join('');
 if(MV_OPEN&&S.d.vids[MV_OPEN]){const v=S.d.vids[MV_OPEN],box=$('#mvp-'+MV_OPEN);
  if(v.url){const e=vidEmbed(v.url);box.innerHTML=!e?'':e.k==='frame'?`<div class="mv-f"><iframe src="${esc(e.src)}" title="${esc(v.name)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe></div><p class="small muted" style="margin-top:6px">Not playing here? <a href="${esc(v.url)}" target="_blank" rel="noopener">Open the video in a new tab</a>.</p>`:e.k==='video'?`<video controls playsinline preload="metadata" src="${esc(e.src)}"></video>`:`<p><a class="btn btn-blue btn-sm" href="${esc(e.src)}" target="_blank" rel="noopener">Open the video</a></p>`}
  else{const u=await idbGet('vid:'+MV_OPEN);box.innerHTML=u?`<video controls playsinline preload="metadata" src="${u}"></video>`:'<p class="small">This video file is stored in another browser. Add it again here, or add it as a link so it plays on every device.</p>'}}}
$('#v-myvids')&&$('#v-myvids').addEventListener('click',async e=>{const t=e.target;
 const p=t.closest('[data-mv-play]');if(p){MV_OPEN=MV_OPEN===p.dataset.mvPlay?null:p.dataset.mvPlay;renderMyVids();return}
 const d=t.closest('[data-mv-del]');if(d){const id=d.dataset.mvDel,v=S.d.vids[id];await S.del('vids',id);if(MV_OPEN===id)MV_OPEN=null;renderMyVids();notify('Video deleted.','',async()=>{await S.put('vids',id,v);renderMyVids()});return}
 if(t.id==='mv-go'){if(isPage(curProj())&&!U.admin)return;const name=$('#mv-name').value.trim().replace(/\s+/g,' ').slice(0,80),url=$('#mv-url').value.trim(),f=$('#mv-file').files[0];
  if(!url&&!f){notify('Paste a video link or choose a video file.','warn');return}
  if(url&&!vidEmbed(url)){notify('Use a full https:// link, such as a YouTube or Vimeo address.','warn');return}
  if(!url&&f&&!/^video\//.test(f.type||'')){notify('That file is not a video.','warn');return}
  const id='v'+uid8(),nm=name||(f?f.name.replace(/\.[^.]+$/,''):'Video');
  if(!url){await idbPut('vid:'+id,f)}
  await S.put('vids',id,{name:nm,...(url?{url}:{local:1,size:f.size}),gen:true,at:Date.now()});
  $('#mv-name').value='';$('#mv-url').value='';$('#mv-file').value='';MV_OPEN=id;renderMyVids();notify(url?'Video added.':'Video added. A file stays in this browser; add a link to watch it on other devices.')}});
// ───────── account menu in the header: Profile, Patent bar prep, Other exams, Sign in or Sign out ─────────
function acctEmail(){const A=window.PB_ACCOUNT;try{return (A&&A.email&&A.email())||''}catch(e){return ''}}
function umRender(){const b=$('#um-btn');if(!b)return;const A=window.PB_ACCOUNT,inn=!!(A&&A.signedIn&&A.signedIn()),em=acctEmail(),nm=(ME&&ME.name)||(em?em.split('@')[0]:'')||'';
 $('#um-av').textContent=(nm||'?').trim().charAt(0).toUpperCase()||'?';$('#um-nm').textContent=nm||'Account';
 $('#um-who').innerHTML=`<b>${esc(nm||(U.id?'No username yet':'Guest'))}</b>${esc(em||(U.id?'Signed in':'Progress saved in this browser'))}`;
 $('#um-pb').hidden=!GEN;$('#um-in').hidden=!A||inn;$('#um-out').hidden=!(A&&inn&&A.signOut);$('#um-list .um-sep').hidden=$('#um-in').hidden&&$('#um-out').hidden}
function umOpen(o){const l=$('#um-list'),b=$('#um-btn');if(!l)return;if(o)umRender();l.hidden=!o;b.setAttribute('aria-expanded',o?'true':'false');if(o){const f=l.querySelector('.um-i:not([hidden])');f&&f.focus()}}
$('#um-btn')&&$('#um-btn').addEventListener('click',e=>{e.stopPropagation();umOpen($('#um-list').hidden)});
document.addEventListener('click',e=>{if(!e.target.closest('#umenu'))umOpen(false)});
$('#um-list')&&$('#um-list').addEventListener('click',e=>{const t=e.target.closest('.um-i');if(!t)return;umOpen(false);
 if(t.id==='um-pb')leavePrep();if(t.id==='um-in'&&window.PB_ACCOUNT)window.PB_ACCOUNT.open('in');if(t.id==='um-out'&&window.PB_ACCOUNT&&window.PB_ACCOUNT.signOut)window.PB_ACCOUNT.signOut()});
$('#umenu')&&$('#umenu').addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#um-list').hidden){umOpen(false);$('#um-btn').focus()}
 if((e.key==='ArrowDown'||e.key==='ArrowUp')&&!$('#um-list').hidden){const it=[...document.querySelectorAll('#um-list .um-i:not([hidden])')];let i=it.indexOf(document.activeElement);i=(i+(e.key==='ArrowDown'?1:-1)+it.length)%it.length;it[i].focus();e.preventDefault()}});
addEventListener('pb-auth',()=>{umRender();if(curView==='profile')renderProfile()});
// ───────── profile page ─────────
function renderProfile(){const el=$('#pf-body');if(!el)return;const A=window.PB_ACCOUNT,inn=!!(A&&A.signedIn&&A.signedIn()),em=acctEmail(),nm=(ME&&ME.name)||'';
 const st=S.d.stats,pbq=BANK.filter(q=>st[q.id]),c=pbq.reduce((a,q)=>a+(st[q.id].c||0),0),w=pbq.reduce((a,q)=>a+(st[q.id].w||0),0);
 const vw=VIDEOS.filter(v=>(PG().watched||{})[v.id]).length,fs=[1,2,3,4].map(n=>S.d.finals[n]).filter(Boolean),best=fs.length?Math.max(...fs.map(f=>Math.round(f.best/f.n*100))):null;
 const days=PG().days||{},dn=Object.keys(days).length,ms=Object.values(days).reduce((a,x)=>a+(+x||0),0);
 let streak=0;for(let i=0;i<400;i++){const d=new Date(Date.now()-i*864e5).toLocaleDateString('en-CA');if(days[d])streak++;else if(i>0)break}
 const ed=PG().examDate||'',left=ed?Math.ceil((new Date(ed+'T09:00')-Date.now())/864e5):null;
 const np=Object.keys(S.d.projects).filter(k=>!isPage(k)).length,loose=!curProj()&&(!wsEmpty()||!!PG().projName),nn=Object.values(S.d.notes).filter(x=>scOf(x)==='pb').length,nr=Object.values(S.d.review).filter(x=>scOf(x)==='pb').length;
 const stat=(v,l)=>`<div class="pf-stat"><b>${v}</b><span>${l}</span></div>`;
 el.innerHTML=`<div class="card"><div class="pf-top"><div class="pf-av" aria-hidden="true">${esc((nm||em||'?').charAt(0).toUpperCase())}</div><div style="flex:1;min-width:200px"><h3 style="margin:0">${esc(nm||(U.id?'No username yet':'Guest'))}</h3><p class="small muted" style="margin:2px 0 0">${esc(em||(U.id?'Signed in':'Not signed in. Your progress is saved in this browser only.'))}</p></div>
  <div class="row">${U.id?`<button class="btn btn-ghost btn-sm" id="pf-name">${nm?'Change username':'Choose a username'}</button>`:''}${A&&!inn?'<button class="btn btn-blue btn-sm" id="pf-in">Sign in or create account</button>':''}${A&&inn&&A.signOut?'<button class="btn btn-ghost btn-sm" id="pf-out">Sign out</button>':''}</div></div>
  ${U.id?'<p class="small muted" style="margin-top:10px">Your username is what the admin sees next to your scores. Nobody else sees your notes or progress.</p>':''}</div>
 <div class="card" style="margin-top:16px"><h3>My exam date</h3><p class="small muted">Set the day you sit the patent bar and the countdown shows here.</p>
  <div class="row" style="margin-top:8px;gap:8px;flex-wrap:wrap;align-items:center"><input type="date" id="pf-date" value="${esc(ed)}" aria-label="Exam date"><button class="btn btn-blue btn-sm" id="pf-date-s">Save date</button>${ed?'<button class="btn btn-ghost btn-sm" id="pf-date-x">Clear</button>':''}</div>
  ${ed?`<p style="margin-top:10px"><b>${left>1?left+' days to go':left===1?'1 day to go':left===0?'Your exam is today. Good luck!':'Your exam date has passed.'}</b> <span class="small muted">${esc(fmtD(new Date(ed+'T09:00')))}</span></p>`:''}</div>
 <div class="card" style="margin-top:16px"><h3>My patent bar progress</h3><div class="pf-grid">${stat(pbq.length+' of '+(BANK.length||'…'),'questions tried')}${stat(c+w?Math.round(c/(c+w)*100)+'%':'–','answers right')}${stat(vw+' of '+VIDEOS.length,'videos watched')}${stat(best===null?'–':best+'%','best final exam')}${stat(dn,'days studied')}${stat(streak,'day streak')}${stat(ms?fmtH(ms):'–','time studied')}${stat(nn,'notes')}${stat(nr,'in Review later')}</div></div>
 <div class="card" style="margin-top:16px"><h3>My exam pages</h3><p class="small muted">The Claim to Pass exam pages you have.</p>${[['pb','Patent bar prep',pbOk()&&(U.admin||BILL.pbOn===false||planOk(subOf(SUB,'pb')))||BANK.some(q=>st[q.id])],...PAGES.filter(p=>p.on||U.admin).map(p=>['c_'+p.id,p.name,pageOk(p.id)&&(U.admin||planOk(subOf(SUB,'c_'+p.id))||!!S.d.projects['c_'+p.id]||curProj()==='c_'+p.id)])].filter(x=>x[2]).map(([k,n])=>`<div class="hm-row"><b>${esc(n)}</b><button class="btn btn-blue btn-sm" data-pf-open="${k}">Open</button></div>`).join('')||'<p class="small">None yet. <a href="#home">See the exam pages</a>.</p>'}</div>
 <div class="card" style="margin-top:16px"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><div><h3 style="margin:0">Other exams</h3><p class="small muted" style="margin:4px 0 0">${np?np+' saved exam prep'+(np>1?'s':'')+(loose?', plus '+esc(prepName())+', not saved to your account':''):loose?esc(prepName())+', not saved to your account':'No exam preps yet.'}</p></div><a class="btn btn-ghost btn-sm" href="#preps">Open Other exams</a></div></div>`;
 renderPlans()}
$('#pf-body')&&$('#pf-body').addEventListener('click',e=>{const t=e.target;const po=t.closest('[data-pf-open]');if(po){const k=po.dataset.pfOpen;if(k==='pb')openPb();else openPage(k.slice(2));return}
 if(t.id==='pf-name')openNameBox();if(t.id==='pf-in')window.PB_ACCOUNT.open('in');if(t.id==='pf-out')window.PB_ACCOUNT.signOut();
 if(t.id==='pf-date-s'){const v=$('#pf-date').value;if(!/^\d{4}-\d\d-\d\d$/.test(v)){notify('Pick a date first.','warn');return}PG().examDate=v;savePG();renderProfile();notify('Exam date saved.')}
 if(t.id==='pf-date-x'){delete PG().examDate;savePG();renderProfile()}});

function bar(p,lbl,sub){p=Math.max(0,Math.min(100,Math.round(p)));return `<div class="ovrow"><div class="row" style="justify-content:space-between"><b class="small">${esc(lbl)}</b><span class="small muted">${esc(sub)}</span></div><div class="bar"><i style="width:${p}%"></i></div></div>`}
function renderOverall(){const el=$('#overall');if(!el)return;const st=S.d.stats;let parts=[];
 if(!GEN){const tried=BANK.filter(q=>st[q.id]).length,tot=BANK.length||800;const right=BANK.filter(q=>st[q.id]&&st[q.id].c>0).length;
  const w=PG().watched||{},vw=VIDEOS.filter(v=>w[v.id]).length;const fd=[1,2,3,4].filter(n=>S.d.finals[n]).length;
  parts=[[tried/tot,'Questions tried',`${tried} of ${tot}`],[right/tot,'Questions answered right at least once',`${right} of ${tot}`],[vw/VIDEOS.length,'Videos watched',`${vw} of ${VIDEOS.length}`],[fd/4,'Final exams taken',`${fd} of 4`]]}
 else{const qs=allQs().filter(q=>q.exam.startsWith('u:'));const tried=qs.filter(q=>st[q.id]).length;const cards=deckList().flatMap(d=>d.cards());const kn=cards.filter(c=>(CM()[c.k]||0)>0).length;
  parts=[[qs.length?tried/qs.length:0,'Questions tried',`${tried} of ${qs.length}`],[cards.length?kn/cards.length:0,'Flashcards known',`${kn} of ${cards.length}`]]}
 const all=parts.reduce((a,x)=>a+x[0],0)/parts.length*100;
 const ovh=`<div class="ovtop"><b>Overall progress</b><span class="ovpct">${Math.round(all)}%</span></div><div class="bar big"><i style="width:${Math.round(all)}%"></i></div>`+parts.map(x=>bar(x[0]*100,x[1],x[2])).join('');
 const E=estimate();const etah=`<div class="eta"><div class="ovtop" style="margin:0"><b>Estimated time to finish</b><span class="eta-h">${E.empty?'not started':E.left>0?'about '+fmtH(E.left):'done'}</span></div><p class="small muted" style="margin-top:4px">${esc(E.note)}</p></div>`;
 el.innerHTML=ovh+etah;const eg=$('#overall-g');if(eg)eg.innerHTML=ovh+etah;
 const sp=$('#side-prog');if(sp)sp.innerHTML=`<div class="small" style="display:flex;justify-content:space-between"><span>Overall</span><b>${Math.round(all)}%</b></div><div class="bar"><i style="width:${Math.round(all)}%"></i></div>${E.left>0?`<div class="small muted" style="margin-top:4px">About ${fmtH(E.left)} left</div>`:''}`}
function fmtH(ms){const m=Math.round(ms/60000);if(m<60)return m+' minute'+(m===1?'':'s');const h=Math.round(m/60);return h+' hour'+(h===1?'':'s')}
// Time left = what is still unseen, timed at this student's own pace (or the exam pace until there is enough history)
function estimate(){const st=S.d.stats;let tt=0,tn=0;Object.values(st).forEach(x=>{if(x.tn){tt+=x.tt;tn+=x.tn}});
 const own=tn>=5,avg=own?Math.max(45000,Math.min(600000,tt/tn)):216000,perQ=avg+45000;let empty=false;let left=0,what=[];
 if(!GEN){const remQ=BANK.filter(q=>!st[q.id]).length;left+=remQ*perQ;if(remQ)what.push(remQ+' questions');
  const w=PG().watched||{};const rv=VIDEOS.filter(v=>!w[v.id]);left+=rv.reduce((a,v)=>a+(VLEN[v.id]||130)*1000,0);if(rv.length)what.push(rv.length+' videos');
  const rf=[1,2,3,4].filter(n=>!S.d.finals[n]).length;left+=rf*50*avg;if(rf)what.push(rf+' final exam'+(rf>1?'s':''))}
 else{const qs=allQs().filter(q=>q.exam.startsWith('u:'));const remQ=qs.filter(q=>!st[q.id]).length;left+=remQ*perQ;if(remQ)what.push(remQ+' questions');
  const cm=CM();const rc=deckList().flatMap(d=>d.cards()).filter(c=>!(cm[c.k]>0)).length;left+=rc*20000;if(rc)what.push(rc+' flashcards');empty=!qs.length&&!deckList().length}
 const days=PG().days||{};const ks=Object.keys(days).sort();const today=new Date();let recent=0,span=0;
 if(ks.length){const first=new Date(ks[0]+'T12:00');span=Math.min(14,Math.max(1,Math.round((today-first)/864e5)+1));for(let i=0;i<span;i++){const d=new Date(today-i*864e5).toLocaleDateString('en-CA');recent+=days[d]||0}}
 const pace=span?recent/span:0;let note;
 if(empty)note='Upload an exam or make a flashcard deck and your estimate shows up here.';
 else if(!(left>0))note=GEN?'You have been through everything you uploaded. Keep reviewing your misses.':'You have covered every question, video and final exam. Keep reviewing your misses and flagged questions.';
 else{const base=`Left: ${what.join(', ')}, at ${own?'your average of '+fmtT(avg/1000)+' a question':'the exam pace of 3:36 a question'} plus time to read each answer.`;
  if(pace>=5*60000){const d=Math.ceil(left/pace),end=new Date(Date.now()+d*864e5);note=`${base} At your pace over the last ${span} day${span>1?'s':''} (about ${fmtH(pace)} a day), you would finish in about ${d<14?d+' day'+(d>1?'s':''):Math.round(d/7)+' weeks'}, around ${fmtD(end)}.`}
  else{const d=Math.ceil(left/3600000);note=`${base} At 1 hour a day, that is about ${d<14?d+' day'+(d>1?'s':''):Math.round(d/7)+' weeks'}. Your own pace will show here once you have studied for a few days.`}}
 return {left,note,empty}}

// where you left off
function saveSess(){if(!P||P.done)return;const g=PG();
 g.sess={ids:P.qs.map(q=>q.id),i:P.i,mode:P.mode,final:P.final,ans:P.ans,fl:P.fl,hl:P.hl||{},xo:P.xo||{},qt:Object.fromEntries(P.qs.map(q=>[q.id,Math.round(qMs(q.id))]).filter(x=>x[1]>0)),acc:Math.round(clockMs()),timed:P.timed,limit:P.limit,gen:GEN,shuf:!!P.shuf,ord:P.ord||{},at:Date.now()};savePG()}
function clearSess(){const g=PG();if(g.sess){delete g.sess;savePG()}}
function sessLabel(s){return s.final?`Final exam ${s.final}`:(s.mode==='exam'?'Timed session':'Study set')}
function resumeSess(){const s=PG().sess;if(!s)return;const AM=qMap();const qs=s.ids.map(i=>AM[i]).filter(Boolean);if(!qs.length){clearSess();renderResume();notify('That set is no longer available.','warn');return}
 if(!!s.gen!==GEN){PG().mode=s.gen?'gen':'pb';applyMode(true)}
 clearInterval(timerI);P={qs,i:Math.min(s.i,qs.length-1),mode:s.mode,final:s.final||0,ans:s.ans||{},fl:s.fl||{},hl:s.hl||{},xo:s.xo||{},qt:s.qt||{},acc:s.acc||0,run:0,cq:null,paused:false,limit:s.limit||qs.length*TARGET,done:false,timed:s.timed,locked:{},shuf:!!s.shuf,ord:s.ord||{}};
 timerI=setInterval(tick,1000);go('practice');renderQ();setTimeout(()=>$('#p-area').scrollIntoView({behavior:'smooth'}),60)}
function renderResume(){const g=PG(),items=[];
 if(g.sess&&!!g.sess.gen===GEN&&!(P&&!P.done)){const s=g.sess;const n=Object.keys(s.ans||{}).length;items.push(`<div class="resitem"><div><b>${esc(sessLabel(s))}</b><div class="small muted">Question ${s.i+1} of ${s.ids.length} · ${n} answered${s.mode==='exam'?` · ${fmtT(s.limit-s.acc/1000)} left on the clock`:''} · ${fmtD(s.at)}</div><div class="bar"><i style="width:${Math.round(n/s.ids.length*100)}%"></i></div></div><div class="row"><button class="btn btn-blue btn-sm" data-res="sess">Continue</button><button class="btn btn-ghost btn-sm" data-res="drop">Discard</button></div></div>`)}
 if(!GEN&&g.vid&&g.vid.t>5){const x=VIDEOS.find(v=>v.id===g.vid.id);if(x)items.push(`<div class="resitem"><div><b>Video: ${esc(x.title)} (${vPart(x)})</b><div class="small muted">Stopped at ${fmtT(g.vid.t)}</div></div><div class="row"><button class="btn btn-blue btn-sm" data-res="vid">Continue watching</button></div></div>`)}
 if(g.fc&&g.fc.deck){const d=deckList().find(x=>x.id===g.fc.deck);if(d){const n=d.cards().length;items.push(`<div class="resitem"><div><b>Flashcards: ${esc(d.name)}</b><div class="small muted">Card ${Math.min(g.fc.i+1,n)} of ${n}</div></div><div class="row"><button class="btn btn-blue btn-sm" data-res="fc">Continue</button></div></div>`)}}
 const html=items.length?`<div class="card resume"><h3>Continue where you left off</h3>${items.join('')}</div>`:'';
 const a=$('#resume');if(a)a.innerHTML=html;const b=$('#p-resume');if(b)b.innerHTML=(g.sess&&!!g.sess.gen===GEN&&!(P&&!P.done))?html.replace(/<div class="resitem">(?![\s\S]*data-res="sess")[\s\S]*$/,''):''}
document.addEventListener('click',e=>{const b=e.target.closest('[data-res]');if(!b)return;const k=b.dataset.res,g=PG();
 if(k==='sess')resumeSess();
 if(k==='drop'){const s=g.sess;clearSess();renderResume();notify('Discarded.','',()=>{g.sess=s;savePG();renderResume()})}
 if(k==='vid'){go('videos');playVideo(g.vid.id,g.vid.topic,true,false,g.vid.t)}
 if(k==='fc'){FC.deck=g.fc.deck;FC.i=g.fc.i||0;FC.list=null;FC.view='study';go('flash')}});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){saveSess();vidSave(true);S.flush()}});
addEventListener('pagehide',()=>{saveSess();vidSave(true);S.flush()});
setInterval(()=>{if(P&&!P.done&&document.visibilityState==='visible'){saveSess();const el=$('#q-saved');if(el)el.textContent='✓ Saved '+new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}},10000);
function offerResume(){const s=PG().sess;if(!s||!!s.gen!==GEN||curView==='start'||curView==='practice')return;const n=Object.keys(s.ans||{}).length;
 const el=document.createElement('div');el.className='n';el.textContent=`You have an unfinished ${sessLabel(s).toLowerCase()} (${n} of ${s.ids.length} answered). `;const b=document.createElement('button');b.textContent='Continue';b.onclick=()=>{el.remove();go('practice');setTimeout(resumeSess,50)};el.appendChild(b);$('#notif').appendChild(el);setTimeout(()=>el.remove(),12000)}
let vSaveT=0;
function vidSave(force){const el=$('#vid');if(vAcc>1){logStudy(vAcc*1000);vAcc=0}if(!curVid||!el||!el.duration||(!force&&Date.now()-vSaveT<5000))return;if(el.currentTime<1&&!force)return;vSaveT=Date.now();
 const g=PG();g.vid={id:curVid.id,topic:curVid.topic,t:Math.floor(el.currentTime)};if(el.currentTime/el.duration>0.9){g.watched=g.watched||{};if(!g.watched[curVid.id]){g.watched[curVid.id]=1;renderOverall()}}savePG()}
let vAcc=0,vLast=null;
$('#vid').addEventListener('timeupdate',()=>{const el=$('#vid');if(!el.paused){const n=el.currentTime;if(vLast!=null&&n>vLast&&n-vLast<3)vAcc+=n-vLast;vLast=n}vidSave(false)});
$('#vid').addEventListener('seeking',()=>{vLast=null});$('#vid').addEventListener('loadedmetadata',()=>{vLast=null});
$('#vid').addEventListener('pause',()=>vidSave(true));
$('#vid').addEventListener('ended',()=>{if(!curVid)return;const g=PG();g.watched=g.watched||{};g.watched[curVid.id]=1;g.vid={id:curVid.id,topic:curVid.topic,t:0};savePG();renderOverall()});

// ───────── admin notifications ─────────
// On GitHub Pages (no account database) questions go out through ntfy.sh and/or Formspree, set in config.js.
async function ntfy(topic,title,message,priority){if(!topic)return false;
 try{const r=await fetch('https://ntfy.sh/',{method:'POST',body:JSON.stringify({topic,title,message:message.slice(0,3900),tags:['question'],priority:priority||4})});return r.ok}catch(e){return false}}
async function sendOutside(item){const ctx=item.ctx?`\n\n[${item.ctx.label}]${item.ctx.text?'\n'+item.ctx.text:''}`:'';let ok=false;
 if(CFG.formspreeId){try{const r=await fetch('https://formspree.io/f/'+encodeURIComponent(CFG.formspreeId),{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({_subject:'Study site question',message:item.text+ctx,email:item.contact||undefined,page:location.href})});ok=r.ok||ok}catch(e){}}
 if(CFG.notifyTopic){const sent=await ntfy(CFG.notifyTopic,'New question on the study site',(CFG.formspreeId?'A student sent a question. It is in your email.\n\n':'')+item.text+ctx+(item.contact?'\n\nReply to: '+item.contact:''));ok=sent||ok}
 return ok}
let NCFG=null;
function initNotifyCfg(db){try{db.doc('cfg/notify').onSnapshot(s=>{NCFG=s.exists?s.data():null;if(U.admin)showNotifyCfg()},()=>{})}catch(e){}}
async function pingAdmin(){try{if(!NCFG||!NCFG.on||!NCFG.topic)return;await ntfy(NCFG.topic,'New Ask admin question','Someone sent a question on the study site. Open the Admin inbox to answer it.',4)}catch(e){}}
function showNotifyCfg(){if(!$('#an-on'))return;const c=NCFG||{};$('#an-on').checked=!!c.on;if(document.activeElement!==$('#an-topic'))$('#an-topic').value=c.topic||'';$('#an-st').textContent=c.on&&c.topic?'Pings are on.':'Pings are off.'}
$('#an-gen').onclick=()=>{$('#an-topic').value='study-admin-'+uid8()+uid8()};
$('#an-save').onclick=async()=>{if(!S.db||!U.admin)return;const topic=$('#an-topic').value.trim().replace(/[^\w-]/g,'');const on=$('#an-on').checked;
 if(on&&topic.length<12){notify('Make a private topic first (press "Make a private topic").','warn');return}
 try{await S.db.doc('cfg/notify').set({on,topic,up:Date.now()});notify(on?'Pings are on.':'Pings are off.')}catch(e){notify('Could not save.','err')}};
$('#an-test').onclick=async()=>{const t=$('#an-topic').value.trim();if(!t){notify('Add a topic first.','warn');return}const ok=await ntfy(t,'Test ping','Notifications from your study site are working.',3);notify(ok?'Test ping sent. Check your phone.':'The ping could not be sent from here.',ok?'':'warn')};

// ───────── flashcards ─────────
const FC={deck:null,i:0,flip:false,list:null,view:'study',shuf:false,learn:false,edit:false};
function frontQ(q){return (q.f?'Facts: '+q.f+'\n\n':'')+q.q+(q.c&&Object.keys(q.c).length>1?'\n\n'+Object.entries(q.c).map(([k,v])=>`(${k}) ${v}`).join('\n'):'')}
function backQ(q){const a=q.a==='*'?'The USPTO accepted every answer for this question.':accL(q).length>1?`Accepted answers: ${accL(q).map(k=>`(${k})${q.c&&q.c[k]?' '+q.c[k]:''}`).join(' · ')}`:q.a?`Answer: (${q.a})${q.c&&q.c[q.a]?' '+q.c[q.a]:''}`:'';return [a,q.e||q.x,q.nw?(q.law==='pre'?'Pre-AIA: ':'Today: ')+q.nw:'',q.m?'MPEP: '+q.m:''].filter(Boolean).join('\n\n')||'No answer was given for this question.'}
function deckList(){const out=[];
 if(!GEN)PATTERNS.forEach(p=>out.push({id:'em:'+p.id,name:p.title,group:'Exam patterns (emphasis)',cards:()=>p.items.map((it,i)=>({k:`e:${p.id}:${i}`,f:it.f,b:it.b}))}));
 if(!GEN&&BANK.length)TOPICS.forEach(t=>{out.push({id:'pb:'+t.id,name:t.name,group:'Patent bar topics',cards:()=>BANK.filter(q=>q.t===t.id&&q.a).map(q=>({k:'b:'+q.id,f:frontQ(q),b:backQ(q)}))})});
 Object.entries(S.d.uploads).filter(([i,u])=>u&&(u.gen!==false)===GEN).forEach(([i,u])=>out.push({id:'up:'+i,name:u.name,group:'From my uploaded exams',cards:()=>(u.qs||[]).map(q=>({k:`u:${i}:${q.n}`,f:frontQ(q),b:backQ(q)}))}));
 Object.entries(S.d.decks).filter(([i,d])=>d&&!!d.gen===GEN).sort((a,b)=>a[1].at-b[1].at).forEach(([i,d])=>out.push({id:'my:'+i,name:d.name,group:'My decks',mine:i,cards:()=>(d.cards||[]).map(c=>({k:`c:${i}:${c.id}`,f:c.f,b:c.b}))}));
 return out}
function renderDecks(){const ds=deckList(),cm=CM();let g='',h='';
 ds.forEach(d=>{if(d.group!==g){g=d.group;h+=`<div class="vgroup">${esc(g)}</div>`}const cs=d.cards();const kn=cs.filter(c=>(cm[c.k]||0)>0).length;
  h+=`<button class="vitem ${FC.deck===d.id?'cur':''}" data-deck="${esc(d.id)}">${esc(d.name)}<small>${cs.length} cards · ${kn} known</small></button>`});
 $('#fc-decks').innerHTML=h||'<p class="small muted">No decks yet. Upload an exam or make a deck below.</p>'}
function deckCards(d){let cs=d.cards();const cm=CM();if(FC.learn)cs=cs.filter(c=>!(cm[c.k]>0));
 if(FC.shuf){cs=cs.slice();for(let i=cs.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[cs[i],cs[j]]=[cs[j],cs[i]]}}return cs}
function fsz(t){const n=(t||'').length;return n>900?'xs':n>450?'s':n>160?'m':'l'}
function renderFlash(){renderDecks();const el=$('#fc-main');const d=deckList().find(x=>x.id===FC.deck);
 if(!d){el.innerHTML=`<div class="card empty">Pick a deck on the left to study it as flashcards, or play it as a short narrated video.</div>`;return}
 if(!FC.list)FC.list=deckCards(d);const cs=FC.list,cm=CM();const all=d.cards();const kn=all.filter(c=>(cm[c.k]||0)>0).length;
 const head=`<div class="card"><div class="row" style="justify-content:space-between"><div><h3 style="margin:0">${esc(d.name)}</h3><p class="small muted">${all.length} cards · ${kn} known</p></div>
  <div class="row"><button class="btn btn-sm ${FC.view==='study'?'btn-blue':'btn-ghost'}" data-fc="study">Study cards</button><button class="btn btn-sm ${FC.view==='video'?'btn-blue':'btn-ghost'}" data-fc="video">Play as a short video</button>${d.mine?`<button class="btn btn-ghost btn-sm" data-fc="edit">Edit cards</button><button class="btn btn-ghost btn-sm" data-fc="del">Delete deck</button>`:''}</div></div>
  <div class="bar" style="margin-top:10px" title="Known cards"><i style="width:${all.length?Math.round(kn/all.length*100):0}%;background:var(--green)"></i></div></div>`;
 if(FC.edit&&d.mine){const dk=S.d.decks[d.mine];el.innerHTML=head+`<div class="card" style="margin-top:12px"><h3>Edit cards</h3><p class="small muted">One card a line: front :: back</p><textarea id="fc-etext" rows="14">${esc((dk.cards||[]).map(c=>c.f.replace(/\n/g,' ')+' :: '+c.b.replace(/\n/g,' ')).join('\n'))}</textarea><div class="row" style="margin-top:8px"><button class="btn btn-blue" data-fc="esave">Save cards</button><button class="btn btn-ghost" data-fc="ecancel">Cancel</button></div></div>`;return}
 if(FC.view==='video'){el.innerHTML=head+fvShell(d);fvRender();return}
 if(!cs.length){el.innerHTML=head+`<div class="card empty" style="margin-top:12px">${FC.learn?'You know every card in this deck. Untick "Only cards I am still learning" to go through them all again.':'This deck has no cards yet.'}</div>`+fcOpts();return}
 FC.i=Math.min(FC.i,cs.length-1);const c=cs[FC.i];const t=FC.flip?c.b:c.f;
 el.innerHTML=head+`<div class="fcwrap"><div class="qprog"><div class="bar"><i style="width:${Math.round((FC.i+1)/cs.length*100)}%"></i></div><span class="small muted">Card ${FC.i+1} of ${cs.length}</span></div>
  <button class="fcard ${FC.flip?'back':''}" id="fc-card" aria-label="Flip card"><span class="fc-side">${FC.flip?'Back':'Front'}${(cm[c.k]||0)>0?' · known':''}</span><span class="fc-text ${fsz(t)}">${esc(t)}</span><span class="small muted">Click the card or press Space to flip</span></button>
  <div class="row" style="justify-content:center;margin-top:12px"><button class="btn btn-ghost" data-fc="prev" ${FC.i?'':'disabled'}>Previous</button><button class="btn btn-red" data-fc="again">Still learning</button><button class="btn btn-green" data-fc="got">Got it</button><button class="btn btn-ghost" data-fc="next">Skip</button></div></div>`+fcOpts();
 const g=PG();g.fc={deck:d.id,i:FC.i};savePG()}
function fcOpts(){return `<div class="row" style="justify-content:center;margin-top:10px"><label class="chk"><input type="checkbox" id="fc-shuf" ${FC.shuf?'checked':''}> Shuffle</label><label class="chk"><input type="checkbox" id="fc-learn" ${FC.learn?'checked':''}> Only cards I am still learning</label></div>`}
function fcMark(ok){logStudy(20000);const d=deckList().find(x=>x.id===FC.deck);if(!d||!FC.list)return;const c=FC.list[FC.i];if(!c)return;const cm=CM();cm[c.k]=ok?Math.min(5,(cm[c.k]||0)+1):0;saveCM();
 if(FC.i<FC.list.length-1){FC.i++;FC.flip=false;renderFlash()}else{FC.flip=false;renderFlash();const kn=d.cards().filter(x=>(cm[x.k]||0)>0).length;notify(`End of the deck. You know ${kn} of ${d.cards().length}.`);renderOverall()}}
$('#fc-decks').addEventListener('click',e=>{const b=e.target.closest('[data-deck]');if(!b)return;fvStop();FC.deck=b.dataset.deck;FC.i=0;FC.flip=false;FC.list=null;FC.edit=false;FC.view='study';renderFlash();if(innerWidth<900)$('#fc-main').scrollIntoView({behavior:'smooth'})});
$('#fc-main').addEventListener('change',e=>{if(e.target.id==='fc-shuf'){FC.shuf=e.target.checked;FC.list=null;FC.i=0;FC.flip=false;renderFlash()}if(e.target.id==='fc-learn'){FC.learn=e.target.checked;FC.list=null;FC.i=0;FC.flip=false;renderFlash()}if(e.target.id==='fv-rate'&&FV)FV.rate=+e.target.value;if(e.target.id==='fv-voice'&&FV){FV.voice=e.target.checked;if(!FV.voice)speakStop()}});
$('#fc-main').addEventListener('click',e=>{if(e.target.closest('#fc-card')){FC.flip=!FC.flip;renderFlash();$('#fc-card')&&$('#fc-card').focus();return}
 const b=e.target.closest('[data-fc]');if(!b)return;const k=b.dataset.fc,d=deckList().find(x=>x.id===FC.deck);
 switch(k){case 'study':fvStop();FC.view='study';FC.edit=false;renderFlash();break;case 'video':FC.view='video';FC.edit=false;FV=null;renderFlash();break;
  case 'prev':FC.i=Math.max(0,FC.i-1);FC.flip=false;renderFlash();break;case 'next':if(FC.i<FC.list.length-1){FC.i++;FC.flip=false;renderFlash()}break;
  case 'got':fcMark(true);break;case 'again':fcMark(false);break;
  case 'edit':fvStop();FC.edit=true;renderFlash();break;case 'ecancel':FC.edit=false;renderFlash();break;
  case 'esave':{const id=d.mine,dk=S.d.decks[id];const cards=parseCards($('#fc-etext').value).cards;S.put('decks',id,{...dk,cards});FC.edit=false;FC.list=null;notify(`Saved ${cards.length} cards.`);renderFlash();break}
  case 'del':{const id=d.mine,dk=S.d.decks[id];fvStop();S.del('decks',id);FC.deck=null;renderFlash();notify('Deck deleted.','',()=>{S.put('decks',id,dk);renderFlash()});break}}
 if(k.startsWith('fv'))fvCtl(k,b)});
document.addEventListener('keydown',e=>{if(curView!=='flash'||/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))return;
 if(FC.view==='study'&&FC.list&&!FC.edit){if(e.key===' '){e.preventDefault();FC.flip=!FC.flip;renderFlash()}else if(e.key==='ArrowRight'){if(FC.i<FC.list.length-1){FC.i++;FC.flip=false;renderFlash()}}else if(e.key==='ArrowLeft'){FC.i=Math.max(0,FC.i-1);FC.flip=false;renderFlash()}else if(e.key==='1')fcMark(false);else if(e.key==='2')fcMark(true)}});
// making decks: "front :: back" lines, or tab, " - " or ": " between the two sides
function parseCards(txt){const cards=[];let skip=0;
 for(const raw of txt.split(/\r?\n/)){const l=raw.trim();if(!l)continue;let m=null;for(const sep of ['::','\t',' — ',' - ',' = ',': ']){const i=l.indexOf(sep);if(i>0){m=[l.slice(0,i).trim(),l.slice(i+sep.length).trim()];break}}
  if(m&&m[0]&&m[1])cards.push({id:uid8(),f:m[0],b:m[1]});else skip++}
 return {cards,skip}}
async function cardsFromFile(f){const name=f.name.toLowerCase();let rows;
 if(name.endsWith('.txt'))return parseCards(await f.text()).cards;
 if(name.endsWith('.csv'))rows=csvRows(await f.text());
 else{if(!window.XLSX)await loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');const wb=XLSX.read(await f.arrayBuffer());rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:''})}
 return rows.map(r=>{const o={};for(const [k,v] of Object.entries(r))o[k.toLowerCase().trim()]=String(v??'').trim();const vals=Object.values(o);
  const fr=o.front||o.term||o.question||o.word||vals[0]||'',bk=o.back||o.definition||o.answer||o.meaning||vals[1]||'';return fr&&bk?{id:uid8(),f:fr,b:bk}:null}).filter(Boolean)}
$('#fc-make').onclick=async()=>{const name=$('#fc-name').value.trim();if(!name){notify('Give the deck a name.','warn');return}
 let {cards,skip}=parseCards($('#fc-paste').value);const f=$('#fc-file').files[0];
 if(f){try{cards=cards.concat(await cardsFromFile(f))}catch(e){notify('Could not read that file.','err');return}}
 if(!cards.length){notify('Add at least one card, like: Term :: Meaning','warn');return}
 const id=uid8();await S.put('decks',id,{name,cards,at:Date.now(),gen:GEN});$('#fc-name').value=$('#fc-paste').value='';$('#fc-file').value='';
 FC.deck='my:'+id;FC.i=0;FC.list=null;FC.view='study';renderFlash();notify(`Deck made with ${cards.length} cards.${skip?` ${skip} line${skip>1?'s':''} had no "::" and ${skip>1?'were':'was'} skipped.`:''}`)};

// ───────── short narrated videos (any deck) ─────────
// Plays a deck as a narrated slideshow, 8 cards a part. Uses the Claude voice when the page runs inside Claude, else the browser's own voice.
const NAR={t:null};let FV=null;const PER=8;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function chunks(t){const out=[];let cur='';for(const s of t.replace(/\s+/g,' ').split(/(?<=[.!?;:])\s+/)){if((cur+' '+s).length>180&&cur){out.push(cur);cur=s}else cur=cur?cur+' '+s:s}if(cur)out.push(cur);return out.flatMap(c=>c.length>240?c.match(/.{1,220}(\s|$)/g):[c])}
async function say(text,rate){if(!FV||!FV.voice){await sleep(Math.min(20000,1200+text.split(/\s+/).length*220/rate));return}
 if(NAR.t){try{await NAR.t.speak(text.slice(0,2000),{rate:Math.max(0.7,Math.min(1.5,rate))});return}catch(e){if(e&&(e.code==='not_granted'))NAR.t=null;else{await sleep(400);if(!NAR.t)return}}}
 if(window.speechSynthesis){for(const c of chunks(text)){if(!FV||!FV.playing)return;await new Promise(res=>{const u=new SpeechSynthesisUtterance(c);u.rate=rate;u.lang='en-US';u.onend=u.onerror=res;speechSynthesis.speak(u);setTimeout(res,Math.max(8000,c.length*120/rate))})}return}
 await sleep(Math.min(20000,1200+text.split(/\s+/).length*220/rate))}
function speakStop(){try{NAR.t&&NAR.t.stop()}catch(e){}try{window.speechSynthesis&&speechSynthesis.cancel()}catch(e){}}
function fvStop(){if(FV){FV.playing=false;FV.tok++}speakStop()}
function fvShell(d){const n=d.cards().length,parts=Math.max(1,Math.ceil(n/PER));if(!FV||FV.deck!==d.id)FV={deck:d.id,part:0,step:0,playing:false,tok:0,rate:1,voice:true};
 return `<div class="card" style="margin-top:12px"><div class="row" style="justify-content:space-between;margin-bottom:10px"><div class="row"><label class="f" for="fv-part" style="margin:0">Video</label><select id="fv-part" style="width:auto">${Array.from({length:parts},(_,p)=>`<option value="${p}" ${p===FV.part?'selected':''}>Part ${p+1} of ${parts}: cards ${p*PER+1} to ${Math.min(n,p*PER+PER)}</option>`).join('')}</select></div>
  <div class="row"><label class="chk"><input type="checkbox" id="fv-voice" ${FV.voice?'checked':''}> Narration</label><select id="fv-rate" style="width:auto" aria-label="Speed">${[0.8,1,1.2,1.4].map(r=>`<option value="${r}" ${r===FV.rate?'selected':''}>${r}x</option>`).join('')}</select></div></div>
  <div class="fv" id="fv"></div>
  <div class="row" style="justify-content:center;margin-top:10px"><button class="btn btn-ghost btn-sm" data-fc="fvprev">Back</button><button class="btn btn-blue" data-fc="fvplay" id="fv-play">Play</button><button class="btn btn-ghost btn-sm" data-fc="fvnext">Next</button><button class="btn btn-ghost btn-sm" data-fc="fvfull">Full screen</button></div>
  <p class="small muted" style="margin-top:8px">Each part is a short video of ${PER} cards: the question is read out, you get a moment to think, then the answer. The words stay on screen as captions.</p></div>`}
function fvCards(){const d=deckList().find(x=>x.id===FV.deck);return d?d.cards().slice(FV.part*PER,FV.part*PER+PER):[]}
function fvSlide(){const d=deckList().find(x=>x.id===FV.deck),cs=fvCards(),n=cs.length,last=1+n*2,parts=Math.ceil(d.cards().length/PER);
 if(FV.step===0)return {k:'title',h:d.name,sub:`Part ${FV.part+1} of ${parts} · ${n} cards`,say:`${d.name}. Part ${FV.part+1}. ${n} cards. Try to answer each one before the answer appears.`};
 if(FV.step>=last)return {k:'end',h:`End of part ${FV.part+1}`,sub:FV.part+1<parts?`Next: part ${FV.part+2}`:'That was the last part of this deck.',say:FV.part+1<parts?`That is the end of part ${FV.part+1}.`:'That is the end of this deck. Well done.'};
 const j=Math.floor((FV.step-1)/2),c=cs[j];return FV.step%2===1?{k:'q',lbl:`Card ${FV.part*PER+j+1}`,t:c.f,say:c.f}:{k:'a',lbl:'Answer',t:c.b,q:c.f,say:c.b}}
function fvRender(){const el=$('#fv');if(!el||!FV)return;const s=fvSlide(),total=2+fvCards().length*2;
 el.className='fv '+s.k;el.innerHTML=(s.k==='title'||s.k==='end'?`<div class="fv-c"><div class="fv-h">${esc(s.h)}</div><div class="fv-sub">${esc(s.sub)}</div>${s.k==='end'&&FV.part+1<Math.ceil(deckList().find(x=>x.id===FV.deck).cards().length/PER)?'<button class="btn btn-blue" data-fc="fvnextpart" style="margin-top:16px">Play the next part</button>':''}</div>`
  :`<div class="fv-lbl">${esc(s.lbl)}</div>${s.k==='a'?`<div class="fv-q">${esc(s.q.slice(0,160))}${s.q.length>160?'…':''}</div>`:''}<div class="fv-t ${fsz(s.t)}">${esc(s.t)}</div>${s.k==='q'&&FV.think?'<div class="fv-think">Think about your answer…</div>':''}`)+`<div class="fv-bar"><i style="width:${Math.round(FV.step/(total-1)*100)}%"></i></div>`;
 const pb=$('#fv-play');if(pb)pb.textContent=FV.playing?'Pause':(FV.step>=total-1?'Play again':'Play')}
async function fvRun(){const tok=++FV.tok;const total=2+fvCards().length*2;
 while(FV&&FV.playing&&tok===FV.tok&&FV.step<total){FV.think=false;fvRender();const s=fvSlide();await say(s.say,FV.rate);if(!FV||tok!==FV.tok||!FV.playing)return;
  if(s.k==='q'){FV.think=true;fvRender();await sleep(2500/FV.rate)}else await sleep(700);if(!FV||tok!==FV.tok||!FV.playing)return;
  if(FV.step>=total-1){FV.playing=false;break}FV.step++}
 if(FV){FV.think=false;fvRender()}}
function fvCtl(k){if(!FV)return;const total=2+fvCards().length*2;
 if(k==='fvplay'){if(FV.playing){fvStop();fvRender()}else{if(FV.step>=total-1)FV.step=0;FV.playing=true;fvRun()}}
 if(k==='fvprev'||k==='fvnext'){speakStop();FV.tok++;FV.step=Math.max(0,Math.min(total-1,FV.step+(k==='fvnext'?1:-1)));FV.think=false;if(FV.playing)fvRun();else fvRender()}
 if(k==='fvnextpart'){fvStop();FV.part++;FV.step=0;renderFlash();FV.playing=true;fvRun()}
 if(k==='fvfull'){const el=$('#fv');if(document.fullscreenElement)document.exitFullscreen();else if(el.requestFullscreen)el.requestFullscreen().catch(()=>{})}}
$('#fc-main').addEventListener('change',e=>{if(e.target.id==='fv-part'&&FV){fvStop();FV.part=+e.target.value;FV.step=0;fvRender()}});
addEventListener('hashchange',()=>{if(location.hash!=='#flash')fvStop()});

// ───────── exam patterns (emphasis) ─────────
function renderPatterns(){const el=$('#pt-list');if(!el)return;if(!PATTERNS.length){el.innerHTML='<p class="muted">Loading the patterns…</p>';return}
 const s=($('#pt-q').value||'').trim().toLowerCase();const w=PG().watched||{};let shown=0;
 el.innerHTML=PATTERNS.map(p=>{const its=p.items.filter(it=>!s||(it.f+' '+it.b).toLowerCase().includes(s));if(!its.length)return '';shown+=its.length;const e=EMPH.find(x=>x.id===p.video)||{};
  return `<div class="card pt-card" id="pt-${p.id}"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><span class="pill amber">Emphasis video ${p.n}</span> <span class="small muted">${esc(TN[p.topic]||'')}</span><h3 style="margin-top:6px">${esc(p.title)}</h3></div>
   <div class="row"><button class="btn btn-blue btn-sm" data-ptv="${p.video}" data-t="${p.topic}">${w[p.video]?'Watch again':'Watch the emphasis video'} (${fmtT(e.len||0)})</button><button class="btn btn-ghost btn-sm" data-ptf="${p.id}">Study as flashcards</button>${PRED.some(q=>q.pat===p.id)?`<button class="btn btn-ghost btn-sm" data-ptq="${p.id}">Practise ${PRED.filter(q=>q.pat===p.id).length} predicted questions</button>`:''}<button class="btn btn-ghost btn-sm" data-ptp="${p.topic}">Practise the topic</button></div></div>
   <div class="pt-items">${its.map(it=>`<div class="pt-it"><b>${esc(it.f)}</b><p>${esc(it.b)}${it.fix?' <span class="pill" title="This pattern was reworded to match the current MPEP">updated</span>':''}</p></div>`).join('')}</div>
   <div class="pt-rec"><b>Remember:</b> ${p.recap.map(esc).join(' · ')}</div></div>`}).join('')||'<p class="muted">No pattern matches that search.</p>';
 $('#pt-count').textContent=s?`${shown} matching pattern${shown===1?'':'s'}`:`${PATTERNS.reduce((a,p)=>a+p.items.length,0)} patterns in ${PATTERNS.length} emphasis videos`}
$('#pt-q').addEventListener('input',renderPatterns);
$('#pt-list').addEventListener('click',e=>{const v=e.target.closest('[data-ptv]'),f=e.target.closest('[data-ptf]'),p=e.target.closest('[data-ptp]'),pq=e.target.closest('[data-ptq]');
 if(pq){const qs=PRED.filter(q=>q.pat===pq.dataset.ptq);go('practice');setTimeout(()=>startPractice(qs,'study'),50);return}
 if(v){go('videos');playVideo(v.dataset.ptv,v.dataset.t,true)}
 if(f){FC.deck='em:'+f.dataset.ptf;FC.i=0;FC.list=null;FC.view='study';FC.edit=false;go('flash')}
 if(p){fillTopicSel();$('#p-topic').value=p.dataset.ptp;go('practice');updCount()}});
$('#pt-pred').onclick=()=>{fillSources();$('#p-src').value='pred';$('#p-topic').value='all';go('practice');updCount()};
$('#pt-all').onclick=()=>{go('videos');playVideo(EMPH[0].id,EMPH[0].topic,true)};
function loadPatterns(){fetch('data/patterns.json').then(r=>{if(!r.ok)throw 0;return r.json()}).catch(()=>loadScript('data/patterns.js').then(()=>window.PB_PATTERNS)).then(p=>{PATTERNS=p||[];if(curView==='patterns')renderPatterns();if(curView==='flash')renderFlash();renderOverall()}).catch(()=>{})}

// ───────── boot ─────────
applyMode(true);renderPlaylist();fillSources();refreshCounts();route();prepFromUrl();
{const lv=PG().vid;if(lv&&VIDEOS.some(v=>v.id===lv.id))playVideo(lv.id,lv.topic,false,false,lv.t);else playVideo(VIDEOS[0].id,TOPICS[0].id,false)}
const loadScript=src=>new Promise((res,rej)=>{const sc=document.createElement('script');sc.src=src;sc.onload=res;sc.onerror=rej;document.head.appendChild(sc)});
function courseMissing(){if($('#cm-note'))return;const d=document.createElement('div');d.id='cm-note';d.className='card';d.style.cssText='border:2px solid var(--red,#b42318);margin-bottom:16px';d.innerHTML='<b>The full question bank could not be loaded.</b><p class="small" style="margin-top:6px">You are the admin, so you should see all 845 questions. The site is set to keep paid files in private storage, but it could not find them there. The quickest fix is to set <code>privateContent:false</code> in config.js and upload the full site files, or finish step 7 in SUPABASE-SETUP.md (create the private bucket called course, run the step 7 SQL and upload the private course files).</p>';const m=document.querySelector('main');m&&m.prepend(d)}
getJSON('data/bank.json','data/bank.js','PB_BANK').then(async all=>{if(all)sessionStorage.removeItem('pb.rl');if(!all){PREVIEW=await (await fetch('data/preview.json')).json();all=PREVIEW.qs;[3000,8000].forEach(t=>setTimeout(()=>{if(U.admin)courseMissing()},t))}RETIRED=all.filter(q=>q.law==='old');const b=all.filter(q=>q.law!=='old');BANK=b;BYID=Object.fromEntries(all.map(q=>[q.id,q]));all.forEach(q=>(q.dups||[]).forEach(d=>{if(!BYID[d])BYID[d]=q}));QMAP=null;$('#hbadge').textContent=PREVIEW?PREVIEW.total+' questions (free preview)':b.length+' questions loaded';(PREVIEW?Promise.resolve(null):getJSON('data/predicted.json','data/predicted.js','PB_PRED')).then(pr=>{if(!pr||!pr.length)return;PRED=pr;BANK=BANK.concat(pr);pr.forEach(q=>BYID[q.id]=q);QMAP=null;$('#hbadge').textContent=BANK.length+' questions loaded';$('#s-q').textContent=BANK.length;fillSources();updCount();if(curView==='patterns')renderPatterns();rerenderData()}).catch(()=>{});fetch('data/finals.json').then(r=>r.json()).catch(()=>loadScript('data/finals.js').then(()=>window.PB_FINALS)).then(f=>{FINALS=f||[];renderFinals()}).catch(()=>{});$('#s-q').textContent=PREVIEW?PREVIEW.total:b.length;updCount();rerenderData();setTimeout(offerResume,800)}).catch(()=>{$('#hbadge').textContent='Questions could not load'});
loadPatterns();initSync();

// ───────── saved projects in Other exams (a paid plan; price and limit set by the admin) ─────────
// A project is a snapshot of the Other exams workspace: its uploaded exams, their scores, its decks and Review later items.
// Projects live in the student's own account (kind 'projects'). The plan lives in subs/<user id>, which only the
// payment service or the admin can write. Price and limit live in cfg/billing.
function subOf(s,plan){if(!s)return null;if(s[plan])return s[plan];return plan==='proj'&&s.status?s:null}
function pbOk(){return U.admin||BILL.pbOn===false||planOk(subOf(SUB,'pb'))}
function planOk(s){return !!(s&&PAID_ST.includes(s.status)&&(!s.until||s.until>Date.now()-3*864e5))}
function canSave(){if(U.admin)return true;if(!U.id)return false;if(!BILL.on)return true;return planOk(subOf(SUB,'proj'))}
function money(n){try{return new Intl.NumberFormat(undefined,{style:'currency',currency:(BILL.cur||'usd').toUpperCase()}).format(n)}catch(e){return '$'+Number(n).toFixed(2)}}
function initBilling(db){
 try{db.doc('cfg/pages').onSnapshot(s=>{const d=s.exists?(s.data()||{}):{};PAGES=Array.isArray(d.list)?d.list.filter(p=>p&&/^[a-z0-9]{3,24}$/.test(p.id||'')):[];PAGES_IN=true;if(curView==='home')renderHome();if(curView==='profile')renderProfile();renderPlans();prepFromUrl(true);if(GEN&&isPage(curProj()))applyMode(true)},()=>{PAGES_IN=true})}catch(e){}
 try{db.doc('cfg/billing').onSnapshot(s=>{if(s.exists){const d=s.data()||{};BILL_OLD=!('pbUp' in d);BILL={...BILL,...d,...(BILL_OLD?{pbUp:200,pbUpMonths:6,price:30}:{})}}renderProj();renderPlans();if(curView==='stats')renderStats()},()=>{})}catch(e){}
 if(U.id)try{db.doc('subs/'+U.id).onSnapshot(s=>{const was=[planOk(subOf(SUB,'proj')),planOk(subOf(SUB,'pb'))];SUB=s.exists?s.data():null;renderPlans();if(/[?&]paid=1/.test(location.search)){if(!was[1]&&planOk(subOf(SUB,'pb')))notify('Thank you. Your patent bar plan is on, so everything is open.');else if(!was[0]&&planOk(subOf(SUB,'proj')))notify('Thank you. Your saving plan is on, so you can save your projects now.')}renderProj();pbGate();if(PREVIEW&&pbOk()){if(sessionStorage.getItem('pb.rl')){if(U.admin)courseMissing()}else{sessionStorage.setItem('pb.rl','1');location.reload()}}},()=>{})}catch(e){}
 if(U.admin)try{db.collection('subs').onSnapshot(s=>{SUBS_ALL=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));if(curView==='stats')renderStats()},()=>{})}catch(e){}
 setInterval(pjAuto,60000);addEventListener('pagehide',pjAuto)}
function wsUps(){return Object.entries(S.d.uploads).filter(([i,u])=>u&&u.gen!==false)}
function wsSnap(){const ids=new Set(wsUps().map(([i])=>i));const inWs=k=>{const m=/^u:([^:]+):/.exec(k);return !!(m&&ids.has(m[1]))};
 return {uploads:Object.fromEntries(wsUps()),stats:Object.fromEntries(Object.entries(S.d.stats).filter(([k])=>inWs(k))),
  decks:Object.fromEntries(Object.entries(S.d.decks).filter(([i,d])=>d&&d.gen)),
  review:Object.fromEntries(Object.entries(S.d.review).filter(([i,r])=>r&&(r.sc?r.sc!=='pb'&&r.sc===(PG().proj||'local'):(inWs(String(r.id||'')+':')||String(r.id||'').startsWith('u:'))))),
  vids:Object.fromEntries(Object.entries(S.d.vids||{}).filter(([i,v])=>v&&v.gen))}}
function wsEmpty(){const s=wsSnap();return !Object.keys(s.uploads).length&&!Object.keys(s.decks).length&&!Object.keys(s.vids).length}
function wsKey(){const s=wsSnap();return JSON.stringify([Object.keys(s.uploads).sort(),Object.values(s.stats).reduce((a,x)=>a+x.c+x.w,0),Object.keys(s.decks).length,Object.keys(s.review).length,Object.keys(s.vids).length])}
function curProj(){const id=PG().proj;return id&&(S.d.projects[id]||isPage(id))?id:null}
function canSaveId(id){return isPage(id)?!!U.id&&pageOk(id.slice(2)):canSave()}
async function pjWrite(id,name){const snap=wsSnap();const old=S.d.projects[id]||{};const ne=Object.keys(snap.uploads).length,nq=Object.values(snap.uploads).reduce((a,u)=>a+(u.qs||[]).length,0);
 if(isPage(id)){snap.uploads={};snap.vids={}} // an exam page's questions and videos belong to the admin; only the student's own progress is kept
 await S.put('projects',id,{name,at:old.at||Date.now(),up:Date.now(),ne,nq,...(isPage(id)?{page:id.slice(2)}:{}),...snap});
 PG().proj=id;PG().projName=name;savePG();PJ_LAST=wsKey()}
function pjAuto(){const id=curProj();if(!id||!canSaveId(id))return;if(wsKey()===PJ_LAST)return;pjWrite(id,prepName()).catch(()=>{})}
async function saveProj(asNew){if(!canSave()){pjPay();return}
 const name=(($('#pj-name')||{}).value||'').trim()||PG().projName||((wsUps()[0]||[])[1]||{}).name||'My exam prep';let id=asNew?null:curProj();
 if(!id&&!U.admin&&Object.keys(S.d.projects).length>=BILL.max){notify(`You can save up to ${BILL.max} projects. Delete one to save another.`,'err');return}
 if(wsEmpty()){notify('Upload an exam or make a deck first, then save it.','err');return}
 const nid=id||'pj'+uid8();if(!id)reScope('local',nid);await pjWrite(nid,name);notify('Saved to your account. Open it again any time from Other exams.');renderProj();applyMode(true)}
async function clearWs(){const c=wsSnap();
 for(const i of Object.keys(c.uploads))await S.del('uploads',i);for(const i of Object.keys(c.decks))await S.del('decks',i);for(const i of Object.keys(c.review))await S.del('review',i);for(const i of Object.keys(c.vids))await S.del('vids',i);
 for(const k of Object.keys(c.stats))delete S.d.stats[k];if(PG().sess&&PG().sess.gen)delete PG().sess;
 S.saveLocal();if(S.synced){try{await S.col().doc('stats').set({kind:'stats',item:S.d.stats})}catch(e){syncFail(e)}}}
async function afterWs(){S.saveLocal();if(S.synced)S.col().doc('stats').set({kind:'stats',item:S.d.stats}).catch(syncFail);savePG();PJ_LAST=wsKey();
 fillSources();fillTopicSel();applyMode(true);renderOverall();renderUploads();rerenderData();renderProj()}
async function pjGo(act,id,name){ // act: open | new (name = the label the user typed for a new exam prep)
 const cur=curProj();
 if(cur&&canSaveId(cur))await pjWrite(cur,prepName());
 else if(!cur&&!wsEmpty()&&!(PJ_PEND&&PJ_PEND.ok)){PJ_PEND={act,id,name};go('preps');renderProj();return}
 PJ_PEND=null;if(!cur)reScope('local','x'+Date.now());await clearWs();
 if(act==='open'){const p=S.d.projects[id];for(const [i,v] of Object.entries(p.vids||{}))await S.put('vids',i,v);for(const [i,u] of Object.entries(p.uploads||{}))await S.put('uploads',i,u);for(const [i,d] of Object.entries(p.decks||{}))await S.put('decks',i,d);for(const [i,r] of Object.entries(p.review||{}))await S.put('review',i,r);
  Object.assign(S.d.stats,p.stats||{});S.saveLocal();if(S.synced){try{await S.col().doc('stats').set({kind:'stats',item:S.d.stats})}catch(e){syncFail(e)}}PG().proj=id;PG().projName=p.name;savePG();notify('Opened '+p.name+'.')}
 else if(act==='page'){const pg=PAGES.find(x=>x.id===id)||{name:'Exam page'};let c=null;try{const d=await S.db.doc('pages/'+id).get();if(d.exists)c=d.data()}catch(e){}
  for(const [i,u] of Object.entries((c&&c.uploads)||{}))await S.put('uploads',i,{...u,gen:true,page:id});for(const [i,v] of Object.entries((c&&c.vids)||{}))await S.put('vids',i,{...v,gen:true,page:id});
  const p=S.d.projects['c_'+id]||{};for(const [i,d] of Object.entries(p.decks||{}))await S.put('decks',i,d);for(const [i,r] of Object.entries(p.review||{}))await S.put('review',i,r);
  Object.assign(S.d.stats,p.stats||{});S.saveLocal();if(S.synced){try{await S.col().doc('stats').set({kind:'stats',item:S.d.stats})}catch(e){syncFail(e)}}
  PG().proj='c_'+id;PG().projName=pg.name;savePG();if(!c&&!U.admin)notify(pg.name+' has no questions yet. Check back soon.','warn');else notify('Opened '+pg.name+'.')}
 else{PG().proj=null;PG().projName=name||'';savePG();if(name&&canSave())await pjWrite('pj'+uid8(),name);notify((name?name:'Your new exam prep')+' is ready. Upload an exam to begin.')}
 await afterWs();enterPrep()}
async function createPrep(){const inp=$('#pp-name');const n=((inp&&inp.value)||'').trim().replace(/\s+/g,' ').slice(0,60);
 if(n.length<2){notify('Give your exam prep a name of at least 2 characters.','warn');inp&&inp.focus();return}
 if(canSave()&&!U.admin&&Object.keys(S.d.projects).filter(k=>!isPage(k)).length>=BILL.max){notify(`You can save up to ${BILL.max} exam preps. Delete one to make another.`,'err');return}
 await pjGo('new',null,n)}
// ───────── Your plans (Start page): each paid plan on its own, so students pick what they pay for ─────────
function planState(plan){const s=subOf(SUB,plan);if(!s)return {ok:false,txt:'Not subscribed'};const ok=planOk(s);
 const until=s.until?fmtD(s.until):'';
 if(!ok)return {ok:false,txt:s.status==='canceled'||s.status==='expired'?'Ended':'Not active',sub:s};
 if(s.status==='comp')return {ok:true,txt:'Free access from the admin',comp:true,sub:s};
 if(s.status==='trialing')return {ok:true,txt:'Free trial'+(until?' until '+until:''),sub:s};
 if(s.status==='past_due')return {ok:true,txt:'Payment due. Please update your card.',sub:s};
 return {ok:true,txt:(s.cancel?'Active until ':'Active, renews ')+until,sub:s}}
function pbUpOn(){return (+BILL.pbUp||0)>=0.5}function pbUpM(){return Math.min(12,Math.max(1,parseInt(BILL.pbUpMonths,10)||6))}
function pbPriceTxt(){return pbUpOn()?`${money(BILL.pbUp)} for the first ${pbUpM()} months, then ${money(BILL.pbPrice)} a month`:`${money(BILL.pbPrice)} a month`}
function pbBuyTxt(){return pbUpOn()?`Start for ${money(BILL.pbUp)}`:`Subscribe for ${money(BILL.pbPrice)} a month`}
function renderPlans(){['#plans','#pf-plans'].forEach(x=>{const el=$(x);if(el)renderPlansIn(el)})}
function renderPlansIn(el){
 const rows=[];if(BILL.pbOn!==false)rows.push(['pb','Patent bar plan',null,'All topic videos, every practice question, past exams, predicted questions, flashcards and the four final exams.'+(BILL.pbTrial>0?` Starts with a ${BILL.pbTrial}-day free trial.`:'')]);
 if(BILL.on)rows.push(['proj','Other exams plan',BILL.price,`Save up to ${BILL.max} exam preps for other exams in your account and open them again on any device.`]);
 PAGES.forEach(p=>{if(subOf(SUB,'c_'+p.id))rows.push(['c_'+p.id,p.name,+p.price||0,p.desc||'Claim to Pass exam page.'])});
 if(U.admin||!U.id||!rows.length){el.innerHTML='';el.hidden=true;return}el.hidden=false;
 const A=window.PB_ACCOUNT,live=!!(A&&A.checkout),inn=!!(A&&A.signedIn&&A.signedIn());
 el.innerHTML=`<h3>Your plans</h3><p class="small muted">Each plan is separate, so you only pay for what you use. Cancel either one any time.</p><div class="plans">`+rows.map(([k,n,p,d])=>{const st=planState(k);
  let btn;if(st.ok&&!st.comp)btn=live?`<button class="btn btn-ghost btn-sm" data-plan-portal="${k}">Manage or cancel</button>`:'';
  else if(st.ok)btn='';else btn=!live?'<span class="small muted">Payments open on the site\'s own web address.</span>':`<button class="btn btn-blue btn-sm" data-plan-buy="${k}">${inn?(k==='pb'?pbBuyTxt():'Subscribe for '+money(p)+' a month'):'Sign in to subscribe'}</button>`;
  return `<div class="plan${st.ok?' on':''}"><div class="plan-h"><b>${n}</b><span class="plan-p">${k==='pb'?esc(pbPriceTxt()):money(p)+' a month'}</span></div><p class="small">${d}</p><div class="plan-s"><span class="pill ${st.ok?'green':'amber'}">${esc(st.txt)}</span>${btn}</div></div>`}).join('')+`</div>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-plan-buy],[data-plan-portal]');if(!b)return;if(b.dataset.planBuy)pjCheckout('checkout',b.dataset.planBuy);else pjCheckout('portal',b.dataset.planPortal)});
function pjPay(){const b=$('#pj-pay');if(b){b.hidden=false;b.scrollIntoView({behavior:'smooth',block:'center'})}}
async function pjCheckout(kind,plan){const A=window.PB_ACCOUNT;
 if(!A||!A[kind]){notify('Payments work on the site\'s own web address. Ask the admin for access in the meantime.','err');return}
 if(!A.signedIn()){A.open('up');return}
 const b=document.activeElement&&document.activeElement.tagName==='BUTTON'?document.activeElement:null;if(b)b.disabled=true;
 try{await A[kind](plan)}catch(e){notify('The payment page could not open. Try again in a minute.','err');if(b)b.disabled=false}}
function renderProj(){const el=$('#pj-card');if(!el)return;const ok=canSave(),ps=Object.entries(S.d.projects).filter(([k])=>!isPage(k)).sort((a,b)=>(b[1].up||0)-(a[1].up||0)),cur=curProj();
 const signed=!!U.id,PS=subOf(SUB,'proj'),stripe=PS&&PS.sub&&planOk(PS);
 const plan=U.admin?'<span class="pill green">Admin: saving is always on</span>':!BILL.on&&signed?'<span class="pill green">Saving is free right now</span>':planOk(PS)?`<span class="pill green">${PS.status==='comp'?'Free access from the admin':'Saving plan active'}</span>`:'<span class="pill">Not saving</span>';
 const loose=!cur&&(!wsEmpty()||!!PG().projName);const cur2=isPage(cur)?null:cur;
 let h=`<h3 style="margin:0">Create an exam prep</h3><p class="small muted" style="margin:4px 0 0">Name it after the test you are studying for. It opens on its own page under that name.</p>
 <div class="prep-new"><input type="text" id="pp-name" maxlength="60" placeholder="For example: CPA exam, Bar exam, Biology final" aria-label="Name of your exam prep"><button class="btn btn-blue" id="pp-new">Create and open</button></div>`;
 if(PJ_PEND)h+=`<div class="notice" style="margin-top:12px"><b>${esc(prepName())} is not saved to your account.</b> If you go on, its uploaded exams and scores are removed.<div class="row" style="margin-top:8px">${ok?'<button class="btn btn-blue btn-sm" id="pj-pend-save">Save it first</button>':''}<button class="btn btn-ghost btn-sm" id="pj-pend-go">Go on without saving</button><button class="btn btn-ghost btn-sm" id="pj-pend-x">Cancel</button></div></div>`;
 if(PJ_DEL){const dn=PJ_DEL==='local'?prepName():((S.d.projects[PJ_DEL]||{}).name||'this exam prep');h+=`<div class="notice" role="alertdialog" aria-label="Delete exam prep" style="margin-top:12px;border-color:var(--red,#b42318)"><b>Delete ${esc(dn)} for good?</b> This removes the exam prep and everything in it from your account: its uploaded exams, scores, flashcards, videos, notes and Review later items. It cannot be undone.<div class="row" style="margin-top:8px"><button class="btn btn-sm" style="background:var(--red,#b42318);color:#fff" id="pj-del-yes">Delete for good</button><button class="btn btn-ghost btn-sm" id="pj-del-no">Keep it</button></div></div>`}
 h+=`<div class="row" style="justify-content:space-between;margin-top:20px"><h3 style="margin:0">My exam preps</h3>${plan}</div>`;
 const rows=[];
 if(loose)rows.push(`<tr><td><b>${esc(prepName())}</b> <span class="pill amber">Not saved to your account</span></td><td>${wsUps().length}</td><td>${wsUps().reduce((a,[i,u])=>a+(u.qs||[]).length,0)}</td><td>–</td><td><div class="row"><button class="btn btn-blue btn-sm" data-pje="1">Open</button>${ok?'<button class="btn btn-ghost btn-sm" id="pj-save">Save to my account</button>':''}<button class="btn btn-ghost btn-sm" data-pjd="local">Delete</button></div></td></tr>`);
 ps.forEach(([i,p])=>rows.push(`<tr><td>${i===cur?`<input type="text" id="pj-name" maxlength="60" value="${esc(p.name)}" aria-label="Rename this exam prep" style="min-width:160px"> <span class="pill green">Last opened</span>`:`<b>${esc(p.name)}</b>`}</td><td>${p.ne||0}</td><td>${p.nq||0}</td><td>${fmtD(p.up||p.at)}</td><td><div class="row">${i===cur?'<button class="btn btn-blue btn-sm" data-pje="1">Open</button>':`<button class="btn btn-blue btn-sm" data-pjo="${i}" ${ok?'':'disabled title="Your saving plan is off"'}>Open</button>`}<button class="btn btn-ghost btn-sm" data-pjd="${i}">Delete</button></div></td></tr>`));
 h+=rows.length?`<div class="tbl" style="margin-top:10px"><table class="stack"><thead><tr><th>Exam prep</th><th>Exams</th><th>Questions</th><th>Last saved</th><th></th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`:'<p class="small muted" style="margin-top:8px">No exam preps yet. Create one above.</p>';
 if(ok&&ps.length)h+=`<p class="small muted" style="margin-top:6px">You have saved ${ps.length} of ${U.admin?'unlimited':BILL.max}. Changes save on their own every minute and when you switch exam preps.</p>`;
 if(!ok&&ps.length)h+='<p class="small muted">Your saved exam preps are kept. Turn your plan back on to open them.</p>';
 h+=`<div id="pj-pay" class="notice" style="margin-top:12px" ${ok?'hidden':''}><b>Save your exam preps for ${money(BILL.price)} a month.</b> Without the plan you can work on one exam prep at a time in this browser. With it, keep up to ${BILL.max} in your account and open them again on any device. Cancel any time.
  <div class="row" style="margin-top:8px">${!signed&&!window.PB_ACCOUNT?'<span class="small">Sign in to the site first.</span>':!window.PB_ACCOUNT||!window.PB_ACCOUNT.checkout?'<span class="small">Payments open on the site\'s own web address. In this preview, the admin can give you access.</span>':`<button class="btn btn-blue btn-sm" id="pj-sub">${signed?'Subscribe for '+money(BILL.price)+' a month':'Sign in to subscribe'}</button><span class="small muted">Secure card payment through Stripe.</span>`}</div></div>`;
 if(stripe)h+=`<div class="row" style="margin-top:8px"><button class="btn btn-ghost btn-sm" id="pj-manage">Manage or cancel my plan</button>${PS.until?`<span class="small muted">${PS.cancel?'Ends':'Renews'} ${fmtD(PS.until)}</span>`:''}</div>`;
 const keep=$('#pp-name')?$('#pp-name').value:'';el.innerHTML=h;if(keep)$('#pp-name').value=keep}
$('#pj-card')&&$('#pj-card').addEventListener('click',async e=>{const t=e.target;if(t.disabled)return;
 if(t.id==='pj-save')saveProj(false);if(t.id==='pp-new')createPrep();if(t.closest('[data-pje]'))enterPrep();
 if(t.id==='pj-sub')pjCheckout('checkout','proj');if(t.id==='pj-manage')pjCheckout('portal','proj');
 if(t.id==='pj-pend-x'){PJ_PEND=null;renderProj()}
 if(t.id==='pj-pend-go'){const p=PJ_PEND;PJ_PEND={...p,ok:1};await pjGo(p.act,p.id,p.name)}
 if(t.id==='pj-pend-save'){const p=PJ_PEND;PJ_PEND=null;await saveProj(true);if(curProj()){PJ_PEND={...p,ok:1};await pjGo(p.act,p.id,p.name)}}
 const o=t.closest('[data-pjo]'),d=t.closest('[data-pjd]');
 if(o){if(!canSave()){pjPay();return}if(o.dataset.pjo===curProj())enterPrep();else await pjGo('open',o.dataset.pjo)}
 if(d){PJ_DEL=d.dataset.pjd;renderProj();const b=$('#pj-del-no');b&&b.focus();return}
 if(t.id==='pj-del-no'){PJ_DEL=null;renderProj()}
 if(t.id==='pj-del-yes'){const id=PJ_DEL;PJ_DEL=null;await purgePrep(id);renderProj();notify('Exam prep deleted from your account.')}});
// delete an exam prep the student made, and everything saved with it, so no record of it is left
async function purgePrep(id){const isCur=id==='local'||PG().proj===id,p=id==='local'?null:S.d.projects[id];const sc=id;
 const ups=new Set([...Object.keys((p&&p.uploads)||{}),...(isCur?wsUps().map(([i])=>i):[])]);const vids=new Set([...Object.keys((p&&p.vids)||{}),...(isCur?Object.keys(wsSnap().vids):[])]);
 if(isCur){await clearWs();PG().proj=null;PG().projName='';if(GEN)PG().mode='pb';savePG()}
 for(const k of ['notes','review'])for(const [i,x] of Object.entries(S.d[k]))if(x&&(x.sc===sc||(!x.sc&&ups.size&&[...ups].some(u=>String((x.ref&&x.ref.id)||x.id||'').startsWith('u:'+u+':')))))await S.del(k,i);
 let ch=false;for(const k of Object.keys(S.d.stats)){const m=/^u:([^:]+):/.exec(k);if(m&&ups.has(m[1])){delete S.d.stats[k];ch=true}}if(ch){S.saveLocal();if(S.synced)S.col().doc('stats').set({kind:'stats',item:S.d.stats}).catch(syncFail)}
 for(const i of ups){try{const d=await idb();d.transaction('pdf','readwrite').objectStore('pdf').delete(i)}catch(e){}}for(const v of vids){try{const d=await idb();d.transaction('pdf','readwrite').objectStore('pdf').delete('vid:'+v)}catch(e){}}
 if(p)await S.del('projects',id);PJ_LAST='';applyMode(true);refreshCounts();if(curView==='home')renderHome()}
$('#pj-card')&&$('#pj-card').addEventListener('change',e=>{if(e.target.id==='pj-name'){const id=curProj(),n=e.target.value.trim();PG().projName=n;savePG();if(id&&n&&canSave()){S.put('projects',id,{...S.d.projects[id],name:n})}applyMode(true)}});
$('#pj-card')&&$('#pj-card').addEventListener('keydown',e=>{if(e.target.id==='pp-name'&&e.key==='Enter'){e.preventDefault();createPrep()}});
// admin: price, limit, free access
function renderBillAdmin(){const el=$('#bl-card');if(!el||!U.admin)return;const subs=Object.values(SUBS_ALL);const cnt=(pl,f)=>subs.filter(x=>{const y=subOf(x,pl);return y&&f(y)}).length;
 if(!el.dataset.ready){el.dataset.ready=1;$('#bl-on').checked=BILL.on!==false;$('#bl-price').value=BILL.price;$('#bl-max').value=BILL.max;$('#bl-cur').value=BILL.cur||'usd';$('#pb-on').checked=BILL.pbOn!==false;$('#pb-price').value=BILL.pbPrice;$('#pb-free').value=BILL.pbFree;$('#pb-trial').value=BILL.pbTrial||0;$('#pb-up').value=BILL.pbUp||0;$('#pb-upm').value=pbUpM();if(BILL_OLD){const n=$('#bl-new');n&&(n.hidden=false)}}
 $('#pb-sum').textContent=`${cnt('pb',y=>y.sub&&planOk(y))} paying · ${cnt('pb',y=>y.status==='comp')} with free access · ${pbPriceTxt()}`;
 $('#bl-sum').textContent=`${cnt('proj',y=>y.sub&&planOk(y))} paying · ${cnt('proj',y=>y.status==='comp')} with free access · ${money(BILL.price)} a month · up to ${BILL.max} projects each`}
$('#bl-save')&&($('#bl-save').onclick=$('#pb-save').onclick=async()=>{const price=Math.round(parseFloat($('#bl-price').value)*100)/100,max=parseInt($('#bl-max').value,10),cur=($('#bl-cur').value||'usd').toLowerCase().replace(/[^a-z]/g,'').slice(0,3);const pbPrice=Math.round(parseFloat($('#pb-price').value)*100)/100,pbFree=Math.max(0,parseInt($('#pb-free').value,10)||0),pbTrial=Math.min(90,Math.max(0,parseInt($('#pb-trial').value,10)||0)),pbUp=Math.max(0,Math.round((parseFloat($('#pb-up').value)||0)*100)/100),pbUpMonths=Math.min(12,Math.max(1,parseInt($('#pb-upm').value,10)||6));if(pbUp&&!(pbUp>=0.5&&pbUp<=9999)){notify('Set the starting payment between 0.50 and 9999, or 0 for none.','err');return}if(!(pbPrice>=0.5&&pbPrice<=999)){notify('Set a patent bar price between 0.50 and 999.','err');return}
 if(!(price>=0.5&&price<=999)){notify('Set a price between 0.50 and 999.','err');return}if(!(max>=1&&max<=500)){notify('Set a project limit between 1 and 500.','err');return}
 try{await S.db.doc('cfg/billing').set({on:$('#bl-on').checked,price,max,cur:cur||'usd',pbOn:$('#pb-on').checked,pbPrice,pbFree,pbTrial,pbUp,pbUpMonths,up:Date.now()});notify('Saved. New prices apply to new subscribers; students who already pay keep their price.')}catch(e){notify('Could not save.','err')}});
$('#st-users')&&$('#st-users').addEventListener('click',async e=>{const b=e.target.closest('[data-comp]');if(!b||!U.admin)return;const uid=b.dataset.comp,pl=b.dataset.plan||'proj',cur=SUBS_ALL[uid]||{};
 const v={};for(const k in cur)if(/^c_/.test(k))v[k]=cur[k];if(cur.pb)v.pb=cur.pb;const pj=subOf(cur,'proj');if(pj)v.proj=pj;const x=v[pl];if(x&&x.status==='comp')delete v[pl];else v[pl]={status:'comp',by:'admin',at:Date.now()};
 try{if(Object.keys(v).length)await S.db.doc('subs/'+uid).set(v);else await S.db.doc('subs/'+uid).delete();notify('Saved.')}catch(err){notify('Could not save.','err')}});

// ───────── patent bar plan: a free preview, then a monthly plan (price, free questions and trial set by the admin) ─────────

function pbUsed(){let n=0;for(const k in S.d.stats)if(BYID[k])n++;return n}
function pbCanAnswer(q){if(GEN||pbOk()||!q||String(q.exam).startsWith('u:')||S.d.stats[q.id])return true;
 let extra=0;if(P&&P.mode!=='study')for(const k in P.ans)if(k!==q.id&&!S.d.stats[k]&&BYID[k])extra++;return pbUsed()+extra<(+BILL.pbFree||0)}
function pbOffer(why){const A=window.PB_ACCOUNT,signed=A?A.signedIn():!!U.id,tr=+BILL.pbTrial||0,free=+BILL.pbFree||0;
 const lead={questions:`You have used your ${free} free practice questions.`,videos:'This video is part of the full course.',finals:'The timed final exams are part of the full course.',view:'This part of the site is in the full course.'}[why]||'';
 return `<h3 style="margin:0 0 6px">Unlock the full patent bar course</h3>${lead?`<p class="small" style="margin:0 0 6px"><b>${esc(lead)}</b></p>`:''}
 <p class="small" style="margin:0 0 10px">${esc(pbPriceTxt())}${tr?`, after a ${tr}-day free trial`:''}. You get every topic and emphasis video, all ${PREVIEW?PREVIEW.total:(BANK.filter(q=>q.exam!=='pred'&&q.exam!=='adm').length||779)} past exam questions with plain-English explanations, the predicted questions, four timed final exams, flashcards and the original exam PDFs. Cancel any time.</p>
 <div class="row">${!A||!A.checkout?'<span class="small">Payments open on the site\'s own web address. In this preview, the admin can give you access.</span>':`<button class="btn btn-blue" data-pbsub="1">${signed?(tr?`Start my ${tr}-day free trial`:pbBuyTxt()):'Sign in to subscribe'}</button><span class="small muted">Secure card payment through Stripe.</span>`}</div>
 ${free&&why!=='questions'?`<p class="small muted" style="margin-top:8px">Not sure yet? Try ${free} practice questions and the first topic video free.</p>`:''}`}
function pbPay(why){let m=$('#pbpay');if(!m){m=document.createElement('div');m.id='pbpay';m.className='pbpay';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-label','Unlock the full course');document.body.appendChild(m);
  m.addEventListener('click',e=>{if(e.target===m||e.target.closest('[data-pbx]'))m.hidden=true})}
 m.innerHTML=`<div class="card pbpay-c">${pbOffer(why)}<div class="row" style="margin-top:10px;justify-content:flex-end"><button class="btn btn-ghost btn-sm" data-pbx="1">Not now</button></div></div>`;m.hidden=false}
function pbGate(){const lock=!GEN&&!pbOk();['patterns','exams','flash'].forEach(v=>{const sec=$('#v-'+v);if(!sec)return;sec.classList.toggle('locked',lock);let c=sec.querySelector(':scope>.lockcard');
  if(lock){if(!c){c=document.createElement('div');c.className='card lockcard';const h=sec.querySelector(':scope>h2');h?h.after(c):sec.prepend(c)}c.innerHTML=pbOffer('view')}else if(c)c.remove()});
 const nb=$('#pb-lockpill');if(nb)nb.hidden=!lock}
document.addEventListener('click',e=>{const b=e.target.closest('[data-pbsub]');if(b)pjCheckout('checkout','pb')});
pbGate();

}
