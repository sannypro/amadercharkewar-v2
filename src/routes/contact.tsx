import { publicReadOptions, publicReadSignal } from "@/lib/public-read-policy";
import {createFileRoute} from '@tanstack/react-router';
import {queryOptions,useSuspenseQuery} from '@tanstack/react-query';
import {getContactText} from '@/lib/contact-content.functions';
import {CONTACT_DEFAULTS} from '@/lib/contact-content';
import {ContactPageContent} from '@/components/site/ContactPageContent';
import {meta} from '@/components/site/StaticPage';
import {useContent} from '@/lib/cms/ContentProvider';
import type {ContactText} from '@/lib/contact-content';
const contactQuery=queryOptions({...publicReadOptions,queryKey:['contact-public-text'],queryFn:({signal})=>getContactText({signal:publicReadSignal(signal)})});
export const Route=createFileRoute('/contact')({
 loader:({context})=>context.queryClient.ensureQueryData(contactQuery),
 head:({ matches }) =>{ const values = matches[0]?.loaderData as Record<string,string> | undefined; const text = (key: string, fallback: string) => values?.[key] ?? fallback; return meta(text("routes.contact.001", "যোগাযোগ"),text("routes.contact.002", "আমাদের চরকেওয়ার প্ল্যাটফর্মের সাথে যোগাযোগের উপায়।")); },
 errorComponent:()=> <ContactPageContent text={CONTACT_DEFAULTS}/>,
 notFoundComponent:()=> <ContactPageContent text={CONTACT_DEFAULTS}/>,
 component:Contact,
});
function Contact(){const {data}=useSuspenseQuery(contactQuery);const copy=useContent();const text={...data};Object.keys(text).forEach((key,index)=>{const field=key as keyof ContactText;text[field]=copy(`lib.contact.content.${String(index+1).padStart(3,'0')}`,data[field]);});return <ContactPageContent text={text}/>;}
