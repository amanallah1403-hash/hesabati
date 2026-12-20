// اليومية: بيع ومشتريات ومصروفات
function shiftDay(n){const d=new Date(dy+'T12:00:00');d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
V.day=()=>{
  const r=report(D,dy,0);
  const ss=live(D.sales).filter(s=>s.date===dy);
  const ps=live(D.purchases).filter(p=>p.date===dy);
  const es=live(D.expenses).filter(e=>e.date===dy);
  const lbl=new Date(dy+'T12:00:00').toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const edt=(l,id)=>'<button class="del" onclick="editItem(\''+l+'\',\''+id+'\')">✏️</button>';
  const del=(l,id)=>'<button class="del" onclick="delItem(\''+l+'\',\''+id+'\')">🗑</button>';
  return '<div class="card"><div class="row"><button class="sm" onclick="dy=shiftDay(-1);render()">‹ السابق</button><input type="date" style="flex:1;min-width:130px" value="'+dy+'" onchange="dy=this.value||today();render()"><button class="sm" onclick="dy=shiftDay(1);render()">التالي ›</button></div><p class="muted" style="margin:8px 0 0;text-align:center">'+lbl+(dy===today()?' (النهاردة)':'')+'</p></div>'
   +'<div class="grid"><div class="stat"><span>مبيعات اليوم (قبل الضريبة)</span><b>'+M(r.net)+'</b></div><div class="stat tax"><span>ضريبة المبيعات</span><b>'+M(r.tax)+'</b></div><div class="stat"><span>مصروفات اليوم</span><b>'+M(r.exp)+'</b></div><div class="stat '+(r.np<0?'neg':'pos')+'"><span>صافي ربح اليوم</span><b>'+M(r.np)+'</b></div></div>'
   +payLine(ss)
   +'<div class="row"><button class="btn" onclick="saleForm()">+ بيع</button><button class="btn alt" onclick="purchaseForm()">+ مشتريات</button><button class="btn alt" onclick="expForm()">+ مصروف</button></div>'
   +'<div class="card"><b>🧾 المبيعات ('+ss.length+')</b>'+(ss.length?salesRows(ss,edt,del):'<p class="muted">مفيش مبيعات في اليوم ده.</p>')+'</div>'
   +'<div class="card"><b>📦 المشتريات ('+ps.length+')</b>'+(ps.length?ps.map(p=>'<div class="item"><div><b>'+esc(prodName(p.pid))+'</b><div class="muted">'+f(p.qty)+' × '+f(p.cost)+(p.adj?' • '+esc(p.reason||'جرد'):'')+'</div></div><b>'+M(p.qty*p.cost)+'</b>'+(p.adj?'':edt('purchases',p.id))+del('purchases',p.id)+'</div>').join(''):'<p class="muted">مفيش مشتريات في اليوم ده.</p>')+'</div>'
   +'<div class="card"><b>💸 المصروفات ('+es.length+')</b>'+(es.length?es.map(e=>'<div class="item"><div><b>'+esc(e.desc)+'</b></div><b>'+M(e.amount)+'</b>'+edt('expenses',e.id)+del('expenses',e.id)+'</div>').join(''):'<p class="muted">مفيش مصروفات في اليوم ده.</p>')+'</div>';
};
function purchaseForm(pid){
  const ps=live(D.products).filter(p=>kindOf(p)!=='prod');
  if(!pid&&!ps.length){toast('أضف خامة الأول من صفحة المخزون');return}
  modal('<h3>إضافة مشتريات'+(pid?': '+esc(prodName(pid)):'')+'</h3>'
   +(pid?'':'<label>الصنف</label><select id="upid" onchange="$(\'uc\').value=avgCost(D,this.value)||\'\'">'+ps.map(p=>'<option value="'+p.id+'">'+esc(p.name)+(p.unit?' ('+esc(p.unit)+')':'')+'</option>').join('')+'</select>')
   +'<label>الكمية'+(pid&&D.products.find(x=>x.id===pid).unit?' ('+esc(D.products.find(x=>x.id===pid).unit)+')':'')+'</label><input id="uq" inputmode="decimal">'
   +'<label>سعر الوحدة (بوحدة الشراء)</label><input id="uc" inputmode="decimal" value="'+((pid?avgCost(D,pid):avgCost(D,ps[0].id))||'')+'">'
   +'<label>ضريبة القيمة المضافة على الفاتورة % (اكتب 0 لو معفاة)</label><input id="uv" inputmode="decimal" value="'+(D.settings.pvat||0)+'">'
   +'<label>التاريخ</label><input id="ud" type="date" value="'+dy+'">'
   +'<button class="btn" onclick="savePurchase(\''+(pid||'')+'\')">حفظ</button>');
}
function savePurchase(pid){
  pid=pid||$('upid').value;
  const q=num($('uq').value),c=num($('uc').value);
  if(q<=0){toast('اكتب الكمية');return}
  D.purchases.push({id:uid(),date:$('ud').value||today(),pid:pid,qty:q,cost:c,vatr:num($('uv').value),updatedAt:Date.now()});
  save();closeM();render();toast('تمت إضافة المشتريات');
}
function saleForm(){
  const ps=live(D.products).filter(p=>kindOf(p)!=='raw').sort((a,b)=>a.name.localeCompare(b.name,'ar'));
  if(!ps.length){toast('أضف منتج الأول من صفحة المخزون');return}
  modal('<h3>عملية بيع</h3><label>المنتج</label><select id="sp" onchange="$(\'sprice\').value=this.selectedOptions[0].dataset.p">'
   +ps.map(p=>'<option value="'+p.id+'" data-p="'+p.price+'">'+esc(p.name)+(kindOf(p)==='prod'?' (يكفي '+f(canMake(D,p))+')':' (متاح '+f(stockOf(D,p.id))+')')+'</option>').join('')+'</select>'
   +'<label>الكمية</label><input id="sq" inputmode="decimal" value="1">'
   +'<label>سعر الوحدة'+(D.settings.incl?' (شامل الضريبة)':' (قبل الضريبة)')+'</label><input id="sprice" inputmode="decimal" value="'+ps[0].price+'">'
   +'<label>التاريخ</label><input id="sd" type="date" value="'+dy+'">'
   +'<button class="btn" onclick="saveSale()">حفظ البيع</button>');
}
function saveSale(){
  const pid=$('sp').value,q=num($('sq').value),pr=num($('sprice').value);
  const p=D.products.find(x=>x.id===pid);
  if(q<=0){toast('اكتب الكمية');return}
  let cost,cons;
  if(kindOf(p)==='prod'){
    cons=recipeNeeds(D,p,q);cost=recipeCost(D,p);
    if(!cons.length){toast('المنتج ده ملوش وصفة');return}
    const short=cons.filter(n=>stockOf(D,n.rid)<n.q-1e-9).map(n=>prodName(n.rid));
    if(short.length&&!confirm('الخامات دي مش كفاية في المخزون: '+short.join('، ')+'. تكمل؟'))return;
  }else{
    if(q>stockOf(D,pid)&&!confirm('الكمية أكبر من المتاح في المخزون. تكمل؟'))return;
    cost=avgCost(D,pid);
  }
  const rec={id:uid(),date:$('sd').value||today(),pid:pid,qty:q,price:pr,cost:cost,vat:D.settings.vat,incl:D.settings.incl,updatedAt:Date.now()};
  if(cons)rec.cons=cons;
  D.sales.push(rec);
  save();closeM();render();toast('تم تسجيل البيع');
}
function expForm(){
  modal('<h3>مصروف جديد</h3><label>البيان</label><input id="ed">'
   +'<label>المبلغ</label><input id="ea" inputmode="decimal">'
   +'<label>التاريخ</label><input id="edt" type="date" value="'+dy+'">'
   +'<button class="btn" onclick="saveExp()">حفظ</button>');
}
function saveExp(){
  const d=$('ed').value.trim(),a=num($('ea').value);
  if(!d||a<=0){toast('اكتب البيان والمبلغ');return}
  D.expenses.push({id:uid(),date:$('edt').value||today(),desc:d,amount:a,updatedAt:Date.now()});
  save();closeM();render();
}
function payLine(ss){
  if(!ss.some(s=>s.pay))return '';
  const p={};ss.forEach(s=>{const k=s.pay||'كاش';p[k]=(p[k]||0)+saleCalc(s).gross});
  return '<p class="muted" style="margin:0 4px 8px">💳 '+Object.keys(p).map(k=>esc(k)+': '+M(p[k])).join(' • ')+'</p>';
}
function salesRows(ss,edt,del){
  const g={},order=[];
  for(const s of ss){const k=s.inv||s.id;if(!g[k]){g[k]=[];order.push(k)}g[k].push(s)}
  return order.map(k=>{const L=g[k];
    if(!L[0].inv){const s=L[0];return '<div class="item"><div><b>'+esc(prodName(s.pid))+'</b><div class="muted">'+f(s.qty)+' × '+f(s.price)+'</div></div><b>'+M(saleCalc(s).gross)+'</b>'+edt('sales',s.id)+del('sales',s.id)+'</div>'}
    let tot=0,ds=0;L.forEach(s=>{tot+=saleCalc(s).gross;ds+=((s.lp||s.price)-s.price)*s.qty});
    return '<div class="item"><div><b>فاتورة ('+L.length+' أصناف) • '+esc(L[0].pay||'كاش')+'</b><div class="muted">'+L.map(s=>esc(prodName(s.pid))+' ×'+f(s.qty)).join('، ')+(ds>0.005?' • خصم '+f(ds):'')+'</div></div><b>'+M(tot)+'</b><button class="del" onclick="delInv(\''+L[0].inv+'\')">🗑</button></div>';
  }).join('');
}
function delInv(inv){
  if(!confirm('حذف الفاتورة كلها؟'))return;
  D.sales.forEach(s=>{if(s.inv===inv){s.deleted=true;s.updatedAt=Date.now()}});
  save();render();
}
function editItem(l,id){
  const x=D[l].find(i=>i.id===id);if(!x)return;
  let h='<h3>تعديل</h3>';
  if(l==='expenses')h+='<label>البيان</label><input id="e1" value="'+esc(x.desc)+'"><label>المبلغ</label><input id="e2" inputmode="decimal" value="'+x.amount+'">';
  else h+='<label>الكمية</label><input id="e1" inputmode="decimal" value="'+x.qty+'"><label>'+(l==='sales'?'سعر الوحدة':'سعر الوحدة (بوحدة الشراء)')+'</label><input id="e2" inputmode="decimal" value="'+(l==='sales'?x.price:x.cost)+'">';
  h+='<label>التاريخ</label><input id="e3" type="date" value="'+(x.date||today())+'"><button class="btn" onclick="saveEdit(\''+l+'\',\''+id+'\')">حفظ التعديل</button>';
  modal(h);
}
function saveEdit(l,id){
  const x=D[l].find(i=>i.id===id);if(!x)return;
  if(l==='expenses'){
    const d=$('e1').value.trim(),a=num($('e2').value);
    if(!d||a<=0){toast('اكتب البيان والمبلغ');return}
    x.desc=d;x.amount=a;
  }else{
    const q=num($('e1').value),v=num($('e2').value);
    if(q<=0){toast('اكتب الكمية');return}
    if(l==='sales'){if(x.cons&&x.qty>0){const r=q/x.qty;x.cons=x.cons.map(c=>({rid:c.rid,q:c.q*r}))}x.qty=q;x.price=v}
    else{x.qty=q;x.cost=v}
  }
  x.date=$('e3').value||x.date;x.updatedAt=Date.now();
  save();closeM();render();toast('تم التعديل');
}
App.tab('day','📅','اليومية',10);
