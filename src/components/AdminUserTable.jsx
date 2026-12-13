"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

function toLocalDateTimeInput(isoString) {
  if (!isoString) return "";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "";
  const offsetMs = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offsetMs).toISOString().slice(0, 16);
}

export default function AdminUserTable({ initialUsers = null }) {
  const [users, setUsers] = useState(
    Array.isArray(initialUsers) ? initialUsers : []
  );
  const [loading, setLoading] = useState(!Array.isArray(initialUsers));
  const [busyId, setBusyId] = useState("");
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("all"); // "all" | "pending" | "active" | "expired"
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const reloadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/users");
      const data = await res.json();
      if (res.ok) {
        setUsers(data.users || []);
      } else {
        setFeedback({
          type: "error",
          text: data.error || "ব্যবহারকারীর তালিকা লোড করা যায়নি।",
        });
      }
    } catch {
      setFeedback({
        type: "error",
        text: "সার্ভারের সাথে সংযোগ করতে সমস্যা হয়েছে।",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch on mount only when initialUsers is not provided (no synchronous setState)
  useEffect(() => {
    if (Array.isArray(initialUsers)) return;

    let isMounted = true;

    fetch("/api/admin/users")
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!isMounted) return;
        if (ok) {
          setUsers(data.users || []);
        } else {
          setFeedback({
            type: "error",
            text: data.error || "ব্যবহারকারীর তালিকা লোড করা যায়নি।",
          });
        }
      })
      .catch(() => {
        if (!isMounted) return;
        setFeedback({
          type: "error",
          text: "সার্ভারের সাথে সংযোগ করতে সমস্যা হয়েছে।",
        });
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [initialUsers]);

  // Auto-hide green success messages after 4 seconds
  useEffect(() => {
    if (!feedback.text || feedback.type !== "success") return;
    const timer = setTimeout(() => {
      setFeedback({ type: "", text: "" });
    }, 4000);
    return () => clearTimeout(timer);
  }, [feedback]);

  async function updateUser(
    userId,
    payload,
    successText = "আপডেট সম্পন্ন হয়েছে।"
  ) {
    if (!userId) {
      setFeedback({ type: "error", text: "User ID পাওয়া যায়নি।" });
      return;
    }

    setBusyId(userId);
    setFeedback({ type: "", text: "" });

    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, ...payload }),
      });
      const data = await res.json();

      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "আপডেট করা সম্ভব হয়নি।",
        });
        return;
      }

      setFeedback({ type: "success", text: successText });
      await reloadUsers();
    } catch {
      setFeedback({
        type: "error",
        text: "সার্ভারের সাথে সংযোগ করতে সমস্যা হয়েছে।",
      });
    } finally {
      setBusyId("");
    }
  }

  const counts = useMemo(() => {
    let pending = 0;
    let expired = 0;
    let active = 0;

    for (const u of users) {
      if (u.role === "admin") {
        active += 1;
      } else if (!u.approved) {
        pending += 1;
      } else if (u.expired) {
        expired += 1;
      } else {
        active += 1;
      }
    }

    return { total: users.length, pending, active, expired };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (tab === "pending" && (u.role === "admin" || u.approved)) return false;
      if (tab === "expired" && (u.role === "admin" || !u.expired)) return false;
      if (
        tab === "active" &&
        u.role !== "admin" &&
        (!u.approved || u.expired)
      ) {
        return false;
      }

      if (!q) return true;
      return (
        String(u.name || "").toLowerCase().includes(q) ||
        String(u.email || "").toLowerCase().includes(q) ||
        String(u.mobile || "").toLowerCase().includes(q)
      );
    });
  }, [users, search, tab]);

  return (
    <div className="space-y-4">
      {/* Filter & Search Bar */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setTab("all")}
            className={`btn btn-xs ${
              tab === "all" ? "btn-primary" : "btn-outline"
            }`}
          >
            সকল ({counts.total})
          </button>
          <button
            type="button"
            onClick={() => setTab("pending")}
            className={`btn btn-xs ${
              tab === "pending" ? "btn-warning" : "btn-outline"
            }`}
          >
            অপেক্ষমাণ ({counts.pending})
          </button>
          <button
            type="button"
            onClick={() => setTab("active")}
            className={`btn btn-xs ${
              tab === "active" ? "btn-success text-white" : "btn-outline"
            }`}
          >
            সক্রিয় ({counts.active})
          </button>
          <button
            type="button"
            onClick={() => setTab("expired")}
            className={`btn btn-xs ${
              tab === "expired" ? "btn-error text-white" : "btn-outline"
            }`}
          >
            মেয়াদোত্তীর্ণ ({counts.expired})
          </button>
        </div>

        <input
          type="search"
          placeholder="নাম, ইমেইল বা মোবাইল দিয়ে খুঁজুন..."
          className="input input-bordered input-sm w-full md:max-w-xs"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Auto-Dismissing Feedback Alert */}
      {feedback.text && (
        <div
          className={`rounded-lg p-3 text-xs sm:text-sm border flex items-center justify-between gap-3 ${
            feedback.type === "error"
              ? "bg-red-50 border-red-300 text-red-700"
              : "bg-emerald-50 border-emerald-300 text-emerald-800"
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback({ type: "", text: "" })}
            className="text-xs font-bold opacity-70 hover:opacity-100 px-1"
            aria-label="Close alert"
          >
            ✕
          </button>
        </div>
      )}

      {/* Users Table */}
      <div className="bg-white rounded-xl shadow-md border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">
            ব্যবহারকারীর তালিকা লোড হচ্ছে...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            কোনো ব্যবহারকারী পাওয়া যায়নি।
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table table-zebra w-full text-xs sm:text-sm">
              <thead className="bg-[#1a365d] text-white">
                <tr>
                  <th>ব্যবহারকারী ও যোগাযোগ</th>
                  <th>স্ট্যাটাস</th>
                  <th>প্ল্যান (Pro / Premium)</th>
                  <th>মেয়াদ শেষের সময় (Expiry)</th>
                  <th className="text-right">অ্যাডমিন অ্যাকশন</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => {
                  const uid = u._id || u.id;
                  const isAdmin = u.role === "admin";
                  const isBusy = busyId === uid;

                  return (
                    <tr key={uid}>
                      <td>
                        <div className="font-bold text-slate-900">
                          {u.name || "Unnamed"}
                          {isAdmin && (
                            <span className="badge badge-neutral badge-xs ml-2">
                              Admin
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-600">{u.email}</div>
                        <div className="text-xs text-slate-500">
                          {u.mobile || "No Mobile"}
                          {u.designation ? ` • ${u.designation}` : ""}
                        </div>
                      </td>

                      <td>
                        {isAdmin ? (
                          <span className="badge badge-success badge-sm text-white">
                            Active Admin
                          </span>
                        ) : !u.approved ? (
                          <span className="badge badge-warning badge-sm">
                            Pending Approval
                          </span>
                        ) : u.expired ? (
                          <span className="badge badge-error badge-sm text-white">
                            Expired (Pay Sub)
                          </span>
                        ) : (
                          <span className="badge badge-success badge-sm text-white">
                            Approved &amp; Active
                          </span>
                        )}
                      </td>

                      <td>
                        {isAdmin ? (
                          <span className="text-xs font-semibold text-slate-500">
                            Full System Access
                          </span>
                        ) : (
                          <select
                            disabled={isBusy}
                            className="select select-bordered select-xs font-semibold"
                            value={u.plan || "pro"}
                            onChange={(e) =>
                              updateUser(
                                uid,
                                { plan: e.target.value },
                                `${u.name}-এর প্ল্যান ${e.target.value.toUpperCase()} করা হয়েছে।`
                              )
                            }
                          >
                            <option value="pro">Pro (Max 30)</option>
                            <option value="premium">Premium (Unlimited)</option>
                          </select>
                        )}
                      </td>

                      <td>
                        {isAdmin ? (
                          <span className="text-xs text-slate-400">Never</span>
                        ) : (
                          <div className="space-y-1.5">
                            <input
                              type="datetime-local"
                              disabled={isBusy}
                              className="input input-bordered input-xs"
                              value={toLocalDateTimeInput(u.planExpiresAt)}
                              onChange={(e) =>
                                updateUser(
                                  uid,
                                  {
                                    planExpiresAt: e.target.value
                                      ? new Date(e.target.value).toISOString()
                                      : "",
                                  },
                                  `${u.name}-এর মেয়াদ আপডেট হয়েছে।`
                                )
                              }
                            />
                            <div className="flex flex-wrap gap-1">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  updateUser(
                                    uid,
                                    {
                                      approved: true,
                                      planExpiresAt: new Date(
                                        Date.now() + 30 * 24 * 60 * 60 * 1000
                                      ).toISOString(),
                                    },
                                    `${u.name}-কে ৩০ দিনের জন্য সক্রিয় করা হয়েছে।`
                                  )
                                }
                                className="btn btn-xs btn-outline"
                              >
                                +30d
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  updateUser(
                                    uid,
                                    {
                                      approved: true,
                                      planExpiresAt: new Date(
                                        Date.now() + 365 * 24 * 60 * 60 * 1000
                                      ).toISOString(),
                                    },
                                    `${u.name}-কে ১ বছরের জন্য সক্রিয় করা হয়েছে।`
                                  )
                                }
                                className="btn btn-xs btn-outline"
                              >
                                +1yr
                              </button>
                              {u.planExpiresAt && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    updateUser(
                                      uid,
                                      { planExpiresAt: "" },
                                      `${u.name}-এর মেয়াদের সীমা সরানো হয়েছে।`
                                    )
                                  }
                                  className="btn btn-xs btn-ghost text-slate-500"
                                >
                                  Clear
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </td>

                      <td className="text-right">
                        {!isAdmin && (
                          <div className="flex justify-end gap-1.5">
                            {!u.approved ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  updateUser(
                                    uid,
                                    { approved: true },
                                    `${u.name}-কে অনুমোদন দেওয়া হয়েছে।`
                                  )
                                }
                                className="btn btn-xs btn-success text-white"
                              >
                                Approve
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  updateUser(
                                    uid,
                                    { approved: false },
                                    `${u.name}-এর অ্যাক্সেস স্থগিত করা হয়েছে।`
                                  )
                                }
                                className="btn btn-xs btn-error text-white"
                              >
                                Revoke
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}