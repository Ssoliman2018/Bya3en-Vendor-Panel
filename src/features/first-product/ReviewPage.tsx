'use client';

import { Icon } from '@/components/Icon';
import { useMerchant } from '@/features/dashboard/MerchantFrame';
import { OwnOnly } from '@/features/first-product/FirstProductPage';
import { VerifCard } from '@/features/onboarding/parts';
import { isPublished } from '@/features/onboarding/store';
import { dShort } from '@/lib/format';

const ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_URL ?? 'http://localhost:3000';

/** Prototype `X.pages.review` — steps 7–8, following the admin review until the product is published. */
export function ReviewPage() {
  const { ready, own, state, go, toast } = useMerchant();
  const { submission, review } = state;

  if (!ready) return null;
  if (!own) return <OwnOnly />;
  if (!submission)
    return (
      <div className="wc">
        لسه مابعتش منتجات.{' '}
        <button type="button" className="wb p sm" onClick={() => go('first')}>
          أضف أول منتج
        </button>
      </div>
    );

  const acc = review?.merchantStatus === 'active';
  const st = review?.productStatus ?? 'under_review';
  const pub = isPublished(review);
  const name = review?.name ?? state.fp.name;
  const timeline: [string, boolean, string][] = [
    ['المنتج اتبعت', true, dShort(new Date(review?.submittedAt ?? submission.submittedAt))],
    ['التحقق من حسابك', acc, acc ? 'اتوثّق' : 'بيتراجع'],
    ['مراجعة المنتج', st === 'live', st === 'live' ? 'اتقبل' : st === 'rejected' ? 'محتاج تعديل' : 'بيتراجع'],
    ['منشور للعملاء', pub, pub ? 'ظاهر في التطبيق' : '—'],
  ];
  const cur = timeline.findIndex(([, ok]) => !ok);
  const adminHref = acc ? `${ADMIN_URL}/home/products?filter=review` : `${ADMIN_URL}/home/merchants?status=pending`;
  const seeInApp = () => toast(`افتح تطبيق العملاء · «${name}» ظاهر في قسم ${review?.categoryName ?? ''}`);

  return (
    <>
      <div className="phead">
        <div>
          <h2>مراجعة منتجك</h2>
          <p>
            {name} · <span className="num">{review?.code ?? submission.code}</span>
          </p>
        </div>
      </div>

      {pub ? (
        <div className="pubok">
          <div className="medal">
            <Icon name="check" />
          </div>
          <div>
            <h3>منتجك اتنشر!</h3>
            <p>
              «{name}» ظاهر دلوقتي للعملاء في قسم {review?.categoryName}، والبيّاعين يقدروا يروّجوه بلينكات.
            </p>
          </div>
          <button type="button" className="wb p xl" onClick={seeInApp}>
            <Icon name="phone" />
            شوفه في تطبيق العملاء
          </button>
        </div>
      ) : null}

      {st === 'rejected' ? (
        <div className="note err">
          <b>المنتج محتاج تعديل:</b> {review?.rejectionReason ?? '—'}{' '}
          <button type="button" className="wb g sm" onClick={() => go('first')}>
            عدّل وابعت تاني
          </button>
        </div>
      ) : null}

      <div className="g g3 mt">
        <div className="wc span2">
          <h3>حالة المراجعة</h3>
          <ol className="otl">
            {timeline.map(([label, ok, sub], k) => (
              <li key={label} className={ok ? 'done' : k === cur ? 'now' : ''}>
                <span className="dot">{ok ? <Icon name="check" /> : k === cur ? <Icon name="clock" /> : null}</span>
                <div>
                  <b>{label}</b>
                  <small>{sub}</small>
                </div>
              </li>
            ))}
          </ol>
          {pub ? null : (
            <div className="note info mt">
              <Icon name="alert" /> <b>للتجربة:</b> المراجعة بتحصل من لوحة الإدارة. افتحها ووافق على{' '}
              {acc ? 'المنتج' : 'حساب التاجر والمنتج'}، وبعدين ارجع هنا.
              <div className="row mt" style={{ gap: 8 }}>
                <a className="wb p sm" href={adminHref} target="_blank" rel="noreferrer">
                  <Icon name="dash" />
                  افتح لوحة الإدارة
                </a>
              </div>
            </div>
          )}
        </div>
        <div>
          <VerifCard state={state} />
        </div>
      </div>
    </>
  );
}
