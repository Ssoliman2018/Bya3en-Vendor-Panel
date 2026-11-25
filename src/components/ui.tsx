'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { Icon, type IconName } from '@/components/Icon';
import { fmt, fmtK } from '@/lib/format';

export type PillColor = 'green' | 'blue' | 'amber' | 'red' | 'violet' | 'gray' | 'navy';

/** Prototype `pill()` status chip. */
export function Pill({ text, color, icon }: { text: string; color: PillColor; icon?: IconName }) {
  return (
    <span className={`st ${color}`}>
      {icon ? <Icon name={icon} /> : null}
      {text}
    </span>
  );
}

export function Num({ children }: { children: React.ReactNode }) {
  return <span className="num">{children}</span>;
}

export function PrototypeTag() {
  return (
    <span className="ptag">
      <b>PROTOTYPE</b>بيانات تجريبية
    </span>
  );
}

/** Prototype `egp()` */
export function Egp({ n, k }: { n: number; k?: boolean }) {
  return (
    <span className="num">
      {k ? fmtK(n) : fmt(n)} <small>EGP</small>
    </span>
  );
}

/** Prototype `kpi()` card. */
export function Kpi({
  k,
  v,
  d,
  icon = 'chart',
  bg = '#F1E8FF',
  fg = '#5E00C7',
  hero,
  onClick,
}: {
  k: string;
  v: React.ReactNode;
  d?: React.ReactNode;
  icon?: IconName;
  bg?: string;
  fg?: string;
  hero?: boolean;
  onClick?: () => void;
}) {
  const body = (
    <>
      <span className="k">
        <i style={{ background: bg, color: fg }}>
          <Icon name={icon} />
        </i>
        {k}
      </span>
      <span className="v">{v}</span>
      {d ? <span className="d">{d}</span> : null}
    </>
  );
  return onClick ? (
    <button type="button" className={`kp ${hero ? 'hero' : ''}`} onClick={onClick}>
      {body}
    </button>
  ) : (
    <div className={`kp ${hero ? 'hero' : ''}`}>{body}</div>
  );
}

export type Col<T> = { t: string; n?: boolean; f: (row: T) => React.ReactNode };

/** Prototype `table()`: `n` columns are numeric (left-aligned, latin digits). */
export function Table<T>({
  cols,
  rows,
  rowKey,
  empty = 'مفيش بيانات',
}: {
  cols: Col<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  empty?: string;
}) {
  if (!rows.length)
    return (
      <div className="tw">
        <div className="empty-w">{empty}</div>
      </div>
    );
  return (
    <div className="tw">
      <table className="wt">
        <thead>
          <tr>
            {cols.map((c, i) => (
              <th key={i} className={c.n ? 'n' : ''}>
                {c.t}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={rowKey(r)}>
              {cols.map((c, i) => (
                <td key={i} className={c.n ? 'n' : ''}>
                  {c.f(r)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Prototype `tabs()`: [key, label, count, hot]. */
export function Tabs<K extends string>({
  items,
  cur,
  onChange,
}: {
  items: [K, string, number?, boolean?][];
  cur: K;
  onChange: (k: K) => void;
}) {
  return (
    <div className="wtabs" role="tablist">
      {items.map(([k, label, c, hot]) => (
        <button
          key={k}
          type="button"
          role="tab"
          className={cur === k ? 'on' : ''}
          aria-selected={cur === k}
          onClick={() => onChange(k)}>
          {label}
          {c != null ? <span className={`ct ${hot && c ? 'hot' : ''}`}>{c}</span> : null}
        </button>
      ))}
    </div>
  );
}

/** Prototype `toggle()` switch. */
export function Toggle({
  on,
  label,
  disabled,
  onChange,
}: {
  on: boolean;
  label?: string;
  disabled?: boolean;
  onChange: () => void;
}) {
  return (
    <button
      type="button"
      className={`wtoggle ${on ? 'on' : ''}`}
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={onChange}>
      <span className="sw" />
      {label}
    </button>
  );
}

/** `raw` bodies render their own `.mb` / `.mf` (for forms whose footer buttons need the form state). */
export type ModalSpec = {
  title: React.ReactNode;
  body: React.ReactNode;
  foot?: React.ReactNode;
  raw?: boolean;
};

/** Prototype `openModal()`; Escape and the scrim close it. */
export function Modal({ spec, onClose }: { spec: ModalSpec | null; onClose: () => void }) {
  useEffect(() => {
    if (!spec) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [spec, onClose]);
  return (
    <>
      <div className={`wscrim ${spec ? 'show' : ''}`} onClick={onClose} />
      <div className={`modal ${spec ? 'show' : ''}`} role="dialog" aria-modal={!!spec} aria-hidden={!spec}>
        {spec ? (
          <>
            <div className="mh">
              <h3>{spec.title}</h3>
              <button type="button" className="x2" onClick={onClose} aria-label="اقفل">
                <Icon name="x" />
              </button>
            </div>
            {spec.raw ? spec.body : <div className="mb">{spec.body}</div>}
            {spec.foot ? <div className="mf">{spec.foot}</div> : null}
          </>
        ) : null}
      </div>
    </>
  );
}

/** Prototype `bars()`: one series, first point on the right (RTL), 3 grid steps. */
export function Bars({ data, color, h = 150 }: { data: { label: string; v: number }[]; color: string; h?: number }) {
  const W = 640;
  const pl = 40;
  const pb = 20;
  const top = 8;
  const max = Math.max(...data.map((x) => x.v), 1);
  const step = Math.pow(10, Math.floor(Math.log10(max)));
  const nice = [1, 2, 2.5, 5, 10].map((x) => x * step).find((x) => x * 3 >= max) ?? max;
  const ymax = nice * 3;
  const bw = (W - pl) / data.length;
  const w = Math.max(3, bw * 0.62);
  return (
    <svg viewBox={`0 0 ${W} ${h}`} role="img">
      {[0, 1, 2, 3].map((k) => {
        const y = top + (h - pb - top) * (1 - k / 3);
        return (
          <g key={k}>
            <line className="gl" x1={0} x2={W - pl + 4} y1={y} y2={y} />
            <text x={W - 2} y={y + 3} textAnchor="end">
              {fmtK(nice * k)}
            </text>
          </g>
        );
      })}
      {data.map((r, i) => {
        const x = W - pl - (i + 1) * bw + (bw - w) / 2;
        const hh = ((h - pb - top) * r.v) / ymax;
        return (
          <g key={i}>
            <rect className="bseg" x={x} y={h - pb - hh} width={w} height={hh} rx={3} fill={color}>
              <title>{`${r.label} · ${fmt(r.v)} EGP`}</title>
            </rect>
            {data.length <= 14 || i % Math.ceil(data.length / 8) === 0 ? (
              <text x={x + w / 2} y={h - 5} textAnchor="middle" style={{ fontFamily: 'Cairo' }}>
                {r.label}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

/** Prototype `hbars()` ranking. */
export function HBars({ rows, color }: { rows: { l: string; v: number; f?: string }[]; color: string }) {
  const max = Math.max(...rows.map((r) => r.v), 1);
  return (
    <div className="hb">
      {rows.map((r, i) => (
        <div className="r" key={i}>
          <span>{r.l}</span>
          <span className="t">
            <i
              style={{
                width: `${Math.max(1.5, (r.v / max) * 100)}%`,
                background: color,
              }}
            />
          </span>
          <b>{r.f ?? fmt(r.v)}</b>
        </div>
      ))}
    </div>
  );
}

/** Prototype `toast()`: one bottom toast at a time, auto-hides after 2.6s. */
export function useToast() {
  const [msg, setMsg] = useState<string | null>(null);
  const [shown, setShown] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const show = useCallback((m: string) => {
    setMsg(m);
    setShown(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setShown(false), 2600);
  }, []);
  const node = (
    <div className={`wtoast ${shown ? 'show' : ''}`} role="status">
      {msg ? (
        <>
          <i>
            <Icon name="check" />
          </i>
          <span>{msg}</span>
        </>
      ) : null}
    </div>
  );
  return [node, show] as const;
}
