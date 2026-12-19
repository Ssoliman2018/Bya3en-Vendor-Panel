import { getSupabaseBrowser } from '@/lib/supabase';

const BUCKET = 'merchant_documents';
const MAX_BYTES = 10 * 1024 * 1024;
const EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
};

export const DOC_ACCEPT = Object.keys(EXT).join(',');

export type UploadedDoc = { path: string; name: string };

/** Uploads into the private bucket, in the signed-in user's own folder (<auth user id>/). */
export async function uploadMerchantDocument(file: File): Promise<UploadedDoc> {
  const ext = EXT[file.type];
  if (!ext) throw new Error('doc_type');
  if (file.size > MAX_BYTES) throw new Error('doc_size');
  const client = getSupabaseBrowser();
  const { data } = await client.auth.getSession();
  const uid = data.session?.user.id;
  if (!uid) throw new Error('not_authenticated');
  const path = `${uid}/${crypto.randomUUID()}.${ext}`;
  const { error } = await client.storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new Error('doc_upload');
  return { path, name: file.name.slice(0, 200) };
}

export type DocStatus = 'missing' | 'pending' | 'approved' | 'rejected';

export type MyDocuments = {
  dueAt: string | null;
  missing: number;
  overdue: boolean;
  docs: {
    kind: string;
    name: string;
    hint: string | null;
    due: 'signup' | 'later';
    status: DocStatus;
    reason: string | null;
    fileName: string | null;
    uploadedAt: string | null;
  }[];
};

export async function fetchMyDocuments(): Promise<MyDocuments> {
  const { data, error } = await getSupabaseBrowser().rpc('merchant_my_documents');
  if (error) throw error;
  return data as MyDocuments;
}

export async function submitDocument(kind: string, doc: UploadedDoc) {
  const { error } = await getSupabaseBrowser().rpc('merchant_upload_document', {
    p_kind: kind,
    p_path: doc.path,
    p_file_name: doc.name,
  });
  if (error) throw error;
}
