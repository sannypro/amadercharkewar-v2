import { supabase } from '@/integrations/supabase/client';
import { validateMedia } from './media-rules';

export function mediaPublicUrl(path: string) {
  return supabase.storage.from('media').getPublicUrl(path).data.publicUrl;
}
export async function mediaIsPublic() {
  const { data, error } = await supabase.rpc('media_bucket_is_public');
  if (error) throw error;
  return data === true;
}
export async function uploadMedia(file: File, imagesOnly = false) {
  validateMedia(file, imagesOnly);
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) throw new Error('আবার লগইন করুন।');
  const path = `${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const { error: uploadError } = await supabase.storage.from('media').upload(path, file, { contentType: file.type });
  if (uploadError) throw uploadError;
  const { data, error } = await supabase.from('media').insert({ bucket: 'media', path, title: file.name, mime_type: file.type, file_size: file.size, uploaded_by: auth.user.id }).select().single();
  if (error) {
    await supabase.storage.from('media').remove([path]);
    throw error;
  }
  return data;
}