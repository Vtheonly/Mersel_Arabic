import {icon} from './icons.js';
// Each entry has both subject forms and both predicate forms, so the animation
// changes the right word without detaching Arabic combining marks.
const verbs = [
 ['kana','كَانَ','كَانَتِ','الماضي','الجَوُّ','بَارِدٌ','بَارِدًا'],
 ['asbaha','أَصْبَحَ','أَصْبَحَتِ','في الصباح','الفَلَّاحُ','نَشِيطٌ','نَشِيطًا'],
 ['adha','أَضْحَى','أَضْحَتِ','وقت الضحى','الجَوُّ','دَافِئٌ','دَافِئًا'],
 ['amsa','أَمْسَى','أَمْسَتِ','في المساء','العَامِلُ','مُتْعَبٌ','مُتْعَبًا'],
 ['zalla','ظَلَّ','ظَلَّتِ','الاستمرار نهارًا','الحَارِسُ','يَقِظٌ','يَقِظًا'],
 ['bata','بَاتَ','بَاتَتِ','خلال الليل','الطِّفْلُ','آمِنٌ','آمِنًا'],
 ['sara','صَارَ','صَارَتِ','التحوّل','المَاءُ','ثَلْجٌ','ثَلْجًا'],
 ['laysa','لَيْسَ','لَيْسَتِ','النفي','الطَّرِيقُ','طَوِيلٌ','طَوِيلًا'],
 ['zala','مَا زَالَ','مَا زَالَتِ','الاستمرار','المَطَرُ','غَزِيرٌ','غَزِيرًا'],
 ['bariha','مَا بَرِحَ','مَا بَرِحَتِ','الاستمرار','الطَّبِيبُ','حَاضِرٌ','حَاضِرًا'],
 ['fatia','مَا فَتِئَ','مَا فَتِئَتِ','الاستمرار','البَاحِثُ','مُثَابِرٌ','مُثَابِرًا'],
 ['infakka','مَا انْفَكَّ','مَا انْفَكَّتِ','الاستمرار','اللَّاعِبُ','مُتَفَوِّقٌ','مُتَفَوِّقًا'],
 ['dama','مَا دَامَ','مَا دَامَتِ','المدّة','الضَّوْءُ','أَخْضَرُ','أَخْضَرَ','أَعْبُرُ']
];
const particles = [
 ['inna','إِنَّ','التوكيد','العِلْمُ','العِلْمَ','نُورٌ'],
 ['anna','أَنَّ','التوكيد داخل جملة','الصِّدْقُ','الصِّدْقَ','فَضِيلَةٌ','عَلِمْتُ'],
 ['kaanna','كَأَنَّ','التشبيه','القَمَرُ','القَمَرَ','مِصْبَاحٌ'],
 ['lakinna','لَكِنَّ','الاستدراك','السَّفَرُ','السَّفَرَ','مُمْتِعٌ','الطَّرِيقُ طَوِيلٌ،'],
 ['layta','لَيْتَ','التمنّي','الصَّيْفُ','الصَّيْفَ','دَائِمٌ'],
 ['laalla','لَعَلَّ','الترجّي','الفَرَجُ','الفَرَجَ','قَرِيبٌ']
];
export const families = {
 kana:verbs.map(([id,name,fem,meaning,n,p,acc,prefix=''],i)=>({
   id,name,fem,meaning,n,p,afterN:n,afterP:acc,prefix,verb:true,
   condition:i===12?'تسبق دام «ما» المصدريّة الظرفيّة، أي مدّة دوام الشيء.':
     i>=8?'يشترط هنا نفي أو شبه نفي قبل الفعل. «ما» في مثالنا نافية.':''
 })),
 inna:particles.map(([id,name,meaning,n,acc,p,prefix=''])=>({
   id,name,fem:name,meaning,n,p,afterN:acc,afterP:p,prefix,verb:false,condition:''
 }))
};
export const governors=Object.values(families).flat();
export const familyFor=title=>title==='كان وأخواتها'?families.kana:title==='إن وأخواتها'?families.inna:null;
export const familyTerms=title=>(familyFor(title)||[]).map(x=>x.name+' '+x.meaning).join(' ');
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const rule=x=>x.verb?'فعل ناقص يرفع الاسم وينصب الخبر.':'حرف ناسخ ينصب الاسم ويرفع الخبر.';
const phrase=x=>[x.prefix,x.name,x.afterN,x.afterP].filter(Boolean).join(' ');
export function familyQuiz(title){
 return (familyFor(title)||[]).map((x,i)=>{
   const ans=phrase(x);
   const wrong=[x.prefix,x.name,x.n,x.p].filter(Boolean).join(' ');
   const why=rule(x)+' '+x.condition+' '+ans;
   return {q:'أيّ جملة صحيحة مع «'+x.name+'»؟',ans,opts:i%2?[ans,wrong]:[wrong,ans],ok:why,bad:why};
 });
}

function familyScene(x,step){
 const before=step===0;
 const tile=(word,label,active)=>'<div class="guide-tile '+(active?'lit':'')+'"><b>'+word+'</b><small>'+label+'</small></div>';
 const intro=before?'نبدأ بمبتدأ وخبر مرفوعين.':
   step===1?x.name+' تفيد هنا '+x.meaning+'. '+rule(x)+' '+x.condition:
   x.verb?'بقيت الضمّة على الاسم. تغيّر آخر الخبر من «'+x.p+'» إلى «'+x.afterP+'» لأنّه منصوب بالفتحة.':
   'تغيّر آخر الاسم من «'+x.n+'» إلى «'+x.afterN+'» لأنّه منصوب بالفتحة. وبقي الخبر مرفوعًا بالضمّة.';
 return `<div class="guide-tiles">
   ${before?'':(x.prefix?tile(x.prefix,'سياق الجملة',false):'')+tile(x.name,x.verb?'فعل ناسخ':'حرف ناسخ',step===1)}
   ${tile(before?x.n:x.afterN,before?'مبتدأ مرفوع':x.verb?'اسم مرفوع':'اسم منصوب',step===2&&!x.verb)}
   ${tile(before?x.p:x.afterP,!before&&x.verb?'خبر منصوب':'خبر مرفوع',step===2&&x.verb)}
 </div><p>${intro}</p>`;
}

export function mountGuide(root,data,settings){
 const family=familyFor(data.title);
 const parts=data.note.split(/(?<=[.؟!…])\s+/u);
 const frames=data.frames;
 const steps=frames?frames.map(([label,example],i)=>[label,example,i===2?data.note:
   i===0?'ابدأ من «'+example+'».':'قارن «'+frames[0][1]+'» بـ «'+example+'».']):
   [['أقرأ',parts[0],parts.slice(1).join(' ')],['أبحث عن دليل',data.question,data.note],['أستنتج',data.answer,data.note]];
 let index=0,step=0;
 function draw(){
   const x=family?.[index];
   const [label,example,why]=steps[step];
   root.innerHTML=`<section class="lesson-guide ${settings.reduceMotion?'still':''}">
     <div class="chip-row"><h2>شرح الدرس</h2><small>${step+1} / 3</small></div>
     ${family?`<p>${rule(x)} اختر من المجموعة (${family.length}) لتفهم المعنى والعمل.</p>
       <div class="chip-row">${family.map((v,i)=>`<button class="btn sm ${i===index?'active':''}" data-sister="${i}" aria-pressed="${i===index}">${v.name}</button>`).join('')}</div>
       <h3>${x.name} · ${x.meaning}</h3>`:''}
     <div class="guide-scene" aria-live="polite">${x?familyScene(x,step):`<small>${escape(label)}</small><b>${escape(example)}</b><p>${escape(why)}</p>`}</div>
     <div class="chip-row">
       <button class="btn sm" data-guide-prev ${step?'':'disabled'}>السابق</button>
       <button class="btn sm primary" data-guide-next>${step===2?'أعيد الشرح':step===0&&x?'أُدخل الناسخ':step===1&&x?'ما الذي تغيّر؟':'التالي ←'}</button>
       ${family?`<button class="btn sm" data-guide-member>الناسخ التالي</button>`:''}
     </div></section>`;
 }
 root.onclick=e=>{
   const b=e.target.closest('button');
   if(!b)return;
   if(b.hasAttribute('data-guide-next'))step=(step+1)%3;
   else if(b.hasAttribute('data-guide-prev'))step=Math.max(0,step-1);
   else {index=b.dataset.sister==null?(index+1)%family.length:Number(b.dataset.sister);step=0;}
   draw();
 };
 draw();
}

// Reuse exactly the examples from the walkthrough in a guided practice round.
export function mountApplication(root,data){
 const family=familyQuiz(data.title);
 const frames=data.frames;
 const matching=frames&&!family.length;
 const items=family.length?family:matching?frames.map(([label,answer])=>({
   q:'أيّ مثال عرضناه في خطوة «'+label+'»؟',ans:answer,opts:frames.map(f=>f[1]),ok:label+' · '+answer
 })):data.words.map((w,i)=>({
   q:'أعد بناء جملة الدرس. اختر الكلمة رقم '+(i+1)+' · '+w.role,
   ans:w.text,opts:data.words.map(v=>v.text),ok:w.reason
 }));
 let i=0,choice='';
 function draw(){
   const item=items[i],right=choice===item.ans;
   const order=[...new Set(item.opts)];
   const shift=(parseInt(data.id.slice(-2),16)+i*2+1)%order.length;
   order.push(...order.splice(0,shift));
   const assembled=!family.length&&!matching?items.slice(0,i+Number(right)).map(v=>v.ans).join(' '):'';
   root.innerHTML=`<div class="guided-round">
    <h3>من الشرح إلى التطبيق · ${i+1} / ${items.length}</h3>
    <p>${escape(item.q)}</p>
    ${assembled?`<b>${escape(assembled)}</b>`:''}
    <div class="chip-row">${order.map((o,j)=>`<button class="btn sm" data-pick="${j}" aria-pressed="${o===choice}">${escape(o)}</button>`).join('')}</div>
    <p role="status">${!choice?'':right?icon('check') + ' '+escape(item.ok):'حاول مجدّدًا. '+escape(family.length?rule(familyFor(data.title)[i]):matching?data.note:data.words[i].reason)}</p>
    ${right?`<button class="btn sm primary" data-advance>${i===items.length-1?'أحسنت! أعد التدريب':'التالي ←'}</button>`:''}
   </div>`;
   root.onclick=e=>{
     const b=e.target.closest('button');
     if(!b)return;
     if(b.dataset.pick!=null)choice=order[Number(b.dataset.pick)];
     else if(right){i=(i+1)%items.length;choice='';}
     draw();
   };
 }
 draw();
}
