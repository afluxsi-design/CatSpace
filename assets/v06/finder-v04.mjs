// Independent supplement. No network, DOM, storage or dependencies.
const CATEGORIES=['trees','wall','window'];
const terms={trees:/\b(cat\s+trees?|cat\s+towers?|cat\s+condos?|scratching\s+towers?|climbing\s+towers?)\b/i,wall:/\b(cat\s+wall|wall[ -]mounted\s+cat|cat\s+shel(?:f|ves)|cat\s+bridges?|cat\s+climbing\s+wall)\b/i,window:/\b(window\s+(?:cat\s+)?(?:perch(?:es)?|hammock|bed|lounger)|kitty\s+sill|cat\s+window)\b/i};
const advice={trees:'Check usable platform size, access, full footprint and anti-tip instructions.',wall:'Verify wall construction, mounting points and every component rating; get permission before drilling.',window:'Verify uninterrupted smooth glass, clearance, attachment and product rating; inspect according to instructions.'};
const fields=['catWeightLb','catCount','floorWidthIn','floorDepthIn','maxHeightIn','glassWidthIn','glassHeightIn','clearWidthIn','budgetUsd','noDrill','mountType'];
const numeric=fields.slice(0,9);
const normalize=x=>String(x??'').normalize('NFKC').trim().toLowerCase();
export function parseQuery(input){
 const q=normalize(input); if(q.length>300) return {status:'clarify',categories:[],filters:{},reason:'Use a shorter search.'};
 if(!q) return {status:'empty',categories:[],filters:{}};
 const categories=CATEGORIES.filter(k=>terms[k].test(q));
 const f={};
 const weight=q.match(/\b(\d+(?:\.\d+)?)\s*(lb(?:s)?|pounds?|kg)\s*(?:cat|kitten|maine coon|ragdoll)\b/);
 if(weight) f.catWeightLb=Number(weight[1])*(weight[2]==='kg'?2.20462262185:1);
 const count=q.match(/\b(\d+|two|three|four|five|six)\s+(?:cats|kittens)\b/);
 if(count) f.catCount=/^\d+$/.test(count[1])?Number(count[1]):({two:2,three:3,four:4,five:5,six:6}[count[1]]);
 const budget=q.match(/\b(?:under|below|budget(?: of)?|up to)\s*(?:usd\s*|\$\s*)(\d+(?:\.\d+)?)(?![\d.])/);
 if(budget) f.budgetUsd=Number(budget[1]);
 if(/\b(?:no[ -]drill(?:ing)?|without drilling)\b/.test(q)) f.noDrill=true;
 // Dimension language must identify the surface, axes and inches explicitly.
 const glass=q.match(/\bglass\s+(\d+(?:\.\d+)?)\s*(?:x|×|by)\s*(\d+(?:\.\d+)?)\s*(?:in(?:ches)?\b|")/);
 if(glass){f.glassWidthIn=Number(glass[1]);f.glassHeightIn=Number(glass[2]);}
 const floor=q.match(/\bfloor\s+(\d+(?:\.\d+)?)\s*(?:x|×|by)\s*(\d+(?:\.\d+)?)\s*(?:in(?:ches)?\b|")/);
 if(floor){f.floorWidthIn=Number(floor[1]);f.floorDepthIn=Number(floor[2]);}
 // Avoid silently treating unsupported numeric constraints as free text.
 let leftover=q;for(const m of [weight,count,budget,glass,floor])if(m)leftover=leftover.replace(m[0],'');
 const ambiguous=/(?:^|\s)-\s*\d/.test(q)||/\d/.test(leftover)||/\b(?:under|below|budget|up to)\b/.test(leftover)||/[€£]/.test(q)||/\b(?:eur|cad|gbp|aud)\b/.test(q);
 return {status:categories.length===1&&!ambiguous?'ready':'clarify',categories,filters:f,reason:ambiguous?'Confirm numeric constraints using the filter fields.':categories.length!==1?'Choose one furniture category.':null};
}
export function validateFilters(f={}){
 if(!f||typeof f!=='object'||Array.isArray(f))throw new TypeError('Invalid filters');
 const o={};for(const [k,v] of Object.entries(f)){
 if(!fields.includes(k))throw new TypeError('Unknown filter '+k);
 if(v==null||v==='')continue;
 if(numeric.includes(k)&&(!Number.isFinite(v)||v<=0))throw new RangeError('Invalid '+k);
 if(k==='catCount'&&(!Number.isInteger(v)||v>100))throw new RangeError('Invalid cat count');
 if(k==='noDrill'&&typeof v!=='boolean')throw new TypeError('Invalid noDrill');
 if(k==='mountType'&&!['floor','wall','suction','sill'].includes(v))throw new TypeError('Invalid mount type');
 o[k]=v;
 }return o;
}
export function evaluate(product,f){
 const fail=[],unknown=[],passed=[];
 function check(key,value,limit,cmp){if(value==null)return;if(limit==null||!Number.isFinite(limit)||limit<=0){unknown.push(key);return;} (cmp(value,limit)?passed:fail).push(key);}
 const le=(a,b)=>a<=b,ge=(a,b)=>a>=b;
 if(f.catWeightLb!=null){
  if(product.loadScope==='total'){check('total holding weight',f.catWeightLb*(f.catCount??1),product.maxLoadLb,le);}
  else if(product.loadScope==='per cat')check('per-cat weight',f.catWeightLb,product.maxLoadLb,le);
  else unknown.push('weight limit');
 }
 if(f.catCount!=null&&f.catCount>1)check('maximum cat count',f.catCount,product.maxCats,le);
 if(product.category==='trees'){
  check('overall width',f.floorWidthIn,product.footprintWidthIn,ge);check('overall depth',f.floorDepthIn,product.footprintDepthIn,ge);check('height',f.maxHeightIn,product.heightIn,ge);
 }else if(f.floorWidthIn||f.floorDepthIn||f.maxHeightIn)unknown.push('floor/height constraint not applicable to this category');
 if(product.category==='window'){
  check('glass width',f.glassWidthIn,product.minGlassWidthIn,ge);check('glass height',f.glassHeightIn,product.minGlassHeightIn,ge);check('surrounding clearance',f.clearWidthIn,product.minClearWidthIn,ge);
  if(product.minClearWidthIn!=null&&f.glassWidthIn!=null&&f.clearWidthIn==null)unknown.push('surrounding clearance');
 }else if(f.glassWidthIn||f.glassHeightIn||f.clearWidthIn)unknown.push('window constraint not applicable to this category');
 if(f.noDrill===true){if(product.mountType==='wall'||product.anchorRequired===true)fail.push('no drilling');else if(product.mountType==='suction')passed.push('no drilling');else unknown.push('no drilling');}
 if(f.mountType){if(!product.mountType)unknown.push('mounting method');else(f.mountType===product.mountType?passed:fail).push('mounting method');}
 // No Amazon price source has been approved. Never infer price from manufacturer or stale data.
 if(f.budgetUsd!=null)unknown.push('USD budget (no approved current price)');
 return {status:fail.length?'excluded':unknown.length?'unconfirmed':'candidate',failed:fail,unknown,passed};
}
const words=x=>new Set(normalize(x).match(/[a-z0-9]+/g)||[]);
export function findV04({query='',category=null,filters={},limit=12}={},catalog=[]){
 if(!Array.isArray(catalog))throw new TypeError('Invalid catalog');
 if(!Number.isInteger(limit)||limit<1||limit>50)throw new RangeError('Invalid limit');
 if(category!=null&&!CATEGORIES.includes(category))throw new TypeError('Invalid category');
 const explicit=validateFilters(filters),parsed=parseQuery(query);
 if(parsed.reason==='Confirm numeric constraints using the filter fields.')return {status:'clarify',reason:parsed.reason,results:[],unconfirmed:[],excludedCount:0};
 const cat=category??(parsed.categories.length===1?parsed.categories[0]:null);
 if(!cat||(!category&&parsed.status!=='ready'))return {status:parsed.status==='empty'?'empty':'clarify',reason:parsed.reason,results:[],unconfirmed:[],excludedCount:0};
 if(parsed.status==='clarify'&&parsed.reason==='Use a shorter search.')return {status:'clarify',reason:parsed.reason,results:[],unconfirmed:[],excludedCount:0};
 if(category&&parsed.categories.length&&(!parsed.categories.includes(category)||parsed.categories.length>1))return {status:'clarify',reason:'Category and query conflict.',results:[],unconfirmed:[],excludedCount:0};
 for(const k of Object.keys(explicit))if(parsed.filters[k]!=null&&Math.abs(Number(explicit[k])-Number(parsed.filters[k]))>0.00001)return {status:'clarify',reason:'Query and filters conflict: '+k,results:[],unconfirmed:[],excludedCount:0};
 const f=validateFilters({...parsed.filters,...explicit});const tokens=words(query);const seen=new Set();let excludedCount=0;const ranked=[];
 for(const p of catalog){if(!p||p.category!==cat||p.status!=='verified'||!p.verifiedOn||typeof p.id!=='string'||seen.has(p.id))continue;
 let u;try{u=new URL(p.sourceUrl)}catch{continue}if(u.protocol!=='https:'||u.username||u.password)continue;seen.add(p.id);
 const ev=evaluate(p,f);if(ev.status==='excluded'){excludedCount++;continue;}
 const tags=words([p.name,...(Array.isArray(p.tags)?p.tags:[])].join(' '));const score=[...tokens].filter(t=>tags.has(t)).length;
 ranked.push({id:p.id,name:p.name,category:p.category,sourceUrl:u.href,notes:p.notes,manufacturerLoadNote:p.manufacturerLoadNote??null,score,fit:ev,price:null,affiliateUrl:null,verifiedOn:p.verifiedOn});
 }
 ranked.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));const all=ranked.filter(x=>x.fit.status==='candidate'),unc=ranked.filter(x=>x.fit.status==='unconfirmed');
 return {status:all.length?'candidates':unc.length?'needs-verification':'no-match',category:cat,filters:f,guidance:advice[cat],results:all.slice(0,limit),unconfirmed:unc.slice(0,limit),candidateCount:all.length,unconfirmedCount:unc.length,excludedCount,disclaimer:'Documented candidates only; not a safety or installation approval, stock or price confirmation.'};
}
export function compareV04(ids,catalog=[]){if(!Array.isArray(ids)||ids.length>4)throw new RangeError('Compare up to four items');const set=new Set(ids);return catalog.filter(p=>p.status==='verified'&&set.has(p.id)).map(p=>({id:p.id,name:p.name,category:p.category,manufacturerLoadLb:p.maxLoadLb??null,loadScope:p.loadScope??null,baseWidthIn:p.baseWidthIn??null,baseDepthIn:p.baseDepthIn??null,overallWidthIn:p.footprintWidthIn??null,overallDepthIn:p.footprintDepthIn??null,heightIn:p.heightIn??null,minGlassWidthIn:p.minGlassWidthIn??null,minGlassHeightIn:p.minGlassHeightIn??null,notes:p.notes,sourceUrl:p.sourceUrl,price:null}));}
