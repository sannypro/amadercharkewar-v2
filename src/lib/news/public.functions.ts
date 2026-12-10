import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { z } from 'zod';
export const getPublicNews=createServerFn({method:'GET'}).inputValidator((v:unknown)=>z.object({slug:z.string().max(200)}).parse(v)).handler(async({data})=>{
 const key=process.env['SUPABASE_PUBLISHABLE_KEY'];const url=process.env['SUPABASE_URL'];if(!key||!url)throw new Error('News configuration unavailable');
 const db=createClient<Database>(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>{const h=new Headers(init?.headers);if(h.get('Authorization')===`Bearer ${key}`)h.delete('Authorization');h.set('apikey',key);return fetch(input,{...init,headers:h});}}});
 const n=await db.from('news').select('*').eq('slug',data.slug).eq('is_published',true).is('archived_at',null).maybeSingle();if(n.error)throw n.error;
 if(!n.data){const r=await db.from('news_redirects').select('news_id').eq('old_slug',data.slug).maybeSingle();if(r.error)throw r.error;if(r.data){const target=await db.from('news').select('slug').eq('id',r.data.news_id).eq('is_published',true).maybeSingle();return {news:null,redirect:target.data?.slug??null,related:[]};}}
 const related=await db.from('news').select('id,title,slug').eq('is_published',true).is('archived_at',null).neq('id',n.data?.id??'00000000-0000-0000-0000-000000000000').order('published_at',{ascending:false}).limit(4);if(related.error)throw related.error;
 return {news:n.data,redirect:null,related:related.data};
});