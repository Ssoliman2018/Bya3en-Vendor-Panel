import type { PayMethod } from '@/features/onboarding/constants';
import type {
  FirstProduct,
  OnboardingState,
  ReviewStatus,
  Submission,
  Subscription,
} from '@/features/onboarding/store';
import { ensureMerchantAuth, getSession } from '@/lib/auth';
import { getSupabaseBrowser } from '@/lib/supabase';

const ERRORS: Record<string, string> = {
  phone_taken: 'رقم الموبايل ده متسجّل قبل كده كتاجر',
  invalid_name: 'اكتب اسمك الأول واسم العيلة',
  invalid_phone: 'رقم الموبايل مش صحيح',
  invalid_email: 'البريد مش صحيح',
  invalid_store: 'اكتب اسم المتجر',
  invalid_national_id: 'الرقم القومي 14 رقم',
  invalid_tax_id: 'رقم البطاقة الضريبية 9 أرقام',
  invalid_cr: 'اكتب رقم السجل التجاري',
  invalid_payout: 'عنوان إنستاباي لازم ينتهي بـ @instapay، ورقم المحفظة 11 رقم يبدأ بـ 01',
  missing_documents: 'ارفع وش وضهر بطاقة الرقم القومي',
  doc_type: 'المستند لازم يكون صورة (JPG أو PNG أو WEBP) أو PDF',
  doc_size: 'الملف أكبر من 10 ميجا',
  doc_upload: 'الملف ما اترفعش · جرّب تاني',
  invalid_document_kind: 'المستند ده مش مطلوب منك',
  invalid_document_file: 'الملف ما اترفعش صح · ارفعه تاني',
  document_already_approved: 'المستند ده اتوافق عليه خلاص',
  invalid_promo: 'كود الخصم مش صالح',
  already_subscribed: 'الاشتراك اتدفع قبل كده',
  launch_offer_full: 'أماكن عرض الإطلاق خلصت دلوقتي. راجع السعر وادفع لو حابب تكمّل',
  already_registered: 'الحساب ده مسجّل كتاجر قبل كده · سجّل دخول',
  not_authenticated: 'سجّل دخول الأول عشان تكمل',
  not_a_merchant: 'الحساب ده مش مربوط بتاجر',
  email_unconfirmed: 'أكّد بريدك من اللينك اللي اتبعتلك الأول، ولو مش لاقيه ابدأ التسجيل بنفس البريد وهنبعته تاني',
  email_rate_limit: 'اتبعت إيميلات كتير في وقت قصير · استنى شوية وجرّب تاني',
  invalid_password: 'كلمة السر لازم 8 حروف على الأقل',
  'Invalid login credentials': 'بيانات الدخول غلط · جرّب تاني',
  over_email_send_rate_limit: 'اتبعت إيميلات كتير في وقت قصير · استنى شوية وجرّب تاني',
  invalid_merchant: 'طلب التسجيل مش موجود أو اتراجع خلاص · ابدأ تاني',
  no_subscription: 'مفيش اشتراك نشط · جدّد باقتك الأول',
  invalid_product_name: 'اسم المنتج لازم 15 حرف على الأقل',
  invalid_price: 'اكتب سعر البيع',
  invalid_old_price: 'السعر قبل الخصم لازم يكون أكبر من سعر البيع',
  invalid_stock: 'اكتب الكمية المتاحة',
  invalid_description: 'الوصف لازم 40 حرف على الأقل',
  missing_photos: 'ضيف 3 صور على الأقل',
  invalid_photo: 'في صورة مش مرفوعة صح · شيلها وارفعها تاني',
  photo_type: 'الصورة لازم تكون JPG أو PNG أو WEBP',
  photo_size: 'الصورة أكبر من 5 ميجا · صغّرها وجرّب تاني',
  photo_upload: 'الصورة ما اترفعتش · جرّب تاني',
  discount_out_of_range: 'الخصم لازم يكون جوه حدود القسم',
  invalid_shipping: 'اكتب الوزن والمقاسات ونوع الشحن',
  limit_reached: 'وصلت لحد المنتجات في باقتك · رقّي الباقة',
  invalid_product: 'المنتج ده مش متاح للتعديل',
  invalid_category: 'اختار قسم صحيح',
  invalid_item: 'المنتج ده مش في طلباتك',
  invalid_transition: 'الحالة دي اتغيّرت · حدّث الصفحة',
  invalid_package: 'الباقة دي مش متاحة',
  invalid_method: 'اختار طريقة دفع',
  over_limit: 'عندك منتجات أكتر من حد الباقة دي',
};

export function errorMessage(e: unknown) {
  const msg = e && typeof e === 'object' && 'message' in e ? String(e.message) : '';
  return ERRORS[msg] ?? 'حصلت مشكلة في الاتصال · جرّب تاني';
}

export async function registerMerchant(s: OnboardingState) {
  const { acct, biz, docs } = s;
  // Already signed in (step 1, or the confirmation link in this browser): no password needed.
  if (!(await getSession())) {
    if (!acct.pw || acct.pw.length < 8) throw new Error('invalid_password');
    await ensureMerchantAuth(acct.email, acct.pw);
  }
  const { data, error } = await getSupabaseBrowser().rpc('register_merchant', {
    p_contact_name: acct.name,
    p_phone: acct.phone,
    p_email: acct.email,
    p_store_name: biz.store,
    p_kind: biz.kind,
    p_national_id: biz.nid,
    p_tax_id: biz.tax,
    p_cr_number: biz.kind === 'co' ? biz.cr : null,
    p_category: biz.cat,
    p_governorate: biz.gov,
    p_area: biz.area,
    p_address: biz.addr,
    p_payout_method: biz.payout,
    p_payout_account: biz.acct,
    p_documents: (Object.keys(docs) as (keyof typeof docs)[]).flatMap((k) => {
      const d = docs[k];
      return d ? [{ kind: k, path: d.path, name: d.name }] : [];
    }),
    p_package: s.pkg,
  });
  if (error) throw error;
  const row = (data as { id: string; marketplace_fee_pct: number }[])[0];
  return { id: row.id, fee: Number(row.marketplace_fee_pct) };
}

export type PromoCheck = { ok: true; code: string; label: string; pct: number } | { ok: false; why: string };

export async function checkPromo(code: string): Promise<PromoCheck> {
  const { data, error } = await getSupabaseBrowser().rpc('merchant_promo', {
    p_code: code,
  });
  if (error) throw error;
  const r = (
    data as {
      code: string;
      label_ar: string;
      pct: number;
      ok: boolean;
      reason: string;
    }[]
  )[0];
  return r.ok ? { ok: true, code: r.code, label: r.label_ar, pct: Number(r.pct) } : { ok: false, why: r.reason };
}

/** `myTrialEnds`: the signed-in merchant's last free day, if they are on the offer. */
export type LaunchOffer = { open: boolean; left: number; total: number; months: number; myTrialEnds: string | null };

/** Launch offer: are free slots left for the first merchants. Live, never cached. */
export async function fetchLaunchOffer(): Promise<LaunchOffer> {
  const { data, error } = await getSupabaseBrowser().rpc('merchant_launch_offer');
  if (error) throw error;
  const r = data as LaunchOffer;
  return {
    open: Boolean(r.open),
    left: Number(r.left),
    total: Number(r.total),
    months: Number(r.months),
    myTrialEnds: r.myTrialEnds ?? null,
  };
}

/** `expectFree`: the page showed the launch offer; the server refuses rather than charge if the slots ran out. */
export async function subscribeMerchant(
  merchantId: string,
  pkg: string,
  method: PayMethod,
  promo: string | null,
  expectFree = false,
): Promise<Subscription> {
  const { data, error } = await getSupabaseBrowser().rpc('merchant_subscribe', {
    p_merchant: merchantId,
    p_package: pkg,
    p_method: method,
    p_promo: promo,
    p_expect_free: expectFree,
  });
  if (error) throw error;
  const r = (
    data as {
      invoice_code: string;
      subscription_code: string;
      package_name: string;
      amount_egp: number;
      product_limit: number | null;
      starts_at: string;
      ends_at: string;
      free_trial: boolean;
    }[]
  )[0];
  return {
    freeTrial: Boolean(r.free_trial),
    invoice: r.invoice_code,
    code: r.subscription_code,
    packageName: r.package_name,
    amount: Number(r.amount_egp),
    limit: r.product_limit,
    startsAt: r.starts_at,
    endsAt: r.ends_at,
  };
}

/** Steps 6 + "عدّل وابعت تاني": `retry` resubmits a rejected product under the same code. */
export async function submitProduct(
  merchantId: string,
  fp: FirstProduct,
  retry: string | null,
  category: string | null = null,
): Promise<Submission> {
  const { data, error } = await getSupabaseBrowser().rpc('merchant_submit_product', {
    p_merchant: merchantId,
    p_name: fp.name,
    p_price: Number(fp.price),
    p_discount_pct: Number(fp.discount),
    p_old_price: fp.old ? Number(fp.old) : null,
    p_stock: Number(fp.stock),
    p_description: fp.desc,
    p_photos: fp.photos,
    p_weight_kg: Number(fp.weight),
    p_length_cm: Number(fp.length),
    p_width_cm: Number(fp.width),
    p_height_cm: Number(fp.height),
    p_shipping_type: fp.shipType,
    p_product: retry,
    p_category: category,
  });
  if (error) throw error;
  const r = (data as { id: string; submission_code: string; submitted_at: string }[])[0];
  return { id: r.id, code: r.submission_code, submittedAt: r.submitted_at };
}

export async function fetchReviewStatus(merchantId: string): Promise<ReviewStatus> {
  const { data, error } = await getSupabaseBrowser().rpc('merchant_review_status', {
    p_merchant: merchantId,
  });
  if (error) throw error;
  const r = (
    data as {
      merchant_status: ReviewStatus['merchantStatus'];
      merchant_rejection: string | null;
      product_id: string | null;
      submission_code: string | null;
      name_ar: string | null;
      category_name: string | null;
      product_status: ReviewStatus['productStatus'];
      rejection_reason: string | null;
      submitted_at: string | null;
      reviewed_at: string | null;
      live_count: number;
    }[]
  )[0];
  return {
    merchantStatus: r.merchant_status,
    merchantRejection: r.merchant_rejection,
    productId: r.product_id,
    code: r.submission_code,
    name: r.name_ar,
    categoryName: r.category_name,
    productStatus: r.product_status,
    rejectionReason: r.rejection_reason,
    submittedAt: r.submitted_at,
    reviewedAt: r.reviewed_at,
    liveCount: r.live_count,
  };
}
