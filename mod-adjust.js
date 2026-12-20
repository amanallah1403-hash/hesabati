// جرد المخزون وتسجيل الهالك
V.adj=()=>{
  const items=live(D.products).filter(p=>kindOf(p)!=='prod').sort((a,b)=>a.name.localeCompare(b.name,'ar'));
  const recent=live(D.purchases).filter(p=>p.adj).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)).slice(0,15);
  return '<div class="card"><h3>📋 جرد المخزون</h3><p class="muted">اكتب الكمية الفعلية اللي عندك. اللي هتسيبه فاضي مش هيتغيّر. النقص بيتسجّل هالك وبيتخصم من الربح.</p>'
   +(items.length?items.map(p=>'<div class="item"><div><b>'+esc(p.name)+'</b><div class="muted">المسجّل: '+f(stockOf(D,p.id))+' '+esc(p.unit||'')+'</div></div><input class="cnt" data-id="'+p.id+'" inputmode="decimal" placeholder="الفعلي" style="width:110px"></div>').join('')+'<button class="btn" onclick="saveCount()">حفظ الجرد</button>':'<p class="muted">مفيش أصناف لسه.</p>')
   +'</div><button class="btn alt" onclick="wasteForm()">🗑 تسجيل هالك (باظ أو اتكسر)</button>'
   +'<div class="card"><b>آخر التسويات</b>'+(recent.length?recent.map(p=>'<div class="item"><div><b>'+esc(prodName(p.pid))+'</b><div class="muted">'+esc(p.date)+' • '+esc(p.reason||'جرد')+' • '+(p.qty>0?'+':'')+f(p.qty)+'</div></div><b>'+M(p.qty*p.cost)+'</b><button class="del" onclick="delItem(\'purchases\',\''+p.id+'\')">🗑</button></div>').join(''):'<p class="muted">مفيش تسويات.</p>')+'</div>';
};
function saveCount(){
  let n=0;
  document.querySelectorAll('.cnt').forEach(inp=>{
    if(String(inp.value).trim()==='')return;
    const id=inp.dataset.id,diff=num(inp.value)-stockOf(D,id);
    if(Math.abs(diff)<1e-9)return;
    D.purchases.push({id:uid(),date:today(),pid:id,qty:diff,cost:avgCost(D,id),adj:true,reason:'جرد',updatedAt:Date.now()});n++;
  });
  if(!n){toast('مفيش فرق يتسجّل');return}
  save();render();toast('تم تسجيل '+n+' تسوية');
}
function wasteForm(){
  const ps=live(D.products).filter(p=>kindOf(p)!=='prod');
  if(!ps.length){toast('مفيش أصناف');return}
  modal('<h3>تسجيل هالك</h3><label>الصنف</label><select id="wp">'+ps.map(p=>'<option value="'+p.id+'">'+esc(p.name)+(p.unit?' ('+esc(p.unit)+')':'')+'</option>').join('')+'</select>'
   +'<label>الكمية الهالكة</label><input id="wq" inputmode="decimal"><label>السبب</label><input id="wr" value="هالك">'
   +'<button class="btn" onclick="saveWaste()">حفظ</button>');
}
function saveWaste(){
  const id=$('wp').value,q=num($('wq').value);
  if(q<=0){toast('اكتب الكمية');return}
  D.purchases.push({id:uid(),date:today(),pid:id,qty:-q,cost:avgCost(D,id),adj:true,reason:$('wr').value.trim()||'هالك',updatedAt:Date.now()});
  save();closeM();render();toast('تم تسجيل الهالك');
}
App.tab('adj','📋','جرد',25);
