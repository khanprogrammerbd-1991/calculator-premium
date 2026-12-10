"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const oauthError = searchParams.get("error");

  const isNotRegistered =
    oauthError === "signup_disabled" || oauthError === "account_not_linked";
  const isPendingApproval =
    oauthError === "FORBIDDEN" ||
    oauthError === "unable_to_create_session" ||
    oauthError === "account_pending";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  async function handleEmailLogin(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { error: signInError } = await authClient.signIn.email({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError(
          signInError.message ||
            "লগইন ব্যর্থ হয়েছে। ইমেইল ও পাসওয়ার্ড যাচাই করুন।"
        );
        return;
      }

      router.push("/calculator");
      router.refresh();
    } catch {
      setError("সার্ভারের সাথে সংযোগ করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setError("");
    setGoogleLoading(true);

    try {
      await authClient.signIn.social({
        provider: "google",
        callbackURL: "/calculator",
        errorCallbackURL: "/login",
      });
    } catch {
      setError("Google লগইন শুরু করা সম্ভব হয়নি। আবার চেষ্টা করুন।");
      setGoogleLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-10">
      <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-6 sm:p-8 space-y-5">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold text-[#1a365d]">
            লগইন করুন (Sign In)
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            জেবিসি প্রিমিয়াম ক্যালকুলেটরে প্রবেশ করুন
          </p>
        </div>

        {isNotRegistered && (
          <div className="bg-red-50 border border-red-300 text-red-800 rounded-lg p-3.5 text-sm leading-relaxed">
            <p className="font-bold">এই ইমেইলটি এখনো নিবন্ধিত নয়</p>
            <p className="mt-1 text-xs sm:text-sm">
              শুধুমাত্র নিবন্ধিত ও অনুমোদিত ইমেইল দিয়ে Google লগইন করা যাবে।
              অনুগ্রহ করে প্রথমে{" "}
              <Link href="/register" className="font-bold underline">
                রেজিস্টার করুন (Sign Up)
              </Link>
              ।
            </p>
          </div>
        )}

        {isPendingApproval && (
          <div className="bg-amber-50 border border-amber-300 text-amber-900 rounded-lg p-3.5 text-sm leading-relaxed">
            <p className="font-bold">একাউন্টটি অনুমোদনের অপেক্ষায় আছে</p>
            <p className="mt-1 text-xs sm:text-sm">
              অ্যাডমিন আপনার একাউন্টটি অনুমোদন করার পর আপনি লগইন করতে পারবেন।
            </p>
          </div>
        )}

        {oauthError && !isNotRegistered && !isPendingApproval && (
          <div className="bg-red-50 border border-red-300 text-red-700 rounded-lg p-3 text-sm">
            Google লগইন সম্পন্ন হয়নি ({oauthError})। অনুগ্রহ করে আবার চেষ্টা
            করুন।
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-300 text-red-700 rounded-lg p-3 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleEmailLogin} className="space-y-4">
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
              পাসওয়ার্ড (Password)
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="••••••••"
              className="input input-bordered w-full text-base"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="btn btn-primary w-full text-base font-semibold"
          >
            {loading ? "লগইন হচ্ছে..." : "লগইন করুন (Login)"}
          </button>
        </form>

        <div className="divider text-xs text-slate-400">অথবা (OR)</div>

        <div className="space-y-1.5">
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading || googleLoading}
            className="btn btn-outline w-full text-sm sm:text-base flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
              />
            </svg>
            {googleLoading ? "Google-এ যাচ্ছে..." : "Google দিয়ে লগইন করুন"}
          </button>
          <p className="text-[11px] text-center text-slate-500">
            * শুধুমাত্র পূর্বে নিবন্ধিত ও অনুমোদিত ইমেইল দিয়ে Google লগইন করা যাবে।
          </p>
        </div>

        <p className="text-center text-xs sm:text-sm text-slate-600">
          নতুন ব্যবহারকারী?{" "}
          <Link
            href="/register"
            className="text-[#1a365d] font-semibold hover:underline"
          >
            রেজিস্টার করুন (Sign Up)
          </Link>
        </p>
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