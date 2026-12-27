// Read-only gate for the current /api/products contract. No network, no approval or link generation.
const cats=new Set(['CAT-TREE','CAT-WALL','CAT-WINDOW']);
const numeric=new Set('maxLoadLb maxCats footprintWidthIn footprintDepthIn heightIn minGlassWidthIn minGlassHeightIn minClearWidthIn baseWidthIn baseDepthIn wallWidthIn wallHeightIn wallProjectionIn studSpacingIn studCount requiredProjectionIn bedWidthIn bedDepthIn foldClearanceIn minSillSlotDepthIn maxSillDepthIn'.split(' '));
const textFields=['product_id','name','brand','category_id','category_name','subcategory','variant','short_description','editorial_summary','manufacturer_url','verified_at'];
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const nonempty=x=>typeof x==='string'&&x.trim().length>0;
const date=x=>{if(typeof x!=='string'||!/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z)?$/.test(x))return false;const d=new Date(x);return Number.isFinite(+d)&&d.toISOString().slice(0,10)===x.slice(0,10);};
const checkedUrl=(value,hosts)=>{try{const u=new URL(value);return u.protocol==='https:'&&!u.port&&!u.username&&!u.password&&!u.hash&&hosts.has(u.hostname)&&![...u.searchParams.keys()].some(k=>/^(tag|ascsubtag|affiliate|referral)$/i.test(k));}catch{return false;}};
export function gateCatalogV08(payload,{manufacturerHosts=[],today=new Date().toISOString().slice(0,10)}={}){
 const fail=issues=>({status:'blocked',issues,products:[],affiliateEnabled:false});
 if(!date(today)||!Array.isArray(manufacturerHosts)||!manufacturerHosts.every(h=>typeof h==='string'&&/^[a-z0-9.-]+$/.test(h)))return fail(['invalid gate configuration']);
 const hosts=new Set(manufacturerHosts);
 if(!object(payload)||!Array.isArray(payload.products))return fail(['invalid API envelope']);
 if(payload.specificationsAvailable!==true)return fail(['verified specifications unavailable']);
 const issues=[],seen=new Set(),clean=[];
 for(const [i,r] of payload.products.entries()){
  const err=s=>issues.push(`row ${i+1}: ${s}`);
  if(!object(r)){err('invalid product');continue;}
  if(!nonempty(r.product_id)||r.product_id!==r.product_id.trim()||seen.has(r.product_id))err('invalid or duplicate ID');else seen.add(r.product_id);
  if(!nonempty(r.name)||!cats.has(r.category_id))err('invalid name or category');
  if(r.amazon_url!==null||['affiliateUrl','affiliate_url','asin','amazon','price','priceUsd','price_usd'].some(k=>r[k]!=null))err('unexpected commercial data');
  if(!date(r.verified_at)||r.verified_at.slice(0,10)>today.slice(0,10))err('invalid or future verification date');
  if(!checkedUrl(r.manufacturer_url,hosts))err('manufacturer source not allowlisted');
  if(!object(r.specifications)){err('invalid specifications');continue;}
  const s={};
  for(const [k,v] of Object.entries(r.specifications)){
   if(numeric.has(k)){if(typeof v!=='number'||!Number.isFinite(v)||v<=0||(['maxCats','studCount'].includes(k)&&!Number.isInteger(v)))err('invalid numeric specification');else s[k]=v;}
   else if(k==='loadScope'){if(!['total','per cat'].includes(v))err('invalid load scope');else s[k]=v;}
   else if(k==='mountType'){if(!['floor','wall','suction','sill'].includes(v))err('invalid mount type');else s[k]=v;}
   else if(k==='anchorRequired'){if(typeof v!=='boolean')err('invalid anchor requirement');else s[k]=v;}
   else err('unknown specification key');
  }
  if(s.maxLoadLb!=null&&!s.loadScope)err('load scope missing');
  const row={amazon_url:null,specifications:s};for(const k of textFields){if(r[k]!=null&&typeof r[k]!=='string')err('invalid text field');else if(r[k]!=null)row[k]=r[k];}
  clean.push(row);
 }
 if(issues.length)return fail(issues);
 return {status:clean.length?'ready-for-finder':'empty',issues:[],products:clean,affiliateEnabled:false};
}
// Only an explicit manually reviewed mapping may be called mapped; source equality is not variant proof.
export function reconcileV08(evidence,rows,mappings=[]){
 if(!Array.isArray(evidence)||!Array.isArray(rows)||!Array.isArray(mappings))throw new TypeError('Expected arrays');
 const byId=new Map();for(const r of rows){if(!nonempty(r?.product_id)||byId.has(r.product_id))throw new Error('Invalid or duplicate public ID');byId.set(r.product_id,r);}
 return evidence.map(e=>{const candidates=rows.filter(r=>r.manufacturer_url===e.manufacturerSource).map(r=>r.product_id);const found=mappings.filter(m=>m.researchId===e.researchId);const m=found[0],r=byId.get(m?.productId);
  if(found.length!==1||m?.variantReviewed!==true||!nonempty(m?.reviewer)||!date(m?.reviewedOn)||!r||!nonempty(r.variant)||r.manufacturer_url!==e.manufacturerSource||m.variant!==r.variant)return {researchId:e.researchId,candidates,status:'manual-review',differences:[],affiliateEnabled:false};
  const differences=Object.entries(e.comparableSpecs??{}).filter(([k,v])=>r.specifications?.[k]!==v).map(([key,expected])=>({key,expected,actual:r.specifications?.[key]??null}));
  return {researchId:e.researchId,candidates,productId:r.product_id,status:differences.length?'differences':'documented-match',differences,affiliateEnabled:false};
 });
}
