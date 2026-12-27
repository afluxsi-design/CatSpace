// Local search only: no network, cookies or collection of visitor queries.
export function normalizeGuide(value){return String(value??"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/['’]/g,"").replace(/[^a-z0-9]+/g," ").trim();}

export function matchesGuide(query,text){const q=normalizeGuide(query),tokens=q.split(/\s+/).filter(t=>t&&!["my","a","an","the","is","for","to","i","of","and","does","do"].includes(t));const hay=normalizeGuide(text);return tokens.every(t=>hay.includes(t));}

export function attachGuideSearch(doc){
 const panel=doc.getElementById("solution-search"),input=doc.getElementById("solution-query"),count=doc.getElementById("solution-result-count"),empty=doc.getElementById("solution-empty");
 if(!panel||!input||!count||!empty)return;
 const groups=[...doc.querySelectorAll("[data-solution-group]")],cards=groups.flatMap(g=>[...g.querySelectorAll("[data-solution-card]")]);
 function filter(){let n=0;for(const card of cards){card.hidden=!matchesGuide(input.value,card.textContent+" "+(card.dataset.keywords||""));if(!card.hidden)n++;}for(const group of groups)group.hidden=![...group.querySelectorAll("[data-solution-card]")].some(c=>!c.hidden);empty.hidden=n!==0;count.textContent=n+" "+(n===1?"solution":"solutions")+" to explore.";}
 panel.hidden=false;input.addEventListener("input",filter);filter();
}
if(typeof document!=='undefined')attachGuideSearch(document);
