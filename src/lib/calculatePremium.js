import { insuranceData, tableConfig, modeLabels } from "@/data/insuranceRates";

export function formatBDT(amount, decimals = 0) {
  return (
    "৳ " +
    Number(amount || 0).toLocaleString("en-IN", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })
  );
}

// Interim Bonus Rate per Tk. 1,000 SA per year (JBC Order dated 17/09/2026)
export function getBonusRate(term) {
  if (term <= 10) return 20;
  if (term <= 15) return 32;
  return 52;
}

// Female + Uneducated extra charge (+5 on rate), except Pension (Table-12, Table-13)
export function getFemaleUneducatedExtra(tableType, gender, educated) {
  if (tableType === "table_12" || tableType === "table_13") return 0;
  if (gender === "female" && educated === "no") return 5;
  return 0;
}

// Proportional (linear) interpolation for Table-07 (anchor ages: 25, 30, 35, 40, 45, 50)
export function getInterpolatedTable07Rate(age, term) {
  const rates = insuranceData.table_07.rates;
  if (age < 20 || age > 50) return null;
  if (age <= 25) return rates["25"][String(term)] ?? null;
  if (age % 5 === 0) return rates[String(age)]?.[String(term)] ?? null;

  const low = Math.floor(age / 5) * 5;
  const high = low + 5;
  const diff = age - low;
  const rLow = rates[String(low)]?.[String(term)];
  const rHigh = rates[String(high)]?.[String(term)];
  if (rLow === undefined || rHigh === undefined) return null;
  return rLow + ((rHigh - rLow) / 5) * diff;
}

export function getAvailableTerms(tableType, age) {
  if (tableType === "table_09" || tableType === "table_13" || tableType === "table_60") {
    return [];
  }
  const ageNum = parseInt(age, 10);
  if (isNaN(ageNum)) return [];

  if (tableType === "table_07") {
    const rates = insuranceData.table_07.rates;
    if (ageNum < 20 || ageNum > 50) return [];
    if (ageNum <= 25) return Object.keys(rates["25"]).map(Number).sort((a, b) => a - b);
    if (ageNum % 5 === 0) return Object.keys(rates[String(ageNum)] || {}).map(Number).sort((a, b) => a - b);
    const low = Math.floor(ageNum / 5) * 5;
    const high = low + 5;
    const highTerms = Object.keys(rates[String(high)] || {}).map(Number);
    const lowMap = rates[String(low)] || {};
    return highTerms.filter((t) => lowMap[String(t)] !== undefined).sort((a, b) => a - b);
  }

  const currentRates = insuranceData[tableType]?.rates;
  if (!currentRates || !currentRates[String(ageNum)]) return [];
  return Object.keys(currentRates[String(ageNum)]).map(Number).sort((a, b) => a - b);
}

export function getAvailablePensionAges(tableType, entryAge) {
  const ageNum = parseInt(entryAge, 10);
  const ratesForAge = insuranceData[tableType]?.rates?.[String(ageNum)];
  if (!ratesForAge) return [];
  return Object.keys(ratesForAge).map(Number).sort((a, b) => a - b);
}

export function getTable09ParentBounds(childAge) {
  const row = insuranceData.table_09.rates[childAge];
  if (!row) return { min: 20, max: 40, term: 24 };
  const anchors = Object.keys(row)
    .filter((k) => k.startsWith("parent_age_"))
    .map((k) => parseInt(k.replace("parent_age_", ""), 10))
    .sort((a, b) => a - b);
  return { min: anchors[0], max: anchors[anchors.length - 1], term: row.term };
}

export function getInterpolatedTable09Rate(childAge, parentAge) {
  const row = insuranceData.table_09.rates[childAge];
  if (!row) return null;
  const { min, max } = getTable09ParentBounds(childAge);
  if (parentAge < min || parentAge > max) return null;
  if (parentAge % 5 === 0) return row[`parent_age_${parentAge}`] ?? null;

  const low = Math.floor(parentAge / 5) * 5;
  const high = low + 5;
  const diff = parentAge - low;
  const rLow = row[`parent_age_${low}`];
  const rHigh = row[`parent_age_${high}`];
  if (rLow === undefined || rHigh === undefined) return null;
  return rLow + ((rHigh - rLow) / 5) * diff;
}

export function computeCalculation({
  tableType,
  age,
  childAge,
  parentAge,
  pensionAge,
  term,
  sumAssured,
  pensionAmount,
  pensionInputBasis,
  gender,
  educated,
  mode,
}) {
  const cfg = tableConfig[tableType];
  const modeMeta = modeLabels[mode] || modeLabels.yearly;

  // --- TABLE-13 (JBC PENSION) ---
  if (tableType === "table_13") {
    const entryAge = parseInt(age, 10);
    const pAge = parseInt(pensionAge, 10);
    const rawAmount = parseFloat(pensionAmount);
    const ageRates = insuranceData.table_13.rates[String(entryAge)];

    if (!ageRates || !ageRates[String(pAge)]) {
      return { error: "সঠিক প্রবেশকালীন বয়স (২০–৬০) এবং পেনশন শুরুর বয়স (৫৫–৬৫, সর্বনিম্ন ৫ বছর মেয়াদ) নির্বাচন করুন।" };
    }
    if (isNaN(rawAmount) || rawAmount <= 0) {
      return { error: "সঠিক পেনশনের পরিমাণ লিখুন।" };
    }

    const annualPension = pensionInputBasis === "monthly" ? rawAmount * 12 : rawAmount;
    const monthlyPension = annualPension / 12;

    if (annualPension < 10000) {
      return { error: "সর্বনিম্ন বার্ষিক পেনশন ১০,০০০ টাকা হতে হবে (মাসিক ন্যূনতম ৮৩৪ টাকা)।" };
    }

    const baseRate = ageRates[String(pAge)];
    const yearlyPremium = (annualPension / 1000) * baseRate;
    const finalPremium = mode === "half_yearly" ? yearlyPremium / 2 : yearlyPremium;

    return {
      error: null,
      isPension13: true,
      modePremiumLabel: `আপনার ${modeMeta.bn} প্রিমিয়াম (${mode === "yearly" ? "Yearly" : "Half-Yearly"})`,
      premiumFormatted: `${formatBDT(finalPremium, 2)} ${modeMeta.unit}`,
      monthlyPension,
      annualPension,
      deathLumpSum: annualPension * 5,
      deathTenYrPension: annualPension * 10,
      deathTotal: annualPension * 15,
    };
  }

  // --- SUM-ASSURED TABLES (03, 05, 06, 07, 09, 15, 60) ---
  const sa = parseFloat(sumAssured);
  if (isNaN(sa) || sa <= 0) {
    return { error: "সঠিক বীমা অংক (Sum Assured) লিখুন।" };
  }
  if (sa < cfg.minSA) {
    return { error: `এই পলিসির জন্য সর্বনিম্ন বীমা অংক ${formatBDT(cfg.minSA, 0)} হতে হবে।` };
  }

  let baseRate = null;
  let resolvedTerm = parseInt(term, 10);

  if (tableType === "table_09") {
    const parentAgeNum = parseInt(parentAge, 10);
    const bounds = getTable09ParentBounds(childAge);
    resolvedTerm = bounds.term;
    baseRate = getInterpolatedTable09Rate(childAge, parentAgeNum);
    if (baseRate === null) {
      return { error: `এই শিশুর বয়সের জন্য পিতামাতার বয়স ${bounds.min} থেকে ${bounds.max} বছরের মধ্যে হতে হবে।` };
    }
  } else if (tableType === "table_60") {
    const entryAge = parseInt(age, 10);
    const pAge = parseInt(pensionAge, 10);
    const ageRow = insuranceData.table_60.rates[String(entryAge)];
    if (!ageRow || !ageRow[String(pAge)]) {
      return { error: "সঠিক প্রবেশকালীন বয়স (২০–৬০) এবং পেনশন শুরুর বয়স (৫৫–৬৫, সর্বনিম্ন ৫ বছর মেয়াদ) নির্বাচন করুন।" };
    }
    baseRate = ageRow[String(pAge)];
    resolvedTerm = pAge - entryAge;
  } else if (tableType === "table_07") {
    const ageNum = parseInt(age, 10);
    baseRate = getInterpolatedTable07Rate(ageNum, resolvedTerm);
    if (baseRate === null) {
      return { error: "ম্যারেজ এন্ডাওমেন্ট পলিসির জন্য অভিভাবকের বয়স ২০ থেকে ৫০ বছরের মধ্যে হতে হবে।" };
    }
  } else {
    const ageNum = parseInt(age, 10);
    const ageRow = insuranceData[tableType]?.rates?.[String(ageNum)];
    if (!ageRow) {
      return { error: `এই পলিসির জন্য বয়স অবশ্যই ${cfg.minAge} থেকে ${cfg.maxAge} বছরের মধ্যে হতে হবে।` };
    }
    baseRate = ageRow[String(resolvedTerm)];
  }

  if (baseRate === null || baseRate === undefined) {
    return { error: "দুঃখিত, এই বয়স ও মেয়াদের জন্য চার্টে কোনো রেট পাওয়া যায়নি।" };
  }

  const isSinglePremium = tableType === "table_15" && resolvedTerm === 5;
  let rebate = 0;
  if (cfg.hasRebate && !isSinglePremium) {
    if (mode === "yearly") rebate = 4;
    else if (mode === "half_yearly") rebate = 3.5;
  }

  const femaleExtra = getFemaleUneducatedExtra(tableType, gender, educated);
  const effectiveRate = Math.max(0, baseRate - rebate + femaleExtra);
  const annualEquivalent = (sa / 1000) * effectiveRate;
  const finalPremium = isSinglePremium ? annualEquivalent : annualEquivalent / modeMeta.perYear;

  const bonusRate = getBonusRate(resolvedTerm);
  const estimatedBonus = (sa / 1000) * bonusRate * resolvedTerm;
  const maturityTotal = sa + estimatedBonus;

  return {
    error: null,
    isPension13: false,
    term: resolvedTerm,
    sumAssured: sa,
    bonusRate,
    estimatedBonus,
    maturityTotal,
    modePremiumLabel: isSinglePremium
      ? "আপনার এককালীন প্রিমিয়াম (Single Premium)"
      : `আপনার ${modeMeta.bn} প্রিমিয়াম`,
    premiumFormatted: `${formatBDT(finalPremium, 2)} ${modeMeta.unit}`,
  };
}