"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import SubscriptionPlans from "@/components/SubscriptionPlans";

function RegisterForm() {
  const searchParams = useSearchParams();
  const isGuestLimitRedirect = searchParams.get("reason") === "guest_limit";
  const selectedPlan = searchParams.get("plan"); // "pro" | "premium" | null

  const [name, setName] = useState("");
  const [designation, setDesignation] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleRegister(e) {
    e.preventDefault();
    setError("");

    const cleanName = name.trim().slice(0, 80);
    const cleanDesignation = designation.trim().slice(0, 80);
    const cleanMobile = mobile.replace(/[\s-]+/g, "").trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName || !cleanMobile || !cleanEmail || !password) {
      setError("নাম, মোবাইল নম্বর, ইমেইল এবং পাসওয়ার্ড অবশ্যই দিতে হবে।");
      return;
    }

    if (!/^(?:\+?88)?01[3-9]\d{8}$/.test(cleanMobile)) {
      setError("সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।");
      return;
    }

    if (password.length < 8) {
      setError("পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।");
      return;
    }

    setLoading(true);
    try {
      const { error: signUpError } = await authClient.signUp.email({
        name: cleanName,
        designation: cleanDesignation,
        mobile: cleanMobile,
        email: cleanEmail,
        password,
      });

      if (signUpError) {
        setError(
          signUpError.message ||
            "রেজিস্ট্রেশন সম্পন্ন হয়নি। তথ্যগুলো যাচাই করে আবার চেষ্টা করুন।"
        );
        return;
      }

      setSuccess(true);
      setName("");
      setDesignation("");
      setMobile("");
      setEmail("");
      setPassword("");
      setShowPassword(false);
    } catch {
      setError("সার্ভারের সাথে সংযোগ করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 sm:py-10 space-y-8">
      {/* Show Pro & Premium Subscription Plans when redirected from Guest Limit */}
      {isGuestLimitRedirect && !success && (
        <SubscriptionPlans
          reason="guest_limit"
          showLoginButton={true}
          showRegisterButton={false}
        />
      )}

      <div className="max-w-md mx-auto bg-white rounded-xl shadow-lg border border-slate-200 p-6 sm:p-8 space-y-5">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold text-[#1a365d]">
            নতুন একাউন্ট তৈরি করুন (Sign Up)
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            {selectedPlan === "premium"
              ? "Premium প্ল্যান (Unlimited) নিতে নিচের তথ্য পূরণ করুন"
              : selectedPlan === "pro"
              ? "Pro প্ল্যান (Max 30) নিতে নিচের তথ্য পূরণ করুন"
              : "প্রয়োজনীয় তথ্য দিয়ে রেজিস্ট্রেশন করুন"}
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-300 text-red-700 rounded-lg p-3 text-sm">
            {error}
          </div>
        )}

        {success ? (
          <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-lg p-4 space-y-3 text-sm leading-relaxed">
            <p className="font-bold text-base">
              রেজিস্ট্রেশন সফলভাবে সম্পন্ন হয়েছে!
            </p>
            <p>
              আপনার একাউন্টটি বর্তমানে অ্যাডমিন অনুমোদনের অপেক্ষায় আছে। অ্যাডমিন
              অনুমোদন দেওয়ার পর আপনি ইমেইল/পাসওয়ার্ড অথবা একই Gmail দিয়ে লগইন
              করতে পারবেন।
            </p>
            <Link href="/login" className="btn btn-primary btn-sm w-full">
              লগইন পেজে যান (Go to Login)
            </Link>
          </div>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label
                htmlFor="name"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                id="name"
                type="text"
                required
                maxLength={80}
                autoComplete="name"
                placeholder=""
                className="input input-bordered w-full text-base"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div>
              <label
                htmlFor="designation"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Designation
              </label>
              <input
                id="designation"
                type="text"
                maxLength={80}
                autoComplete="organization-title"
                placeholder="Officer/Development Manager"
                className="input input-bordered w-full text-base"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
              />
            </div>

            <div>
              <label
                htmlFor="mobile"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Mobile Number <span className="text-red-500">*</span>
              </label>
              <input
                id="mobile"
                type="tel"
                inputMode="tel"
                required
                maxLength={15}
                autoComplete="tel"
                placeholder="017XXXXXXXX"
                className="input input-bordered w-full text-base"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
              />
            </div>

            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Email <span className="text-red-500">*</span>
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                className="input input-bordered w-full text-base"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Password(কমপক্ষে ৮ অক্ষর){" "}
                <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="••••••••"
                  className="input input-bordered w-full pr-12 text-base"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? "পাসওয়ার্ড লুকান (Hide password)"
                      : "পাসওয়ার্ড দেখুন (Show password)"
                  }
                  title={
                    showPassword
                      ? "পাসওয়ার্ড লুকান (Hide password)"
                      : "পাসওয়ার্ড দেখুন (Show password)"
                  }
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-slate-700 focus:outline-none"
                >
                  {showPassword ? (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="w-5 h-5"
                      aria-hidden="true"
                    >
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                      <path d="m1 1 22 22" />
                      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                    </svg>
                  ) : (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="w-5 h-5"
                      aria-hidden="true"
                    >
                      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary w-full text-base font-semibold"
            >
              {loading ? "রেজিস্ট্রেশন হচ্ছে..." : "রেজিস্টার করুন (Sign Up)"}
            </button>
          </form>
        )}

        <p className="text-center text-xs sm:text-sm text-slate-600">
          আগে থেকেই একাউন্ট আছে?{" "}
          <Link
            href="/login"
            className="text-[#1a365d] font-semibold hover:underline"
          >
            লগইন করুন (Login)
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-md mx-auto px-4 py-10 text-center text-sm text-slate-500">
          লোড হচ্ছে...
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}