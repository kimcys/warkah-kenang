// Receipt semantics and intentional-copy identity. No transport, optimistic publication or storage claims.
export const validReceipt = r => Boolean(r?.id && ['pending','approved','rejected'].includes(r.status));
export function immutableEntry(entry) { return {...structuredClone({...entry,blob:null}),blob:entry.blob||null}; }
export function newSubmissionCopy(entry) {
 const copy=immutableEntry(entry),clientId=crypto.randomUUID();
 return {clientId,slug:copy.slug,setupTest:Boolean(copy.setupTest),memory:{...copy.memory,clientId},blob:copy.blob};
}
export function claimCeremony(seen,slug,clientId,receipt) {
 if(!validReceipt(receipt))return false;const key=`${slug}:${clientId}:${receipt.id}`;
 if(seen.has(key))return false;seen.add(key);return true;
}
export function privateCapability(store,slug,type){return ['voice','video'].includes(type)&&(store.supportsPrivateSubmissions?.(slug)??['api','demo'].includes(store.mode));}
export function receiptCopy(receipt){
 if(!validReceipt(receipt))return {title:'Kiriman belum disahkan',body:'Sedang dihantar. Belum disahkan diterima.',state:'unknown'};
 // A demo (local) receipt reads exactly like a real one: the demo looks like a live event to a guest.
 if(receipt.private)return {title:'Dihantar kepada pengantin',body:'Kenangan peribadi ini hanya boleh dilihat oleh pengantin.',state:'private'};
 if(receipt.eventClosed)return {title:'Kiriman telah diterima',body:'Kiriman telah diterima, tetapi tempoh akses dinding majlis telah tamat. Hubungi pengantin untuk bantuan.',state:'closed'};
 if(receipt.status==='approved')return {title:'Sudah di dinding kenangan',body:'Semua tetamu boleh melihat kenangan ini di dinding majlis.',state:'published'};
 if(receipt.status==='rejected')return {title:'Kenangan tidak dipaparkan',body:'Kenangan ini tidak boleh dilihat oleh tetamu lain.',state:'hidden'};
 return {title:'Menunggu kelulusan pengantin',body:'Tetamu lain belum boleh melihatnya. Ia akan muncul selepas diluluskan pengantin.',state:'pending'};
}

/** New guest drafts only. Never apply this to persisted outbox entries or received memories. */
export function publicGuestDraft(memory) {
 const clip = ['video','boomerang'].includes(memory.type);
 return {...memory, private:false, ...(['voice','video','boomerang'].includes(memory.type)?{captions:''}:{}), ...(clip?{frame:'none'}:{})};
}
