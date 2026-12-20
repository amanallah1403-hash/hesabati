// فاتورة بأكتر من صنف: أزرار المنتجات + خصم + طريقة الدفع
(function(){const st=document.createElement('style');st.textContent='.pgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.pb{background:#e3efed;color:var(--p);border:0;border-radius:12px;padding:12px 4px;font-family:inherit;font-size:14px;display:flex;flex-direction:column;gap:4px;align-items:center}.pb span{font-size:12px;color:var(--m)}.prow{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px dashed var(--b)}.pq{display:flex;align-items:center;gap:8px}.ptot div{display:flex;justify-content:space-between;padding:3px 0}';(document.head||document.body).appendChild(st)})();
let CART=[],POS={disc:0,mode:'amt',pay:'كاش',date:''};
const posProds=()=>live(D.products).filter(p=>kindOf(p)!=='raw').sort((a,b)=>a.name.localeCompare(b.name,'ar'));
function saleForm(){
  const ps=posProds();
  if(!ps.length){toast('أضف منتج الأول من صفحة المخزون');return}
  CART=[];POS={disc:0,mode:'amt',pay:'كاش',date:dy};
  modal('<h3>🧾 فاتورة جديدة</h3><div class="pgrid">'
   +ps.map(p=>'<button class="pb" onclick="posAdd(\''+p.id+'\')"><b>'+esc(p.name)+'</b><span>'+f(p.price)+'</span></button>').join('')+'</div>'
   +'<div class="card" style="margin-top:10px" id="pcart"></div>'
   +'<div class="row"><div style="flex:1"><label>خصم</label><input id="pdisc" inputmode="decimal" onchange="posSet()"></div><div style="width:110px"><label>نوعه</label><select id="pmode" onchange="posSet()"><option value="amt">جنيه</option><option value="pct">%</option></select></div></div>'
   +'<label>طريقة الدفع</label><select id="ppay" onchange="posSet()"><option>كاش</option><option>فيزا</option><option>أخرى</option></select>'
   +'<label>التاريخ</label><input id="pdate" type="date" value="'+POS.date+'" onchange="posSet()">'
   +'<div class="card ptot" id="ptot" style="margin-top:10px"></div>'
   +'<button class="btn" onclick="posSave()">تسجيل الفاتورة</button>');
  posUpd();
}
function posSet(){
  POS.disc=num($('pdisc').value);POS.mode=$('pmode').value;POS.pay=$('ppay').value;POS.date=$('pdate').value||dy;
  posUpd();
}
function posCalc(){
  const base=CART.reduce((a,l)=>a+l.qty*l.price,0);
  const d=POS.mode==='pct'?base*Math.min(100,Math.max(0,POS.disc))/100:Math.min(base,Math.max(0,POS.disc));
  const ratio=base>0?(base-d)/base:1;
  let net=0,tax=0,gross=0;
  for(const l of CART){const c=saleCalc({qty:l.qty,price:l.price*ratio,cost:0,vat:D.settings.vat,incl:D.settings.incl});net+=c.net;tax+=c.tax;gross+=c.gross}
  return{base:base,disc:d,ratio:ratio,net:net,tax:tax,gross:gross};
}
function posUpd(){
  const t=posCalc();
  $('pcart').innerHTML=CART.length?CART.map((l,i)=>'<div class="prow"><div><b>'+esc(prodName(l.pid))+'</b><div class="muted">'+f(l.price)+' × '+f(l.qty)+'</div></div><div class="pq"><button class="sm" onclick="posQty('+i+',-1)">−</button><b>'+f(l.qty)+'</b><button class="sm" onclick="posQty('+i+',1)">+</button></div><b>'+f(l.qty*l.price)+'</b></div>').join(''):'<p class="muted">دوس على المنتجات لإضافتها.</p>';
  $('ptot').innerHTML='<div><span>إجمالي الأصناف</span><b>'+M(t.base)+'</b></div>'+(t.disc>0?'<div><span>خصم</span><b>- '+M(t.disc)+'</b></div>':'')
   +'<div><span>ضريبة المبيعات</span><b>'+M(t.tax)+'</b></div><div style="font-size:18px"><span>الإجمالي المطلوب</span><b>'+M(t.gross)+'</b></div>';
}
function posAdd(pid){
  const p=D.products.find(x=>x.id===pid);if(!p)return;
  if(kindOf(p)==='prod'&&!(p.recipe||[]).length){toast('المنتج ده ملوش وصفة');return}
  const l=CART.find(x=>x.pid===pid);
  if(l)l.qty++;else CART.push({pid:pid,qty:1,price:p.price});
  posUpd();
}
function posQty(i,d){CART[i].qty+=d;if(CART[i].qty<=0)CART.splice(i,1);posUpd()}
function posSave(){
  posSet();
  if(!CART.length){toast('الفاتورة فاضية');return}
  const t=posCalc(),inv=uid(),date=POS.date||today(),recs=[],need={};
  for(const l of CART){
    const p=D.products.find(x=>x.id===l.pid);let cost,cons;
    if(kindOf(p)==='prod'){
      cons=recipeNeeds(D,p,l.qty);cost=recipeCost(D,p);
      if(!cons.length){toast('المنتج '+p.name+' ملوش وصفة');return}
      cons.forEach(n=>{need[n.rid]=(need[n.rid]||0)+n.q});
    }else{cost=avgCost(D,l.pid);need[l.pid]=(need[l.pid]||0)+l.qty}
    const r={id:uid(),date:date,pid:l.pid,qty:l.qty,price:l.price*t.ratio,lp:l.price,cost:cost,vat:D.settings.vat,incl:D.settings.incl,inv:inv,pay:POS.pay,updatedAt:Date.now()};
    if(cons)r.cons=cons;
    recs.push(r);
  }
  const short=Object.keys(need).filter(id=>stockOf(D,id)<need[id]-1e-9).map(prodName);
  if(short.length&&!confirm('مش كفاية في المخزون: '+short.join('، ')+'. تكمل؟'))return;
  recs.forEach(r=>D.sales.push(r));
  save();closeM();render();toast('تم تسجيل الفاتورة: '+f(t.gross)+' '+D.settings.cur);
}
