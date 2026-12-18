'use client';

import Image from 'next/image';
import { useState } from 'react';

import { Icon } from '@/components/Icon';
import { canAddFirstProduct, useMerchant } from '@/features/dashboard/MerchantFrame';
import { errorMessage, fetchReviewStatus, submitProduct } from '@/features/onboarding/api';
import { CATEGORY_NAMES, FIRST_PRODUCT_EXAMPLE } from '@/features/onboarding/constants';
import { useOnboarding } from '@/features/onboarding/store';
import { draftChecks } from '@/features/products/draft';
import { ProductFields } from '@/features/products/ProductFields';
import { discountHint, merchantGets } from '@/lib/commission';
import { fmt } from '@/lib/format';

function Photo({ src, sizes }: { src: string; sizes: string }) {
  return (
    <span className="im" style={{ position: 'relative' }}>
      <Image src={src} alt="" fill sizes={sizes} unoptimized style={{ objectFit: 'cover' }} />
    </span>
  );
}

/** The guided first product and its review belong to the merchant registered here, not the demo picker. */
export function OwnOnly() {
  const { go } = useMerchant();
  return (
    <div className="wc">
      أول منتج ومراجعته بيظهروا لحسابك اللي سجّلته بس.{' '}
      <button type="button" className="wb p sm" onClick={() => go('products')}>
        منتجاتي
      </button>
    </div>
  );
}

/** Prototype `X.pages.first` — step 6, the guided first product. */
export function FirstProductPage() {
  const { ready, own, state, dash, go, toast, refresh } = useMerchant();
  const setFp = useOnboarding((s) => s.setFp);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { fp, biz, sub, review, submission, merchant } = state;
  const retry = review?.productStatus === 'rejected' ? (submission?.id ?? null) : null;

  if (!ready) return null;
  if (!own) return <OwnOnly />;
  if (!canAddFirstProduct(state))
    return (
      <div className="wc">
        منتجك الأول اتبعت خلاص.{' '}
        <button type="button" className="wb p sm" onClick={() => go('review')}>
          تابع المراجعة
        </button>
      </div>
    );

  const limit = sub ? (sub.limit ?? '∞') : '—';
  const used = (review?.liveCount ?? 0) + (review?.productStatus === 'under_review' ? 1 : 0);
  const cat = dash.categories.find((c) => c.id === biz.cat);
  const limits = cat ? { min: cat.minDiscount, max: cat.maxDiscount } : null;
  const checks = draftChecks(fp, limits);
  const ok = checks.every(([v]) => v);
  const gets =
    fp.price && fp.discount !== '' && !discountHint(+fp.discount, limits) ? merchantGets(+fp.price, +fp.discount) : null;

  const send = async () => {
    if (!merchant || !ok) return;
    setBusy(true);
    setError(null);
    try {
      const s = await submitProduct(merchant.id, fp, retry);
      const r = await fetchReviewStatus(merchant.id).catch(() => null);
      useOnboarding.getState().set({ submission: s, ...(r ? { review: r } : {}) });
      void refresh();
      go('review');
      toast('المنتج اتبعت للمراجعة · ظاهر للإدارة في «مراجعة منتجات التجار»');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      // The page stays mounted (hidden) after navigating away, so it must not keep the busy state.
      setBusy(false);
    }
  };

  return (
    <>
      <div className="phead">
        <div>
          <h2>{retry ? 'عدّل منتجك' : 'أضف أول منتج'}</h2>
          <p>المنتج هيتبعت لفريق بياعين يراجعه قبل ما يظهر للعملاء.</p>
        </div>
        <div className="acts">
          <span className="limchip">
            <Icon name="box" />
            هيبقى <b className="num">{used + 1}</b> من <b className="num">{limit}</b> في باقتك
          </span>
        </div>
      </div>

      {retry && review?.rejectionReason ? (
        <div className="note err" style={{ marginBottom: 14 }}>
          <b>ملاحظة بياعين:</b> {review.rejectionReason}
        </div>
      ) : null}

      <div className="g g3">
        <div className="wc span2">
          {merchant ? (
            <ProductFields
              value={fp}
              onChange={setFp}
              merchantId={merchant.id}
              limits={limits}
              idPrefix="fp"
              category={
                <div className="fl">
                  <label htmlFor="fp_cat">القسم</label>
                  <input id="fp_cat" value={cat?.name ?? CATEGORY_NAMES[biz.cat] ?? biz.cat} disabled />
                </div>
              }
            />
          ) : null}
          {error ? <div className="h err">{error}</div> : null}
          <div className="onbnav">
            <button type="button" className="wb g" onClick={() => setFp(FIRST_PRODUCT_EXAMPLE)}>
              املا مثال جاهز (من غير صور)
            </button>
            <button type="button" className="wb p xl" onClick={send} disabled={!ok || busy}>
              {busy ? <span className="spin2" /> : <Icon name="check" />}
              {retry ? 'ابعت التعديل للمراجعة' : 'ابعت للمراجعة'}
            </button>
          </div>
        </div>

        <div>
          <div className="wc">
            <h3>قبل ما تبعت</h3>
            <ul className="ck">
              {checks.map(([v, label]) => (
                <li key={label} className={v ? 'ok' : ''}>
                  <Icon name={v ? 'check' : 'clock'} />
                  {label}
                </li>
              ))}
            </ul>
            <p className="cap mt">بياعين بتراجع: وضوح الصور، دقة الوصف، معقولية السعر، والمنتجات الممنوعة.</p>
          </div>
          <div className="wc mt">
            <h3>هيظهر للعملاء كده</h3>
            <div className="pvw">
              {fp.photos[0] ? <Photo src={fp.photos[0]} sizes="220px" /> : <span className="im" />}
              <b>{fp.name || 'اسم المنتج'}</b>
              <span className="num pvp">{fp.price ? `${fmt(+fp.price)} EGP` : '— EGP'}</span>
              {gets != null ? <small className="mut">هتاخد {fmt(gets)} EGP في القطعة</small> : null}
              <small>بواسطة {biz.store}</small>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
