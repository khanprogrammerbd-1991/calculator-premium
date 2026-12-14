"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "@/lib/auth-client";
import SubscriptionPlans from "@/components/SubscriptionPlans";

function mapAuthError(rawMessage) {
  const msg = String(rawMessage || "").trim();
  if (!msg) return "";

  if (msg.includes("SUBSCRIPTION_EXPIRED")) {
    return msg;
  }
  if (
    msg.toLowerCase().includes("invalid email or password") ||
    msg.toLowerCase().includes("invalid credentials")
  ) {
    return "ইমেইল অথবা পাসওয়ার্ড সঠিক নয়। অনুগ্রহ করে আবার চেষ্টা করুন।";
  }
  if (msg.toLowerCase().includes("signup_disabled")) {
    return "এই Google ইমেইলটি নিবন্ধিত নয়। অনুগ্রহ করে প্রথমে রেজিস্টার করুন এবং অ্যাডমিন অনুমোদনের পর লগইন করুন।";
  }
  if (msg.toLowerCase().includes("too many requests")) {
    return "অনেকবার ভুল চেষ্টা করা হয়েছে। ১ মিনিট পর আবার চেষ্টা করুন।";
  }
  return msg;
}

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlReason = searchParams.get("reason");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(() => {
    const queryError =
      searchParams.get("error_description") || searchParams.get("error");
    return queryError ? mapAuthError(decodeURIComponent(queryError)) : "";
  });

  async function handleEmailLogin(e) {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    try {
      const { error } = await signIn.email({
        email: email.trim(),
        password,
        callbackURL: "/dashboard",
      });

      if (error) {
        setErrorMsg(
          mapAuthError(
            error.message || "লগইন করা সম্ভব হয়নি। অনুগ্রহ করে আবার চেষ্টা করুন।"
          )
        );
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setErrorMsg("সার্ভারের সাথে সংযোগ স্থাপন করা সম্ভব হয়নি।");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setErrorMsg("");
    setGoogleLoading(true);

    try {
      const { error } = await signIn.social({
        provider: "google",
        callbackURL: "/dashboard",
        errorCallbackURL: "/login",
      });

      if (error) {
        setErrorMsg(mapAuthError(error.message));
        setGoogleLoading(false);
      }
    } catch {
      setErrorMsg("Google লগইন শুরু করতে সমস্যা হয়েছে।");
      setGoogleLoading(false);
    }
  }

  const isSubscriptionExpired =
    errorMsg.includes("SUBSCRIPTION_EXPIRED") ||
    errorMsg.includes("সাবস্ক্রিপশন") ||
    urlReason === "expired";

  const showSubscriptionPlans =
    Boolean(errorMsg) ||
    urlReason === "unauthorized" ||
    urlReason === "expired";

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 sm:py-10 space-y-8">
      <div className="w-full max-w-md mx-auto bg-white rounded-xl shadow-md border border-slate-200 p-6 sm:p-8 space-y-5">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold text-[#1a365d]">
            লগইন করুন (Sign In)
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            জেবিসি প্রিমিয়াম ক্যালকুলেটরে প্রবেশ করুন
          </p>
        </div>

        {errorMsg && (
          <div className="bg-red-50 border border-red-300 text-red-700 rounded-lg p-3.5 text-xs sm:text-sm space-y-2">
            <p className="font-semibold">
              {errorMsg.replace("SUBSCRIPTION_EXPIRED:", "").trim()}
            </p>
            {isSubscriptionExpired && (
              <div className="bg-white border border-red-200 rounded p-2.5 text-slate-700 space-y-1">
                <p className="font-bold text-[#1a365d]">
                  Pay Subscription (সাবস্ক্রিপশন নবায়ন):
                </p>
                <p>
                  আপনার Pro অথবা Premium সাবস্ক্রিপশন পুনরায় চালু করতে
                  অ্যাডমিনের সাথে যোগাযোগ করে সাবস্ক্রিপশন ফি পরিশোধ করুন।
                </p>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleEmailLogin} className="space-y-4">
          <div>
            <label className="block text-xs sm:text-sm font-medium text-slate-700 mb-1">
              Email
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="example@gmail.com"
              className="input input-bordered w-full text-sm"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs sm:text-sm font-medium text-slate-700 mb-1">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                placeholder="••••••••"
                className="input input-bordered w-full pr-16 text-sm"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500 hover:text-slate-800 px-1.5 py-0.5"
              >
                {showPassword ? "লুকান" : "দেখুন"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="btn btn-primary w-full text-sm font-semibold"
          >
            {loading ? "লগইন হচ্ছে..." : "লগইন করুন (Login)"}
          </button>
        </form>

        <div className="divider text-xs text-slate-400 my-1">অথবা (OR)</div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading || googleLoading}
            className="btn btn-outline w-full text-sm font-medium flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"
              />
              <path
                fill="#4285F4"
                d="M23.5 12.3c0-.8-.1-1.7-.2-2.5H12v4.8h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.8z"
              />
              <path
                fill="#FBBC05"
                d="M5.3 14.8c-.2-.8-.4-1.6-.4-2.5s.2-1.7.4-2.5L1.6 7C.6 9 0 10.6 0 12.3s.6 3.3 1.6 5.3l3.7-2.8z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 21 7.4 24 12 24z"
              />
            </svg>
            {googleLoading ? "অপেক্ষা করুন..." : "Google দিয়ে লগইন করুন"}
          </button>

          <p className="text-[11px] text-center text-slate-500">
            - শুধুমাত্র পূর্বে নিবন্ধিত ও অনুমোদিত ইমেইল দিয়ে Google লগইন করা
            যাবে।
          </p>
        </div>

        <p className="text-center text-xs sm:text-sm text-slate-600 pt-1">
          নতুন ব্যবহারকারী?{" "}
          <Link
            href="/register"
            className="text-primary font-semibold hover:underline"
          >
            রেজিস্টার করুন (Sign Up)
          </Link>
        </p>
      </div>

      {/* Show Pro & Premium Subscription Plans on unauthorized / pending / expired login attempt */}
      {showSubscriptionPlans && (
        <SubscriptionPlans
          reason={isSubscriptionExpired ? "expired" : "unauthorized"}
          showLoginButton={false}
          showRegisterButton={true}
        />
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center text-sm text-slate-500">
          লোড হচ্ছে...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}