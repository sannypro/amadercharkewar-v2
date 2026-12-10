import {useState} from 'react';
import {useQuery,useQueryClient} from '@tanstack/react-query';
import {useServerFn} from '@tanstack/react-start';
import {getContactEditor,saveContactText} from '@/lib/contact-content.functions';
import {CONTACT_DEFAULTS,type ContactText} from '@/lib/contact-content';
import {ContactPageContent} from '@/components/site/ContactPageContent';
import {Button} from '@/components/ui/button';
import {Textarea} from '@/components/ui/textarea';
import {Eye,Save,Send,LoaderCircle} from 'lucide-react';
import {toast} from 'sonner';
import { PUBLIC_CONTENT_KEYS } from '@/lib/public-queries';
const labels:Record<keyof ContactText,string>={title:'পাতার শিরোনাম',intro_before:'ভূমিকা — প্রথম অংশ',complaint_label:'অভিযোগ লিংকের লেখা',intro_between:'ভূমিকা — মাঝের অংশ',question_label:'প্রশ্নোত্তর লিংকের লেখা',intro_after:'ভূমিকা — শেষ অংশ',contact_text:'যোগাযোগ তথ্যের লেখা',source_intro:'সরকারি তথ্যের পরিচিতি',source_label:'সরকারি লিংকের লেখা'};
export function ContactContentEditor(){const get=useServerFn(getContactEditor),save=useServerFn(saveContactText),qc=useQueryClient();const query=useQuery({queryKey:['contact-content-editor'],queryFn:()=>get()});const [edits,setEdits]=useState<Partial<ContactText>>({}),[preview,setPreview]=useState(false),[busy,setBusy]=useState(false);const text={...CONTACT_DEFAULTS,...query.data?.draft,...edits};async function submit(publish:boolean){setBusy(true);try{await save({data:{text,publish}});toast.success(publish?'যোগাযোগ পাতার লেখা প্রকাশিত হয়েছে।':'খসড়া সংরক্ষিত হয়েছে।');await query.refetch();setEdits({});if(publish)await Promise.all(PUBLIC_CONTENT_KEYS.map(queryKey => qc.invalidateQueries({queryKey})));}catch(e){toast.error(e instanceof Error?e.message:'সংরক্ষণ হয়নি।');}finally{setBusy(false);}}
 if(query.isLoading)return <LoaderCircle className="animate-spin" aria-label="লোড হচ্ছে"/>;
 if(query.isError)return <div role="alert"><p>সম্পাদনার তথ্য লোড হয়নি।</p><Button onClick={()=>query.refetch()}>আবার চেষ্টা করুন</Button></div>;
 return <div className="space-y-5"><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={()=>setPreview(!preview)}><Eye/>{preview?'সম্পাদনায় ফিরুন':'প্রিভিউ'}</Button><Button disabled={busy} onClick={()=>submit(false)}>{busy?<LoaderCircle className="animate-spin"/>:<Save/>}খসড়া সংরক্ষণ</Button><Button disabled={busy} onClick={()=>submit(true)}><Send/>প্রকাশ করুন</Button></div>{preview?<ContactPageContent text={text}/>:<div className="grid gap-4 sm:grid-cols-2">{Object.entries(labels).map(([k,label])=><label key={k} className="block text-sm font-medium">{label}<Textarea aria-label={label} maxLength={3000} value={text[k as keyof ContactText]} onChange={e=>setEdits({...edits,[k]:e.target.value})}/></label>)}</div>}</div>;
}
