"""Exercise each upper-year lesson and every word in the offline lab."""
from playwright.sync_api import sync_playwright
import os, sys
fifth = sys.argv[1:] == ['g5']
index = '#labs/irab/g5' if fifth else '#labs/irab'
expected = 144 if fifth else 154

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    page=browser.new_page(viewport={"width":320,"height":740})
    page.set_default_timeout(10000)
    errors=[]
    page.on("pageerror",lambda error: errors.append(str(error)))
    page.goto("http://127.0.0.1:4173/"+index,wait_until='networkidle')
    page.evaluate("navigator.serviceWorker.ready.then(()=>true)")
    page.context.set_offline(True)
    page.reload(wait_until="networkidle")
    page.wait_for_selector('.g4-link')
    assert page.locator('.lab-year option').count()==2
    current='g5' if fifth else 'g4'
    page.select_option('.lab-year','g4' if fifth else 'g5')
    page.wait_for_function("count=>document.querySelectorAll('.g4-link').length===count",arg=298-expected)
    page.select_option('.lab-year',current)
    page.wait_for_function("count=>document.querySelectorAll('.g4-link').length===count",arg=expected)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    ids=page.locator('.g4-link').evaluate_all("links=>links.map(a=>a.hash.split('/').pop())")
    assert len(set(ids))==len(ids)==expected
    if fifth:
        for alias in ['علّمتني الحياة','عصير الخضروات والفاكهة']:
            page.fill('.g4-filter input',alias)
            assert page.locator('.g4-link').count() >= 1,alias
    page.fill('.g4-filter input','الْمُضَارِع')
    assert 0 < page.locator('.g4-link').count() < expected
    page.fill('.g4-filter input','')
    page.locator('.g4-link').first.click()
    page.wait_for_selector('.g4-lab')
    page.locator('[data-field="0"]').first.click()
    page.click('[data-example="1"]')
    assert not page.locator('.skel-opt.picked').count()
    page.click('[data-example="0"]')
    assert page.locator('.skel-opt.picked').count()==1
    for start in range(0,len(ids),12):
        page.evaluate("""async ids=>{
          const {analyse}=await import('/src/grade4/analysis.js');
          const {findInteractiveLessonForCanonicalId:lookup}=await import('/src/lessons.js');
          const q=s=>document.querySelector(s);
          const all=s=>[...document.querySelectorAll(s)];
          const route=hash=>{
            history.replaceState(null,'',hash);
            window.dispatchEvent(new HashChangeEvent('hashchange'));
          };
          for(const id of ids){
            const {words}=analyse(id);
            route('#labs/irab/'+id);
            const module=lookup(id);
            if(!q('#guideMount .lesson-guide'))throw Error('Missing lab guide '+id);
            if(q('.ir-guide').open||!(q('.g4-sentence').compareDocumentPosition(q('#guideMount'))&Node.DOCUMENT_POSITION_FOLLOWING) ||
              !(q('.g4-sentence').compareDocumentPosition(q('.ir-learn'))&Node.DOCUMENT_POSITION_FOLLOWING))throw Error('Sentence order '+id);
            q('.ir-guide summary').click();
            q('[data-guide-next]').click();
            q('[data-guide-next]').click();
            if(!q('.guide-scene').textContent.trim())throw Error('Missing explanation '+id);
            q('.ir-guide summary').click();
            if(module.lessonData.frames){
              q('.g4-compare summary').click();
              module.lessonData.frames.forEach(([,text],i)=>{
                q('[data-frame="'+i+'"]').click();
                if(q('.g4-example').textContent!==text)throw Error('Comparison '+id);
              });
            }
            if(all('[data-token]').length!==words.length)throw Error(id);
            for(const [index,w] of words.entries()){
              all('[data-token]')[index].click();
              const answers=[w.role,w.state,w.mark];
              for(let i=0;i<3;i++)q('[data-act=next]').click();
              if(all('.revealed strong').some((node,i)=>node.textContent!==answers[i])||!q('.g4-proof'))throw Error(id);
              q('[data-act=try]').click();
              if(index===0){
                answers.forEach((a,i)=>all('[data-field="'+i+'"]').find(n=>i===1?n.textContent!==a:n.textContent===a).click());
                q('[data-act=check]').click();
                if(all('.skel-opt.ok').length!==2 || all('.skel-opt.bad').length!==1) throw Error('Partial feedback '+id);
              }
              answers.forEach((a,i)=>all('[data-field="'+i+'"]').find(n=>n.textContent===a).click());
              q('[data-act=check]').click();
              if(!q('.g4-try .ok')||!q('.fb-box.ok'))throw Error(id+w.text);
            }
            if(q('.ir-meter progress').value!==words.length)throw Error('Word progress '+id);
            q('.ir-recap summary').click();
            if(all('[data-review]').length!==words.length)throw Error('Recap '+id);
            if(document.documentElement.scrollWidth>innerWidth)throw Error('Lab width '+id);
            q('[data-act=advance]').click();
            if(!q('[data-example="1"].active')||q('.ir-meter progress').value!==0)throw Error('Advance '+id);
            route('#lesson/'+id);
            if(!q('[data-intro] .lesson-guide'))throw Error('Missing intro '+id);
            const family=all('[data-sister]');
            const expected=module.title==='كان وأخواتها'?13:module.title==='إن وأخواتها'?6:0;
            if(family.length!==expected)throw Error('Incomplete family '+id);
            for(let i=0;i<expected;i++){
              all('[data-sister]')[i].click();
              q('[data-guide-next]').click();
              q('[data-guide-next]').click();
              if(!q('.guide-tile.lit')||document.documentElement.scrollWidth>innerWidth)throw Error('Guide '+id+i);
            }
            q('[data-predict]').click();
            q('[data-st="1"]').click();
            q('#stNext').click();
            if(!q('[data-sj="1"].active'))throw Error('Step '+id);
            if(document.documentElement.scrollWidth>innerWidth)throw Error('Lesson width '+id);
            q('[data-st="3"]').click();
            if(!q('.g4-lab')||!q('#stageBody details .lesson-guide'))throw Error(id);
            const prompts=expected?module.quiz.slice(-expected).map(q=>q.ans):
              module.lessonData.frames?.map(f=>f[1])||words.map(w=>w.text);
            for(const answer of prompts){
              const pick=all('[data-pick]').find(b=>b.textContent===answer);
              if(!pick)throw Error('No choice '+id);
              pick.click();
              if(!q('[data-advance]'))throw Error('No explanation '+id);
              q('[data-advance]').click();
            }
            if(expected){
              if(all('[data-tg]').length!==20)throw Error('missing controls '+id);
              for(let i=1;i<=19;i++){
                all('[data-tg]')[i].click();
                if(!q('#applyMount .spotlight'))throw Error('transform '+id+i);
              }
            }
            q('#goQuiz').click();
            module.quiz.forEach((question,i)=>{
              all('[data-qi="'+i+'"]').find(b=>b.textContent===question.ans).click();
            });
            if(q('#checkQuizBtn').disabled)throw Error('Quiz '+id);
            q('#checkQuizBtn').click();
            for(let retry=0; retry<200&&!q('#goMasterBtn');retry++)await new Promise(r=>setTimeout(r,10));
            if(all('.fb-box.ok').length!==module.quiz.length)throw Error('Scoring '+id);
            q('#goMasterBtn').click();
            if(!q('#stageBody').textContent.includes('100%'))throw Error('Mastery '+id);
          }
        }""",ids[start:start+12])
        assert not errors,errors[:2]
    page.reload(wait_until='networkidle')
    page.evaluate("hash=>location.hash=hash",index)
    page.wait_for_selector('.g4-link')
    assert page.locator('.g4-link use[href="/icons/ui.svg#check"]').count()==expected
    print(f'Verified {expected} offline lessons and every selectable word')
    browser.close()
