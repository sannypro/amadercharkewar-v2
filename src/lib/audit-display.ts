export type AuditDetails = Record<string, unknown>;
const labels: Record<string, string> = {
  news: 'সংবাদ', notices: 'নোটিশ', projects: 'প্রকল্প', representatives: 'জনপ্রতিনিধি', financial_records: 'আর্থিক হিসাব', documents: 'নথি', pages: 'পেজ', homepage_sections: 'হোমপেজ', menu_items: 'মেনু', media: 'মিডিয়া', user_roles: 'ব্যবহারকারীর ভূমিকা', role_permissions: 'অনুমতি', website_content: 'ওয়েবসাইটের লেখা', villages: 'গ্রাম', wards: 'ওয়ার্ড', complaints: 'অভিযোগ', site_settings: 'সাইট সেটিংস', questions: 'প্রশ্ন', answers: 'উত্তর', announcements: 'ঘোষণা', profiles: 'ব্যবহারকারীর পরিচয়', complaint_notes: 'অভিযোগের অভ্যন্তরীণ নোট', complaint_reviews: 'অভিযোগ পর্যালোচনা', complaint_messages: 'অভিযোগের বার্তা', feature_flags: 'ওয়েবসাইট নিয়ন্ত্রণ', page_visibility: 'পেজ দৃশ্যমানতা',
  title: 'শিরোনাম', body: 'বিস্তারিত', featured_image: 'ছবি', is_published: 'প্রকাশের অবস্থা', is_featured: 'ফিচার্ড', archived_at: 'আর্কাইভের সময়', source_url: 'উৎস লিংক', status: 'অবস্থা', reason: 'কারণ', role: 'ভূমিকা', value: 'মান', published_value: 'প্রকাশিত লেখা', permission: 'অনুমতি', name_bn: 'বাংলা নাম', image_url: 'ছবি', photo_url: 'ছবি', label: 'নাম', url: 'লিংক', sort_order: 'ক্রম', enabled: 'সক্রিয়', description: 'বিবরণ', tracking_no: 'ট্র্যাকিং নম্বর',
};
const extraLabels: Record<string, string> = { title_bn: 'বাংলা শিরোনাম', title_en: 'ইংরেজি শিরোনাম', type: 'ধরন', start_at: 'শুরুর সময়', end_at: 'শেষের সময়', frequency: 'প্রদর্শনের নিয়ম', interval_hours: 'ঘণ্টার ব্যবধান', priority: 'অগ্রাধিকার', cta_label: 'বোতামের লেখা', cta_link: 'বোতামের লিংক', created_at: 'তৈরির সময়', updated_at: 'পরিবর্তনের সময়', updated_by: 'পরিবর্তনকারী', id: 'রেকর্ড পরিচয়', name: 'নাম', email: 'ইমেইল', amount: 'পরিমাণ', path: 'ফাইলের অবস্থান', mime_type: 'ফাইলের ধরন', file_size: 'ফাইলের আকার', alt_text: 'ছবির বর্ণনা', bucket: 'ফাইল সংগ্রহ', uploaded_by: 'আপলোডকারী', blocks: 'পেজের বিষয়বস্তু' };
export const auditLabel = (key: string) => labels[key] ?? extraLabels[key] ?? 'অতিরিক্ত তথ্য';
export function auditSummary(action: string, table: string) {
  const actions: Record<string, string> = { INSERT: 'যোগ করা হয়েছে', UPDATE: 'পরিবর্তন করা হয়েছে', DELETE: 'মুছে ফেলা হয়েছে', CONTENT_PUBLISH: 'লেখা প্রকাশ করা হয়েছে', CONTENT_DRAFT: 'লেখার খসড়া সংরক্ষণ করা হয়েছে', GRANT_ROLE: 'ভূমিকা দেওয়া হয়েছে', REVOKE_ROLE: 'ভূমিকা সরানো হয়েছে', CLAIM_SUPER_ADMIN: 'প্রধান প্রশাসকের দায়িত্ব নেওয়া হয়েছে', complaint_permanent_delete: 'অভিযোগ স্থায়ীভাবে মুছে ফেলা হয়েছে', question_permanent_delete: 'প্রশ্ন স্থায়ীভাবে মুছে ফেলা হয়েছে', LINK_COMPLAINT: 'অভিযোগ অ্যাকাউন্টে যুক্ত করা হয়েছে' };
  return `${labels[table] ?? 'তথ্য'} — ${actions[action] ?? 'কার্যক্রম সম্পন্ন হয়েছে'}`;
}
export function auditObject(value: unknown): AuditDetails {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as AuditDetails : {};
}
export function auditChanges(details: unknown): { key: string; before?: unknown; after?: unknown }[] {
  const d = auditObject(details);
  const diff = auditObject(d['diff']);
  if ('diff' in d) return Object.entries(diff).map(([key, value]) => { const change = auditObject(value); return { key, before: change['before'], after: change['after'] }; });
  return Object.entries(d).filter(([key]) => !['actor','pin_hash','client_hash','id','updated_by','created_by','uploaded_by'].includes(key)).map(([key, after]) => ({ key, after }));
}
export function auditValue(value: unknown): string {
  if (value == null || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'হ্যাঁ' : 'না';
  const values: Record<string, string> = { published: 'প্রকাশিত', draft: 'খসড়া', archived: 'আর্কাইভ', info: 'তথ্য', notice: 'নোটিশ', warning: 'সতর্কতা', emergency: 'জরুরি', maintenance: 'রক্ষণাবেক্ষণ', every_visit: 'প্রতিবার', once_visitor: 'প্রতি দর্শক একবার', once_session: 'প্রতি সেশনে একবার', interval: 'নির্দিষ্ট বিরতিতে', under_review: 'পর্যালোচনাধীন', submitted: 'জমা হয়েছে', resolved: 'সমাধান হয়েছে', rejected: 'প্রত্যাখ্যাত' };
  if (typeof value === 'string' && values[value]) return values[value];
  return typeof value === 'object' ? JSON.stringify(value) : String(value);
}
export const auditRole = (role: string) => ({ super_admin: 'প্রধান প্রশাসক', editor: 'সম্পাদক', content_editor: 'কনটেন্ট সম্পাদক', moderator: 'মডারেটর', complaint_reviewer: 'অভিযোগ পর্যালোচক', representative: 'জনপ্রতিনিধি', resident: 'বাসিন্দা' }[role] ?? 'অন্যান্য ভূমিকা');