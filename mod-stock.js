// المخزون: الخامات والمنتجات والوصفات
V.stock=()=>{
  const all=live(D.products).sort((a,b)=>a.name.localeCompare(b.name,'ar'));
  const raws=all.filter(p=>kindOf(p)==='raw'),prods=all.filter(p=>kindOf(p)==='prod'),goods=all.filter(p=>kindOf(p)==='good');
  const click=id=>'onclick="productForm(\''+id+'\')"';
  const rawH=p=>{const q=stockOf(D,p.id);return '<div class="item" '+click(p.id)+'><div><b>'+esc(p.name)+'</b><div class="muted">متوسط التكلفة '+M(avgCost(D,p.id))+' / '+esc(p.unit||'')+'</div></div><div class="qty '+(q<=p.min?'low':'')+'">'+f(q)+'<div class="muted">'+esc(p.unit||'')+'</div></div></div>'};
  const prodH=p=>{const c=recipeCost(D,p),n=(p.recipe||[]).length;const net=D.settings.incl?p.price/(1+D.settings.vat/100):p.price;const mg=net>0?(net-c)/net*100:0;const cm=canMake(D,p);
    return '<div class="item" '+click(p.id)+'><div><b>'+esc(p.name)+'</b><div class="muted">'+(n?'تكلفة '+M(c)+' • بيع '+M(p.price)+' • هامش '+f(mg)+'%':'⚠️ ملوش وصفة لسه')+'</div></div><div class="qty '+(n&&cm<=0?'low':'')+'">'+(n?f(cm):'—')+'<div class="muted">يكفي</div></div></div>'};
  const goodH=p=>{const q=stockOf(D,p.id);return '<div class="item" '+click(p.id)+'><div><b>'+esc(p.name)+'</b><div class="muted">تكلفة '+M(avgCost(D,p.id))+' • بيع '+M(p.price)+'</div></div><div class="qty '+(q<=p.min?'low':'')+'">'+f(q)+'</div></div>'};
  return '<div class="row"><button class="btn" onclick="productForm(null,\'raw\')">+ خامة</button><button class="btn" onclick="productForm(null,\'prod\')">+ منتج بوصفة</button></div>'
   +'<button class="btn alt" onclick="productForm(null,\'good\')">+ بضاعة جاهزة (بتتباع زي ما اتشرت)</button>'
   +(all.length?'':'<p class="empty">ابدأ بإضافة الخامات (بن، لبن، سكر...) وبعدها المنتجات وحدد مكوّنات كل منتج.</p>')
   +(raws.length?'<div class="sec">🧂 الخامات</div>'+raws.map(rawH).join(''):'')
   +(prods.length?'<div class="sec">☕ المنتجات</div>'+prods.map(prodH).join(''):'')
   +(goods.length?'<div class="sec">📦 بضاعة جاهزة</div>'+goods.map(goodH).join(''):'');
};
let RC=[];
function productForm(id,kind){
  const p=id?D.products.find(x=>x.id===id):null;
  kind=p?kindOf(p):(kind||'good');
  if(kind==='prod'&&!live(D.products).some(x=>kindOf(x)==='raw')){toast('ضيف الخامات الأول، وبعدها المنتجات');return}
  const T={raw:'خامة',prod:'منتج',good:'بضاعة جاهزة'}[kind];
  let h='<h3>'+(p?'تعديل ':'جديد: ')+T+'</h3><label>الاسم</label><input id="pn" value="'+esc(p?p.name:'')+'">';
  if(kind==='raw'){
    h+='<label>وحدة الشراء (كجم، لتر، علبة...)</label><input id="pu" value="'+esc(p?p.unit:'كجم')+'">'
     +'<label>وحدة الاستخدام في الوصفة (جرام، مل، قطعة...)</label><input id="puu" value="'+esc(p?(p.uu||p.unit):'جرام')+'">'
     +'<label>كام وحدة استخدام في وحدة الشراء الواحدة؟ (كجم = 1000 جرام. لو نفس الوحدة اكتب 1)</label><input id="pf" inputmode="decimal" value="'+(p?(p.f||1):1000)+'">'
     +'<label>حد التنبيه (بوحدة الشراء)</label><input id="pm" inputmode="decimal" value="'+(p?p.min:0)+'">';
  }else{
    h+='<label>سعر البيع للعميل'+(D.settings.incl?' (شامل الضريبة)':' (قبل الضريبة)')+'</label><input id="pp" inputmode="decimal" oninput="rcSum()" value="'+(p?p.price:'')+'">';
    if(kind==='good')h+='<label>حد التنبيه (أقل كمية)</label><input id="pm" inputmode="decimal" value="'+(p?p.min:0)+'">';
  }
  if(kind==='prod'){
    RC=p?JSON.parse(JSON.stringify(p.recipe||[])):[];
    h+='<div class="sec">🧂 مكوّنات الوحدة الواحدة</div><div id="rc"></div><button class="sm" style="width:100%;margin-bottom:8px" onclick="rcAdd()">+ إضافة خامة</button><div id="rcs" class="card"></div>';
  }
  if(!p&&kind!=='prod')h+='<label>كمية افتتاحية (اختياري)</label><input id="pq" inputmode="decimal"><label>تكلفة الوحدة</label><input id="pc" inputmode="decimal">';
  h+='<div class="row"><button class="btn" onclick="saveProduct(\''+(id||'')+'\',\''+kind+'\')">حفظ</button>'
   +(p&&kind!=='prod'?'<button class="btn alt" onclick="purchaseForm(\''+id+'\')">+ مشتريات</button>':'')
   +(p?'<button class="btn red" onclick="delItem(\'products\',\''+id+'\')">حذف</button>':'')+'</div>';
  modal(h);
  if(kind==='prod'){if(!RC.length)rcAdd();else rcRender()}
}
function rawList(){return live(D.products).filter(x=>kindOf(x)==='raw').sort((a,b)=>a.name.localeCompare(b.name,'ar'))}
function rcAdd(){RC.push({rid:rawList()[0].id,qty:0});rcRender()}
function rcRender(){
  const raws=rawList();
  for(const r of RC)if(!raws.some(x=>x.id===r.rid))r.rid=raws[0].id;
  $('rc').innerHTML=RC.map((r,i)=>{const raw=raws.find(x=>x.id===r.rid);
    return '<div class="rrow"><select onchange="RC['+i+'].rid=this.value;rcRender()">'+raws.map(x=>'<option value="'+x.id+'"'+(x.id===r.rid?' selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select>'
     +'<input inputmode="decimal" placeholder="الكمية" value="'+(r.qty||'')+'" oninput="RC['+i+'].qty=num(this.value);rcSum()"><span class="muted">'+esc(raw.uu||raw.unit||'')+'</span><button class="del" onclick="RC.splice('+i+',1);rcRender()">✖</button></div>'}).join('');
  rcSum();
}
function rcSum(){
  const box=$('rcs');if(!box)return;
  const tmp={recipe:RC.filter(r=>r.qty>0)};const c=recipeCost(D,tmp);
  const pr=num($('pp')?$('pp').value:0);const net=D.settings.incl?pr/(1+D.settings.vat/100):pr;
  const pf=net-c;
  box.innerHTML='<div class="line">تكلفة الخامات للوحدة: <b>'+M(c)+'</b></div><div class="line">سعر البيع قبل الضريبة: <b>'+M(net)+'</b></div><div class="line">ربح الوحدة: <b style="color:'+(pf<0?'var(--red)':'var(--p)')+'">'+M(pf)+'</b>'+(net>0?' ('+f(pf/net*100)+'%)':'')+'</div>';
}
function saveProduct(id,kind){
  const name=$('pn').value.trim();if(!name){toast('اكتب الاسم');return}
  const g=k=>$(k)?num($(k).value):0;
  const data={name:name,kind:kind};
  if(kind==='raw'){
    data.unit=$('pu').value.trim()||'وحدة';data.uu=$('puu').value.trim()||data.unit;
    data.f=g('pf')>0?g('pf'):1;data.min=g('pm');data.price=0;
  }else{
    data.price=g('pp');data.min=g('pm');
    if(kind==='prod'){
      data.recipe=RC.filter(r=>r.qty>0).map(r=>({rid:r.rid,qty:r.qty}));
      if(!data.recipe.length){toast('ضيف خامة واحدة على الأقل بكمية');return}
    }
  }
  if(id){const p=D.products.find(x=>x.id===id);Object.assign(p,data);p.updatedAt=Date.now()}
  else{
    const p=Object.assign({id:uid(),updatedAt:Date.now()},data);D.products.push(p);
    const q=g('pq'),c=g('pc');
    if(q>0)D.purchases.push({id:uid(),date:today(),pid:p.id,qty:q,cost:c,updatedAt:Date.now()});
  }
  save();closeM();render();
}
App.tab('stock','📦','المخزون',20);
