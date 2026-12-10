import {Link} from '@tanstack/react-router';
import {Container,PageHeader} from './SiteLayout';
import {type ContactText} from '@/lib/contact-content';
/** Exact pre-Phase-5 Contact markup; only text nodes are replaceable. */
export function ContactPageContent({text}:{text:ContactText}){return <>
 <PageHeader title={text.title}/>
 <Container>
  <div className="mx-auto max-w-3xl space-y-4 text-foreground/90 [&_h2]:mt-6 [&_h2]:text-xl [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc">
   <p>{text.intro_before}<Link to="/complaints/new" className="text-primary underline">{text.complaint_label}</Link>{text.intro_between}<Link to="/questions" className="text-primary underline">{text.question_label}</Link>{text.intro_after}</p>
   <p className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">{text.contact_text}</p>
   <p>{text.source_intro}<a className="text-primary underline" href="https://charkewarup.munshiganj.gov.bd" target="_blank" rel="noreferrer">{text.source_label}</a></p>
  </div>
 </Container>
 </>;}
