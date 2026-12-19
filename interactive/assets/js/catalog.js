import {join} from '../../data/engine.mjs';
import {names} from '../../src/catalog.mjs';
const $=id=>document.getElementById(id);
const grade=$('catalogGrade'),unit=$('catalogUnit'),strand=$('catalogStrand'),search=$('catalogSearch'),list=$('catalogList'),status=$('catalogStatus');
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const routes=[
[/تصريف الماضي مع المخاطب والغائب/, 'past'],
[/الجملة الاسمية|المبتدأ والخبر/, 'nominal'],
[/كان وأخواتها/, 'kana'],
[/إنّ وأخواتها/, 'inna'],
[/النعت|الصفة/, 'naat'],
[/حروف الجر|الجار والمجرور/, 'prep'],
[/جمع المذكر السالم/, 'plural'],
[/المبني للمجهول|نائب الفاعل/, 'passive'],
[/المثنى/, 'dual'],
[/جمع المؤنث السالم/, 'fpl'],
[/الجذر والمصدر/, 'root']
];
const options=(select,items,all)=>{select.innerHTML='<option value="">'+escape(all)+'</option>'+items.map(([v,t])=>'<option value="'+escape(v)+'">'+escape(t)+'</option>').join('')};
async function init(){
 try{
  const parts=await Promise.all(names.map(async n=>{const response=await fetch('../../data/parts/'+n+'.json');if(!response.ok)throw Error(n+' '+response.status);return response.json()}));
  const db=join(parts);const R=db.records;
  const grades=Object.entries(R).filter(([,r])=>r.kind==='grade').sort((a,b)=>a[1].number-b[1].number);
  const units=Object.entries(R).filter(([,r])=>r.kind==='unit');
  const strands=Object.entries(R).filter(([,r])=>r.kind==='strand');
  options(grade,grades.map(([id,r])=>[id,r.label]),'كل السنوات');
  options(strand,strands.map(([id,r])=>[id,r.label]),'كل المجالات');
  function updateUnits(){const g=grade.value;options(unit,units.filter(([,r])=>!g||r.gradeRef===g).sort((a,b)=>a[1].order-b[1].order).map(([id,r])=>[id,r.label]),'كل المقاطع')}
  function render(){
   const g=grade.value,u=unit.value,st=strand.value,q=search.value.trim();
   const entries=Object.entries(R).filter(([,r])=>r.kind==='lesson').filter(([id,r])=>(!g||R[r.unitRef].gradeRef===g)&&(!u||r.unitRef===u)&&(!st||r.strandRef===st)&&(!q||[r.label,R[r.unitRef].label].join(' ').includes(q)));
   status.textContent='عدد الدروس في النتيجة: '+entries.length+' — فهرس تعليمي، وليس جميعها دروساً تفاعلية مكتملة.';
   list.innerHTML=entries.map(([id,r])=>{
    const key=routes.find(([re])=>re.test(r.label))?.[1];
    const unitName=R[r.unitRef]?.label||'';
    const gradeName=R[R[r.unitRef]?.gradeRef]?.label||'';
    const subject=R[r.strandRef]?.label||r.strandRef.replace('strand.','');
    return '<article class="catalog-entry"><div><small>'+escape(gradeName)+' · '+escape(unitName)+' · '+escape(subject)+'</small><h3>'+escape(r.label)+'</h3><span class="catalog-tag '+(key?'ready':'pending')+'">'+(key?'عرض تفاعلي مرتبط':'درس مفهرس — المحتوى التفاعلي قيد التطوير')+'</span></div>'+(key?'<button class="btn sm" data-catalog-lesson="'+key+'">ابدأ الشرح ←</button>':'')+'</article>';
   }).join('')||'<p>لا توجد نتائج مطابقة.</p>';
   list.querySelectorAll('[data-catalog-lesson]').forEach(b=>b.addEventListener('click',()=>{
     const target=document.querySelector('[data-lk="'+b.dataset.catalogLesson+'"]');
     if(target)target.click();
     const nav=document.querySelector('.nav-pill[data-nav="lessons"]');if(nav)nav.click();
   }));
  }
  grade.addEventListener('change',()=>{updateUnits();render()});
  [unit,strand].forEach(el=>el.addEventListener('change',render));
  search.addEventListener('input',render);
  updateUnits();render();
 }catch(err){status.textContent='تعذّر تحميل الفهرس. تحقق من الاتصال ثم أعد المحاولة.';console.error('Catalog load:',err)}
}
init();
