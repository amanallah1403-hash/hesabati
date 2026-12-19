// التقرير
V.home=()=>{
  const rp=report(D,ym,D.settings.inc);
  const ps=live(D.products).filter(p=>kindOf(p)!=='prod');
  const low=ps.filter(p=>stockOf(D,p.id)<=p.min);
  let val=0;for(const p of ps)val+=Math.max(0,stockOf(D,p.id))*avgCost(D,p.id);
  return '<div class="card"><div class="row"><label style="margin:0">الفترة</label><input type="month" style="flex:1" value="'+ym+'" onchange="ym=this.value;render()"><button class="sm" onclick="ym=\'\';render()">الكل</button></div></div>'
    +repGrid(rp)
    +'<div class="card"><b>قيمة المخزون الحالي:</b> '+M(val)+'</div>'
    +(low.length?'<div class="card warn"><b>⚠️ أصناف قاربت على النفاد</b>'+low.map(p=>'<div class="line">'+esc(p.name)+' — المتبقي '+f(stockOf(D,p.id))+'</div>').join('')+'</div>':'');
};
App.tab('home','📊','التقرير',30);
