export const tableOptions = [
  { value: "table_03", label: "Table-03 (মেয়াদী বীমা - লাভসহ)" },
  { value: "table_05", label: "Table-05 (প্রত্যাশিত মেয়াদী / ৩-কিস্তি বীমা)" },
  { value: "table_06", label: "Table-06 (বহু কিস্তি বীমা - লাভসহ)" },
  { value: "table_07", label: "Table-07 (ম্যারেজ এন্ডাওমেন্ট পলিসি)" },
  { value: "table_09", label: "Table-09 (শিশু নিরাপত্তা বীমা)" },
  { value: "table_13", label: "Table-13 (পেনশন বীমা)" },
  { value: "table_15", label: "Table-15 (শিক্ষা বীমা)" },
  { value: "table_60", label: "Table-60 (মেয়াদী পেনশন বীমা)" },
];

export const tableConfig = {
  table_03: {
    minAge: 20,
    maxAge: 55,
    minSA: 10000,
    hasRebate: true,
    allowMonthly: true,
    ageLabel: "গ্রাহকের বয়স (Age at Nearest Birthday)",
    saHelper: "মেয়াদপূর্তিকালীন সর্বোচ্চ বয়স ৭০ বছর (উন্নতমান) / ৬৫ বছর (অনুন্নতমান)",
  },
  table_05: {
    minAge: 20,
    maxAge: 50,
    minSA: 10000,
    hasRebate: true,
    allowMonthly: true,
    ageLabel: "গ্রাহকের বয়স (Age at Nearest Birthday)",
    saHelper: "সর্বোচ্চ বীমা অংক বীমাগ্রাহকের আর্থিক সামর্থ্য অনুযায়ী",
  },
  table_06: {
    minAge: 20,
    maxAge: 50,
    minSA: 60000,
    hasRebate: true,
    allowMonthly: false,
    ageLabel: "গ্রাহকের বয়স (Age at Nearest Birthday)",
    saHelper: "সর্বনিম্ন বীমা অংক ৬০,০০০ টাকা (মেয়াদপূর্তিকালীন বয়স সর্বোচ্চ ৬০ বছর)",
  },
  table_07: {
    minAge: 20,
    maxAge: 50,
    minSA: 10000,
    hasRebate: true,
    allowMonthly: true,
    ageLabel: "অভিভাবকের বয়স (Guardian's Age at Nearest Birthday)",
    saHelper: "সর্বনিম্ন বীমা অংক ১০,০০০ টাকা (মাঝামাঝি বয়সের রেট আনুপাতিক নিয়মে হিসাব করা হয়)",
  },
  table_09: {
    minAge: null,
    maxAge: null,
    minSA: 6000,
    hasRebate: true,
    allowMonthly: true,
    ageLabel: "",
    saHelper: "সর্বনিম্ন বীমা অংক ৬,০০০ টাকা (ডাক্তারী পরীক্ষা আবশ্যক)",
  },
  table_13: {
    minAge: 20,
    maxAge: 60,
    minSA: 10000,
    hasRebate: false,
    allowMonthly: false,
    ageLabel: "প্রবেশকালীন বয়স (Entry Age - Years)",
    saHelper: "",
  },
  table_15: {
    minAge: 20,
    maxAge: 60,
    minSA: 250000,
    hasRebate: false,
    allowMonthly: false,
    ageLabel: "পিতা-মাতা / অভিভাবকের বয়স (Entry Age - Years)",
    saHelper: "সর্বনিম্ন বীমা অংক ২,৫০,০০০ টাকা (মেয়াদপূর্তিকালীন সর্বোচ্চ বয়স ৭০ বছর)",
  },
  table_60: {
    minAge: 20,
    maxAge: 60,
    minSA: 50000,
    hasRebate: false,
    allowMonthly: false,
    ageLabel: "প্রবেশকালীন বয়স (Entry Age - Years)",
    saHelper: "সর্বনিম্ন বীমা অংক ৫০,০০০ টাকা (কোনো রিবেট প্রযোজ্য নয়)",
  },
};

export const childAgeOptions = [
  { value: "0–1", label: "০ থেকে ১ বছর (মেয়াদ ২৪ বছর)" },
  { value: "1–2", label: "১ থেকে ২ বছর (মেয়াদ ২৩ বছর)" },
  { value: "1–3", label: "১ থেকে ৩ বছর (মেয়াদ ২২ বছর)" },
  { value: "1–4", label: "১ থেকে ৪ বছর (মেয়াদ ২১ বছর)" },
  { value: "1–5", label: "১ থেকে ৫ বছর (মেয়াদ ২০ বছর)" },
  { value: "1–6", label: "১ থেকে ৬ বছর (মেয়াদ ১৯ বছর)" },
  { value: "1–7", label: "১ থেকে ৭ বছর (মেয়াদ ১৮ বছর)" },
  { value: "1–8", label: "১ থেকে ৮ বছর (মেয়াদ ১৭ বছর)" },
  { value: "2–9", label: "২ থেকে ৯ বছর (মেয়াদ ১৬ বছর)" },
  { value: "3–10", label: "৩ থেকে ১০ বছর (মেয়াদ ১৫ বছর)" },
  { value: "4–11", label: "৪ থেকে ১১ বছর (মেয়াদ ১৪ বছর)" },
  { value: "5–12", label: "৫ থেকে ১২ বছর (মেয়াদ ১৩ বছর)" },
  { value: "6–13", label: "৬ থেকে ১৩ বছর (মেয়াদ ১২ বছর)" },
  { value: "7–14", label: "৭ থেকে ১৪ বছর (মেয়াদ ১১ বছর)" },
  { value: "8–15", label: "৮ থেকে ১৫ বছর (মেয়াদ ১০ বছর)" },
  { value: "9–16", label: "৯ থেকে ১৬ বছর (মেয়াদ ৯ বছর)" },
  { value: "10–17", label: "১০ থেকে ১৭ বছর (মেয়াদ ৮ বছর)" },
];

export const modeLabels = {
  yearly: { bn: "বার্ষিক", unit: "/ বছর", perYear: 1 },
  half_yearly: { bn: "ষাণ্মাসিক", unit: "/ ৬ মাস", perYear: 2 },
  monthly: { bn: "মাসিক", unit: "/ মাস", perYear: 12 },
  single: { bn: "এককালীন (Single Premium)", unit: "(এককালীন)", perYear: 1 },
};

export const benefitsMap = {
  table_03: [
    "নির্দিষ্ট মেয়াদ শেষে অর্জিত বোনাসসহ সম্পূর্ণ মূল বীমা অংক প্রাপ্তি।",
    "মেয়াদপূর্তির আগে মৃত্যু হলে নমিনিকে অর্জিত বোনাসসহ সম্পূর্ণ বীমা অংক প্রদান।",
    "প্রবেশকালীন বয়স ২০–৫৫ বছর (উন্নতমান) ও মেয়াদপূর্তিকালীন সর্বোচ্চ বয়স ৭০ বছর।",
    "আয়কর রেয়াত পাওয়া যায়।",
    "ঋণ ও সমর্পণ মূল্যের সুবিধা।",
  ],
  table_05: [
    "মেয়াদকালে ৩ কিস্তিতে বীমাকৃত অর্থ প্রদান: ১/৩ মেয়াদে ২৫%, ২/৩ মেয়াদে ২৫% এবং মেয়াদ শেষে বাকি ৫০% + অর্জিত বোনাস।",
    "১ম বা ২য় কিস্তি গ্রহণ করার পরেও মেয়াদকালে মৃত্যু হলে সম্পূর্ণ মূল বীমা অংক + অর্জিত বোনাস প্রদান।",
    "সহযোগী বীমা হিসেবে সর্বোচ্চ ১০ লক্ষ টাকা স্বাস্থ্য বীমা ও ৫ লক্ষ টাকা মারাত্মক রোগের সুবিধা।",
    "২ বছর প্রিমিয়াম জমা দেওয়ার পর ঋণ ও সমর্পণ মূল্য সুবিধা; মরণোত্তর দাবীর টাকা আয়করমুক্ত।",
  ],
  table_06: [
    "প্রথম ৪ বছর পর ১ম কিস্তি এবং এরপর প্রতি ২ বছর পরপর কিস্তি ও মেয়াদ শেষে অবশিষ্ট অংশ বোনাসসহ প্রদান।",
    "একাধিক কিস্তি গ্রহণ করা সত্ত্বেও মেয়াদপূর্তির পূর্বে মৃত্যু হলে সম্পূর্ণ বীমা অংক + বোনাস নমিনিকে প্রদান।",
    "সর্বনিম্ন বীমা অংক ৬০,০০০ টাকা; প্রিমিয়াম পরিশোধ পদ্ধতি শুধুমাত্র বার্ষিক ও ষাণ্মাসিক।",
    "২ বছর চালু থাকার পর ঋণ ও সমর্পণ মূল্য; সর্বোচ্চ ১০ লক্ষ টাকা স্বাস্থ্য বীমা ও ৫ লক্ষ টাকা মারাত্মক রোগের সুবিধা।",
  ],
  table_07: [
    "সন্তানের বিবাহ, উচ্চ শিক্ষা বা বিশেষ ভবিষ্যৎ ব্যয় নির্বাহের জন্য ৫ থেকে ২০ বছর মেয়াদী পরিকল্পনা।",
    "মেয়াদপূর্তির আগে অভিভাবকের অকাল মৃত্যুতে সকল ভবিষ্যৎ প্রিমিয়াম মওকুফ এবং মেয়াদান্তে পূর্ণ বোনাসসহ সম্পূর্ণ বীমা অংক প্রদান।",
    "মেয়াদকালে সন্তানের মৃত্যু হলে ১ম বছরের প্রিমিয়াম বাদে জমাকৃত সকল প্রিমিয়াম বোনাসসহ ফেরত (অথবা অন্য সন্তানের নামে চালু রাখা যাবে)।",
    "সমর্পণ মূল্য ও ঋণ সুবিধা প্রযোজ্য (কোনো অতিরিক্ত সুবিধার বীমা গ্রহণ করা যায় না)।",
  ],
  table_09: [
    "প্রিমিয়ামদাতার অকাল মৃত্যুতে সকল প্রিমিয়াম মওকুফ, প্রতি ১,০০০ টাকায় বার্ষিক ১০০ টাকা হারে মেয়াদ পর্যন্ত ভাতা এবং মেয়াদান্তে বোনাসসহ সম্পূর্ণ বীমা অংক।",
    "শিশুর মেয়াদপূর্তিকালীন বয়স ১৮–২৫ বছর; সর্বনিম্ন বীমা অংক ৬,০০০ টাকা (শিশু ও পিতামাতার ডাক্তারী রিপোর্ট আবশ্যক)।",
    "মেয়াদকালে শিশুর মৃত্যু হলে বয়স অনুযায়ী ১০% (১ বছর) থেকে ৯০% (৯ বছর) এবং ১০ বছর বা তদূর্ধ্বে ১০০% বীমা অংক + বোনাস প্রদান।",
  ],
  table_13: [
    "মেয়াদপূর্তিতে অবসর জীবনের জন্য আজীবন মাসিক পেনশন।",
    "মেয়াদপূর্তিতে ৫০% অথবা ১০০% কম্যুটেশন (এককালীন সমর্পণ) মূল্য নেওয়ার সুবিধা।",
    "পেনশন শুরুর ১০ বছরের মধ্যে মৃত্যু হলে অবশিষ্ট সময়ের জন্য নমিনি পেনশন পাবেন।",
    "মেয়াদকালীন মৃত্যুতে নমিনি বার্ষিক পেনশনের ১৫ গুণ (৫× এককালীন + ১০ বছর পেনশন) পাবেন।",
    "প্রদত্ত প্রিমিয়ামের উপর আয়কর রেয়াত এবং মরণোত্তর দাবীর টাকা আয়করমুক্ত।",
  ],
  table_15: [
    "মেয়াদপূর্তির পূর্বে মৃত্যুতে অবিলম্বে বীমা অংকের ৫০% + বোনাস এবং বাকি ৫০% সন্তানের জন্য ত্রৈমাসিক শিক্ষাবৃত্তি হিসেবে প্রদেয়।",
    "৭টি মারাত্মক রোগে (Heart Attack, Stroke, Cancer, Kidney Failure, Multiple Sclerosis, Coronary Artery Surgery, Paralysis) বীমা অংকের ৩০% চিকিৎসা সুবিধা (মেয়াদে ১ বার)।",
    "সর্বনিম্ন বীমা অংক ২,৫০,০০০ টাকা; ৫ বছর মেয়াদে এককালীন (Single Premium) এবং ৬–১৫ বছরে বার্ষিক/ষাণ্মাসিক প্রিমিয়াম।",
    "আবশ্যিক নমিনি: সন্তান। প্রিমিয়ামে আয়কর রেয়াত প্রযোজ্য; তবে দেয় পদ্ধতি বা বড় অংকের উপর কোনো রিবেট নেই।",
  ],
  table_60: [
    "মেয়াদ শেষে (ক) বোনাসসহ ১০০% এককালীন উত্তোলন, (খ) ৫০% এককালীন + বাকি ৫০%-এ মাসিক পেনশন, অথবা (গ) ১০০% হারে ১০/১৫/২০ বছর গ্যারান্টিকৃত মাসিক পেনশন।",
    "পেনশন শুরুর আগে মৃত্যু হলে নমিনি বোনাসসহ পূর্ণ বীমা অংক পাবেন; পেনশন শুরুর পর মৃত্যু হলে নমিনি অবশিষ্ট গ্যারান্টিকৃত সময়ের পেনশন পাবেন।",
    "সর্বনিম্ন বীমা অংক ৫০,০০০ টাকা; প্রিমিয়াম বার্ষিক ও ষাণ্মাসিক (কোনো রিবেট প্রযোজ্য নয়)।",
    "২ বছর প্রিমিয়াম জমা দেওয়ার পর পরিশোধিত মূল্য ও ঋণ সুবিধা; অতিরিক্ত সুবিধা হিসেবে DIAB গ্রহণ করা যাবে।",
  ],
};

const TABLE_09_BOUNDS = {
  "0–1": { min: 20, max: 40, term: 24 },
  "1–2": { min: 20, max: 40, term: 23 },
  "1–3": { min: 20, max: 40, term: 22 },
  "1–4": { min: 20, max: 40, term: 21 },
  "1–5": { min: 20, max: 40, term: 20 },
  "1–6": { min: 20, max: 45, term: 19 },
  "1–7": { min: 20, max: 45, term: 18 },
  "1–8": { min: 20, max: 45, term: 17 },
  "2–9": { min: 20, max: 45, term: 16 },
  "3–10": { min: 20, max: 50, term: 15 },
  "4–11": { min: 20, max: 50, term: 14 },
  "5–12": { min: 20, max: 50, term: 13 },
  "6–13": { min: 20, max: 50, term: 12 },
  "7–14": { min: 20, max: 50, term: 11 },
  "8–15": { min: 20, max: 50, term: 10 },
  "9–16": { min: 20, max: 50, term: 9 },
  "10–17": { min: 20, max: 50, term: 8 },
};

export function formatBDT(amount, decimals = 0) {
  return (
    "৳ " +
    Number(amount || 0).toLocaleString("en-IN", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })
  );
}

export function getTable09ParentBounds(childAge) {
  return TABLE_09_BOUNDS[childAge] || { min: 20, max: 40, term: 24 };
}

export function getAvailableTerms(tableType, age) {
  const ageNum = parseInt(age, 10);
  if (Number.isNaN(ageNum)) return [];

  if (tableType === "table_03") {
    if (ageNum < 20 || ageNum > 55) return [];
    if (ageNum === 55) return [10, 11, 12, 13, 14, 15];
    const maxTerm = Math.min(24, 64 - ageNum);
    const terms = [];
    for (let t = 10; t <= maxTerm; t += 1) terms.push(t);
    return terms;
  }

  if (tableType === "table_05") {
    if (ageNum < 20 || ageNum > 50) return [];
    return [12, 15, 18, 21, 24, 30].filter((t) => ageNum + t <= 70);
  }

  if (tableType === "table_06") {
    if (ageNum < 20 || ageNum > 50) return [];
    return [10, 15, 20];
  }

  if (tableType === "table_07") {
    if (ageNum < 20 || ageNum > 50) return [];
    const maxTerm = ageNum <= 40 ? 20 : ageNum <= 45 ? 19 : 14;
    const terms = [];
    for (let t = 5; t <= maxTerm; t += 1) terms.push(t);
    return terms;
  }

  if (tableType === "table_15") {
    if (ageNum < 20 || ageNum > 60) return [];
    return [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].filter(
      (t) => ageNum + t <= 70
    );
  }

  return [];
}

export function getAvailablePensionAges(tableType, entryAge) {
  if (tableType !== "table_13" && tableType !== "table_60") return [];
  const ageNum = parseInt(entryAge, 10);
  if (Number.isNaN(ageNum) || ageNum < 20 || ageNum > 60) return [];

  return [55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65].filter(
    (pAge) => pAge - ageNum >= 5
  );
}