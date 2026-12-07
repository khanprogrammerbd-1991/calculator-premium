"use client";

import { useState, useMemo } from "react";

export default function AdminUserTable({ initialUsers, currentAdminId }) {
  const [users, setUsers] = useState(initialUsers);
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const stats = useMemo(() => {
    const total = users.length;
    const admins = users.filter((u) => u.role === "admin").length;
    const members = total - admins;
    return { total, admins, members };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [users, search]);

  async function handleRoleToggle(user) {
    const nextRole = user.role === "admin" ? "member" : "admin";
    setBusyId(user.id);
    setFeedback({ type: "", text: "" });

    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: user.id, role: nextRole }),
    });
    const data = await res.json();
    setBusyId(null);

    if (!res.ok) {
      setFeedback({ type: "error", text: data.error || "রোল পরিবর্তন ব্যর্থ হয়েছে।" });
      return;
    }

    setUsers((prev) =>
      prev.map((u) => (u.id === user.id ? { ...u, role: nextRole } : u))
    );
    setFeedback({
      type: "success",
      text: `${user.name} এখন ${nextRole === "admin" ? "Admin" : "Member"} হিসেবে সেট করা হয়েছে।`,
    });
  }

  async function handleDeleteUser(user) {
    const confirmed = window.confirm(
      `আপনি কি নিশ্চিত যে "${user.name}" (${user.email}) একাউন্টটি স্থায়ীভাবে মুছে ফেলতে চান?`
    );
    if (!confirmed) return;

    setBusyId(user.id);
    setFeedback({ type: "", text: "" });

    const res = await fetch("/api/admin/users", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: user.id }),
    });
    const data = await res.json();
    setBusyId(null);

    if (!res.ok) {
      setFeedback({ type: "error", text: data.error || "একাউন্ট মুছে ফেলতে সমস্যা হয়েছে।" });
      return;
    }

    setUsers((prev) => prev.filter((u) => u.id !== user.id));
    setFeedback({
      type: "success",
      text: `${user.name}-এর একাউন্ট মুছে ফেলা হয়েছে।`,
    });
  }

  return (
    <div className="space-y-6">
      {/* Summary Stat Cards */}
      <section aria-label="User Statistics" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="text-xs font-medium text-slate-500">মোট ব্যবহারকারী (Total Users)</div>
          <div className="text-3xl font-bold text-[#1a365d] mt-1">{stats.total}</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="text-xs font-medium text-slate-500">সাধারণ সদস্য (Members)</div>
          <div className="text-3xl font-bold text-emerald-700 mt-1">{stats.members}</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="text-xs font-medium text-slate-500">অ্যাডমিন (Admins)</div>
          <div className="text-3xl font-bold text-amber-600 mt-1">{stats.admins}</div>
        </div>
      </section>

      {/* Search & Users Table Card */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-bold text-base text-[#1a365d]">
            নিবন্ধিত ব্যবহারকারী তালিকা (Registered Users)
          </h2>
          <input
            type="search"
            placeholder="নাম, ইমেইল বা রোল খুঁজুন..."
            className="input input-bordered input-sm w-full sm:w-72 text-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {feedback.text && (
          <div
            className={`mx-4 mt-4 alert text-xs ${
              feedback.type === "error" ? "alert-error" : "alert-success"
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="table w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th>নাম (Name)</th>
                <th>ইমেইল (Email)</th>
                <th>রোল (Role)</th>
                <th>যোগদানের তারিখ</th>
                <th className="text-right">অ্যাকশন (Actions)</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-slate-500">
                    কোনো ব্যবহারকারী পাওয়া যায়নি।
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const isSelf = user.id === currentAdminId;
                  const isBusy = busyId === user.id;

                  return (
                    <tr key={user.id} className="hover:bg-slate-50">
                      <td className="font-medium text-slate-800">
                        {user.name}
                        {isSelf && (
                          <span className="ml-2 badge badge-info badge-xs">আপনি (You)</span>
                        )}
                      </td>
                      <td className="text-slate-600">{user.email}</td>
                      <td>
                        <span
                          className={`badge badge-sm font-semibold ${
                            user.role === "admin" ? "badge-warning" : "badge-ghost"
                          }`}
                        >
                          {user.role}
                        </span>
                      </td>
                      <td className="text-xs text-slate-500">
                        {user.createdAt ? user.createdAt.slice(0, 10) : "—"}
                      </td>
                      <td className="text-right">
                        {isSelf ? (
                          <span className="text-xs text-slate-400">বর্তমান অ্যাডমিন</span>
                        ) : (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleRoleToggle(user)}
                              className={`btn btn-xs ${
                                user.role === "admin" ? "btn-outline" : "btn-primary"
                              }`}
                            >
                              {isBusy
                                ? "..."
                                : user.role === "admin"
                                ? "Make Member"
                                : "Make Admin"}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDeleteUser(user)}
                              className="btn btn-xs btn-error text-white"
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}