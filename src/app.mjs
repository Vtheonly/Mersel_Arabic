import {join,links} from '../data/engine.mjs'
import {names,catalog,normalize} from './catalog.mjs'
const $=id=>document.getElementById(id)
function el(tag,text){
  const node=document.createElement(tag)
  if(text)node.textContent=text
  return node
}
const number=n=>n.toLocaleString('ar-EG')
async function init(){
  const db=join(await Promise.all(names.map(async name=>{
    const res=await fetch('./data/parts/'+name+'.json')
    if(!res.ok)throw Error(name)
    return res.json()
  })))
  const R=db.records, back=links(db), {grades,units,strands,search}=catalog(db)
  const labels=ids=>ids.map(id=>R[id].label).join('، ')
  const related=(id,kind)=>(back[id]||[]).map(x=>R[x.id]).filter(r=>r.kind===kind)
  const state={grade:'g1',unit:'g1.u01',strand:'',query:''}
  for(const id of strands)$('strand').add(new Option(R[id].label,id))
  function details(id){
    const l=R[id],body=$('body'),name=el('h2',l.label)
    name.id='name'
    body.replaceChildren(el('b',labels([state.grade,l.unitRef,l.strandRef])),name)
    if(['suggested','review'].includes(l.status)){
      const note=el('p',l.status==='review'?'يحتاج العنوان أو موضعه إلى مراجعة الطبعة.':'نشاط مقترح للتدريب.')
      note.className='note';body.append(note)
    }
    function field(title,value){body.append(el('h3',title),el('p',value))}
    field('أنشطة مقترحة',labels(l.operationRefs))
    const tags=l.tagRefs.filter(t=>R[t].kind==='concept')
    if(tags.length)field('مفاهيم مرتبطة',labels(tags))
    const variants=related(id,'variant')
    if(variants.length)field('عناوين أخرى في المراجع',variants.map(x=>x.label).join('، '))
    const cases=new Set(tags.flatMap(t=>related(t,'ambiguity')))
    if(cases.size){
      body.append(el('h3','للمعلّم · مسائل تحتاج إلى سياق'))
      for(const c of cases){
        const item=el('details')
        item.append(el('summary',c.label),el('p',c.alternatives.join(' · ')),el('p',c.decision.evidence))
        body.append(item)
      }
    }
    const sources=el('details')
    sources.append(el('summary','المراجع'))
    for(const s of new Set([...l.sourceRefs,...variants.flatMap(v=>v.sourceRefs)])){
      const a=el('a',R[s].label);a.href=R[s].url;a.target='_blank';a.rel='noopener noreferrer'
      sources.append(a,el('br'))
    }
    body.append(sources);$('detail').showModal();$('detail').scrollTop=0
  }
  function render(){
    const searching=!!normalize(state.query)
    for(const button of $('units').children)button.setAttribute('aria-pressed',!searching&&button.value===state.unit)
    const rows=search(state)
    $('title').textContent=searching?'نتائج البحث':R[state.unit].label
    $('count').textContent='العدد: '+number(rows.length)
    $('list').replaceChildren()
    for(const [id,l] of rows){
      const btn=el('button'),text=el('span',l.label)
      btn.className='row '+l.strandRef.split('.')[1]
      if(searching)text.append(el('em',R[l.unitRef].label))
      btn.append(el('small',R[l.strandRef].label),text)
      btn.onclick=()=>details(id)
      $('list').append(btn)
    }
    if(!rows.length)$('list').append(el('p','لا توجد نتائج. جرّب مجالًا آخر أو غيّر كلمات البحث.'))
  }
  function selectGrade(id){
    state.grade=id;state.unit=units(id)[0][0];state.query=$('search').value='';state.strand=$('strand').value=''
    for(const b of $('grades').children)b.setAttribute('aria-pressed',b.value===id)
    $('units').replaceChildren()
    for(const [key,u] of units(id)){
      const b=el('button');b.value=key
      b.append(el('span',number(u.order)),u.label)
      b.onclick=()=>{state.unit=key;state.query=$('search').value='';render()}
      $('units').append(b)
    }
    $('units').scrollLeft=0
    render()
  }
  for(const [id,g] of grades){
    const b=el('button',g.label.replace(' ابتدائي','').replace('السنة ',''))
    b.value=id;b.onclick=()=>selectGrade(id);$('grades').append(b)
  }
  $('search').oninput=e=>{state.query=e.target.value;render()}
  $('strand').onchange=e=>{state.strand=e.target.value;render()}
  $('app').hidden=false;selectGrade(state.grade)
  $('status').textContent='الدليل جاهز'
  if('serviceWorker' in navigator){
    try{
      await navigator.serviceWorker.register('./sw.js')
      await navigator.serviceWorker.ready
      $('status').textContent='متاح دون اتصال';$('status').className='ready'
    }catch{ $('status').textContent='الحفظ دون اتصال غير متاح' }
  }
}
init().catch(error=>{
  console.error(error)
  $('status').textContent='تعذّر التحميل'
  $('error').textContent='تعذّر فتح الدليل. تحقّق من الاتصال ثم أعد تحميل الصفحة.'
})
