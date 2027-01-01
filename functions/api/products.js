import {ownerLinkFor,directOwnerUrl} from './owner-amazon-links.mjs';
import {affiliateV04} from '../../docs/catalog-review/rc1/affiliate-guard-v04.mjs';
const numberKeys={maxLoadLb:'lb',maxCats:'count',footprintWidthIn:'in',footprintDepthIn:'in',heightIn:'in',minGlassWidthIn:'in',minGlassHeightIn:'in',minClearWidthIn:'in',baseWidthIn:'in',baseDepthIn:'in',wallWidthIn:'in',wallHeightIn:'in',wallProjectionIn:'in',studSpacingIn:'in',studCount:'count',requiredProjectionIn:'in',bedWidthIn:'in',bedDepthIn:'in',foldClearanceIn:'in',minSillSlotDepthIn:'in',maxSillDepthIn:'in'};
// Accept only explicit, sourced, verified measurements. Unknown/ambiguous keys stay unknown.
function validDate(value){
 if(typeof value!=='string')return false;
 const m=/^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}:\d{2})(?:\.\d+)?Z?)?$/.exec(value.trim());
 if(!m)return false;
 const iso=m[1]+'T'+(m[2]||'00:00:00')+'Z',d=new Date(iso);
 return Number.isFinite(+d)&&d.toISOString().slice(0,19)===iso.slice(0,19);
}
function validSource(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&![...u.searchParams.keys()].some(k=>/^(tag|ascsubtag|affiliate|referral)$/i.test(k));}catch{return false;}}
export function publicSpecifications(rows){
 const byId=new Map(),conflicts=new Set();
 for(const r of rows){
  if(!validDate(r.spec_verified_at)||!validDate(r.source_checked_at)||!validSource(r.source_url))continue;
  let v=null;const k=r.spec_key,unit=String(r.unit||'').toLowerCase(),raw=String(r.spec_value??'').trim();
  if(Object.hasOwn(numberKeys,k)&&unit===numberKeys[k]&&/^\d+(?:\.\d+)?$/.test(raw)){const n=Number(raw);if(Number.isFinite(n)&&n>0&&(!['maxCats','studCount'].includes(k)||Number.isInteger(n)))v=n;}
  else if(k==='loadScope'&&['total','per cat'].includes(raw))v=raw;
  else if(k==='mountType'&&['floor','wall','suction','sill'].includes(raw))v=raw;
  else if(k==='anchorRequired'&&['true','false'].includes(raw))v=raw==='true';
  if(v===null)continue;const specs=byId.get(r.product_id)||Object.create(null),key=r.product_id+'\0'+k;
  if(Object.hasOwn(specs,k)&&specs[k]!==v)conflicts.add(key);
  if(!conflicts.has(key))specs[k]=v;else delete specs[k];byId.set(r.product_id,specs);
 }
 return byId;
}
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
// Plain product links on the integration alias and the official domain.
// Match the exact active D1 identity and stored destination; never expose a tracking tag.
const previewListings=new Map([
 // Owner-confirmed commercial identities; remain invisible until D1 activation.
 ['AMZ-B0GKDF45YS',{asin:'B0GKDF45YS',brand:'Globlazer',category:'CAT-TREE',variant:'Z78-GN, Cactus Green, 78.7 in',source:'https://www.globlazer.com/products/z78-gn.html'}],
 ['AMZ-B0D7Q3VQCM',{asin:'B0D7Q3VQCM',brand:'Feandrea',category:'CAT-TREE',variant:'UPCT330C01, Grass Green and Camel Brown',source:'https://www.songmics.com/products/feandrea-xl-cat-tree-68-1-inch-tall-cat-tower-upct330'}],
 ['WINDOW-001',{asin:'B0F9FB86V8',variant:'CWP08-WH-L, Large 24.8 x 15.7 inches, Cream White',source:'https://www.zakkart.com/products/snugcloud-foldable-cat-window-perch'}],
 ['WINDOW-002',{asin:'B0CBTXSBFW',variant:'CWP03-L-GR, 24 x 15 inch, natural wood/gray bed',source:'https://www.zakkart.com/products/zakkart-cat-perch-for-window-sill-with-bolster'}],
 ['AMZ-B0FSKJRDV6',{asin:'B0FSKJRDV6',brand:'Globlazer',category:'CAT-TREE',variant:'S82-BG, Beige',source:'https://www.globlazer.com/products/s82-bg.html'}],
 ['AMZ-B0CYPVQ2QR',{asin:'B0CYPVQ2QR',brand:'Globlazer',category:'CAT-TREE',variant:'F83-LG, Light Grey',source:'https://www.globlazer.com/products/f83-lg.html'}],
 ['AMZ-B0D2GZ4S1Q',{asin:'B0D2GZ4S1Q',brand:'FUKUMARU',category:'CAT-WALL',variant:'SET02, Gray',source:'https://fukumarupet.com/products/fukumaru-cat-wall-shelves-stable-safe-4-in-1-furniture-set'}]
]);
export function previewAmazonUrl(row,request){
 try{if(!['https://integracion-v06.catspace-6mk.pages.dev','https://catspacefinder.com'].includes(new URL(request?.url).origin))return null;}catch{return null;}
 const v=previewListings.get(row?.product_id);
 if(!v||row.brand!==(v.brand??'Zakkart')||row.category_id!==(v.category??'CAT-WINDOW')||row.variant!==v.variant||row.manufacturer_url!==v.source||row.internal_asin!==v.asin||row.internal_marketplace!=='US'||!validDate(row.verified_at))return null;
 const url='https://www.amazon.com/dp/'+v.asin;
 return row.internal_amazon_url===url?url:null;
}
// Paid links are restricted to the explicitly authorized official domain.
export function ownerAmazonUrl(row,request,env={},today=new Date().toISOString().slice(0,10)){
 const plain=previewAmazonUrl(row,request);
 if(!plain||env.CATSPACE_AMAZON_AUTHORIZED_HOST!=='catspacefinder.com')return null;
 if(new URL(request.url).origin!=='https://catspacefinder.com')return null;
 const record=ownerLinkFor(row.internal_asin,row.category_id);
 if(!record)return null;
 const url=directOwnerUrl(record);
 return affiliateV04({status:'verified',amazon:{status:'verified',marketplace:'US',exactVariantVerified:true,linkFromOwner:true,reviewedOn:'2026-12-27',asin:record.asin,url}},{enabled:true,siteAuthorized:true,ownerApproved:true,disclosureReady:true,marketplace:'US',associateTag:record.trackingId},today)?.url??null;
}
export async function onRequestGet({env,request}){
 if(!env.DB)return json({error:'Database connection unavailable.'},503);
 try{
  const {results}=await env.DB.prepare(`SELECT p.product_id,p.name,p.brand,p.category_id,p.subcategory,p.variant,p.short_description,p.editorial_summary,NULL AS amazon_url,c.name AS category_name,p.manufacturer_url,p.verified_at,p.asin AS internal_asin,p.marketplace AS internal_marketplace,p.amazon_url AS internal_amazon_url FROM products p JOIN categories c ON c.category_id=p.category_id WHERE p.status='active' AND p.verification_status='verified' AND c.active=1 ORDER BY c.sort_order,p.name`).all();
  let specifications=new Map(),specificationsAvailable=true;
  try{const data=await env.DB.prepare(`SELECT s.product_id,s.spec_key,s.spec_value,s.unit,s.verified_at AS spec_verified_at,src.checked_at AS source_checked_at,src.source_url FROM product_specs s JOIN product_sources src ON src.source_id=s.source_id AND src.product_id=s.product_id JOIN products p ON p.product_id=s.product_id JOIN categories c ON c.category_id=p.category_id WHERE s.verified_at IS NOT NULL AND s.verified_at<>'' AND src.checked_at IS NOT NULL AND src.checked_at<>'' AND src.source_type='manufacturer' AND p.status='active' AND p.verification_status='verified' AND c.active=1`).all();specifications=publicSpecifications(data.results||[]);}catch{specificationsAvailable=false;}
  return json({products:results.map(p=>{
   const {internal_asin,internal_marketplace,internal_amazon_url,...publicRow}=p;
   const url=previewAmazonUrl(p,request);
   const paid=ownerAmazonUrl(p,request,env);
   return {...publicRow,specifications:specifications.get(p.product_id)||{},...(paid?{amazon_url:paid,amazon_affiliate:true}:url?{amazon_preview_url:url}:{})};
  }),specificationsAvailable});
 }catch{return json({error:'Could not retrieve catalog.'},500);}
}
