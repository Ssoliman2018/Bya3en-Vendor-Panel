'use client';

import Image from 'next/image';
import { useState } from 'react';

import { Icon } from '@/components/Icon';
import { canAddFirstProduct, useMerchant } from '@/features/dashboard/MerchantFrame';
import { errorMessage, fetchReviewStatus, submitProduct } from '@/features/onboarding/api';
import { CATEGORY_NAMES, demoPhotos, FIRST_PRODUCT_EXAMPLE } from '@/features/onboarding/constants';
import { useOnboarding } from '@/features/onboarding/store';
import { commissionHint, commissionPct } from '@/lib/commission';
import { fmt } from '@/lib/format';

const digits = (v: string) => v.replace(/\D/g, '');

function Photo({ src, sizes }: { src: string; sizes: string }) {
  return (
    <span className="im" style={{ position: 'relative' }}>
      <Image src={src} alt="" fill sizes={sizes} style={{ objectFit: 'cover' }} />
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
  const { ready, own, state, go, toast, refresh } = useMerchant();
  const setFp = useOnboarding((s) => s.setFp);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { fp, biz, sub, review, submission, merchant } = state;
  const photos = demoPhotos(biz.cat);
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
  const customerPrice = +(fp.price || 0);
  const sellerPrice = +(fp.sellerPrice || 0);
  const rate = commissionPct(customerPrice, sellerPrice);
  const checks: [boolean, string][] = [
    [fp.name.trim().length >= 15, 'اسم واضح (15 حرف على الأقل)'],
    [fp.photos >= 3, `3 صور على الأقل (${fp.photos}/3)`],
    [customerPrice > 0, 'سعر العميل'],
    [sellerPrice > 0, 'سعر البيّاع'],
    [rate != null, 'عمولة البيّاع بين 2.5% و 15%'],
    [+fp.stock > 0, 'كمية في المخزون'],
    [fp.desc.trim().length >= 40, 'وصف فيه الخامة والمقاس (40 حرف على الأقل)'],
  ];
  const ok = checks.every(([v]) => v);
  const priceHint = commissionHint(customerPrice, sellerPrice);

  const send = async () => {
    if (!merchant || !ok) return;
    setBusy(true);
    setError(null);
    try {
      const s = await submitProduct(merchant.id, fp, photos.slice(0, fp.photos), retry);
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
          <div className="fl">
            <label htmlFor="fp_name">اسم المنتج</label>
            <input
              id="fp_name"
              value={fp.name}
              onChange={(e) => setFp({ name: e.target.value })}
              placeholder="مثلاً: شنطة كروشيه قطن يدوي - بيج"
            />
          </div>
          <div className="fgrid">
            <div className="fl">
              <label htmlFor="fp_cat">القسم</label>
              <input id="fp_cat" value={CATEGORY_NAMES[biz.cat] ?? biz.cat} disabled />
            </div>
            <div className="fl">
              <label htmlFor="fp_price">سعر العميل (EGP)</label>
              <input
                id="fp_price"
                className="ltr"
                dir="ltr"
                inputMode="numeric"
                value={fp.price}
                onChange={(e) => setFp({ price: digits(e.target.value) })}
                placeholder="450"
              />
            </div>
            <div className="fl">
              <label htmlFor="fp_seller">سعر البيّاع (EGP)</label>
              <input
                id="fp_seller"
                className="ltr"
                dir="ltr"
                inputMode="numeric"
                value={fp.sellerPrice ?? ''}
                onChange={(e) => setFp({ sellerPrice: digits(e.target.value) })}
                placeholder="405"
              />
              <div className={`h ${priceHint ? 'err' : ''}`}>
                {priceHint ??
                  (rate != null
                    ? `عمولة البيّاع: ${rate}% · ${fmt(customerPrice - sellerPrice)} EGP`
                    : 'فرق السعرين = عمولة البيّاع (2.5%–15%)')}
              </div>
            </div>
            <div className="fl">
              <label htmlFor="fp_old">
                السعر قبل الخصم <small>(اختياري)</small>
              </label>
              <input
                id="fp_old"
                className="ltr"
                dir="ltr"
                inputMode="numeric"
                value={fp.old}
                onChange={(e) => setFp({ old: digits(e.target.value) })}
              />
            </div>
            <div className="fl">
              <label htmlFor="fp_stock">الكمية المتاحة</label>
              <input
                id="fp_stock"
                className="ltr"
                dir="ltr"
                inputMode="numeric"
                value={fp.stock}
                onChange={(e) => setFp({ stock: digits(e.target.value) })}
                placeholder="10"
              />
            </div>
          </div>
          <div className="fl">
            <label htmlFor="fp_desc">الوصف</label>
            <textarea
              id="fp_desc"
              rows={3}
              value={fp.desc}
              onChange={(e) => setFp({ desc: e.target.value })}
              placeholder="الخامة، المقاس، الألوان المتاحة، طريقة الاستخدام…"
            />
          </div>
          <div className="fl">
            <label>الصور</label>
            <div className="ph3">
              {photos.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  className={`phs ${i < fp.photos ? 'on' : ''}`}
                  onClick={() => setFp({ photos: Math.min(photos.length, fp.photos + 1) })}
                  aria-label={`صورة ${i + 1}`}>
                  {i < fp.photos ? <Photo src={src} sizes="84px" /> : <Icon name="upload" />}
                </button>
              ))}
            </div>
            <div className="h">الرفع محاكاة · اضغط على المربع لإضافة صورة</div>
          </div>
          {error ? <div className="h err">{error}</div> : null}
          <div className="onbnav">
            <button type="button" className="wb g" onClick={() => setFp(FIRST_PRODUCT_EXAMPLE)}>
              املا مثال جاهز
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
              {fp.photos > 0 ? <Photo src={photos[0]} sizes="220px" /> : <span className="im" />}
              <b>{fp.name || 'اسم المنتج'}</b>
              <span className="num pvp">{fp.price ? `${fmt(+fp.price)} EGP` : '— EGP'}</span>
              {rate != null ? (
                <small className="mut">
                  عمولة البيّاع {rate}% · {fmt(customerPrice - sellerPrice)} EGP
                </small>
              ) : null}
              <small>بواسطة {biz.store}</small>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
