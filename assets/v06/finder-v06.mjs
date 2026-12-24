import {findV05} from './finder-v05.mjs';
import {compareV04} from './finder-v04.mjs';
// Query normalization is deliberately limited. No AI, no network, no price lookup.
const clarify=(reason)=>({status:'clarify',reason,results:[],unconfirmed:[],affiliateEnabled:false});
export function normalizeQueryV06(query=''){
 if(typeof query!=='string')throw new TypeError('Query must be text');
 let q=query.normalize('NFKC').trim().toLowerCase();
 if(q.length>300)return clarify('Use a shorter search.');
 // Do not treat excluded categories or negative requirements as positive matches.
 if(/\b(?:no|not|except|exclude|avoid|rather than|instead of|without)\b/.test(q.replace(/\b(?:no[ -]drill(?:ing)?|without drilling)\b/g,'')))return clarify('Confirm exclusions using the filters.');
 if(/(?:^|[\s(])[-−]\s*\d/.test(q)||/\d\s*(?:[-–—]|to)\s*\d/.test(q))return clarify('Enter a single positive measurement or the heaviest cat weight.');
 // Hyphenated adjectives and common weight-after-cat expressions.
 q=q.replace(/\b(\d+(?:\.\d+)?)\s*[-–]\s*(lbs?|pounds?|kg)\b/g,'$1 $2');
 q=q.replace(/\b(cat|kitten|maine coon|ragdoll)\s+(?:weighing|weighs|of)\s+(\d+(?:\.\d+)?)\s*(lbs?|pounds?|kg)\b/g,'$2 $3 $1');
 q=q.replace(/\bcat\s+perch(?:es)?\s+for\s+(?:a\s+)?window\b/g,'cat window perch');
 q=q.replace(/\bwindow\s+(?:cat\s+)?hammocks\b/g,'window hammock');
 // Explicit surface measurements only; convert cm to inches without rounding up.
 q=q.replace(/\b(glass|floor)\s+(\d+(?:\.\d+)?)\s*(?:x|×|by)\s*(\d+(?:\.\d+)?)\s*cm\b/g,(_,s,w,h)=>`${s} ${Math.floor(Number(w)/2.54*1e6)/1e6} x ${Math.floor(Number(h)/2.54*1e6)/1e6} in`);
 // Multiple independent weight or budget constraints cannot safely collapse to one.
 if((q.match(/\b\d+(?:\.\d+)?\s*(?:lbs?|pounds?|kg)\b/g)||[]).length>1||(q.match(/(?:\$|\busd\s*)\s*\d/g)||[]).length>1)return clarify('Enter one maximum individual cat weight and one budget.');
 return {status:'normalized',query:q};
}
export function findV06({input={},catalog=[],reviews=[],mode='research',includeWallAccessories=false}={}){
 const norm=normalizeQueryV06(input.query??'');if(norm.status==='clarify')return {...norm,mode};
 const {filters={},...rest}=input;
 if(!filters||typeof filters!=='object'||Array.isArray(filters))throw new TypeError('Invalid filters');
 const {glassSurface,wallMountConfirmed,...base}=filters;
 if(glassSurface!=null&&!['smooth-undivided','textured','divided','louvered','unknown'].includes(glassSurface))throw new TypeError('Invalid glass surface');
 if(wallMountConfirmed!=null&&typeof wallMountConfirmed!=='boolean')throw new TypeError('Invalid wall mounting confirmation');
 // Never silently convert "renter" into permission to drill.
 if(/\b(?:renters?|renting|rental)\b/.test(norm.query)&&base.noDrill==null&&!/\b(?:no[ -]drill(?:ing)?|without drilling)\b/.test(norm.query))return {...clarify('Can you drill or attach an anti-tip kit? Choose the mounting restriction.'),mode};
 if(/\b(?:textured|divided|louvered)\b/.test(norm.query)&&glassSurface==null)return {...clarify('Select the actual glass surface before comparing window perches.'),mode};
 const limit=rest.limit??12;if(!Number.isInteger(limit)||limit<1||limit>50)throw new RangeError('Invalid limit');
 const r=findV05({input:{...rest,query:norm.query,filters:base,limit:50},catalog,reviews,mode,includeWallAccessories});
 if(!r.category)return r;
 const byId=new Map(catalog.map(p=>[p.id,p]));const good=[],unc=[];let excluded=r.excludedCount??0;
 for(const x of [...r.results,...r.unconfirmed]){
  const p=byId.get(x.id),fit={failed:[...x.fit.failed],unknown:[...x.fit.unknown],passed:[...x.fit.passed]};
  if(p.category==='window'&&p.mountType==='suction'){
   if(['textured','divided','louvered'].includes(glassSurface))fit.failed.push('suction requires suitable uninterrupted glass');
   else if(glassSurface!=='smooth-undivided')fit.unknown.push('confirm smooth uninterrupted glass');
  }
  if(p.category==='wall'||p.anchorRequired===true){if(wallMountConfirmed!==true)fit.unknown.push('confirm mounting points and permission');}
  if(p.category==='trees'&&p.loadScope==='total'&&r.filters?.catWeightLb!=null)fit.unknown.push('individual platform weight capacity');
  if(p.category==='window'&&p.loadScope==='total'&&r.filters?.catCount>1)fit.unknown.push('individual resting surface and simultaneous occupancy');
  if(fit.failed.length){excluded++;continue;}
  fit.unknown=[...new Set(fit.unknown)];fit.status=fit.unknown.length?'unconfirmed':'candidate';
  const item={...x,fit,affiliateUrl:null,price:null};(fit.status==='candidate'?good:unc).push(item);
 }
 const rank=(a,b)=>b.score-a.score||a.id.localeCompare(b.id);good.sort(rank);unc.sort(rank);
 return {...r,filters:{...r.filters,...(glassSurface!=null?{glassSurface}:{}),...(wallMountConfirmed!=null?{wallMountConfirmed}:{})},results:good.slice(0,limit),unconfirmed:unc.slice(0,limit),candidateCount:good.length,unconfirmedCount:unc.length,excludedCount:excluded,status:good.length?'candidates':unc.length?'needs-verification':'no-match',affiliateEnabled:false};
}
// Compare only IDs actually returned by the selected search; cannot use raw research IDs as a public bypass.
export function compareVisibleV06(ids,result,catalog=[]){
 if(!Array.isArray(ids)||ids.length>4||new Set(ids).size!==ids.length)throw new RangeError('Choose up to four distinct visible products');
 const visible=new Map([...(result?.results??[]),...(result?.unconfirmed??[])].map(p=>[p.id,p]));
 if(ids.some(id=>!visible.has(id)))throw new RangeError('Product is not in the current result');
 const rows=compareV04(ids,catalog);const mapped=new Map(rows.map(x=>[x.id,x]));
 return ids.map(id=>({...mapped.get(id),fit:visible.get(id).fit,affiliateUrl:null,price:null}));
}
