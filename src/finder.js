import {buildSearchIndex,searchCurriculum} from './engine/search-engine.js';

// Keep the current lesson mounted while browsing results, including drafts and answers.
export function mountFinder(main,data,lookup,card,esc){
  let index,activeHash;
  // A pupil can type after the URL changes but before hashchange fires.
  function rememberPage(){ activeHash=location.hash; }
  const root=document.createElement('section');
  root.className='finder';
  root.setAttribute('role','search');
  const options=items=>items.map(x=>`<option value="${esc(x.id)}">${esc(x.label)}</option>`).join('');
  root.innerHTML=`<div class="search-bar">
    <input type="search" id="globalSearch" aria-label="بحث في كل الدروس" placeholder="ابحث في ${data.lessons.length} درسًا…" autocomplete="off">
    <button type="button" id="filtersBtn" aria-expanded="false" aria-controls="findFilters" class="btn sm">تصفية</button>
  </div>
  <div id="findFilters" hidden>
    <label>السنة<select id="findGrade"><option value="">كل السنوات</option>${options(data.grades)}</select></label>
    <label>المقطع<select id="findUnit"></select></label>
    <label>المجال<select id="findStrand"><option value="">كل المجالات</option>${options(data.strands)}</select></label>
    <button class="btn sm" id="clearFind">مسح وإغلاق</button>
  </div>
  <div id="findResults" hidden></div>`;
  main.before(root);
  const q=s=>root.querySelector(s);
  const input=q('input'),grade=q('#findGrade'),unit=q('#findUnit'),strand=q('#findStrand');
  const panel=q('#findFilters'),results=q('#findResults'),toggle=q('#filtersBtn');
  function units(){
    unit.innerHTML='<option value="">كل المقاطع</option>'+data.grades.filter(g=>!grade.value||grade.value===g.id)
      .map(g=>`<optgroup label="${esc(g.label)}">${options(data.unitsByGrade.get(g.id)||[])}</optgroup>`).join('');
  }
  function expand(open){
    panel.hidden=!open;
    toggle.setAttribute('aria-expanded',String(open));
    toggle.textContent=open?'إخفاء':'تصفية';
  }
  function close(){
    input.value=grade.value=strand.value='';
    units();
    expand(false);
    results.replaceChildren();
    results.hidden=true;
    main.hidden=false;
  }
  function search(){
    rememberPage();
    if(!input.value.trim()&&!grade.value&&!unit.value&&!strand.value){
      main.hidden=false;results.hidden=true;results.replaceChildren();return;
    }
    index??=buildSearchIndex(data,lookup);
    const found=searchCurriculum(index,input.value,{gradeId:grade.value,unitId:unit.value,strandId:strand.value});
    main.hidden=true;
    results.hidden=false;
    results.innerHTML=`<div class="chip-row"><strong role="status">${found.total} نتيجة</strong>
      <button class="btn sm" data-close>العودة للصفحة</button></div>`+
      found.ambiguityNotices.map(a=>`<div class="card warn">«${esc(a.label)}» لها أكثر من قراءة. ${esc(a.evidence)}
      ${a.label==='كتب'?'<div class="chip-row"><a class="btn sm" href="#lesson/g4.u02.syntax.9106650f2c9f">كَتَبَ · الفاعل</a><a class="btn sm" href="#labs/irab/g5.u03.syntax.3ad991c5c2a3/1">كُتِبَ · نائب الفاعل</a><a class="btn sm" href="#lesson/g4.u06.syntax.990f23b79069">كُتُب · جمع التكسير</a></div>':''}</div>`).join('')+
      '<div class="grade-list"></div>';
    q('[data-close]').onclick=close;
    let offset=0;
    const more=document.createElement('button');
    more.className='btn block';
    more.textContent='عرض المزيد';
    function append(){
      const rows=found.results.slice(offset,offset+30);
      q('.grade-list').insertAdjacentHTML('beforeend',rows.map(({doc,fuzzy})=>
        (fuzzy?'<small>نتيجة تقريبية</small>':'')+card(doc.lesson)).join('')||'<p>لا توجد نتائج. جرّب تغيير المقطع أو السنة.</p>');
      offset+=rows.length;
      more.hidden=offset>=found.total;
    }
    more.onclick=append;
    results.append(more);
    append();
  }
  input.oninput=()=>{expand(true);search();};
  grade.onchange=()=>{units();search();};
  unit.onchange=()=>{
    if(unit.value&&!grade.value){
      const selected=unit.value;
      grade.value=data.R[selected].gradeRef;
      units();unit.value=selected;
    }
    search();
  };
  strand.onchange=search;
  toggle.onclick=()=>{rememberPage();expand(panel.hidden);};
  q('#clearFind').onclick=close;
  root.onkeydown=e=>{if(e.key==='Escape'){close();input.focus();}};
  results.onclick=e=>{if(e.target.closest('a')?.hash===location.hash)close();};
  close();
  return ()=>{if(activeHash!==location.hash)close();activeHash=location.hash;};
}
