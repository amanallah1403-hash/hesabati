// الموظفين والمرتبات: تأخير وغياب وخصومات ومكافآت وسلف
(function(){const st=document.createElement('style');st.textContent='nav button{font-size:10px!important}nav button i{font-size:18px!important}';(document.head||document.body).appendChild(st)})();
const SLBL={late:'تأخير',absent:'غياب',deduct:'خصم',bonus:'مكافأة',advance:'سلفة'};
let SM=today().slice(0,7);
function payrollOf(D,sid,ym){
  const st=D.staff.find(x=>x.id===sid)||{salary:0};
  const r={salary:st.salary||0,late:0,absent:0,deduct:0,bonus:0,adv:0};
  for(const l of live(D.slog)){
    if(l.sid!==sid||!(l.date||'').startsWith(ym))continue;
    if(l.type==='late')r.late+=l.amount;
    else if(l.type==='absent')r.absent+=l.amount;
    else if(l.type==='deduct')r.deduct+=l.amount;
    else if(l.type==='bonus')r.bonus+=l.amount;
    else if(l.type==='advance')r.adv+=l.amount;
  }
  r.pen=r.late+r.absent+r.deduct;
  r.cost=Math.max(0,r.salary-r.pen+r.bonus);
  r.net=r.cost-r.adv;
  return r;
}
const paidExp=(sid,ym)=>live(D.expenses).find(e=>e.spay===sid+'|'+ym);
V.staff=()=>{
  const ss=live(D.staff).sort((a,b)=>a.name.localeCompare(b.name,'ar'));
  let tc=0,tn=0;ss.forEach(s=>{const p=payrollOf(D,s.id,SM);tc+=p.cost;tn+=p.net});
  const hdr='<div class="card"><div class="row"><label style="margin:0">الشهر</label><input type="month" style="flex:1" value="'+SM+'" onchange="SM=this.value||SM;render()"></div></div>'
   +'<button class="btn" onclick="staffForm()">+ موظف جديد</button>';
  if(!ss.length)return hdr+'<p class="empty">مفيش موظفين لسه. دوس "موظف جديد" وسجّل اسمه ومرتبه.</p>';
  return hdr+'<div class="grid"><div class="stat"><span>إجمالي تكلفة المرتبات</span><b>'+M(tc)+'</b></div><div class="stat pos"><span>المطلوب دفعه (بعد السلف)</span><b>'+M(tn)+'</b></div></div>'
   +ss.map(s=>{
     const p=payrollOf(D,s.id,SM),pe=paidExp(s.id,SM);
     const logs=live(D.slog).filter(l=>l.sid===s.id&&(l.date||'').startsWith(SM)).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
     const row=(t,v,c)=>'<div class="line" style="display:flex;justify-content:space-between"><span>'+t+'</span><b'+(c?' style="color:'+c+'"':'')+'>'+v+'</b></div>';
     return '<div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><div><b>'+esc(s.name)+'</b><div class="muted">'+esc(s.role||'')+'</div></div><button class="sm" onclick="staffForm(\''+s.id+'\')">تعديل</button></div>'
      +row('المرتب الأساسي',M(p.salary))
      +(p.late?row('خصم تأخير','- '+M(p.late),'var(--red)'):'')+(p.absent?row('خصم غياب','- '+M(p.absent),'var(--red)'):'')+(p.deduct?row('خصومات أخرى','- '+M(p.deduct),'var(--red)'):'')
      +(p.bonus?row('مكافآت','+ '+M(p.bonus),'var(--p)'):'')
      +row('صافي المرتب (تكلفة)',M(p.cost))
      +(p.adv?row('سلف اتاخدت','- '+M(p.adv),'var(--amb)')+row('المتبقي يتدفع',M(p.net)):'')
      +'<div class="row" style="margin-top:8px"><button class="btn alt" onclick="staffLogForm(\''+s.id+'\')">+ تسجيل (تأخير / غياب / خصم)</button></div>'
      +(pe?'<p class="muted">✅ اتصرف يوم '+esc(pe.date)+' بمبلغ '+M(pe.amount)+(Math.abs(pe.amount-p.cost)>0.005?' ⚠️ اتغيّر بعد الصرف':'')+'</p><button class="btn red" onclick="staffUnpay(\''+s.id+'\')">إلغاء الصرف</button>'
          :'<button class="btn" onclick="staffPay(\''+s.id+'\')">صرف مرتب الشهر</button>')
      +(logs.length?'<details><summary>سجل الشهر ('+logs.length+')</summary>'+logs.map(l=>'<div class="line" style="display:flex;justify-content:space-between;align-items:center"><span>'+esc(l.date)+' • '+SLBL[l.type]+(l.qty?' ('+f(l.qty)+(l.type==='late'?' د':' يوم')+')':'')+(l.note?' • '+esc(l.note):'')+'</span><span><b>'+M(l.amount)+'</b> <button class="del" onclick="staffDelLog(\''+l.id+'\')">🗑</button></span></div>').join('')+'</details>':'')
      +'</div>';
   }).join('');
};
function staffForm(id){
  const s=id?D.staff.find(x=>x.id===id):null;
  modal('<h3>'+(s?'تعديل موظف':'موظف جديد')+'</h3><label>الاسم</label><input id="sf1" value="'+esc(s?s.name:'')+'">'
   +'<label>الوظيفة</label><input id="sf2" value="'+esc(s?(s.role||''):'')+'">'
   +'<label>المرتب الشهري</label><input id="sf3" inputmode="decimal" value="'+(s?s.salary:'')+'">'
   +'<label>عدد أيام الشهر (لحساب يوم الغياب)</label><input id="sf4" inputmode="decimal" value="'+(s?(s.wd||30):30)+'">'
   +'<label>ساعات الشغل في اليوم (لحساب دقيقة التأخير)</label><input id="sf5" inputmode="decimal" value="'+(s?(s.hrs||8):8)+'">'
   +'<div class="row"><button class="btn" onclick="staffSave(\''+(id||'')+'\')">حفظ</button>'+(s?'<button class="btn red" onclick="staffDel(\''+id+'\')">حذف</button>':'')+'</div>');
}
function staffSave(id){
  const name=$('sf1').value.trim();if(!name){toast('اكتب الاسم');return}
  const d={name:name,role:$('sf2').value.trim(),salary:num($('sf3').value),wd:num($('sf4').value)||30,hrs:num($('sf5').value)||8};
  if(id){const s=D.staff.find(x=>x.id===id);Object.assign(s,d);s.updatedAt=Date.now()}
  else D.staff.push(Object.assign({id:uid(),updatedAt:Date.now()},d));
  save();closeM();render();
}
function staffDel(id){
  if(!confirm('حذف الموظف؟ سجل الخصومات القديم هيفضل محفوظ.'))return;
  const s=D.staff.find(x=>x.id===id);if(s){s.deleted=true;s.updatedAt=Date.now()}
  save();closeM();render();
}
function staffLogForm(sid){
  const s=D.staff.find(x=>x.id===sid);
  modal('<h3>تسجيل لـ '+esc(s.name)+'</h3><label>النوع</label><select id="sl1" onchange="slCalc(1)"><option value="late">تأخير</option><option value="absent">غياب</option><option value="deduct">خصم آخر</option><option value="bonus">مكافأة</option><option value="advance">سلفة</option></select>'
   +'<div id="slq"><label id="slql">عدد دقايق التأخير</label><input id="sl2" inputmode="decimal" oninput="slCalc()"></div>'
   +'<label>المبلغ (بيتحسب لوحده وتقدر تعدّله)</label><input id="sl3" inputmode="decimal">'
   +'<label>التاريخ</label><input id="sl4" type="date" value="'+today()+'">'
   +'<label>ملاحظة (اختياري)</label><input id="sl5">'
   +'<button class="btn" onclick="staffLogSave(\''+sid+'\')">حفظ</button>');
  window.SLSID=sid;
}
function slCalc(typeChanged){
  const s=D.staff.find(x=>x.id===window.SLSID);if(!s)return;
  const t=$('sl1').value,q=num($('sl2').value);
  $('slq').style.display=(t==='late'||t==='absent')?'':'none';
  $('slql').textContent=t==='late'?'عدد دقايق التأخير':'عدد أيام الغياب';
  if(typeChanged)$('sl2').value='';
  const day=s.salary/(s.wd||30);
  const v=t==='late'?q*day/(s.hrs||8)/60:t==='absent'?q*day:0;
  if(t==='late'||t==='absent')$('sl3').value=v?Math.round(v*100)/100:'';
}
function staffLogSave(sid){
  const t=$('sl1').value,a=num($('sl3').value),q=num($('sl2').value);
  if(a<=0){toast('اكتب المبلغ');return}
  D.slog.push({id:uid(),sid:sid,date:$('sl4').value||today(),type:t,qty:(t==='late'||t==='absent')?q:0,amount:a,note:$('sl5').value.trim(),updatedAt:Date.now()});
  save();closeM();render();toast('تم التسجيل');
}
function staffDelLog(id){
  if(!confirm('حذف السطر ده؟'))return;
  const l=D.slog.find(x=>x.id===id);if(l){l.deleted=true;l.updatedAt=Date.now()}
  save();render();
}
function staffPay(sid){
  const s=D.staff.find(x=>x.id===sid),p=payrollOf(D,sid,SM);
  if(p.cost<=0){toast('مفيش مرتب يتصرف');return}
  if(!confirm('صرف مرتب '+s.name+' عن '+SM+'؟\nالتكلفة: '+f(p.cost)+(p.adv?'\nالمتبقي يتدفع بعد السلف: '+f(p.net):'')+'\nهيتسجّل في المصروفات.'))return;
  D.expenses.push({id:uid(),date:today(),desc:'مرتب '+s.name+' — '+SM,amount:p.cost,spay:sid+'|'+SM,updatedAt:Date.now()});
  save();render();toast('تم صرف المرتب وتسجيله في المصروفات');
}
function staffUnpay(sid){
  const e=paidExp(sid,SM);if(!e)return;
  if(!confirm('إلغاء الصرف؟ هيتشال من المصروفات.'))return;
  e.deleted=true;e.updatedAt=Date.now();save();render();
}
App.tab('staff','👥','الموظفين',35);
