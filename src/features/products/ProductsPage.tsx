'use client';

import Image from 'next/image';
import { useState } from 'react';

import { Icon } from '@/components/Icon';
import { Pill, Table, Toggle } from '@/components/ui';
import { UpgradeHint, useAddProduct } from '@/features/dashboard/common';
import {
  canEditPrice,
  canPublish,
  type DashProduct,
  live,
  packageLimit,
  updateProduct,
} from '@/features/dashboard/data';
import { useMerchant } from '@/features/dashboard/MerchantFrame';
import { errorMessage } from '@/features/onboarding/api';
import { decimalInput, discountHint, merchantGets } from '@/lib/commission';
import { dShort, fmt } from '@/lib/format';

function SubmissionStatus({ p }: { p: DashProduct }) {
  if (p.status === 'under_review' || p.status === 'draft') return <Pill text="بيتراجع" color="amber" icon="clock" />;
  if (p.status === 'rejected')
    return (
      <>
        <Pill text="اترفض" color="red" icon="x" />
        <div className="mut" style={{ fontSize: 11 }}>
          {p.note}
        </div>
      </>
    );
  return <Pill text="اتوافق وظاهر" color="green" icon="check" />;
}

/** Inline price/stock editor; commits on blur or Enter like the prototype's `change` handler. */
function CellInput({
  value,
  label,
  max,
  disabled,
  decimal = false,
  onCommit,
}: {
  value: number;
  label: string;
  max: number;
  disabled: boolean;
  decimal?: boolean;
  onCommit: (v: number) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState(String(value));
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    setDraft(String(value));
  }
  return (
    <input
      className="cell"
      value={draft}
      inputMode={decimal ? 'decimal' : 'numeric'}
      aria-label={label}
      disabled={disabled}
      onChange={(e) => setDraft(decimal ? decimalInput(e.target.value) : e.target.value.replace(/\D/g, ''))}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      onBlur={async () => {
        const v = Number(draft);
        const saved = draft !== '' && v !== value && v <= max && (await onCommit(v));
        if (!saved) setDraft(String(value));
      }}
    />
  );
}

/** Prototype `pages.products` (M02). */
export function ProductsPage() {
  const { ready, dash, own, merchantId, refresh, toast } = useMerchant();
  const addProduct = useAddProduct();
  if (!ready) return null;
  const s = dash.subscription;
  const L = live(dash);
  const subs = dash.products.filter((p) => p.code);
  const cp = canPublish(dash, own);
  const used = dash.products.filter((p) => p.status !== 'rejected').length;
  const lim = packageLimit(dash);
  const active = dash.merchant.status === 'active';
  const priceOk = canEditPrice(dash);

  const save = async (p: DashProduct, patch: Parameters<typeof updateProduct>[2], msg: string) => {
    try {
      await updateProduct(merchantId, p.id, patch);
      await refresh();
      toast(msg);
      return true;
    } catch (e) {
      toast(errorMessage(e));
      await refresh();
      return false;
    }
  };

  return (
    <>
      <div className="phead">
        <div>
          <h2>منتجاتي</h2>
          <p>إنت بتتحكم في السعر والمخزون والتوفر. المنتج الجديد بيتراجع من بياعين قبل ما يظهر.</p>
        </div>
        <div className="acts">
          <button type="button" className="wb p" onClick={addProduct}>
            <Icon name="plus" />
            أضف منتج
          </button>
        </div>
      </div>

      <UpgradeHint />

      {s ? (
        <div className="wc" style={{ marginBottom: 14 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
            }}>
            <div>
              <b>استخدام الباقة ({s.name})</b>
              <p className="cap">
                منشور + تحت المراجعة ·{' '}
                {cp.ok ? (
                  <>
                    تقدر تضيف <b className="num">{cp.lim == null ? '∞' : cp.lim - cp.used}</b> منتج كمان
                  </>
                ) : (
                  cp.why
                )}
              </p>
            </div>
            <span className="num" style={{ font: '800 20px/1 var(--font-latin)' }}>
              {used} / {s.limit ?? '∞'}
            </span>
          </div>
          <div className={`usage ${!cp.ok && cp.limit ? 'full' : ''}`} style={{ marginTop: 8 }}>
            <i
              style={{
                width: `${s.limit && lim ? Math.min(100, (used / lim) * 100) : 6}%`,
              }}
            />
          </div>
        </div>
      ) : null}

      {subs.length ? (
        <>
          <h3
            style={{
              font: '700 15px/22px var(--font-arabic)',
              margin: '0 0 8px',
            }}>
            منتجات بعتها للمراجعة
          </h3>
          <Table
            rows={subs}
            rowKey={(p) => p.id}
            cols={[
              { t: 'المنتج', f: (p) => <b>{p.name}</b> },
              {
                t: 'اتبعت',
                f: (p) => <span className="num">{p.submittedAt ? dShort(new Date(p.submittedAt)) : '—'}</span>,
              },
              { t: 'السعر', n: true, f: (p) => fmt(p.price) },
              { t: 'الحالة', f: (p) => <SubmissionStatus p={p} /> },
            ]}
          />
          <div style={{ height: 16 }} />
        </>
      ) : null}

      <Table
        rows={L}
        rowKey={(p) => p.id}
        empty="لسه مفيش منتجات"
        cols={[
          {
            t: 'المنتج',
            f: (p) => (
              <div className="pr">
                <span className="im">
                  {p.photo ? (
                    <Image
                      src={p.photo}
                      alt=""
                      width={40}
                      height={40}
                      unoptimized
                      style={{ width: 40, height: 40, objectFit: 'cover' }}
                    />
                  ) : null}
                </span>
                <span>
                  <b>{p.name}</b>
                  <small>{p.categoryName}</small>
                </span>
              </div>
            ),
          },
          {
            t: 'سعر العميل',
            n: true,
            f: (p) => (
              <CellInput
                value={p.price}
                label="سعر العميل"
                max={10_000_000}
                disabled={!priceOk}
                onCommit={(v) => save(p, { price: Math.max(1, v) }, 'اتحدّث السعر · ظاهر للعملاء على طول')}
              />
            ),
          },
          {
            t: 'خصم بياعين %',
            n: true,
            f: (p) => {
              const c = dash.categories.find((x) => x.id === p.category);
              return (
                <CellInput
                  value={p.discount ?? 0}
                  label="خصم بياعين"
                  max={90}
                  decimal
                  disabled={!priceOk || p.discount == null}
                  onCommit={async (v) => {
                    const hint = discountHint(v, c ? { min: c.minDiscount, max: c.maxDiscount } : null);
                    if (hint) {
                      toast(hint);
                      return false;
                    }
                    return save(p, { discount: v }, 'اتحدّث الخصم · ساري على الطلبات الجديدة');
                  }}
                />
              );
            },
          },
          {
            t: 'المخزون',
            n: true,
            f: (p) => (
              <CellInput
                value={p.stock}
                label="المخزون"
                max={100_000}
                disabled={!active}
                onCommit={(v) =>
                  save(p, { stock: Math.max(0, v) }, v > 0 ? 'اتحدّث المخزون' : 'المنتج بقى "خلص" عند العملاء')
                }
              />
            ),
          },
          {
            t: 'هتاخد في القطعة',
            n: true,
            f: (p) => (p.discount == null ? '—' : `${fmt(merchantGets(p.price, p.discount))} EGP`),
          },
          {
            t: 'متاح للبيع',
            f: (p) => (
              <Toggle
                on={!p.paused}
                label={p.paused ? 'متوقف' : 'متاح'}
                disabled={!active}
                onChange={() => save(p, { paused: !p.paused }, p.paused ? 'المنتج رجع متاح' : 'المنتج اتوقف مؤقتاً')}
              />
            ),
          },
          {
            t: 'الظهور للعملاء',
            f: (p) =>
              p.hiddenReason ? (
                <>
                  <Pill text="مخفي" color="gray" icon="x" />
                  <div className="mut" style={{ fontSize: 11, maxWidth: 170 }}>
                    {p.hiddenReason}
                  </div>
                </>
              ) : p.stock === 0 ? (
                <Pill text="خلص" color="red" />
              ) : (
                <Pill text="ظاهر" color="green" icon="check" />
              ),
          },
        ]}
      />
      <p className="cap mt">
        بتاخد سعر البيع ناقص خصم بياعين، ومفيش رسوم تانية على بيعتك. الخصم لازم يفضل جوه حدود القسم، والتعديل
        بيسري على الطلبات الجديدة بس.
      </p>
    </>
  );
}
