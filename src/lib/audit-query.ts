import { supabase } from '@/integrations/supabase/client';
import { auditObject } from './audit-display';

export async function loadAudit(limit = 100) {
  const { data, error } = await supabase.from('audit_logs').select('id,actor_id,action,table_name,record_id,details,created_at').order('created_at', { ascending: false }).order('id', { ascending: false }).limit(limit);
  if (error) throw error;
  const ids = [...new Set((data ?? []).flatMap(row => row.actor_id ? [row.actor_id] : []))];
  const [profiles, roles] = ids.length ? await Promise.all([
    supabase.from('profiles').select('id,display_name,email').in('id', ids),
    supabase.from('user_roles').select('user_id,role').in('user_id', ids),
  ]) : [{ data: [], error: null }, { data: [], error: null }];
  if (profiles.error) throw profiles.error;
  if (roles.error) throw roles.error;
  return (data ?? []).map(row => {
    const saved = auditObject(auditObject(row.details)['actor']);
    const p = profiles.data?.find(p => p.id === row.actor_id);
    return { ...row, actor: {
      name: typeof saved['name'] === 'string' ? saved['name'] : p?.display_name,
      email: typeof saved['email'] === 'string' ? saved['email'] : p?.email,
      roles: Array.isArray(saved['roles']) ? saved['roles'].map(String) : roles.data?.filter(r => r.user_id === row.actor_id).map(r => r.role) ?? [],
    } };
  });
}