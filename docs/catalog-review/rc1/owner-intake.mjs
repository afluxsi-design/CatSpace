// Offline reconciliation of privately supplied owner data. No network, links, SQL or account identifiers in output.
import {affiliateV04} from './affiliate-guard-v04.mjs';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const categories=new Set(['CAT-TREE','CAT-WALL','CAT-WINDOW']);
const validAsin=v=>typeof v==='string'&&/^[A-Z0-9]{10}$/.test(v);
const validId=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{3,60}$/.test(v);
const validTag=v=>typeof v==='string'&&/^[a-z0-9-]{1,64}-20$/.test(v);
const count=(rows,key)=>{const m=new Map();for(const r of rows)m.set(r?.[key],(m.get(r?.[key])||0)+1);return m;};
export function auditOwnerIntake(rows,d1,{siteAuthorized=false,ownerApproved=false,disclosureReady=false,today}={}){
 if(!Array.isArray(rows)||!Array.isArray(d1))throw new TypeError('Expected intake and D1 arrays');
 const ids=count(rows,'candidateId'),asins=count(rows,'asin'),tags=count(rows,'trackingId'),links=count(rows,'ownerLink');
 const existing=new Map();for(const d of d1){if(!validId(d?.product_id)||existing.has(d.product_id))throw new Error('Invalid or duplicate D1 ID');existing.set(d.product_id,d);}
 const results=rows.map(r=>{
  const issues=[];if(!validId(r?.candidateId)||ids.get(r.candidateId)!==1)issues.push('invalid or duplicate candidate ID');
  if(!validAsin(r?.asin)||asins.get(r.asin)!==1)issues.push('invalid or duplicate ASIN');
  if(!validTag(r?.trackingId)||tags.get(r.trackingId)!==1)issues.push('invalid or duplicate tracking ID');
  if(!categories.has(r?.categoryId))issues.push('invalid category');
  if(typeof r?.ownerLink!=='string'||!r.ownerLink||links.get(r.ownerLink)!==1)issues.push('missing or duplicate owner link');
  const byAsin=d1.filter(d=>d.asin===r?.asin&&d.marketplace==='US');const occupied=existing.get(r?.candidateId);
  let mapping='new-candidate',productId=null;
  if(byAsin.length>1){mapping='duplicate-D1-ASIN';issues.push('multiple D1 rows share ASIN');}
  else if(byAsin.length===1){const d=byAsin[0];if(d.category_id!==r.categoryId){mapping='category-conflict';issues.push('existing ASIN in another category');}else{mapping=d.product_id===r.candidateId?'same-id-and-ASIN':'ASIN-under-other-ID';productId=d.product_id;}}
  else if(occupied){mapping='ID-conflict';issues.push('preserve existing D1 identity');}
  if(r?.exactVariantVerified!==true)issues.push('exact variant not verified');
  if(r?.editorialApproved!==true)issues.push('editorial approval missing');
  if(r?.publicationAuthorized!==true)issues.push('publication authorization missing');
  // Only a reviewed long owner link or documented resolution may enter the existing RC1 guard.
  const direct=r?.destinationReviewed===true?r.resolvedUrl||r.ownerLink:null;
  const linkOk=Boolean(affiliateV04({status:r?.editorialApproved===true?'verified':'pending',amazon:{status:r?.destinationReviewed===true?'verified':'pending',marketplace:'US',exactVariantVerified:r?.exactVariantVerified===true,linkFromOwner:r?.destinationReviewed===true,reviewedOn:r?.reviewedOn,asin:r?.asin,url:direct}}, {enabled:true,siteAuthorized,ownerApproved,disclosureReady,marketplace:'US',associateTag:r?.trackingId},today));
  if(!linkOk)issues.push('reviewed exact affiliate destination or authorization missing');
  return {candidateId:r?.candidateId??null,categoryId:r?.categoryId??null,mapping,productId,issues,reviewReady:issues.length===0,affiliateEnabled:false};
 });
 const summary={};for(const r of results)summary[r.mapping]=(summary[r.mapping]||0)+1;
 return {count:results.length,summary,reviewReady:results.filter(r=>r.reviewReady).length,affiliateEnabled:false,releaseAuthorized:false,results};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){try{const [a,b]=process.argv.slice(2);if(!a||!b)throw Error('Supply private intake JSON and D1 product JSON');const read=p=>JSON.parse(readFileSync(p,'utf8'));console.log(JSON.stringify(auditOwnerIntake(read(a),read(b)),null,2));}catch(e){console.error(e.message);process.exitCode=2;}}
