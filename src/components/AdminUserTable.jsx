"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

const PAYMENT_MEDIA_OPTIONS = [
  "bKash",
  "Nagad",
  "Rocket",
  "Upay",
  "Bank",
  "Cash",
];

const EMPTY_NEW_USER = {
  name: "",
  email: "",
  password: "",
  mobile: "",
  designation: "",
  plan: "pro",
  planExpiresAt: "",
  paymentAmount: "",
  paymentMedia: "",
  approved: true,
};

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

  // Manual Add User state
  const [showAddUser, setShowAddUser] = useState(false);
  const [newUser, setNewUser] = useState(EMPTY_NEW_USER);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [creatingUser, setCreatingUser] = useState(false);

  // Per-row payment drafts { [uid]: { amount: string, media: string } }
  const [paymentDrafts, setPaymentDrafts] = useState({});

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
          text: data.error || "Unable to reload users.",
        });
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Server connection error while reloading users.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch on mount only when initialUsers is not provided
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
            text: data.error || "Unable to reload users.",
          });
        }
      })
      .catch(() => {
        if (!isMounted) return;
        setFeedback({
          type: "error",
          text: "Server connection error while reloading users.",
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

  function getPaymentDraft(u) {
    const uid = u._id || u.id;
    if (paymentDrafts[uid]) return paymentDrafts[uid];
    return {
      amount: u.paymentAmount ? String(u.paymentAmount) : "",
      media: u.paymentMedia || "",
    };
  }

  function updatePaymentDraft(uid, currentUser, patch) {
    setPaymentDrafts((prev) => {
      const base = prev[uid] || {
        amount: currentUser.paymentAmount
          ? String(currentUser.paymentAmount)
          : "",
        media: currentUser.paymentMedia || "",
      };
      return {
        ...prev,
        [uid]: { ...base, ...patch },
      };
    });
  }

  async function updateUser(
    userId,
    payload,
    successText = "Update completed successfully."
  ) {
    if (!userId) {
      setFeedback({ type: "error", text: "User ID not found." });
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
          text: data.error || "Unable to update user.",
        });
        return;
      }

      setPaymentDrafts((prev) => {
        const copy = { ...prev };
        delete copy[userId];
        return copy;
      });
      setFeedback({ type: "success", text: successText });
      await reloadUsers();
    } catch {
      setFeedback({
        type: "error",
        text: "Server connection error while updating user.",
      });
    } finally {
      setBusyId("");
    }
  }

  async function handleCreateUser(e) {
    e.preventDefault();
    setFeedback({ type: "", text: "" });
    setCreatingUser(true);

    try {
      const payload = {
        ...newUser,
        planExpiresAt: newUser.planExpiresAt
          ? new Date(newUser.planExpiresAt).toISOString()
          : "",
      };

      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Unable to create user.",
        });
        return;
      }

      setNewUser(EMPTY_NEW_USER);
      setShowAddUser(false);
      setFeedback({
        type: "success",
        text: `${payload.name} added successfully.`,
      });
      await reloadUsers();
    } catch {
      setFeedback({
        type: "error",
        text: "Server connection error while creating user.",
      });
    } finally {
      setCreatingUser(false);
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
      {/* Filter, Search & Manual Add User Toolbar */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setTab("all")}
            className={`btn btn-xs ${
              tab === "all" ? "btn-primary" : "btn-outline"
            }`}
          >
            All ({counts.total})
          </button>
          <button
            type="button"
            onClick={() => setTab("pending")}
            className={`btn btn-xs ${
              tab === "pending" ? "btn-warning" : "btn-outline"
            }`}
          >
            Pending ({counts.pending})
          </button>
          <button
            type="button"
            onClick={() => setTab("active")}
            className={`btn btn-xs ${
              tab === "active" ? "btn-success text-white" : "btn-outline"
            }`}
          >
            Active ({counts.active})
          </button>
          <button
            type="button"
            onClick={() => setTab("expired")}
            className={`btn btn-xs ${
              tab === "expired" ? "btn-error text-white" : "btn-outline"
            }`}
          >
            Expired ({counts.expired})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            placeholder="Name, Email or Mobile Number"
            className="input input-bordered input-sm w-full sm:w-64"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button
            type="button"
            onClick={() => setShowAddUser((prev) => !prev)}
            className="btn btn-primary btn-sm"
          >
            {showAddUser ? "Close Form" : "+ Add User Manually"}
          </button>
        </div>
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

      {/* Manual Add User Form */}
      {showAddUser && (
        <form
          onSubmit={handleCreateUser}
          className="bg-white rounded-xl shadow-md border border-slate-200 p-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#1a365d]">
                Add New User Manually
              </h2>
              <p className="text-xs text-slate-500">
                Create an account directly with plan, expiry, and payment details.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddUser(false)}
              className="btn btn-ghost btn-xs"
            >
              ✕ Close
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Full Name <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Md. Karim"
                className="input input-bordered input-sm w-full"
                value={newUser.name}
                onChange={(e) =>
                  setNewUser({ ...newUser, name: e.target.value })
                }
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email <span className="text-red-600">*</span>
              </label>
              <input
                type="email"
                required
                placeholder="agent@gmail.com"
                className="input input-bordered input-sm w-full"
                value={newUser.email}
                onChange={(e) =>
                  setNewUser({ ...newUser, email: e.target.value })
                }
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Password (min 8 chars) <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <input
                  type={showNewPassword ? "text" : "password"}
                  required
                  minLength={8}
                  placeholder="••••••••"
                  className="input input-bordered input-sm w-full pr-12"
                  value={newUser.password}
                  onChange={(e) =>
                    setNewUser({ ...newUser, password: e.target.value })
                  }
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((p) => !p)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-slate-500 hover:text-slate-800"
                >
                  {showNewPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mobile Number <span className="text-red-600">*</span>
              </label>
              <input
                type="tel"
                required
                placeholder="017XXXXXXXX"
                className="input input-bordered input-sm w-full"
                value={newUser.mobile}
                onChange={(e) =>
                  setNewUser({ ...newUser, mobile: e.target.value })
                }
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Designation (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Development Officer"
                className="input input-bordered input-sm w-full"
                value={newUser.designation}
                onChange={(e) =>
                  setNewUser({ ...newUser, designation: e.target.value })
                }
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Plan
              </label>
              <select
                className="select select-bordered select-sm w-full"
                value={newUser.plan}
                onChange={(e) =>
                  setNewUser({ ...newUser, plan: e.target.value })
                }
              >
                <option value="pro">Pro (Max 30)</option>
                <option value="premium">Premium (Unlimited)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Payment Amount (BDT)
              </label>
              <input
                type="text"
                inputMode="numeric"
                placeholder="e.g. 500"
                className="input input-bordered input-sm w-full"
                value={newUser.paymentAmount}
                onChange={(e) =>
                  setNewUser({
                    ...newUser,
                    paymentAmount: e.target.value.replace(/[^\d]/g, ""),
                  })
                }
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Payment Media
              </label>
              <select
                className="select select-bordered select-sm w-full"
                value={newUser.paymentMedia}
                onChange={(e) =>
                  setNewUser({ ...newUser, paymentMedia: e.target.value })
                }
              >
                <option value="">Select Media</option>
                {PAYMENT_MEDIA_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Expiry Date &amp; Time (Optional)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="datetime-local"
                  className="input input-bordered input-sm"
                  value={newUser.planExpiresAt}
                  onChange={(e) =>
                    setNewUser({ ...newUser, planExpiresAt: e.target.value })
                  }
                />
                <button
                  type="button"
                  onClick={() =>
                    setNewUser({
                      ...newUser,
                      planExpiresAt: toLocalDateTimeInput(
                        new Date(
                          Date.now() + 30 * 24 * 60 * 60 * 1000
                        ).toISOString()
                      ),
                    })
                  }
                  className="btn btn-xs btn-outline"
                >
                  +30d
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setNewUser({
                      ...newUser,
                      planExpiresAt: toLocalDateTimeInput(
                        new Date(
                          Date.now() + 365 * 24 * 60 * 60 * 1000
                        ).toISOString()
                      ),
                    })
                  }
                  className="btn btn-xs btn-outline"
                >
                  +1yr
                </button>
              </div>
            </div>

            <div className="sm:col-span-2 flex items-end justify-between gap-3">
              <label className="label cursor-pointer gap-2 justify-start">
                <input
                  type="checkbox"
                  className="checkbox checkbox-primary checkbox-sm"
                  checked={newUser.approved}
                  onChange={(e) =>
                    setNewUser({ ...newUser, approved: e.target.checked })
                  }
                />
                <span className="text-xs font-semibold text-slate-700">
                  Approve immediately
                </span>
              </label>

              <button
                type="submit"
                disabled={creatingUser}
                className="btn btn-primary btn-sm"
              >
                {creatingUser ? "Creating..." : "Create User"}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Users Table */}
      <div className="bg-white rounded-xl shadow-md border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Loading users...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No users found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table table-zebra w-full text-xs sm:text-sm">
              <thead className="bg-[#1a365d] text-white">
                <tr>
                  <th>User &amp; Contact</th>
                  <th>Status</th>
                  <th>Plan (Pro / Premium)</th>
                  <th>Payment (Amount &amp; Media)</th>
                  <th>Expiry Date</th>
                  <th className="text-right">Admin Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => {
                  const uid = u._id || u.id;
                  const isAdmin = u.role === "admin";
                  const isBusy = busyId === uid;
                  const draft = getPaymentDraft(u);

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
                                `${u.name}-Updated plan to ${e.target.value.toUpperCase()}.`
                              )
                            }
                          >
                            <option value="pro">Pro (Max 30)</option>
                            <option value="premium">Premium (Unlimited)</option>
                          </select>
                        )}
                      </td>

                      {/* Manual Payment Input (Amount & Media) */}
                      <td>
                        {isAdmin ? (
                          <span className="text-xs text-slate-400">—</span>
                        ) : (
                          <div className="space-y-1.5 min-w-41.25">
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                inputMode="numeric"
                                disabled={isBusy}
                                placeholder="Amount (৳)"
                                className="input input-bordered input-xs w-24"
                                value={draft.amount}
                                onChange={(e) =>
                                  updatePaymentDraft(uid, u, {
                                    amount: e.target.value.replace(/[^\d]/g, ""),
                                  })
                                }
                              />
                              <select
                                disabled={isBusy}
                                className="select select-bordered select-xs"
                                value={draft.media}
                                onChange={(e) =>
                                  updatePaymentDraft(uid, u, {
                                    media: e.target.value,
                                  })
                                }
                              >
                                <option value="">Media</option>
                                {PAYMENT_MEDIA_OPTIONS.map((m) => (
                                  <option key={m} value={m}>
                                    {m}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[11px] text-slate-500">
                                {u.paymentAmount || u.paymentMedia
                                  ? `Saved: ৳${u.paymentAmount || 0}${
                                      u.paymentMedia ? ` (${u.paymentMedia})` : ""
                                    }`
                                  : "No payment recorded"}
                              </span>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  updateUser(
                                    uid,
                                    {
                                      paymentAmount: draft.amount,
                                      paymentMedia: draft.media,
                                    },
                                    `${u.name}-Payment updated (৳${
                                      draft.amount || 0
                                    }${draft.media ? ` via ${draft.media}` : ""}).`
                                  )
                                }
                                className="btn btn-xs btn-outline"
                              >
                                Save
                              </button>
                            </div>
                          </div>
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
                                  `${u.name}-Updated plan expiry date to ${
                                    e.target.value || "Never"
                                  }.`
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
                                      paymentAmount: draft.amount,
                                      paymentMedia: draft.media,
                                      planExpiresAt: new Date(
                                        Date.now() + 30 * 24 * 60 * 60 * 1000
                                      ).toISOString(),
                                    },
                                    `${u.name}-Activated for 30 days.`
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
                                      paymentAmount: draft.amount,
                                      paymentMedia: draft.media,
                                      planExpiresAt: new Date(
                                        Date.now() + 365 * 24 * 60 * 60 * 1000
                                      ).toISOString(),
                                    },
                                    `${u.name}-Activated for 1 year.`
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
                                      `${u.name}-Updated plan expiry date to Never.`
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
                                    {
                                      approved: true,
                                      paymentAmount: draft.amount,
                                      paymentMedia: draft.media,
                                    },
                                    `${u.name}-Approved.`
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
                                    `${u.name}-Revoke access.`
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