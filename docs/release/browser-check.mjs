// Release-only real Chromium checks against the exact extracted source and a synthetic SQLite catalog.
// No request leaves the browser context. No real purchases, production writes or affiliate clicks.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {chromium} from 'playwright';
import {onRequestGet} from '../../functions/api/products.js';
const root=resolve(import.meta.dirname,'../..');
const db=new DatabaseSync(':memory:');
db.exec(readFileSync(resolve(root,'schema.sql'),'utf8'));
const insert=db.prepare("INSERT INTO products(product_id,name,category_id,variant,manufacturer_url,verified_at,status,verification_status) VALUES(?,?,?,?,?,?,'active','verified')");
const source=db.prepare("INSERT INTO product_sources(product_id,source_type,source_url,checked_at) VALUES(?,'manufacturer',?,?)");
const spec=db.prepare("INSERT INTO product_specs(product_id,spec_key,spec_value,unit,source_id,verified_at) VALUES(?,?,?,?,?,?)");
const date='2026-12-27';
function add(id,category,values){
 const url='https://manufacturer.example/'+id;
 insert.run(id,id,category,'Synthetic test only',url,date);
 const sid=source.run(id,url,date).lastInsertRowid;
 for(const [key,value,unit] of values)spec.run(id,key,String(value),unit,sid,date);
}
add('TEST-TREE-A','CAT-TREE',[['mountType','floor',null],['maxLoadLb',22,'lb'],['loadScope','per cat',null],['footprintWidthIn',22,'in'],['footprintDepthIn',20,'in']]);
add('TEST-TREE-B','CAT-TREE',[['mountType','floor',null],['maxLoadLb',15,'lb'],['loadScope','per cat',null]]);
add('TEST-WINDOW-A','CAT-WINDOW',[['mountType','suction',null],['maxLoadLb',40,'lb'],['loadScope','total',null],['minGlassWidthIn',20,'in'],['minGlassHeightIn',15,'in']]);
add('TEST-WALL-A','CAT-WALL',[['mountType','wall',null],['studSpacingIn',16,'in']]);
const DB={prepare:sql=>({all:async()=>({results:db.prepare(sql).all()})})};
const origin='https://catspace.test';
const data=await (await onRequestGet({env:{DB},request:new Request(origin+'/api/products')})).json();
assert.equal(data.products.length,4);
assert.ok(data.products.every(p=>!p.amazon_url&&!p.amazon_preview_url));
db.close();
const browser=await chromium.launch();
let passed=0;
try{
 for(const viewport of [{width:1280,height:900},{width:390,height:844}]){
  const context=await browser.newContext({viewport,serviceWorkers:'block'});
  let unavailable=false;
  const errors=[];
  await context.route('**/*',async route=>{
   const url=new URL(route.request().url());
   if(url.origin!==origin||route.request().method()!=='GET')return route.abort();
   if(url.pathname==='/api/products')return route.fulfill({status:unavailable?503:200,contentType:'application/json',body:JSON.stringify(unavailable?{error:'Fixture unavailable'}:data)});
   const pathname=url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname;
   const file=resolve(root,'.'+pathname);
   if(!file.startsWith(root+sep)||!/^\/(?:index\.html|assets\/|large-cat-trees\/|cat-wall-furniture\/|window-perches\/|find\/|buying-guides\/)/.test(pathname))return route.fulfill({status:404,body:''});
   const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.webp':'image/webp','.png':'image/png','.ico':'image/x-icon'}[extname(file)];
   if(!mime)return route.fulfill({status:404,body:''});
   try{return await route.fulfill({status:200,contentType:mime,body:readFileSync(file)});}catch{return route.fulfill({status:404,body:''});}
  });
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(12000);
  const visit=async path=>{const r=await page.goto(origin+path);assert.equal(r.status(),200);};
  const count=async (locator,n)=>{await page.waitForFunction(({s,n})=>document.querySelectorAll(s).length===n,{s:locator,n});};
  const selected=async n=>{await page.waitForFunction(n=>document.getElementById('compare-count')?.textContent===n+' of 4 selected',n);};
  // Decode the actual branded images served from the extracted archive, not synthetic placeholders.
  for(const route of ['/','/large-cat-trees/','/cat-wall-furniture/','/window-perches/','/find/','/buying-guides/']){
   await visit(route);
   assert.ok(await page.locator('header nav').getByRole('link',{name:'Home',exact:true}).isVisible());
   const icon=await page.locator('link[rel="icon"]').getAttribute('href');
   assert.ok(icon.startsWith('/assets/brand/favicon.png'));
   const iconResponse=await page.evaluate(async p=>{const r=await fetch(p);return [r.ok,r.headers.get('content-type')];},icon);
   assert.ok(iconResponse[0]&&iconResponse[1].includes('image/png'));
   assert.equal(await page.locator('footer a[href="https://www.pinterest.com/catspacefinder/"]').count(),1);
   for(const img of await page.locator('img[src^="/assets/brand/"]').all()){
    await img.scrollIntoViewIfNeeded();
    const actual=await img.evaluate(async el=>{await el.decode();return {w:el.naturalWidth,h:el.naturalHeight,declaredW:Number(el.getAttribute('width')),declaredH:Number(el.getAttribute('height')),alt:el.alt};});
    assert.ok(actual.w>0&&actual.h>0&&actual.w===actual.declaredW&&actual.h===actual.declaredH&&actual.alt.length>0);
   }
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1), 'Horizontal overflow on '+route);
  }
  console.log('PASS six branded pages, viewport '+viewport.width+' (local fixtures; image decode, navigation and layout)');
  // Validate the exact linked editorial cards, including the two new landscape images.
  for(const [path,id,category,file] of [
   ['/cat-wall-furniture/','TEST-WALL-A','CAT-WALL','wall-editorial.webp'],
   ['/window-perches/','TEST-WINDOW-A','CAT-WINDOW','window-editorial.webp']
  ]){
   await visit(path);
   const card=page.locator('.catalog-card').filter({hasText:id});
   await card.waitFor();
   const imageLink=card.locator('.catalog-editorial-link');
   const art=imageLink.locator('img');
   await art.scrollIntoViewIfNeeded();
   const actual=await art.evaluate(async el=>{await el.decode();return [el.naturalWidth,el.naturalHeight,el.loading,el.getAttribute('src')];});
   assert.deepEqual(actual,[1536,1024,'lazy','/assets/brand/'+file]);
   assert.equal(await imageLink.getAttribute('href'),await card.locator('.catalog-compare-link').getAttribute('href'));
   await imageLink.click();await page.waitForURL('**/find/?**');await selected(1);
   assert.equal(await page.locator('#category').inputValue(),category);
   assert.equal(await page.locator('input[data-product-id="'+id+'"]').isChecked(),true);
   assert.equal(await page.locator('.amazon-preview-link').count(),0);
   console.log('PASS editorial image to exact Finder comparison '+id+', viewport '+viewport.width);
  }

  await visit('/large-cat-trees/');
  await count('.catalog-card',2);
  await page.locator('.catalog-card').filter({hasText:'TEST-TREE-A'}).locator('a.catalog-editorial-link').click();
  await page.waitForURL('**/find/?**');
  await selected(1);
  assert.equal(await page.locator('input[data-product-id="TEST-TREE-A"]').isChecked(),true);
  await page.locator('input[data-product-id="TEST-TREE-B"]').check();
  await selected(2);
  assert.equal(await page.locator('#compare-results thead th').count(),3);
  assert.equal(await page.locator('.amazon-preview-link').count(),0);
  await page.locator('#compare-clear').click();await selected(0);
  assert.equal(await page.locator('input[data-product-id="TEST-TREE-A"]').isChecked(),false);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),true);
  passed++;console.log('PASS category to preselected Finder comparison, clear, no purchase link, viewport '+viewport.width);
  await page.locator('#needs').fill('cat tree for a 30 lb cat');
  await page.locator('#search-button').click();
  await page.getByText('No verified match yet',{exact:true}).waitFor();
  assert.equal(await page.locator('.product-card').count(),0);
  assert.equal(await page.locator('#comparison').isVisible(),false);
  passed++;console.log('PASS excluded weight clears comparison, viewport '+viewport.width);
  await visit('/buying-guides/window-perches-for-heavy-cats/');
  await page.locator('a.button[href^="/find/?"]').first().click();
  await page.waitForURL('**/find/?**');
  await page.locator('#related-solutions a').first().waitFor();
  await page.locator('.product-card').first().waitFor();
  assert.equal(await page.locator('#category').inputValue(),'CAT-WINDOW');
  assert.equal(await page.locator('.amazon-preview-link').count(),0);
  passed++;console.log('PASS guide CTA runs Finder and returns relevant solutions, viewport '+viewport.width);
  // Preserve the campaign landing URL and check the next step for narrow-window measurements.
  await visit('/buying-guides/cat-window-perches/?utm_source=pinterest&utm_medium=organic_social&utm_campaign=catspace_launch&utm_content=p01');
  await page.locator('main').getByRole('link',{name:'small windows',exact:true}).click();
  await page.waitForURL('**/buying-guides/window-perches-for-small-windows/');
  await page.getByRole('heading',{name:'Worked example: a narrow pane with blinds'}).waitFor();
  await page.getByText(/uninterrupted glass is 20 inches wide and the total horizontal space around it is 25 inches/).waitFor();
  await page.getByRole('link',{name:'Compare reviewed options',exact:true}).click();
  await page.waitForURL('**/find/?**');
  assert.equal(await page.locator('#category').inputValue(),'CAT-WINDOW');
  await page.locator('#basic-filters > summary').click();
  await page.locator('details.advanced > summary').click();
  const glass=page.locator('input[data-filter="glassWidthIn"]');
  const clearance=page.locator('input[data-filter="clearWidthIn"]');
  assert.ok(await glass.isVisible() && await clearance.isVisible());
  await glass.fill('20');
  await clearance.fill('25');
  assert.equal(await glass.inputValue(),'20');
  assert.equal(await clearance.inputValue(),'25');
  assert.equal(await page.locator('.amazon-preview-link').count(),0);
  passed++;console.log('PASS Pinterest landing guide to narrow-window example to separate Finder measurements, viewport '+viewport.width);
  unavailable=true;
  await visit('/find/?category=CAT-WINDOW&q=cat%20window%20perch&run=1');
  await page.getByText('Catalog temporarily unavailable',{exact:true}).waitFor();
  await page.locator('#related-solutions a').first().waitFor();
  assert.equal(await page.locator('.product-card').count(),0);
  passed++;console.log('PASS unavailable catalog retains useful guides, viewport '+viewport.width);
  assert.deepEqual(errors,[]);
  await context.close();
 }
}finally{await browser.close();}
assert.equal(passed,10);
console.log('BROWSER SCENARIOS PASSED '+passed+'/10 (synthetic data, no external requests)');
