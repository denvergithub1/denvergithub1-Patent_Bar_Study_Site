// Student accounts and shared data through Supabase, for the copy of the site on
// GitHub Pages or your own domain. Turned on by supabaseUrl and supabaseAnonKey in
// config.js. See SUPABASE-SETUP.md. Inside Claude, the site uses Claude's own
// sign-in and storage instead, and this file does nothing.
(function(){
'use strict';
const CFG=window.PB_CONFIG||{};
if(window.claude&&window.claude.use)return;           // running inside Claude
if(!CFG.supabaseUrl||!CFG.supabaseAnonKey)return;       // not set up yet

// Accept the Project URL even with extra text pasted after it, such as /rest/v1/ or a trailing slash.
function baseUrl(u){u=String(u).trim();if(!/^https?:\/\//.test(u))u='https://'+u;try{const x=new URL(u);const m=x.pathname.match(/\/project\/([a-z0-9]{20})/);return m&&/supabase\.com$/.test(x.hostname)?`https://${m[1]}.supabase.co`:x.origin}catch(e){return u}}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let sb=null,session=null,adminP=null;
const ready=new Promise(res=>{
  const s=document.createElement('script');s.src='vendor/supabase.js';
  s.onload=async()=>{try{
      sb=window.supabase.createClient(baseUrl(CFG.supabaseUrl),CFG.supabaseAnonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
      const {data}=await sb.auth.getSession();session=data.session;
      sb.auth.onAuthStateChange((ev,ses)=>{
        if(ev==='PASSWORD_RECOVERY'){session=ses;openBox('newpw');return}
        const was=session&&session.user&&session.user.id,now=ses&&ses.user&&ses.user.id;session=ses;
        if(was!==now&&(ev==='SIGNED_IN'||ev==='SIGNED_OUT'))location.reload();
      });
    }catch(e){console.warn('Supabase did not start',e)}res()};
  s.onerror=()=>{console.warn('vendor/supabase.js did not load');res()};
  document.head.appendChild(s);
});

// ── a small document store on one table, shaped like the calls app.js makes ──
const listeners=new Set();
function rerun(coll){listeners.forEach(l=>{if(coll==null||l.coll===coll||l.path&&l.path.startsWith(coll+'/'))l.run()})}
let chan=null;
function realtime(){if(chan||!sb)return;try{chan=sb.channel('docs-changes').on('postgres_changes',{event:'*',schema:'public',table:'docs'},p=>{const r=p.new&&p.new.coll?p.new:p.old;rerun(r&&r.coll)}).subscribe()}catch(e){}}
setInterval(()=>{if(document.visibilityState==='visible')rerun(null)},45000);
const parent=p=>p.replace(/\/[^/]+$/,''),leaf=p=>p.replace(/^.*\//,'');
const rid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36);
function docRef(path){return{
  id:leaf(path),
  async set(v){const {error}=await sb.from('docs').upsert({path,coll:parent(path),id:leaf(path),data:v},{onConflict:'path'});if(error)throw error;rerun(parent(path))},
  async get(){const {data,error}=await sb.from('docs').select('data').eq('path',path).maybeSingle();if(error)throw error;return{exists:!!data,id:leaf(path),data:()=>data&&data.data}},
  async delete(){const {error}=await sb.from('docs').delete().eq('path',path);if(error)throw error;rerun(parent(path))},
  onSnapshot(cb,err){const l={path,run:async()=>{try{cb(await this.get())}catch(e){err&&err(e)}}};listeners.add(l);realtime();l.run();return()=>listeners.delete(l)}}}
function collRef(coll){let ord=null,lim=0;const q={
  doc:id=>docRef(coll+'/'+id),
  async add(v){const r=docRef(coll+'/'+rid());await r.set(v);return r},
  orderBy(f,dir){ord=[f,dir];return q},limit(n){lim=n;return q},
  async get(){const {data,error}=await sb.from('docs').select('id,data').eq('coll',coll);if(error)throw error;
    let rows=(data||[]).map(r=>({id:r.id,data:()=>r.data,_d:r.data}));
    if(ord){const [f,dir]=ord;rows.sort((a,b)=>((a._d||{})[f]>(b._d||{})[f]?1:-1)*(dir==='desc'?-1:1))}
    if(lim)rows=rows.slice(0,lim);return{docs:rows,metadata:{fromCache:false}}},
  onSnapshot(cb,err){const l={coll,run:async()=>{try{cb(await q.get())}catch(e){err&&err(e)}}};listeners.add(l);realtime();l.run();return()=>listeners.delete(l)}};return q}
const db={collection:collRef,doc:docRef};

function userApi(){const u=session.user;return{
  id:async()=>u.id,
  isOwner:async()=>isAdmin(),canEdit:async()=>isAdmin(),
  me:async()=>({name:(u.user_metadata&&u.user_metadata.name)||'',email:u.email}),
  profiles:async ids=>{const out={};try{const {data}=await sb.from('docs').select('id,data').eq('coll','stats').in('id',ids);(data||[]).forEach(r=>{if(r.data&&r.data.name)out[r.id]={name:r.data.name}})}catch(e){}return out}}}
function isAdmin(){if(!adminP)adminP=sb.rpc('is_admin').then(r=>!!r.data).catch(()=>false);return adminP}

// app.js talks to this the same way it talks to Claude's storage
window.claude={use:async k=>{await ready;if(!sb)throw new Error('offline');
  if(k==='db')return session?db:null;
  if(k==='user')return session?userApi():null;
  throw new Error('not available')}};

// ── sign-in box ──
const css=`.acct{position:fixed;inset:0;background:rgba(10,20,35,.55);display:flex;align-items:center;justify-content:center;z-index:200;padding:16px}
.acct[hidden]{display:none}.acct-c{background:var(--white,#fff);color:var(--text,#182a40);border-radius:14px;max-width:400px;width:100%;padding:24px;box-shadow:0 20px 50px rgba(0,0,0,.3)}
.acct-c h3{margin:0 0 4px;font:600 22px Lora,Georgia,serif}.acct-c label{display:block;font-size:13px;font-weight:600;margin:12px 0 4px}
.acct-c input{width:100%;padding:10px 12px;border:1px solid var(--border,#dde3ea);border-radius:8px;font:inherit;background:var(--bg,#f4f5f7);color:inherit}
.acct-c .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:16px}.acct-c .lnk{background:none;border:0;color:var(--accent,#0e7a70);cursor:pointer;font:inherit;font-size:13px;padding:0;text-decoration:underline}
.acct-msg{font-size:13px;margin-top:10px;min-height:18px}.acct-msg.err{color:var(--red,#dc2626)}.acct-msg.ok{color:var(--green,#16a34a)}
.acct-side{padding:4px 8px}
.hdr-acct{margin-left:0;display:flex;align-items:center;gap:8px;flex:none}
.hdr-acct .btn{min-height:36px;padding:6px 14px;font-size:14px;border-radius:8px;cursor:pointer;font-weight:600}
.hdr-in{background:#fff;color:var(--navy,#182a40);border:0}.hdr-up{background:var(--gold,#c9a227);color:#182a40;border:0}.hdr-out{background:transparent;color:#fff;border:1px solid rgba(255,255,255,.6)}
.hdr-em{color:#fff;opacity:.85;font-size:13px;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.acct-welcome{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;justify-content:space-between;background:var(--accent-l,#e6f4f1);border:1px solid var(--accent,#0e7a70);border-radius:12px;padding:12px 16px;margin-bottom:16px}
.acct-welcome .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.acct-welcome .lnk{background:none;border:0;color:var(--accent,#0e7a70);cursor:pointer;text-decoration:underline;font:inherit;font-size:13px}
@media(max-width:760px){.has-acct header .hbadge{display:none}.hdr-acct{margin-left:auto}.hdr-em{display:none}.hdr-acct .btn{padding:6px 10px;font-size:13px}header{padding:10px 12px}}
@media(max-width:380px){.hdr-up{display:none}}`;
function el(h){const d=document.createElement('div');d.innerHTML=h;return d.firstElementChild}
let box=null,mode='in';
let cssOn=false;function addCss(){if(!cssOn){cssOn=true;document.head.appendChild(el(`<style>${css}</style>`))}}
function openBox(m){mode=m||'in';addCss();if(!box){box=el(`<div class="acct" role="dialog" aria-modal="true" aria-label="Your account" hidden><div class="acct-c"></div></div>`);document.body.appendChild(box);
  box.addEventListener('click',e=>{if(e.target===box&&!CFG.requireSignIn)box.hidden=true});box.addEventListener('submit',e=>{e.preventDefault();go()});box.addEventListener('click',onClick)}
  const c=box.firstElementChild,t={in:'Sign in',up:'Create your account',reset:'Reset your password',newpw:'Choose a new password'}[mode];
  c.innerHTML=`<form><h3>${t}</h3><p style="font-size:14px;opacity:.8;margin:0">${mode==='up'?'Your progress, notes and scores are saved to your own private account.':mode==='reset'?'We will email you a link to set a new password.':mode==='newpw'?'Type a new password for your account.':'Welcome back. Your progress is waiting.'}</p>
  ${mode==='up'?'<label for="ac-name">Your name or username</label><input id="ac-name" autocomplete="nickname" required>':''}
  ${mode!=='newpw'?'<label for="ac-email">Email</label><input id="ac-email" type="email" autocomplete="email" required>':''}
  ${mode!=='reset'?`<label for="ac-pw">${mode==='newpw'?'New password':'Password'}</label><input id="ac-pw" type="password" minlength="8" autocomplete="${mode==='in'?'current-password':'new-password'}" required>`:''}
  <div class="acct-msg" id="ac-msg"></div>
  <div class="row"><button class="btn btn-blue" type="submit" id="ac-go">${{in:'Sign in',up:'Create account',reset:'Send the link',newpw:'Save password'}[mode]}</button>${CFG.requireSignIn&&mode==='in'?'':'<button class="btn btn-ghost" type="button" data-ac="close">Cancel</button>'}</div>
  <div class="row" style="margin-top:10px">${mode==='in'?'<button class="lnk" type="button" data-ac="up">New here? Create an account</button><button class="lnk" type="button" data-ac="reset">Forgot password?</button>':mode==='newpw'?'':'<button class="lnk" type="button" data-ac="in">I already have an account</button>'}</div></form>`;
  box.hidden=false;setTimeout(()=>{const f=c.querySelector('input');f&&f.focus()},50)}
function onClick(e){const a=e.target.closest('[data-ac]');if(!a)return;const k=a.dataset.ac;if(k==='close')box.hidden=true;else openBox(k)}
const msg=(t,k)=>{const m=box.querySelector('#ac-msg');m.textContent=t;m.className='acct-msg '+(k||'')};
async function go(){await ready;if(!sb){msg('Could not reach the sign-in service. Check your connection.','err');return}
  const v=id=>{const x=box.querySelector(id);return x?x.value.trim():''};const b=box.querySelector('#ac-go');b.disabled=true;msg('Working…');
  try{
    if(mode==='in'){const {error}=await sb.auth.signInWithPassword({email:v('#ac-email'),password:box.querySelector('#ac-pw').value});if(error)throw error;msg('Signed in.','ok')}
    else if(mode==='up'){const name=v('#ac-name');const {data,error}=await sb.auth.signUp({email:v('#ac-email'),password:box.querySelector('#ac-pw').value,options:{data:{name},emailRedirectTo:location.origin+location.pathname}});if(error)throw error;
      if(!data.session)msg('Almost done. Check your email and press the link to confirm your account, then sign in.','ok')}
    else if(mode==='reset'){const {error}=await sb.auth.resetPasswordForEmail(v('#ac-email'),{redirectTo:location.origin+location.pathname});if(error)throw error;msg('If that email has an account, a reset link is on its way.','ok')}
    else if(mode==='newpw'){const {error}=await sb.auth.updateUser({password:box.querySelector('#ac-pw').value});if(error)throw error;msg('Password saved.','ok');setTimeout(()=>{box.hidden=true},900)}
  }catch(e){msg(friendly(e),'err')}b.disabled=false}
function friendly(e){const m=(e&&e.message)||'Something went wrong.';if(/invalid login/i.test(m))return'That email and password do not match an account.';if(/not confirmed/i.test(m))return'Please confirm your email first. Check your inbox for the link.';if(/already registered/i.test(m))return'That email already has an account. Sign in instead.';if(/password/i.test(m)&&/at least/i.test(m))return'Use a password of at least 8 characters.';return m}

// sidebar controls
function side(){addCss();const st=document.getElementById('sync-st');if(!st)return;let s=document.getElementById('acct-side');if(!s){s=el('<div class="acct-side" id="acct-side"></div>');st.after(s)}
  // header button: always visible, on phones too (the sidebar extras are hidden on small screens)
  const hdr=document.querySelector('header');let hb=document.getElementById('hdr-acct');
  if(hdr&&!hb){hb=el('<div class="hdr-acct" id="hdr-acct"></div>');hdr.appendChild(hb);document.body.classList.add('has-acct')}
  // a welcome strip for visitors who are not signed in
  let wb=document.getElementById('acct-welcome');const main=document.querySelector('main');
  if(!session&&main&&!wb&&sessionStorage.getItem('pb.wb')!=='x'){wb=el('<div class="acct-welcome" id="acct-welcome" role="region" aria-label="Create your account"><div><b>Create your free account</b><span> so your progress, notes and scores are saved to your account and come back on any device. Without an account they stay only in this browser, and a private or incognito window erases them when it closes.</span></div><div class="row"><button class="btn btn-blue btn-sm" data-ac="up">Create account</button><button class="btn btn-ghost btn-sm" data-ac="in">Sign in</button><button class="lnk" data-ac="wbx" aria-label="Hide this message">Not now</button></div></div>');main.prepend(wb)}
  if(session&&wb)wb.remove();
  if(session){const em=session.user.email;st.textContent='Your account ('+em+'), on every device';s.innerHTML='<button class="btn btn-ghost btn-sm" id="ac-out">Sign out</button>';s.querySelector('#ac-out').onclick=()=>sb.auth.signOut();
    if(hb){hb.innerHTML='<span class="hdr-em"></span><button class="btn btn-sm hdr-out" id="hdr-out">Sign out</button>';hb.querySelector('.hdr-em').textContent=em;hb.querySelector('#hdr-out').onclick=()=>sb.auth.signOut()}}
  else{st.textContent='This browser only. Sign in to keep your progress safe in your own account.';s.innerHTML='<button class="btn btn-blue btn-sm" id="ac-in">Sign in or create account</button>';s.querySelector('#ac-in').onclick=()=>openBox('in');
    if(hb){hb.innerHTML='<button class="btn btn-sm hdr-in" data-ac="in">Sign in</button><button class="btn btn-sm hdr-up" data-ac="up">Create account</button>'}}}
document.addEventListener('click',e=>{const a=e.target.closest('#hdr-acct [data-ac],#acct-welcome [data-ac]');if(!a)return;const k=a.dataset.ac;if(k==='wbx'){sessionStorage.setItem('pb.wb','x');const w=document.getElementById('acct-welcome');if(w)w.remove();return}openBox(k)});
// Paid files in private storage (config.js privateContent:true). Supabase only signs a link for a student
// whose patent bar plan is on, or for the admin (the rule is in supabase-setup.sql), so nobody else can download them.
{
  // privateContent off but the paid files are not on the website: use private storage anyway
  let auto=null;const onHost=()=>auto||(auto=fetch('data/bank.json',{method:'HEAD',cache:'no-store'}).then(r=>r.ok).catch(()=>true));
  const FREE=CFG.freeVideos||['01-novelty-and-prior-art-102','how-to-use-this-site'],cache={};
  const isPrivate=p=>/^data\/(bank|predicted)\.json$/.test(p)||/^exams\//.test(p)||(/^(videos|captions)\//.test(p)&&!FREE.some(f=>p.includes('/'+f+'.')));
  window.PB_CONTENT={isPrivate:async p=>isPrivate(p)&&(CFG.privateContent||!(await onHost())),url:async p=>{await ready;if(!sb)return null;const c=cache[p];if(c&&c.t>Date.now())return c.u;
    try{const {data,error}=await sb.storage.from(CFG.contentBucket||'course').createSignedUrl(p,6*3600);if(error||!data)return null;cache[p]={u:data.signedUrl,t:Date.now()+5*3600e3};return data.signedUrl}catch(e){return null}}};
}

// monthly saving plan: the server functions in supabase/functions open Stripe's own payment pages
async function payPage(name,plan){await ready;if(!sb)throw new Error('offline');if(!session){openBox('in');return}
  const {data,error}=await sb.functions.invoke(name,{body:{back:location.origin+location.pathname,plan:plan==='pb'?'pb':'proj'}});
  if(error||!data||!/^https:\/\//.test(data.url||''))throw error||new Error('no payment page');location.href=data.url}
window.PB_ACCOUNT={open:openBox,signedIn:()=>!!session,checkout:plan=>payPage('create-checkout',plan),portal:plan=>payPage('billing-portal',plan)};
const boot=()=>ready.then(()=>{if(!sb)return;side();if(!session&&CFG.requireSignIn)openBox('in')});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
