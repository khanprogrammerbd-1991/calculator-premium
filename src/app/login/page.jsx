"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { signIn } from "@/lib/auth-client";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(() =>
    searchParams.get("error")
      ? "আপনার Google একাউন্টটি তৈরি হয়েছে অথবা অ্যাডমিন অনুমোদনের অপেক্ষায় আছে। অনুমোদনের পর আবার লগইন করুন।"
      : ""
  );
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const { error: signInError } = await signIn.email({
      email: email.toLowerCase().trim(),
      password,
    });

    setLoading(false);

    if (signInError) {
      setError(signInError.message || "ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।");
      return;
    }

    router.push("/calculator");
    router.refresh();
  }

  async function handleGoogleLogin() {
    setError("");
    setLoading(true);
    await signIn.social({
      provider: "google",
      callbackURL: "/calculator",
      errorCallbackURL: "/login",
    });
  }

  return (
    <div className="max-w-md mx-auto px-4 py-10">
      <div className="card bg-white shadow-xl border border-slate-200">
        <div className="card-body space-y-3">
          <h1 className="card-title text-2xl justify-center text-[#1a365d]">
            একাউন্টে লগইন করুন (Login)
          </h1>

          {error && <div className="alert alert-error text-xs">{error}</div>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                className="input input-bordered w-full text-base"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                className="input input-bordered w-full text-base"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary w-full"
            >
              {loading ? "লগইন হচ্ছে..." : "লগইন করুন (Login)"}
            </button>
          </form>

          <div className="divider text-xs text-slate-400 my-2">অথবা (OR)</div>

          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleLogin}
            className="btn btn-outline w-full gap-2"
          >
            Google দিয়ে লগইন করুন (Continue with Google)
          </button>

          <div className="text-center text-sm text-slate-600 pt-2 space-y-1.5">
            <p>
              নতুন ইউজার?{" "}
              <Link
                href="/register"
                className="link link-primary font-semibold"
              >
                Sign Up করুন
              </Link>
            </p>
            <p>
              অথবা{" "}
              <Link
                href="/calculator"
                className="link text-amber-700 font-medium"
              >
                Guest হিসেবে ৫টি ফ্রি হিসাব দেখুন
              </Link>
            </p>
            <p className="text-xs text-slate-500 pt-1 border-t border-slate-100">
              পাসওয়ার্ড ভুলে গেলে অ্যাডমিনের সাথে যোগাযোগ করে নতুন পাসওয়ার্ড
              সেট করে নিন।
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-md mx-auto px-4 py-10 text-center text-sm text-slate-500">
          লোড হচ্ছে...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}