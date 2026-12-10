"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";

function RegisterForm() {
  const searchParams = useSearchParams();
  const isGuestLimitRedirect = searchParams.get("reason") === "guest_limit";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleRegister(e) {
    e.preventDefault();
    setError("");

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName || !cleanEmail || !password) {
      setError("নাম, ইমেইল এবং পাসওয়ার্ড অবশ্যই দিতে হবে।");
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
      setEmail("");
      setPassword("");
    } catch {
      setError("সার্ভারের সাথে সংযোগ করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-10">
      <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-6 sm:p-8 space-y-5">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold text-[#1a365d]">
            নতুন একাউন্ট তৈরি করুন (Sign Up)
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            নাম, ইমেইল ও পাসওয়ার্ড দিয়ে রেজিস্ট্রেশন করুন
          </p>
        </div>

        {isGuestLimitRedirect && !success && (
          <div className="bg-amber-50 border border-amber-300 text-amber-900 rounded-lg p-3 text-xs sm:text-sm">
            গেস্ট হিসেবে আপনার ৫টি ফ্রি হিসাব শেষ হয়েছে। আনলিমিটেড হিসাব করতে
            নিচের ফর্মটি পূরণ করে রেজিস্টার করুন।
          </div>
        )}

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
              অনুমোদন দেওয়ার পর আপনি ইমেইল/পাসওয়ার্ড অথবা একই Gmail দিয়ে লগইন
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
                পূর্ণ নাম (Full Name)
              </label>
              <input
                id="name"
                type="text"
                required
                maxLength={80}
                autoComplete="name"
                placeholder="যেমন: Md. Abdul Karim"
                className="input input-bordered w-full text-base"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                ইমেইল (Email)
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
                পাসওয়ার্ড (Password — কমপক্ষে ৮ অক্ষর)
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="••••••••"
                className="input input-bordered w-full text-base"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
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