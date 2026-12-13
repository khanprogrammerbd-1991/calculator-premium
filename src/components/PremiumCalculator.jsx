"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSession } from "@/lib/auth-client";
import {
  tableOptions,
  tableConfig,
  childAgeOptions,
  benefitsMap,
  formatBDT,
  getAvailableTerms,
  getAvailablePensionAges,
  getTable09ParentBounds,
} from "@/data/policyMeta";
import { calculateJbcAge } from "@/lib/ageHelper";
import QuotationReceipt from "@/components/QuotationReceipt";

const GUEST_LIMIT = 2;

function normalizeDigits(raw) {
  const bn = "০১২৩৪৫৬৭৮৯";
  return String(raw ?? "")
    .replace(/[০-৯]/g, (ch) => String(bn.indexOf(ch)))
    .replace(/[^\d]/g, "");
}

export default function PremiumCalculator() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const agent = session?.user || null;

  const [tableType, setTableType] = useState("table_05");
  const [policyholderName, setPolicyholderName] = useState("");
  const [ageMode, setAgeMode] = useState("age"); // "age" | "dob"
  const [age, setAge] = useState(35);
  const [lastValidAge, setLastValidAge] = useState(35);
  const [dob, setDob] = useState("");
  const [childAge, setChildAge] = useState("0–1");
  const [parentAge, setParentAge] = useState(30);
  const [pensionAge, setPensionAge] = useState(60);
  const [term, setTerm] = useState(12);
  const [sumAssured, setSumAssured] = useState("500000");
  const [pensionAmount, setPensionAmount] = useState("5000");
  const [pensionInputBasis, setPensionInputBasis] = useState("monthly");
  const [gender, setGender] = useState("");
  const [educated, setEducated] = useState("");
  const [mode, setMode] = useState("yearly");

  const [calculatedSnapshot, setCalculatedSnapshot] = useState(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [guestRemaining, setGuestRemaining] = useState(null);

  const isGuest = !isPending && !session;

  // Fetch server-verified guest quota from signed httpOnly cookie
  useEffect(() => {
    if (isPending || session) return;
    let active = true;

    fetch("/api/calculate")
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (typeof data.guestRemaining === "number") {
          setGuestRemaining(data.guestRemaining);
          if (data.guestRemaining <= 0) {
            router.replace("/register?reason=guest_limit");
          }
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [isPending, session, router]);

  const cfg = tableConfig[tableType];
  const isTable09 = tableType === "table_09";
  const isTable13 = tableType === "table_13";
  const isTable60 = tableType === "table_60";
  const usesPensionAge = isTable13 || isTable60;

  const dobResult = useMemo(
    () =>
      ageMode === "dob"
        ? calculateJbcAge(dob)
        : { age: null, exactText: "", error: "" },
    [ageMode, dob]
  );

  const effectiveAge = useMemo(() => {
    if (!isTable09 && ageMode === "dob") {
      return dobResult.age ?? "";
    }
    return age;
  }, [isTable09, ageMode, dobResult.age, age]);

  const effectiveParentAge = useMemo(() => {
    if (isTable09 && ageMode === "dob") {
      return dobResult.age ?? "";
    }
    return parentAge;
  }, [isTable09, ageMode, dobResult.age, parentAge]);

  // Keep term/pension dropdowns stable while user is mid-typing a 2-digit age
  const stableAgeForOptions = useMemo(() => {
    const parsed = parseInt(effectiveAge, 10);
    if (
      !isTable09 &&
      cfg.minAge !== null &&
      !Number.isNaN(parsed) &&
      parsed >= cfg.minAge &&
      parsed <= cfg.maxAge
    ) {
      return parsed;
    }
    return lastValidAge;
  }, [effectiveAge, isTable09, cfg.minAge, cfg.maxAge, lastValidAge]);

  const availableTerms = useMemo(
    () => getAvailableTerms(tableType, stableAgeForOptions),
    [tableType, stableAgeForOptions]
  );

  const availablePensionAges = useMemo(
    () =>
      usesPensionAge
        ? getAvailablePensionAges(tableType, stableAgeForOptions)
        : [],
    [tableType, stableAgeForOptions, usesPensionAge]
  );

  const t09Bounds = useMemo(
    () => getTable09ParentBounds(childAge),
    [childAge]
  );

  const effectiveTerm = useMemo(() => {
    if (isTable09) return t09Bounds.term;
    if (usesPensionAge)
      return Math.max(0, Number(pensionAge) - Number(stableAgeForOptions));
    if (availableTerms.includes(Number(term))) return Number(term);
    if (tableType === "table_15" && availableTerms.includes(15)) return 15;
    return availableTerms[0] ?? 12;
  }, [
    isTable09,
    usesPensionAge,
    t09Bounds.term,
    pensionAge,
    stableAgeForOptions,
    availableTerms,
    term,
    tableType,
  ]);

  const effectivePensionAge = useMemo(() => {
    if (!usesPensionAge) return 60;
    if (availablePensionAges.includes(Number(pensionAge)))
      return Number(pensionAge);
    if (availablePensionAges.includes(60)) return 60;
    return availablePensionAges[0] ?? 60;
  }, [usesPensionAge, availablePensionAges, pensionAge]);

  const isSinglePremium = tableType === "table_15" && effectiveTerm === 5;
  const effectiveMode = useMemo(() => {
    if (isSinglePremium) return "single";
    if (mode === "single") return "yearly";
    if (!cfg.allowMonthly && mode === "monthly") return "yearly";
    return mode;
  }, [isSinglePremium, mode, cfg.allowMonthly]);

  const currentInputs = useMemo(
    () => ({
      tableType,
      policyholderName: policyholderName.trim().slice(0, 80),
      ageMode,
      dob,
      age: effectiveAge,
      childAge,
      parentAge: effectiveParentAge,
      pensionAge: effectivePensionAge,
      term: effectiveTerm,
      sumAssured: Number(sumAssured) || 0,
      pensionAmount: Number(pensionAmount) || 0,
      pensionInputBasis,
      gender,
      educated,
      mode: effectiveMode,
    }),
    [
      tableType,
      policyholderName,
      ageMode,
      dob,
      effectiveAge,
      childAge,
      effectiveParentAge,
      effectivePensionAge,
      effectiveTerm,
      sumAssured,
      pensionAmount,
      pensionInputBasis,
      gender,
      educated,
      effectiveMode,
    ]
  );

  const result = calculatedSnapshot?.result || null;
  const displayedTable = calculatedSnapshot?.inputs?.tableType || tableType;
  const displayedTableLabel =
    tableOptions.find((opt) => opt.value === displayedTable)?.label ||
    displayedTable;

  const hasUnappliedChanges =
    calculatedSnapshot !== null &&
    JSON.stringify(currentInputs) !== JSON.stringify(calculatedSnapshot.inputs);

  function handleAgeInputChange(rawValue) {
    setAge(rawValue);
    const num = parseInt(rawValue, 10);
    if (
      cfg.minAge !== null &&
      !Number.isNaN(num) &&
      num >= cfg.minAge &&
      num <= cfg.maxAge
    ) {
      setLastValidAge(num);
    }
  }

  function handleDobChange(rawDob) {
    setDob(rawDob);
    const parsed = calculateJbcAge(rawDob);
    if (
      !isTable09 &&
      cfg.minAge !== null &&
      parsed.age !== null &&
      parsed.age >= cfg.minAge &&
      parsed.age <= cfg.maxAge
    ) {
      setLastValidAge(parsed.age);
    }
  }

  async function handleCalculate() {
    if (isGuest && guestRemaining !== null && guestRemaining <= 0) {
      router.push("/register?reason=guest_limit");
      return;
    }

    if (ageMode === "dob") {
      if (!dob) {
        setCalculatedSnapshot({
          inputs: currentInputs,
          result: {
            error:
              "জন্মতারিখ নির্বাচন করুন অথবা 'বয়স (Age)' বাটনে ক্লিক করে বয়স লিখুন।",
          },
          benefits: benefitsMap[tableType] || benefitsMap.table_03,
        });
        return;
      }
      if (dobResult.error) {
        setCalculatedSnapshot({
          inputs: currentInputs,
          result: { error: dobResult.error },
          benefits: benefitsMap[tableType] || benefitsMap.table_03,
        });
        return;
      }
    }

    if (isTable13) {
      const minPension = pensionInputBasis === "monthly" ? 834 : 10000;
      if (
        !currentInputs.pensionAmount ||
        currentInputs.pensionAmount < minPension
      ) {
        setCalculatedSnapshot({
          inputs: currentInputs,
          result: {
            error:
              pensionInputBasis === "monthly"
                ? "মাসিক পেনশন কমপক্ষে ৮৩৪ টাকা লিখুন।"
                : "বার্ষিক পেনশন কমপক্ষে ১০,০০০ টাকা লিখুন।",
          },
          benefits: benefitsMap[tableType] || benefitsMap.table_03,
        });
        return;
      }
    } else if (!currentInputs.sumAssured || currentInputs.sumAssured < cfg.minSA) {
      setCalculatedSnapshot({
        inputs: currentInputs,
        result: {
          error: `বীমার মূল পরিমাণ কমপক্ষে ${formatBDT(cfg.minSA, 0)} লিখুন।`,
        },
        benefits: benefitsMap[tableType] || benefitsMap.table_03,
      });
      return;
    }

    setIsCalculating(true);
    try {
      const response = await fetch("/api/calculate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(currentInputs),
      });

      const data = await response.json();

      if (typeof data.guestRemaining === "number") {
        setGuestRemaining(data.guestRemaining);
      }

      if (data.code === "GUEST_LIMIT_REACHED") {
        router.push("/register?reason=guest_limit");
        return;
      }

      if (!response.ok) {
        setCalculatedSnapshot({
          inputs: currentInputs,
          result: { error: data.error || "হিসাব করতে সমস্যা হয়েছে।" },
          benefits: benefitsMap[tableType] || benefitsMap.table_03,
        });
        return;
      }

      setCalculatedSnapshot({
        inputs: currentInputs,
        result: data.result,
        benefits:
          data.benefits || benefitsMap[tableType] || benefitsMap.table_03,
      });
    } catch {
      setCalculatedSnapshot({
        inputs: currentInputs,
        result: {
          error: "নেটওয়ার্ক সমস্যার কারণে হিসাব সম্পন্ন হয়নি। আবার চেষ্টা করুন।",
        },
        benefits: benefitsMap[tableType] || benefitsMap.table_03,
      });
    } finally {
      setIsCalculating(false);
    }
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    handleCalculate();
  }

  function handleTableChange(nextTable) {
    setTableType(nextTable);
    const nextCfg = tableConfig[nextTable];
    if (nextTable !== "table_09" && nextCfg.minAge !== null) {
      const a = Number(age);
      if (Number.isNaN(a) || a < nextCfg.minAge) {
        setAge(35);
        setLastValidAge(35);
      } else if (a > nextCfg.maxAge) {
        setAge(nextCfg.maxAge);
        setLastValidAge(nextCfg.maxAge);
      } else {
        setLastValidAge(a);
      }
    }
    if (nextTable !== "table_13" && Number(sumAssured) < nextCfg.minSA) {
      setSumAssured(String(nextCfg.minSA));
    }
  }

  function handlePensionBasisSwitch(basis) {
    if (basis === pensionInputBasis) return;
    const val = parseFloat(pensionAmount);
    setPensionInputBasis(basis);
    if (!Number.isNaN(val) && val > 0) {
      setPensionAmount(
        String(
          basis === "monthly" ? Math.round(val / 12) : Math.round(val * 12)
        )
      );
    }
  }

  const benefits =
    calculatedSnapshot?.benefits ||
    benefitsMap[displayedTable] ||
    benefitsMap.table_03;

  const remainingTriesDisplay =
    guestRemaining !== null ? guestRemaining : GUEST_LIMIT;
  const todayIso =
    ageMode === "dob" ? new Date().toLocaleDateString("en-CA") : undefined;

  return (
    <div className="space-y-5">
      {/* Guest Mode Status Banner */}
      {isGuest && guestRemaining !== null && (
        <div className="bg-amber-50 border border-amber-300 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm no-print">
          <div className="text-amber-900">
            <span className="font-semibold">গেস্ট মোড (Guest View):</span>{" "}
            আপনার ফ্রি হিসাব বাকি আছে{" "}
            <span className="badge badge-warning font-bold">
              {remainingTriesDisplay} / {GUEST_LIMIT}টি
            </span>
          </div>
          <Link href="/register" className="btn btn-xs btn-primary">
            আনলিমিটেড হিসাবের জন্য Sign Up করুন
          </Link>
        </div>
      )}

      {/* Main Split Calculator Card */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden flex flex-col lg:flex-row no-print">
        {/* Left: Form Inputs */}
        <form
          onSubmit={handleFormSubmit}
          className="p-5 sm:p-7 flex-1 space-y-4"
        >
          <div>
            <label
              htmlFor="tableType"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              পলিসি টেবিল নির্বাচন করুন (Select Table Chart)
            </label>
            <select
              id="tableType"
              className="select select-bordered w-full text-base"
              value={tableType}
              onChange={(e) => handleTableChange(e.target.value)}
            >
              {tableOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Optional Policyholder Name (Max 80 chars) */}
          <div>
            <label
              htmlFor="policyholderName"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              প্রস্তাবকের নাম (Policyholder Name — ঐচ্ছিক)
            </label>
            <input
              id="policyholderName"
              type="text"
              maxLength={80}
              placeholder="যেমন: Md. Abdul Karim (প্রিন্ট ও PDF-এ দেখানোর জন্য)"
              className="input input-bordered w-full text-base"
              value={policyholderName}
              onChange={(e) => setPolicyholderName(e.target.value)}
            />
          </div>

          {/* Standard Tables: Age or Date of Birth (DOB) */}
          {!isTable09 && (
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor={ageMode === "age" ? "age" : "dob"}
                  className="block text-sm font-medium text-gray-700"
                >
                  {ageMode === "age"
                    ? cfg.ageLabel
                    : "জন্মতারিখ (Date of Birth)"}
                </label>

                <div className="join">
                  <button
                    type="button"
                    onClick={() => setAgeMode("age")}
                    className={`btn btn-xs join-item ${
                      ageMode === "age" ? "btn-primary" : "btn-outline"
                    }`}
                  >
                    বয়স (Age)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAgeMode("dob")}
                    className={`btn btn-xs join-item ${
                      ageMode === "dob" ? "btn-primary" : "btn-outline"
                    }`}
                  >
                    জন্মতারিখ (DOB)
                  </button>
                </div>
              </div>

              {ageMode === "age" ? (
                <input
                  id="age"
                  type="number"
                  required
                  className="input input-bordered w-full text-base"
                  min={cfg.minAge}
                  max={cfg.maxAge}
                  value={age}
                  onChange={(e) => handleAgeInputChange(e.target.value)}
                />
              ) : (
                <div className="space-y-1">
                  <input
                    id="dob"
                    type="date"
                    required
                    max={todayIso}
                    className="input input-bordered w-full text-base"
                    value={dob}
                    onChange={(e) => handleDobChange(e.target.value)}
                  />
                  {dobResult.error && (
                    <p className="text-xs text-red-600">{dobResult.error}</p>
                  )}
                  {dobResult.age !== null && (
                    <p className="text-xs text-emerald-700 font-medium">
                      প্রকৃত বয়স: {dobResult.exactText} →{" "}
                      <span className="font-bold">
                        হিসাবকৃত বীমা গ্রহীতার বয়স: {dobResult.age} বছর
                      </span>
                    </p>
                  )}
                </div>
              )}

              <p className="text-xs text-gray-500">
                বয়স সীমা: {cfg.minAge} থেকে {cfg.maxAge} বছর (৬ মাস বা বেশি হলে
                পরবর্তী পূর্ণ বছর ধরা হয়)
              </p>
            </div>
          )}

          {/* Table-09: Child Age + Parent Age or DOB */}
          {isTable09 && (
            <>
              <div>
                <label
                  htmlFor="childAge"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  শিশুর বয়স (Child&apos;s Age)
                </label>
                <select
                  id="childAge"
                  className="select select-bordered w-full text-base"
                  value={childAge}
                  onChange={(e) => setChildAge(e.target.value)}
                >
                  {childAgeOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor={ageMode === "age" ? "parentAge" : "parentDob"}
                    className="block text-sm font-medium text-gray-700"
                  >
                    {ageMode === "age"
                      ? "প্রিমিয়ামদাতা / পিতামাতার বয়স (Parent's Age)"
                      : "পিতামাতার জন্মতারিখ (Parent's DOB)"}
                  </label>

                  <div className="join">
                    <button
                      type="button"
                      onClick={() => setAgeMode("age")}
                      className={`btn btn-xs join-item ${
                        ageMode === "age" ? "btn-primary" : "btn-outline"
                      }`}
                    >
                      বয়স (Age)
                    </button>
                    <button
                      type="button"
                      onClick={() => setAgeMode("dob")}
                      className={`btn btn-xs join-item ${
                        ageMode === "dob" ? "btn-primary" : "btn-outline"
                      }`}
                    >
                      জন্মতারিখ (DOB)
                    </button>
                  </div>
                </div>

                {ageMode === "age" ? (
                  <input
                    id="parentAge"
                    type="number"
                    required
                    className="input input-bordered w-full text-base"
                    min={t09Bounds.min}
                    max={t09Bounds.max}
                    value={parentAge}
                    onChange={(e) => setParentAge(e.target.value)}
                  />
                ) : (
                  <div className="space-y-1">
                    <input
                      id="parentDob"
                      type="date"
                      required
                      max={todayIso}
                      className="input input-bordered w-full text-base"
                      value={dob}
                      onChange={(e) => handleDobChange(e.target.value)}
                    />
                    {dobResult.error && (
                      <p className="text-xs text-red-600">{dobResult.error}</p>
                    )}
                    {dobResult.age !== null && (
                      <p className="text-xs text-emerald-700 font-medium">
                        প্রকৃত বয়স: {dobResult.exactText} →{" "}
                        <span className="font-bold">
                          হিসাবকৃত পিতামাতার বয়স: {dobResult.age} বছর
                        </span>
                      </p>
                    )}
                  </div>
                )}

                <p className="text-xs text-gray-500">
                  বয়স সীমা: {t09Bounds.min} থেকে {t09Bounds.max} বছর (মাঝামাঝি
                  বয়সের রেট আনুপাতিক নিয়মে হিসাব করা হয়)
                </p>
              </div>
            </>
          )}

          {usesPensionAge ? (
            <div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="pensionAge"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    পেনশন শুরুর বয়স (Pension Age)
                  </label>
                  <select
                    id="pensionAge"
                    className="select select-bordered w-full text-base"
                    value={effectivePensionAge}
                    onChange={(e) => setPensionAge(Number(e.target.value))}
                  >
                    {availablePensionAges.map((pAge) => (
                      <option key={pAge} value={pAge}>
                        {pAge} বছর (মেয়াদ {pAge - Number(stableAgeForOptions)}{" "}
                        বছর)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="autoTerm"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    বীমার মেয়াদ (Auto Term)
                  </label>
                  <input
                    id="autoTerm"
                    type="text"
                    disabled
                    className="input input-bordered w-full text-base"
                    value={effectiveTerm > 0 ? `${effectiveTerm} বছর` : "—"}
                  />
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                সর্বনিম্ন মেয়াদ ৫ বছর (পেনশন শুরুর বয়স ৫৫–৬৫ বছর)
              </p>
            </div>
          ) : (
            <div>
              <label
                htmlFor="term"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                পলিসি মেয়াদ (Policy Term - Years)
              </label>
              <select
                id="term"
                className="select select-bordered w-full text-base"
                disabled={isTable09}
                value={effectiveTerm}
                onChange={(e) => setTerm(Number(e.target.value))}
              >
                {isTable09 ? (
                  <option value={t09Bounds.term}>
                    {t09Bounds.term} বছর (অটোমেটিক)
                  </option>
                ) : (
                  availableTerms.map((t) => (
                    <option key={t} value={t}>
                      {tableType === "table_15" && t === 5
                        ? "৫ বছর (এককালীন প্রিমিয়াম - SP)"
                        : `${t} বছর`}
                    </option>
                  ))
                )}
              </select>
              {tableType === "table_15" && (
                <p className="text-xs text-gray-500 mt-1">
                  ৫ বছর মেয়াদে এককালীন (SP) এবং ৬–১৫ বছর মেয়াদে নিয়মিত
                  প্রিমিয়াম (বয়স + মেয়াদ ≤ ৭০)
                </p>
              )}
            </div>
          )}

          {isTable13 ? (
            <div>
              <label
                htmlFor="pensionAmount"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                {pensionInputBasis === "monthly"
                  ? "কাঙ্ক্ষিত মাসিক পেনশন (Monthly Pension - BDT)"
                  : "কাঙ্ক্ষিত বার্ষিক পেনশন (Annual Pension - BDT)"}
              </label>
              <div className="grid grid-cols-2 gap-2 mb-2">
                <button
                  type="button"
                  onClick={() => handlePensionBasisSwitch("monthly")}
                  className={`btn btn-sm ${
                    pensionInputBasis === "monthly"
                      ? "btn-primary"
                      : "btn-outline"
                  }`}
                >
                  মাসিক পেনশন (Monthly)
                </button>
                <button
                  type="button"
                  onClick={() => handlePensionBasisSwitch("annual")}
                  className={`btn btn-sm ${
                    pensionInputBasis === "annual"
                      ? "btn-primary"
                      : "btn-outline"
                  }`}
                >
                  বার্ষিক পেনশন (Annual)
                </button>
              </div>
              <input
                id="pensionAmount"
                type="text"
                inputMode="numeric"
                required
                placeholder={
                  pensionInputBasis === "monthly" ? "যেমন: 5000" : "যেমন: 60000"
                }
                className="input input-bordered w-full text-base"
                value={pensionAmount}
                onChange={(e) =>
                  setPensionAmount(normalizeDigits(e.target.value))
                }
              />
              <p className="text-xs text-gray-500 mt-1">
                সর্বনিম্ন বার্ষিক পেনশন ১০,০০০ টাকা (মাসিক ≈ ৮৩৪ টাকা)
              </p>
            </div>
          ) : (
            <div>
              <label
                htmlFor="sumAssured"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                বীমার মূল পরিমাণ (Sum Assured - BDT)
              </label>
              <input
                id="sumAssured"
                type="text"
                inputMode="numeric"
                required
                placeholder={`সর্বনিম্ন ${cfg.minSA}`}
                className="input input-bordered w-full text-base"
                value={sumAssured}
                onChange={(e) => setSumAssured(normalizeDigits(e.target.value))}
              />
              <p className="text-xs text-gray-500 mt-1">{cfg.saHelper}</p>
            </div>
          )}

          {!isTable13 && (
            <div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="gender"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    লিঙ্গ (Gender - ঐচ্ছিক)
                  </label>
                  <select
                    id="gender"
                    className="select select-bordered w-full text-base"
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                  >
                    <option value="">নির্বাচন করুন (সাধারণ / পুরুষ)</option>
                    <option value="male">পুরুষ (Male)</option>
                    <option value="female">মহিলা (Female)</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="educated"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    শিক্ষিত? (Educated - ঐচ্ছিক)
                  </label>
                  <select
                    id="educated"
                    className="select select-bordered w-full text-base"
                    value={educated}
                    onChange={(e) => setEducated(e.target.value)}
                  >
                    <option value="">নির্বাচন করুন (সাধারণ)</option>
                    <option value="yes">হ্যাঁ — শিক্ষিত (Yes)</option>
                    <option value="no">না — অশিক্ষিত (No)</option>
                  </select>
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                খালি রাখলে সাধারণ/পুরুষ রেট প্রযোজ্য হবে। মহিলা ও অশিক্ষিত হলে
                রেটের সাথে অতিরিক্ত ৫ টাকা যোগ হবে (পেনশন ব্যতীত)।
              </p>
            </div>
          )}

          <div>
            <label
              htmlFor="mode"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              টাকা জমা দেওয়ার পদ্ধতি (Payment Mode)
            </label>
            <select
              id="mode"
              className="select select-bordered w-full text-base"
              value={effectiveMode}
              onChange={(e) => setMode(e.target.value)}
            >
              {isSinglePremium ? (
                <option value="single">এককালীন (Single Premium - SP)</option>
              ) : (
                <>
                  <option value="yearly">বার্ষিক (Yearly)</option>
                  <option value="half_yearly">ষাণ্মাসিক (Half Yearly)</option>
                  {cfg.allowMonthly && (
                    <option value="monthly">মাসিক (Monthly)</option>
                  )}
                </>
              )}
            </select>
            <p className="text-xs text-gray-500 mt-1">
              {isSinglePremium
                ? "টেবিল-১৫ এর ৫ বছর মেয়াদে এককালীন প্রিমিয়াম (Single Premium) প্রযোজ্য।"
                : !cfg.hasRebate
                ? "এই পলিসিতে শুধুমাত্র বার্ষিক ও ষাণ্মাসিক প্রযোজ্য (কোনো রিবেট প্রযোজ্য নয়)।"
                : !cfg.allowMonthly
                ? "এই পলিসিতে শুধুমাত্র বার্ষিক (রেট − ৪) ও ষাণ্মাসিক (রেট − ৩.৫) প্রযোজ্য।"
                : "বার্ষিক প্রিমিয়ামে রেট থেকে ৪ এবং ষাণ্মাসিকে ৩.৫ বাদ দেওয়া হয়।"}
            </p>
          </div>

          {/* Submit Calculate Button */}
          <button
            type="submit"
            disabled={isPending || isCalculating}
            className="btn btn-primary w-full text-base font-semibold shadow-sm"
          >
            {isCalculating
              ? "হিসাব করা হচ্ছে..."
              : isGuest
              ? remainingTriesDisplay > 0
                ? `হিসাব করুন (Calculate — বাকি আছে ${remainingTriesDisplay}টি)`
                : "ফ্রি সীমা শেষ — Sign Up করুন"
              : "হিসাব করুন (Calculate Premium)"}
          </button>
        </form>

        {/* Right: Results */}
        <div className="p-5 sm:p-7 flex-1 bg-[#1a365d] text-white flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <h2 className="text-xl font-semibold border-b-2 border-[#2b6cb0] pb-2">
              হিসাবের ফলাফল
            </h2>

            {!result ? (
              <div className="bg-white/10 rounded-lg p-4 text-sm text-slate-200 leading-relaxed">
                বাম পাশের তথ্য পূরণ করে{" "}
                <span className="font-semibold text-[#48bb78]">
                  &ldquo;হিসাব করুন&rdquo;
                </span>{" "}
                বাটনে ক্লিক করুন
                {isGuest
                  ? " (গেস্ট হিসেবে সর্বোচ্চ ২ বার হিসাব করা যাবে)।"
                  : "।"}
              </div>
            ) : result.error ? (
              <div className="bg-red-500/20 border border-red-400 text-red-100 p-3 rounded-lg text-sm">
                {result.error}
              </div>
            ) : (
              <>
                {hasUnappliedChanges && (
                  <div className="bg-sky-500/20 border border-sky-300 text-sky-100 px-3 py-2 rounded-lg text-xs">
                    ইনপুট পরিবর্তন করা হয়েছে — নতুন হিসাব দেখতে বাম পাশের{" "}
                    <span className="font-semibold text-[#48bb78]">
                      &ldquo;হিসাব করুন&rdquo;
                    </span>{" "}
                    বাটনে ক্লিক করুন।
                  </div>
                )}

                {isGuest && guestRemaining === 0 && (
                  <div className="bg-amber-500/20 border border-amber-300 text-amber-100 p-3 rounded-lg text-xs flex items-center justify-between gap-2">
                    <span>
                      এটি আপনার ২য় (শেষ) ফ্রি হিসাব। পরবর্তী হিসাবের জন্য
                      রেজিস্টার করুন।
                    </span>
                    <Link
                      href="/register?reason=guest_limit"
                      className="btn btn-xs btn-warning"
                    >
                      Sign Up
                    </Link>
                  </div>
                )}

                {/* Policy Name & Duration Summary */}
                <div className="bg-white/10 rounded-lg p-3 text-xs sm:text-sm space-y-1.5">
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="text-slate-300">পলিসির নাম:</span>
                    <span className="font-semibold text-white text-right">
                      {displayedTableLabel}
                    </span>
                  </div>
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="text-slate-300">বীমার মেয়াদ:</span>
                    <span className="font-semibold text-[#fbd38d]">
                      {result.term} বছর
                    </span>
                  </div>
                </div>

                <div>
                  <div className="text-xs text-slate-300">
                    {result.modePremiumLabel}
                  </div>
                  <div className="text-2xl sm:text-3xl font-bold text-[#48bb78] mt-1 wrap-break-word">
                    {result.premiumFormatted}
                  </div>
                </div>

                {result.isPension13 ? (
                  <>
                    <div className="bg-white/10 rounded-lg p-3">
                      <div className="text-xs text-slate-300">
                        মাসিক পেনশন (Monthly)
                      </div>
                      <div className="text-lg font-semibold text-[#63b3ed]">
                        {formatBDT(result.monthlyPension, 0)}
                      </div>
                      <div className="text-xs text-slate-200 mt-0.5">
                        বার্ষিক: {formatBDT(result.annualPension, 0)}
                      </div>
                    </div>

                    <div className="bg-white/10 rounded-lg p-3">
                      <div className="text-xs text-slate-300">
                        মেয়াদকালীন মৃত্যুতে মোট সুবিধা (১৫ গুণ)
                      </div>
                      <div className="text-lg font-semibold text-[#fbd38d]">
                        {formatBDT(result.deathTotal, 0)}
                      </div>
                      <div className="text-xs text-slate-200 mt-0.5">
                        এককালীন (৫×): {formatBDT(result.deathLumpSum, 0)} + ১০
                        বছর পেনশন (১০×):{" "}
                        {formatBDT(result.deathTenYrPension, 0)}
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="bg-white/10 rounded-lg p-3">
                      <div className="text-xs text-slate-300">
                        মোট বীমা অংক (Sum Assured)
                      </div>
                      <div className="text-lg font-semibold text-[#63b3ed]">
                        {formatBDT(result.sumAssured, 0)}
                      </div>
                    </div>

                    <div className="bg-white/10 rounded-lg p-3">
                      <div className="text-xs text-slate-300">
                        মেয়াদ শেষে প্রাপ্তি (Maturity Benefit)
                      </div>
                      <div className="text-lg font-semibold text-[#90cdf4]">
                        {formatBDT(result.maturityTotal, 0)}
                      </div>
                      <div className="text-xs text-slate-200 mt-0.5">
                        মূল বীমা অংক {formatBDT(result.sumAssured, 0)} + সম্ভাব্য
                        বোনাস {formatBDT(result.estimatedBonus, 0)}
                      </div>
                    </div>

                    {displayedTable === "table_05" && (
                      <div className="bg-white/10 rounded-lg p-3 text-xs space-y-1.5">
                        <div className="text-[#fbd38d] font-semibold">
                          ৩-কিস্তি প্রাপ্য বিবরণ (Table-05 Payout Schedule)
                        </div>
                        <div className="flex justify-between">
                          <span>
                            ১ম কিস্তি ({Math.round(result.term / 3)} বছর পর —
                            ২৫%)
                          </span>
                          <span className="font-semibold text-[#90cdf4]">
                            {formatBDT(result.sumAssured * 0.25, 0)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>
                            ২য় কিস্তি ({Math.round((result.term * 2) / 3)} বছর
                            পর — ২৫%)
                          </span>
                          <span className="font-semibold text-[#90cdf4]">
                            {formatBDT(result.sumAssured * 0.25, 0)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>
                            ৩য় কিস্তি ({result.term} বছর শেষে — ৫০% + বোনাস)
                          </span>
                          <span className="font-semibold text-[#90cdf4]">
                            {formatBDT(
                              result.sumAssured * 0.5 + result.estimatedBonus,
                              0
                            )}
                          </span>
                        </div>
                      </div>
                    )}

                    {displayedTable === "table_06" && (
                      <div className="bg-white/10 rounded-lg p-3 text-xs space-y-1.5">
                        <div className="text-[#fbd38d] font-semibold">
                          বহু কিস্তি প্রাপ্য বিবরণ (Table-06 Payout Schedule)
                        </div>
                        {result.term === 15 ? (
                          <>
                            <div className="flex justify-between">
                              <span>
                                ১ম–৫ম কিস্তি (৪, ৬, ৮, ১০, ১২ বছর — প্রতিটি ১৫%)
                              </span>
                              <span className="font-semibold text-[#90cdf4]">
                                ৫ × {formatBDT(result.sumAssured * 0.15, 0)}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span>
                                সর্বশেষ (১৫ বছর শেষে — ২৫% + বোনাস)
                              </span>
                              <span className="font-semibold text-[#90cdf4]">
                                {formatBDT(
                                  result.sumAssured * 0.25 +
                                    result.estimatedBonus,
                                  0
                                )}
                              </span>
                            </div>
                          </>
                        ) : (
                          <div className="text-slate-200">
                            প্রথম ৪ বছর পর ১ম কিস্তি এবং এরপর প্রতি ২ বছর অন্তর
                            কিস্তি; {result.term} বছর শেষে অবশিষ্ট অংক + বোনাস (
                            {formatBDT(result.estimatedBonus, 0)})।
                          </div>
                        )}
                      </div>
                    )}

                    {displayedTable === "table_09" && (
                      <div className="bg-white/10 rounded-lg p-3 text-xs space-y-1.5">
                        <div className="text-[#fbd38d] font-semibold">
                          শিশু নিরাপত্তা: প্রিমিয়ামদাতার মৃত্যুতে বিশেষ সুবিধা
                        </div>
                        <div className="flex justify-between">
                          <span>বার্ষিক ভাতা (মেয়াদ পর্যন্ত, ১০০/হাজার)</span>
                          <span className="font-semibold text-[#90cdf4]">
                            {formatBDT((result.sumAssured / 1000) * 100, 0)} /
                            বছর
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>মৃত্যুতে প্রিমিয়াম মওকুফ</span>
                          <span className="font-semibold text-[#90cdf4]">
                            ১০০% মওকুফ
                          </span>
                        </div>
                      </div>
                    )}

                    {displayedTable === "table_15" && (
                      <div className="bg-white/10 rounded-lg p-3 text-xs space-y-1.5">
                        <div className="text-[#fbd38d] font-semibold">
                          শিক্ষা বীমা: মরণোত্তর বৃত্তি ও ক্রিটিক্যাল ইলনেস
                          সুবিধা
                        </div>
                        <div className="flex justify-between">
                          <span>মৃত্যুতে তাৎক্ষণিক (৫০% + অর্জিত বোনাস)</span>
                          <span className="font-semibold text-[#90cdf4]">
                            {formatBDT(result.sumAssured * 0.5, 0)} + বোনাস
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>
                            ত্রৈমাসিক বৃত্তি (প্রাথমিক / মাধ্যমিক / উচ্চ
                            মাধ্যমিক+)
                          </span>
                          <span className="font-semibold text-[#90cdf4]">
                            {formatBDT((result.sumAssured / 1000) * 16, 0)} /{" "}
                            {formatBDT((result.sumAssured / 1000) * 20, 0)} /{" "}
                            {formatBDT((result.sumAssured / 1000) * 29, 0)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>৭টি মারাত্মক রোগে চিকিৎসা সুবিধা (৩০%)</span>
                          <span className="font-semibold text-[#90cdf4]">
                            {formatBDT(result.sumAssured * 0.3, 0)}
                          </span>
                        </div>
                      </div>
                    )}

                    {displayedTable === "table_60" && (
                      <div className="bg-white/10 rounded-lg p-3 text-xs space-y-1.5">
                        <div className="text-[#fbd38d] font-semibold">
                          গ্যারান্টিকৃত মাসিক পেনশন (বীমা অংক + সম্ভাব্য বোনাসসহ)
                        </div>
                        <div className="flex justify-between">
                          <span>১০ বছর গ্যারান্টিকৃত (ফ্যাক্টর ৮৭.২৩)</span>
                          <span className="font-semibold text-[#90cdf4]">
                            {formatBDT(
                              Math.round(result.maturityTotal / 87.23),
                              0
                            )}{" "}
                            / মাস
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>১৫ বছর গ্যারান্টিকৃত (ফ্যাক্টর ১১৩.১২)</span>
                          <span className="font-semibold text-[#90cdf4]">
                            {formatBDT(
                              Math.round(result.maturityTotal / 113.12),
                              0
                            )}{" "}
                            / মাস
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>২০ বছর গ্যারান্টিকৃত (ফ্যাক্টর ১৩১.৫৮)</span>
                          <span className="font-semibold text-[#90cdf4]">
                            {formatBDT(
                              Math.round(result.maturityTotal / 131.58),
                              0
                            )}{" "}
                            / মাস
                          </span>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </>
            )}
          </div>

          <div className="bg-white/5 rounded-lg p-3.5 text-xs text-slate-200">
            <strong className="block text-[#48bb78] text-sm mb-1.5">
              পলিসির মূল সুবিধাসমূহ:
            </strong>
            <ul className="list-disc pl-4 space-y-1">
              {benefits.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          </div>

          {/* Agent Contact Details at Bottom of হিসাবের ফলাফল (Matches PDF) */}
          {agent && (agent.name || agent.mobile) && (
            <div className="bg-white/10 border border-[#63b3ed]/40 rounded-lg p-3.5 text-xs sm:text-[13px] leading-relaxed text-slate-100">
              <div className="font-bold text-[#fbd38d] mb-0.5">
                বিস্তারিত জানতে যোগাযোগ করুন:
              </div>
              {agent.name && (
                <div className="font-semibold text-white">{agent.name}</div>
              )}
              {agent.designation?.trim() && (
                <div className="text-slate-200">{agent.designation.trim()}</div>
              )}
              <div className="text-slate-300 font-medium">
                Jiban Bima Corporation
              </div>
              {agent.mobile?.trim() && (
                <div className="font-semibold text-[#90cdf4]">
                  Mobile: {agent.mobile.trim()}
                </div>
              )}
            </div>
          )}

          <p className="text-[11px] text-slate-400 text-center">
            - বোনাসের হিসাব ১৭/০৯/২০২৬ তারিখের অন্তর্বর্তীকালীন বোনাস আদেশ
            অনুসারে করা হয়েছে।
          </p>
        </div>
      </div>

      {/* Print & PDF Export Quotation Card */}
      {calculatedSnapshot && result && !result.error && (
        <QuotationReceipt
          policyholderName={
            policyholderName || calculatedSnapshot.inputs.policyholderName
          }
          tableLabel={displayedTableLabel}
          displayedTable={displayedTable}
          inputs={calculatedSnapshot.inputs}
          result={result}
          benefits={benefits}
        />
      )}
    </div>
  );
}