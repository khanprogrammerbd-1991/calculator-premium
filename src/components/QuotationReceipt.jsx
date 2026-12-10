"use client";

import { useState } from "react";
import { useSession } from "@/lib/auth-client";
import { formatBDT } from "@/data/policyMeta";
import { formatDisplayDate } from "@/lib/ageHelper";

const MODE_LABELS = {
  yearly: "বার্ষিক (Yearly)",
  half_yearly: "ষাণ্মাসিক (Half Yearly)",
  monthly: "মাসিক (Monthly)",
  single: "এককালীন (Single Premium - SP)",
};

const CELL_STYLE = {
  padding: "8px 10px",
  border: "1px solid #cbd5e1",
  verticalAlign: "middle",
  lineHeight: "1.4",
};

const LABEL_CELL_STYLE = {
  ...CELL_STYLE,
  backgroundColor: "#f8fafc",
  fontWeight: "600",
  width: "42%",
};

export default function QuotationReceipt({
  policyholderName,
  tableLabel,
  displayedTable,
  inputs,
  result,
  benefits,
}) {
  const { data: session } = useSession();
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState("");

  if (!result || result.error) return null;

  const agent = session?.user || null;
  const isTable09 = displayedTable === "table_09";
  const appliedAge = isTable09 ? inputs.parentAge : inputs.age;

  function getSafeFilename() {
    const safeName = policyholderName?.trim()
      ? policyholderName.trim().replace(/[^\w\u0980-\u09FF-]+/g, "-")
      : displayedTable.toUpperCase();
    return `JBC-Quotation-${safeName}.pdf`;
  }

  function handleDirectPrint() {
    const prevTitle = document.title;
    document.title = getSafeFilename().replace(/\.pdf$/i, "");
    window.print();
    setTimeout(() => {
      document.title = prevTitle;
    }, 2000);
  }

  async function handleOneClickPdfDownload() {
    const element = document.getElementById("printable-quotation");
    if (!element) return;

    setPdfError("");
    setDownloadingPdf(true);

    try {
      const filename = getSafeFilename();
      const response = await fetch("/api/quotation-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          html: element.outerHTML,
          filename,
        }),
      });

      if (!response.ok) {
        const errPayload = await response.json().catch(() => ({}));
        throw new Error(errPayload.error || "PDF ডাউনলোড করা সম্ভব হয়নি।");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => window.URL.revokeObjectURL(url), 5000);
    } catch (err) {
      setPdfError(err.message || "PDF তৈরি করতে সমস্যা হয়েছে।");
    } finally {
      setDownloadingPdf(false);
    }
  }

  return (
    <div className="bg-white rounded-xl shadow-md border border-slate-200 p-4 sm:p-6 space-y-4">
      {/* Direct Print CSS (No about:blank tab) */}
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 10mm;
          }
          body * {
            visibility: hidden;
          }
          #printable-quotation,
          #printable-quotation * {
            visibility: visible;
          }
          #printable-quotation {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            border: none !important;
            border-radius: 0 !important;
            padding: 0 !important;
          }
        }
      `}</style>

      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3 no-print">
        <div>
          <h3 className="text-base font-bold text-[#1a365d]">
            প্রিমিয়াম কোটেশন শিট (Print &amp; 1-Click Editable PDF)
          </h3>
          <p className="text-xs text-slate-500">
            সরাসরি প্রিন্ট করুন অথবা এক ক্লিকে এডিটযোগ্য টেক্সট PDF ডাউনলোড
            করুন।
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleDirectPrint}
            disabled={downloadingPdf}
            className="btn btn-outline btn-sm"
          >
            প্রিন্ট করুন (Print)
          </button>
          <button
            type="button"
            onClick={handleOneClickPdfDownload}
            disabled={downloadingPdf}
            className="btn btn-primary btn-sm"
          >
            {downloadingPdf
              ? "PDF ডাউনলোড হচ্ছে..."
              : "PDF ডাউনলোড (Download PDF)"}
          </button>
        </div>
      </div>

      {pdfError && (
        <div className="bg-red-50 border border-red-300 text-red-700 rounded-lg p-3 text-xs sm:text-sm no-print">
          {pdfError}
        </div>
      )}

      {/* Quotation Sheet Preview */}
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
        {/* Centered Bangla-Only Header */}
        <div
          style={{
            borderBottom: "2px solid #1a365d",
            paddingBottom: "10px",
            marginBottom: "14px",
            textAlign: "center",
          }}
        >
          <h2
            style={{
              fontSize: "21px",
              fontWeight: "700",
              color: "#1a365d",
              margin: 0,
              lineHeight: "1.35",
            }}
          >
            জীবন বীমা কর্পোরেশন
          </h2>
          <p
            style={{
              fontSize: "13.5px",
              color: "#475569",
              margin: "3px 0 0",
              fontWeight: "600",
              lineHeight: "1.35",
            }}
          >
            বীমা প্রিমিয়াম হিসাব বিবরণী
          </p>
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
                <td style={LABEL_CELL_STYLE}>
                  প্রস্তাবকের নাম (Policyholder Name)
                </td>
                <td
                  style={{
                    ...CELL_STYLE,
                    fontWeight: "700",
                    color: "#1a365d",
                  }}
                >
                  {policyholderName.trim()}
                </td>
              </tr>
            )}

            <tr>
              <td style={LABEL_CELL_STYLE}>পলিসি পরিকল্পনা (Policy Plan)</td>
              <td style={CELL_STYLE}>{tableLabel}</td>
            </tr>

            {isTable09 && (
              <tr>
                <td style={LABEL_CELL_STYLE}>শিশুর বয়স (Child&apos;s Age)</td>
                <td style={CELL_STYLE}>{inputs.childAge} বছর</td>
              </tr>
            )}

            {inputs.ageMode === "dob" && inputs.dob && (
              <tr>
                <td style={LABEL_CELL_STYLE}>
                  {isTable09
                    ? "পিতামাতার জন্মতারিখ (Parent DOB)"
                    : "জন্মতারিখ (Date of Birth)"}
                </td>
                <td style={CELL_STYLE}>{formatDisplayDate(inputs.dob)}</td>
              </tr>
            )}

            <tr>
              <td style={LABEL_CELL_STYLE}>
                {isTable09
                  ? "পিতামাতার বীমা বয়স (Parent Age)"
                  : "বীমা গ্রহীতার বয়স (Insured Age)"}
              </td>
              <td style={CELL_STYLE}>{appliedAge} বছর (Years)</td>
            </tr>

            <tr>
              <td style={LABEL_CELL_STYLE}>
                বীমার মেয়াদ ও কিস্তি (Term &amp; Mode)
              </td>
              <td style={CELL_STYLE}>
                {result.term} বছর — {MODE_LABELS[inputs.mode] || inputs.mode}
              </td>
            </tr>

            {result.isPension13 ? (
              <tr>
                <td style={LABEL_CELL_STYLE}>
                  কাঙ্ক্ষিত পেনশন (Target Pension)
                </td>
                <td style={CELL_STYLE}>
                  মাসিক {formatBDT(result.monthlyPension, 0)} / বার্ষিক{" "}
                  {formatBDT(result.annualPension, 0)}
                </td>
              </tr>
            ) : (
              <tr>
                <td style={LABEL_CELL_STYLE}>বীমা অংক (Sum Assured)</td>
                <td style={{ ...CELL_STYLE, fontWeight: "600" }}>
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
              <th
                style={{
                  ...CELL_STYLE,
                  borderColor: "#1a365d",
                  textAlign: "left",
                }}
              >
                আর্থিক বিবরণ (Financial Summary)
              </th>
              <th
                style={{
                  ...CELL_STYLE,
                  borderColor: "#1a365d",
                  textAlign: "right",
                }}
              >
                পরিমাণ (BDT)
              </th>
            </tr>
          </thead>
          <tbody>
            <tr style={{ backgroundColor: "#f0fdf4", fontWeight: "700" }}>
              <td
                style={{
                  ...CELL_STYLE,
                  padding: "9px 10px",
                  color: "#166534",
                }}
              >
                {result.modePremiumLabel}
              </td>
              <td
                style={{
                  ...CELL_STYLE,
                  padding: "9px 10px",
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
                <td style={CELL_STYLE}>
                  <div style={{ fontWeight: "600" }}>
                    মেয়াদকালীন মৃত্যুতে মোট সুবিধা (১৫ গুণ)
                  </div>
                  <div
                    style={{
                      fontSize: "11.5px",
                      color: "#475569",
                      marginTop: "3px",
                    }}
                  >
                    এককালীন (৫×):{" "}
                    {formatBDT(
                      result.annualPension
                        ? result.annualPension * 5
                        : Math.round(result.deathTotal / 3),
                      0
                    )}{" "}
                    + ১০ বছর পেনশন (১০×):{" "}
                    {formatBDT(
                      result.annualPension
                        ? result.annualPension * 10
                        : Math.round((result.deathTotal * 2) / 3),
                      0
                    )}
                  </div>
                </td>
                <td
                  style={{
                    ...CELL_STYLE,
                    textAlign: "right",
                    fontWeight: "700",
                    color: "#1a365d",
                  }}
                >
                  {formatBDT(result.deathTotal, 0)}
                </td>
              </tr>
            ) : (
              <>
                <tr>
                  <td style={CELL_STYLE}>
                    সম্ভাব্য অর্জিত বোনাস (Estimated Bonus)
                  </td>
                  <td style={{ ...CELL_STYLE, textAlign: "right" }}>
                    {formatBDT(result.estimatedBonus, 0)}
                  </td>
                </tr>
                <tr style={{ backgroundColor: "#f8fafc", fontWeight: "700" }}>
                  <td style={{ ...CELL_STYLE, color: "#1a365d" }}>
                    মেয়াদ শেষে মোট সম্ভাব্য প্রাপ্তি (Maturity Total)
                  </td>
                  <td
                    style={{
                      ...CELL_STYLE,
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
                    ...CELL_STYLE,
                    textAlign: "left",
                  }}
                >
                  ৩-কিস্তি প্রাপ্য বিবরণ (Table-05 Payout Schedule)
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={CELL_STYLE}>
                  ১ম কিস্তি ({Math.round(result.term / 3)} বছর পর — ২৫%)
                </td>
                <td
                  style={{
                    ...CELL_STYLE,
                    textAlign: "right",
                    fontWeight: "600",
                    color: "#1a365d",
                  }}
                >
                  {formatBDT(result.sumAssured * 0.25, 0)}
                </td>
              </tr>
              <tr>
                <td style={CELL_STYLE}>
                  ২য় কিস্তি ({Math.round((result.term * 2) / 3)} বছর পর — ২৫%)
                </td>
                <td
                  style={{
                    ...CELL_STYLE,
                    textAlign: "right",
                    fontWeight: "600",
                    color: "#1a365d",
                  }}
                >
                  {formatBDT(result.sumAssured * 0.25, 0)}
                </td>
              </tr>
              <tr style={{ backgroundColor: "#f8fafc" }}>
                <td style={{ ...CELL_STYLE, fontWeight: "600" }}>
                  ৩য় কিস্তি ({result.term} বছর শেষে — ৫০% + বোনাস)
                </td>
                <td
                  style={{
                    ...CELL_STYLE,
                    textAlign: "right",
                    fontWeight: "700",
                    color: "#1a365d",
                  }}
                >
                  {formatBDT(result.sumAssured * 0.5 + result.estimatedBonus, 0)}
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
                    ...CELL_STYLE,
                    textAlign: "left",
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
                    <td style={CELL_STYLE}>
                      ১ম–৫ম কিস্তি (৪, ৬, ৮, ১০, ১২ বছর — প্রতিটি ১৫%)
                    </td>
                    <td
                      style={{
                        ...CELL_STYLE,
                        textAlign: "right",
                        fontWeight: "600",
                        color: "#1a365d",
                      }}
                    >
                      ৫ × {formatBDT(result.sumAssured * 0.15, 0)}
                    </td>
                  </tr>
                  <tr style={{ backgroundColor: "#f8fafc" }}>
                    <td style={{ ...CELL_STYLE, fontWeight: "600" }}>
                      সর্বশেষ (১৫ বছর শেষে — ২৫% + বোনাস)
                    </td>
                    <td
                      style={{
                        ...CELL_STYLE,
                        textAlign: "right",
                        fontWeight: "700",
                        color: "#1a365d",
                      }}
                    >
                      {formatBDT(
                        result.sumAssured * 0.25 + result.estimatedBonus,
                        0
                      )}
                    </td>
                  </tr>
                </>
              ) : (
                <tr>
                  <td colSpan={2} style={CELL_STYLE}>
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
                    ...CELL_STYLE,
                    textAlign: "left",
                  }}
                >
                  শিশু নিরাপত্তা: প্রিমিয়ামদাতার মৃত্যুতে বিশেষ সুবিধা
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={CELL_STYLE}>
                  বার্ষিক ভাতা (মেয়াদ পর্যন্ত, ১০০/হাজার)
                </td>
                <td
                  style={{
                    ...CELL_STYLE,
                    textAlign: "right",
                    fontWeight: "600",
                    color: "#1a365d",
                  }}
                >
                  {formatBDT((result.sumAssured / 1000) * 100, 0)} / বছর
                </td>
              </tr>
              <tr>
                <td style={CELL_STYLE}>মৃত্যুতে প্রিমিয়াম মওকুফ</td>
                <td
                  style={{
                    ...CELL_STYLE,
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
                    ...CELL_STYLE,
                    textAlign: "left",
                  }}
                >
                  শিক্ষা বীমা: মরণোত্তর বৃত্তি ও ক্রিটিক্যাল ইলনেস সুবিধা
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={CELL_STYLE}>
                  মৃত্যুতে তাৎক্ষণিক (৫০% + অর্জিত বোনাস)
                </td>
                <td
                  style={{
                    ...CELL_STYLE,
                    textAlign: "right",
                    fontWeight: "600",
                    color: "#1a365d",
                  }}
                >
                  {formatBDT(result.sumAssured * 0.5, 0)} + বোনাস
                </td>
              </tr>
              <tr>
                <td style={CELL_STYLE}>
                  ত্রৈমাসিক বৃত্তি (প্রাথমিক / মাধ্যমিক / উচ্চ মাধ্যমিক+)
                </td>
                <td
                  style={{
                    ...CELL_STYLE,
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
                <td style={CELL_STYLE}>
                  ৭টি মারাত্মক রোগে চিকিৎসা সুবিধা (৩০%)
                </td>
                <td
                  style={{
                    ...CELL_STYLE,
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
                    ...CELL_STYLE,
                    textAlign: "left",
                  }}
                >
                  গ্যারান্টিকৃত মাসিক পেনশন (বীমা অংক + সম্ভাব্য বোনাসসহ)
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={CELL_STYLE}>
                  ১০ বছর গ্যারান্টিকৃত (ফ্যাক্টর ৮৭.২৩)
                </td>
                <td
                  style={{
                    ...CELL_STYLE,
                    textAlign: "right",
                    fontWeight: "600",
                    color: "#1a365d",
                  }}
                >
                  {formatBDT(Math.round(result.maturityTotal / 87.23), 0)} / মাস
                </td>
              </tr>
              <tr>
                <td style={CELL_STYLE}>
                  ১৫ বছর গ্যারান্টিকৃত (ফ্যাক্টর ১১৩.১২)
                </td>
                <td
                  style={{
                    ...CELL_STYLE,
                    textAlign: "right",
                    fontWeight: "600",
                    color: "#1a365d",
                  }}
                >
                  {formatBDT(Math.round(result.maturityTotal / 113.12), 0)} / মাস
                </td>
              </tr>
              <tr>
                <td style={CELL_STYLE}>
                  ২০ বছর গ্যারান্টিকৃত (ফ্যাক্টর ১৩১.৫৮)
                </td>
                <td
                  style={{
                    ...CELL_STYLE,
                    textAlign: "right",
                    fontWeight: "600",
                    color: "#1a365d",
                  }}
                >
                  {formatBDT(Math.round(result.maturityTotal / 131.58), 0)} / মাস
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
            lineHeight: "1.6",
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
          <ul style={{ margin: 0, paddingLeft: "18px" }}>
            {benefits.map((b, i) => (
              <li key={i}>{b}</li>
            ))}
          </ul>
        </div>

        {/* Member Contact Details (Shown for All Logged-in Members & Admins) */}
        {agent && (agent.name || agent.mobile) && (
          <div
            style={{
              marginTop: "12px",
              border: "1px solid #cbd5e1",
              backgroundColor: "#f0f9ff",
              borderRadius: "6px",
              padding: "10px 14px",
              fontSize: "12.5px",
              lineHeight: "1.5",
              color: "#0f172a",
            }}
          >
            <div
              style={{
                fontWeight: "700",
                color: "#1a365d",
                marginBottom: "3px",
                fontSize: "13px",
              }}
            >
              বিস্তারিত জানতে যোগাযোগ করুন:
            </div>
            {agent.name && (
              <div style={{ fontWeight: "600", color: "#0f172a" }}>
                {agent.name}
              </div>
            )}
            {agent.designation?.trim() && (
              <div style={{ color: "#334155" }}>{agent.designation.trim()}</div>
            )}
            <div style={{ color: "#334155", fontWeight: "500" }}>
              Jiban Bima Corporation
            </div>
            {agent.mobile?.trim() && (
              <div style={{ fontWeight: "600", color: "#1a365d" }}>
                Mobile: {agent.mobile.trim()}
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div
          style={{
            marginTop: "12px",
            paddingTop: "8px",
            borderTop: "1px dashed #cbd5e1",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: "11px",
            color: "#64748b",
            lineHeight: "1.4",
          }}
        >
          <span>
            - জেবিসি অফিসিয়াল রেট চার্ট ও ১৭/০৯/২০২৬ তারিখের বোনাস আদেশ অনুসারে
            প্রস্তুত।
          </span>
          <span style={{ fontWeight: "600", color: "#1a365d" }}>
            Developed By A K KHAN
          </span>
        </div>
      </div>
    </div>
  );
}