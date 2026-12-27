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
export async function onRequestGet({env}){
 if(!env.DB)return json({error:'Database connection unavailable.'},503);
 try{
  const {results}=await env.DB.prepare(`SELECT p.product_id,p.name,p.brand,p.category_id,p.subcategory,p.variant,p.short_description,p.editorial_summary,NULL AS amazon_url,c.name AS category_name,p.manufacturer_url,p.verified_at FROM products p JOIN categories c ON c.category_id=p.category_id WHERE p.status='active' AND p.verification_status='verified' AND c.active=1 ORDER BY c.sort_order,p.name`).all();
  let specifications=new Map(),specificationsAvailable=true;
  try{const data=await env.DB.prepare(`SELECT s.product_id,s.spec_key,s.spec_value,s.unit,s.verified_at AS spec_verified_at,src.checked_at AS source_checked_at,src.source_url FROM product_specs s JOIN product_sources src ON src.source_id=s.source_id AND src.product_id=s.product_id JOIN products p ON p.product_id=s.product_id JOIN categories c ON c.category_id=p.category_id WHERE s.verified_at IS NOT NULL AND s.verified_at<>'' AND src.checked_at IS NOT NULL AND src.checked_at<>'' AND src.source_type='manufacturer' AND p.status='active' AND p.verification_status='verified' AND c.active=1`).all();specifications=publicSpecifications(data.results||[]);}catch{specificationsAvailable=false;}
  return json({products:results.map(p=>({...p,specifications:specifications.get(p.product_id)||{}})),specificationsAvailable});
 }catch{return json({error:'Could not retrieve catalog.'},500);}
}
