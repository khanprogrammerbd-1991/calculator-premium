import { headers } from "next/headers";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { getDb } from "@/lib/db";
import AdminUserTable from "@/components/AdminUserTable";

export const metadata = {
  title: "Admin Dashboard",
};

export default async function AdminDashboardPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  const db = await getDb();
  const rawUsers = await db
    .collection("user")
    .find({}, { projection: { name: 1, email: 1, role: 1, approved: 1, createdAt: 1 } })
    .sort({ createdAt: -1 })
    .toArray();

  const serializedUsers = rawUsers.map((u) => ({
    id: u._id.toString(),
    name: u.name || "Unnamed User",
    email: u.email || "",
    role: u.role || "member",
    approved: u.role === "admin" ? true : Boolean(u.approved),
    createdAt: u.createdAt ? new Date(u.createdAt).toISOString() : null,
  }));

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-5 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1a365d]">
            অ্যাডমিন ড্যাশবোর্ড (Admin Dashboard)
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            লগইনকৃত অ্যাডমিন: {session?.user?.name} ({session?.user?.email})
          </p>
        </div>

        <Link href="/calculator" className="btn btn-outline btn-primary btn-sm">
          ক্যালকুলেটরে ফিরে যান
        </Link>
      </div>

      <AdminUserTable
        initialUsers={serializedUsers}
        currentAdminId={session?.user?.id || ""}
      />
    </div>
  );
}