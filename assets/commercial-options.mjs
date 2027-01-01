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
 const paid=doc.location?.origin==='https://catspacefinder.com'&&p.amazon_affiliate===true&&/^https:\/\/www\.amazon\.com\/dp\/[A-Z0-9]{10}\?tag=[a-z0-9-]+-20$/.test(p.amazon_url);
 const destination=paid?p.amazon_url:p.amazon_preview_url;
 if(p.technical_status!=='unverified'||typeof p.name!=='string'||typeof p.description!=='string'||(!paid&&!/^https:\/\/www\.amazon\.com\/dp\/[A-Z0-9]{10}$/.test(destination)))continue;
 const card=doc.createElement('article');card.className='product-placeholder catalog-card';
 const title=doc.createElement('h3');title.textContent=p.name;
 const note=doc.createElement('p');note.textContent=p.description;
 const link=doc.createElement('a');link.className='button';link.href=destination;link.textContent=paid?'View on Amazon (paid link)':'View on Amazon (non-affiliate)';link.rel=paid?'sponsored noopener noreferrer':'noopener noreferrer';link.target='_blank';
 card.append(title,note,link);if(paid){const disclosure=doc.createElement('p');disclosure.textContent='As an Amazon Associate I earn from qualifying purchases.';card.append(disclosure);}cards.push(card);
 }
 if(cards.length){container.replaceChildren(...cards);container.parentElement.hidden=false;}
 }catch{/* Leave section hidden when unavailable. */}
}
if(typeof document!=='undefined'){const el=document.getElementById('commercial-options');if(el)loadCommercialOptions(el,el.dataset.category);}
