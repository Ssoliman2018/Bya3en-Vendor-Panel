'use client';

import Image from 'next/image';
import { type ReactNode, useRef, useState } from 'react';

import { Icon } from '@/components/Icon';
import { errorMessage } from '@/features/onboarding/api';
import type { ProductDraft } from '@/features/products/draft';
import { MAX_PHOTOS, MIN_PHOTOS, PHOTO_ACCEPT, uploadProductPhoto } from '@/features/products/photos';
import { decimalInput, discountHint, type DiscountLimits, merchantGets } from '@/lib/commission';
import { fmt } from '@/lib/format';

function PhotoPicker({
  merchantId,
  photos,
  onChange,
}: {
  merchantId: string;
  photos: string[];
  onChange: (photos: string[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const add = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    setError(null);
    const next = [...photos];
    try {
      for (const file of Array.from(files).slice(0, MAX_PHOTOS - photos.length)) {
        next.push(await uploadProductPhoto(merchantId, file));
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      onChange(next);
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  return (
    <div className="fl">
      <label>الصور</label>
      <div className="ph3">
        {photos.map((src, i) => (
          <span key={src} className="phs on" style={{ position: 'relative' }}>
            <span className="im" style={{ position: 'relative' }}>
              <Image src={src} alt="" fill sizes="84px" unoptimized style={{ objectFit: 'cover' }} />
            </span>
            <button
              type="button"
              className="phx"
              aria-label={`شيل صورة ${i + 1}`}
              onClick={() => onChange(photos.filter((p) => p !== src))}>
              <Icon name="x" />
            </button>
          </span>
        ))}
        {photos.length < MAX_PHOTOS ? (
          <button
            type="button"
            className="phs"
            disabled={busy}
            onClick={() => input.current?.click()}
            aria-label="ضيف صور">
            {busy ? <span className="spin2" /> : <Icon name="upload" />}
          </button>
        ) : null}
      </div>
      <input
        ref={input}
        type="file"
        accept={PHOTO_ACCEPT}
        multiple
        hidden
        onChange={(e) => void add(e.target.files)}
      />
      <div className={`h ${error ? 'err' : ''}`}>
        {error ?? `من ${MIN_PHOTOS} لـ ${MAX_PHOTOS} صور · JPG أو PNG أو WEBP · لحد 5 ميجا للصورة · أول صورة هي الغلاف`}
      </div>
    </div>
  );
}

const digits = (v: string) => v.replace(/\D/g, '');

/** Product fields shared by the first product page and the add-product window. */
export function ProductFields({
  value: d,
  onChange,
  merchantId,
  limits,
  category,
  idPrefix,
}: {
  value: ProductDraft;
  onChange: (patch: Partial<ProductDraft>) => void;
  merchantId: string;
  limits: DiscountLimits | null;
  category: ReactNode;
  idPrefix: string;
}) {
  const id = (k: string) => `${idPrefix}_${k}`;
  const price = Number(d.price || 0);
  const discount = d.discount === '' ? null : Number(d.discount);
  const hint = discountHint(discount, limits);

  return (
    <>
      <div className="fl">
        <label htmlFor={id('name')}>اسم المنتج</label>
        <input
          id={id('name')}
          value={d.name}
          onChange={(e) => onChange({ name: e.target.value })}
          placeholder="مثلاً: شنطة كروشيه قطن يدوي - بيج"
        />
      </div>
      <div className="fgrid">
        {category}
        <div className="fl">
          <label htmlFor={id('price')}>سعر البيع للعميل (EGP)</label>
          <input
            id={id('price')}
            className="ltr"
            dir="ltr"
            inputMode="numeric"
            value={d.price}
            onChange={(e) => onChange({ price: digits(e.target.value) })}
            placeholder="450"
          />
        </div>
        <div className="fl">
          <label htmlFor={id('discount')}>خصم بياعين (%)</label>
          <input
            id={id('discount')}
            className="ltr"
            dir="ltr"
            inputMode="decimal"
            value={d.discount}
            onChange={(e) => onChange({ discount: decimalInput(e.target.value) })}
            placeholder={limits ? `${limits.min} – ${limits.max}` : '10'}
          />
          <div className={`h ${hint ? 'err' : ''}`}>
            {hint ??
              (discount != null && price > 0
                ? `هتاخد ${fmt(merchantGets(price, discount))} EGP في القطعة`
                : limits
                  ? `من ${limits.min}% لـ ${limits.max}% في القسم ده`
                  : 'النسبة اللي بياعين بتاخدها من السعر')}
          </div>
        </div>
        <div className="fl">
          <label htmlFor={id('old')}>
            السعر قبل الخصم <small>(اختياري)</small>
          </label>
          <input
            id={id('old')}
            className="ltr"
            dir="ltr"
            inputMode="numeric"
            value={d.old}
            onChange={(e) => onChange({ old: digits(e.target.value) })}
          />
        </div>
        <div className="fl">
          <label htmlFor={id('stock')}>الكمية المتاحة</label>
          <input
            id={id('stock')}
            className="ltr"
            dir="ltr"
            inputMode="numeric"
            value={d.stock}
            onChange={(e) => onChange({ stock: digits(e.target.value) })}
            placeholder="10"
          />
        </div>
        <div className="fl">
          <label htmlFor={id('weight')}>الوزن بالكرتونة (كجم)</label>
          <input
            id={id('weight')}
            className="ltr"
            dir="ltr"
            inputMode="decimal"
            value={d.weight}
            onChange={(e) => onChange({ weight: decimalInput(e.target.value) })}
            placeholder="0.5"
          />
        </div>
        <div className="fl">
          <label htmlFor={id('length')}>المقاسات بالكرتونة (سم)</label>
          <div style={{ display: 'flex', gap: 6 }}>
            {(
              [
                ['length', 'طول'],
                ['width', 'عرض'],
                ['height', 'ارتفاع'],
              ] as const
            ).map(([k, label]) => (
              <input
                key={k}
                id={id(k)}
                aria-label={label}
                className="ltr"
                dir="ltr"
                inputMode="decimal"
                value={d[k]}
                onChange={(e) => onChange({ [k]: decimalInput(e.target.value) })}
                placeholder={label}
              />
            ))}
          </div>
        </div>
        <div className="fl">
          <label htmlFor={id('ship')}>نوع الشحن</label>
          <select
            id={id('ship')}
            value={d.shipType}
            onChange={(e) => onChange({ shipType: e.target.value as ProductDraft['shipType'] })}>
            <option value="standard">عادي</option>
            <option value="bulky">حجم كبير (عفش، أجهزة كبيرة)</option>
          </select>
        </div>
      </div>
      <div className="fl">
        <label htmlFor={id('desc')}>الوصف</label>
        <textarea
          id={id('desc')}
          rows={3}
          value={d.desc}
          onChange={(e) => onChange({ desc: e.target.value })}
          placeholder="الخامة، المقاس، الألوان المتاحة، طريقة الاستخدام…"
        />
      </div>
      <PhotoPicker merchantId={merchantId} photos={d.photos} onChange={(photos) => onChange({ photos })} />
    </>
  );
}
