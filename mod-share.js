// المشاركة والنسخ الاحتياطي
V.share=()=>
  '<div class="card"><h3>📤 إرسال بياناتي</h3><p class="muted">بيتحوّل كل بياناتك لكود أو ملف تبعته لشريكك (واتساب مثلًا). تقدر تستخدمه كنسخة احتياطية كمان.</p>'
  +'<p class="muted">آخر نسخة احتياطية: <b>'+bkText()+'</b></p><button class="btn" onclick="doShare()">مشاركة</button><div class="row"><button class="btn alt" onclick="doCopy()">نسخ الكود</button><button class="btn alt" onclick="doFile()">حفظ كملف</button></div></div>'
  +'<div class="card"><h3>📥 استلام بيانات</h3><p class="muted">الصق الكود هنا أو اختار الملف، وهتشوف البيانات كاملة قبل ما تقرر تدمجها.</p>'
  +'<textarea id="inCode" placeholder="الصق الكود هنا"></textarea><label>أو اختار ملف</label><input type="file" id="inFile" accept=".txt,.json,text/plain" onchange="readFile(this)">'
  +'<button class="btn" onclick="doPreview()">عرض البيانات</button></div><div id="preview"></div>';
/* المشاركة */
async function getCode(){return enc(exportObj(D))}
function markBk(){try{localStorage.setItem('hesabati_bk',String(Date.now()))}catch(e){}}
function bkText(){try{const t=+localStorage.getItem('hesabati_bk');return t?new Date(t).toLocaleString('ar-EG'):'لسه ما اتعملتش'}catch(e){return '—'}}
const NATIVE=()=>{try{return window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform()&&Capacitor.Plugins&&Capacitor.Plugins.Share}catch(e){return null}};
async function nativeShare(code){const S=NATIVE();if(!S)return false;try{await S.share({title:'نسخة '+D.settings.name,text:code,dialogTitle:'حفظ أو إرسال النسخة'});markBk();return true}catch(e){return /cancel/i.test(String(e&&e.message))}}
async function doCopy(){
  const code=await getCode();
  try{await navigator.clipboard.writeText(code)}
  catch(e){const t=document.createElement('textarea');t.value=code;document.body.appendChild(t);t.select();document.execCommand('copy');t.remove()}
  markBk();toast('تم نسخ الكود، ابعته لشريكك');
}
async function doFile(){
  const code=await getCode();
  if(await nativeShare(code))return;
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([code],{type:'text/plain'}));
  a.download='hesabati-'+today()+'.txt';document.body.appendChild(a);a.click();a.remove();
  markBk();toast('تم حفظ الملف');
}
async function doShare(){
  const code=await getCode();
  if(await nativeShare(code))return;
  try{
    const file=new File([code],'hesabati-'+today()+'.txt',{type:'text/plain'});
    if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'بيانات '+D.settings.name});markBk();return}
    if(navigator.share){await navigator.share({title:'بيانات '+D.settings.name,text:code});markBk();return}
  }catch(e){if(e&&e.name==='AbortError')return}
  doCopy();
}
function readFile(inp){
  const fl=inp.files[0];if(!fl)return;
  const r=new FileReader();r.onload=()=>{$('inCode').value=r.result;doPreview()};r.readAsText(fl);
}
async function doPreview(){
  try{RX=await dec($('inCode').value);showPreview(RX)}
  catch(e){RX=null;$('preview').innerHTML='';toast('الكود مش صحيح أو ناقص')}
}
function showPreview(X){
  const rp=report(X,'',D.settings.inc);
  const ms=LISTS.map(k=>mergeList(D[k],X[k]));
  const add=ms.reduce((a,x)=>a+x.add,0),upd=ms.reduce((a,x)=>a+x.upd,0);
  const nm=id=>{const p=X.products.find(x=>x.id===id);return p?p.name:'—'};
  $('preview').innerHTML='<div class="card"><h3>📥 بيانات: '+esc(X.name||'شريك')+'</h3><p class="muted">'+(X.at?new Date(X.at).toLocaleString('ar-EG'):'')+'</p>'
   +repGrid(rp)
   +'<details><summary>الخامات والمنتجات ('+live(X.products).length+')</summary>'+live(X.products).map(p=>'<div class="line">'+esc(p.name)+(kindOf(p)==='prod'?' — منتج بوصفة — بيع '+f(p.price):' — المتاح '+f(stockOf(X,p.id))+(kindOf(p)==='raw'?' '+esc(p.unit||''):' — بيع '+f(p.price)))+'</div>').join('')+'</details>'
   +'<details><summary>المبيعات ('+live(X.sales).length+')</summary>'+live(X.sales).slice(-100).reverse().map(s=>'<div class="line">'+esc(s.date)+' — '+esc(nm(s.pid))+' — '+f(s.qty)+' × '+f(s.price)+'</div>').join('')+'</details>'
   +'<details><summary>المصروفات ('+live(X.expenses).length+')</summary>'+live(X.expenses).slice(-100).reverse().map(e=>'<div class="line">'+esc(e.date)+' — '+esc(e.desc)+' — '+f(e.amount)+'</div>').join('')+'</details>'
   +'<p>الدمج هيضيف <b>'+add+'</b> عنصر جديد ويحدّث <b>'+upd+'</b> عنصر، وبياناتك الحالية مش هتتمسح.</p>'
   +'<div class="row"><button class="btn" onclick="applyMerge()">دمج مع بياناتي</button><button class="btn red" onclick="applyReplace()">استبدال بياناتي</button><button class="btn alt" onclick="RX=null;$(\'preview\').innerHTML=\'\'">إغلاق</button></div></div>';
}
function applyMerge(){
  if(!RX)return;let add=0,upd=0;
  for(const k of LISTS){const m=mergeList(D[k],RX[k]);D[k]=m.list;add+=m.add;upd+=m.upd}
  save();RX=null;render();toast('تم الدمج: '+add+' جديد، '+upd+' محدّث');
}
function applyReplace(){
  if(!RX||!confirm('هيتم استبدال كل بياناتك ببيانات الشريك. متأكد؟'))return;
  for(const k of LISTS)D[k]=RX[k];
  save();RX=null;render();toast('تم الاستبدال');
}

App.tab('share','🔄','مشاركة',40);
