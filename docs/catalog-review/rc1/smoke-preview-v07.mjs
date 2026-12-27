// Explicit optional read-only smoke: no writes, clicks, affiliate traffic or admin routes.
// node smoke-preview-v07.mjs https://integracion-v06.catspace-6mk.pages.dev
export async function smoke(origin,fetcher=fetch){
 const u=new URL(origin);if(u.protocol!=='https:'||u.username||u.password||u.port||u.pathname!=='/'||u.search||u.hash||!['catspace-6mk.pages.dev','integracion-v06.catspace-6mk.pages.dev','catspacefinder.com'].includes(u.hostname))throw new Error('Use exact approved Catspace origin');
 const checks=[];const add=(name,pass)=>checks.push({name,pass:!!pass});
 for(const path of ['/','/find/','/large-cat-trees/','/cat-wall-furniture/','/window-perches/','/buying-guides/','/robots.txt','/sitemap.xml']){
  try{const r=await fetcher(new URL(path,u),{redirect:'manual',signal:AbortSignal.timeout(8000)});add(path+' HTTP 200',r.status===200);if(path==='/find/'&&r.ok){const h=await r.text();add('Finder control IDs', ['needs','category','search-button','compare-results'].every(id=>new RegExp(`id=["']${id}["']`).test(h)));}}catch{add(path+' reachable',false);}
 }
 try{const r=await fetcher(new URL('/api/products',u),{redirect:'manual',signal:AbortSignal.timeout(8000),headers:{Accept:'application/json'}});add('API HTTP 200',r.status===200);if(r.ok){const d=await r.json();add('API shape',Array.isArray(d.products));if(Array.isArray(d.products)){add('No affiliate URLs',d.products.every(x=>x.amazon_url==null));add('Unique nonempty product IDs',d.products.every(x=>typeof x.product_id==='string'&&x.product_id.length>0)&&new Set(d.products.map(x=>x.product_id)).size===d.products.length);add('Specifications available',d.specificationsAvailable===true);}}}catch{add('API reachable and JSON',false);}
 return checks;
}
if(process.argv[1]&&new URL(import.meta.url).pathname.endsWith('/'+process.argv[1].split(/[\\/]/).pop())&&process.argv[2]){const checks=await smoke(process.argv[2]);console.log(JSON.stringify(checks,null,2));if(checks.some(x=>!x.pass))process.exitCode=1;}
