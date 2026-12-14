"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { formatBDT } from "@/data/policyMeta";

const MODE_LABELS = {
  yearly: "বার্ষিক (Yearly)",
  half_yearly: "ষাণ্মাসিক (Half Yearly)",
  monthly: "মাসিক (Monthly)",
  single: "এককালীন (Single)",
};

const EMPTY_FORM = {
  policyholderName: "",
  policyNo: "",
  premium: "",
  policyholderMobile: "",
  commencementDate: "",
  table: "",
  term: "",
  paymentMode: "yearly",
};

function buildWhatsAppUrl(item, user) {
  const digits = String(item.policyholderMobile || "").replace(/\D/g, "");
  const intlPhone = digits.startsWith("88") ? digits : `88${digits}`;
  const dueDateText =
    item.dueInfo?.nextDueDate || item.commencementDate || "নির্ধারিত তারিখ";

  const message = [
    `আসসালামু আলাইকুম ${item.policyholderName},`,
    `জীবন বীমা কর্পোরেশন-এ আপনার পলিসি (নং: ${item.policyNo})-এর ${
      MODE_LABELS[item.paymentMode] || item.paymentMode
    } প্রিমিয়াম ${formatBDT(item.premium, 0)} পরিশোধের তারিখ: ${dueDateText}।`,
    `পলিসিটি সচল রাখতে নির্ধারিত সময়ের মধ্যে প্রিমিয়াম পরিশোধের অনুরোধ রইল।`,
    ``,
    `ধন্যবাদান্তে,`,
    user.name,
    user.designation ? user.designation : null,
    `Jiban Bima Corporation`,
    user.mobile ? `Mobile: ${user.mobile}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  return `https://wa.me/${intlPhone}?text=${encodeURIComponent(message)}`;
}

export default function AgentDashboard({ user }) {
  const [items, setItems] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [limit, setLimit] = useState(user.plan === "pro" ? 30 : null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // "all" | "due"

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const isPro = user.plan === "pro";

  async function fetchPolicyholders(query = "") {
    setLoading(true);
    try {
      const qs = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : "";
      const res = await fetch(`/api/policyholders${qs}`);
      const data = await res.json();
      if (res.ok) {
        setItems(data.items || []);
        setTotalCount(data.totalCount ?? (data.items || []).length);
        setLimit(data.limit ?? null);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchPolicyholders(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Auto-hide green success messages after 4 seconds
  useEffect(() => {
    if (!feedback.text || feedback.type !== "success") return;
    const timer = setTimeout(() => {
      setFeedback({ type: "", text: "" });
    }, 4000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const stats = useMemo(() => {
    let totalAnnualizedPremium = 0;
    let dueCount = 0;

    for (const item of items) {
      const prem = Number(item.premium || 0);
      if (item.paymentMode === "monthly") totalAnnualizedPremium += prem * 12;
      else if (item.paymentMode === "half_yearly")
        totalAnnualizedPremium += prem * 2;
      else totalAnnualizedPremium += prem;

      if (
        item.dueInfo?.status === "overdue" ||
        item.dueInfo?.status === "due_soon"
      ) {
        dueCount += 1;
      }
    }

    return {
      totalPolicies: totalCount,
      totalAnnualizedPremium,
      dueCount,
    };
  }, [items, totalCount]);

  const visibleItems = useMemo(() => {
    if (statusFilter !== "due") return items;
    return items.filter(
      (i) =>
        i.dueInfo?.status === "overdue" || i.dueInfo?.status === "due_soon"
    );
  }, [items, statusFilter]);

  function openAddForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFeedback({ type: "", text: "" });
    setShowForm(true);
  }

  function openEditForm(item) {
    setEditingId(item._id);
    setForm({
      policyholderName: item.policyholderName || "",
      policyNo: item.policyNo || "",
      premium: String(item.premium || ""),
      policyholderMobile: item.policyholderMobile || "",
      commencementDate: item.commencementDate || "",
      table: item.table || "",
      term: item.term ? String(item.term) : "",
      paymentMode: item.paymentMode || "yearly",
    });
    setFeedback({ type: "", text: "" });
    setShowForm(true);
  }

  async function handleSavePolicyholder(e) {
    e.preventDefault();
    setFeedback({ type: "", text: "" });
    setSaving(true);

    try {
      const url = editingId
        ? `/api/policyholders/${editingId}`
        : "/api/policyholders";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();

      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "তথ্য সংরক্ষণ করা সম্ভব হয়নি।",
        });
        return;
      }

      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      setFeedback({
        type: "success",
        text: editingId
          ? "পলিসিহোল্ডারের তথ্য আপডেট হয়েছে।"
          : "নতুন পলিসিহোল্ডার সফলভাবে যুক্ত হয়েছে।",
      });
      fetchPolicyholders(searchQuery);
    } catch {
      setFeedback({
        type: "error",
        text: "সার্ভারের সাথে সংযোগ করতে সমস্যা হয়েছে।",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleMarkPaid(item) {
    const res = await fetch(`/api/policyholders/${item._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark_paid" }),
    });
    if (res.ok) {
      setFeedback({
        type: "success",
        text: `পলিসি নং ${item.policyNo}-এর পরবর্তী কিস্তির তারিখ আপডেট হয়েছে।`,
      });
      fetchPolicyholders(searchQuery);
    }
  }

  async function handleDelete(item) {
    if (
      !window.confirm(
        `আপনি কি নিশ্চিতভাবে "${item.policyholderName}" (পলিসি নং: ${item.policyNo}) মুছে ফেলতে চান?`
      )
    ) {
      return;
    }

    const res = await fetch(`/api/policyholders/${item._id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setFeedback({
        type: "success",
        text: `পলিসি নং ${item.policyNo} তালিকা থেকে মুছে ফেলা হয়েছে।`,
      });
      fetchPolicyholders(searchQuery);
    }
  }

  function handleExportCsv() {
    if (items.length === 0) return;

    const headers = [
      "Policy No",
      "Policyholder Name",
      "Mobile",
      "Commencement Date",
      "Table",
      "Term",
      "Payment Mode",
      "Premium",
      "Next Due Date",
    ];

    const rows = items.map((i) => [
      i.policyNo,
      i.policyholderName,
      i.policyholderMobile,
      i.commencementDate || "",
      i.table || "",
      i.term || "",
      i.paymentMode || "",
      i.premium,
      i.dueInfo?.nextDueDate || "",
    ]);

    const csv = [headers, ...rows]
      .map((r) =>
        r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `JBC-Policyholders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      {/* Top Header */}
      <div className="bg-white rounded-xl shadow-md border border-slate-200 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-[#1a365d]">
              এজেন্ট ড্যাশবোর্ড (My Dashboard)
            </h1>
            <span
              className={`badge ${
                isPro
                  ? "badge-info text-white font-semibold"
                  : "badge-warning font-bold"
              }`}
            >
              {isPro ? "Pro Plan (Max 30)" : "Premium Plan (Unlimited)"}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            স্বাগতম, <span className="font-semibold">{user.name}</span>
            {user.designation ? ` (${user.designation})` : ""}
            {user.planExpiresAt
              ? ` • মেয়াদ: ${new Date(user.planExpiresAt).toLocaleDateString("en-GB")}`
              : ""}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href="/calculator" className="btn btn-outline btn-sm">
            প্রিমিয়াম ক্যালকুলেটর
          </Link>
          <button
            type="button"
            onClick={openAddForm}
            className="btn btn-primary btn-sm"
          >
            + নতুন পলিসিহোল্ডার যোগ করুন
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <p className="text-xs text-slate-500">মোট পলিসিহোল্ডার</p>
          <p className="text-2xl font-bold text-[#1a365d] mt-1">
            {stats.totalPolicies} {limit ? `/ ${limit}` : ""} জন
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <p className="text-xs text-slate-500">বার্ষিক প্রিমিয়াম ভলিউম</p>
          <p className="text-xl font-bold text-emerald-700 mt-1">
            {formatBDT(stats.totalAnnualizedPremium, 0)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <p className="text-xs text-slate-500">আসন্ন / ওভারডিউ কিস্তি</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">
            {stats.dueCount} টি
          </p>
        </div>
      </div>

      {/* Auto-Dismissing Feedback Alert */}
      {feedback.text && (
        <div
          className={`rounded-lg p-3 text-sm border flex items-center justify-between gap-3 ${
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

      {/* Policy Add / Edit Section (Compulsory: Name, Policy No, Premium, Mobile) */}
      {showForm && (
        <form
          onSubmit={handleSavePolicyholder}
          className="bg-white rounded-xl shadow-md border border-slate-200 p-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#1a365d]">
                {editingId
                  ? "পলিসিহোল্ডারের তথ্য সম্পাদনা করুন"
                  : "নতুন / বিদ্যমান পলিসিহোল্ডার যোগ করুন"}
              </h2>
              <p className="text-xs text-slate-500">
                (*) চিহ্নিত ঘরগুলো (নাম, পলিসি নং, প্রিমিয়াম, মোবাইল) অবশ্যই পূরণ
                করতে হবে।
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="btn btn-ghost btn-xs"
            >
              ✕ বন্ধ করুন
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* 1. Name (Compulsory) */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                পলিসিহোল্ডারের নাম (Name) <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="যেমন: Md. Rafiqul Islam"
                className="input input-bordered w-full text-sm"
                value={form.policyholderName}
                onChange={(e) =>
                  setForm({ ...form, policyholderName: e.target.value })
                }
              />
            </div>

            {/* 2. Policy No (Compulsory) */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                পলিসি নং (Policy No) <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="যেমন: 10254896"
                className="input input-bordered w-full text-sm"
                value={form.policyNo}
                onChange={(e) =>
                  setForm({ ...form, policyNo: e.target.value })
                }
              />
            </div>

            {/* 3. Premium (Compulsory) */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                প্রিমিয়াম (Premium - BDT) <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                required
                placeholder="যেমন: 24500"
                className="input input-bordered w-full text-sm"
                value={form.premium}
                onChange={(e) =>
                  setForm({
                    ...form,
                    premium: e.target.value.replace(/[^\d]/g, ""),
                  })
                }
              />
            </div>

            {/* 4. Mobile (Compulsory) */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mobile Number <span className="text-red-600">*</span>
              </label>
              <input
                type="tel"
                required
                placeholder="e.g., 017XXXXXXXX"
                className="input input-bordered w-full text-sm"
                value={form.policyholderMobile}
                onChange={(e) =>
                  setForm({ ...form, policyholderMobile: e.target.value })
                }
              />
            </div>

            {/* 5. Commencement Date (Optional) */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                পলিসি শুরুর তারিখ (Commencement Date)
              </label>
              <input
                type="date"
                className="input input-bordered w-full text-sm"
                value={form.commencementDate}
                onChange={(e) =>
                  setForm({ ...form, commencementDate: e.target.value })
                }
              />
            </div>

            {/* 6. Table (Optional) */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                পলিসি টেবিল (Table)
              </label>
              <input
                type="text"
                list="jbc-tables"
                placeholder="যেমন: Table-05"
                className="input input-bordered w-full text-sm"
                value={form.table}
                onChange={(e) => setForm({ ...form, table: e.target.value })}
              />
              <datalist id="jbc-tables">
                <option value="Table-05(তিন কিস্তি বিমা)" />
                <option value="Table-06( বহু কিস্তি বিমা)" />
                <option value="Table-09( শিশু নিরাপত্তা বিমা)" />
                <option value="Table-13(পেনশন বিমা)" />
                <option value="Table-15(শিক্ষা বিমা)" />
                <option value="Table-60(মেয়াদি পেনশন বিমা)" />
                <option value="Table-12(পেনশন বিমা-পুরাতন)" />
                <option value="Table-63(মাসিক বিমা)" />
              </datalist>
            </div>

            {/* 7. Term (Optional) */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                মেয়াদ (বছর)
              </label>
              <input
                type="text"
                inputMode="numeric"
                placeholder="যেমন: 15"
                className="input input-bordered w-full text-sm"
                value={form.term}
                onChange={(e) =>
                  setForm({
                    ...form,
                    term: e.target.value.replace(/[^\d]/g, ""),
                  })
                }
              />
            </div>

            {/* 8. Mode (Optional) */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                পেমেন্ট মোড (Mode)
              </label>
              <select
                className="select select-bordered w-full text-sm"
                value={form.paymentMode}
                onChange={(e) =>
                  setForm({ ...form, paymentMode: e.target.value })
                }
              >
                <option value="yearly">বার্ষিক (Yearly)</option>
                <option value="half_yearly">ষাণ্মাসিক (Half Yearly)</option>
                <option value="monthly">মাসিক (Monthly)</option>
                <option value="single">এককালীন (Single)</option>
                <option value="quarterly">ত্রৈমাসিক (Quarterly)</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="btn btn-outline btn-sm"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn btn-primary btn-sm"
            >
              {saving ? "সংরক্ষণ হচ্ছে..." : "সংরক্ষণ করুন (Save)"}
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter Toolbar */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <input
          type="search"
          placeholder="নাম, মোবাইল নম্বর বা পলিসি নং দিয়ে খুঁজুন..."
          className="input input-bordered w-full sm:max-w-md text-sm"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`btn btn-xs ${
              statusFilter === "all" ? "btn-primary" : "btn-outline"
            }`}
          >
            সকল ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("due")}
            className={`btn btn-xs ${
              statusFilter === "due" ? "btn-warning" : "btn-outline"
            }`}
          >
            ডিউ / ওভারডিউ ({stats.dueCount})
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={items.length === 0}
            className="btn btn-xs btn-outline"
          >
            Excel / CSV ডাউনলোড
          </button>
        </div>
      </div>

      {/* Policyholder Table */}
      <div className="bg-white rounded-xl shadow-md border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">
            পলিসিহোল্ডার তালিকা লোড হচ্ছে...
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 space-y-2">
            <p>কোনো পলিসিহোল্ডার পাওয়া যায়নি।</p>
            <button
              type="button"
              onClick={openAddForm}
              className="btn btn-primary btn-xs"
            >
              + প্রথম পলিসিহোল্ডার যোগ করুন
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table table-zebra w-full text-xs sm:text-sm">
              <thead className="bg-[#1a365d] text-white">
                <tr>
                  <th>পলিসি নং ও টেবিল</th>
                  <th>পলিসিহোল্ডার ও মোবাইল</th>
                  <th>প্রিমিয়াম ও মোড</th>
                  <th>শুরুর তারিখ ও পরবর্তী ডিউ</th>
                  <th className="text-right">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody>
                {visibleItems.map((item) => {
                  const due = item.dueInfo || {};
                  return (
                    <tr key={item._id}>
                      <td>
                        <div className="font-bold text-[#1a365d]">
                          {item.policyNo}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {[
                            item.table,
                            item.term ? `${item.term} বছর` : null,
                          ]
                            .filter(Boolean)
                            .join(" • ")}
                        </div>
                      </td>
                      <td>
                        <div className="font-semibold text-slate-900">
                          {item.policyholderName}
                        </div>
                        <div className="text-xs text-slate-600">
                          {item.policyholderMobile}
                        </div>
                      </td>
                      <td>
                        <div className="font-bold text-emerald-700">
                          {formatBDT(item.premium, 0)}
                        </div>
                        <div className="text-xs text-slate-600">
                          {MODE_LABELS[item.paymentMode] || item.paymentMode}
                        </div>
                      </td>
                      <td>
                        {item.commencementDate && (
                          <div className="text-[11px] text-slate-500">
                            শুরু: {item.commencementDate}
                          </div>
                        )}
                        {item.paymentMode === "single" ? (
                          <span className="badge badge-success badge-xs text-white">
                            এককালীন পরিশোধিত
                          </span>
                        ) : due.nextDueDate ? (
                          <div className="space-y-1">
                            <div className="font-semibold text-slate-800">
                              ডিউ: {due.nextDueDate}
                            </div>
                            {due.status === "overdue" && (
                              <span className="badge badge-error badge-xs text-white">
                                {Math.abs(due.daysUntilDue)} দিন ওভারডিউ
                              </span>
                            )}
                            {due.status === "due_soon" && (
                              <span className="badge badge-warning badge-xs">
                                {due.daysUntilDue === 0
                                  ? "আজ শেষ তারিখ"
                                  : `${due.daysUntilDue} দিন বাকি`}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">
                            তারিখ দেওয়া নেই
                          </span>
                        )}
                      </td>
                      <td>
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <a
                            href={buildWhatsAppUrl(item, user)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-xs bg-emerald-600 hover:bg-emerald-700 text-white border-none"
                          >
                            WhatsApp
                          </a>
                          {item.paymentMode !== "single" && due.nextDueDate && (
                            <button
                              type="button"
                              onClick={() => handleMarkPaid(item)}
                              className="btn btn-xs btn-outline"
                              title="পরবর্তী কিস্তির তারিখে আপডেট করুন"
                            >
                              Mark Paid
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditForm(item)}
                            className="btn btn-xs btn-ghost"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item)}
                            className="btn btn-xs btn-ghost text-red-600"
                          >
                            Delete
                          </button>
                        </div>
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