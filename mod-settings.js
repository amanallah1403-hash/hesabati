// الإعدادات
V.set=()=>{const s=D.settings;return '<div class="card"><h3>⚙️ الإعدادات</h3>'
  +'<label>اسم النشاط</label><input id="s_name" value="'+esc(s.name)+'">'
  +'<label>العملة</label><input id="s_cur" value="'+esc(s.cur)+'">'
  +'<label>نسبة ضريبة المبيعات %</label><input id="s_vat" inputmode="decimal" value="'+s.vat+'">'
  +'<label>أسعار البيع</label><select id="s_incl"><option value="0"'+(s.incl?'':' selected')+'>بدون ضريبة (الضريبة تُضاف فوقها)</option><option value="1"'+(s.incl?' selected':'')+'>شاملة الضريبة</option></select>'
  +'<label>ضريبة المشتريات الافتراضية % (بتتخصم من ضريبة المبيعات. 0 لو مفيش)</label><input id="s_pvat" inputmode="decimal" value="'+(s.pvat||0)+'">'
  +'<label>نسبة ضريبة الدخل التقديرية على الربح %</label><input id="s_inc" inputmode="decimal" value="'+s.inc+'">'
  +'<button class="btn" onclick="saveSettings()">حفظ الإعدادات</button></div>'
  +'<div class="card"><button class="btn alt" onclick="installApp()">📲 تثبيت التطبيق على الموبايل</button><button class="btn red" onclick="wipe()">مسح كل البيانات</button></div>'
  +App.html('set')
  +'<div class="card"><h3>🧩 وحدات البرنامج (نسخة '+App.ver+')</h3>'+Object.keys(App.mods).map(n=>'<div class="mod"><span>'+esc(n)+'</span><span>'+(App.mods[n].ok?'✅':'❌')+'</span></div>').join('')
  +'<p class="muted">نسخة تلقائية من بياناتك: '+snapText()+'</p><button class="btn alt" onclick="restoreSnap()">↩️ استرجاع النسخة التلقائية</button></div>'
  +'<p class="muted">🔒 بياناتك محفوظة داخل تليفونك فقط ومش بتترفع على النت. امسح بيانات Chrome أو احذف التطبيق = تضيع، فخد نسخة احتياطية من صفحة "مشاركة".</p>'
  +'<p class="muted">الحسابات تقديرية حسب النسب اللي تدخلها، ومش بديل عن محاسب قانوني في الإقرارات الرسمية.</p>';};

function saveSettings(){
  const s=D.settings;s.name=$('s_name').value.trim()||'نشاطي';s.cur=$('s_cur').value.trim()||'ج.م';
  s.vat=num($('s_vat').value);s.incl=$('s_incl').value==='1';s.inc=num($('s_inc').value);s.pvat=num($('s_pvat').value);
  save();render();toast('تم الحفظ');
}
function wipe(){
  if(!confirm('هيتم مسح كل البيانات من التليفون ده. خدت نسخة احتياطية؟'))return;
  if(!confirm('تأكيد أخير: مسح كل البيانات؟'))return;
  D=blank();save();render();
}
function installApp(){
  if(dp){dp.prompt();dp=null}
  else toast('من قايمة Chrome اختار "تثبيت التطبيق" أو "إضافة إلى الشاشة الرئيسية"');
}

App.tab('set','⚙️','إعدادات',90);
function snapText(){try{const x=+localStorage.getItem('hesabati_snap_t');return x?new Date(x).toLocaleString('ar-EG'):'لسه'}catch(e){return '—'}}
function restoreSnap(){
  try{
    const d=JSON.parse(localStorage.getItem('hesabati_snap'));
    if(!d||!d.products){toast('مفيش نسخة تلقائية لسه');return}
    if(!confirm('هيتم استرجاع بياناتك لحالتها وقت آخر نسخة تلقائية، وأي حاجة اتسجلت بعدها هتتمسح. متأكد؟'))return;
    D=d;for(const k of LISTS)D[k]=D[k]||[];save();render();toast('تم الاسترجاع');
  }catch(e){toast('تعذّر الاسترجاع')}
}
