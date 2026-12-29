import {test} from 'node:test';
import {reconcileOwnerCoverage} from '../docs/catalog-review/owner-coverage.mjs';
import {ownerLinks} from '../functions/api/owner-amazon-links.mjs';
function checkCoverage(fn){
 const assert=(v,msg)=>{if(!v)throw Error(msg);};
 const o={candidateId:"TREE-001",categoryId:"CAT-TREE",asin:"B000000001",trackingId:"never-output",ownerLink:"never-output"};
 const row={product_id:"tree-alias",category_id:"CAT-TREE",asin:o.asin,marketplace:"US",status:"active",public_visible:"1"};
 const run=(rows,owners=[o])=>fn(rows,owners);
 let n=0; const test=(v,msg)=>{assert(v,msg);n++;};
 let a=run([row]);test(a.matches[0].state==="public-exact"&&a.matches[0].matchedProductIds[0]==="tree-alias","exact alias");
 test(run([{...row,status:"review",public_visible:"0"}]).matches[0].state==="nonpublic-exact","pending");
 test(run([{...row,marketplace:"UK"}]).matches[0].state==="missing-current-us-record","marketplace");
 test(run([{...row,category_id:"CAT-WALL"}]).matches[0].state==="category-conflict","category");
 test(run([row,{...row,product_id:"another",category_id:"CAT-WALL"}]).matches[0].state==="duplicate-us-asin","duplicate across categories");
 test(run([{...row,product_id:o.candidateId,asin:"B000000002"}]).matches[0].state==="candidate-id-conflict","id only");
 test(run([row,{...row,product_id:o.candidateId,asin:"B000000002"}]).matches[0].candidateIdConflict,"alias with occupied id");
 test(run([row,{...row,product_id:"archived",status:"archived"}]).matches[0].state==="public-exact","archived excluded");
 test(run([{...row,asin:"B000000002"}]).publicOutsideOwnerMap[0]==="tree-alias","outside map");
 test(!JSON.stringify(a).includes("never-output")&&!a.editorialApproved&&!a.publicationAuthorized,"no secrets or approval");
 let rejected=false;try{run([],[o,{...o,candidateId:"TREE-002"}]);}catch{rejected=true;}test(rejected,"duplicate owner ASIN");
 rejected=false;try{run([row,row]);}catch{rejected=true;}test(rejected,"duplicate database ID");
 return n;
}
test('commercial coverage fixture cases',()=>{if(checkCoverage(reconcileOwnerCoverage)!==12)throw Error('Missing checks');});
test('owner map contains 30 unique identities',()=>{if(reconcileOwnerCoverage([],ownerLinks).ownerCount!==30)throw Error('Unexpected mapping');});
