import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {auditPage,auditRoutes} from '../docs/release/static-audit.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const exists=p=>existsSync(new URL('../'+p,import.meta.url));
const routes=auditRoutes({sitemap:read('sitemap.xml'),queryMap:read('docs/seo/query-route-map.tsv'),conversionMap:read('docs/seo/route-to-conversion.tsv'),keywordBaseline:read('docs/seo/keyword-baseline.tsv'),robots:read('robots.txt'),headers:read('_headers'),google:read('google768fde4db6ea2fa9.html')});
test('preserve sitemap, query evidence, conversion map and index controls',()=>assert.deepEqual(routes.errors,[]));
for(const url of routes.urls){
 const route=url.slice('https://catspacefinder.com'.length);
 test('release page '+route,()=>assert.deepEqual(auditPage(route,read(route.slice(1)+'index.html'),exists).errors,[]));
}
for(const row of routes.conversionRows){
 test('commercial CTA '+row[0],()=>{const html=read(row[0].slice(1)+'index.html');assert.ok(html.includes(row[4])||html.includes(row[4].replaceAll('&','&amp;')));});
}
test('gate catches missing link, wrong canonical and invented rating',()=>{
 const html='<title>Example</title><meta name="description" content="Example"><link rel="canonical" href="https://other.test/"><h1>Example</h1><a href="/missing/">Missing</a><script type="application/ld+json">{"aggregateRating":{}}</script>';
 assert.equal(auditPage('/',html,()=>false).errors.length,3);
});
