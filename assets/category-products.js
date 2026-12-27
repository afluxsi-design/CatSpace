// Shared loader for the homepage and the existing category routes.
async function loadCategory(categoryId=null) {
 const container=document.getElementById('products');
 if(!container)return;
 const count=document.getElementById('catalog-count');
 try{
  const response=await fetch('/api/products',{headers:{Accept:'application/json'}});
  if(!response.ok)throw Error('Catalog unavailable');
  const data=await response.json();
  if(!Array.isArray(data.products))throw Error('Invalid catalog');
  const [cards,purchase]=await Promise.all([import('/assets/catalog-cards.mjs'),import('/assets/amazon-preview.mjs')]);
  const selected=cards.renderCatalog(container,data.products,{categoryId,limit:categoryId===null?6:Infinity,document,appendPurchase:purchase.appendPreviewAmazonLink});
  if(count){const n=categoryId===null?selected.total:selected.counts[categoryId]||0;count.textContent=n+' reviewed '+(n===1?'listing':'listings')+' available to explore.';}
  for(const el of document.querySelectorAll('[data-catalog-count]')){const n=selected.counts[el.dataset.catalogCount]||0;el.textContent=n?n+' reviewed '+(n===1?'product':'products'):'Buying guide';}
 }catch{
  container.textContent='The product catalog is temporarily unavailable. Browse the buying guides or try again later.';
  if(count)count.textContent='';
 }
}
