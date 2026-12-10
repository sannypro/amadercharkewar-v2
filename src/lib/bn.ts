const digits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

export function bnNum(n: number | string | null | undefined): string {
  if (n === null || n === undefined) return "";
  return String(n).replace(/[0-9]/g, (d) => digits[Number(d)] ?? d);
}

export function bnDate(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("bn-BD", { year: "numeric", month: "long", day: "numeric" });
}

export function bnTaka(n: number | null | undefined): string {
  if (n === null || n === undefined) return "নথিভুক্ত নয়";
  return "৳ " + bnNum(Math.round(n).toLocaleString("en-IN"));
}

export const statusLabel: Record<string, string> = {
  submitted: "জমা হয়েছে",
  received: "গৃহীত হয়েছে",
  under_review: "পর্যালোচনাধীন",
  info_requested: "অতিরিক্ত তথ্য চাওয়া হয়েছে",
  forwarded: "কর্তৃপক্ষের কাছে পাঠানো হয়েছে",
  in_progress: "কাজ চলছে",
  resolved: "সমাধান হয়েছে",
  rejected: "প্রত্যাখ্যাত",
  archived: "আর্কাইভ",
};

export const verificationLabel: Record<string, string> = {
  unverified: "যাচাই করা হয়নি",
  preliminary: "প্রাথমিক (সরকারি উৎস)",
  verified: "যাচাইকৃত",
};

export const complaintCategories = [
  "রাস্তা ও অবকাঠামো",
  "ড্রেনেজ ও স্যানিটেশন",
  "শিক্ষা",
  "স্বাস্থ্যসেবা",
  "ভাতা ও সামাজিক সহায়তা",
  "জনসেবা",
  "অনিয়ম ও দুর্নীতির অভিযোগ",
  "জনপ্রতিনিধি",
  "পানি ও বিদ্যুৎ",
  "অন্যান্য",
];

export const questionStatusLabel: Record<string, string> = {
  new: "নতুন",
  under_review: "পর্যালোচনাধীন",
  draft_answer: "খসড়া উত্তর",
  awaiting_approval: "অনুমোদনের অপেক্ষায়",
  answered: "উত্তর দেওয়া হয়েছে",
  published: "প্রকাশিত",
  rejected: "প্রত্যাখ্যাত",
  archived: "আর্কাইভ",
};
