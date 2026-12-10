import { XMLParser, XMLValidator } from 'fast-xml-parser';
import { z } from 'zod';
export const FREE_MODEL = 'gemini-3.5-flash-lite';
export function safeUrl(value: string) {
 const u = new URL(value); const host=u.hostname.toLowerCase();
 if(u.protocol!=='https:'||u.username||u.password||u.port||!host.includes('.')||/^[\d.]+$/.test(host)||host.includes(':')||/(^|\.)(localhost|local|internal|test|invalid|example)$/.test(host)||host.endsWith('.local')||host.endsWith('.internal')) throw new Error('শুধু প্রকাশ্য HTTPS ওয়েবসাইটের লিংক দিন।');
 return u;
}
export function normalizedUrl(value:string){const u=safeUrl(value);u.hash='';for(const k of [...u.searchParams.keys()])if(/^utm_|^(fbclid|gclid)$/.test(k))u.searchParams.delete(k);u.searchParams.sort();u.pathname=u.pathname.replace(/\/$/,'')||'/';return u.toString();}
export function plain(value:unknown){return String(value??'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();}
export type FeedItem={title:string;url:string;description:string;date:string|null};
export function parseFeed(xml:string):FeedItem[]{
 if(/<!DOCTYPE|<!ENTITY/i.test(xml)||XMLValidator.validate(xml)!==true)throw new Error('বৈধ RSS/Atom পাওয়া যায়নি।');
 const p=new XMLParser({ignoreAttributes:false,processEntities:false}).parse(xml);
 const items=p.rss?.channel?.item??p.feed?.entry; if(!items)throw new Error('RSS/Atom সংবাদ পাওয়া যায়নি।');
 return (Array.isArray(items)?items:[items]).slice(0,40).flatMap((x:Record<string,unknown>)=>{
 const link=x['link'];const links=Array.isArray(link)?link:[link];const l=links.find(v=>typeof v==='string'||v?.['@_rel']==='alternate')??links[0];
 try{const url=normalizedUrl(typeof l==='string'?l:String(l?.['@_href']??'')); const title=plain(typeof x['title']==='object'?(x['title'] as Record<string,unknown>)['#text']:x['title']);if(!title)return [];
 const d=String(x['pubDate']??x['published']??x['updated']??'');const parsed=Date.parse(d);
 return [{title:title.slice(0,500),url,description:plain(x['description']??x['summary']??'').slice(0,1500),date:Number.isFinite(parsed)?new Date(parsed).toISOString():null}];}catch{return [];}
 });
}
export function relevance(item:FeedItem,areas:string[]){const t=(item.title+' '+item.description).toLowerCase();if(/চরকেও(?:য়|য়|য|য়)ার|char kewar/.test(t))return 100;if(/মুন্সি[গঘ][ঞং]?জ.*সদর|munshiganj sadar/.test(t))return 90;return areas.some(k=>k.trim()&&t.includes(k.toLowerCase()))?70:0;}
export function similarity(a:string,b:string){const words=(s:string)=>new Set(plain(s).toLowerCase().replace(/[^\p{L}\p{N}\s]/gu,'').split(/\s+/).filter(Boolean));const x=words(a),y=words(b);return [...x].filter(w=>y.has(w)).length/Math.max(1,new Set([...x,...y]).size);}
export const newsInput=z.object({id:z.string().uuid().optional(),title:z.string().trim().min(1).max(500),body:z.string().max(30000).nullable().optional(),summary:z.string().max(2000).nullable().optional(),category:z.string().max(120).nullable().optional(),subcategory:z.string().max(120).nullable().optional(),source_name:z.string().max(200).nullable().optional(),source_url:z.string().max(2000).nullable().optional(),source_published_at:z.string().nullable().optional(),featured_image:z.string().max(2000).nullable().optional(),image_alt:z.string().max(500).nullable().optional(),image_caption:z.string().max(1000).nullable().optional(),seo_title:z.string().max(200).nullable().optional(),seo_description:z.string().max(500).nullable().optional(),slug:z.string().min(1).max(200).regex(/^[\p{L}\p{N}_-]+$/u).optional(),location_tags:z.array(z.string().max(100)).max(30).default([]),keywords:z.array(z.string().max(100)).max(30).default([]),ward_id:z.string().uuid().nullable().optional(),village_id:z.string().uuid().nullable().optional(),is_featured:z.boolean().default(false)});
export const aiOutput=z.object({title:z.string().min(1).max(500),summary:z.string().max(1500),body:z.string().max(3000),category:z.string().max(100),subcategory:z.string().max(100),locations:z.array(z.string().max(100)).max(10),keywords:z.array(z.string().max(100)).max(15),notes:z.string().max(2000)});
