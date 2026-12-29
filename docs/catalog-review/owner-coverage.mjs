 // Offline commercial coverage; identity is not approval.
export function reconcileOwnerCoverage(rows,owners){
 const validId=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,100}$/.test(x);
 const validAsin=x=>typeof x==="string"&&/^[A-Z0-9]{10}$/.test(x);
 const categories=new Set(["CAT-TREE","CAT-WALL","CAT-WINDOW"]);
 const keys=new Set(),ids=new Set(),dbIds=new Set();
 for(const o of owners){
  if(!validId(o.candidateId)||!validAsin(o.asin)||!categories.has(o.categoryId)||keys.has(o.asin)||ids.has(o.candidateId))throw Error("Invalid or duplicate owner identity");
  keys.add(o.asin);ids.add(o.candidateId);
 }
 const current=rows.filter(r=>r.product_id&&!["archived","replaced"].includes(r.status));
 for(const r of current){if(!validId(r.product_id)||dbIds.has(r.product_id))throw Error("Invalid or duplicate current product ID");dbIds.add(r.product_id);}
 const matches=owners.map(o=>{
  const sameAsin=current.filter(r=>r.asin===o.asin&&r.marketplace==="US");
  const exact=sameAsin.filter(r=>r.category_id===o.categoryId);
  const occupied=current.find(r=>r.product_id===o.candidateId);
  const aliasConflict=!!occupied&&!exact.includes(occupied);
  let state;
  if(sameAsin.length>1)state="duplicate-us-asin";
  else if(sameAsin.length===1&&!exact.length)state="category-conflict";
  else if(!exact.length)state=aliasConflict?"candidate-id-conflict":"missing-current-us-record";
  else state=exact[0].public_visible==="1"?"public-exact":"nonpublic-exact";
  return {candidateId:o.candidateId,state,matchedProductIds:exact.map(r=>r.product_id),candidateIdConflict:aliasConflict};
 });
 const counts={};for(const m of matches)counts[m.state]=(counts[m.state]??0)+1;
 const publicOutsideOwnerMap=current.filter(r=>r.public_visible==="1"&&!owners.some(o=>r.marketplace==="US"&&r.asin===o.asin&&r.category_id===o.categoryId)).map(r=>r.product_id);
 return {ownerCount:owners.length,counts,matches,publicOutsideOwnerMap,editorialApproved:false,publicationAuthorized:false};
}
