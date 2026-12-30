// Real remote browser smoke: read-only same-origin GET requests; never click retailer links.
// Current deployed main may not yet implement the integration-only comparison preselection.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch();
let passed=0;
try{
 for(const [site,origin] of [['official','https://catspacefinder.com'],['preview','https://integracion-v06.catspace-6mk.pages.dev']]){
  const api=await fetch(origin+'/api/products',{redirect:'error',signal:AbortSignal.timeout(15000)});
  assert.equal(api.status,200);
  const data=await api.json();
  const expectedTrees=data.products.filter(p=>p.category_id==='CAT-TREE');
  assert.ok(expectedTrees.length>=2);
  for(const viewport of [{width:1280,height:900},{width:390,height:844}]){
   const context=await browser.newContext({viewport,serviceWorkers:'block'});
   await context.route('**/*',route=>{
    const req=route.request(),url=new URL(req.url());
    return url.origin===origin&&['GET','HEAD'].includes(req.method())?route.continue():route.abort();
   });
   const page=await context.newPage();
   page.setDefaultTimeout(15000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const visit=async path=>assert.equal((await page.goto(origin+path,{waitUntil:'domcontentloaded'})).status(),200);
   if(site==='preview'){
    // Require the new brand markers in the deployed preview, not just a successful HTTP response.
    for(const path of ['/','/large-cat-trees/','/cat-wall-furniture/','/window-perches/','/find/','/buying-guides/']){
     const response=await page.goto(origin+path,{waitUntil:'domcontentloaded'});
     assert.equal(response.status(),200);
     assert.match(response.headers()['x-robots-tag']||'',/noindex/i);
     assert.ok(await page.locator('header nav').getByRole('link',{name:'Home',exact:true}).isVisible());
     assert.equal(await page.locator('footer a[href="https://www.pinterest.com/catspacefinder/"]').count(),1);
     for(const img of await page.locator('img[src^="/assets/brand/"]').all()){
      await img.scrollIntoViewIfNeeded();
      const ok=await img.evaluate(async el=>{await el.decode();return el.naturalWidth===Number(el.getAttribute('width'))&&el.naturalHeight===Number(el.getAttribute('height'))&&el.naturalWidth>0;});
      assert.ok(ok,'Image failed: '+path);
     }
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow: '+path);
     const paid=await page.locator('a[href*="amazon.com/"]').evaluateAll(nodes=>nodes.some(n=>new URL(n.href).searchParams.has('tag')));
     assert.equal(paid,false);
    }
    console.log('PASS deployed branded preview: six routes at '+viewport.width+'px, noindex, no affiliate tags; no external navigation');
   }
   await visit('/');
   await page.locator('#products .catalog-card').first().waitFor();
   await visit('/large-cat-trees/');
   await page.waitForFunction(n=>document.querySelectorAll('#products .catalog-card').length===n,expectedTrees.length);
   const links=await page.locator('#products .amazon-preview-link').evaluateAll(nodes=>nodes.map(n=>({href:n.href,rel:n.rel})));
   assert.ok(links.length>0);
   for(const l of links){
    assert.match(l.href,/^https:\/\/www\.amazon\.com\/dp\/[A-Z0-9]{10}(?:\?tag=[a-z0-9-]+-20)?$/);
    assert.ok(expectedTrees.some(p=>l.href===p.amazon_url||l.href===p.amazon_preview_url));
    if(site==='preview')assert.ok(!l.href.includes('?tag=')&&!l.rel.includes('sponsored'));
    if(l.href.includes('?tag='))assert.ok(l.rel.includes('sponsored'));
   }
   const compare=page.locator('#products .catalog-compare-link').first();
   if(site==='preview'){
    const link=await compare.getAttribute('href');
    const id=new URL(link,origin).searchParams.get('compare');
    assert.ok(expectedTrees.some(p=>p.product_id===id));
    await compare.click();
    await page.waitForURL('**/find/?**');
    await page.waitForFunction(()=>document.getElementById('compare-count')?.textContent==='1 of 4 selected');
    const chosen=page.locator('input[data-product-id="'+id+'"]');
    assert.ok(await chosen.isChecked());
    await page.locator('.compare-choice input:not(:checked)').first().check();
    await page.waitForFunction(()=>document.getElementById('compare-count')?.textContent==='2 of 4 selected');
    assert.equal(await page.locator('#compare-results thead th').count(),3);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   }else{
    await visit('/find/?category=CAT-TREE&q=cat%20tree&run=1');
    await page.locator('.product-card').first().waitFor();
   }
   assert.deepEqual(errors,[]);
   passed++;console.log('PASS LIVE '+site+' viewport '+viewport.width+' (same-origin GET only, retailer href inspected without navigation)');
   await context.close();
  }
 }
}finally{await browser.close();}
assert.equal(passed,4);
console.log('LIVE BROWSER SCENARIOS PASSED '+passed+'/4');
