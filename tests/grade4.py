"""Exercise each fourth-year lesson and every word in the offline lab."""
from playwright.sync_api import sync_playwright
import os

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    page=browser.new_page(viewport={"width":320,"height":740})
    page.set_default_timeout(10000)
    errors=[]
    page.on("pageerror",lambda error: errors.append(str(error)))
    page.goto("http://127.0.0.1:4173/#labs/irab",wait_until='networkidle')
    page.evaluate("navigator.serviceWorker.ready.then(()=>true)")
    page.context.set_offline(True)
    page.reload(wait_until="networkidle")
    page.wait_for_selector('.g4-link')
    ids=page.locator('.g4-link').evaluate_all("links=>links.map(a=>a.hash.split('/').pop())")
    assert len(set(ids))==len(ids)==154
    page.fill('.g4-filter input','الْمُضَارِع')
    assert 0 < page.locator('.g4-link').count() < 154
    page.fill('.g4-filter input','')
    page.locator('.g4-link').first.click()
    page.wait_for_selector('.g4-lab')
    for start in range(0,len(ids),12):
        page.evaluate("""async ids=>{
          const {analyse}=await import('/src/grade4/analysis.js');
          const q=s=>document.querySelector(s);
          const all=s=>[...document.querySelectorAll(s)];
          const route=hash=>{
            history.replaceState(null,'',hash);
            window.dispatchEvent(new HashChangeEvent('hashchange'));
          };
          for(const id of ids){
            const {words}=analyse(id);
            route('#labs/irab/'+id);
            if(all('[data-token]').length!==words.length)throw Error(id);
            for(const [index,w] of words.entries()){
              all('[data-token]')[index].click();
              const answers=[w.role,w.state,w.mark];
              for(let i=0;i<3;i++)q('[data-act=next]').click();
              if(all('.revealed strong').some((node,i)=>node.textContent!==answers[i])||!q('.g4-proof'))throw Error(id);
              q('[data-act=try]').click();
              answers.forEach((a,i)=>all('[data-field="'+i+'"]').find(n=>n.textContent===a).click());
              q('[data-act=check]').click();
              if(!q('.g4-try .ok')||!q('.fb-box.ok'))throw Error(id+w.text);
            }
            if(document.documentElement.scrollWidth>innerWidth)throw Error('Lab width '+id);
            route('#lesson/'+id);
            q('[data-predict]').click();
            q('[data-st="1"]').click();
            q('#stNext').click();
            if(!q('[data-sj="1"].active'))throw Error('Step '+id);
            if(document.documentElement.scrollWidth>innerWidth)throw Error('Lesson width '+id);
            q('[data-st="3"]').click();
            if(!q('.g4-lab'))throw Error(id);
          }
        }""",ids[start:start+12])
        assert not errors,errors[:2]
    print('Verified 154 offline lessons and 410 selectable words')
    browser.close()
