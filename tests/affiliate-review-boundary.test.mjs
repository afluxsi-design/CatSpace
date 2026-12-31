import test from 'node:test';
import assert from 'node:assert/strict';
import {affiliateV04} from '../docs/catalog-review/rc1/affiliate-guard-v04.mjs';

// Synthetic identities only; no merchant requests, real tags or database changes.
const policy={enabled:true,siteAuthorized:true,ownerApproved:true,disclosureReady:true,marketplace:'US',associateTag:'fixture-20'};
const product={status:'verified',amazon:{status:'verified',marketplace:'US',exactVariantVerified:true,linkFromOwner:true,reviewedOn:'2026-12-27',asin:'B000000001',url:'https://www.amazon.com/dp/B000000001?tag=fixture-20'}};
for(const [date,allowed] of [['2026-12-26',false],['2026-12-27',true],['2026-12-31',true],['2027-01-26',true],['2027-01-27',false]]){
 test(`affiliate review boundary ${date}`,()=>assert.equal(Boolean(affiliateV04(product,policy,date)),allowed));
}
test('renewal requires verified exact variant, not only a newer review date',()=>{
 const renewed={...product,amazon:{...product.amazon,reviewedOn:'2027-01-27'}};
 assert.equal(Boolean(affiliateV04(renewed,policy,'2027-01-27')),true);
 assert.equal(affiliateV04({...renewed,amazon:{...renewed.amazon,exactVariantVerified:false}},policy,'2027-01-27'),null);
 assert.equal(affiliateV04(renewed,{...policy,ownerApproved:false},'2027-01-27'),null);
});
