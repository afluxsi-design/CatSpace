// Owner-supplied catalog, 2026-12-27. Public commercial identifiers only; no credentials.
// Never associate by candidate ID alone; use exact US ASIN and category.
export const ownerLinks = Object.freeze([
 ["TREE-001","CAT-TREE","B0GKDF45YS","largecattrees-001-20","https://link.amazon/B00jZEJ1M"],
 ["TREE-002","CAT-TREE","B0FSKJRDV6","largecattrees-002-20","https://link.amazon/B0jkXyqBa"],
 ["TREE-003","CAT-TREE","B0CYPVQ2QR","largecattrees-004-20","https://link.amazon/B05E7iIDS"],
 ["TREE-004","CAT-TREE","B0CRDD8CFR","largecattrees-005-20","https://link.amazon/B03aOcZzj"],
 ["TREE-005","CAT-TREE","B078H9DCTX","largecattrees-003-20","https://link.amazon/B0jg0Xshh"],
 ["TREE-006","CAT-TREE","B0CP7PKH81","largecattrees-006-20","https://link.amazon/B04WMbW25"],
 ["TREE-007","CAT-TREE","B0D7Q3VQCM","largecattrees-007-20","https://link.amazon/B06pGzYkQ"],
 ["TREE-008","CAT-TREE","B0GY2SF1H3","largecattrees-008-20","https://link.amazon/B06Qc0QfY"],
 ["TREE-009","CAT-TREE","B0CWMVWWDH","largecattrees-009-20","https://link.amazon/B0hltvRa6"],
 ["TREE-010","CAT-TREE","B0H3V1SPJT","largecattrees-010-20","https://link.amazon/B0a9gEq5T"],
 ["WALL-001","CAT-WALL","B0D2GZ4S1Q","catwall-001-20","https://link.amazon/B0aWtizP3"],
 ["WALL-002","CAT-WALL","B0HG9879MQ","catwall-002-20","https://link.amazon/B00jdTYgj"],
 ["WALL-003","CAT-WALL","B0H6C2DKB4","catwall-003-20","https://link.amazon/B06v4PejP"],
 ["WALL-004","CAT-WALL","B0BYF87KGZ","catwall-004-20","https://link.amazon/B00XghlPC"],
 ["WALL-005","CAT-WALL","B0FN45VYPS","catwall-005-20","https://link.amazon/B04T4D4jH"],
 ["WALL-006","CAT-WALL","B0H7SB4NK5","catwall-006-20","https://link.amazon/B07dopCvi"],
 ["WALL-007","CAT-WALL","B0HJQTYM75","catwall-007-20","https://link.amazon/B0aU9H5gu"],
 ["WALL-008","CAT-WALL","B0GZV7BSFF","catwall-008-20","https://link.amazon/B04iliB8U"],
 ["WALL-009","CAT-WALL","B0HQDM6X35","catwall-009-20","https://link.amazon/B09uNaXuh"],
 ["WALL-010","CAT-WALL","B0FQPJ262J","catwall-010-20","https://link.amazon/B07UGhx1c"],
 ["WINDOW-001","CAT-WINDOW","B0F9FB86V8","windowperches-001-20","https://link.amazon/B06BIRrGQ"],
 ["WINDOW-002","CAT-WINDOW","B0F7QHKWF2","windowperches-002-20","https://link.amazon/B02QYPCpR"],
 ["WINDOW-003","CAT-WINDOW","B0C7Z9GPR9","windowperches-003-20","https://link.amazon/B036ScEW9"],
 ["WINDOW-004","CAT-WINDOW","B0DGLTQ2YS","windowperches-004-20","https://link.amazon/B09VOsKVc"],
 ["WINDOW-005","CAT-WINDOW","B0H39Q72Z3","windowperches-005-20","https://link.amazon/B0gSA1rd2"],
 ["WINDOW-006","CAT-WINDOW","B0DTH67129","windowperches-006-20","https://link.amazon/B08KxCrjb"],
 ["WINDOW-007","CAT-WINDOW","B0DRT2RZ8L","windowperches-007-20","https://link.amazon/B040ELgnS"],
 ["WINDOW-008","CAT-WINDOW","B0H2YSG14V","windowperches-008-20","https://link.amazon/B06H6TXWp"],
 ["WINDOW-009","CAT-WINDOW","B0D7LXHVFQ","windowperches-009-20","https://link.amazon/B05ufwS9S"],
 ["WINDOW-010","CAT-WINDOW","B0CDPWZNN3","windowperches-010-20","https://link.amazon/B03Ir0g36"],
].map(([candidateId,categoryId,asin,trackingId,ownerLink])=>Object.freeze({candidateId,categoryId,asin,trackingId,ownerLink})));
export function ownerLinkFor(asin,categoryId){
 return ownerLinks.find(r=>r.asin===asin&&r.categoryId===categoryId)??null;
}
// A transparent direct Amazon link can be formed from the exact ASIN and owner-assigned tag.
// The original shortened links are retained, but not used until their redirects are confirmed.
export function directOwnerUrl(record){
 if(!record||!/^[A-Z0-9]{10}$/.test(record.asin)||!/^[a-z0-9-]+-20$/.test(record.trackingId))return null;
 return 'https://www.amazon.com/dp/'+record.asin+'?tag='+encodeURIComponent(record.trackingId);
}
