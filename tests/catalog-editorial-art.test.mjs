import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogEditorialArt,renderCatalog} from '../assets/catalog-cards.mjs';
import {catalogCompareHref} from '../assets/v06/comparison-entry.mjs';
import {existsSync} from 'node:fs';
const row=(category_id,product_id='FIXTURE-001')=>({category_id,product_id,name:'Synthetic example'});
for(const [cat,file,width,height] of [['CAT-TREE','large-cat-trees',1024,1536],['CAT-WALL','wall-editorial',1536,1024],['CAT-WINDOW','window-editorial',1536,1024]]){
 test('editorial card '+cat,()=>{
  const p=row(cat),a=catalogEditorialArt(p);
  assert.equal(a.src,'/assets/brand/'+file+'.webp');
  assert.equal(a.href,catalogCompareHref(p));
  assert.equal(a.caption,'AI-generated editorial illustration; not a product photo');
  assert.equal(a.width,width);assert.equal(a.height,height);assert.ok(a.alt);
  assert.ok(existsSync(new URL('..'+a.src,import.meta.url)));
 });
}
test('unknown categories and unsafe identifiers use no SKU selection',()=>{
 assert.equal(catalogEditorialArt(row('unknown')),null);
 assert.equal(catalogEditorialArt(row('CAT-TREE','bad&run=0')).href,'/large-cat-trees/');
 assert.equal(catalogEditorialArt(row('CAT-WALL',{})).href,'/cat-wall-furniture/');
});
class FakeElement {
 constructor(tag){this.tag=tag;this.children=[];this.attrs={};}
 append(...nodes){this.children.push(...nodes);}
 replaceChildren(){this.children=[];}
 setAttribute(k,v){this.attrs[k]=v;}
}
const doc={createElement:tag=>new FakeElement(tag)};
const walk=(el,tag)=>[...(el.tag===tag?[el]:[]),...el.children.flatMap(x=>walk(x,tag))];
test('rendered illustration stays lazy, labelled, and linked to exact comparison',()=>{
 const container=new FakeElement('div'),p=row('CAT-WINDOW');
 renderCatalog(container,[p],{document:doc});
 const [img]=walk(container,'img'),[caption]=walk(container,'figcaption');
 assert.equal(img.loading,'lazy');assert.equal(img.decoding,'async');assert.equal(img.width,1536);assert.equal(img.height,1024);
 assert.equal(caption.textContent,'AI-generated editorial illustration; not a product photo');
 const anchors=walk(container,'a');
 assert.equal(anchors.find(x=>x.className==='catalog-editorial-link').href,catalogCompareHref(p));
 assert.equal(anchors.find(x=>x.className==='catalog-compare-link').href,catalogCompareHref(p));
 assert.ok(anchors.every(x=>!x.href.includes('amazon.com')));
});
test('empty catalog does not generate editorial listing images',()=>{
 const container=new FakeElement('div');renderCatalog(container,[],{document:doc});assert.equal(walk(container,'img').length,0);
});
