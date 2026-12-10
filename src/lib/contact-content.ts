import { z } from 'zod';
export const CONTACT_DEFAULTS = {
 title:'যোগাযোগ',
 intro_before:'কোনো সমস্যা বা অভিযোগ জানাতে ',
 complaint_label:'অভিযোগ ফর্ম',
 intro_between:' এবং প্রশ্ন করতে ',
 question_label:'প্রশ্নোত্তর পাতা',
 intro_after:' ব্যবহার করুন।',
 contact_text:'প্ল্যাটফর্ম পরিচালনাকারীর সরাসরি যোগাযোগের ঠিকানা শীঘ্রই এখানে যুক্ত করা হবে।',
 source_intro:'ইউনিয়ন পরিষদের সরকারি তথ্যের জন্য সরকারি বাতায়ন দেখুন: ',
 source_label:'charkewarup.munshiganj.gov.bd',
};
export const contactTextSchema=z.object(Object.fromEntries(Object.keys(CONTACT_DEFAULTS).map(k=>[k,z.string().max(3000)])) as Record<keyof typeof CONTACT_DEFAULTS,z.ZodString>);
export type ContactText=z.infer<typeof contactTextSchema>;
export const CONTACT_SLUG='contact-page-content';
export function readContactText(blocks:unknown):ContactText{
 const value={...CONTACT_DEFAULTS};
 if(Array.isArray(blocks))for(const b of blocks)if(b&&typeof b.id==='string'&&typeof b.text==='string'&&b.id in value)value[b.id as keyof ContactText]=b.text;
 return value;
}
export function contactBlocks(value:ContactText){return Object.entries(value).map(([id,text])=>({id,type:'paragraph',text}));}
