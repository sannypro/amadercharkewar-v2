import {createServerFn} from '@tanstack/react-start';
import {createClient} from '@supabase/supabase-js';
import {requireSupabaseAuth} from '@/integrations/supabase/auth-middleware';
import {z} from 'zod';
import {CONTACT_SLUG,CONTACT_DEFAULTS,contactTextSchema,contactBlocks,readContactText} from './contact-content';
export const getContactText=createServerFn({method:'GET'}).handler(async()=>{
 try{const key=process.env['SUPABASE_PUBLISHABLE_KEY']!;const db=createClient(process.env['SUPABASE_URL']!,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>{const h=new Headers(init?.headers);if(h.get('Authorization')===`Bearer ${key}`)h.delete('Authorization');h.set('apikey',key);return fetch(input,{...init,headers:h,signal:AbortSignal.timeout(5000)});}}});
 const {data,error}=await db.from('pages').select('blocks').eq('slug',CONTACT_SLUG).eq('status','published').maybeSingle();return error?CONTACT_DEFAULTS:readContactText(data?.blocks);
 }catch{return CONTACT_DEFAULTS;}
});
export const getContactEditor=createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
 const {data:allowed}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'super_admin'});if(!allowed)throw new Error('শুধুমাত্র প্রধান প্রশাসক সম্পাদনা করতে পারেন।');
 const {data,error}=await context.supabase.from('pages').select('*').eq('slug',CONTACT_SLUG).maybeSingle();if(error)throw new Error('কনটেন্ট লোড হয়নি।');
 const draft=data?.draft_content as {blocks?:unknown}|null;return {published:readContactText(data?.blocks),draft:readContactText(draft?.blocks??data?.blocks),status:data?.status??'default'};
});
export const saveContactText=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((value:unknown)=>z.object({text:contactTextSchema,publish:z.boolean()}).parse(value)).handler(async({data,context})=>{
 const {data:allowed}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'super_admin'});if(!allowed)throw new Error('শুধুমাত্র প্রধান প্রশাসক সম্পাদনা ও প্রকাশ করতে পারেন।');
 const {data:existing,error:readError}=await context.supabase.from('pages').select('id').eq('slug',CONTACT_SLUG).maybeSingle();if(readError)throw new Error('সংরক্ষণ হয়নি।');
 const blocks=contactBlocks(data.text);const revision={title_bn:data.text.title,blocks};
 const published={title_bn:data.text.title,blocks,status:'published',published_at:new Date().toISOString(),draft_content:null,updated_by:context.userId};
 const row=data.publish?published:{draft_content:revision,updated_by:context.userId};
 const result=existing?await context.supabase.from('pages').update(row).eq('id',existing.id).select('id'):await context.supabase.from('pages').insert({slug:CONTACT_SLUG,title_bn:CONTACT_DEFAULTS.title,blocks:contactBlocks(CONTACT_DEFAULTS),status:'draft',created_by:context.userId,...row}).select('id');
 if(result.error||!result.data?.length)throw new Error('কনটেন্ট সংরক্ষণ হয়নি।');return {ok:true};
});
