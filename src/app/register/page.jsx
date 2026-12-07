"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { signUp } from "@/lib/auth-client";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const guestLimitReached = searchParams.get("reason") === "guest_limit";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const { error: signUpError } = await signUp.email({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
    });

    setLoading(false);

    if (signUpError) {
      console.error("Better Auth SignUp Error:", signUpError);
      setError(
        signUpError.message ||
          `রেজিস্ট্রেশন ব্যর্থ হয়েছে (${signUpError.status || "Server Error"}: ${signUpError.statusText || "Terminal ও MongoDB চেক করুন"})`
      );
      return;
    }

    router.push("/calculator");
    router.refresh();
  }

  return (
    <div className="max-w-md mx-auto px-4 py-10">
      <div className="card bg-white shadow-xl border border-slate-200">
        <div className="card-body space-y-3">
          <h1 className="card-title text-2xl justify-center text-[#1a365d]">
            নতুন একাউন্ট তৈরি করুন (Sign Up)
          </h1>

          {guestLimitReached && (
            <div className="alert alert-warning text-xs leading-relaxed">
              আপনার ৫টি ফ্রি গেস্ট হিসাব শেষ হয়েছে! আনলিমিটেড প্রিমিয়াম হিসাব করতে নিচে বিনামূল্যে রেজিস্টার করুন।
            </div>
          )}

          {error && <div className="alert alert-error text-xs">{error}</div>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                আপনার নাম (Full Name)
              </label>
              <input
                id="name"
                type="text"
                required
                className="input input-bordered w-full text-base"
                placeholder="আপনার নাম লিখুন"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                ইমেইল (Email)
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
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                পাসওয়ার্ড (Password)
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={8}
                className="input input-bordered w-full text-base"
                placeholder="কমপক্ষে ৮ অক্ষর"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary w-full"
            >
              {loading ? "একাউন্ট তৈরি হচ্ছে..." : "রেজিস্টার করুন (Sign Up)"}
            </button>
          </form>

          <p className="text-center text-sm text-slate-600 pt-2">
            আগেই একাউন্ট আছে?{" "}
            <Link href="/login" className="link link-primary font-semibold">
              লগইন করুন (Login)
            </Link>
          </p>
        </div>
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