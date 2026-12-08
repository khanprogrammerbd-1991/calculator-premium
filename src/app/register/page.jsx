"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { signUp, signIn } from "@/lib/auth-client";

function RegisterForm() {
  const searchParams = useSearchParams();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(() =>
    searchParams.get("error")
      ? "আপনার Google একাউন্টটি তৈরি হয়েছে অথবা অ্যাডমিন অনুমোদনের অপেক্ষায় আছে। অনুমোদনের পর লগইন করুন।"
      : ""
  );
  const [loading, setLoading] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const normalizedEmail = email.toLowerCase().trim();

    const { error: signUpError } = await signUp.email({
      name: name.trim(),
      email: normalizedEmail,
      password,
    });

    setLoading(false);

    if (signUpError) {
      setError(
        signUpError.message ||
          `রেজিস্ট্রেশন ব্যর্থ হয়েছে (${signUpError.status || "Server Error"})`
      );
      return;
    }

    setRegisteredEmail(normalizedEmail);
  }

  async function handleGoogleRegister() {
    setError("");
    setLoading(true);
    await signIn.social({
      provider: "google",
      callbackURL: "/calculator",
      errorCallbackURL: "/register",
    });
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 sm:p-8">
        {registeredEmail ? (
          <div className="text-center space-y-4 py-4">
            <div className="badge badge-warning badge-lg font-semibold">
              Pending Admin Approval
            </div>
            <h1 className="text-xl font-bold text-[#1a365d]">
              রেজিস্ট্রেশন সম্পন্ন হয়েছে!
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              আপনার একাউন্ট (<span className="font-semibold">{registeredEmail}</span>) তৈরি হয়েছে এবং বর্তমানে{" "}
              <span className="font-semibold text-amber-700">অ্যাডমিন অনুমোদনের অপেক্ষায়</span> রয়েছে।
              অ্যাডমিন অনুমোদন করার পর আপনি লগইন করতে পারবেন।
            </p>
            <div className="pt-2 flex flex-col sm:flex-row gap-2 justify-center">
              <Link href="/login" className="btn btn-primary btn-sm">
                লগইন পেজে যান (Login)
              </Link>
              <Link href="/calculator" className="btn btn-outline btn-sm">
                Guest হিসেবে ব্যবহার করুন
              </Link>
            </div>
          </div>
        ) : (
          <>
            <h1 className="text-xl font-bold text-[#1a365d] mb-2">
              নতুন একাউন্ট তৈরি করুন (Sign Up)
            </h1>
            <p className="text-xs text-slate-500 mb-5">
              রেজিস্ট্রেশনের পর অ্যাডমিন অনুমোদন সাপেক্ষে আনলিমিটেড ক্যালকুলেটর সুবিধা পাবেন।
            </p>

            {error && <div className="alert alert-error text-xs mb-4">{error}</div>}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label text-xs font-semibold text-slate-700">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  className="input input-bordered w-full text-sm"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div>
                <label className="label text-xs font-semibold text-slate-700">
                  Email
                </label>
                <input
                  type="email"
                  required
                  className="input input-bordered w-full text-sm"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div>
                <label className="label text-xs font-semibold text-slate-700">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  className="input input-bordered w-full text-sm"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary w-full"
              >
                {loading ? "অপেক্ষা করুন..." : "রেজিস্টার করুন (Sign Up)"}
              </button>
            </form>

            <div className="divider text-xs text-slate-400 my-4">অথবা (OR)</div>

            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleRegister}
              className="btn btn-outline w-full gap-2"
            >
              Google দিয়ে রেজিস্টার করুন (Continue with Google)
            </button>

            <p className="text-xs text-center text-slate-600 mt-5">
              আগেই একাউন্ট আছে?{" "}
              <Link href="/login" className="text-blue-700 font-semibold underline">
                Login
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-md mx-auto px-4 py-12 text-center text-sm text-slate-500">
          লোড হচ্ছে...
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}