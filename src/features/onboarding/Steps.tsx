'use client';

import { useEffect, useState } from 'react';

import { Icon } from '@/components/Icon';
import {
  checkPromo,
  errorMessage,
  type PromoCheck,
  registerMerchant,
  subscribeMerchant,
} from '@/features/onboarding/api';
import {
  type Category,
  GOVERNORATES,
  type MerchantPackage,
  PAY_METHODS,
  type PayMethod,
  recommendedPackage,
} from '@/features/onboarding/constants';
import { DOC_ACCEPT, uploadMerchantDocument } from '@/features/documents/api';
import { DateLong, Field, NavButtons } from '@/features/onboarding/parts';
import { claimOnboarding, type DocKey, useOnboarding } from '@/features/onboarding/store';
import { useLaunchOffer } from '@/features/onboarding/useLaunchOffer';
import { ensureMerchantAuth, getSession, resendConfirmation } from '@/lib/auth';
import { fmt, parseDay } from '@/lib/format';

type Errors = Record<string, string>;

const without = (e: Errors, key: string) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== key));
type StepProps = { toast: (m: string) => void };

function Head({ n, title, text }: { n: number; title: string; text: React.ReactNode }) {
  return (
    <div className="onbh">
      <span className="eyebrow">الخطوة {n} من 8</span>
      <h2>{title}</h2>
      <p>{text}</p>
    </div>
  );
}

function validateAccount(a: ReturnType<typeof useOnboarding.getState>['acct']): Errors {
  const e: Errors = {};
  if (a.name.trim().split(/\s+/).length < 2) e.o_name = 'اكتب اسمك الأول واسم العيلة';
  if (!/^01[0125]\d{8}$/.test(a.phone.replace(/\s/g, '')))
    e.o_phone = 'رقم الموبايل لازم يبدأ بـ 010 أو 011 أو 012 أو 015 ويكون 11 رقم';
  if (!/^\S+@\S+\.\S+$/.test(a.email)) e.o_email = 'البريد مش صحيح';
  if (a.pw.length < 8) e.o_pw = 'كلمة السر لازم 8 حروف على الأقل';
  return e;
}

/* ---------- 1 · account (email/password via Supabase Auth; phone OTP is Phase 2) ---------- */
export function StepAccount({ toast }: StepProps) {
  const a = useOnboarding((s) => s.acct);
  const { setAcct, set } = useOnboarding.getState();
  const [err, setErr] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  const createAuth = async () => {
    const e = validateAccount(a);
    if (!a.terms) e.terms = 'لازم توافق على الشروط';
    setErr(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      claimOnboarding(a.email);
      await ensureMerchantAuth(a.email, a.pw);
      setAcct({ verified: true, otpSent: true, confirmSent: false });
      toast(a.confirmSent ? 'تم تأكيد بريدك · كمّل بيانات النشاط' : 'تم إنشاء حساب الدخول · كمّل بيانات النشاط');
      set({ step: 2 });
    } catch (ex) {
      if (ex instanceof Error && ex.message === 'email_unconfirmed') {
        // Not an error for the merchant: show the "check your email" box.
        if (a.confirmSent) toast('البريد لسه ما اتأكدش · افتح اللينك اللي في الإيميل الأول');
        setAcct({ confirmSent: true });
      } else {
        toast(errorMessage(ex));
      }
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setBusy(true);
    try {
      await resendConfirmation(a.email);
      toast('بعتنا اللينك تاني · بص على البريد وفولدر السبام');
    } catch (ex) {
      toast(errorMessage(ex));
    } finally {
      setBusy(false);
    }
  };

  // Waiting for the link: when it was opened in this browser, a session shows
  // up (on load or when the merchant comes back to this tab). Move on by itself.
  const waiting = Boolean(a.confirmSent) && !a.verified;
  useEffect(() => {
    if (!waiting) return;
    let stopped = false;
    const check = async () => {
      const session = await getSession();
      if (stopped || !session) return;
      const { acct, setAcct: patch, set: go } = useOnboarding.getState();
      if (session.user.email?.toLowerCase() !== acct.email.trim().toLowerCase()) return;
      patch({ verified: true, otpSent: true, confirmSent: false });
      toast('تم تأكيد بريدك · كمّل بيانات النشاط');
      go({ step: 2 });
    };
    void check();
    window.addEventListener('focus', check);
    return () => {
      stopped = true;
      window.removeEventListener('focus', check);
    };
  }, [waiting, toast]);

  const next = async () => {
    if (a.verified) {
      set({ step: 2 });
      return;
    }
    await createAuth();
  };

  return (
    <>
      <Head
        n={1}
        title="اعمل حسابك"
        text="سجّل ببريدك وكلمة السر. الموبايل هنستخدمه للتواصل بخصوص الطلبات والتسويات (تحقق SMS لاحقاً)."
      />
      <div className="fgrid">
        <Field
          id="o_name"
          label="اسمك بالكامل"
          value={a.name}
          onChange={(name) => setAcct({ name })}
          error={err.o_name}
          disabled={a.verified}
        />
        <Field
          id="o_phone"
          label="رقم الموبايل"
          value={a.phone}
          onChange={(phone) => setAcct({ phone })}
          error={err.o_phone}
          ltr
          inputMode="tel"
          placeholder="01xxxxxxxxx"
          hint="رقم مصري 11 رقم"
          disabled={a.verified}
        />
        <Field
          id="o_email"
          label="البريد الإلكتروني"
          value={a.email}
          onChange={(email) => setAcct({ email, verified: false, confirmSent: false })}
          error={err.o_email}
          ltr
          type="email"
          disabled={a.verified}
        />
        <Field
          id="o_pw"
          label="كلمة السر"
          value={a.pw}
          onChange={(pw) => setAcct({ pw })}
          error={err.o_pw}
          type="password"
          hint="8 حروف على الأقل"
          disabled={a.verified}
        />
      </div>

      {a.verified ? (
        <div className="okline">
          <Icon name="check" />
          حساب الدخول جاهز لـ <span className="num">{a.email}</span>
        </div>
      ) : null}

      {waiting ? (
        <div className="okline" role="status" style={{ display: 'block', lineHeight: 1.9 }}>
          <b>بعتنالك لينك تأكيد على </b>
          <bdi className="num">{a.email}</bdi>
          <div>افتح الإيميل ودوس «أكّد بريدي»، وبعدها ارجع هنا ودوس الزرار تحت. لو مش لاقيه بص في فولدر السبام.</div>
          <button type="button" className="onbexit" disabled={busy} onClick={() => void resend()} style={{ marginTop: 8 }}>
            ابعت اللينك تاني
          </button>
        </div>
      ) : null}

      <label className="chk">
        <input
          type="checkbox"
          checked={a.terms}
          disabled={a.verified}
          onChange={(e) => {
            setAcct({ terms: e.target.checked });
            setErr((prev) => without(prev, 'terms'));
          }}
        />{' '}
        موافق على شروط بيع التجار وسياسة الخصوصية
      </label>
      {err.terms ? <div className="h err">{err.terms}</div> : null}

      <NavButtons
        onNext={() => void next()}
        label={
          a.verified
            ? 'التالي: بيانات النشاط'
            : busy
              ? 'لحظة…'
              : waiting
                ? 'أكّدت بريدي · كمّل'
                : 'إنشاء الحساب والمتابعة'
        }
        disabled={busy}
      />
    </>
  );
}

/* ---------- 2 · business ---------- */

export function StepBusiness({ toast, categories }: StepProps & { categories: Category[] }) {
  const b = useOnboarding((s) => s.biz);
  const docs = useOnboarding((s) => s.docs);
  const registered = useOnboarding((s) => !!s.merchant);
  const { setBiz, set, setDoc } = useOnboarding.getState();
  const [err, setErr] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState<DocKey | null>(null);
  const docList: [DocKey, string][] = [
    ['nid_front', 'وش بطاقة الرقم القومي'],
    ['nid_back', 'ضهر بطاقة الرقم القومي'],
  ];
  const cat = categories.find((c) => c.id === b.cat);

  const upload = async (k: DocKey, file: File | undefined) => {
    if (!file) return;
    setUploading(k);
    try {
      setDoc(k, await uploadMerchantDocument(file));
      setErr((e) => without(without(e, `d_${k}`), 'docs'));
    } catch (ex) {
      toast(errorMessage(ex));
    } finally {
      setUploading(null);
    }
  };

  const next = async () => {
    if (registered) {
      set({ step: 3 });
      return;
    }
    const e: Errors = {};
    if (b.store.trim().length < 3) e.o_store = 'اكتب اسم المتجر';
    if (!/^\d{14}$/.test(b.nid)) e.o_nid = 'الرقم القومي 14 رقم';
    const tax = b.tax.replace(/-/g, '');
    if (tax && !/^\d{9}$/.test(tax)) e.o_tax = 'رقم البطاقة الضريبية 9 أرقام';
    if (b.kind === 'co' && b.cr && !/^\d{4,}$/.test(b.cr)) e.o_cr = 'رقم السجل التجاري مش صحيح';
    const acct = b.acct.trim().toLowerCase();
    if (b.payout === 'ip' && !/^[a-z0-9._-]{2,40}@instapay$/.test(acct))
      e.o_acct = 'عنوان إنستاباي بيخلص بـ @instapay، مثلاً name@instapay';
    if (b.payout === 'wallet' && !/^01[0125]\d{8}$/.test(acct)) e.o_acct = 'رقم المحفظة 11 رقم ويبدأ بـ 01';
    for (const [k] of docList) if (!docs[k]) e[`d_${k}`] = '1';
    if (docList.some(([k]) => !docs[k])) e.docs = 'ارفع وش وضهر بطاقة الرقم القومي';
    setErr(e);
    if (Object.keys(e).length) {
      toast('في بيانات ناقصة · راجع الحقول المعلّمة');
      return;
    }
    setBusy(true);
    try {
      const merchant = await registerMerchant(useOnboarding.getState());
      set({ merchant, step: 3 });
      toast('بياناتك اتبعتت للمراجعة · ظاهرة دلوقتي في لوحة الإدارة');
    } catch (ex) {
      toast(errorMessage(ex));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Head
        n={2}
        title="بيانات نشاطك"
        text="البيانات دي بتظهر لفريق بياعين للتحقق. اسم المتجر بس اللي بيظهر للعملاء."
      />
      {registered ? (
        <div className="note ok" style={{ marginBottom: 14 }}>
          <b>بياناتك اتبعتت للمراجعة.</b> لو محتاج تعدّل حاجة، كلّم دعم التجار.
        </div>
      ) : null}
      <fieldset disabled={registered} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
        <div className="fgrid">
          <Field
            id="o_store"
            label="اسم المتجر (بيظهر للعملاء)"
            value={b.store}
            onChange={(store) => setBiz({ store })}
            error={err.o_store}
          />
          <div className="fl">
            <label>نوع النشاط</label>
            <div className="seg wide" role="group">
              {(
                [
                  ['ind', 'فرد / نشاط منزلي'],
                  ['co', 'شركة'],
                ] as const
              ).map(([k, l]) => (
                <button
                  key={k}
                  type="button"
                  className={b.kind === k ? 'on' : ''}
                  aria-pressed={b.kind === k}
                  onClick={() => setBiz({ kind: k })}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <Field
            id="o_nid"
            label="الرقم القومي"
            value={b.nid}
            onChange={(nid) => setBiz({ nid: nid.replace(/\D/g, '') })}
            error={err.o_nid}
            ltr
            inputMode="numeric"
            placeholder="14 رقم"
          />
          <Field
            id="o_tax"
            label="رقم البطاقة الضريبية (اختياري دلوقتي)"
            value={b.tax}
            onChange={(tax) => setBiz({ tax: tax.replace(/[^\d-]/g, '') })}
            error={err.o_tax}
            ltr
            inputMode="numeric"
            placeholder="9 أرقام"
          />
          {b.kind === 'co' ? (
            <Field
              id="o_cr"
              label="رقم السجل التجاري (اختياري دلوقتي)"
              value={b.cr}
              onChange={(cr) => setBiz({ cr: cr.replace(/\D/g, '') })}
              error={err.o_cr}
              ltr
              inputMode="numeric"
            />
          ) : null}
          <div className="fl">
            <label htmlFor="o_cat">القسم الأساسي</label>
            <select id="o_cat" value={b.cat} onChange={(e) => setBiz({ cat: e.target.value })}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <div className="h">
              {cat ? (
                <>
                  خصم بياعين في القسم ده من <b className="num">{cat.minDiscount}%</b> لـ{' '}
                  <b className="num">{cat.maxDiscount}%</b> · بتحدده انت على كل منتج
                </>
              ) : (
                'بتحدد خصم بياعين على كل منتج جوه حدود القسم'
              )}
            </div>
          </div>
          <div className="fl">
            <label htmlFor="o_gov">المحافظة</label>
            <select id="o_gov" value={b.gov} onChange={(e) => setBiz({ gov: e.target.value })}>
              {GOVERNORATES.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </div>
          <Field id="o_area" label="المنطقة" value={b.area} onChange={(area) => setBiz({ area })} />
          <Field id="o_addr" label="عنوان استلام الشحنات" value={b.addr} onChange={(addr) => setBiz({ addr })} />
          <div className="fl">
            <label>استلام التسويات على</label>
            <div className="seg wide" role="group">
              {(
                [
                  ['ip', 'إنستاباي'],
                  ['wallet', 'محفظة موبايل'],
                ] as const
              ).map(([k, l]) => (
                <button
                  key={k}
                  type="button"
                  className={b.payout === k ? 'on' : ''}
                  aria-pressed={b.payout === k}
                  onClick={() =>
                    setBiz({
                      payout: k,
                      acct: '',
                    })
                  }>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <Field
            id="o_acct"
            label={b.payout === 'ip' ? 'عنوان إنستاباي' : 'رقم المحفظة'}
            placeholder={b.payout === 'ip' ? 'name@instapay' : '01xxxxxxxxx'}
            value={b.acct}
            onChange={(acct) => setBiz({ acct })}
            error={err.o_acct}
            ltr
          />
        </div>

        <div className="sec2">المستندات</div>
        <div className="docs">
          {docList.map(([k, label]) => {
            const f = docs[k];
            return (
              <label
                key={k}
                className={`doc ${f ? 'up' : ''} ${err[`d_${k}`] ? 'bad' : ''}`}
                aria-busy={uploading === k}>
                {uploading === k ? <span className="spin2" /> : <Icon name={f ? 'check' : 'upload'} />}
                <span>
                  <b>{label}</b>
                  <small>{f ? `${f.name} · اضغط للتغيير` : 'اضغط للرفع · صورة واضحة أو PDF، لحد 10 ميجا'}</small>
                </span>
                <input
                  type="file"
                  accept={DOC_ACCEPT}
                  hidden
                  disabled={registered || uploading !== null}
                  onChange={(e) => {
                    void upload(k, e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>
            );
          })}
        </div>
      </fieldset>
      {err.docs ? <div className="h err">{err.docs}</div> : null}
      <p className="cap">
        فريق بياعين بيراجع البطاقة قبل تفعيل حسابك. البطاقة الضريبية{b.kind === 'co' ? ' والسجل التجاري' : ''} ترفعهم من
        «مستنداتي» في لوحتك خلال 30 يوم، وإلا منتجاتك هتستخبى وتسويتك هتتوقف لحد ما تكمّلهم.
      </p>
      <NavButtons
        onBack={() => set({ step: 1 })}
        onNext={() => void next()}
        busy={busy}
        label={registered ? 'التالي: اختار باقتك' : 'ابعت البيانات واختار باقتك'}
      />
    </>
  );
}

/* ---------- 3 · package ---------- */
const NEEDS: [number, string][] = [
  [20, 'لحد 25'],
  [60, '26 – 100'],
  [300, 'أكتر من 100'],
];

const needBucket = (n: number) => (n <= 25 ? 20 : n <= 100 ? 60 : 300);

export function StepPackage({ packages }: { packages: MerchantPackage[] }) {
  const pkg = useOnboarding((s) => s.pkg);
  const need = useOnboarding((s) => s.need);
  const { set } = useOnboarding.getState();
  const rec = recommendedPackage(need);
  const offer = useLaunchOffer();

  return (
    <>
      <Head
        n={3}
        title="اختار باقتك"
        text="الباقة بتحدد عدد المنتجات اللي تقدر تنشرها. بياعين بتاخد الخصم اللي بتحدده على كل منتج بس، من غير رسوم تانية على البيعة."
      />
      {offer?.open ? (
        <div className="note ok" style={{ marginBottom: 14 }}>
          <b>عرض الإطلاق: أول {offer.months} شهور ببلاش</b> لأول {offer.total} تاجر، على أي باقة تختارها. فاضل{' '}
          <b className="num">{offer.left}</b> مكان. بعد كده الاشتراك بيتجدد بسعر الباقة العادي.
        </div>
      ) : null}
      <div className="need">
        <span>كام منتج ناوي تعرض في أول 3 شهور؟</span>
        <div className="seg" role="group">
          {NEEDS.map(([v, l]) => (
            <button
              key={v}
              type="button"
              className={needBucket(need) === v ? 'on' : ''}
              aria-pressed={needBucket(need) === v}
              onClick={() => set({ need: v, pkg: recommendedPackage(v) })}>
              {l}
            </button>
          ))}
        </div>
      </div>
      <div className="onbpk">
        {packages.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`opk ${pkg === p.id ? 'on' : ''}`}
            aria-pressed={pkg === p.id}
            onClick={() => set({ pkg: p.id })}>
            {p.id === rec ? <span className="rec">مناسبة لعدد منتجاتك</span> : null}
            <span className="nm">
              {p.nameEn} <small>{p.nameAr}</small>
            </span>
            <span className="pr">
              <b className="num">{fmt(p.price)}</b> EGP <small>/ 3 شهور</small>
            </span>
            <span className="pm">
              ≈ <span className="num">{fmt(Math.round(p.price / 3))}</span> EGP في الشهر
            </span>
            <span className="lim">
              <Icon name="box" />
              {p.limit == null ? (
                'منتجات بلا حد*'
              ) : (
                <>
                  حتى <b className="num">{p.limit}</b> منتج
                </>
              )}
            </span>
            <ul>
              {p.features.slice(1).map((f) => (
                <li key={f}>
                  <Icon name="check" />
                  {f}
                </li>
              ))}
            </ul>
            <span className="sel">
              {pkg === p.id ? (
                <>
                  <Icon name="check" />
                  اخترتها
                </>
              ) : (
                'اختار'
              )}
            </span>
          </button>
        ))}
      </div>
      <p className="cap">* استخدام عادل لحد 1,000 منتج. تقدر ترقّي في أي وقت بفرق الأيام الباقية بس.</p>
      <NavButtons onBack={() => set({ step: 2 })} onNext={() => set({ pkgChosen: true, step: 4 })} label="كمّل للدفع" />
    </>
  );
}

/* ---------- 4 · payment ---------- */
export function StepPayment({ toast, packages }: StepProps & { packages: MerchantPackage[] }) {
  const s = useOnboarding();
  const p = packages.find((x) => x.id === s.pkg) ?? packages[0];
  const [draft, setDraft] = useState(s.promo);
  const [promo, setPromo] = useState<PromoCheck | null>(null);
  const [busy, setBusy] = useState(false);
  const offer = useLaunchOffer();
  const free = Boolean(offer?.open);
  const discount = promo?.ok ? Math.round((p.price * promo.pct) / 100) : 0;
  const total = free ? 0 : p.price - discount;

  const apply = async () => {
    const code = draft.trim();
    s.set({ promo: code });
    if (!code) {
      setPromo(null);
      return;
    }
    try {
      setPromo(await checkPromo(code));
    } catch (ex) {
      toast(errorMessage(ex));
    }
  };

  const pay = async () => {
    if (!s.merchant) {
      toast('ارجع لبيانات النشاط وابعتها الأول');
      return;
    }
    setBusy(true);
    try {
      const sub = await subscribeMerchant(s.merchant.id, p.id, s.method, promo?.ok ? promo.code : null, free);
      s.set({ sub: { ...sub, renewPrice: p.price }, step: 5 });
      toast(sub.freeTrial ? 'الاشتراك اتفعّل ببلاش · عرض الإطلاق' : 'الدفع التجريبي تم · الاشتراك اتفعّل');
    } catch (ex) {
      toast(errorMessage(ex));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {free && offer ? (
        <>
          <Head
            n={4}
            title="فعّل اشتراكك ببلاش"
            text={`إنت من أول ${offer.total} تاجر، فأول ${offer.months} شهور عليك ببلاش. مش هتدفع حاجة دلوقتي.`}
          />
          <table className="sumtbl">
            <tbody>
              <tr>
                <td>باقة {p.nameEn} · أول {offer.months} شهور</td>
                <td>ببلاش</td>
              </tr>
              <tr className="t">
                <td>المطلوب دلوقتي</td>
                <td>0 EGP</td>
              </tr>
            </tbody>
          </table>
          <div className="note info">
            بعد الـ {offer.months} شهور، الاشتراك بيتجدد بـ <b className="num">{fmt(p.price)}</b> EGP كل {p.days} يوم.
            تقدر تغيّر الباقة أو توقف التجديد التلقائي من «اشتراكي».
          </div>
          <div className="onbnav">
            <button type="button" className="wb g" onClick={() => s.set({ step: 3 })}>
              <Icon name="back" />
              رجوع
            </button>
            <button type="button" className="wb p xl" onClick={() => void pay()} disabled={busy}>
              {busy ? (
                <>
                  <span className="spin2" />
                  بيتفعّل…
                </>
              ) : (
                <>
                  <Icon name="check" />
                  فعّل اشتراكي ببلاش
                </>
              )}
            </button>
          </div>
        </>
      ) : (
        <>
          <Head n={4} title="ادفع الاشتراك" text="دفع تجريبي · مفيش بوابة دفع حقيقية ولا فلوس بتتحرك." />
          <div className="fl">
            <label>طريقة الدفع</label>
            <div className="pmeth">
              {(Object.entries(PAY_METHODS) as [PayMethod, [string, string, string]][]).map(([k, [l, bg, t]]) => (
                <button
                  key={k}
                  type="button"
                  className={s.method === k ? 'on' : ''}
                  aria-pressed={s.method === k}
                  onClick={() => s.set({ method: k })}>
                  <i style={{ background: bg }}>{t}</i>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div className="fl">
            <label htmlFor="o_promo">
              كود خصم <small>(اختياري)</small>
            </label>
            <div className="row" style={{ gap: 8, flexWrap: 'nowrap' }}>
              <input
                id="o_promo"
                className="ltr"
                dir="ltr"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && void apply()}
                placeholder="WHITEFRI"
                style={{ flex: 1 }}
              />
              <button type="button" className="wb s" onClick={() => void apply()}>
                طبّق
              </button>
            </div>
            {promo ? (
              <div className={`h ${promo.ok ? '' : 'err'}`}>
                {promo.ok ? `خصم ${promo.pct}% · ${promo.label}` : promo.why}
              </div>
            ) : null}
          </div>
          <table className="sumtbl">
            <tbody>
              <tr>
                <td>
                  باقة {p.nameEn} (<span className="num">{p.days}</span> يوم)
                </td>
                <td>{fmt(p.price)}</td>
              </tr>
              {discount && promo?.ok ? (
                <tr>
                  <td>خصم {promo.code}</td>
                  <td>−{fmt(discount)}</td>
                </tr>
              ) : null}
              <tr className="t">
                <td>الإجمالي</td>
                <td>{fmt(total)} EGP</td>
              </tr>
            </tbody>
          </table>
          <div className="note">الاشتراك بيبدأ النهارده. لو طلب التسجيل اترفض بعد المراجعة، المبلغ بيرجع كامل.</div>
          <div className="onbnav">
            <button type="button" className="wb g" onClick={() => s.set({ step: 3 })}>
              <Icon name="back" />
              رجوع
            </button>
            <button type="button" className="wb p xl" onClick={() => void pay()} disabled={busy}>
              {busy ? (
                <>
                  <span className="spin2" />
                  بيتم الدفع…
                </>
              ) : (
                <>
                  <Icon name="check" />
                  ادفع {fmt(total)} EGP (تجريبي)
                </>
              )}
            </button>
          </div>
        </>
      )}
    </>
  );
}

/* ---------- 5 · activated ---------- */
export function StepActivated({ onEnter }: { onEnter: () => void }) {
  const sub = useOnboarding((s) => s.sub);
  if (!sub) return null;
  return (
    <div className="onbdone">
      <div className="medal">
        <Icon name="check" />
      </div>
      <span className="eyebrow">الخطوة 5 من 8</span>
      <h2>اشتراكك اتفعّل</h2>
      <p>
        باقة <b>{sub.packageName}</b> شغّالة من <DateLong date={parseDay(sub.startsAt)} /> لحد{' '}
        <DateLong date={parseDay(sub.endsAt)} />.
      </p>
      <div className="g g3 mt" style={{ textAlign: 'start' }}>
        <div className="mini">
          <small>الفاتورة</small>
          <b className="num">{sub.invoice}</b>
        </div>
        <div className="mini">
          <small>المدفوع</small>
          <b>
            {sub.freeTrial ? (
              'ببلاش · عرض الإطلاق'
            ) : (
              <span className="num">
                {fmt(sub.amount)} <small>EGP</small>
              </span>
            )}
          </b>
        </div>
        <div className="mini">
          <small>حد المنتجات</small>
          <b className="num">0 / {sub.limit ?? '∞'}</b>
        </div>
      </div>
      <div className="note warn mt" style={{ textAlign: 'start' }}>
        <Icon name="clock" /> <b>حسابك لسه بيتراجع.</b> تقدر تضيف منتجاتك دلوقتي، وهتظهر للعملاء بعد ما بياعين توافق على
        حسابك وعلى كل منتج.
      </div>
      <button type="button" className="wb p xl mt" onClick={onEnter}>
        <Icon name="dash" />
        ادخل لوحة التاجر
      </button>
    </div>
  );
}
