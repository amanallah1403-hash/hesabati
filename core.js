//<LOGIC
const KEY='hesabati_v1';
const LISTS=['products','purchases','sales','expenses','staff','slog'];
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const live=a=>(a||[]).filter(x=>!x.deleted);
const num=v=>{v=parseFloat(String(v==null?'':v).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace('،','.').replace(',','.'));return isFinite(v)?v:0};
const kindOf=p=>p.kind||'good';
function stockOf(D,pid){let q=0;for(const p of live(D.purchases))if(p.pid===pid)q+=p.qty;for(const s of live(D.sales)){if(s.pid===pid)q-=s.qty;if(s.cons)for(const c of s.cons)if(c.rid===pid)q-=c.q}return q}
function recipeNeeds(D,prod,qty){const out=[];for(const r of(prod.recipe||[])){const raw=D.products.find(x=>x.id===r.rid);if(!raw||raw.deleted)continue;out.push({rid:r.rid,q:r.qty*qty/(raw.f||1)})}return out}
function recipeCost(D,prod){let t=0;for(const n of recipeNeeds(D,prod,1))t+=n.q*avgCost(D,n.rid);return t}
function canMake(D,prod){let m=Infinity;for(const n of recipeNeeds(D,prod,1))if(n.q>0)m=Math.min(m,Math.floor(stockOf(D,n.rid)/n.q+1e-9));return m===Infinity?0:Math.max(0,m)}
function avgCost(D,pid){let q=0,t=0;for(const p of live(D.purchases))if(p.pid===pid){q+=p.qty;t+=p.qty*p.cost}return q?t/q:0}
function saleCalc(s){
  const base=s.qty*s.price;
  if(s.incl){const net=base/(1+s.vat/100);return{gross:base,net:net,tax:base-net,cogs:s.qty*s.cost}}
  const tax=base*s.vat/100;
  return{gross:base+tax,net:base,tax:tax,cogs:s.qty*s.cost};
}
function report(D,ym,incRate){
  const inM=x=>!ym||(x.date||'').startsWith(ym);
  let net=0,tax=0,cogs=0,n=0,exp=0,ptax=0,waste=0;
  for(const s of live(D.sales).filter(inM)){const c=saleCalc(s);net+=c.net;tax+=c.tax;cogs+=c.cogs;n++}
  for(const e of live(D.expenses).filter(inM))exp+=e.amount;
  for(const p of live(D.purchases).filter(inM)){if(p.adj){if(p.qty<0)waste+=-p.qty*p.cost}else ptax+=p.qty*p.cost*(p.vatr||0)/100}
  const gp=net-cogs,np=gp-exp-waste,it=Math.max(0,np)*(incRate||0)/100;
  return{n:n,net:net,tax:tax,cogs:cogs,gp:gp,exp:exp,waste:waste,ptax:ptax,due:tax-ptax,np:np,it:it,after:np-it};
}
function exportObj(D){const o={app:'hesabati',v:1,name:D.settings.name,at:Date.now()};for(const k of LISTS)o[k]=D[k]||[];return o}
function b64(buf){let s='';const u=new Uint8Array(buf);for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)}
async function enc(obj){
  const j=JSON.stringify(obj);
  if(typeof CompressionStream!=='undefined'){
    const cs=new Blob([j]).stream().pipeThrough(new CompressionStream('gzip'));
    return 'HSB2:'+b64(await new Response(cs).arrayBuffer());
  }
  return 'HSB1:'+btoa(unescape(encodeURIComponent(j)));
}
async function dec(s){
  s=String(s).replace(/\s+/g,'');let j;
  if(s.indexOf('HSB1:')===0)j=decodeURIComponent(escape(atob(s.slice(5))));
  else if(s.indexOf('HSB2:')===0){
    const bin=atob(s.slice(5));const u=Uint8Array.from(bin,c=>c.charCodeAt(0));
    const ds=new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'));
    j=await new Response(ds).text();
  }else throw new Error('bad');
  const o=JSON.parse(j);
  if(!o||o.app!=='hesabati')throw new Error('bad');
  for(const k of LISTS)o[k]=Array.isArray(o[k])?o[k]:[];
  return o;
}
function mergeList(mine,theirs){
  const m=new Map((mine||[]).map(x=>[x.id,x]));let add=0,upd=0;
  for(const t of(theirs||[])){const x=m.get(t.id);
    if(!x){m.set(t.id,t);add++}
    else if((t.updatedAt||0)>(x.updatedAt||0)){m.set(t.id,t);upd++}}
  return{list:Array.from(m.values()),add:add,upd:upd};
}
//</LOGIC

const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const f=n=>(+n).toLocaleString('en-US',{maximumFractionDigits:2});
const M=n=>f(n)+' '+esc(D.settings.cur);
const blank=()=>({settings:{name:'نشاطي',cur:'ج.م',vat:14,incl:false,inc:0,pvat:0},products:[],purchases:[],sales:[],expenses:[],staff:[],slog:[]});
const App={ver:'2.1',mods:{},errs:[],tabs:[],hooks:{},
  hook(n,f){(this.hooks[n]=this.hooks[n]||[]).push(f)},
  html(n){let h='';for(const f of(this.hooks[n]||[])){try{h+=f()}catch(e){this.fail('hook '+n,e)}}return h},
  tab(id,icon,label,order){this.tabs=this.tabs.filter(t=>t[0]!==id);this.tabs.push([id,icon,label,order||50]);this.tabs.sort((a,b)=>a[3]-b[3])},
  fail(name,e){const m=String(e&&e.message||e);if(this.errs.some(x=>x.name===name&&x.msg===m))return;this.errs.push({name:name,msg:m});if(this.mods[name])this.mods[name].ok=false;else this.mods[name]={ok:false}}};
function autoSnap(){try{const t=+localStorage.getItem('hesabati_snap_t')||0,cur=localStorage.getItem(KEY);if(cur&&Date.now()-t>3600000){localStorage.setItem('hesabati_snap',cur);localStorage.setItem('hesabati_snap_t',String(Date.now()))}}catch(e){}}
function load(){for(const k of[KEY,'hesabati_snap']){try{const d=JSON.parse(localStorage.getItem(k));if(d&&d.products){const b=blank();d.settings=Object.assign(b.settings,d.settings||{});for(const x of LISTS)d[x]=d[x]||[];return d}}catch(e){}}return blank()}
autoSnap();
let D=load();let view='day';let dy=today();let ym=today().slice(0,7);let RX=null;let dp=null;
function save(){try{localStorage.setItem(KEY,JSON.stringify(D))}catch(e){toast('تعذّر الحفظ، المساحة ممتلئة')}}
function toast(t){const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2600)}
function modal(h){$('modal').innerHTML='<div class="sheet">'+h+'</div>';$('modal').classList.add('on')}
function closeM(){$('modal').classList.remove('on');$('modal').innerHTML=''}
const prodName=id=>{const p=D.products.find(x=>x.id===id);return p?p.name:'—'};
function repGrid(r){
  const it=[['المبيعات (قبل الضريبة)',r.net],['ضريبة المبيعات المحصّلة',r.tax,'tax']];
  if(r.ptax>0)it.push(['ضريبة المشتريات (تُخصم)',r.ptax,'tax'],['صافي الضريبة المستحقة',r.due,'tax']);
  it.push(['تكلفة البضاعة المباعة',r.cogs],['مجمل الربح',r.gp,r.gp<0?'neg':'pos'],['المصروفات',r.exp]);
  if(r.waste>0)it.push(['هالك وفاقد',r.waste,'neg']);
  it.push(['صافي الربح',r.np,r.np<0?'neg':'pos'],['ضريبة الدخل التقديرية',r.it,'tax'],['الربح بعد ضريبة الدخل',r.after,r.after<0?'neg':'pos']);
  return '<div class="grid">'+it.map(a=>'<div class="stat '+(a[2]||'')+'"><span>'+a[0]+'</span><b>'+M(a[1])+'</b></div>').join('')+'</div><p class="muted">عدد فواتير البيع: '+r.n+'</p>';
}

const V={};

function renderNav(){
  $('nav').innerHTML=App.tabs.map(t=>'<button data-v="'+t[0]+'" onclick="go(\''+t[0]+'\')"><i>'+t[1]+'</i>'+t[2]+'</button>').join('');
}
function banner(){
  if(!App.errs.length)return '';
  return '<div class="card warn banner"><b>⚠️ في جزء في البرنامج فيه مشكلة</b><p class="muted">باقي البرنامج شغال عادي وبياناتك سليمة. ابعت النص ده للمطوّر:</p><textarea readonly>'+esc(App.errs.map(e=>e.name+': '+e.msg).join('\n'))+'</textarea></div>';
}
function render(){
  $('bn').textContent=D.settings.name;
  if(!V[view]&&App.tabs.length)view=App.tabs[0][0];
  document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===view));
  let h;
  try{h=V[view]()}catch(e){App.fail('صفحة '+view,e);h='<div class="card warn"><b>⚠️ الصفحة دي فيها مشكلة</b><p class="muted">روح لأي صفحة تانية، البرنامج شغال.</p></div>'}
  $('app').innerHTML=banner()+App.html('top')+h;
}
function go(v){view=v;render();scrollTo(0,0)}
function delItem(list,id){
  if(!confirm('متأكد من الحذف؟'))return;
  const x=D[list].find(i=>i.id===id);
  if(list==='products'&&x&&kindOf(x)==='raw'){const u=live(D.products).find(q=>(q.recipe||[]).some(r=>r.rid===id));if(u){toast('الخامة مستخدمة في وصفة: '+u.name);return}}
  if(x){x.deleted=true;x.updatedAt=Date.now()}
  save();closeM();render();
}

/* التحميل: كل ملف ميزة بيتحمّل لوحده، ولو واحد باظ الباقي يكمل */
const modOf=f=>String(f||'').split('/').pop().split('?')[0].replace(/\.js$/,'');
addEventListener('error',e=>{const n=modOf(e.filename);App.fail(n||'غير معروف',e.error||e.message);try{toast('حصل خطأ في: '+(n||'البرنامج'))}catch(_){}});
addEventListener('unhandledrejection',e=>{App.fail('عملية',e.reason)});
addEventListener('beforeinstallprompt',e=>{e.preventDefault();dp=e});
function loadMods(list,done){
  let i=0;
  (function nx(){
    if(i>=list.length)return done();
    const n=list[i++],s=document.createElement('script');
    App.mods[n]={ok:true};
    s.src=n+'.js';
    s.onload=nx;
    s.onerror=()=>{App.mods[n]={ok:false};App.errs.push({name:n,msg:'الملف مش موجود أو مش بيتحمّل'});nx()};
    document.body.appendChild(s);
  })();
}
if('serviceWorker' in navigator&&location.protocol.indexOf('http')===0)navigator.serviceWorker.register('sw.js').catch(()=>{});
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
loadMods(Array.isArray(window.MODULES)?window.MODULES:[],()=>{renderNav();render()});
