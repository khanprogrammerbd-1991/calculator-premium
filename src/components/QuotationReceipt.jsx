"use client";

import { useState } from "react";
import { formatBDT } from "@/lib/calculatePremium";
import { formatDisplayDate } from "@/lib/ageHelper";

const MODE_LABELS = {
  yearly: "বার্ষিক (Yearly)",
  half_yearly: "ষাণ্মাসিক (Half Yearly)",
  monthly: "মাসিক (Monthly)",
  single: "এককালীন (Single Premium - SP)",
};

export default function QuotationReceipt({
  policyholderName,
  tableLabel,
  displayedTable,
  inputs,
  result,
  benefits,
}) {
  const [exporting, setExporting] = useState(false);

  if (!result || result.error) return null;

  const isTable09 = displayedTable === "table_09";
  const appliedAge = isTable09 ? inputs.parentAge : inputs.age;
  const todayText = new Date().toLocaleDateString("en-GB");

  function handlePrint() {
    window.print();
  }

  async function handleExportPdf() {
    const element = document.getElementById("printable-quotation");
    if (!element) return;

    setExporting(true);
    try {
      const html2pdf = (await import("html2pdf.js")).default;

      const safeName = policyholderName?.trim()
        ? policyholderName.trim().replace(/[^\w\u0980-\u09FF-]+/g, "-")
        : displayedTable.toUpperCase();

      const options = {
        margin: [10, 10, 10, 10],
        filename: `JBC-Quotation-${safeName}.pdf`,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          backgroundColor: "#ffffff",
          onclone: (clonedDoc) => {
            // Remove Tailwind v4 & DaisyUI v5 stylesheets containing lab() / oklch()
            clonedDoc
              .querySelectorAll('link[rel="stylesheet"], style')
              .forEach((node) => node.remove());

            clonedDoc.documentElement.style.cssText =
              "background:#ffffff;color:#0f172a;margin:0;padding:0;";
            clonedDoc.body.style.cssText =
              "background:#ffffff;color:#0f172a;margin:0;padding:0;font-family:sans-serif;";
          },
        },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      };

      await html2pdf().set(options).from(element).save();
    } finally {
      setExporting(false);
    }
  }
  return (
    <div className="bg-white rounded-xl shadow-md border border-slate-200 p-4 sm:p-6 space-y-4">
      {/* Top Action Bar (Hidden when printing) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3 no-print">
        <div>
          <h3 className="text-base font-bold text-[#1a365d]">
            প্রিমিয়াম কোটেশন শিট (Print &amp; PDF Quotation)
          </h3>
          <p className="text-xs text-slate-500">
            গ্রাহককে দেওয়ার জন্য প্রিন্ট করুন অথবা PDF ডাউনলোড করুন।
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handlePrint}
            className="btn btn-outline btn-sm"
          >
            প্রিন্ট করুন (Print)
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={exporting}
            className="btn btn-primary btn-sm"
          >
            {exporting ? "PDF তৈরি হচ্ছে..." : "PDF ডাউনলোড (Export PDF)"}
          </button>
        </div>
      </div>

      {/* Printable & Exportable A4 Receipt */}
      <div
        id="printable-quotation"
        style={{
          backgroundColor: "#ffffff",
          color: "#0f172a",
          border: "1px solid #cbd5e1",
          borderRadius: "8px",
          padding: "20px",
          fontFamily: "sans-serif",
        }}
      >
        {/* Header */}
        <div
          style={{
            borderBottom: "2px solid #1a365d",
            paddingBottom: "10px",
            marginBottom: "14px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: "12px",
          }}
        >
          <div>
            <h2
              style={{
                fontSize: "19px",
                fontWeight: "700",
                color: "#1a365d",
                margin: 0,
              }}
            >
              জীবন বীমা কর্পোরেশন (Jiban Bima Corporation)
            </h2>
            <p
              style={{ fontSize: "12px", color: "#475569", margin: "2px 0 0" }}
            >
              বীমা প্রিমিয়াম হিসাব বিবরণী (Premium Quotation)
            </p>
          </div>
          <div
            style={{ textAlign: "right", fontSize: "12px", color: "#475569" }}
          >
            <div>তারিখ: {todayText}</div>
            <div style={{ fontWeight: "600", color: "#1a365d" }}>
              {displayedTable.replace("_", "-").toUpperCase()}
            </div>
          </div>
        </div>

        {/* Policyholder & Plan Details Table */}
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            fontSize: "13px",
            marginBottom: "14px",
          }}
        >
          <tbody>
            {policyholderName?.trim() && (
              <tr>
                <td
                  style={{
                    padding: "7px 10px",
                    border: "1px solid #cbd5e1",
                    backgroundColor: "#f8fafc",
                    fontWeight: "600",
                    width: "42%",
                  }}
                >
                  প্রস্তাবকের নাম (Policyholder Name)
                </td>
                <td
                  style={{
                    padding: "7px 10px",
                    border: "1px solid #cbd5e1",
                    fontWeight: "700",
                    color: "#1a365d",
                  }}
                >
                  {policyholderName.trim()}
                </td>
              </tr>
            )}

            <tr>
              <td
                style={{
                  padding: "7px 10px",
                  border: "1px solid #cbd5e1",
                  backgroundColor: "#f8fafc",
                  fontWeight: "600",
                  width: "42%",
                }}
              >
                পলিসি পরিকল্পনা (Policy Plan)
              </td>
              <td style={{ padding: "7px 10px", border: "1px solid #cbd5e1" }}>
                {tableLabel}
              </td>
            </tr>

            {isTable09 && (
              <tr>
                <td
                  style={{
                    padding: "7px 10px",
                    border: "1px solid #cbd5e1",
                    backgroundColor: "#f8fafc",
                    fontWeight: "600",
                  }}
                >
                  শিশুর বয়স (Child&apos;s Age)
                </td>
                <td
                  style={{ padding: "7px 10px", border: "1px solid #cbd5e1" }}
                >
                  {inputs.childAge} বছর
                </td>
              </tr>
            )}

            {inputs.ageMode === "dob" && inputs.dob && (
              <tr>
                <td
                  style={{
                    padding: "7px 10px",
                    border: "1px solid #cbd5e1",
                    backgroundColor: "#f8fafc",
                    fontWeight: "600",
                  }}
                >
                  {isTable09
                    ? "পিতামাতার জন্মতারিখ (Parent DOB)"
                    : "জন্মতারিখ (Date of Birth)"}
                </td>
                <td
                  style={{ padding: "7px 10px", border: "1px solid #cbd5e1" }}
                >
                  {formatDisplayDate(inputs.dob)}
                </td>
              </tr>
            )}

            <tr>
              <td
                style={{
                  padding: "7px 10px",
                  border: "1px solid #cbd5e1",
                  backgroundColor: "#f8fafc",
                  fontWeight: "600",
                }}
              >
                {isTable09
                  ? "পিতামাতার বীমা বয়স (Parent Age)"
                  : "বীমা বয়স (Insurance Age)"}
              </td>
              <td style={{ padding: "7px 10px", border: "1px solid #cbd5e1" }}>
                {appliedAge} বছর (Years)
              </td>
            </tr>

            <tr>
              <td
                style={{
                  padding: "7px 10px",
                  border: "1px solid #cbd5e1",
                  backgroundColor: "#f8fafc",
                  fontWeight: "600",
                }}
              >
                বীমার মেয়াদ ও কিস্তি (Term &amp; Mode)
              </td>
              <td style={{ padding: "7px 10px", border: "1px solid #cbd5e1" }}>
                {result.term} বছর — {MODE_LABELS[inputs.mode] || inputs.mode}
              </td>
            </tr>

            {result.isPension13 ? (
              <tr>
                <td
                  style={{
                    padding: "7px 10px",
                    border: "1px solid #cbd5e1",
                    backgroundColor: "#f8fafc",
                    fontWeight: "600",
                  }}
                >
                  কাঙ্ক্ষিত পেনশন (Target Pension)
                </td>
                <td
                  style={{ padding: "7px 10px", border: "1px solid #cbd5e1" }}
                >
                  মাসিক {formatBDT(result.monthlyPension, 0)} / বার্ষিক{" "}
                  {formatBDT(result.annualPension, 0)}
                </td>
              </tr>
            ) : (
              <tr>
                <td
                  style={{
                    padding: "7px 10px",
                    border: "1px solid #cbd5e1",
                    backgroundColor: "#f8fafc",
                    fontWeight: "600",
                  }}
                >
                  বীমা অংক (Sum Assured)
                </td>
                <td
                  style={{
                    padding: "7px 10px",
                    border: "1px solid #cbd5e1",
                    fontWeight: "600",
                  }}
                >
                  {formatBDT(result.sumAssured, 0)}
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Payable Premium & Maturity Summary */}
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            fontSize: "13px",
            marginBottom: "14px",
          }}
        >
          <thead>
            <tr style={{ backgroundColor: "#1a365d", color: "#ffffff" }}>
              <th style={{ padding: "8px 10px", textAlign: "left" }}>
                আর্থিক বিবরণ (Financial Summary)
              </th>
              <th style={{ padding: "8px 10px", textAlign: "right" }}>
                পরিমাণ (BDT)
              </th>
            </tr>
          </thead>
          <tbody>
            <tr style={{ backgroundColor: "#f0fdf4", fontWeight: "700" }}>
              <td
                style={{
                  padding: "9px 10px",
                  border: "1px solid #cbd5e1",
                  color: "#166534",
                }}
              >
                {result.modePremiumLabel}
              </td>
              <td
                style={{
                  padding: "9px 10px",
                  border: "1px solid #cbd5e1",
                  textAlign: "right",
                  fontSize: "15px",
                  color: "#166534",
                }}
              >
                {result.premiumFormatted}
              </td>
            </tr>

            {result.isPension13 ? (
              <tr>
                <td
                  style={{ padding: "8px 10px", border: "1px solid #cbd5e1" }}
                >
                  মেয়াদকালীন মৃত্যুতে মোট সুবিধা (১৫ গুণ)
                </td>
                <td
                  style={{
                    padding: "8px 10px",
                    border: "1px solid #cbd5e1",
                    textAlign: "right",
                    fontWeight: "600",
                  }}
                >
                  {formatBDT(result.deathTotal, 0)}
                </td>
              </tr>
            ) : (
              <>
                <tr>
                  <td
                    style={{ padding: "8px 10px", border: "1px solid #cbd5e1" }}
                  >
                    সম্ভাব্য অর্জিত বোনাস ({result.bonusRate}৳ / হাজার / বছর)
                  </td>
                  <td
                    style={{
                      padding: "8px 10px",
                      border: "1px solid #cbd5e1",
                      textAlign: "right",
                    }}
                  >
                    {formatBDT(result.estimatedBonus, 0)}
                  </td>
                </tr>
                <tr style={{ backgroundColor: "#f8fafc", fontWeight: "700" }}>
                  <td
                    style={{
                      padding: "8px 10px",
                      border: "1px solid #cbd5e1",
                      color: "#1a365d",
                    }}
                  >
                    মেয়াদ শেষে মোট সম্ভাব্য প্রাপ্তি (Maturity Total)
                  </td>
                  <td
                    style={{
                      padding: "8px 10px",
                      border: "1px solid #cbd5e1",
                      textAlign: "right",
                      color: "#1a365d",
                    }}
                  >
                    {formatBDT(result.maturityTotal, 0)}
                  </td>
                </tr>
              </>
            )}
          </tbody>
        </table>

        {/* Table-05: 3-Installment Payout Schedule */}
        {displayedTable === "table_05" && (
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: "13px",
              marginBottom: "14px",
            }}
          >
            <thead>
              <tr style={{ backgroundColor: "#fef3c7", color: "#92400e" }}>
                <th
                  colSpan={2}
                  style={{
                    padding: "7px 10px",
                    textAlign: "left",
                    border: "1px solid #cbd5e1",
                  }}
                >
                  ৩-কিস্তি প্রাপ্য বিবরণ (Table-05 Payout Schedule)
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td
                  style={{ padding: "7px 10px", border: "1px solid #cbd5e1" }}
                >
                  ১ম কিস্তি ({Math.round(result.term / 3)} বছর পর — ২৫%)
                </td>
                <td
                  style={{
                    padding: "7px 10px",
                    border: "1px solid #cbd5e1",
                    textAlign: "right",
                    fontWeight: "600",
                    color: "#1a365d",
                  }}
                >
                  {formatBDT(result.sumAssured * 0.25, 0)}
                </td>
              </tr>
              <tr>
                <td
                  style={{ padding: "7px 10px", border: "1px solid #cbd5e1" }}
                >
                  ২য় কিস্তি ({Math.round((result.term * 2) / 3)} বছর পর — ২৫%)
                </td>
                <td
                  style={{
                    padding: "7px 10px",
                    border: "1px solid #cbd5e1",
                    textAlign: "right",
                    fontWeight: "600",
                    color: "#1a365d",
                  }}
                >
                  {formatBDT(result.sumAssured * 0.25, 0)}
                </td>
              </tr>
              <tr style={{ backgroundColor: "#f8fafc" }}>
                <td
                  style={{
                    padding: "7px 10px",
                    border: "1px solid #cbd5e1",
                    fontWeight: "600",
                  }}
                >
                  ৩য় কিস্তি ({result.term} বছর শেষে — ৫০% + বোনাস)
                </td>
                <td
                  style={{
                    padding: "7px 10px",
                    border: "1px solid #cbd5e1",
                    textAlign: "right",
                    fontWeight: "700",
                    color: "#1a365d",
                  }}
                >
                  {formatBDT(
                    result.sumAssured * 0.5 + result.estimatedBonus,
                    0,
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        )}

        {/* Table-06: Multi-Installment Payout Schedule */}
        {displayedTable === "table_06" && (
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: "13px",
              marginBottom: "14px",
            }}
          >
            <thead>
              <tr style={{ backgroundColor: "#fef3c7", color: "#92400e" }}>
                <th
                  colSpan={2}
                  style={{
                    padding: "7px 10px",
                    textAlign: "left",
                    border: "1px solid #cbd5e1",
                  }}
                >
                  বহু কিস্তি প্রাপ্য বিবরণ (Table-06 Payout Schedule)
                </th>
              </tr>
            </thead>
            <tbody>
              {result.term === 15 ? (
                <>
                  <tr>
                    <td
                      style={{
                        padding: "7px 10px",
                        border: "1px solid #cbd5e1",
                      }}
                    >
                      ১ম–৫ম কিস্তি (৪, ৬, ৮, ১০, ১২ বছর — প্রতিটি ১৫%)
                    </td>
                    <td
                      style={{
                        padding: "7px 10px",
                        border: "1px solid #cbd5e1",
                        textAlign: "right",
                        fontWeight: "600",
                        color: "#1a365d",
                      }}
                    >
                      ৫ × {formatBDT(result.sumAssured * 0.15, 0)}
                    </td>
                  </tr>
                  <tr style={{ backgroundColor: "#f8fafc" }}>
                    <td
                      style={{
                        padding: "7px 10px",
                        border: "1px solid #cbd5e1",
                        fontWeight: "600",
                      }}
                    >
                      সর্বশেষ (১৫ বছর শেষে — ২৫% + বোনাস)
                    </td>
                    <td
                      style={{
                        padding: "7px 10px",
                        border: "1px solid #cbd5e1",
                        textAlign: "right",
                        fontWeight: "700",
                        color: "#1a365d",
                      }}
                    >
                      {formatBDT(
                        result.sumAssured * 0.25 + result.estimatedBonus,
                        0,
                      )}
                    </td>
                  </tr>
                </>
              ) : (
                <tr>
                  <td
                    colSpan={2}
                    style={{ padding: "7px 10px", border: "1px solid #cbd5e1" }}
                  >
                    প্রথম ৪ বছর পর ১ম কিস্তি এবং এরপর প্রতি ২ বছর অন্তর কিস্তি;{" "}
                    {result.term} বছর শেষে অবশিষ্ট অংক + বোনাস (
                    {formatBDT(result.estimatedBonus, 0)})।
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}

        {/* Table-09: Child Protection Benefits */}
        {displayedTable === "table_09" && (
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: "13px",
              marginBottom: "14px",
            }}
          >
            <thead>
              <tr style={{ backgroundColor: "#fef3c7", color: "#92400e" }}>
                <th
                  colSpan={2}
                  style={{
                    padding: "7px 10px",
                    textAlign: "left",
                    border: "1px solid #cbd5e1",
                  }}
                >
                  শিশু নিরাপত্তা: প্রিমিয়ামদাতার মৃত্যুতে বিশেষ সুবিধা
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td
                  style={{ padding: "7px 10px", border: "1px solid #cbd5e1" }}
                >
                  বার্ষিক ভাতা (মেয়াদ পর্যন্ত, ১০০/হাজার)
                </td>
                <td
                  style={{
                    padding: "7px 10px",
                    border: "1px solid #cbd5e1",
                    textAlign: "right",
                    fontWeight: "600",
                    color: "#1a365d",
                  }}
                >
                  {formatBDT((result.sumAssured / 1000) * 100, 0)} / বছর
                </td>
              </tr>
              <tr>
                <td
                  style={{ padding: "7px 10px", border: "1px solid #cbd5e1" }}
                >
                  মৃত্যুতে প্রিমিয়াম মওকুফ
                </td>
                <td
                  style={{
                    padding: "7px 10px",
                    border: "1px solid #cbd5e1",
                    textAlign: "right",
                    fontWeight: "600",
                    color: "#1a365d",
                  }}
                >
                  ১০০% মওকুফ
                </td>
              </tr>
            </tbody>
          </table>
        )}

        {/* Table-15: Education Stipend & Critical Illness */}
        {displayedTable === "table_15" && (
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: "13px",
              marginBottom: "14px",
            }}
          >
            <thead>
              <tr style={{ backgroundColor: "#fef3c7", color: "#92400e" }}>
                <th
                  colSpan={2}
                  style={{
                    padding: "7px 10px",
                    textAlign: "left",
                    border: "1px solid #cbd5e1",
                  }}
                >
                  শিক্ষা বীমা: মরণোত্তর বৃত্তি ও ক্রিটিক্যাল ইলনেস সুবিধা
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td
                  style={{ padding: "7px 10px", border: "1px solid #cbd5e1" }}
                >
                  মৃত্যুতে তাৎক্ষণিক (৫০% + অর্জিত বোনাস)
                </td>
                <td
                  style={{
                    padding: "7px 10px",
                    border: "1px solid #cbd5e1",
                    textAlign: "right",
                    fontWeight: "600",
                    color: "#1a365d",
                  }}
                >
                  {formatBDT(result.sumAssured * 0.5, 0)} + বোনাস
                </td>
              </tr>
              <tr>
                <td
                  style={{ padding: "7px 10px", border: "1px solid #cbd5e1" }}
                >
                  ত্রৈমাসিক বৃত্তি (প্রাথমিক / মাধ্যমিক / উচ্চ মাধ্যমিক+)
                </td>
                <td
                  style={{
                    padding: "7px 10px",
                    border: "1px solid #cbd5e1",
                    textAlign: "right",
                    fontWeight: "600",
                    color: "#1a365d",
                  }}
                >
                  {formatBDT((result.sumAssured / 1000) * 16, 0)} /{" "}
                  {formatBDT((result.sumAssured / 1000) * 20, 0)} /{" "}
                  {formatBDT((result.sumAssured / 1000) * 29, 0)}
                </td>
              </tr>
              <tr>
                <td
                  style={{ padding: "7px 10px", border: "1px solid #cbd5e1" }}
                >
                  ৭টি মারাত্মক রোগে চিকিৎসা সুবিধা (৩০%)
                </td>
                <td
                  style={{
                    padding: "7px 10px",
                    border: "1px solid #cbd5e1",
                    textAlign: "right",
                    fontWeight: "600",
                    color: "#1a365d",
                  }}
                >
                  {formatBDT(result.sumAssured * 0.3, 0)}
                </td>
              </tr>
            </tbody>
          </table>
        )}

        {/* Table-60: Guaranteed Monthly Pension Options */}
        {displayedTable === "table_60" && (
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: "13px",
              marginBottom: "14px",
            }}
          >
            <thead>
              <tr style={{ backgroundColor: "#fef3c7", color: "#92400e" }}>
                <th
                  colSpan={2}
                  style={{
                    padding: "7px 10px",
                    textAlign: "left",
                    border: "1px solid #cbd5e1",
                  }}
                >
                  গ্যারান্টিকৃত মাসিক পেনশন (বীমা অংক + সম্ভাব্য বোনাসসহ)
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td
                  style={{ padding: "7px 10px", border: "1px solid #cbd5e1" }}
                >
                  ১০ বছর গ্যারান্টিকৃত (ফ্যাক্টর ৮৭.২৩)
                </td>
                <td
                  style={{
                    padding: "7px 10px",
                    border: "1px solid #cbd5e1",
                    textAlign: "right",
                    fontWeight: "600",
                    color: "#1a365d",
                  }}
                >
                  {formatBDT(Math.round(result.maturityTotal / 87.23), 0)} / মাস
                </td>
              </tr>
              <tr>
                <td
                  style={{ padding: "7px 10px", border: "1px solid #cbd5e1" }}
                >
                  ১৫ বছর গ্যারান্টিকৃত (ফ্যাক্টর ১১৩.১২)
                </td>
                <td
                  style={{
                    padding: "7px 10px",
                    border: "1px solid #cbd5e1",
                    textAlign: "right",
                    fontWeight: "600",
                    color: "#1a365d",
                  }}
                >
                  {formatBDT(Math.round(result.maturityTotal / 113.12), 0)} /
                  মাস
                </td>
              </tr>
              <tr>
                <td
                  style={{ padding: "7px 10px", border: "1px solid #cbd5e1" }}
                >
                  ২০ বছর গ্যারান্টিকৃত (ফ্যাক্টর ১৩১.৫৮)
                </td>
                <td
                  style={{
                    padding: "7px 10px",
                    border: "1px solid #cbd5e1",
                    textAlign: "right",
                    fontWeight: "600",
                    color: "#1a365d",
                  }}
                >
                  {formatBDT(Math.round(result.maturityTotal / 131.58), 0)} /
                  মাস
                </td>
              </tr>
            </tbody>
          </table>
        )}

        {/* Policy Benefits List */}
        <div
          style={{
            border: "1px solid #e2e8f0",
            backgroundColor: "#f8fafc",
            borderRadius: "6px",
            padding: "10px 14px",
            fontSize: "12px",
          }}
        >
          <div
            style={{
              fontWeight: "700",
              color: "#1a365d",
              marginBottom: "6px",
            }}
          >
            পলিসির মূল সুবিধাসমূহ (Key Policy Benefits):
          </div>
          <ul style={{ margin: 0, paddingLeft: "18px", lineHeight: "1.6" }}>
            {benefits.map((b, i) => (
              <li key={i}>{b}</li>
            ))}
          </ul>
        </div>

        {/* Footer */}
        <div
          style={{
            marginTop: "12px",
            paddingTop: "8px",
            borderTop: "1px dashed #cbd5e1",
            display: "flex",
            justifyContent: "space-between",
            fontSize: "11px",
            color: "#64748b",
          }}
        >
          <span>
            * জেবিসি অফিসিয়াল রেট চার্ট ও ১৭/০৯/২০২৬ তারিখের বোনাস আদেশ অনুসারে
            প্রস্তুতকৃত*
          </span>
          <span style={{ fontWeight: "600", color: "#1a365d" }}>
            Developed By A K KHAN
          </span>
        </div>
      </div>
    </div>
  );
}
