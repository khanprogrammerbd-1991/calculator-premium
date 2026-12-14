"use client";

import Link from "next/link";

// Optional: Set your BDT prices or Admin WhatsApp number here anytime (leave "" to hide)
const PLAN_CONFIG = {
  proPrice: "", // e.g. "৳৫০০ / মাস"
  premiumPrice: "", // e.g. "৳১,০০০ / মাস"
  adminWhatsApp: "", // e.g. "88017XXXXXXXX"
};

const PRO_FEATURES = [
  "আনলিমিটেড JBC প্রিমিয়াম ক্যালকুলেশন ",
  "সরাসরি প্রিন্ট ও PDF কোটেশন ডাউনলোড (নাম, পদবি ও মোবাইলসহ)",
  "সর্বোচ্চ ৩০ জন পলিসিহোল্ডারের তথ্য সংরক্ষণ ও পরিচালনা",
  "বকেয়া ও আসন্ন কিস্তির অটোমেটিক রিমাইন্ডার এবং ১-ক্লিক WhatsApp মেসেজ",
  "পলিসিহোল্ডার তালিকা Excel / CSV ফরম্যাটে ডাউনলোড",
];

const PREMIUM_FEATURES = [
  "Pro প্ল্যানের সকল সুবিধা অন্তর্ভুক্ত",
  "আনলিমিটেড (Unlimited) পলিসিহোল্ডারের তথ্য সংরক্ষণ ও পরিচালনা",
  "সীমাহীন কিস্তি ট্র্যাকিং ও ১-ক্লিক WhatsApp রিমাইন্ডার",
  "আনলিমিটেড PDF কোটেশন তৈরি ও প্রিন্ট সুবিধা",
  "অগ্রাধিকারভিত্তিক টেকনিক্যাল সাপোর্ট (Priority Support)",
];

const REASON_BANNERS = {
  guest_limit: {
    title: "গেস্ট মোডের ফ্রি হিসাবের সীমা শেষ হয়েছে (Guest Limit Reached)",
    subtitle:
      "আনলিমিটেড প্রিমিয়াম হিসাব, প্রিন্ট/PDF কোটেশন এবং পলিসিহোল্ডার ড্যাশবোর্ড ব্যবহার করতে নিচের Pro অথবা Premium প্ল্যান বেছে নিন।",
  },
  unauthorized: {
    title: "অ্যাকাউন্ট অনুমোদন বা সাবস্ক্রিপশন প্রয়োজন (Access Restricted)",
    subtitle:
      "এই অ্যাকাউন্টটি এখনো অনুমোদিত নয় অথবা অনুমোদিত সদস্যদের জন্য সংরক্ষিত। নিচের Pro বা Premium প্ল্যান দেখে রেজিস্ট্রেশন বা অনুমোদনের জন্য যোগাযোগ করুন।",
  },
  expired: {
    title: "সাবস্ক্রিপশনের মেয়াদ শেষ হয়েছে (Subscription Expired)",
    subtitle:
      "পুনরায় ক্যালকুলেটর, PDF কোটেশন ও এজেন্ট ড্যাশবোর্ড চালু করতে Pro অথবা Premium প্ল্যান নবায়ন করুন।",
  },
};

export default function SubscriptionPlans({
  reason = "guest_limit",
  showLoginButton = true,
  showRegisterButton = true,
}) {
  const banner = REASON_BANNERS[reason] || REASON_BANNERS.guest_limit;

  function buildAdminContactLink(planName) {
    if (!PLAN_CONFIG.adminWhatsApp) return null;
    const msg = `আসসালামু আলাইকুম, আমি JBC Premium Calculator-এর ${planName} প্ল্যানটি সক্রিয় করতে চাই।`;
    return `https://wa.me/${PLAN_CONFIG.adminWhatsApp}?text=${encodeURIComponent(
      msg
    )}`;
  }

  return (
    <section className="bg-white rounded-xl shadow-md border border-slate-200 p-5 sm:p-7 space-y-6 no-print">
      {/* Contextual Notice Header */}
      <div className="rounded-xl bg-amber-50 border border-amber-300 p-4 text-center space-y-1">
        <h2 className="text-base sm:text-lg font-bold text-[#1a365d]">
          {banner.title}
        </h2>
        <p className="text-xs sm:text-sm text-slate-700 max-w-2xl mx-auto leading-relaxed">
          {banner.subtitle}
        </p>
      </div>

      {/* Pro & Premium Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* PRO PLAN CARD */}
        <div className="rounded-xl border-2 border-sky-200 bg-slate-50/70 p-5 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="badge badge-info text-white font-semibold">
                Pro Plan
              </span>
              <span className="text-xs font-bold text-sky-800 bg-sky-100 px-2.5 py-0.5 rounded-full">
                Max 30 Policyholders
              </span>
            </div>

            <div>
              <h3 className="text-xl font-extrabold text-[#1a365d]">
                প্রো প্ল্যান (Pro)
              </h3>
              {PLAN_CONFIG.proPrice ? (
                <p className="text-lg font-bold text-emerald-700 mt-1">
                  {PLAN_CONFIG.proPrice}
                </p>
              ) : (
                <p className="text-xs text-slate-500 mt-0.5">
                  নিয়মিত ব্যবহারকারীদের জন্য আদর্শ প্যাকেজ
                </p>
              )}
            </div>

            <ul className="space-y-2 text-xs sm:text-sm text-slate-700 pt-1">
              {PRO_FEATURES.map((feat, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-emerald-600 font-bold mt-0.5">✓</span>
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-2 space-y-2">
            {showRegisterButton && (
              <Link
                href="/register?plan=pro"
                className="btn btn-outline btn-primary w-full font-semibold"
              >
                Pro প্ল্যানের জন্য রেজিস্টার করুন
              </Link>
            )}
            {buildAdminContactLink("Pro") && (
              <a
                href={buildAdminContactLink("Pro")}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-xs bg-emerald-600 hover:bg-emerald-700 text-white border-none w-full"
              >
                WhatsApp-এ অ্যাক্টিভেশন অনুরোধ পাঠান
              </a>
            )}
          </div>
        </div>

        {/* PREMIUM PLAN CARD */}
        <div className="rounded-xl border-2 border-[#1a365d] bg-[#f0f9ff]/60 p-5 flex flex-col justify-between space-y-5 relative">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="badge badge-warning font-bold">
                Premium Plan
              </span>
              <span className="text-xs font-bold text-white bg-[#1a365d] px-2.5 py-0.5 rounded-full">
                Unlimited Policyholders
              </span>
            </div>

            <div>
              <h3 className="text-xl font-extrabold text-[#1a365d]">
                প্রিমিয়াম প্ল্যান (Premium)
              </h3>
              {PLAN_CONFIG.premiumPrice ? (
                <p className="text-lg font-bold text-emerald-700 mt-1">
                  {PLAN_CONFIG.premiumPrice}
                </p>
              ) : (
                <p className="text-xs text-slate-600 mt-0.5">
                  আনলিমিটেড সুবিধা
                </p>
              )}
            </div>

            <ul className="space-y-2 text-xs sm:text-sm text-slate-800 pt-1">
              {PREMIUM_FEATURES.map((feat, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-emerald-600 font-bold mt-0.5">✓</span>
                  <span className={idx === 1 ? "font-semibold" : ""}>
                    {feat}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-2 space-y-2">
            {showRegisterButton && (
              <Link
                href="/register?plan=premium"
                className="btn btn-primary w-full font-semibold"
              >
                Premium প্ল্যানের জন্য রেজিস্টার করুন
              </Link>
            )}
            {buildAdminContactLink("Premium") && (
              <a
                href={buildAdminContactLink("Premium")}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-xs bg-emerald-600 hover:bg-emerald-700 text-white border-none w-full"
              >
                WhatsApp-এ অ্যাক্টিভেশন অনুরোধ পাঠান
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Login Prompt */}
      {showLoginButton && (
        <div className="text-center text-xs sm:text-sm text-slate-600 border-t border-slate-200 pt-4">
          ইতিমধ্যে অনুমোদিত অ্যাকাউন্ট আছে?{" "}
          <Link
            href="/login"
            className="font-bold text-[#1a365d] underline hover:text-sky-700"
          >
            এখানে লগইন করুন (Login)
          </Link>
        </div>
      )}
    </section>
  );
}