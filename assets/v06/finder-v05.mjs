import {findV04} from './finder-v04.mjs';
const dimensions=['wallWidthIn','wallHeightIn','wallProjectionIn','studSpacingIn','studCount','windowProjectionIn'];
// Research catalogue and publishable inventory are deliberately separate.
export function publicationEligible(p,review={}){
 if(p?.status!=='verified'||p.editorialRole==='accessory'||review?.approved!==true||review.productId!==p.id||review.sourceUrl!==p.sourceUrl||review.variantConfirmed!==true||review.specificationsVerified!==true)return false;
 // Public site says window candidates require ASIN, variant and specs checks.
 if(p.category==='window'&&(!/^[A-Z0-9]{10}$/.test(review.asin??'')||review.amazonVariantVerified!==true||review.marketplace!=='US'))return false;
 return true;
}
export function findV05({input={},catalog=[],reviews=[],mode='research',includeWallAccessories=false}={}){
 if(!['research','public'].includes(mode))throw new TypeError('Invalid mode');
 if(!Array.isArray(catalog)||!Array.isArray(reviews))throw new TypeError('Invalid catalog/reviews');
 const {filters={},...rest}=input;if(!filters||typeof filters!=='object'||Array.isArray(filters))throw new TypeError('Invalid filters');
 const base={...filters},extra={};for(const k of dimensions){if(k in base){const v=base[k];delete base[k];if(v==null||v==='')continue;if(typeof v!=='number'||!Number.isFinite(v)||v<=0||(k==='studCount'&&!Number.isInteger(v)))throw new RangeError('Invalid '+k);extra[k]=v;}}
 const selected=catalog.filter(p=>p?.status==='verified'&&(mode==='public'?reviews.some(r=>publicationEligible(p,r)):p.editorialRole!=='accessory'||includeWallAccessories===true));
 const requestedLimit=rest.limit??12;if(!Number.isInteger(requestedLimit)||requestedLimit<1||requestedLimit>50)throw new RangeError('Invalid limit');
 // V04 returns up to 50 per bucket; current catalog has fewer. Reject larger category counts to avoid silent truncation.
 if(['trees','wall','window'].some(c=>selected.filter(p=>p.category===c).length>50))throw new RangeError('Paginate catalog before expanding past 50 items per category');
 const r=findV04({...rest,filters:base,limit:50},selected);
 if(!r.category)return {...r,mode};
 const map=new Map(selected.map(p=>[p.id,p]));let excluded=r.excludedCount??0;const good=[],unc=[];
 for(const x of [...r.results,...r.unconfirmed]){
  const p=map.get(x.id),fit={failed:[...x.fit.failed],unknown:[...x.fit.unknown],passed:[...x.fit.passed]};
  for(const [k,v] of Object.entries(extra)){
   const target=k==='windowProjectionIn'?'requiredProjectionIn':k;
   if((k==='windowProjectionIn'&&p.category!=='window')||(k!=='windowProjectionIn'&&p.category!=='wall')){fit.unknown.push(k+' not applicable');continue;}
   const n=p[target];if(!Number.isFinite(n)||n<=0){fit.unknown.push(k);continue;}
   const pass=k==='studSpacingIn'?Math.abs(v-n)<0.01:v>=n;
   (pass?fit.passed:fit.failed).push(k);
  }
  // Total tree/system capacity cannot establish a usable platform's individual capacity.
  if(p.category==='trees'&&p.loadScope==='total'&&r.filters?.catWeightLb!=null)fit.unknown.push('individual platform weight capacity');
  if(p.category==='window'&&p.requiredProjectionIn!=null&&(r.filters?.glassWidthIn!=null||r.filters?.glassHeightIn!=null)&&extra.windowProjectionIn==null)fit.unknown.push('unobstructed window projection');
  if(fit.failed.length){excluded++;continue;}
  fit.status=fit.unknown.length?'unconfirmed':'candidate';const y={...x,fit,editorialRole:p.editorialRole,configuration:p.configuration??null,affiliateUrl:null};(fit.status==='candidate'?good:unc).push(y);
 }
 const rank=(a,b)=>b.score-a.score||a.id.localeCompare(b.id);good.sort(rank);unc.sort(rank);
 return {...r,mode,filters:{...r.filters,...extra},status:good.length?'candidates':unc.length?'needs-verification':'no-match',results:good.slice(0,requestedLimit),unconfirmed:unc.slice(0,requestedLimit),candidateCount:good.length,unconfirmedCount:unc.length,excludedCount:excluded,affiliateEnabled:false};
}
