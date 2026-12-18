'use client';

import { useCallback, useEffect, useState } from 'react';

import { Icon } from '@/components/Icon';
import { Pill, type PillColor } from '@/components/ui';
import { useMerchant } from '@/features/dashboard/MerchantFrame';
import {
  DOC_ACCEPT,
  type DocStatus,
  fetchMyDocuments,
  type MyDocuments,
  submitDocument,
  uploadMerchantDocument,
} from '@/features/documents/api';
import { errorMessage } from '@/features/onboarding/api';

const STATUS: Record<DocStatus, [string, PillColor]> = {
  missing: ['لسه ما اترفعش', 'gray'],
  pending: ['بيتراجع', 'amber'],
  approved: ['اتوافق عليه', 'green'],
  rejected: ['مرفوض · ارفعه تاني', 'red'],
};

function daysLeft(iso: string) {
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);
}

/** Loads the merchant's documents; `null` while loading, and for the demo merchants. */
export function useMyDocuments(enabled: boolean) {
  const [docs, setDocs] = useState<MyDocuments | null>(null);
  const load = useCallback(async () => {
    try {
      setDocs(await fetchMyDocuments());
    } catch {
      setDocs(null);
    }
  }, []);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    fetchMyDocuments()
      .then((d) => alive && setDocs(d))
      .catch(() => alive && setDocs(null));
    return () => {
      alive = false;
    };
  }, [enabled]);
  return { docs, reload: load };
}

/** Home banner while documents are missing or rejected. */
export function DocumentsNotice() {
  const { own, go } = useMerchant();
  const { docs } = useMyDocuments(own);
  if (!docs || docs.missing === 0) return null;
  const left = docs.dueAt ? daysLeft(docs.dueAt) : null;
  return (
    <div className={`note ${docs.overdue ? 'err' : 'warn'}`} style={{ marginBottom: 14 }}>
      <b>{docs.overdue ? 'منتجاتك مستخبية وتسويتك متوقفة:' : 'كمّل مستنداتك:'}</b>{' '}
      {docs.overdue
        ? `ناقصك ${docs.missing} مستند والمهلة خلصت. ارفعهم وهترجع تظهر أول ما يتراجعوا.`
        : `ناقصك ${docs.missing} مستند${left != null ? `، فاضل ${Math.max(left, 0)} يوم` : ''}.`}{' '}
      <button type="button" className="wb p sm" onClick={() => go('documents')}>
        مستنداتي
      </button>
    </div>
  );
}

export function DocumentsPage() {
  const { ready, own, toast } = useMerchant();
  const { docs, reload } = useMyDocuments(own);
  const [busy, setBusy] = useState<string | null>(null);

  if (!ready) return null;
  if (!own) return <div className="wc">المستندات بتظهر لحسابك اللي سجّلته بس.</div>;
  if (!docs) return <div className="wc">بنحمّل مستنداتك…</div>;

  const upload = async (kind: string, file: File | undefined) => {
    if (!file) return;
    setBusy(kind);
    try {
      await submitDocument(kind, await uploadMerchantDocument(file));
      await reload();
      toast('المستند اترفع · فريق بياعين هيراجعه');
    } catch (e) {
      toast(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const left = docs.dueAt ? daysLeft(docs.dueAt) : null;

  return (
    <>
      <div className="phead">
        <div>
          <h2>مستنداتي</h2>
          <p>المستندات بيشوفها فريق بياعين بس، عشان التحقق من نشاطك.</p>
        </div>
      </div>

      {docs.missing === 0 ? (
        <div className="note ok" style={{ marginBottom: 14 }}>
          <b>مستنداتك كاملة.</b> اللي لسه بيتراجع هيوصلك رده هنا.
        </div>
      ) : docs.overdue ? (
        <div className="note err" style={{ marginBottom: 14 }}>
          <b>المهلة خلصت:</b> منتجاتك مستخبية من العملاء وتسويتك متوقفة لحد ما ترفع المستندات الناقصة.
        </div>
      ) : (
        <div className="note warn" style={{ marginBottom: 14 }}>
          <b>
            ناقصك {docs.missing} مستند{left != null ? ` · فاضل ${Math.max(left, 0)} يوم` : ''}.
          </b>{' '}
          لو المهلة خلصت ومستند لسه ناقص أو مرفوض، منتجاتك هتستخبى وتسويتك هتتوقف لحد ما تكمّلهم.
        </div>
      )}

      <div className="wc">
        <div className="doclist">
          {docs.docs.map((d) => {
            const [label, color] = STATUS[d.status];
            const canUpload = d.status === 'missing' || d.status === 'rejected';
            return (
              <div key={d.kind} className={`doc ${d.status === 'approved' ? 'up' : ''}`}>
                <Icon name={d.status === 'approved' ? 'check' : 'doc'} />
                <span className="dmain">
                  <b>{d.name}</b>
                  <small>
                    {d.fileName ?? d.hint ?? ''}
                    {d.due === 'signup' ? ' · مطلوب في التسجيل' : ''}
                  </small>
                  {d.status === 'rejected' && d.reason ? (
                    <small className="bad">سبب الرفض: {d.reason}</small>
                  ) : null}
                </span>
                <span className="dside">
                  <Pill text={label} color={color} />
                  {canUpload ? (
                    <label className="wb p sm" aria-busy={busy === d.kind} style={{ cursor: 'pointer' }}>
                      {busy === d.kind ? <span className="spin2" /> : <Icon name="upload" />}
                      {d.status === 'rejected' ? 'ارفع تاني' : 'ارفع'}
                      <input
                        type="file"
                        accept={DOC_ACCEPT}
                        hidden
                        disabled={busy !== null}
                        onChange={(e) => {
                          void upload(d.kind, e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  ) : null}
                </span>
              </div>
            );
          })}
        </div>
        <p className="cap mt">صورة واضحة (JPG أو PNG أو WEBP) أو PDF، لحد 10 ميجا للملف.</p>
      </div>
    </>
  );
}
