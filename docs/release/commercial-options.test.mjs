import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCommercialOptions} from '../../assets/commercial-options.mjs';
import {commercialWallOptions} from '../../functions/api/commercial-wall-options.js';
import {commercialWindowOptions} from '../../functions/api/commercial-window-options.js';

const official='https://catspacefinder.com';
const preview='https://integracion-v06.catspace-6mk.pages.dev';
const env={CATSPACE_AMAZON_AUTHORIZED_HOST:'catspacefinder.com'};
const validDate='2027-01-01';
const fixtures=[
 [commercialWallOptions,'CAT-WALL','B0FN45VYPS','FUKUMARU','SET12 / Beige-2 (provisional)'],
 [commercialWallOptions,'CAT-WALL','B0BYF87KGZ','NOVGOBHOT','MPJ-001 / Beige (provisional)'],
 [commercialWallOptions,'CAT-WALL','B0FQPJ262J','SHENGOCASE','Natural wood / 47.2-inch balcony'],
 [commercialWindowOptions,'CAT-WINDOW','B0F7QHKWF2','Anywish','Medium / natural wood (provisional)'],
 [commercialWindowOptions,'CAT-WINDOW','B0CDPWZNN3','PETKARAY','Classic (provisional)']
];
for(const [fn,category,asin,brand,variant] of fixtures){
 const row={product_id:'AMZ-'+asin,asin,marketplace:'US',brand,category_id:category,variant,status:'review',verification_status:'pending',amazon_url:'https://www.amazon.com/dp/'+asin};
 test('discovery preview is ordinary only: '+asin,()=>{
  const result=fn([row],preview,{...env,CATSPACE_DISCOVERY_APPROVED_ASINS:asin},validDate);
  assert.equal(result.length,1); assert.equal(result[0].technical_status,'unverified');
  assert.equal(result[0].amazon_preview_url,row.amazon_url);
  assert.equal(Object.hasOwn(result[0],'amazon_url'),false);
  assert.equal(Object.hasOwn(result[0],'amazon_affiliate'),false);
 });
 test('discovery exact identity and fail-closed origin: '+asin,()=>{
  assert.deepEqual(fn([row],official+'.invalid',env,validDate),[]);
  for(const patch of [{marketplace:'UK'},{variant:'different'},{brand:'different'},{category_id:'different'},{product_id:'different'},{status:'active'},{verification_status:'verified'},{amazon_url:row.amazon_url+'?tag=fixture-20'}]){
   assert.deepEqual(fn([{...row,...patch}],preview,env,validDate),[]);
  }
  assert.deepEqual(fn([row,{...row}],preview,env,validDate),[]);
 });
 test('discovery requires existing host authorization and review date: '+asin,()=>{
  const approved={...env,CATSPACE_DISCOVERY_APPROVED_ASINS:asin};
  for(const [e,d] of [[{},validDate],[env,validDate],[{...env,CATSPACE_DISCOVERY_APPROVED_ASINS:asin+'X'},validDate],[approved,'2027-01-27'],[approved,'2026-12-26'],[approved,'invalid']]){
   const result=fn([row],official,e,d);
   assert.equal(result.length,1);
   assert.equal(result[0].amazon_preview_url,row.amazon_url);
   assert.equal(Object.hasOwn(result[0],'amazon_url'),false);
  }
 });
}
for(const [fn,category,asin,brand,variant] of fixtures){
 test('discovery exact approval applies only to the isolated synthetic request: '+asin,()=>{
  const row={product_id:'AMZ-'+asin,asin,marketplace:'US',brand,category_id:category,variant,status:'review',verification_status:'pending',amazon_url:'https://www.amazon.com/dp/'+asin};
  const result=fn([row],official,{...env,CATSPACE_DISCOVERY_APPROVED_ASINS:asin},validDate);
  assert.equal(result.length,1);assert.equal(result[0].technical_status,'unverified');assert.equal(result[0].amazon_affiliate,true);
  assert.ok(result[0].amazon_url.startsWith(row.amazon_url+'?tag='));
 });
}
function mock(origin){
 const make=tag=>({tag,children:[],append(...xs){this.children.push(...xs)},replaceChildren(...xs){this.children=xs}});
 const container=make('div'); container.parentElement={hidden:true};
 return {container,doc:{location:{origin},createElement:make}};
}
const paid={name:'Fixture',description:'Unverified',technical_status:'unverified',amazon_affiliate:true,amazon_url:'https://www.amazon.com/dp/B000000000?tag=fixture-20'};
const plain={name:'Fixture',description:'Unverified',technical_status:'unverified',amazon_preview_url:'https://www.amazon.com/dp/B000000000'};
const load=(m,options)=>loadCommercialOptions(m.container,'CAT-WALL',async()=>({ok:true,json:async()=>({options})}),m.doc);
test('malformed paid response cannot render an affiliate link on preview',async()=>{
 const m=mock(preview); await load(m,[paid]); assert.equal(m.container.parentElement.hidden,true);assert.equal(m.container.children.length,0);
});
test('preview accepts only explicit ordinary fallback when payload is tagged',async()=>{
 const m=mock(preview); await load(m,[{...paid,...plain}]);
 const link=m.container.children[0].children[2];
 assert.equal(link.href,plain.amazon_preview_url);assert.match(link.textContent,/non-affiliate/);assert.doesNotMatch(link.rel,/sponsored/);
});
test('official paid rendering retains disclosure and sponsored rel (synthetic fixture only)',async()=>{
 const m=mock(official); await load(m,[paid]);
 const card=m.container.children[0]; assert.equal(card.children[2].href,paid.amazon_url);
 assert.match(card.children[2].rel,/sponsored/);assert.match(card.children[3].textContent,/Amazon Associate/);
});
test('malformed URLs and technical statuses stay hidden',async()=>{
 const m=mock(official);await load(m,[{...plain,amazon_preview_url:'https://www.amazon.com.invalid/dp/B000000000'},{...plain,technical_status:'verified'}]);assert.equal(m.container.parentElement.hidden,true);
});
