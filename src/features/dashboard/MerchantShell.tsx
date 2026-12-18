'use client';

import Image from 'next/image';
import { useState } from 'react';

import { Icon, type IconName } from '@/components/Icon';
import { PrototypeTag } from '@/components/ui';

export type MerchantPage =
  'home' | 'products' | 'orders' | 'reports' | 'fees' | 'documents' | 'sub' | 'checkout' | 'first' | 'review';

type NavPage = Exclude<MerchantPage, 'first' | 'review' | 'checkout'>;

/** Onboarding pages live under "منتجاتي", checkout under "اشتراكي". */
const NAV_OF: Record<MerchantPage, NavPage> = {
  home: 'home',
  products: 'products',
  orders: 'orders',
  reports: 'reports',
  fees: 'fees',
  documents: 'documents',
  sub: 'sub',
  checkout: 'sub',
  first: 'products',
  review: 'products',
};

const NAV: [NavPage, string, IconName][] = [
  ['home', 'نظرة عامة', 'dash'],
  ['products', 'منتجاتي', 'box'],
  ['orders', 'الطلبات', 'pkg'],
  ['reports', 'تقارير المبيعات', 'chart'],
  ['fees', 'التسويات والاشتراك', 'wallet'],
  ['documents', 'مستنداتي', 'doc'],
  ['sub', 'اشتراكي', 'crown'],
];

const TITLES: Record<MerchantPage, string> = {
  home: 'نظرة عامة',
  products: 'منتجاتي',
  orders: 'الطلبات',
  reports: 'تقارير المبيعات',
  fees: 'التسويات والاشتراك',
  documents: 'مستنداتي',
  sub: 'اشتراكي',
  checkout: 'دفع الاشتراك',
  first: 'أضف أول منتج',
  review: 'مراجعة منتجك',
};

export type Picker = {
  value: string;
  options: [string, string][];
  onChange: (id: string) => void;
};

/** Prototype `MERCHANT.shell()`: navy sidebar + white top bar + scrolling body. */
export function MerchantShell({
  page,
  storeName,
  onNavigate,
  picker,
  onSignOut,
  badges,
  children,
  overlay,
}: {
  page: MerchantPage;
  storeName: string;
  onNavigate: (p: MerchantPage) => void;
  picker: Picker | null;
  onSignOut?: () => void;
  badges: Partial<Record<NavPage, string | number>>;
  children: React.ReactNode;
  overlay: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="web">
      <aside className={`side ${open ? 'open' : ''}`}>
        <div className="brand">
          <Image src="/logo.png" alt="بياعين" width={38} height={38} style={{ width: 38, height: 38 }} priority />
          <div>
            <b>بياعين للتجار</b>
            <span>Merchant · Bayya3een</span>
          </div>
        </div>
        <div className="who">
          <small>حساب التاجر</small>
          {storeName}
          {picker ? (
            <select value={picker.value} onChange={(e) => picker.onChange(e.target.value)} aria-label="التاجر">
              {picker.options.map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          ) : null}
        </div>
        <nav aria-label="أقسام التاجر">
          {NAV.map(([k, label, icon]) => (
            <button
              key={k}
              type="button"
              className={NAV_OF[page] === k ? 'on' : ''}
              aria-current={NAV_OF[page] === k ? 'page' : undefined}
              onClick={() => {
                setOpen(false);
                onNavigate(k);
              }}>
              <Icon name={icon} />
              <span>{label}</span>
              {badges[k] ? <span className="ct">{badges[k]}</span> : null}
            </button>
          ))}
        </nav>
        <div className="foot">
          بتشوف بيانات نشاطك بس
          {onSignOut ? (
            <>
              {' · '}
              <button type="button" className="lnk" onClick={onSignOut}>
                تسجيل الخروج
              </button>
            </>
          ) : null}
        </div>
      </aside>
      <div className="wmain">
        <header className="wtop">
          <button type="button" className="x2 menu" onClick={() => setOpen((o) => !o)} aria-label="القائمة">
            <Icon name="menu" />
          </button>
          <div>
            <div className="crumb">لوحة التاجر · {storeName}</div>
            <h1>{TITLES[page]}</h1>
          </div>
          <span className="sp" />
          {onSignOut ? (
            <button type="button" className="wb g sm" onClick={onSignOut}>
              خروج
            </button>
          ) : null}
          <PrototypeTag />
        </header>
        <div className="wbody">
          <div className="page">{children}</div>
        </div>
      </div>
      {overlay}
    </div>
  );
}
