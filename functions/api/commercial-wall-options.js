import {ownerLinkFor} from './owner-amazon-links.mjs';
// Commercial discovery only: never feed these rows into technical fit results.
const candidates=Object.freeze([
 {asin:'B0FN45VYPS',brand:'FUKUMARU',name:'FUKUMARU 4-in-1 wall furniture',variant:'SET12 / Beige-2 (provisional)',description:'Explore this wall furniture listing. Confirm the exact included pieces, wall requirements and load limits before buying.'},
 {asin:'B0BYF87KGZ',brand:'NOVGOBHOT',name:'NOVGOBHOT wall furniture set',variant:'MPJ-001 / Beige (provisional)',description:'Explore this wall furniture listing. Confirm the layout, mounting hardware and individual component load limits before buying.'},
 {asin:'B0FQPJ262J',brand:'SHENGOCASE',name:'SHENGOCASE wall furniture set',variant:'Natural wood / 47.2-inch balcony',description:'Explore this wall furniture listing. Confirm the exact configuration, dimensions and mounting requirements before buying.'}
]);
export function commercialWallOptions(rows,origin){
 if(!['https://catspacefinder.com','https://integracion-v06.catspace-6mk.pages.dev'].includes(origin))return [];
 return candidates.flatMap(c=>{
 const matches=rows.filter(r=>r.asin===c.asin&&r.marketplace==='US'&&!['archived','replaced'].includes(r.status));
 if(matches.length!==1)return [];
 const r=matches[0];
 if(r.product_id!=='AMZ-'+c.asin||r.brand!==c.brand||r.category_id!=='CAT-WALL'||r.variant!==c.variant||r.status!=='review'||r.verification_status!=='pending'||r.amazon_url!=='https://www.amazon.com/dp/'+c.asin||!ownerLinkFor(c.asin,'CAT-WALL'))return [];
 // Provisional variants are not eligible for the existing paid-link guard.
 return [{name:c.name,description:c.description,amazon_preview_url:r.amazon_url,technical_status:'unverified'}];
 });
}
export async function onRequestGet({env,request}){
 const headers={'Cache-Control':'no-store'};
 if(!env.DB)return Response.json({options:[]},{status:503,headers});
 try{
 const {results}=await env.DB.prepare("SELECT product_id,asin,marketplace,brand,category_id,variant,status,verification_status,amazon_url FROM products WHERE asin IN (?,?,?)").bind(...candidates.map(c=>c.asin)).all();
 return Response.json({options:commercialWallOptions(results||[],new URL(request.url).origin)},{headers});
 }catch{return Response.json({options:[]},{status:500,headers});}
}
