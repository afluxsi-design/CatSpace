import {find} from './search.mjs';
export function recommend(query, catalog, filters={}) {
 const {budgetUsd, ...measurements}=filters;
 if(budgetUsd!=null && (!Number.isFinite(budgetUsd)||budgetUsd<=0)) throw new RangeError('Invalid budget');
 const r=find(query,catalog,measurements);
 return {...r, budgetStatus:budgetUsd==null?'not-requested':'unverified',results:r.results.map(({product,score})=>({id:product.id,name:product.name,sourceUrl:product.sourceUrl,score,price:null,budgetMatch:null,affiliateUrl:null,notes:product.notes}))};
}
export function conversionEvent(type,id){if(!['result_view','merchant_click'].includes(type)||typeof id!=='string'||!/^[a-z0-9-]{1,64}$/.test(id))return null;return {type,productId:id};}
export function affiliateLink(){return null;}
