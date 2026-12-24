const groups = {trees: /cat tree|cat tower|cat condo|scratching tower|climbing tower/i, wall: /wall|shelves|shelf|bridge|vertical furniture/i, window: /window|suction|sill/i};
const advice = {trees:'Check footprint, platform dimensions, stated load limits and anchoring instructions.',wall:'Check wall construction, mounting hardware and manufacturer installation instructions.',window:'Check window compatibility, attachment method and stated load limit.'};
export function search(query, products=[]) {
 const q=String(query??'').trim().toLowerCase();
 if(!q) return {categories:[],results:[],guidance:[],status:'empty'};
 const categories=Object.keys(groups).filter(k=>groups[k].test(q));
 if(!categories.length) return {categories:[],results:[],guidance:[],status:'clarify'};
 const tokens=q.match(/[a-z0-9]+/g)||[];
 const results=products.filter(p=>p.status==='verified' && p.sourceUrl && p.verifiedOn && categories.includes(p.category)).map(p=>({product:p,score:tokens.filter(t=>[p.name,...(p.tags||[])].join(' ').toLowerCase().split(/[^a-z0-9]+/).includes(t)).length})).sort((a,b)=>b.score-a.score||a.product.id.localeCompare(b.product.id));
 return {categories,results,guidance:categories.map(k=>advice[k]),status:results.length?'matches':'guidance-only'};
}

// Explicit filters are conservative: unknown specifications are not a match.
export function find(query, products=[], filters={}) {
 const base=search(query,products);
 const {catWeightLb,glassWidthIn,catCount=1}=filters;
 if(!Number.isInteger(catCount)||catCount<1||[catWeightLb,glassWidthIn].some(v=>v!=null&&(!Number.isFinite(v)||v<=0))) throw new RangeError('Invalid measurements');
 const results=base.results.filter(({product:p})=>{
 if(catWeightLb!=null && (p.maxLoadLb==null || (p.loadScope==='per cat'?catWeightLb:catWeightLb*catCount)>p.maxLoadLb)) return false;
 if(glassWidthIn!=null && p.category==='window' && (p.minGlassWidthIn==null||p.minGlassWidthIn>glassWidthIn)) return false;
 return true;
 });
 return {...base,results,status:results.length?'matches':base.results.length?'no-filter-match':base.status};
}
