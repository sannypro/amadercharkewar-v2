import { parseFeed, safeUrl } from './rules';
export async function fetchFeed(url:string){
 let u=safeUrl(url);
 for(let hop=0;hop<4;hop++){
 const r=await fetch(u,{redirect:'manual',signal:AbortSignal.timeout(12000),headers:{Accept:'application/rss+xml, application/atom+xml, application/xml, text/xml','User-Agent':'AmaderCharKewar-News/1.0'}});
 if(r.status>=300&&r.status<400){const loc=r.headers.get('location');await r.body?.cancel();if(!loc)throw new Error('Feed redirect missing');u=safeUrl(new URL(loc,u).toString());continue;}
 if(!r.ok){await r.body?.cancel();throw new Error(`Feed HTTP ${r.status}`);}
 const reader=r.body?.getReader();if(!reader)throw new Error('Empty feed');let size=0;const chunks:Uint8Array[]=[];
 while(true){const v=await reader.read();if(v.done)break;size+=v.value.byteLength;if(size>1000000){await reader.cancel();throw new Error('Feed exceeds 1MB');}chunks.push(v.value);}
 const out=new Uint8Array(size);let offset=0;for(const c of chunks){out.set(c,offset);offset+=c.length;}return parseFeed(new TextDecoder().decode(out));
 }throw new Error('Too many redirects');
}
