// A card may request an initial comparison selection, never override fit checks.
const categories=new Set(['CAT-TREE','CAT-WALL','CAT-WINDOW']);
const validId=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{3,60}$/.test(id);
export function catalogCompareHref(product){
 if(!categories.has(product?.category_id))return '/find/?run=1';
 const p=new URLSearchParams({category:product.category_id,run:'1'});
 if(validId(product.product_id))p.set('compare',product.product_id);
 return '/find/?'+p.toString();
}
export function initialVisibleSelection(id,result){
 if(!validId(id)||!result||!['candidates','needs-verification'].includes(result.status))return null;
 if(!Array.isArray(result.results)||!Array.isArray(result.unconfirmed)||!Array.isArray(result.catalog))return null;
 const visible=[...result.results,...result.unconfirmed].filter(x=>x?.id===id);
 const approved=result.catalog.filter(p=>p?.id===id);
 if(visible.length!==1||approved.length!==1||!['candidate','unconfirmed'].includes(visible[0].fit?.status))return null;
 return id;
}
