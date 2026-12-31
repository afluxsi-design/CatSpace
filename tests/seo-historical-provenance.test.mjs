import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
// Source: CatSpace_v0.6.zip (140316 bytes), 04_SEO_GEO/query-map-v04.csv.
// Original CSV SHA-256: 141c6bf79a8e196fb652852ba0b21eee29e986048043ceea9803f822f8ba3513.
// Original manifest SHA-256: 244c3407e46c3514cbe303c95e1984a8857162d6a8796741eb54bf639ae48c9b.
// Projection is sorted query, cluster, intent, volume_status, original guide key.
// Current target routes can change; original provenance and unmeasured status cannot.
function projection(tsv){const rows=tsv.trimEnd().split(/\r?\n/).slice(1).map(s=>s.split("\t"));const originals=rows.filter(r=>/^V0\.6 (?:original query-map|query map);/.test(r[6]??""));return {count:originals.length,unique:new Set(rows.map(r=>r[0])).size===rows.length,text:originals.map(r=>r.slice(0,5).join("\t")).sort().join("\n")};}
const valid=s=>{const p=projection(s);return p.count===70&&p.unique&&createHash('sha256').update(p.text).digest('hex')==='a825a792f8c32e4b4ac209b8823287356cf611ddc78594ae1235bdb29d3de62a'};
const map=readFileSync(new URL('../docs/seo/query-route-map.tsv',import.meta.url),'utf8');
test('preserve all 70 exact original query identities and unmeasured status',()=>assert.ok(valid(map)));
test('reject replacement, invented volume, duplicate and lost provenance',()=>{for(const candidate of [map.replace('cat tree for heavy cats\t','cat tree for strong cats\t'),map.replace('commercial investigation\tunverified\tlarge-cat-trees','commercial investigation\t100-1000\tlarge-cat-trees'),map+'\n'+map.trimEnd().split('\n')[1],map.replace('V0.6 original query-map','new hypothesis')])assert.equal(valid(candidate),false);});
