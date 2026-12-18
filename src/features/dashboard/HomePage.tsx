'use client';

import { Icon } from '@/components/Icon';
import { Egp, Kpi, Table } from '@/components/ui';
import { ItemPill, SubPill, UpgradeHint, useAddProduct } from '@/features/dashboard/common';
import { balance, daysLeft, discountRange, live, packageLimit, salesItems, TODO } from '@/features/dashboard/data';
import { useMerchant } from '@/features/dashboard/MerchantFrame';
import { DocumentsNotice } from '@/features/documents/DocumentsPage';
import { Stepper } from '@/features/onboarding/parts';
import { onboardingProgress } from '@/features/onboarding/store';
import { dShort, fmt, parseDay } from '@/lib/format';

const TIPS: [string, string][] = [
  ['صور واضحة', '3 صور على الأقل على خلفية فاتحة، من زوايا مختلفة.'],
  ['اسم بيوصف المنتج', 'النوع + الخامة + المقاس أو اللون، مثلاً: «شنطة كروشيه قطن يدوي - بيج».'],
  ['سعر نهائي', 'السعر اللي العميل بيدفعه شامل الضريبة. الشحن بيتحسب لوحده.'],
  ['مخزون حقيقي', 'حط الكمية اللي عندك فعلاً عشان ماتلغيش طلبات.'],
];

/** Prototype `MONB.homeCard()`: remaining onboarding steps + first-product tips. */
function OnboardingCard() {
  const { state, go, toast } = useMerchant();
  const { submission, review } = state;

  if (onboardingProgress(state).n === 8)
    return (
      <div className="wc onbhome done">
        <div className="onbhh">
          <div>
            <h3>
              <Icon name="check" />
              خلّصت خطوات البداية
            </h3>
            <p className="cap">أول منتج ليك منشور وظاهر للعملاء.</p>
          </div>
          <button
            type="button"
            className="wb p"
            onClick={() => toast(`افتح تطبيق العملاء · «${review?.name}» ظاهر في قسم ${review?.categoryName}`)}>
            <Icon name="phone" />
            شوفه في تطبيق العملاء
          </button>
        </div>
        <Stepper state={state} />
      </div>
    );

  const rejected = review?.productStatus === 'rejected';
  return (
    <div className="wc onbhome">
      <div className="onbhh">
        <div>
          <h3>
            <Icon name="sparkle" />
            كمّل خطوات البداية
          </h3>
          <p className="cap">
            {!submission
              ? 'الخطوة الجاية: أضف أول منتج وابعته للمراجعة.'
              : rejected
                ? 'منتجك محتاج تعديل · شوف السبب.'
                : 'منتجك بيتراجع من فريق بياعين.'}
          </p>
        </div>
        {submission ? (
          <button type="button" className="wb p" onClick={() => go('review')}>
            <Icon name="shield" />
            تابع المراجعة
          </button>
        ) : (
          <button type="button" className="wb p" onClick={() => go('first')}>
            <Icon name="plus" />
            أضف أول منتج
          </button>
        )}
      </div>
      <Stepper state={state} />
      {submission ? null : (
        <div className="guide">
          <div className="gh">
            <Icon name="doc" />
            نصايح لأول منتج
          </div>
          <ul>
            {TIPS.map(([t, d]) => (
              <li key={t}>
                <b>{t}</b>
                <span>{d}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Prototype `pages.home` (M01). */
export function HomePage() {
  const { ready, dash, own, go } = useMerchant();
  const addProduct = useAddProduct();
  if (!ready) return null;
  const m = dash.merchant;
  const s = dash.subscription;
  const sold = salesItems(dash);
  const sales = sold.reduce((a, i) => a + i.price * i.qty, 0);
  const todo = dash.items.filter((i) => TODO.includes(i.status));
  const bal = balance(dash);
  const used = live(dash).length;
  const lim = packageLimit(dash);
  const left = daysLeft(dash);

  return (
    <>
      <DocumentsNotice />
      <div className="phead">
        <div>
          <h2>أهلاً يا {(m.contact ?? m.store).split(' ')[0]}</h2>
          <p>
            {m.legal ?? m.store} · {m.city}
          </p>
        </div>
        <div className="acts">
          <button type="button" className="wb p" onClick={addProduct}>
            <Icon name="plus" />
            أضف منتج
          </button>
        </div>
      </div>

      {own ? <OnboardingCard /> : null}
      <UpgradeHint />

      <div className="g g4">
        <Kpi
          hero
          k="مبيعاتك (21 يوم)"
          v={<Egp n={sales} />}
          d={
            <>
              <span className="num">{sold.length}</span> منتج اتطلب
            </>
          }
          icon="cart"
          bg="rgba(255,255,255,.12)"
          fg="#fff"
        />
        <Kpi
          k="طلبات محتاجة تجهيز"
          v={<span className="num">{todo.length}</span>}
          d="اتدفعت ومستنية تجهّزها"
          icon="pkg"
          bg="#FFF1DC"
          fg="#8A4B00"
          onClick={() => go('orders')}
        />
        <Kpi
          k="رصيد التسوية المستحق"
          v={<Egp n={bal.total} />}
          d={
            <>
              + <span className="num">{fmt(bal.waiting + bal.pend)}</span> في مهلة المرتجعات أو لسه ماتسلّمتش
            </>
          }
          icon="wallet"
          bg="#E2F6EA"
          fg="#0A6B37"
        />
        <Kpi
          k="خصم بياعين"
          v={discountRange(dash)}
          d="اللي حددته على منتجاتك · مفيش رسوم تانية"
          icon="percent"
          bg="#E0F4FA"
          fg="#0A6F8F"
          onClick={() => go('products')}
        />
      </div>

      <div className="g g3 mt">
        <div className="wc">
          <div className="hd">
            <h3>اشتراكك</h3>
            {s ? <SubPill dash={dash} /> : null}
          </div>
          {s ? (
            <>
              <div style={{ font: '800 22px/28px var(--font-latin)' }}>{s.name}</div>
              <p className="cap">
                <span className="num">{dShort(parseDay(s.startsAt))}</span> –{' '}
                <span className="num">{dShort(parseDay(s.endsAt))}</span> ·{' '}
                {left >= 0 ? (
                  <>
                    باقي <b className="num">{left}</b> يوم
                  </>
                ) : (
                  'منتهي'
                )}
              </p>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  font: '600 12px/18px var(--font-arabic)',
                  marginTop: 12,
                }}>
                <span>المنتجات المنشورة</span>
                <span className="num">
                  {used} / {s.limit ?? '∞'}
                </span>
              </div>
              <div
                className={`usage ${lim && used / lim >= 1 ? 'full' : lim && used / lim >= 0.9 ? 'warn' : ''}`}
                style={{ marginTop: 6 }}>
                <i
                  style={{
                    width: `${lim ? Math.max(2, Math.min(100, (used / lim) * 100)) : 5}%`,
                  }}
                />
              </div>
              <button type="button" className="wb s sm mt" onClick={() => go('sub')}>
                إدارة الاشتراك <Icon name="fwd" />
              </button>
            </>
          ) : (
            <>
              <p className="cap">مفيش اشتراك نشط</p>
              <button type="button" className="wb p sm mt" onClick={() => go('sub')}>
                اختار باقة
              </button>
            </>
          )}
        </div>
        <div className="wc span2">
          <div className="hd">
            <h3>طلبات محتاجة تجهيز</h3>
            <button type="button" className="wb g sm" onClick={() => go('orders')}>
              كل الطلبات <Icon name="fwd" />
            </button>
          </div>
          <Table
            rows={todo.slice(0, 5)}
            rowKey={(i) => i.id}
            empty="مفيش طلبات محتاجة تجهيز"
            cols={[
              {
                t: 'الطلب',
                f: (i) => (
                  <>
                    <span className="num">{i.order}</span>
                    {i.others ? <span className="st violet"> طلب مشترك</span> : null}
                  </>
                ),
              },
              { t: 'المنتج', f: (i) => i.name },
              { t: 'الكمية', n: true, f: (i) => i.qty },
              { t: 'الحالة', f: (i) => <ItemPill s={i.status} /> },
            ]}
          />
        </div>
      </div>
    </>
  );
}
