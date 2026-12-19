'use client';

import { Icon, type IconName } from '@/components/Icon';
import { Pill, type PillColor } from '@/components/ui';
import { STEPS } from '@/features/onboarding/constants';
import { type OnboardingState, onboardingProgress } from '@/features/onboarding/store';
import { MONTHS } from '@/lib/format';

/** Prototype `dl()`: "17 نوفمبر 2026". */
export function DateLong({ date }: { date: Date }) {
  return (
    <>
      <span className="num">{date.getDate()}</span> {MONTHS[date.getMonth()]}{' '}
      <span className="num">{date.getFullYear()}</span>
    </>
  );
}

/** Prototype `stepper()`: 8 dots + progress bar. `now` is the step being shown (0-based). */
export function Stepper({ state, now }: { state: OnboardingState; now?: number }) {
  const pr = onboardingProgress(state);
  const current = now ?? pr.cur;
  return (
    <>
      <ol className="onbs" aria-label="خطوات التسجيل">
        {STEPS.map(([label], k) => {
          const st = pr.done[k] ? 'done' : k === current ? 'now' : '';
          return (
            <li key={label} className={st} aria-current={k === current ? 'step' : undefined}>
              <span className="dot">{pr.done[k] ? <Icon name="check" /> : <span className="num">{k + 1}</span>}</span>
              <span className="lb">{label}</span>
            </li>
          );
        })}
      </ol>
      <div className="onbbar" role="progressbar" aria-valuemin={0} aria-valuemax={8} aria-valuenow={pr.n}>
        <i style={{ width: `${(pr.n / 8) * 100}%` }} />
      </div>
      <div className="onbn">
        خلّصت <b className="num">{pr.n}</b> من <span className="num">8</span> خطوات
      </div>
    </>
  );
}

type Row = [string, [string, PillColor, IconName | undefined]];

/** Prototype `verif()`: account verification status card. */
export function VerifCard({ state }: { state: OnboardingState }) {
  const registered = !!state.merchant;
  const status = state.review?.merchantStatus;
  const active = status === 'active';
  const refused = status === 'rejected' || status === 'suspended';
  const rows: Row[] = [
    // Phone verification by SMS comes later (phase 2): for now the number is only saved for contact.
    ['رقم الموبايل', state.acct.phone ? ['اتسجّل · التأكيد بـ SMS قريب', 'gray', undefined] : ['—', 'gray', undefined]],
    [
      'البريد الإلكتروني',
      state.acct.verified
        ? ['اتأكّد', 'green', 'check']
        : state.acct.confirmSent
          ? ['لينك التأكيد اتبعت', 'amber', 'clock']
          : ['—', 'gray', undefined],
    ],
    [
      'مستندات النشاط',
      !registered
        ? ['لسه ماترفعتش', 'gray', undefined]
        : active
          ? ['اتراجعت ومقبولة', 'green', 'check']
          : refused
            ? ['اترفضت', 'red', 'x']
            : ['بتتراجع من بياعين', 'amber', 'clock'],
    ],
    [
      'حالة الحساب',
      !registered
        ? ['لسه ماتسجلش', 'gray', undefined]
        : active
          ? ['موثّق ونشط', 'green', 'shield']
          : status === 'suspended'
            ? ['موقوف', 'red', 'pause']
            : status === 'rejected'
              ? ['مرفوض', 'red', 'x']
              : ['مستني التحقق', 'amber', 'clock'],
    ],
  ];
  return (
    <div className="wc vcard">
      <h3>
        <Icon name="shield" />
        التحقق من الحساب
      </h3>
      <div className="vrows">
        {rows.map(([label, [text, color, icon]]) => (
          <div key={label}>
            <span>{label}</span>
            <Pill text={text} color={color} icon={icon} />
          </div>
        ))}
      </div>
      <p className="cap">
        {active
          ? 'حسابك موثّق. منتجاتك بتظهر للعملاء بعد مراجعة كل منتج.'
          : refused && state.review?.merchantRejection
            ? `سبب القرار: ${state.review.merchantRejection}`
            : 'التحقق عادة بياخد من يوم لـ 2 يوم عمل. تقدر تكمّل وتجهّز منتجاتك على ما المراجعة تخلص.'}
      </p>
    </div>
  );
}

export function OnboardingSide({ state }: { state: OnboardingState }) {
  const why: [IconName, string][] = [
    ['users', 'عملاء في كل المحافظات'],
    ['link', 'بيّاعين بيروّجوا منتجاتك بلينكات'],
    ['wallet', 'تسوية أسبوعية لحسابك'],
    ['truck', 'الشحن علينا، والعميل بيدفع مقدّم قبل الشحن'],
  ];
  return (
    <aside className="onbside">
      <VerifCard state={state} />
      <div className="wc why">
        <h3>
          <Icon name="sparkle" />
          ليه تبيع على بياعين؟
        </h3>
        <ul>
          {why.map(([icon, text]) => (
            <li key={text}>
              <Icon name={icon} />
              {text}
            </li>
          ))}
        </ul>
        <p className="cap">مفيش وعود بمبيعات. نتيجتك بتعتمد على منتجك وسعرك وخدمتك.</p>
      </div>
      <div className="wc">
        <h3>
          <Icon name="phone" />
          محتاج مساعدة؟
        </h3>
        <p className="cap">
          فريق دعم التجار: <span className="num">19xxx</span> · merchants@bayya3een.app (تجريبي)
        </p>
      </div>
    </aside>
  );
}

/** Prototype `fld()`: labelled input with hint / error line. */
export function Field({
  id,
  label,
  value,
  onChange,
  error,
  hint,
  ltr,
  type,
  placeholder,
  inputMode,
  optional,
  disabled,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  hint?: React.ReactNode;
  ltr?: boolean;
  type?: string;
  placeholder?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  optional?: boolean;
  disabled?: boolean;
}) {
  return (
    <div className={`fl ${error ? 'bad' : ''}`}>
      <label htmlFor={id}>
        {label}
        {optional ? <small> (اختياري)</small> : null}
      </label>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={ltr ? 'ltr' : undefined}
        dir={ltr ? 'ltr' : undefined}
        type={type}
        placeholder={placeholder}
        inputMode={inputMode}
        autoComplete="off"
        disabled={disabled}
        aria-invalid={!!error}
        aria-describedby={error || hint ? `${id}-h` : undefined}
      />
      {error ? (
        <div className="h err" id={`${id}-h`}>
          {error}
        </div>
      ) : hint ? (
        <div className="h" id={`${id}-h`}>
          {hint}
        </div>
      ) : null}
    </div>
  );
}

export function NavButtons({
  onBack,
  onNext,
  label,
  disabled,
  busy,
}: {
  onBack?: () => void;
  onNext: () => void;
  label: React.ReactNode;
  disabled?: boolean;
  busy?: boolean;
}) {
  return (
    <div className="onbnav">
      {onBack ? (
        <button type="button" className="wb g" onClick={onBack}>
          <Icon name="back" />
          رجوع
        </button>
      ) : (
        <span />
      )}
      <button type="button" className="wb p xl" onClick={onNext} disabled={disabled || busy}>
        {busy ? <span className="spin2" /> : null}
        {label}
        {busy ? null : <Icon name="fwd" />}
      </button>
    </div>
  );
}
