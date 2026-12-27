// Non-affiliate preview only. A future authorized affiliate integration is separate.
export function previewAmazonHref(product,hostname){
 if(hostname!=='integracion-v06.catspace-6mk.pages.dev'||product?.amazon_url!==null)return null;
 const url=product.amazon_preview_url;
 return typeof url==='string'&&/^https:\/\/www\.amazon\.com\/dp\/[A-Z0-9]{10}$/.test(url)?url:null;
}
export function appendPreviewAmazonLink(container,product){
 const url=previewAmazonHref(product,location.hostname);
 if(!url)return false;
 const group=document.createElement('div');group.className='amazon-preview-action';
 const link=document.createElement('a');link.className='amazon-preview-link';link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='View on Amazon';
 const note=document.createElement('small');note.textContent='Non-affiliate link — check price and availability on Amazon.';
 group.append(link,note);container.append(group);return true;
}
