// GET-only live diagnostics. No credential, no retailer request, no database writes.
// Log counts and booleans only; never dump API payloads or tracking IDs.
const sites=[['official','https://catspacefinder.com'],['preview','https://integracion-v06.catspace-6mk.pages.dev']];
let problems=0;
for(const [name,origin] of sites){
 try{
  const get=path=>fetch(origin+path,{method:'GET',redirect:'manual',signal:AbortSignal.timeout(15000),headers:{Accept:path==='/api/products'?'application/json':'text/html,application/xml'}});
  const [home,api,map]=await Promise.all(['/','/api/products','/sitemap.xml'].map(get));
  console.log(name+' HTTP home/api/sitemap '+[home.status,api.status,map.status].join('/'));
  const robots=home.headers.get('x-robots-tag')||'';
  if(!home.ok||!api.ok||!map.ok)throw Error('HTTP check failed');
  const html=await home.text(),sitemap=await map.text(),payload=await api.json();
  if(!Array.isArray(payload.products))throw Error('Unexpected API shape');
  const rows=payload.products;
  const tagged=rows.filter(p=>p.amazon_affiliate===true||typeof p.amazon_url==='string'&&p.amazon_url.includes('tag=')).length;
  const internal=rows.some(p=>Object.keys(p).some(k=>/^internal_/.test(k)));
  const set02=rows.some(p=>p.product_id==='AMZ-B0D2GZ4S1Q');
  const paidIds=rows.filter(p=>p.amazon_affiliate===true).map(p=>p.product_id);
  const plainIds=rows.filter(p=>p.amazon_url===null&&typeof p.amazon_preview_url==='string').map(p=>p.product_id);
  const missingPurchaseIds=rows.filter(p=>!p.amazon_url&&!p.amazon_preview_url).map(p=>p.product_id);
  const count=(sitemap.match(/<loc>/g)||[]).length;
  const canonical=html.includes('https://catspacefinder.com/');
  const noindex=/noindex/i.test(robots);
  console.log(JSON.stringify({site:name,publicProducts:rows.length,paidLinks:tagged,paidIds,plainIds,missingPurchaseIds,SET02Public:set02,specificationsAvailable:payload.specificationsAvailable===true,sitemapURLs:count,officialCanonical:canonical,noindex,internalFieldsExposed:internal}));
  if(internal||!canonical||count<20||payload.specificationsAvailable!==true||name==='preview'&&(!noindex||tagged>0)||name==='official'&&noindex)throw Error('Release guard failed');
 }catch(e){problems++;console.log(name+' diagnostic blocked: '+e.message);}
}
if(problems)process.exitCode=1;
