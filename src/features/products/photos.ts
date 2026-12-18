import { getSupabaseBrowser } from '@/lib/supabase';

const BUCKET = 'product_images';
const MAX_BYTES = 5 * 1024 * 1024;
const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

export const PHOTO_ACCEPT = Object.keys(EXT).join(',');
export const MIN_PHOTOS = 3;
export const MAX_PHOTOS = 6;

/** Uploads into merchants/<merchant id>/ (the only folder a merchant may write) and returns the public URL. */
export async function uploadProductPhoto(merchantId: string, file: File): Promise<string> {
  const ext = EXT[file.type];
  if (!ext) throw new Error('photo_type');
  if (file.size > MAX_BYTES) throw new Error('photo_size');
  const path = `merchants/${merchantId}/${crypto.randomUUID()}.${ext}`;
  const storage = getSupabaseBrowser().storage.from(BUCKET);
  const { error } = await storage.upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new Error('photo_upload');
  return storage.getPublicUrl(path).data.publicUrl;
}
