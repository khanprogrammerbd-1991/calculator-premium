import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getDb } from "@/lib/db";
import AdminUserTable from "@/components/AdminUserTable";

async function AdminUsersContent() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user || session.user.role !== "admin") {
    redirect("/login");
  }

  const db = await getDb();
  const rawUsers = await db
    .collection("user")
    .find({})
    .sort({ createdAt: -1 })
    .toArray();

  const users = rawUsers.map((u) => ({
    id: u._id.toString(),
    name: u.name || "Unnamed User",
    email: u.email || "",
    role: u.role || "member",
    approved: Boolean(u.approved),
    createdAt: u.createdAt ? new Date(u.createdAt).toISOString() : "",
  }));

  return (
    <AdminUserTable
      initialUsers={users}
      currentAdminId={session.user.id}
    />
  );
}

export default function AdminPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1a365d]">
          অ্যাডমিন ড্যাশবোর্ড (Admin Dashboard)
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-1">
          সদস্যদের একাউন্ট অনুমোদন, রোল পরিবর্তন, পাসওয়ার্ড রিসেট এবং নতুন ব্যবহারকারী পরিচালনা করুন।
        </p>
      </div>

      <Suspense
        fallback={
          <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            ব্যবহারকারীদের তালিকা লোড হচ্ছে...
          </div>
        }
      >
        <AdminUsersContent />
      </Suspense>
    </div>
  );
}