// Dependency-free, read-only release gates. No network or database writes.
export function auditPage(route,html,hasPath){
 const errors=[];let checks=0,links=0,jsonLd=0;
 const check=(ok,msg)=>{checks++;if(!ok)errors.push(route+': '+msg);};
 const canonical=[...html.matchAll(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["'][^>]*>/gi)];
 const url='https://catspacefinder.com'+route;
 check(canonical.length===1&&canonical[0][1]===url,'canonical');
 check((html.match(/<h1\b/gi)||[]).length===1,'one H1');
 check(/<title>[^<]+<\/title>/i.test(html),'title');
 check(/<meta\b[^>]*name=["']description["'][^>]*content=["'][^"']+["']/i.test(html),'description');
 for(const m of html.matchAll(/(?:href|src)=["'](\/[^"']*)["']/gi)){
  const h=m[1].split(/[?#]/)[0],dest=h.endsWith('/')?h.slice(1)+'index.html':h.slice(1);
  links++;check(hasPath(dest),'missing local target '+h);
 }
 for(const m of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){
  jsonLd++;try{const j=JSON.parse(m[1]);check(!/"(?:aggregateRating|review|offers)"/.test(m[1]),'unapproved commercial structured data');if(j.mainEntityOfPage)check(j.mainEntityOfPage===url||j.mainEntityOfPage['@id']===url,'article identity');}
  catch{check(false,'invalid JSON-LD');}
 }
 return {errors,checks,links,jsonLd};
}
export function auditRoutes({sitemap,queryMap,conversionMap,keywordBaseline,robots,headers,google}){
 const errors=[];let checks=0;const check=(ok,msg)=>{checks++;if(!ok)errors.push(msg);};
 const urls=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
 const q=queryMap.trim().split(/\r?\n/).slice(1).map(s=>s.split('\t'));
 const c=conversionMap.trim().split(/\r?\n/).slice(1).map(s=>s.split('\t'));
 check(urls.length>=26&&new Set(urls).size===urls.length&&urls.every(x=>/^https:\/\/catspacefinder\.com\/[^?#]*$/.test(x)&&!x.includes('/admin/')),'sitemap routes');
 check(q.length>=86&&new Set(q.map(x=>x[0])).size===q.length&&q.every(x=>x[3]==='unverified'&&c.some(y=>y[0]===x[5])),'hypotheses are unique, unmeasured and mapped');
 check(c.length>=18&&new Set(c.map(x=>x[0])).size===c.length&&c.every(x=>urls.includes('https://catspacefinder.com'+x[0])&&q.filter(y=>y[5]===x[0]).length===Number(x[2])&&/^\/find\/\?/.test(x[4])),'conversion routes/counts');
 check(keywordBaseline.trim().split(/\r?\n/).length-1===11,'11 historical ranges retained separately');
 check(robots.includes('Sitemap: https://catspacefinder.com/sitemap.xml'),'robots sitemap');
 check(headers.replace(/\r\n/g,'\n').includes('https://:version.catspace-6mk.pages.dev/*\n  X-Robots-Tag: noindex'),'preview noindex configuration');
 check(google.trim()==='google-site-verification: google768fde4db6ea2fa9.html','Google verification preserved');
 return {errors,checks,urls,conversionRows:c,queryCount:q.length};
}
