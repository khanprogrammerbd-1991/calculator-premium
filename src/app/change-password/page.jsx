"use client";

import { useState } from "react";
import Link from "next/link";
import { authClient, useSession } from "@/lib/auth-client";

export default function ChangePasswordPage() {
  const { data: session, isPending } = useSession();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (newPassword.length < 6) {
      setError("নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("নতুন পাসওয়ার্ড এবং কনফার্ম পাসওয়ার্ড মিলছে না।");
      return;
    }

    setLoading(true);

    const { error: changeError } = await authClient.changePassword({
      currentPassword,
      newPassword,
      revokeOtherSessions: true,
    });

    setLoading(false);

    if (changeError) {
      setError(
        changeError.message ||
          "বর্তমান পাসওয়ার্ড সঠিক নয় অথবা পাসওয়ার্ড পরিবর্তন ব্যর্থ হয়েছে।"
      );
      return;
    }

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setSuccess("আপনার পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে!");
  }

  if (isPending) {
    return (
      <div className="max-w-md mx-auto px-4 py-12 text-center text-sm text-slate-500">
        লোড হচ্ছে...
      </div>
    );
  }

  if (!session?.user) {
    return (
      <div className="max-w-md mx-auto px-4 py-12">
        <div className="bg-white rounded-xl border border-slate-200 p-6 text-center space-y-4">
          <h1 className="text-lg font-bold text-[#1a365d]">লগইন প্রয়োজন</h1>
          <p className="text-xs text-slate-600">
            পাসওয়ার্ড পরিবর্তন করতে আগে আপনার একাউন্টে লগইন করুন।
          </p>
          <Link href="/login" className="btn btn-primary btn-sm">
            লগইন পেজে যান
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-10">
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 sm:p-8">
        <h1 className="text-xl font-bold text-[#1a365d] mb-1">
          পাসওয়ার্ড পরিবর্তন করুন
        </h1>
        <p className="text-xs text-slate-500 mb-5">
          একাউন্ট: {session.user.email}
        </p>

        {error && <div className="alert alert-error text-xs mb-4">{error}</div>}
        {success && <div className="alert alert-success text-xs mb-4">{success}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label text-xs font-semibold text-slate-700">
              বর্তমান পাসওয়ার্ড (Current Password)
            </label>
            <input
              type="password"
              required
              className="input input-bordered w-full text-sm"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>

          <div>
            <label className="label text-xs font-semibold text-slate-700">
              নতুন পাসওয়ার্ড (New Password)
            </label>
            <input
              type="password"
              required
              minLength={6}
              className="input input-bordered w-full text-sm"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>

          <div>
            <label className="label text-xs font-semibold text-slate-700">
              নতুন পাসওয়ার্ড নিশ্চিত করুন (Confirm New Password)
            </label>
            <input
              type="password"
              required
              minLength={6}
              className="input input-bordered w-full text-sm"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary w-full"
          >
            {loading ? "আপডেট হচ্ছে..." : "পাসওয়ার্ড পরিবর্তন করুন"}
          </button>
        </form>

        <div className="mt-5 text-center">
          <Link href="/calculator" className="text-xs text-blue-700 underline">
            ক্যালকুলেটরে ফিরে যান
          </Link>
        </div>
      </div>
    </div>
  );
}