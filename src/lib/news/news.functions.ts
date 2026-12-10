import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import { newsInput, safeUrl } from './rules';
import { aiBlock, automationInput } from './automation-policy';
export const newsPermissions=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
 const keys=['manage_notices','create','edit','publish','unpublish'];const entries=await Promise.all(keys.map(async p=>{const r=await context.supabase.rpc('has_permission',{_user_id:context.userId,_permission:p});if(r.error)throw r.error;return [p,!!r.data] as const;}));const r=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'super_admin'});if(r.error)throw r.error;return {permissions:Object.fromEntries(entries),owner:!!r.data};
});
export const saveNews=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((v:unknown)=>newsInput.parse(v)).handler(async({context,data})=>{
 for(const p of ['manage_notices',data.id?'edit':'create']){const r=await context.supabase.rpc('has_permission',{_user_id:context.userId,_permission:p});if(r.error||!r.data)throw new Error('সংবাদ সম্পাদনার অনুমতি নেই।');}
 for(const value of [data.source_url,data.featured_image])if(value)safeUrl(value);
 if(data.source_published_at&&!Number.isFinite(Date.parse(data.source_published_at)))throw new Error('উৎসের তারিখ সঠিক নয়।');
 const {id}=data; const row={title:data.title,body:data.body??null,summary:data.summary??null,category:data.category??null,subcategory:data.subcategory??null,source_name:data.source_name??null,source_url:data.source_url??null,source_published_at:data.source_published_at??null,featured_image:data.featured_image??null,image_alt:data.image_alt??null,image_caption:data.image_caption??null,seo_title:data.seo_title??null,seo_description:data.seo_description??null,...(data.slug?{slug:data.slug}:{}),location_tags:data.location_tags,keywords:data.keywords,ward_id:data.ward_id??null,village_id:data.village_id??null,is_featured:data.is_featured};const q=id?context.supabase.from('news').update(row).eq('id',id):context.supabase.from('news').insert({...row,is_published:false});const r=await q.select('id').single();if(r.error)throw new Error(r.error.message);return r.data;
});
export const newsAction=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((v:unknown)=>z.object({id:z.string().uuid(),action:z.enum(['publish','unpublish','review','reject','delete','archive']),reason:z.string().max(1000).optional()}).parse(v)).handler(async({context,data})=>{
 const {data:owner,error:roleError}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'super_admin'});if(roleError)throw roleError;
 const {data:allowed}=await context.supabase.rpc('has_permission',{_user_id:context.userId,_permission:'manage_notices'});if(!allowed)throw new Error('অনুমতি নেই।');
 if(data.action==='delete'){if(!owner)throw new Error('শুধু প্রধান প্রশাসক মুছতে পারেন।');if((data.reason??'').trim().length<10)throw new Error('কারণ অন্তত ১০ অক্ষরের হতে হবে।');const r=await context.supabase.from('news').delete().eq('id',data.id).select('id').single();if(r.error)throw new Error(r.error.message);return {ok:true};}
 const row=data.action==='publish'?{is_published:true}:data.action==='unpublish'?{is_published:false}:data.action==='archive'?{archived_at:new Date().toISOString()}:{workflow_state:data.action==='review'?'needs_review':'rejected'};
 if((data.action==='reject'||data.action==='review')&&!owner)throw new Error('শুধু প্রধান প্রশাসক পর্যালোচনা করবেন।');
 const r=await context.supabase.from('news').update(row).eq('id',data.id).select('id').single();if(r.error)throw new Error(r.error.message);return {ok:true};
});
export const collectNews=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async({context})=>{const r=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'super_admin'});if(r.error||!r.data)throw new Error('শুধু প্রধান প্রশাসক সংগ্রহ চালাতে পারেন।');const {runCollection}=await import('./collection.server');return runCollection();});
export const newsAutomationStatus = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async({context}) => {
 const role = await context.supabase.rpc('has_role', {_user_id:context.userId,_role:'super_admin'});
 if(role.error || !role.data) throw new Error('শুধু প্রধান প্রশাসক সেটিংস দেখবেন।');
 const settings = await context.supabase.from('news_automation').select('*').eq('id',true).single();
 if(settings.error) throw settings.error;
 const hasKey = Boolean(process.env['GEMINI_API_KEY']);
 const {lease_token, ...safeSettings} = settings.data;
 return {settings:safeSettings,hasKey,blocked:aiBlock(settings.data,hasKey)};
});
export const saveNewsAutomation = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((v:unknown) => automationInput.parse(v)).handler(async({context,data}) => {
 const role = await context.supabase.rpc('has_role', {_user_id:context.userId,_role:'super_admin'});
 if(role.error || !role.data) throw new Error('শুধু প্রধান প্রশাসক সেটিংস বদলাবেন।');
 const {resume, ...settings} = data;
 if(settings.provider === 'gemini_free' && (!settings.free_tier_confirmed || !settings.terms_confirmed || !process.env['GEMINI_API_KEY'])) throw new Error('Gemini চাবি, বিনামূল্যের সীমা ও ব্যবহারের শর্ত আগে নিশ্চিত করুন।');
 const result = await context.supabase.from('news_automation').update({...settings,...(resume ? {paused_reason:null} : {})}).eq('id',true).select('id').single();
 if(result.error) throw result.error;
 return {ok:true};
});
export const retryNewsDraft = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((v:unknown) => z.object({id:z.string().uuid()}).parse(v)).handler(async({context,data}) => {
 const result = await context.supabase.rpc('retry_news_ai', {_news_id:data.id});
 if(result.error) throw result.error;
 if(!result.data) throw new Error('এই খসড়া মানুষের সম্পাদিত, প্রকাশিত বা পুনরায় পাঠানোর উপযুক্ত নয়।');
 return {ok:true};
});
export const testNewsSource=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((v:unknown)=>z.object({id:z.string().uuid()}).parse(v)).handler(async({context,data})=>{
 const r=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'super_admin'});if(r.error||!r.data)throw new Error('অনুমতি নেই।');const s=await context.supabase.from('news_sources').select('*').eq('id',data.id).single();if(s.error)throw s.error;
 try{if(!s.data.feed_url)throw new Error('যাচাইকৃত RSS/Atom লিংক নেই।');const {fetchFeed}=await import('./feed.server');const items=await fetchFeed(s.data.feed_url);if(!items.length)throw new Error('বৈধ সংবাদ নেই।');const u=await context.supabase.from('news_sources').update({status:s.data.permission_confirmed?'active':'pending',last_test_at:new Date().toISOString(),last_error:s.data.permission_confirmed?null:'ফিড কাজ করছে; প্রকাশকের অনুমতি যাচাই বাকি।'}).eq('id',data.id);if(u.error)throw u.error;return {count:items.length};}catch(e){const message=e instanceof Error?e.message:'ফিড পরীক্ষা ব্যর্থ';await context.supabase.from('news_sources').update({status:'error',enabled:false,last_test_at:new Date().toISOString(),last_error:message}).eq('id',data.id);throw new Error(message);}
});
