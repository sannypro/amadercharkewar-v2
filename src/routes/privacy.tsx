import { useContent } from '@/lib/cms/ContentProvider';
import { createFileRoute } from "@tanstack/react-router";
import { StaticPage, meta } from "@/components/site/StaticPage";

export const Route = createFileRoute("/privacy")({
  head: ({ matches }) => { const values = matches[0]?.loaderData as Record<string,string> | undefined; const text = (key: string, fallback: string) => values?.[key] ?? fallback; return meta(text("routes.privacy.001", "গোপনীয়তা নীতি"), text("routes.privacy.002", "আমাদের চরকেওয়ার কীভাবে আপনার তথ্য সংরক্ষণ ও সুরক্ষা করে।")); },
  component: () => { const text = useContent(); return (
    <StaticPage title={text("routes.privacy.003", "গোপনীয়তা নীতি")}>
      <h2>{text("routes.privacy.004", "আমরা কী তথ্য সংগ্রহ করি")}</h2>
      <ul>
        <li>{text("routes.privacy.005", "অভিযোগের শিরোনাম, বিবরণ, বিভাগ ও গ্রাম।")}</li>
        <li>{text("routes.privacy.006", "নাম গোপন না রাখলে — আপনার নাম ও ফোন নম্বর।")}</li>
        <li>{text("routes.privacy.007", "গোপন পিন, যা এনক্রিপ্ট (হ্যাশ) করে রাখা হয়; আমরা আসল পিন দেখতে পাই না।")}</li>
      </ul>
      <h2>{text("routes.privacy.008", "কারা দেখতে পারে")}</h2>
      <p>{text("routes.privacy.009", "অভিযোগকারীর ব্যক্তিগত তথ্য আলাদা সুরক্ষিত স্থানে রাখা হয় এবং শুধুমাত্র অনুমোদিত মডারেটর ও প্রধান প্রশাসক দেখতে পারেন। এটি কখনো জনসমক্ষে প্রকাশ হয় না।")}</p>
      <h2>{text("routes.privacy.010", "প্রকাশ")}</h2>
      <p>{text("routes.privacy.011", "আপনি সম্মতি দিলে এবং মডারেটর অনুমোদন করলেই শুধু অভিযোগের শিরোনাম ও বিবরণ প্রকাশিত হয়।")}</p>
    </StaticPage>
  ); },
});
