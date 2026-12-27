import test from 'node:test';
import assert from 'node:assert/strict';
import {ownerAmazonUrl,previewAmazonUrl,onRequestGet} from '../functions/api/products.js';
const row={product_id:'AMZ-B0D2GZ4S1Q',name:'FUKUMARU 4-in-1 wall set',brand:'FUKUMARU',category_id:'CAT-WALL',variant:'SET02, Gray',manufacturer_url:'https://fukumarupet.com/products/fukumaru-cat-wall-shelves-stable-safe-4-in-1-furniture-set',internal_asin:'B0D2GZ4S1Q',internal_marketplace:'US',internal_amazon_url:'https://www.amazon.com/dp/B0D2GZ4S1Q',verified_at:'2026-12-27',amazon_url:null};
const request=new Request('https://catspacefinder.com/api/products');
const policy={CATSPACE_AMAZON_AUTHORIZED_HOST:'catspacefinder.com'};
const today='2026-12-27';
test('exact proposed SET02 identity maps to the owner-supplied tag',()=>{
 assert.equal(ownerAmazonUrl(row,request,policy,today),'https://www.amazon.com/dp/B0D2GZ4S1Q?tag=catwall-001-20');
});
test('provisional variant and different source, category, or ASIN stay blocked',()=>{
 for(const change of [{variant:'Gray / SET02 provisional'},{manufacturer_url:null},{category_id:'CAT-TREE'},{internal_asin:'B0FN45VYPS'},{product_id:'WALL-001'}])assert.equal(previewAmazonUrl({...row,...change},request),null);
});
test('affiliate authorization and official domain are required',()=>{
 assert.equal(ownerAmazonUrl(row,request,{},today),null);
 assert.equal(ownerAmazonUrl(row,new Request('https://integracion-v06.catspace-6mk.pages.dev/api/products'),policy,today),null);
 assert.equal(ownerAmazonUrl(row,request,policy,'2027-02-01'),null);
});
test('public API still queries only approved rows, not the entire candidate manifest',async()=>{
 const DB={prepare:sql=>({all:async()=>{if(sql.includes('FROM product_specs'))return {results:[]};assert.match(sql,/p.status='active' AND p.verification_status='verified'/);return {results:[]};}})};
 const r=await onRequestGet({env:{DB,...policy},request});assert.equal(r.status,200);assert.deepEqual((await r.json()).products,[]);
});
