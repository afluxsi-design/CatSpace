// Offline, read-only reconciliation. No API calls, no writes, no affiliate activation.
import {gateCatalogV08,reconcileV08} from './catalog-gate-v08.mjs';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
export const SPEC_KEYS=['maxLoadLb','maxCats','footprintWidthIn','footprintDepthIn','heightIn','minGlassWidthIn','minGlassHeightIn','minClearWidthIn','baseWidthIn','baseDepthIn','wallWidthIn','wallHeightIn','wallProjectionIn','studSpacingIn','studCount','requiredProjectionIn','bedWidthIn','bedDepthIn','foldClearanceIn','minSillSlotDepthIn','maxSillDepthIn','loadScope','mountType','anchorRequired'];
export function normalizeEvidence(records){
 if(!Array.isArray(records))throw new TypeError('Evidence must be an array');
 const ids=new Set();return records.map(e=>{
  if(typeof e?.researchId!=='string'||!e.researchId.trim()||ids.has(e.researchId)||typeof e.manufacturerSource!=='string')throw new Error('Invalid or repeated research ID');
  ids.add(e.researchId);
  const src=e.comparableSpecs??e.facts??{};
  return {...e,comparableSpecs:Object.fromEntries(SPEC_KEYS.filter(k=>Object.hasOwn(src,k)&&src[k]!=null).map(k=>[k,src[k]]))};
 });
}
export function releaseAudit({payload,evidence=[],mappings=[],manufacturerHosts=[],today}={}){
 const records=normalizeEvidence(evidence);
 today=today??new Date().toISOString().slice(0,10);
 const gated=gateCatalogV08(payload,{manufacturerHosts,today});
 const base={catalogStatus:gated.status,issues:gated.issues,publishedCount:gated.products.length,researchCount:records.length,affiliateEnabled:false,releaseAuthorized:false};
 if(gated.status==='blocked')return {...base,reconciliation:[],decision:'blocked-feed'};
 if(!Array.isArray(mappings))throw new TypeError('Mappings must be an array');
 const counts=new Map();for(const m of mappings)counts.set(m?.productId,(counts.get(m?.productId)??0)+1);
 const filtered=mappings.filter(m=>counts.get(m?.productId)===1&&typeof m?.reviewedOn==='string'&&(!today||m.reviewedOn.slice(0,10)<=today.slice(0,10)));
 const matches=reconcileV08(records,gated.products,filtered);
 const reconciliation=matches.map((r,i)=>{
  const e=records[i], fields=Object.keys(e.comparableSpecs).length;
  const collision=mappings.some(m=>m?.researchId===e.researchId&&counts.get(m?.productId)>1);
  const status=collision?'mapping-collision':r.status==='documented-match'&&!fields?'no-comparable-specs':r.status;
  return {...r,status,comparedFields:fields,sharedSource:records.filter(x=>x.manufacturerSource===e.manufacturerSource).length>1};
 });
 const summary={};for(const x of reconciliation)summary[x.status]=(summary[x.status]??0)+1;
 return {...base,reconciliation,summary,decision:gated.status==='empty'?'empty-feed':!records.length?'no-evidence':reconciliation.every(r=>r.status==='documented-match')?'documentary-check-complete':'manual-review-required'};
}
export function gitBlobSha(bytes){const b=Buffer.from(bytes);return createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex');}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [api,config]=process.argv.slice(2);if(!api||!config){console.error('Usage: node 07_Integracion/release-audit-rc1.mjs public-api.json rc1-config.json');process.exitCode=2;}else try{
 const read=p=>JSON.parse(readFileSync(p,'utf8'));
 const c=read(config);
 const evidence=JSON.parse(readFileSync(new URL('./evidence.json',import.meta.url),'utf8'));
 const r=releaseAudit({payload:read(api),evidence,mappings:c.mappings??[],manufacturerHosts:c.manufacturerHosts??[],today:c.today});console.log(JSON.stringify(r,null,2));if(r.decision!=='documentary-check-complete')process.exitCode=1;
 }catch(e){console.error(e.message);process.exitCode=2;}
}
