import {searchApproved,compareApproved,comparisonFields} from './approved-catalog.mjs';
import {appendPreviewAmazonLink} from '../amazon-preview.mjs';
import {renderGuideSuggestions} from '../guide-search.mjs';
import {initialVisibleSelection} from './comparison-entry.mjs';
const $=id=>document.getElementById(id);
const create=(tag,text,cls)=>{const el=document.createElement(tag);if(text!=null)el.textContent=text;if(cls)el.className=cls;return el;};
const names={'CAT-TREE':'Large Cat Trees','CAT-WALL':'Cat Wall Furniture','CAT-WINDOW':'Window Perches'};
const paths={trees:'/large-cat-trees/',wall:'/cat-wall-furniture/',window:'/window-perches/'};
let products=[],loaded=false,loadError=false,current=null,selected=new Set();
$('year').textContent=new Date().getFullYear();
function message(text){$('query-guidance').textContent=text;}
function updateCompare(){
 const panel=$('compare-results');panel.replaceChildren();$('compare-count').textContent=selected.size+' of 4 selected';$('compare-clear').disabled=!selected.size;
 if(!current||!selected.size){panel.append(create('p','Select two to four products from your results to compare.','helper'));return;}
 const rows=compareApproved([...selected],current);
 const table=create('table',null,'compare-table'),head=create('thead'),tr=create('tr');
 tr.append(create('th','Specification'));for(const row of rows)tr.append(create('th',row.name));head.append(tr);table.append(head);
 const body=create('tbody');const fields=comparisonFields(rows);
 for(const {label,values} of fields){const line=create('tr');const th=create('th',label);th.scope='row';line.append(th);for(const value of values)line.append(create('td',value));body.append(line);}table.append(body);
 const shopRow=create('tr');const shopLabel=create('th','Shop on Amazon');shopLabel.scope='row';shopRow.append(shopLabel);
 for(const row of rows){const cell=create('td');const product=current.catalog.find(p=>p.id===row.id)?.row;if(!product||!appendPreviewAmazonLink(cell,product))cell.append(create('span','No Amazon link available'));shopRow.append(cell);}body.append(shopRow);
 panel.append(table);
}
function card(item,p){
 const el=create('article',null,'product-card');el.append(create('span',names[p.row.category_id],'product-category'),create('h3',p.name),create('p',p.row.variant||p.row.brand||'','product-brand'));
 const facts=create('div',null,'product-facts');
 if(p.manufacturerSource&&p.verifiedOn){
  if(p.maxLoadLb!=null)facts.append(create('span',p.maxLoadLb+' lb'+(p.loadScope==='per cat'?' per cat':p.loadScope==='total'?' total':' (scope unknown)')));
  if(p.bedWidthIn!=null&&p.bedDepthIn!=null)facts.append(create('span','Bed '+p.bedWidthIn+' × '+p.bedDepthIn+' in'));
  const mount=({suction:'Suction cups',sill:'Windowsill-supported',wall:'Wall-mounted',floor:'Floor-standing'})[p.mountType];
  if(mount)facts.append(create('span',mount));
 }
 if(facts.childNodes.length)el.append(facts);
 el.append(create('p',p.row.short_description||p.notes,'product-description'));
 el.append(create('p',item.fit.status==='candidate'?(item.fit.passed.length?'Entered checks documented — confirm installation before purchase.':'Browse listing — verify compatibility before purchase.'):'Compatibility still to confirm','product-category'));
 appendPreviewAmazonLink(el,p.row);
 const detail=create('details');detail.append(create('summary','Fit checks and technical information'));
 if(item.fit.passed.length)detail.append(create('p','Documented checks: '+item.fit.passed.join('; '),'product-description'));
 if(item.fit.unknown.length){detail.append(create('p','Still to check: '+item.fit.unknown.join('; '),'product-description'));detail.open=true;}
 if(p.notes&&p.notes!==p.row.short_description)detail.append(create('p',p.notes,'product-description'));
 if(p.manufacturerSource){const source=create('a','Open manufacturer documentation (not an affiliate link)','product-link');source.href=p.manufacturerSource;source.target='_blank';source.rel='noopener noreferrer';detail.append(source);}
 el.append(detail);
 const label=create('label',null,'compare-choice'),check=create('input');check.type='checkbox';check.dataset.productId=p.id;check.checked=selected.has(p.id);label.append(check,document.createTextNode(' Compare this product'));el.append(label);
 check.addEventListener('change',()=>{if(check.checked&&selected.size===4){check.checked=false;message('Choose up to four products to compare.');return;}if(check.checked)selected.add(p.id);else selected.delete(p.id);updateCompare();});return el;
}
function showEmpty(title,text,category){const el=create('div',null,'empty-state');el.style.gridColumn='1 / -1';el.append(create('h3',title),create('p',text));if(paths[category]){const a=create('a','Read the selection guide →','product-link');a.href=paths[category];el.append(a);}$('result-grid').append(el);}
function readFilters(){const f={};for(const el of document.querySelectorAll('[data-filter]')){if(!el.value)continue;const k=el.dataset.filter;if(el.type==='number'){if(!el.checkValidity()||!Number.isFinite(el.valueAsNumber)||el.valueAsNumber<=0)throw new Error('Enter positive measurements and a whole number of cats.');f[k]=el.valueAsNumber;}else if(el.value==='true'||el.value==='false')f[k]=el.value==='true';else f[k]=el.value;}return f;}
function search(requestedId=null){
 if(!loaded)return;selected.clear();current=null;updateCompare();$('comparison').hidden=true;$('result-grid').replaceChildren();$('results').hidden=false;$('results-count').textContent='';
 renderGuideSuggestions($('related-solutions'),$('needs').value,document);
 $('results').scrollIntoView({behavior:'smooth',block:'start'});
 if(loadError){message('The catalog could not be loaded.');showEmpty('Catalog temporarily unavailable','Reload the page to try again.');return;}
 const category=$('category').value,mount=$('mounting').value,byMount={wall:'CAT-WALL',window:'CAT-WINDOW',floor:'CAT-TREE'}[mount];
 if(category!=='all'&&byMount&&category!==byMount){message('Furniture type and preferred location conflict.');showEmpty('Check your selections','Choose a matching furniture type and location.');return;}
 try{current=searchApproved({query:$('needs').value,category:category==='all'?(byMount||null):category,filters:readFilters(),catSize:$('cat-size').value,space:$('space').value},products,location.origin);}catch(e){message(e instanceof RangeError?'Check your numeric filter values.':e.message||'Check your filters.');showEmpty('Check your search','No recommendation was made.');return;}
 message(current.reason||current.guidance||'Compare the documented listings and confirm installation requirements.');
 if(current.status==='clarify'){$('basic-filters').open=true;showEmpty('A little more detail is needed',current.reason||'Choose a furniture category.');return;}
 const byId=new Map(current.catalog.map(p=>[p.id,p]));const items=[...current.results,...current.unconfirmed];
 if(!items.length){showEmpty('No verified match yet','No approved listing matches the requested checks. Try broader requirements or read the selection guide.',current.category);$('results-count').textContent='0 listings';}
 else{const initialId=initialVisibleSelection(requestedId,current);if(initialId)selected.add(initialId);for(const item of items)$('result-grid').append(card(item,byId.get(item.id)));$('results-count').textContent=items.length+' listing'+(items.length===1?'':'s')+' · '+current.unconfirmed.length+' to confirm';$('comparison').hidden=false;if(initialId){updateCompare();message('Listing selected for comparison. Choose another visible listing if available. Confirm unresolved fit and installation requirements.');}else if(typeof requestedId==='string'&&requestedId){message('The requested listing is not available in these results. Compare only the visible listings.');}}
}
$('search-button').addEventListener('click',search);
$('needs').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();search();}});
function selectCategory(value){$('category').value=value;document.querySelectorAll('.category').forEach(el=>{const active=el.dataset.category===value;el.classList.toggle('selected',active);el.setAttribute('aria-pressed',String(active));});}
$('category').addEventListener('change',()=>selectCategory($('category').value));
document.querySelectorAll('.category').forEach(el=>el.addEventListener('click',()=>{if(loaded){selectCategory(el.dataset.category);search();}}));
$('compare-clear').addEventListener('click',()=>{selected.clear();document.querySelectorAll('.compare-choice input').forEach(el=>el.checked=false);updateCompare();});
async function load(){try{const r=await fetch('/api/products',{headers:{Accept:'application/json'}});if(!r.ok)throw new Error();const data=await r.json();if(!Array.isArray(data.products))throw new Error();products=data.products;message(data.specificationsAvailable===false?'Catalog loaded. Verified measurements may be unavailable.':'Catalog loaded. Enter a query or choose a category.');}catch{loadError=true;message('Catalog unavailable. Reload the page to retry.');}finally{loaded=true;$('search-button').disabled=false;}}
// Guides can prefill the search. Catalog cards may request a visible initial selection.
const incoming = new URLSearchParams(location.search);
const incomingCategory = incoming.get('category');
if (Object.hasOwn(names, incomingCategory || '')) selectCategory(incomingCategory);
const incomingQuery = incoming.get('q');
if (incomingQuery) $('needs').value = incomingQuery.trim().slice(0, 300);
load().then(()=>{if(incoming.get('run')==='1')search(incoming.get('compare'));});
