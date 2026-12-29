// Offline only. Never imports into the site, sends network requests or writes D1.
import {ownerLinks} from '../../functions/api/owner-amazon-links.mjs';
import {reconcileOwnerCoverage} from './owner-coverage.mjs';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const columns=["db_products","db_sources","db_specs","db_public","product_id","name","brand","category_id","asin","marketplace","variant","status","verification_status","verified_at","public_visible","stored_us_destination_matches","sources","dated_manufacturer_sources","specs","dated_manufacturer_specs","unlinked_specs","other_current_same_asin","dated_exact_manufacturer_url","sources_json","fit_specs_json"];
function parseD1Csv(input,columns){
 if(typeof input!=="string"||input.length>10000000)throw Error("Invalid CSV input");
 let rows=[],row=[],field="",state=0;
 const endField=()=>{row.push(field);field="";state=0;};
 const endRow=()=>{endField();if(row.some(x=>x!==""))rows.push(row);row=[];};
 const s=input.replace(/^\uFEFF/,"");
 for(let i=0;i<s.length;i++){const c=s[i];
  if(state===1){if(c==='"'){if(s[i+1]==='"'){field+='"';i++;}else state=2;}else field+=c;continue;}
  if(c===","){endField();continue;}
  if(c==="\n"||c==="\r"){if(c==="\r"&&s[i+1]==="\n")i++;endRow();continue;}
  if(state===2)throw Error("Unexpected data after quoted field");
  if(c==='"'){if(field!=="")throw Error("Unexpected quote");state=1;}else field+=c;
 }
 if(state===1)throw Error("Unclosed quote");if(row.length||field||state===2)endRow();
 const h=rows.shift();if(!h||h.length!==columns.length||new Set(h).size!==h.length||columns.some(k=>!h.includes(k)))throw Error("Unexpected export columns; use current-d1-readonly.sql");
 if(!rows.length)throw Error("Missing export rows");
 return rows.map(r=>{if(r.length!==h.length)throw Error("Truncated CSV row");return Object.fromEntries(h.map((k,i)=>[k,r[i]]));});
}
function auditRows(rows){
 const n=v=>{if(typeof v!=="string"||!/^(0|[1-9]\d*)$/.test(v)||!Number.isSafeInteger(Number(v)))throw Error("Invalid count");return Number(v);};
 const keys=["db_products","db_sources","db_specs","db_public"];
 const totals=Object.fromEntries(keys.map(k=>[k,n(rows[0][k])]));
 const ids=new Set(),sourceIds=new Set(),specIds=new Set(),result=[];let sources=0,specs=0,visible=0;
 const array=v=>{let a;try{a=JSON.parse(v)}catch{throw Error("Invalid embedded JSON")};if(!Array.isArray(a)||a.some(x=>!x||typeof x!=="object"||Array.isArray(x)))throw Error("Invalid embedded records");return a;};
 for(const r of rows){
  if(keys.some(k=>n(r[k])!==totals[k]))throw Error("Inconsistent database totals");
  const sc=n(r.sources),sp=n(r.specs),dm=n(r.dated_manufacturer_sources),ds=n(r.dated_manufacturer_specs),ul=n(r.unlinked_specs),exact=n(r.dated_exact_manufacturer_url),dup=n(r.other_current_same_asin);
  if(dm>sc||ds>sp||ul>sp||exact>dm)throw Error("Inconsistent evidence counts");
  const sa=array(r.sources_json),fa=array(r.fit_specs_json);
  if(sa.length!==sc||fa.length>sp)throw Error("Incomplete embedded evidence");
  if(!r.product_id){if(rows.length!==1||Object.values(totals).some(Boolean)||sc||sp||sa.length||fa.length)throw Error("Unexpected empty inventory row");continue;}
  if(!/^[A-Za-z0-9_-]{1,100}$/.test(r.product_id)||ids.has(r.product_id))throw Error("Invalid or duplicate product ID");ids.add(r.product_id);
  const publicFlag=n(r.public_visible),destination=n(r.stored_us_destination_matches);if(publicFlag>1||destination>1||publicFlag===1&&(r.status!=="active"||r.verification_status!=="verified"))throw Error("Inconsistent public state");
  const localSources=new Set();
  for(const a of sa){if(a.source_id==null||!["string","number"].includes(typeof a.source_id)||sourceIds.has(String(a.source_id)))throw Error("Missing or duplicate source ID");sourceIds.add(String(a.source_id));localSources.add(String(a.source_id));}
  const issues=[];
  for(const f of fa){if(f.spec_id==null||!["string","number"].includes(typeof f.spec_id)||specIds.has(String(f.spec_id)))throw Error("Missing or duplicate spec ID");specIds.add(String(f.spec_id));if(f.source_id==null||!localSources.has(String(f.source_id)))issues.push("fit-spec-source-unlinked");}
  if(!/^[A-Z0-9]{10}$/.test(r.asin)||r.marketplace!=="US")issues.push("US-identity-unconfirmed");
  if(dup)issues.push("same-ASIN-conflict");
  if(!destination)issues.push("stored-destination-unconfirmed");
  if(!exact)issues.push("exact-dated-manufacturer-source-missing");
  if(!ds)issues.push("dated-manufacturer-specs-missing");
  if(ul)issues.push("unlinked-specifications");
  if(!r.variant||!r.verified_at)issues.push("variant-or-verification-date-missing");
  sources+=sc;specs+=sp;visible+=publicFlag;
  result.push({productId:r.product_id,public:!!publicFlag,issues:[...new Set(issues)]});
 }
 if(ids.size!==totals.db_products||sources!==totals.db_sources||specs!==totals.db_specs||visible!==totals.db_public)throw Error("Export incomplete or orphaned database records; reconcile totals");
 return {snapshotComplete:true,totals,publicWithFlags:result.filter(r=>r.public&&r.issues.length).length,rows:result,editorialApproved:false,publicationAuthorized:false};
}
export function auditD1Export(csv){const rows=parseD1Csv(csv,columns);const result=auditRows(rows);return {...result,ownerCoverage:reconcileOwnerCoverage(rows,ownerLinks)};}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){try{if(process.argv.length!==3)throw Error('Supply one private CSV export');console.log(JSON.stringify(auditD1Export(readFileSync(process.argv[2],'utf8')),null,2));}catch(e){console.error(e.message);process.exitCode=2;}}
