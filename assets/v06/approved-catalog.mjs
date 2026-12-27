import {findV06, compareVisibleV06} from './finder-v06.mjs';
import {preflightV07} from './query-safety-v07.mjs';

const categories={'CAT-TREE':'trees','CAT-WALL':'wall','CAT-WINDOW':'window'};
const categoryPaths={trees:'/large-cat-trees/',wall:'/cat-wall-furniture/',window:'/window-perches/'};
const numericKeys=['maxLoadLb','maxCats','footprintWidthIn','footprintDepthIn','heightIn','minGlassWidthIn','minGlassHeightIn','minClearWidthIn','baseWidthIn','baseDepthIn','wallWidthIn','wallHeightIn','wallProjectionIn','studSpacingIn','studCount','requiredProjectionIn','bedWidthIn','bedDepthIn','foldClearanceIn','minSillSlotDepthIn','maxSillDepthIn'];
function https(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}}
// Input is ONLY the server's active/verified catalog. Never load research candidates here.
export function adaptApproved(rows,origin='https://catspace-6mk.pages.dev'){
 const seen=new Set();return (Array.isArray(rows)?rows:[]).filter(r=>r&&categories[r.category_id]&&typeof r.product_id==='string'&&!seen.has(r.product_id)&&seen.add(r.product_id)).map(r=>{
  const category=categories[r.category_id],p={id:r.product_id,name:r.name||'Cat furniture',category,tags:[r.brand,r.category_name,r.variant,r.short_description,r.editorial_summary].filter(Boolean),notes:r.editorial_summary||r.short_description||'',sourceUrl:https(r.manufacturer_url)||new URL(categoryPaths[category],origin).href,manufacturerSource:https(r.manufacturer_url),verifiedOn:r.verified_at||null,status:'verified',editorialRole:'core-product',row:r};
  const specs=r.specifications||{};
  for(const k of numericKeys)if(Number.isFinite(specs[k])&&specs[k]>0)p[k]=specs[k];
  if(['total','per cat'].includes(specs.loadScope))p.loadScope=specs.loadScope;
  if(['floor','wall','suction','sill'].includes(specs.mountType))p.mountType=specs.mountType;
  if(typeof specs.anchorRequired==='boolean')p.anchorRequired=specs.anchorRequired;
  // Older listings can still be browsed, but cannot pass numerical checks without sourced evidence.
  return p;
 });
}
export function searchApproved({query='',category=null,filters={},catSize='any',space='any'}={},rows=[],origin){
 const blocked=preflightV07({query,filters});
 if(blocked)return {...blocked,catalog:[]};
 const catalog=adaptApproved(rows,origin);
 const sillFilters={};const baseFilters={...filters};
 for(const key of ['sillSlotDepthIn','sillDepthIn'])if(Object.hasOwn(baseFilters,key)){
  const value=baseFilters[key];delete baseFilters[key];
  if(value==null||value==='')continue;
  if(!Number.isFinite(value)||value<=0)throw new RangeError('Invalid '+key);
  sillFilters[key]=value;
 }
 const hasSill=Object.keys(sillFilters).length>0;
 const clarify=reason=>({status:'clarify',reason,results:[],unconfirmed:[],affiliateEnabled:false,catalog});
 if(hasSill){
  if((category&&categories[category]!=='window')||(baseFilters.mountType&&baseFilters.mountType!=='sill'))return clarify('Windowsill measurements require a windowsill-supported perch. Check the category and mounting method.');
  baseFilters.mountType='sill';
 }
 const input={query,category:categories[category]||(hasSill?'window':null),filters:baseFilters,limit:50};
 const parsed=findV06({input,catalog:[],reviews:[],mode:'public'});
 if(parsed.status==='clarify')return {...parsed,catalog};
 if(!parsed.category){
  if(query.trim()||Object.keys(filters).length)return {...parsed,status:'clarify',reason:'Choose a furniture category before searching with these requirements.',catalog};
  const unconfirmed=catalog.map(p=>({id:p.id,name:p.name,score:0,fit:{status:'unconfirmed',passed:[],failed:[],unknown:['choose a furniture category and confirm measurements']}}));
  return {status:unconfirmed.length?'needs-verification':'no-match',results:[],unconfirmed,catalog,excludedCount:0,guidance:'Choose a category to check your measurements.'};
 }
 // Explicit mounting terms are requirements, not just relevance keywords.
 if(parsed.category==='window'){
  const q=query.normalize('NFKC').toLowerCase();
  const mounts=[...(/\bsuction(?:[ -]+(?:cups?|mount(?:ed|ing)?))?\b/.test(q)?['suction']:[]),...(/\bhook[ -]on\b/.test(q)?['sill']:[])];
  if(mounts.length>1||(mounts.length===1&&baseFilters.mountType&&baseFilters.mountType!==mounts[0]))return {...parsed,status:'clarify',reason:'Choose one window mounting method.',catalog};
  if(mounts.length===1)input.filters={...baseFilters,mountType:mounts[0]};
 }
 // D1 already enforces the publication gate; use the numerical evaluator only on this approved subset.
 // Require a real source and recorded verification date; never synthesize reviews or dates.
 const eligible=catalog.filter(p=>p.manufacturerSource&&p.verifiedOn);
 const r=findV06({input,catalog:eligible,mode:'research'});
 const unknown=catalog.filter(p=>p.category===parsed.category&&!eligible.includes(p)).map(p=>({id:p.id,name:p.name,score:0,fit:{status:'unconfirmed',passed:[],failed:[],unknown:['manufacturer source or verification date not recorded']}}));
 const all=[...r.results,...r.unconfirmed,...unknown];const byId=new Map(catalog.map(p=>[p.id,p]));
 for(const item of all){const p=byId.get(item.id),checks=item.fit.unknown;
  const q=query.normalize('NFKC').toLowerCase();
  const heavy=catSize==='large'||/\b(?:heavy cats?|big cats?|maine coons?|ragdolls?|for (?:a |an )?(?:large|extra large) cats?)\b/.test(q);
  const multiple=catSize==='multiple'||/\b(?:multiple cats|multi[ -]cat|several cats)\b/.test(q);
  const limited=space==='limited'||/\b(?:small apartments?|limited (?:floor )?space|small spaces?)\b/.test(q);
  if(heavy&&parsed.filters?.catWeightLb==null)checks.push('enter the actual cat weight');
  if(multiple&&parsed.filters?.catCount==null)checks.push('enter the number of cats');
  if(limited&&p.category==='trees'&&(parsed.filters?.floorWidthIn==null||parsed.filters?.floorDepthIn==null))checks.push('measure available floor width and depth');
  if(p.category==='window'&&p.mountType==='sill'){
   // Bed dimensions are not sill dimensions. Only explicit source-backed installation limits qualify.
   for(const [key,target,label,passes] of [['sillSlotDepthIn','minSillSlotDepthIn','minimum sill slot depth',(v,n)=>v>=n],['sillDepthIn','maxSillDepthIn','maximum sill depth',(v,n)=>v<=n]]){
    const value=sillFilters[key],limit=p[target];
    if(value==null||limit==null||!eligible.includes(p))checks.push(label+' — confirm measurement');
    else if(passes(value,limit))item.fit.passed.push(label);
    else item.fit.failed.push(label);
   }
   checks.push('confirm windowsill geometry and mounting instructions');
  }else if(hasSill)checks.push('confirm windowsill-supported mounting method');
  if(p.category==='window'&&!p.mountType)checks.push('confirm window mounting method');
  item.fit.unknown=[...new Set(checks)];item.fit.status=item.fit.failed.length?'excluded':item.fit.unknown.length?'unconfirmed':'candidate';
 }
 const results=all.filter(x=>x.fit.status==='candidate'),unconfirmed=all.filter(x=>x.fit.status==='unconfirmed');
 return {...r,filters:{...r.filters,...sillFilters},catalog,results,unconfirmed,excludedCount:(r.excludedCount??0)+all.filter(x=>x.fit.status==='excluded').length,candidateCount:results.length,unconfirmedCount:unconfirmed.length,status:results.length?'candidates':unconfirmed.length?'needs-verification':'no-match'};
}
export function compareApproved(ids,result){
 const visible=new Map([...result.results,...result.unconfirmed].map(p=>[p.id,p]));
 if(!Array.isArray(ids)||ids.length>4||new Set(ids).size!==ids.length||ids.some(id=>!visible.has(id)))throw new RangeError('Select up to four visible listings.');
 // Reuse V06 comparison gate and supplement with already-published editorial descriptions.
 const rows=compareVisibleV06(ids,result,result.catalog),map=new Map(result.catalog.map(p=>[p.id,p]));
 return rows.map(row=>{const p=map.get(row.id);return {...row,variant:p.row.variant||null,description:p.notes,manufacturerSource:p.manufacturerSource,mountType:p.mountType??null,anchorRequired:p.anchorRequired??null,maxCats:p.maxCats??null,minClearWidthIn:p.minClearWidthIn??null,requiredProjectionIn:p.requiredProjectionIn??null,wallWidthIn:p.wallWidthIn??null,wallHeightIn:p.wallHeightIn??null,wallProjectionIn:p.wallProjectionIn??null,studSpacingIn:p.studSpacingIn??null,studCount:p.studCount??null,bedWidthIn:p.bedWidthIn??null,bedDepthIn:p.bedDepthIn??null,foldClearanceIn:p.foldClearanceIn??null,minSillSlotDepthIn:p.minSillSlotDepthIn??null,maxSillDepthIn:p.maxSillDepthIn??null}});
}

// One presentation model for the existing comparison table. Unknown measurements are never inferred.
export function comparisonFields(rows){
 const n=(r,key,unit=' in')=>r[key]==null?null:r[key]+unit;
 const windowGlass=r=>r.category==='window'&&r.mountType!=='sill';
 const descriptors=[
  ['Variant',r=>r.variant],['Mounting method',r=>({floor:'Floor-standing',wall:'Wall-mounted',suction:'Suction cups',sill:'Windowsill-supported'}[r.mountType]??null)],
  ['Maximum load (manufacturer)',r=>r.manufacturerLoadLb==null?null:r.manufacturerLoadLb+' lb'+(r.loadScope?' ('+r.loadScope+')':' (scope not recorded)')],
  ['Maximum number of cats',r=>n(r,'maxCats','')],
  ['Overall width',r=>n(r,'overallWidthIn'),r=>r.category==='trees'],['Overall depth',r=>n(r,'overallDepthIn'),r=>r.category==='trees'],['Height',r=>n(r,'heightIn'),r=>r.category==='trees'],
  ['Base width',r=>n(r,'baseWidthIn'),r=>r.category==='trees'],['Base depth',r=>n(r,'baseDepthIn'),r=>r.category==='trees'],
  ['Anti-tip anchor required',r=>r.anchorRequired==null?null:r.anchorRequired?'Yes':'No',r=>r.category==='trees'],
  ['Bed width',r=>n(r,'bedWidthIn'),r=>r.category==='window'],['Bed depth',r=>n(r,'bedDepthIn'),r=>r.category==='window'],
  ['Minimum sill slot depth',r=>n(r,'minSillSlotDepthIn'),r=>r.category==='window'&&r.mountType!=='suction'],['Maximum sill depth',r=>n(r,'maxSillDepthIn'),r=>r.category==='window'&&r.mountType!=='suction'],['Folded distance from glass',r=>n(r,'foldClearanceIn'),windowGlass],
  ['Minimum glass width',r=>n(r,'minGlassWidthIn'),windowGlass],['Minimum glass height',r=>n(r,'minGlassHeightIn'),windowGlass],
  ['Minimum surrounding clearance',r=>n(r,'minClearWidthIn'),r=>r.category==='window'],['Required window projection',r=>n(r,'requiredProjectionIn'),r=>r.category==='window'],
  ['Wall width',r=>n(r,'wallWidthIn'),r=>r.category==='wall'],['Wall height',r=>n(r,'wallHeightIn'),r=>r.category==='wall'],['Wall projection',r=>n(r,'wallProjectionIn'),r=>r.category==='wall'],['Stud spacing',r=>n(r,'studSpacingIn'),r=>r.category==='wall'],['Stud count',r=>n(r,'studCount',''),r=>r.category==='wall'],
  ['Still to check',r=>r.fit.unknown.join('; ')||(r.fit.passed.length?'No unresolved entered checks; verify installation':'No specific checks supplied; verify compatibility')],['Product details',r=>r.description]
 ];
 return descriptors.filter(([, ,applies])=>!applies||rows.some(applies)).map(([label,read,applies])=>({label,values:rows.map(r=>applies&&!applies(r)?'Not applicable':read(r)??'Not documented')}));
}
