'use client';

import { useState } from 'react';

import { Icon } from '@/components/Icon';
import { Pill } from '@/components/ui';
import {
  canPublish,
  type Dash,
  type DashItem,
  ITEM_COLOR,
  ITEM_ST,
  nextPackage,
  prorate,
  SUB_LABEL,
  subState,
  usedSlots,
} from '@/features/dashboard/data';
import { useMerchant } from '@/features/dashboard/MerchantFrame';
import { demoPhotos } from '@/features/onboarding/constants';
import { errorMessage, submitProduct } from '@/features/onboarding/api';
import { commissionHint, commissionPct } from '@/lib/commission';
import { fmt } from '@/lib/format';

export const ItemPill = ({ s }: { s: DashItem['status'] }) => <Pill text={ITEM_ST[s]} color={ITEM_COLOR[s]} />;

export function SubPill({ dash }: { dash: Dash }) {
  const [t, c, i] = SUB_LABEL[subState(dash)];
  return <Pill text={t} color={c} icon={i} />;
}

/** Prototype `upgradeHint()`: shown at ≥80% of the package limit. */
export function UpgradeHint() {
  const { dash, go, startCheckout } = useMerchant();
  const s = dash.subscription;
  if (!s || !['active', 'expiring'].includes(subState(dash)) || s.limit == null) return null;
  const used = usedSlots(dash);
  const lim = s.limit;
  const r = used / lim;
  if (r < 0.8) return null;
  const nxt = nextPackage(dash);
  if (!nxt) return null;
  const full = r >= 1;
  return (
    <div className={`uphint ${full ? 'full' : ''}`}>
      <span className="ui">
        <Icon name={full ? 'alert' : 'trend'} />
      </span>
      <div className="ut">
        <b>
          {full ? (
            <>
              وصلت لحد باقتك (<span className="num">{`${used}/${lim}`}</span>)
            </>
          ) : (
            <>
              قربت توصل لحد باقتك · فاضل <span className="num">{lim - used}</span> منتج
            </>
          )}
        </b>
        <div className={`usage ${full ? 'full' : 'warn'}`}>
          <i style={{ width: `${Math.min(100, r * 100)}%` }} />
        </div>
        <p>
          باقة <b>{nxt.name}</b> بتسمح بـ{' '}
          {nxt.limit == null ? (
            'منتجات بلا حد (استخدام عادل)'
          ) : (
            <>
              <span className="num">{nxt.limit}</span> منتج
            </>
          )}
          . الترقية فورية وبتدفع فرق الأيام الباقية بس (≈ <b className="num">{fmt(prorate(dash, nxt))}</b> EGP). رسوم
          السوق ونسبة عمولة البيّاعين مابتتغيّرش.
        </p>
      </div>
      <div className="ua">
        <button type="button" className="wb p" onClick={() => startCheckout(nxt.id, 'upgrade')}>
          <Icon name="crown" />
          رقّي لـ {nxt.name}
        </button>
        <button type="button" className="wb g sm" onClick={() => go('sub')}>
          قارن الباقات
        </button>
      </div>
    </div>
  );
}

/** Demo listings per category so the modal can be sent as-is (the DB requires a real name and description). */
const EXAMPLES: Record<string, { name: string; price: number; sellerPrice: number; stock: number; desc: string }> = {
  kitchen: {
    name: 'مقلاة كهربا 30 سم مانعة للالتصاق',
    price: 1299,
    sellerPrice: 1169,
    stock: 15,
    desc: 'مقلاة كهربا 30 سم بطبقة مانعة للالتصاق، قدرة 1500 وات، غطا زجاج وترموستات لضبط الحرارة.',
  },
  women: {
    name: 'عباية كريب كاجوال بأكمام واسعة',
    price: 650,
    sellerPrice: 585,
    stock: 15,
    desc: 'عباية كريب خفيفة بأكمام واسعة، مقاسات من S لـ XL، متاحة أسود وكحلي، مناسبة للخروج والشغل.',
  },
  men: {
    name: 'قميص قطن رجالي كاجوال أكمام طويلة',
    price: 549,
    sellerPrice: 494,
    stock: 15,
    desc: 'قميص قطن 100% مريح، قصة كاجوال، مقاسات من M لـ XXL، متاح أبيض وسماوي وزيتي.',
  },
  mobiles: {
    name: 'جراب سيليكون أصلي لآيفون 15 برو',
    price: 299,
    sellerPrice: 269,
    stock: 15,
    desc: 'جراب سيليكون ناعم من جوه بقماش مايكروفايبر، بيحمي الكاميرا والحواف، متاح بـ 5 ألوان.',
  },
  electronics: {
    name: 'سماعة بلوتوث لاسلكية بعزل ضوضاء',
    price: 1299,
    sellerPrice: 1169,
    stock: 15,
    desc: 'سماعة بلوتوث 5.3 بعزل ضوضاء نشط، بطارية لحد 30 ساعة، شحن سريع USB-C ومايك للمكالمات.',
  },
  beauty: {
    name: 'سيروم فيتامين سي للوش 30 مل',
    price: 349,
    sellerPrice: 314,
    stock: 15,
    desc: 'سيروم فيتامين سي 15% بيوحّد لون البشرة ويقلل البقع، مناسب لكل أنواع البشرة، عبوة 30 مل.',
  },
  market: {
    name: 'زيت زيتون بكر ممتاز 1 لتر',
    price: 449,
    sellerPrice: 404,
    stock: 15,
    desc: 'زيت زيتون بكر ممتاز معصور على البارد من زيتون سيوة، عبوة زجاج 1 لتر، مناسب للسلطات والطبخ.',
  },
  toys: {
    name: 'عربية ريموت كنترول بشحن USB',
    price: 899,
    sellerPrice: 809,
    stock: 15,
    desc: 'عربية ريموت سرعة لحد 20 كم/س، بطارية بتتشحن USB، مدى تحكم 30 متر، مناسبة من سن 6 سنين.',
  },
};

/** Prototype `addp` modal (M07). */
function AddProductModal({ used, lim }: { used: number; lim: number | null }) {
  const { dash, merchantId, modal, refresh, go, toast } = useMerchant();
  const first = dash.products.find((p) => p.status !== 'rejected')?.category ?? dash.merchant.category ?? 'kitchen';
  const [cat, setCat] = useState(first);
  const ex = EXAMPLES[cat] ?? EXAMPLES.kitchen;
  const [name, setName] = useState(ex.name);
  const [price, setPrice] = useState(String(ex.price));
  const [sellerPrice, setSellerPrice] = useState(String(ex.sellerPrice));
  const [stock, setStock] = useState(String(ex.stock));
  const [desc, setDesc] = useState(ex.desc);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rate = commissionPct(+price, +sellerPrice);
  const priceHint = commissionHint(+price, +sellerPrice);

  const pickCat = (id: string) => {
    setCat(id);
    const next = EXAMPLES[id] ?? EXAMPLES.kitchen;
    setName(next.name);
    setPrice(String(next.price));
    setSellerPrice(String(next.sellerPrice));
    setStock(String(next.stock));
    setDesc(next.desc);
  };

  const send = async () => {
    if (rate == null) {
      setError(priceHint ?? 'عمولة البيّاع لازم تكون بين 2.5% و 15%');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await submitProduct(
        merchantId,
        { name, price, sellerPrice, old: '', stock, desc, photos: 4 },
        demoPhotos(cat).slice(0, 4),
        null,
        cat,
      );
      await refresh();
      modal(null);
      go('products');
      toast('المنتج اتبعت للمراجعة · هيظهر للإدارة في «مراجعة منتجات التجار»');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="mb">
        <div className="fl">
          <label htmlFor="mp_n">اسم المنتج</label>
          <input id="mp_n" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="fgrid">
          <div className="fl">
            <label htmlFor="mp_c">القسم</label>
            <select id="mp_c" value={cat} onChange={(e) => pickCat(e.target.value)}>
              {dash.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="fl">
            <label htmlFor="mp_p">سعر العميل (EGP)</label>
            <input
              id="mp_p"
              className="ltr"
              inputMode="numeric"
              value={price}
              onChange={(e) => setPrice(e.target.value.replace(/\D/g, ''))}
            />
          </div>
          <div className="fl">
            <label htmlFor="mp_sp">سعر البيّاع (EGP)</label>
            <input
              id="mp_sp"
              className="ltr"
              inputMode="numeric"
              value={sellerPrice}
              onChange={(e) => setSellerPrice(e.target.value.replace(/\D/g, ''))}
            />
            <div className={`h ${priceHint ? 'err' : ''}`}>
              {priceHint ??
                (rate != null
                  ? `عمولة البيّاع: ${rate}% · ${fmt(+price - +sellerPrice)} EGP`
                  : 'فرق السعرين = عمولة البيّاع (2.5%–15%)')}
            </div>
          </div>
          <div className="fl">
            <label htmlFor="mp_s">المخزون</label>
            <input
              id="mp_s"
              className="ltr"
              inputMode="numeric"
              value={stock}
              onChange={(e) => setStock(e.target.value.replace(/\D/g, ''))}
            />
          </div>
          <div className="fl">
            <label>الصور</label>
            <button
              type="button"
              className="wb g"
              style={{ width: '100%' }}
              onClick={() => toast('رفع الصور محاكاة في النموذج · هيتبعت 4 صور تجريبية للقسم')}>
              <Icon name="upload" />
              ارفع صور (تجريبي)
            </button>
          </div>
        </div>
        <div className="fl">
          <label htmlFor="mp_d">الوصف</label>
          <textarea id="mp_d" rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} />
        </div>
        <div className="note">
          المنتج هيتبعت للمراجعة وبيتحسب من حد باقتك (<span className="num">{`${used + 1}/${lim ?? '∞'}`}</span>).
        </div>
        {error ? <div className="note err mt">{error}</div> : null}
      </div>
      <div className="mf">
        <button type="button" className="wb p" disabled={busy} onClick={send}>
          {busy ? <span className="spin2" /> : <Icon name="check" />}
          ابعت للمراجعة
        </button>
        <button type="button" className="wb g" onClick={() => modal(null)}>
          إلغاء
        </button>
      </div>
    </>
  );
}

/** Prototype `acts.addp`: guided first product, the add modal, or why it's blocked (M03). */
export function useAddProduct() {
  const { dash, own, state, go, modal } = useMerchant();
  return () => {
    if (own && !state.submission) {
      go('first');
      return;
    }
    const cp = canPublish(dash, own);
    if (!cp.ok) {
      modal({
        title: 'مش هتقدر تضيف منتج دلوقتي',
        body: <div className={`note ${cp.limit ? 'warn' : 'err'}`}>{cp.why}</div>,
        foot: (
          <>
            <button type="button" className={`wb ${cp.limit ? 'p' : 'o'}`} onClick={() => go('sub')}>
              <Icon name="crown" />
              {cp.limit ? 'رقّي باقتك' : 'اشترك أو جدّد'}
            </button>
            <button type="button" className="wb g" onClick={() => modal(null)}>
              رجوع
            </button>
          </>
        ),
      });
      return;
    }
    modal({
      title: 'منتج جديد',
      raw: true,
      body: <AddProductModal used={cp.used} lim={cp.lim} />,
    });
  };
}
