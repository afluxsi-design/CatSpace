import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {searchApproved,compareApproved} from '../assets/v06/approved-catalog.mjs';
import {onRequestGet} from '../functions/api/products.js';
import {onRequestPost,onRequestPut} from '../functions/api/admin/products.js';
const verified={product_id:'TEST-TREE',category_id:'CAT-TREE',name:'Synthetic tree fixture',manufacturer_url:'https://example.org/tree',verified_at:'2026-12-23',specifications:{maxLoadLb:22,loadScope:'per cat',mountType:'floor',footprintWidthIn:20,footprintDepthIn:18}};
for(const [query,check] of [['cat tree for heavy cats','enter the actual cat weight'],['cat tree for multiple cats','enter the number of cats'],['cat tree for a small apartment','measure available floor width and depth']])test('qualitative query: '+query,()=>{const r=searchApproved({query},[verified]);assert.equal(r.results.length,0);assert.ok(r.unconfirmed[0].fit.unknown.includes(check));});
test('documented numerical mismatch remains excluded',()=>{const r=searchApproved({query:'cat tree for a 30 lb cat'},[verified]);assert.equal(r.excludedCount,1);assert.equal(r.results.length+r.unconfirmed.length,0);});
test('comparison rejects candidates not in returned results',()=>{const r=searchApproved({query:'cat tree'},[verified]);assert.equal(compareApproved(['TEST-TREE'],r).length,1);assert.throws(()=>compareApproved(['UNAPPROVED'],r));});
test('real SQLite schema: public API hides pending inventory, keeps Amazon disabled and returns sourced measurements',async()=>{
 const db=new DatabaseSync(':memory:');db.exec(readFileSync(new URL('../schema.sql',import.meta.url),'utf8'));
 assert.equal(db.prepare('SELECT count(*) AS n FROM products').get().n,18);
 const id='WINDOW-001';db.prepare("UPDATE products SET status='active', verification_status='verified', manufacturer_url=?,verified_at=? WHERE product_id=?").run('https://example.org/test','2026-12-23',id);
 const src=db.prepare("INSERT INTO product_sources(product_id,source_type,source_url,checked_at) VALUES(?,'manufacturer',?,?)").run(id,'https://example.org/test','2026-12-23').lastInsertRowid;
 db.prepare("INSERT INTO product_specs(product_id,spec_key,spec_value,unit,source_id,verified_at) VALUES(?,?,?,?,?,?)").run(id,'maxLoadLb','40','lb',src,'2026-12-23');
 db.prepare("INSERT INTO product_specs(product_id,spec_key,spec_value,unit,verified_at) VALUES(?,?,?,?,?)").run(id,'minGlassWidthIn','20','in','2026-12-23');
 const DB={prepare:sql=>({all:async()=>({results:db.prepare(sql).all()})})};
 const response=await onRequestGet({env:{DB}}),data=await response.json();assert.equal(response.status,200);assert.equal(data.products.length,1);assert.equal(data.products[0].product_id,id);assert.equal(data.products[0].amazon_url,null);assert.equal(data.products[0].specifications.maxLoadLb,40);assert.equal(data.products[0].specifications.minGlassWidthIn,undefined);assert.equal(data.specificationsAvailable,true);db.close();
});
test('preview writes blocked even with test token',async()=>{for(const handler of [onRequestPost,onRequestPut])assert.equal((await handler({request:new Request('https://integracion-v06.catspace-6mk.pages.dev/api/admin/products',{headers:{Authorization:'Bearer test'}}),env:{ADMIN_TOKEN:'test'}})).status,403);});
const parseIntake=raw=>raw.replace(/(?:\r?\n)+$/,'').split(/\r?\n/).slice(1).map(line=>line.split('\t'));
test('intake parser preserves empty trailing columns and accepts Windows CRLF',()=>{for(const eol of ['\n','\r\n']){const raw='header'+eol+'a\tb\tc\td\te\tf\tg\tpending-owner-review\t\t'+eol;assert.deepEqual(parseIntake(raw),[['a','b','c','d','e','f','g','pending-owner-review','','']]);}});
test('intake manifest remains separate: 34 unique records, 30 core, 4 accessories, no approved links',()=>{const rows=parseIntake(readFileSync(new URL('../docs/catalog-review/v06-intake.tsv',import.meta.url),'utf8'));assert.ok(rows.every(r=>r.length===10));assert.equal(rows.length,34);assert.equal(new Set(rows.map(r=>r[0])).size,34);assert.equal(rows.filter(r=>r[3]==='accessory').length,4);assert.ok(rows.every(r=>r[7]==='pending-owner-review'&&!r[8]&&!r[9]));});

 
// Test the owner's staged draft only against a disposable local database.
// Passing these tests does NOT authorize either production activation.
const stagedTrees=[
 {id:'AMZ-B0GKDF45YS',asin:'B0GKDF45YS',brand:'Globlazer',variant:'Z78-GN, Cactus Green, 78.7 in',source:'https://www.globlazer.com/products/z78-gn.html'},
 {id:'AMZ-B0D7Q3VQCM',asin:'B0D7Q3VQCM',brand:'Feandrea',variant:'UPCT330C01, Grass Green and Camel Brown',source:'https://www.songmics.com/products/feandrea-xl-cat-tree-68-1-inch-tall-cat-tower-upct330'}
];
const stagedSql=readFileSync(new URL('../docs/catalog-review/activate-two-trees-staged.sql',import.meta.url),'utf8');
function stagedFixture(){
 const db=new DatabaseSync(':memory:');
 db.exec(readFileSync(new URL('../schema.sql',import.meta.url),'utf8'));
 for(const p of stagedTrees){
  db.prepare("INSERT INTO products(product_id,name,brand,category_id,asin,marketplace,variant,manufacturer_url,amazon_url,status,verification_status) VALUES(?,?,?,'CAT-TREE',?,'US',?,?,?,'review','pending')").run(p.id,'Synthetic '+p.brand,p.brand,p.asin,p.variant,p.source,'https://www.amazon.com/dp/'+p.asin);
  db.prepare("INSERT INTO product_sources(product_id,source_type,source_url,checked_at) VALUES(?,'manufacturer',?,'2026-12-27')").run(p.id,p.source);
 }
 return db;
}
const activeStaged=db=>db.prepare("SELECT product_id FROM products WHERE status='active' AND verification_status='verified' ORDER BY product_id").all().map(x=>x.product_id);
test('staged tree SQL: exact identities only; repeat is idempotent; no invented specifications',()=>{
 const db=stagedFixture();
 try{
  const before=db.prepare('SELECT count(*) AS n FROM products').get().n;
  db.exec(stagedSql);
  assert.deepEqual(activeStaged(db),stagedTrees.map(p=>p.id).sort());
  assert.equal(db.prepare('SELECT count(*) AS n FROM products').get().n,before);
  assert.equal(db.prepare('SELECT count(*) AS n FROM product_specs').get().n,0);
  const changed=db.prepare("SELECT * FROM products ORDER BY product_id").all();
  db.exec(stagedSql);assert.deepEqual(db.prepare("SELECT * FROM products ORDER BY product_id").all(),changed);
 }finally{db.close();}
});
test('staged tree SQL: missing source, wrong variant, wrong market, conflicting ASIN and tagged destination prevent that row',()=>{
 const attacks=[
  db=>db.prepare("DELETE FROM product_sources WHERE product_id=?").run(stagedTrees[0].id),
  db=>db.prepare("UPDATE products SET variant='other' WHERE product_id=?").run(stagedTrees[0].id),
  db=>db.prepare("UPDATE products SET marketplace='UK' WHERE product_id=?").run(stagedTrees[0].id),
  db=>db.prepare("INSERT INTO products(product_id,name,category_id,asin,marketplace) VALUES('DUPLICATE-FIXTURE','Synthetic duplicate','CAT-TREE',?,'US')").run(stagedTrees[0].asin),
  db=>db.prepare("UPDATE products SET amazon_url=amazon_url||'?tag=fixture-20' WHERE product_id=?").run(stagedTrees[0].id)
 ];
 for(const mutate of attacks){
  const db=stagedFixture();try{mutate(db);db.exec(stagedSql);
   // The current draft is per-row, NOT an all-or-nothing release batch.
   assert.deepEqual(activeStaged(db),[stagedTrees[1].id]);
  }finally{db.close();}
 }
});
test('staged tree SQL and real API: pending invisible; preview has zero paid links; unknown measurements stay unknown',async()=>{
 const db=stagedFixture();
 try{
  const DB={prepare:sql=>({all:async()=>({results:db.prepare(sql).all()})})};
  const request=new Request('https://integracion-v06.catspace-6mk.pages.dev/api/products');
  const read=async()=>{const response=await onRequestGet({env:{DB,CATSPACE_AMAZON_AUTHORIZED_HOST:'catspacefinder.com'},request});assert.equal(response.status,200);return (await response.json()).products;};
  assert.equal((await read()).length,0);db.exec(stagedSql);
  const rows=await read();assert.equal(rows.length,2);
  for(const p of rows){
   assert.equal(p.amazon_url,null);assert.ok(!p.amazon_affiliate);
   assert.deepEqual(p.specifications,{});
   assert.ok(!('internal_asin' in p)&&!('internal_amazon_url' in p)&&!('internal_marketplace' in p));
   const expected=stagedTrees.find(x=>x.id===p.product_id);
   assert.equal(p.amazon_preview_url,'https://www.amazon.com/dp/'+expected.asin);
  }
  const result=searchApproved({query:'cat tree for a 20 lb cat',category:'CAT-TREE'},rows);
  assert.equal(result.results.length,0);
  assert.equal(result.unconfirmed.length,2);
  assert.equal(compareApproved(result.unconfirmed.map(x=>x.id),result).length,2);
 }finally{db.close();}
});
