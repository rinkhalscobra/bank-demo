import type { SupabaseClient } from '@supabase/supabase-js';

export const KYC_DOCUMENT_URL_TTL = 300;

export type KycDocument = {
  label: string;
  path: string | null;
  url: string | null;
  error: string | null;
};

export type KycSubmission = {
  id: string;
  submitted_at: string;
  reviewed_at?: string | null;
  id_type?: string;
  nationality?: string;
  review_notes?: string;
  documents: KycDocument[];
};

/** Normalize legacy storage URLs without trusting their host, token or owner. */
export function getKycDocumentPath(value: unknown, userId: string, projectUrl: string): string | null {
  if (typeof value !== 'string' || !value.trim() || !userId) return null;
  let path = value.trim();
  if (/^https?:\/\//i.test(path)) {
    try {
      const url = new URL(path);
      if (url.origin !== new URL(projectUrl).origin) return null;
      const match = url.pathname.match(/^\/storage\/v1\/object\/(?:sign\/|public\/|authenticated\/)?kyc-documents\/(.+)$/);
      if (!match) return null;
      path = decodeURIComponent(match[1]);
    } catch { return null; }
  } else {
    path = path.replace(/^\/+/, '').replace(/^kyc-documents\//, '');
  }
  const parts = path.split('/');
  if (parts[0] !== userId || parts.length < 2 || /[\\\u0000-\u001f?#]/.test(path)
    || parts.some(part => !part || part === '.' || part === '..')) return null;
  return path;
}

export function isKycImage(path: string | null) {
  return Boolean(path && /\.(?:png|jpe?g|webp|gif|avif|bmp)$/i.test(path));
}

export async function loadKycDocuments(client: SupabaseClient, userId: string, projectUrl: string) {
  const { data, error } = await client.from('kyc_submissions')
    .select('id, user_id, submitted_at, reviewed_at, id_type, nationality, review_notes, id_front_url, id_back_url, selfie_url')
    .eq('user_id', userId).order('submitted_at', { ascending: false }).limit(10);
  if (error) throw new Error('Could not load KYC submissions. Check your access and try again.');

  const fieldLabels = [
    ['id_front_url', 'Identity document — front'],
    ['id_back_url', 'Identity document — back'],
    ['selfie_url', 'Selfie'],
  ] as const;
  const submissions: KycSubmission[] = (data || [])
    .filter(row => row.user_id === userId)
    .map(row => ({
      id: String(row.id), submitted_at: String(row.submitted_at || ''),
      reviewed_at: row.reviewed_at, id_type: row.id_type,
      nationality: row.nationality, review_notes: row.review_notes,
      documents: fieldLabels.filter(([field]) => Boolean(row[field])).map(([field, label]) => ({
        label, path: getKycDocumentPath(row[field], userId, projectUrl), url: null,
        error: getKycDocumentPath(row[field], userId, projectUrl) ? null : 'This document reference is invalid or belongs to another customer.',
      })),
    }));

  let storageError: string | null = null;
  const bucket = client.storage.from('kyc-documents');
  // Recover visible uploads even if an older submission saved no file references.
  if (!submissions.some(submission => submission.documents.length)) {
    const result = await bucket.list(userId, { limit: 100, sortBy: { column: 'created_at', order: 'desc' } });
    if (result.error) storageError = 'Could not read uploaded files. Check your KYC document permissions and refresh.';
    const files = (result.data || []).filter(file => file.id && file.name);
    if (files.length) submissions.unshift({
      id: 'stored-uploads', submitted_at: '', documents: files.map(file => ({
        label: file.name.startsWith('id-front') ? 'Identity document — front'
          : file.name.startsWith('id-back') ? 'Identity document — back'
          : file.name.startsWith('selfie') ? 'Selfie' : 'Uploaded document',
        path: getKycDocumentPath(`${userId}/${file.name}`, userId, projectUrl), url: null, error: null,
      })),
    });
  }

  const documents = submissions.flatMap(submission => submission.documents);
  const paths = [...new Set(documents.flatMap(document => document.path ? [document.path] : []))];
  if (paths.length) {
    const result = await bucket.createSignedUrls(paths, KYC_DOCUMENT_URL_TTL);
    const signed = new Map((result.data || []).map(file => [file.path, file]));
    documents.forEach(document => {
      if (!document.path) { document.error ||= 'This document reference is invalid.'; return; }
      const file = signed.get(document.path);
      if (!result.error && file?.signedUrl && !file.error) document.url = file.signedUrl;
      else document.error = 'Could not open this file. It may be missing, or your account may not have document access.';
    });
  }
  return { submissions, storageError };
}
