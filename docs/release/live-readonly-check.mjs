// GET-only live diagnostics. No credential, no retailer request, no database writes.
// Log counts, public product identities and booleans only; never dump API payloads or tracking IDs.
// Discovery is not the verified Finder catalog. Inspect each endpoint independently.
const discoveryRoutes=[
 ['/api/commercial-wall-options',['B0FN45VYPS','B0BYF87KGZ','B0FQPJ262J']],
 ['/api/commercial-window-options',['B0F7QHKWF2','B0CDPWZNN3']]
];
function inspectDiscovery(payload,allowed,site,verifiedAsins){
 if(!payload||!Array.isArray(payload.options))throw Error('Unexpected discovery API shape');
 const seen=new Set(),paidAsins=[],plainAsins=[];
 for(const p of payload.options){
  const paid=p?.amazon_affiliate===true;
  const keys=paid?['name','description','technical_status','amazon_url','amazon_affiliate']:['name','description','technical_status','amazon_preview_url'];
  if(!p||Object.keys(p).length!==keys.length||!keys.every(k=>Object.hasOwn(p,k))||
     p.technical_status!=='unverified'||typeof p.name!=='string'||!p.name.trim()||
     typeof p.description!=='string'||!p.description.trim())throw Error('Discovery schema or technical status failed');
  const url=paid?p.amazon_url:p.amazon_preview_url;
  const match=typeof url==='string'&&(paid?/^https:\/\/www\.amazon\.com\/dp\/([A-Z0-9]{10})\?tag=[a-z0-9-]+-20$/:/^https:\/\/www\.amazon\.com\/dp\/([A-Z0-9]{10})$/).exec(url);
  if(!match||!allowed.includes(match[1])||seen.has(match[1])||verifiedAsins.has(match[1]))throw Error('Discovery identity or destination failed');
  if(site==='preview'&&paid)throw Error('Paid discovery exposed on preview');
  seen.add(match[1]);(paid?paidAsins:plainAsins).push(match[1]);
 }
 return {options:seen.size,paidAsins,plainAsins,notReturned:allowed.filter(x=>!seen.has(x))};
}
function checkDiscoveryFixtures(){
 const asin=discoveryRoutes[0][1][0],allowed=[asin],verified=new Set();
 const base={name:'Fixture',description:'Confirm variant',technical_status:'unverified'};
 const plain={...base,amazon_preview_url:'https://www.amazon.com/dp/'+asin};
 const paid={...base,amazon_url:'https://www.amazon.com/dp/'+asin+'?tag=fixture-20',amazon_affiliate:true};
 const run=(options,site='official',v=verified)=>inspectDiscovery({options},allowed,site,v);
 if(run([plain],'preview').plainAsins[0]!==asin||run([paid]).paidAsins[0]!==asin||run([]).notReturned[0]!==asin)throw Error('Positive discovery fixture failed');
 const invalid=[
  ()=>run([paid],'preview'),()=>run([plain,plain]),()=>run([plain],'official',new Set([asin])),
  ()=>run([{...plain,technical_status:'verified'}]),()=>run([{...plain,internal_asin:asin}]),
  ()=>run([{...plain,amazon_preview_url:plain.amazon_preview_url+'?tag=fixture-20'}]),
  ()=>run([{...plain,amazon_preview_url:'https://www.amazon.com/dp/B0CBTXSBFW'}]),
  ()=>run([{...paid,amazon_url:paid.amazon_url+'&extra=1'}]),
  ()=>inspectDiscovery({},allowed,'official',verified)
 ];
 for(const fn of invalid){let rejected=false;try{fn();}catch{rejected=true;}if(!rejected)throw Error('Negative discovery fixture failed');}
 return 3+invalid.length;
}

console.log('Discovery diagnostic fixtures passed '+checkDiscoveryFixtures()+'/12');
const sites=[['official','https://catspacefinder.com'],['preview','https://integracion-v06.catspace-6mk.pages.dev']];
let problems=0;
for(const [name,origin] of sites){
 try{
  const get=path=>fetch(origin+path,{method:'GET',redirect:'manual',signal:AbortSignal.timeout(15000),headers:{Accept:path.startsWith('/api/')?'application/json':'text/html,application/xml'}});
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
  const verifiedAsins=new Set(rows.flatMap(p=>{
   const id=typeof p.product_id==='string'&&/^AMZ-([A-Z0-9]{10})$/.exec(p.product_id);
   const url=[p.amazon_url,p.amazon_preview_url].find(v=>typeof v==='string');
   const match=typeof url==='string'&&/^https:\/\/www\.amazon\.com\/dp\/([A-Z0-9]{10})(?:\?|$)/.exec(url);
   return [id&&id[1],match&&match[1]].filter(Boolean);
  }));
  for(const [path,allowed] of discoveryRoutes){
   try{
    const response=await get(path);
    console.log(name+' HTTP '+path+' '+response.status);
    if(!response.ok)throw Error('Discovery endpoint unavailable');
    const result=inspectDiscovery(await response.json(),allowed,name,verifiedAsins);
    console.log(JSON.stringify({site:name,endpoint:path,...result}));
   }catch(e){problems++;console.log(name+' '+path+' diagnostic blocked: '+e.message);}
  }
  if(internal||!canonical||count<20||payload.specificationsAvailable!==true||name==='preview'&&(!noindex||tagged>0)||name==='official'&&noindex)throw Error('Release guard failed');
 }catch(e){problems++;console.log(name+' diagnostic blocked: '+e.message);}
}
if(problems)process.exitCode=1;
