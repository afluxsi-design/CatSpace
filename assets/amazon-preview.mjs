// Shared purchase action. Paid links require an explicit, server-authorized response.
export function previewAmazonHref(product,hostname){
 if(!['integracion-v06.catspace-6mk.pages.dev','catspacefinder.com'].includes(hostname)||product?.amazon_url!==null)return null;
 const url=product.amazon_preview_url;
 return typeof url==='string'&&/^https:\/\/www\.amazon\.com\/dp\/[A-Z0-9]{10}$/.test(url)?url:null;
}
export function affiliateAmazonHref(product,hostname){
 if(hostname!=='catspacefinder.com'||product?.amazon_affiliate!==true||typeof product.amazon_url!=='string')return null;
 return /^https:\/\/www\.amazon\.com\/dp\/[A-Z0-9]{10}\?tag=[a-z0-9-]+-20$/.test(product.amazon_url)?product.amazon_url:null;
}
export function appendPreviewAmazonLink(container,product){
 const paid=affiliateAmazonHref(product,location.hostname);
 const url=paid||previewAmazonHref(product,location.hostname);
 if(!url)return false;
 const group=document.createElement('div');group.className='amazon-preview-action';
 const link=document.createElement('a');link.className='amazon-preview-link';link.href=url;link.target='_blank';link.rel=paid?'sponsored noopener':'noopener noreferrer';link.textContent=paid?'View on Amazon (paid link)':'View on Amazon';
 if(paid)link.referrerPolicy='strict-origin-when-cross-origin';
 const note=document.createElement('small');note.textContent=paid?'As an Amazon Associate I earn from qualifying purchases. Check price and availability on Amazon.':'Non-affiliate link — check price and availability on Amazon.';
 group.append(link,note);container.append(group);return true;
}
