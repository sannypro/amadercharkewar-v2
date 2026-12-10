import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { contactSchema } from './rules';
import { civicReadSchema, civicTables, publicColumns } from './public-data-policy';
import type { SearchResult } from './search-query';
import { z } from 'zod';

// This helper is called only inside handlers; no privileged client or shared server cache.
function publicClient(url: string, key: string) {
 return createClient<Database>(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>{
  const h=new Headers(init?.headers);if(h.get('Authorization')===`Bearer ${key}`)h.delete('Authorization');h.set('apikey',key);
  return fetch(input,{...init,headers:h,signal:AbortSignal.timeout(8000)});
 }}});
}
export const publicContent = createServerFn({method:'GET'}).inputValidator((v:unknown)=>civicReadSchema.parse(v)).handler(async({data:input})=>{
 const db=publicClient(process.env['SUPABASE_URL']!,process.env['SUPABASE_PUBLISHABLE_KEY']!);
 const needed=civicTables[input.scope];
 const rows=async(name:string,read:()=>PromiseLike<{data:unknown[]|null;error:unknown}>)=>{
  if(!needed.includes(name))return [];
  const r=await read();if(r.error)throw new Error('তথ্য লোড হয়নি। আবার চেষ্টা করুন।');return r.data??[];
 };
 const [settings,representatives,projects,finance,wards,villages,updates,terms]=await Promise.all([
  rows('settings',()=>db.from('site_settings').select('key,value')),
  rows('representatives',()=>{let q=db.from('representatives').select(publicColumns.representatives).eq('is_published',true);if(input.scope==='representative'&&input.id)q=q.eq('id',input.id);return q.order('id').limit(1000);}),
  rows('projects',()=>{let q=db.from('projects').select(publicColumns.projects).eq('is_published',true);if(input.scope==='project'&&input.id)q=q.eq('id',input.id);if(input.scope==='ward'&&input.id)q=q.eq('ward_id',input.id);return q.order('id').limit(1000);}),
  // All ledger pages are still required for accurate totals and complete CSV exports.
  rows('finance',async()=>{const all:unknown[]=[];for(let from=0;;from+=500){const r=await db.from('financial_records').select(publicColumns.finance).eq('is_published',true).order('id').range(from,from+499);if(r.error)return r;all.push(...(r.data??[]));if((r.data?.length??0)<500)break;}return {data:all,error:null};}),
  rows('wards',()=>{let q=db.from('wards').select(publicColumns.wards).order('number');if(input.scope==='ward'&&input.id)q=q.eq('id',input.id);return q.limit(1000);}),
  rows('villages',()=>{let q=db.from('villages').select(publicColumns.villages);if(input.scope==='ward'&&input.id)q=q.eq('ward_id',input.id);return q.order('id').limit(1000);}),
  rows('updates',()=>db.from('project_progress_updates').select(publicColumns.updates).eq('is_published',true).eq('project_id',input.id??'00000000-0000-0000-0000-000000000000').order('update_date').limit(1000)),
  rows('terms',()=>db.from('representative_terms').select(publicColumns.terms).eq('is_published',true).eq('representative_id',input.id??'00000000-0000-0000-0000-000000000000').order('term_start').limit(1000)),
 ]);
 return {settings:Object.fromEntries(settings.map((x:any)=>[x.key,x.value??''])),representatives:representatives as any[],projects:projects as any[],finance:finance as any[],wards:wards as any[],villages:villages as any[],updates:updates as any[],terms:terms as any[]};
});
export const searchPublished=createServerFn({method:'GET'})
 .inputValidator((v:unknown)=>z.object({q:z.string(),page:z.number().int().min(1).max(2147483647)}).parse(v))
 .handler(async({data})=>{
  const db=publicClient(process.env['SUPABASE_URL']!,process.env['SUPABASE_PUBLISHABLE_KEY']!);
  const {data:result,error}=await db.rpc('search_published_content',{_query:data.q,_page:data.page});
  if(error)throw new Error('তথ্য লোড হয়নি। আবার চেষ্টা করুন।');return result as unknown as SearchResult;
 });
export const sendContact=createServerFn({method:'POST'}).inputValidator((v:unknown)=>contactSchema.parse(v)).handler(async({data})=>{
 const {getRequestHeader}=await import('@tanstack/react-start/server');
 const ip=getRequestHeader('cf-connecting-ip')??getRequestHeader('x-forwarded-for')??'unknown';
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(`contact:${ip}`));
 const hash=Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
 const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
 const {data:id,error}=await supabaseAdmin.rpc('submit_contact',{_name:data.name,_email:data.email,_phone:data.phone,_subject:data.subject,_body:data.body,_key:data.key,_client_hash:hash});
 if(error)throw new Error('বার্তা পাঠানো যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।');return {id};
});
