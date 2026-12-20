// قفل التطبيق برمز سري
const LKEY='hesabati_pin',LLEN='hesabati_pinlen',LREC='hesabati_rec';
let LK={buf:'',bad:0,until:0,on:false,hid:0,msg:''};
async function lockHash(s){
  try{if(typeof crypto!=='undefined'&&crypto.subtle){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('hesabati|'+s));return Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,'0')).join('')}}catch(e){}
  let h=5381;const t='hesabati|'+s;for(let i=0;i<t.length;i++)h=((h<<5)+h+t.charCodeAt(i))|0;return 'x'+(h>>>0).toString(16);
}
const lockHas=()=>{try{return !!localStorage.getItem(LKEY)}catch(e){return false}};
const lockLen=()=>{try{return +localStorage.getItem(LLEN)||4}catch(e){return 4}};
function lockShow(){
  if(!lockHas())return;
  let o=document.getElementById('lockov');
  if(!o){o=document.createElement('div');o.id='lockov';o.style.cssText='position:fixed;left:0;right:0;top:0;bottom:0;background:#0f766e;z-index:100;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;padding:20px;direction:rtl';document.body.appendChild(o)}
  const tt=document.getElementById('toast');if(tt)tt.style.zIndex='300';
  o.style.display='flex';LK.buf='';LK.on=true;LK.msg='';lockDraw();
}
function lockDraw(){
  const o=document.getElementById('lockov');if(!o)return;
  const n=lockLen();let dots='';for(let i=0;i<n;i++)dots+='<span style="display:inline-block;width:16px;height:16px;border-radius:50%;margin:0 6px;border:2px solid #fff;background:'+(i<LK.buf.length?'#fff':'transparent')+'"></span>';
  const keys=['1','2','3','4','5','6','7','8','9','','0','⌫'];
  o.innerHTML='<div style="font-size:44px">🔒</div><h2 style="margin:6px 0 16px">حساباتي</h2><div>'+dots+'</div><p style="min-height:22px;margin:12px 0">'+esc(LK.msg)+'</p>'
   +'<div style="display:grid;grid-template-columns:repeat(3,76px);gap:12px;direction:ltr">'+keys.map(k=>k===''?'<span></span>':'<button onclick="lockKey(\''+(k==='⌫'?'b':k)+'\')" style="height:64px;border-radius:50%;border:0;background:rgba(255,255,255,.18);color:#fff;font-size:24px;font-family:inherit">'+k+'</button>').join('')+'</div>'
   +'<button onclick="lockForgot()" style="margin-top:22px;background:none;border:0;color:#fff;text-decoration:underline;font-family:inherit;font-size:15px">نسيت الرمز؟</button>';
}
async function lockKey(d){
  if(Date.now()<LK.until){LK.msg='استنى شوية وحاول تاني';lockDraw();return}
  LK.buf=d==='b'?LK.buf.slice(0,-1):LK.buf+d;LK.msg='';
  if(LK.buf.length>=lockLen()){
    const h=await lockHash(LK.buf);
    if(h===localStorage.getItem(LKEY)){LK.on=false;LK.bad=0;const o=document.getElementById('lockov');if(o)o.style.display='none';return}
    LK.bad++;LK.buf='';LK.msg='الرمز غلط';
    if(LK.bad>=5){LK.until=Date.now()+30000;LK.bad=0;LK.msg='محاولات كتير. استنى 30 ثانية'}
  }
  lockDraw();
}
function lockForgot(){
  modal('<h3>نسيت الرمز</h3><p class="muted">اكتب كود الاسترجاع (8 أرقام) اللي ظهر لك لما فعّلت القفل.</p><input id="lrec" type="password" inputmode="numeric"><button class="btn" onclick="lockRecover()">إلغاء القفل</button>');
  const m=document.getElementById('modal');if(m){m.style.zIndex=200}
}
async function lockRecover(){
  const h=await lockHash($('lrec').value.trim());
  if(h!==localStorage.getItem(LREC)){toast('كود الاسترجاع غلط');return}
  try{localStorage.removeItem(LKEY);localStorage.removeItem(LLEN);localStorage.removeItem(LREC)}catch(e){}
  LK.on=false;const o=document.getElementById('lockov');if(o)o.style.display='none';
  closeM();const m=document.getElementById('modal');if(m)m.style.zIndex='';toast('تم إلغاء القفل');render();
}
function lockForm(mode){
  const pw=(id,l)=>'<label>'+l+'</label><input id="'+id+'" type="password" inputmode="numeric" maxlength="8">';
  modal('<h3>'+({new:'تفعيل القفل',change:'تغيير الرمز',off:'إلغاء القفل'}[mode])+'</h3>'
   +(mode!=='new'?pw('lk0','الرمز الحالي'):'')
   +(mode!=='off'?pw('lk1','الرمز الجديد (من 4 لـ 8 أرقام)')+pw('lk2','تأكيد الرمز الجديد'):'')
   +'<button class="btn" onclick="lockApply(\''+mode+'\')">حفظ</button>');
}
async function lockApply(mode){
  if(mode!=='new'){
    const h=await lockHash($('lk0').value.trim());
    if(h!==localStorage.getItem(LKEY)){toast('الرمز الحالي غلط');return}
  }
  if(mode==='off'){try{localStorage.removeItem(LKEY);localStorage.removeItem(LLEN);localStorage.removeItem(LREC)}catch(e){}closeM();render();toast('تم إلغاء القفل');return}
  const a=$('lk1').value.trim(),b=$('lk2').value.trim();
  if(!/^\d{4,8}$/.test(a)){toast('الرمز لازم يكون من 4 لـ 8 أرقام');return}
  if(a!==b){toast('الرمزين مش متطابقين');return}
  const rec=lockRand();
  try{localStorage.setItem(LKEY,await lockHash(a));localStorage.setItem(LLEN,String(a.length));localStorage.setItem(LREC,await lockHash(rec))}catch(e){toast('تعذّر الحفظ');return}
  modal('<h3>✅ تم تفعيل القفل</h3><p>اكتب كود الاسترجاع ده في ورقة أو ابعته لنفسك. هتحتاجه لو نسيت الرمز:</p><p style="font-size:30px;text-align:center;letter-spacing:4px;direction:ltr"><b>'+rec+'</b></p><p class="muted">الكود ده بيظهر مرة واحدة بس.</p><button class="btn" onclick="closeM();render()">كتبته</button>');
}
function lockRand(){
  try{const a=new Uint32Array(1);crypto.getRandomValues(a);return String(a[0]%1e8).padStart(8,'0')}catch(e){return String(Math.floor(Math.random()*1e8)).padStart(8,'0')}
}
App.hook('set',()=>{const h=lockHas();
  return '<div class="card"><h3>🔒 قفل التطبيق</h3><p class="muted">'+(h?'القفل شغّال. بيتقفل تاني لو سبت التطبيق أكتر من دقيقة.':'اختار رمز سري بيطلبه التطبيق عند الفتح.')+'</p>'
   +(h?'<button class="btn alt" onclick="lockForm(\'change\')">تغيير الرمز</button><button class="btn red" onclick="lockForm(\'off\')">إلغاء القفل</button>':'<button class="btn" onclick="lockForm(\'new\')">تفعيل القفل</button>')
   +'<p class="muted">القفل بيمنع الفتح العادي للتطبيق، لكن البيانات نفسها مش مشفّرة جوه التليفون.</p></div>'});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)LK.hid=Date.now();
  else if(LK.hid&&Date.now()-LK.hid>60000&&lockHas()&&!LK.on)lockShow();
});
lockShow();
