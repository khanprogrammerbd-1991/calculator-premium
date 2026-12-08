"use client";

import { useState, useMemo } from "react";
import Link from "next/link";

export default function AdminUserTable({ initialUsers, currentAdminId }) {
  const [users, setUsers] = useState(initialUsers);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [busyId, setBusyId] = useState(null);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  // Create New User form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState("member");
  const [newApproved, setNewApproved] = useState(true);
  const [creating, setCreating] = useState(false);

  const stats = useMemo(() => {
    const total = users.length;
    const pending = users.filter((u) => !u.approved).length;
    const approved = total - pending;
    return { total, approved, pending };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter === "pending" && u.approved) return false;
      if (statusFilter === "approved" && !u.approved) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
      );
    });
  }, [users, search, statusFilter]);

  async function handleCreateUser(e) {
    e.preventDefault();
    setFeedback({ type: "", text: "" });

    if (newPassword.trim().length < 6) {
      setFeedback({ type: "error", text: "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।" });
      return;
    }

    setCreating(true);

    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newName.trim(),
        email: newEmail.toLowerCase().trim(),
        password: newPassword.trim(),
        role: newRole,
        approved: newRole === "admin" ? true : newApproved,
      }),
    });
    const data = await res.json();
    setCreating(false);

    if (!res.ok) {
      setFeedback({ type: "error", text: data.error || "নতুন ব্যবহারকারী তৈরি ব্যর্থ হয়েছে।" });
      return;
    }

    setUsers((prev) => [data.user, ...prev]);
    setNewName("");
    setNewEmail("");
    setNewPassword("");
    setNewRole("member");
    setNewApproved(true);
    setShowCreateForm(false);
    setFeedback({
      type: "success",
      text: `${data.user.name} (${data.user.email})-এর একাউন্ট তৈরি করা হয়েছে।`,
    });
  }

  async function handleApprovalToggle(user) {
    const nextApproved = !user.approved;
    setBusyId(user.id);
    setFeedback({ type: "", text: "" });

    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: user.id, approved: nextApproved }),
    });
    const data = await res.json();
    setBusyId(null);

    if (!res.ok) {
      setFeedback({ type: "error", text: data.error || "অনুমোদন পরিবর্তন ব্যর্থ হয়েছে।" });
      return;
    }

    setUsers((prev) =>
      prev.map((u) => (u.id === user.id ? { ...u, approved: nextApproved } : u))
    );
    setFeedback({
      type: "success",
      text: nextApproved
        ? `${user.name}-এর একাউন্ট অনুমোদন (Approved) করা হয়েছে।`
        : `${user.name}-এর অনুমোদন স্থগিত (Pending) করা হয়েছে।`,
    });
  }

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
      setFeedback({ type: "error", text: data.error || "রোল পরিবর্তন ব্যর্থ হয়েছে।" });
      return;
    }

    setUsers((prev) =>
      prev.map((u) =>
        u.id === user.id
          ? { ...u, role: nextRole, approved: nextRole === "admin" ? true : u.approved }
          : u
      )
    );
    setFeedback({
      type: "success",
      text: `${user.name} এখন ${nextRole === "admin" ? "Admin" : "Member"} হিসেবে সেট করা হয়েছে।`,
    });
  }

  async function handleResetPassword(user) {
    const tempPassword = window.prompt(
      `"${user.name}" (${user.email})-এর জন্য নতুন পাসওয়ার্ড লিখুন (কমপক্ষে ৬ অক্ষর):`
    );
    if (!tempPassword) return;

    if (tempPassword.trim().length < 6) {
      setFeedback({ type: "error", text: "নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।" });
      return;
    }

    setBusyId(user.id);
    setFeedback({ type: "", text: "" });

    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: user.id, newPassword: tempPassword.trim() }),
    });
    const data = await res.json();
    setBusyId(null);

    if (!res.ok) {
      setFeedback({ type: "error", text: data.error || "পাসওয়ার্ড রিসেট ব্যর্থ হয়েছে।" });
      return;
    }

    setFeedback({
      type: "success",
      text: `${user.name}-এর পাসওয়ার্ড পরিবর্তন করা হয়েছে। নতুন পাসওয়ার্ডটি সদস্যকে জানিয়ে দিন।`,
    });
  }

  async function handleDeleteUser(user) {
    const confirmed = window.confirm(
      `আপনি কি নিশ্চিত যে "${user.name}" (${user.email}) একাউন্টটি স্থায়ীভাবে মুছে ফেলতে চান?`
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
      setFeedback({ type: "error", text: data.error || "একাউন্ট মুছে ফেলতে সমস্যা হয়েছে।" });
      return;
    }

    setUsers((prev) => prev.filter((u) => u.id !== user.id));
    setFeedback({
      type: "success",
      text: `${user.name}-এর একাউন্ট মুছে ফেলা হয়েছে।`,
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
          <div className="text-xs font-medium text-slate-500">অনুমোদিত সদস্য (Approved)</div>
          <div className="text-3xl font-bold text-emerald-700 mt-1">{stats.approved}</div>
        </div>

        <div className="bg-white rounded-xl border border-amber-200 p-5 shadow-sm">
          <div className="text-xs font-medium text-amber-700">অপেক্ষমাণ অনুমোদন (Pending)</div>
          <div className="text-3xl font-bold text-amber-600 mt-1">{stats.pending}</div>
        </div>
      </section>

      {/* Admin Create New User Section */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-bold text-sm sm:text-base text-[#1a365d]">
              নতুন ব্যবহারকারী যোগ করুন (Create New User)
            </h2>
            <p className="text-xs text-slate-500">
              সরাসরি অ্যাডমিন প্যানেল থেকে নতুন সদস্য বা অ্যাডমিন একাউন্ট তৈরি করুন।
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowCreateForm((prev) => !prev)}
            className={`btn btn-sm ${showCreateForm ? "btn-ghost" : "btn-primary"}`}
          >
            {showCreateForm ? "বন্ধ করুন (Close)" : "+ নতুন ইউজার তৈরি করুন"}
          </button>
        </div>

        {showCreateForm && (
          <form
            onSubmit={handleCreateUser}
            className="mt-4 pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label className="label text-xs font-semibold text-slate-700">
                পূর্ণ নাম (Full Name)
              </label>
              <input
                type="text"
                required
                placeholder="যেমন: Abdul Karim"
                className="input input-bordered input-sm w-full text-sm"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
            </div>

            <div>
              <label className="label text-xs font-semibold text-slate-700">
                ইমেইল (Email)
              </label>
              <input
                type="email"
                required
                placeholder="user@example.com"
                className="input input-bordered input-sm w-full text-sm"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
              />
            </div>

            <div>
              <label className="label text-xs font-semibold text-slate-700">
                পাসওয়ার্ড (Password)
              </label>
              <input
                type="password"
                required
                minLength={6}
                placeholder="কমপক্ষে ৬ অক্ষর"
                className="input input-bordered input-sm w-full text-sm"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>

            <div>
              <label className="label text-xs font-semibold text-slate-700">
                রোল (Role)
              </label>
              <select
                className="select select-bordered select-sm w-full text-sm"
                value={newRole}
                onChange={(e) => {
                  const selectedRole = e.target.value;
                  setNewRole(selectedRole);
                  if (selectedRole === "admin") {
                    setNewApproved(true);
                  }
                }}
              >
                <option value="member">Member (সাধারণ সদস্য)</option>
                <option value="admin">Admin (অ্যাডমিন)</option>
              </select>
            </div>

            <div className="sm:col-span-2 lg:col-span-3 flex items-center gap-2 pt-1">
              <input
                id="newApproved"
                type="checkbox"
                className="checkbox checkbox-primary checkbox-sm"
                checked={newRole === "admin" ? true : newApproved}
                disabled={newRole === "admin"}
                onChange={(e) => setNewApproved(e.target.checked)}
              />
              <label htmlFor="newApproved" className="text-xs text-slate-700 cursor-pointer">
                সরাসরি অনুমোদিত (Approved) হিসেবে সেট করুন যাতে সাথে সাথে লগইন করতে পারেন
              </label>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={creating}
                className="btn btn-success btn-sm text-white w-full sm:w-auto"
              >
                {creating ? "তৈরি হচ্ছে..." : "একাউন্ট তৈরি করুন"}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Filter, Search & Users Table Card */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setStatusFilter("all")}
              className={`btn btn-xs ${statusFilter === "all" ? "btn-primary" : "btn-ghost"}`}
            >
              সবগুলো ({stats.total})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("pending")}
              className={`btn btn-xs ${statusFilter === "pending" ? "btn-warning" : "btn-ghost"}`}
            >
              অপেক্ষমাণ ({stats.pending})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("approved")}
              className={`btn btn-xs ${statusFilter === "approved" ? "btn-success text-white" : "btn-ghost"}`}
            >
              অনুমোদিত ({stats.approved})
            </button>
          </div>

          <input
            type="search"
            placeholder="নাম, ইমেইল বা রোল খুঁজুন..."
            className="input input-bordered input-sm w-full md:w-64 text-sm"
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
                <th>অবস্থা (Status)</th>
                <th>রোল (Role)</th>
                <th className="text-right">অ্যাকশন (Actions)</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-slate-500">
                    কোনো ব্যবহারকারী পাওয়া যায়নি।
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
                            user.approved
                              ? "badge-success text-white"
                              : "badge-warning"
                          }`}
                        >
                          {user.approved ? "Approved" : "Pending"}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`badge badge-sm font-semibold ${
                            user.role === "admin" ? "badge-neutral" : "badge-ghost"
                          }`}
                        >
                          {user.role}
                        </span>
                      </td>
                      <td className="text-right">
                        {isSelf ? (
                          <div className="inline-flex items-center gap-2">
                            <span className="text-xs text-slate-400">বর্তমান অ্যাডমিন</span>
                            <Link href="/change-password" className="btn btn-xs btn-outline">
                              Change Pass
                            </Link>
                          </div>
                        ) : (
                          <div className="inline-flex flex-wrap justify-end items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleApprovalToggle(user)}
                              className={`btn btn-xs ${
                                user.approved ? "btn-outline" : "btn-success text-white"
                              }`}
                            >
                              {isBusy
                                ? "..."
                                : user.approved
                                ? "Unapprove"
                                : "Approve"}
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleRoleToggle(user)}
                              className="btn btn-xs btn-outline btn-primary"
                            >
                              {user.role === "admin" ? "Make Member" : "Make Admin"}
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleResetPassword(user)}
                              className="btn btn-xs btn-outline"
                            >
                              Reset Pass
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