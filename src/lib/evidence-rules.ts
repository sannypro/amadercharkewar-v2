import { z } from 'zod';

export const complaintIdSchema = z.string().uuid();
export const staffEvidenceSchema = z.object({ complaintId: complaintIdSchema }).strict();
export const pinEvidenceSchema = z.object({
  trackingNo: z.string().trim().toUpperCase().regex(/^CK-\d{6}-[0-9A-F]{6}$/),
  pin: z.string().regex(/^[0-9]{4,8}$/),
}).strict();
export const uploadEvidenceSchema = pinEvidenceSchema.extend({
  fileName: z.string().min(1).max(255),
  contentType: z.enum(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  base64: z.string().max(Math.ceil(10 * 1024 * 1024 * 4 / 3) + 4),
});

/** Storage returns basenames; never interpret an entry as a caller-selected path. */
export function evidenceFilePath(complaintId: string, fileName: string): string {
  complaintIdSchema.parse(complaintId);
  if (!fileName || fileName === '.' || fileName === '..' || /[\\/\x00-\x1f\x7f]/.test(fileName)) {
    throw new Error('প্রমাণের ফাইল সঠিক নয়।');
  }
  return `${complaintId}/${fileName}`;
}