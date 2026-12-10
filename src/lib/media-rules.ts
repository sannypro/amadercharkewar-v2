export const MEDIA_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];
export function validateMedia(file: { type: string; size: number }, imagesOnly = false) {
  if (!MEDIA_TYPES.includes(file.type) || (imagesOnly && !file.type.startsWith('image/'))) throw new Error('শুধু JPG/PNG/WebP/GIF ছবি' + (imagesOnly ? '' : ' বা PDF') + ' আপলোড করা যাবে।');
  if (file.size > 10 * 1024 * 1024) throw new Error('ফাইল সর্বোচ্চ 10MB হতে পারবে।');
}