import { useEffect, useState } from 'react';
import { AlertCircle, ExternalLink, FileText, RefreshCw, ShieldCheck } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { isKycImage, loadKycDocuments, type KycSubmission } from '../../lib/kycDocuments';

type State = { userId: string; loading: boolean; submissions: KycSubmission[]; error: string | null };

export default function KycDocumentsPanel({ userId }: { userId: string }) {
  const [refresh, setRefresh] = useState(0);
  const [state, setState] = useState<State>({ userId, loading: true, submissions: [], error: null });
  useEffect(() => {
    let active = true;
    setState({ userId, loading: true, submissions: [], error: null });
    void loadKycDocuments(supabase, userId, import.meta.env.VITE_SUPABASE_URL)
      .then(({ submissions, storageError }) => {
        if (active) setState({ userId, loading: false, submissions, error: storageError });
      })
      .catch(() => {
        if (active) setState({ userId, loading: false, submissions: [], error: 'Could not load KYC documents. Check your access and refresh.' });
      });
    // Signed links expire after five minutes. Refresh before that happens.
    const timer = window.setInterval(() => setRefresh(value => value + 1), 240_000);
    return () => { active = false; window.clearInterval(timer); };
  }, [userId, refresh]);

  const loading = state.userId !== userId || state.loading;
  const submissions = state.userId === userId ? state.submissions : [];
  return <section className="rounded-2xl border border-[#6B0F14]/14 bg-white p-5 shadow-sm" aria-labelledby="kyc-documents-title">
    <header className="mb-5 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h2 id="kyc-documents-title" className="flex items-center gap-2 text-lg font-semibold text-slate-950"><ShieldCheck size={21} />KYC documents</h2>
        <p className="mt-1 text-sm text-slate-500">Review the customer's identity documents and selfie. The latest ten submissions are shown.</p>
      </div>
      <button type="button" className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-sm font-medium" onClick={() => setRefresh(value => value + 1)} disabled={loading}>
        <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />Refresh documents
      </button>
    </header>
    {state.userId === userId && state.error && <p role="alert" className="mb-4 flex items-start gap-2 rounded-xl bg-amber-50 p-4 text-sm text-amber-900"><AlertCircle size={18} className="shrink-0" />{state.error}</p>}
    {loading ? <p role="status" className="py-8 text-center text-sm text-slate-500">Loading KYC documents…</p> : submissions.length === 0 ?
      <div className="rounded-xl border border-dashed border-slate-200 p-6 text-sm text-slate-500">
        <p className="font-medium text-slate-800">No KYC submissions or uploads are visible for this customer.</p>
        <p className="mt-2">An approved KYC status alone does not confirm that documents were uploaded.</p>
      </div> : <div className="space-y-6">{submissions.map(submission => <article key={submission.id} className="rounded-xl border border-slate-200 p-4">
        <div className="mb-4 flex flex-wrap justify-between gap-2 text-sm">
          <strong className="text-slate-900">{submission.id === 'stored-uploads' ? 'Stored uploads — no linked submission' : (submission.id_type || 'Identity verification').replace(/_/g, ' ')}</strong>
          <span className="text-slate-500">{submission.submitted_at && new Date(submission.submitted_at).toLocaleString()}</span>
        </div>
        {submission.nationality && <p className="mb-3 text-sm text-slate-600">Nationality: {submission.nationality}</p>}
        {submission.review_notes && <p className="mb-3 whitespace-pre-wrap text-sm text-slate-600">Review notes: {submission.review_notes}</p>}
        {submission.documents.length === 0 ? <p className="text-sm text-slate-500">No document references were saved with this submission.</p> :
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{submission.documents.map((document, index) => <div key={`${document.path || index}-${document.label}`} className="overflow-hidden rounded-xl border border-slate-200">
            <p className="border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-900">{document.label}</p>
            {document.url ? <>
              {isKycImage(document.path) ? <a href={document.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${document.label}`}><img src={document.url} alt={document.label} referrerPolicy="no-referrer" className="h-48 w-full bg-slate-50 object-contain p-2" /></a> : <div className="flex h-40 items-center justify-center bg-slate-50"><FileText size={40} className="text-slate-400" /></div>}
              <a href={document.url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 border-t border-slate-100 px-4 py-3 text-sm font-semibold text-[#6B0F14]">Open document<ExternalLink size={15} /></a>
            </> : <p role="alert" className="p-4 text-sm text-amber-800">{document.error || 'Document unavailable. Refresh to try again.'}</p>}
          </div>)}</div>}
      </article>)}</div>}
  </section>;
}
