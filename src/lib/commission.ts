/** Affiliate commission % from customer vs seller price. Must stay within 2.5–15%. */
export function commissionPct(customer: number, seller: number): number | null {
  if (!(customer > 0) || !(seller > 0) || seller >= customer) return null;
  const pct = Math.round(((customer - seller) * 10000) / customer) / 100;
  if (pct < 2.5 || pct > 15) return null;
  return pct;
}

export function commissionHint(customer: number, seller: number): string | null {
  if (!(customer > 0) || !(seller > 0)) return null;
  if (seller >= customer) return 'سعر البيّاع لازم يكون أقل من سعر العميل';
  const pct = Math.round(((customer - seller) * 10000) / customer) / 100;
  if (pct < 2.5) return 'عمولة البيّاع أقل من 2.5% · قلّل سعر البيّاع أو زوّد سعر العميل';
  if (pct > 15) return 'عمولة البيّاع أكتر من 15% · زوّد سعر البيّاع أو قلّل سعر العميل';
  return null;
}
