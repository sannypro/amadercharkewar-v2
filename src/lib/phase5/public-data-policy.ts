import { z } from 'zod';
export const civicReadSchema = z.object({
  scope: z.enum(['projects', 'project', 'representatives', 'representative', 'wards', 'ward', 'finance', 'contact']),
  id: z.string().uuid().optional(),
}).refine(v => !['project', 'representative', 'ward'].includes(v.scope) || !!v.id);
export type CivicRead = z.infer<typeof civicReadSchema>;
export type CivicScope = CivicRead['scope'];
export const civicTables: Record<CivicScope, readonly string[]> = {
  projects: ['projects', 'wards'], project: ['projects', 'updates'],
  representatives: ['representatives'], representative: ['representatives', 'terms'],
  wards: ['wards', 'villages', 'projects'], ward: ['wards', 'villages', 'projects'],
  finance: ['finance'], contact: ['settings'],
};
export const publicColumns = {
  projects: 'id,title,description,ward_id,allocation,released_amount,expenditure,verification_status,status,progress_percent,image_url,implementing_authority,source_url,latitude,longitude',
  representatives: 'id,name_bn,name_en,position,responsibilities,photo_url,biography',
  finance: 'id,title,kind,fiscal_year,amount,source_url,verification_status,is_published,workflow_state,scope_key',
  wards: 'id,number,name_bn', villages: 'id,slug,name_bn,ward_id',
  updates: 'id,project_id,title,description,progress_percent,update_date,image_url',
  terms: 'id,representative_id,position,term_start,term_end',
} as const;
