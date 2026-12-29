import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {auditD1Export} from '../docs/catalog-review/audit-d1-export.mjs';
import {ownerLinks} from '../functions/api/owner-amazon-links.mjs';
const sql=readFileSync(new URL('../docs/catalog-review/current-d1-readonly.sql',import.meta.url),'utf8');
const cli=fileURLToPath(new URL('../docs/catalog-review/audit-d1-export.mjs',import.meta.url));
const owner=ownerLinks[0];
const csv=rows=>[Object.keys(rows[0]),...rows.map(Object.values)].map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n';
function fixture({empty=false,orphan=false}={}){
 const db=new DatabaseSync(':memory:');
 try{
  db.exec(`CREATE TABLE categories(category_id TEXT PRIMARY KEY,active INTEGER);
   CREATE TABLE products(product_id TEXT PRIMARY KEY,name TEXT,brand TEXT,category_id TEXT,asin TEXT,marketplace TEXT,variant TEXT,status TEXT,verification_status TEXT,verified_at TEXT,amazon_url TEXT,manufacturer_url TEXT);
   CREATE TABLE product_sources(source_id TEXT PRIMARY KEY,product_id TEXT,source_type TEXT,source_url TEXT,checked_at TEXT);
   CREATE TABLE product_specs(spec_id TEXT PRIMARY KEY,product_id TEXT,spec_key TEXT,spec_value TEXT,unit TEXT,source_id TEXT,verified_at TEXT);`);
  if(!empty){
   db.prepare('INSERT INTO categories VALUES (?,1)').run(owner.categoryId);
   db.prepare('INSERT INTO categories VALUES (?,0)').run('disabled-category');
   const product=db.prepare('INSERT INTO products VALUES (?,?,?,?,?,?,?,?,?,?,?,?)');
   const source='https://example.invalid/private-source';
   product.run('fixture-alias','Name, "quoted"\nsecond line','Fixture',owner.categoryId,owner.asin,'US','Variant A','active','verified','2026-12-29','https://www.amazon.com/dp/'+owner.asin,source);
   product.run('fixture-disabled','Inactive category','Fixture','disabled-category','B000000001','US','Variant B','active','verified','2026-12-29','https://www.amazon.com/dp/B000000001',source);
   db.prepare('INSERT INTO product_sources VALUES (?,?,?,?,?)').run('s1','fixture-alias','manufacturer',source,'2026-12-29');
   db.prepare('INSERT INTO product_specs VALUES (?,?,?,?,?,?,?)').run('p1','fixture-alias','maxLoadLb','20','lb','s1','2026-12-29');
   db.prepare('INSERT INTO product_specs VALUES (?,?,?,?,?,?,?)').run('p2','fixture-alias','material','wood','text','s1','2026-12-29');
   if(orphan)db.prepare('INSERT INTO product_sources VALUES (?,?,?,?,?)').run('orphan','absent','manufacturer',source,'2026-12-29');
  }
  db.exec('PRAGMA query_only=ON');
  const before=db.prepare('SELECT total_changes() AS n').get().n;
  const rows=db.prepare(sql).all();
  assert.equal(db.prepare('SELECT total_changes() AS n').get().n,before);
  return rows;
 }finally{db.close();}
}
function cliRun(data){
 const dir=mkdtempSync(join(tmpdir(),'catspace-d1-'));
 try{const file=join(dir,'private.csv');writeFileSync(file,data);return spawnSync(process.execPath,[cli,file],{encoding:'utf8'});}finally{rmSync(dir,{recursive:true,force:true});}
}
test('actual read-only SQL -> CSV -> Node auditor, including multiline fields and inactive category',()=>{
 const a=auditD1Export('\uFEFF'+csv(fixture()));
 assert.deepEqual(a.totals,{db_products:2,db_sources:1,db_specs:2,db_public:1});
 assert.equal(a.ownerCoverage.ownerCount,30);
 assert.equal(a.ownerCoverage.matches.find(x=>x.candidateId===owner.candidateId).state,'public-exact');
 assert.equal(a.publicWithFlags,0);assert.equal(a.editorialApproved,false);assert.equal(a.publicationAuthorized,false);
});
test('empty real SQL export is a complete empty inventory, not an approval',()=>{
 const a=auditD1Export(csv(fixture({empty:true})));assert.equal(a.totals.db_products,0);assert.equal(a.ownerCoverage.counts['missing-current-us-record'],30);assert.equal(a.publicationAuthorized,false);
});
test('orphaned source makes export incomplete',()=>assert.throws(()=>auditD1Export(csv(fixture({orphan:true}))),/incomplete|orphaned/i));
test('truncated export is rejected',()=>assert.throws(()=>auditD1Export(csv(fixture().slice(0,1))),/incomplete|orphaned/i));
test('duplicate product rows are rejected',()=>{const r=fixture();assert.throws(()=>auditD1Export(csv([...r,r[0]])),/duplicate/i);});
test('invalid embedded JSON is rejected',()=>{const r=fixture();r[0].sources_json='not json';assert.throws(()=>auditD1Export(csv(r)),/JSON/i);});
test('CLI returns clean JSON with no names, source URLs, tags or URLs',()=>{
 const out=cliRun(csv(fixture()));assert.equal(out.status,0,out.stderr);assert.equal(out.stderr,'');const a=JSON.parse(out.stdout);assert.equal(a.snapshotComplete,true);assert.equal(a.ownerCoverage.ownerCount,30);
 for(const s of ['private-source','https://','quoted','fixture-secret',owner.trackingId,owner.ownerLink].filter(Boolean))assert.ok(!out.stdout.includes(s),'Unexpected private content');
});
test('CLI fails closed on damaged CSV and emits no partial JSON',()=>{
 const out=cliRun(csv(fixture())+'"unterminated');assert.equal(out.status,2);assert.equal(out.stdout,'');assert.match(out.stderr,/Unclosed quote/i);
});
