// تذكير بالنسخة الاحتياطية
const bkDays=()=>{try{return +localStorage.getItem('hesabati_bkdays')||7}catch(e){return 7}};
function bkDue(){
  try{
    if(!live(D.sales).length&&!live(D.products).length)return null;
    if(Date.now()<(+localStorage.getItem('hesabati_bksn')||0))return null;
    const t=+localStorage.getItem('hesabati_bk')||0;
    if(!t)return -1;
    const d=Math.floor((Date.now()-t)/864e5);
    return d>=bkDays()?d:null;
  }catch(e){return null}
}
function bkLater(){try{localStorage.setItem('hesabati_bksn',String(Date.now()+864e5))}catch(e){}render()}
async function bkNow(){await doShare();render()}
App.hook('top',()=>{
  if(view==='share')return '';
  const d=bkDue();if(d===null)return '';
  return '<div class="card warn"><b>💾 وقت النسخة الاحتياطية</b><p class="muted">'+(d<0?'لسه ما اتاخدتش نسخة احتياطية.':'آخر نسخة من '+d+' يوم.')+' خدها دلوقتي عشان شغلك يفضل محفوظ.</p><div class="row"><button class="btn" onclick="bkNow()">خد نسخة الآن</button><button class="btn alt" onclick="bkLater()">ذكّرني بكرة</button></div></div>';
});
App.hook('set',()=>'<div class="card"><h3>💾 تذكير النسخة الاحتياطية</h3><label>ذكّرني كل</label><select onchange="try{localStorage.setItem(\'hesabati_bkdays\',this.value)}catch(e){}toast(\'تم\')">'
  +[3,7,14,30].map(n=>'<option value="'+n+'"'+(bkDays()===n?' selected':'')+'>'+n+' يوم</option>').join('')+'</select></div>');
