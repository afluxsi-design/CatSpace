// Separate shopping discovery from verified recommendations. Never pass these options to Finder.
const endpoints={'CAT-WALL':'/api/commercial-wall-options','CAT-WINDOW':'/api/commercial-window-options'};
export async function loadCommercialOptions(container,category,fetcher=fetch,doc=document){
 if(!container||!Object.hasOwn(endpoints,category))return;
 try{
 const response=await fetcher(endpoints[category],{cache:'no-store'});
 if(!response.ok)return;
 const data=await response.json();
 const cards=[];
 for(const p of Array.isArray(data.options)?data.options:[]){
 if(p.technical_status!=='unverified'||typeof p.name!=='string'||typeof p.description!=='string'||!/^https:\/\/www\.amazon\.com\/dp\/[A-Z0-9]{10}$/.test(p.amazon_preview_url))continue;
 const card=doc.createElement('article');card.className='product-placeholder catalog-card';
 const title=doc.createElement('h3');title.textContent=p.name;
 const note=doc.createElement('p');note.textContent=p.description;
 const link=doc.createElement('a');link.className='button';link.href=p.amazon_preview_url;link.textContent='View on Amazon (non-affiliate)';link.rel='noopener noreferrer';link.target='_blank';
 card.append(title,note,link);cards.push(card);
 }
 if(cards.length){container.replaceChildren(...cards);container.parentElement.hidden=false;}
 }catch{/* Leave section hidden when unavailable. */}
}
if(typeof document!=='undefined'){const el=document.getElementById('commercial-options');if(el)loadCommercialOptions(el,el.dataset.category);}
