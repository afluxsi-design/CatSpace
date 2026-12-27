// Optional preflight for existing Finder, no network, no affiliate activation.
// Does not infer a glass surface or installation permission from text.
export function preflightV07(input={}) {
 const query=input.query??''; if(typeof query!=='string')throw new TypeError('Query must be text');
 const f=input.filters??{}; if(!f||typeof f!=='object'||Array.isArray(f))throw new TypeError('Invalid filters');
 const q=query.normalize('NFKC').toLowerCase();
 const clarify=reason=>({status:'clarify',reason,results:[],unconfirmed:[],affiliateEnabled:false});
 // Phrases containing negation or alternatives are ambiguous, not positive evidence.
 const claims=[['textured',/\b(?:textured|frosted|patterned)\s+(?:window|glass|pane)s?\b/],['divided',/\b(?:divided|multi[ -]pane)\s+(?:window|glass|pane)s?\b/],['louvered',/\blouvered\s+(?:window|glass|pane)s?\b/],['smooth-undivided',/\b(?:smooth|uninterrupted|undivided)\s+(?:window|glass|pane)s?\b/]].filter(([,re])=>re.test(q)).map(([v])=>v);
 if(claims.length>1)return clarify('Choose one actual glass surface before comparing.');
 if(claims.length===1){
  if(/\b(?:no|not|except|avoid|without|or)\b/.test(q))return clarify('Confirm the actual glass surface using the filter.');
  if(!f.glassSurface||f.glassSurface==='unknown')return clarify('Select the actual glass surface before comparing.');
  if(f.glassSurface!==claims[0])return clarify('The query and glass surface filter conflict. Confirm the actual surface.');
 }
 return null;
}
export function withPreflightV07(search){
 if(typeof search!=='function')throw new TypeError('Expected existing search function');
 return function(input={},...rest){const blocked=preflightV07(input);return blocked??search(input,...rest);};
}
