// Local search only: no network, cookies or collection of visitor queries.
export function normalizeGuide(value){return String(value??"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/['’]/g,"").replace(/[^a-z0-9]+/g," ").trim();}

export function matchesGuide(query,text){const q=normalizeGuide(query).replace(/\b(?:aparment|appartment|apartmant|apartement)\b/g,"apartment"),tokens=q.split(/\s+/).filter(t=>t&&!["my","a","an","the","is","for","to","i","of","and","does","do"].includes(t));const hay=normalizeGuide(text);return tokens.every(t=>hay.includes(t));}

export function attachGuideSearch(doc){
 const panel=doc.getElementById("solution-search"),input=doc.getElementById("solution-query"),count=doc.getElementById("solution-result-count"),empty=doc.getElementById("solution-empty");
 if(!panel||!input||!count||!empty)return;
 const groups=[...doc.querySelectorAll("[data-solution-group]")],cards=groups.flatMap(g=>[...g.querySelectorAll("[data-solution-card]")]);
 function filter(){let n=0;for(const card of cards){card.hidden=!matchesGuide(input.value,card.textContent+" "+(card.dataset.keywords||""));if(!card.hidden)n++;}for(const group of groups)group.hidden=![...group.querySelectorAll("[data-solution-card]")].some(c=>!c.hidden);empty.hidden=n!==0;count.textContent=n+" "+(n===1?"solution":"solutions")+" to explore.";}
 panel.hidden=false;input.addEventListener("input",filter);filter();
 panel.addEventListener("submit",event=>{event.preventDefault();filter();const results=doc.getElementById("solution-results"),title=doc.getElementById("solution-results-title");if(title){title.hidden=false;title.textContent=input.value.trim()?"Search results — "+count.textContent:"All solutions";}if(results){results.focus({preventScroll:true});results.scrollIntoView({block:"start",behavior:"auto"});}});
 for(const jump of doc.querySelectorAll(".solution-jumps a"))jump.addEventListener("click",()=>{if(input.value){input.value="";filter();}const title=doc.getElementById("solution-results-title");if(title)title.hidden=true;});
}
if(typeof document!=='undefined')attachGuideSearch(document);

// Existing solution routes, used by the furniture Finder. Independent from product compatibility.
const routes=[["cat-scratching-couch","Redirect scratching","Match the texture, position and direction of scratching.",["scratch","scratches","scratching","couch","sofa","curtains","furniture scratching"]],["indoor-cat-enrichment","Indoor activity and enrichment","Create places to observe, explore, play and rest.",["bored","boring","boredom","enrichment","entertain","activity","play indoors"]],["cat-furniture-for-senior-cats","Accessible resting places","Compare access and resting space; seek veterinary advice for new movement problems.",["senior","older","elderly","arthritis","mobility","struggles to jump","difficulty jumping","cant jump"]],["cat-wont-use-cat-tree","Help your cat explore a new tree","Check placement, access and preferences before replacing furniture.",["wont use","wont climb","doesnt use","not using","ignores","afraid of","unused"]],["cat-tree-keeps-wobbling","Unstable cat tree","Check the assembly, base and required anti-tip attachment.",["wobble","wobbles","wobbling","unstable","shaking","shaky","tipping"]],["cat-window-perch-keeps-falling","Window perch keeps falling","Review the mounting surface and attachment instructions.",["perch keeps falling","hammock keeps falling","suction cups not sticking","perch falling","window perch falls","suction cups fall"]],["cat-wall-shelves-stud-spacing","16-inch or 24-inch studs","Check mounting points before choosing wall furniture.",["stud","studs","stud spacing","drywall","16 inch","24 inch"]],["cat-wall-furniture-renters","Furniture for renters","Compare mounting restrictions and possible alternatives.",["rent","renter","renters","rental","landlord","no drilling","no drill","without drilling"]],["cat-tree-small-apartment","Furniture for limited floor space","Check overall footprint, access and ceiling clearance.",["small apartment","small room","limited space","limited floor space","compact","space saving"]],["cat-tree-for-maine-coons","Furniture for large cats","Compare resting dimensions and documented load scope.",["maine coon","large cat","big cat","heavy cat","large cats","heavy cats"]],["cat-tree-for-two-cats","Furniture for more than one cat","Compare shared space and separate resting areas.",["two cats","2 cats","multiple cats","multi cat","more than one cat","three cats"]],["window-perches-for-heavy-cats","Window perches for heavier cats","Understand the scope of the stated capacity.",["heavy cat","heavy cats","weight limit","large cat","large cats"],"window"],["window-perches-for-small-windows","Furniture for small windows","Measure glass, sill and available clearance.",["small window","narrow window","small windows","narrow glass","blinds"]],["cat-window-perches","Window resting options","Compare mounting styles and space requirements.",["window perch","window hammock","window bed","windowsill","window sill","suction cup"]],["cat-wall-bridges-and-shelves","Plan a wall climbing route","Review landing areas, exits and installation.",["wall shelves","wall furniture","cat bridge","climbing route","wall mounted"]]];
export function suggestGuides(query,limit=3){
 const q=normalizeGuide(String(query??"").slice(0,300)).replace(/\b(?:aparment|appartment|apartmant|apartement)\b/g,"apartment");if(!q)return [];
 const phrase=p=>(" "+q+" ").includes(" "+p+" ");
 const windowContext=/\b(window|windows|windowsill|glass|suction)\b/.test(q);
 return routes.map(([slug,title,description,terms,requires],index)=>{
  if(requires==="window"&&!windowContext)return null;
  const matched=terms.filter(phrase);
  if(!matched.length)return null;
  const score=Math.max(...matched.map(p=>p.split(" ").length*10+p.length))+matched.length+(requires?8:0);
  return {href:"/buying-guides/"+slug+"/",title,description,score,index};
 }).filter(Boolean).sort((a,b)=>b.score-a.score||a.index-b.index).slice(0,Math.min(4,Math.max(0,limit))).map(({href,title,description})=>({href,title,description}));
}
export function renderGuideSuggestions(container,query,doc){
 const guides=suggestGuides(query);container.replaceChildren();
 const make=(tag,label)=>{const el=doc.createElement(tag);el.textContent=label;return el;};
 const title=make("h3",guides.length?"Helpful solutions for your search":"Explore solutions by need");
 container.append(title);
 if(guides.length){
  const list=doc.createElement("ul");
  for(const guide of guides){const li=doc.createElement("li"),a=make("a",guide.title);a.href=guide.href;li.append(a,make("p",guide.description));list.append(li);}
  container.append(list);
 }else container.append(make("p","Our guides can help you decide what to measure, how to address a need, or whether different furniture is appropriate."));
 const browse=make("a","Browse all solutions and guides →");browse.href="/buying-guides/";browse.className="guide-browse";container.append(browse);container.hidden=false;
 return guides.length;
}
