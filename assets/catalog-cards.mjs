import {catalogCompareHref} from './v06/comparison-entry.mjs';
// Public cards render only the approved API feed. Never construct retailer links here.
const catalogCategories=Object.freeze({"CAT-TREE":{"name":"Large cat trees","path":"/large-cat-trees/","kind":"tree"},"CAT-WALL":{"name":"Cat wall furniture","path":"/cat-wall-furniture/","kind":"wall"},"CAT-WINDOW":{"name":"Window perches","path":"/window-perches/","kind":"window"}});
export function catalogSelection(rows,categoryId=null,limit=Infinity){
 const seen=new Set();
 const items=(Array.isArray(rows)?rows:[]).filter(p=>p&&Object.hasOwn(catalogCategories,p.category_id)&&typeof p.product_id==='string'&&p.product_id.length&&!seen.has(p.product_id)&&seen.add(p.product_id));
 const counts=Object.fromEntries(Object.keys(catalogCategories).map(c=>[c,items.filter(p=>p.category_id===c).length]));
 if(categoryId!==null)return {total:items.length,counts,products:items.filter(p=>p.category_id===categoryId).slice(0,limit)};
 // Round-robin: the homepage never hides a populated category merely due to sort order.
 const groups=Object.keys(catalogCategories).map(c=>items.filter(p=>p.category_id===c)),ordered=[];
 for(let i=0;i<Math.max(...groups.map(g=>g.length));i++)for(const g of groups)if(g[i])ordered.push(g[i]);
 return {total:items.length,counts,products:ordered.slice(0,limit)};
}

export function catalogFacts(p){
 const s=p.specifications&&typeof p.specifications==='object'?p.specifications:{},out=[];
 const positive=v=>typeof v==='number'&&Number.isFinite(v)&&v>0;
 const dimension=(a,b,label)=>{if(positive(s[a])&&positive(s[b]))out.push(label+' '+s[a]+' × '+s[b]+' in');};
 if(positive(s.maxLoadLb)&&['total','per cat'].includes(s.loadScope))out.push(s.maxLoadLb+' lb '+(s.loadScope==='per cat'?'per cat':'total stated load'));
 else out.push('Load limit: confirm');
 if(positive(s.heightIn))out.push('Height '+s.heightIn+' in');
 dimension('bedWidthIn','bedDepthIn','Bed');
 dimension('baseWidthIn','baseDepthIn','Base');
 dimension('footprintWidthIn','footprintDepthIn','Footprint');
 if(positive(s.studSpacingIn))out.push(s.studSpacingIn+' in stud spacing');
 if(positive(s.minSillSlotDepthIn))out.push('Sill slot ≥ '+s.minSillSlotDepthIn+' in');
 if(positive(s.maxSillDepthIn))out.push('Sill depth ≤ '+s.maxSillDepthIn+' in');
 const mount={suction:'Suction mount',sill:'Windowsill supported',wall:'Wall mounted',floor:'Floor standing'};
 if(Object.hasOwn(mount,s.mountType))out.push(mount[s.mountType]);
 if(s.anchorRequired===true)out.push('Anti-tip attachment required');
 return out;
}

export function renderCatalog(container,rows,{categoryId=null,limit=Infinity,document:doc,appendPurchase=()=>false}={}){
 const make=(tag,value,cls)=>{const el=doc.createElement(tag);if(value!==undefined)el.textContent=value;if(cls)el.className=cls;return el;};
 const link=(label,href,cls)=>{const a=make('a',label,cls);a.href=href;return a;};
 const selection=catalogSelection(rows,categoryId,limit);
 container.replaceChildren();
 if(!selection.products.length){
  const card=make('article',undefined,'product-placeholder catalog-empty');
  card.append(make('h3','Reviewed products are being added'),make('p','This category does not yet have a reviewed listing. Explore buying advice or browse the other available furniture options.'),link('Browse the catalog','/find/?run=1','button'),link('Read buying guides','/buying-guides/','text-link'));
  container.append(card);return selection;
 }
 for(const p of selection.products){
  const meta=catalogCategories[p.category_id],card=make('article',undefined,'product-placeholder catalog-card');
  card.append(make('span',meta.name,'catalog-kicker'),make('h3',p.name||'Cat furniture'),make('p',[p.brand,p.variant].filter(Boolean).join(' · '),'catalog-variant'));
  const facts=make('div',undefined,'catalog-facts');
  for(const fact of catalogFacts(p))facts.append(make('span',fact));
  card.append(facts,make('p',p.short_description||p.editorial_summary||'Check the current listing and manufacturer instructions.','catalog-description'));
  const actions=make('div',undefined,'catalog-actions');
  const hasPurchase=appendPurchase(actions,p);
  if(!hasPurchase)actions.append(make('p','Amazon link not available for this listing.','catalog-link-status'));
  actions.append(link('Compare in Finder',catalogCompareHref(p),'catalog-compare-link'));card.append(actions);
  const details=make('details',undefined,'catalog-references');
  details.append(make('summary','Fit notes & technical source'));
  if(p.editorial_summary&&p.editorial_summary!==p.short_description)details.append(make('p',p.editorial_summary));
  details.append(make('p','Confirm the exact variant and installation requirements. A reviewed listing is not a safety certification.'));
  if(p.manufacturer_url&&p.verified_at){
   try{const u=new URL(p.manufacturer_url);if(u.protocol==='https:'&&!u.username&&!u.password){const a=link('Manufacturer documentation (not an affiliate link)',u.href,'text-link');a.target='_blank';a.rel='noopener noreferrer';details.append(a);}}catch{}
  }
  card.append(details);container.append(card);
 }
 return selection;
}
