// No links, ASINs or account identifiers are generated. Pass owner-approved values only.
export const defaultPolicy=Object.freeze({enabled:false,siteAuthorized:false,ownerApproved:false,associateTag:null,marketplace:'US'});
export const disclosures=Object.freeze({site:'As an Amazon Associate I earn from qualifying purchases.',link:'(paid link)'});
const validDate=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
export function affiliateV04(product,policy=defaultPolicy,today=new Date().toISOString().slice(0,10)){
 if(policy?.enabled!==true||policy?.siteAuthorized!==true||policy?.ownerApproved!==true||policy.marketplace!=='US'||typeof policy.associateTag!=='string'||!policy.associateTag.trim()||policy.disclosureReady!==true)return null;
 const p=product?.amazon;
 if(product?.status!=='verified'||p?.status!=='verified'||p.marketplace!=='US'||p.exactVariantVerified!==true||p.linkFromOwner!==true||!validDate(p.reviewedOn)||!validDate(today))return null;
 const days=(Date.parse(today)-Date.parse(p.reviewedOn))/86400000;if(days<0||days>30)return null;
 if(typeof p.asin!=='string'||!/^[A-Z0-9]{10}$/.test(p.asin)||typeof p.url!=='string')return null;
 let u;try{u=new URL(p.url)}catch{return null;}
 if(u.protocol!=='https:'||!['www.amazon.com','amazon.com'].includes(u.hostname)||u.port||u.username||u.password||u.hash)return null;
 if(u.pathname!==`/dp/${p.asin}`&&u.pathname!==`/gp/product/${p.asin}`)return null;
 if([...u.searchParams.keys()].some(k=>!['tag','linkCode','linkId','ref','ref_','creative','creativeASIN','camp','ascsubtag'].includes(k)))return null;
 if(u.searchParams.getAll('tag').length!==1||u.searchParams.get('tag')!==policy.associateTag)return null;
 // Explicit exact destination, no shortening or redirection service; owner verifies in dashboard.
 return {url:p.url,rel:'sponsored noopener noreferrer',disclosure:disclosures.link};
}
