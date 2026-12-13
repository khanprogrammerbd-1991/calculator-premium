import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, isPlanExpired } from "@/lib/auth";
import { db } from "@/lib/db";
import AdminUserTable from "@/components/AdminUserTable";

async function AdminContent() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user) {
    redirect("/login");
  }

  if (session.user.role !== "admin") {
    redirect("/calculator");
  }

  const rawUsers = await db
    .collection("user")
    .find({})
    .sort({ createdAt: -1 })
    .toArray();

  const initialUsers = rawUsers.map((u) => {
    const idStr = String(u._id);
    return {
      _id: idStr,
      id: idStr,
      name: u.name || "",
      email: u.email || "",
      mobile: u.mobile || "",
      designation: u.designation || "",
      role: u.role || "member",
      approved: Boolean(u.approved),
      plan: u.plan || "pro",
      planExpiresAt: u.planExpiresAt || "",
      expired: u.role !== "admin" && isPlanExpired(u.planExpiresAt),
      createdAt: u.createdAt ? new Date(u.createdAt).toISOString() : null,
    };
  });

  return <AdminUserTable initialUsers={initialUsers} />;
}

export default function AdminPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#1a365d]">
          অ্যাডমিন ড্যাশবোর্ড (Admin Dashboard)
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-1">
          সদস্যদের একাউন্ট অনুমোদন, প্ল্যান (Pro / Premium) এবং মেয়াদ পরিচালনা করুন।
        </p>
      </div>

      <Suspense
        fallback={
          <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            ব্যবহারকারীর তালিকা লোড হচ্ছে...
          </div>
        }
      >
        <AdminContent />
      </Suspense>
    </div>
  );
}