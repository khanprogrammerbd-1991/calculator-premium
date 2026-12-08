/**
 * Calculates JBC insurance age (Nearest Birthday rule) from a Date of Birth.
 * Accepts "YYYY-MM-DD" (HTML date input) or "DD/MM/YYYY" (e.g., "15/7/1994").
 */
export function calculateJbcAge(dobInput, referenceDate = new Date()) {
  if (!dobInput || typeof dobInput !== "string") {
    return { age: null, exactText: "", error: "" };
  }

  let year, month, day;
  const trimmed = dobInput.trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    [year, month, day] = trimmed.split("-").map(Number);
  } else if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(trimmed)) {
    [day, month, year] = trimmed.split("/").map(Number);
  } else {
    return { age: null, exactText: "", error: "সঠিক জন্মতারিখ দিন (DD/MM/YYYY)।" };
  }

  const birthDate = new Date(year, month - 1, day);
  if (
    Number.isNaN(birthDate.getTime()) ||
    birthDate.getFullYear() !== year ||
    birthDate.getMonth() !== month - 1 ||
    birthDate.getDate() !== day
  ) {
    return { age: null, exactText: "", error: "অবৈধ তারিখ (Invalid Date)।" };
  }

  if (birthDate > referenceDate) {
    return {
      age: null,
      exactText: "",
      error: "জন্মতারিখ আজকের তারিখের পরে হতে পারবে না।",
    };
  }

  let years = referenceDate.getFullYear() - year;
  let months = referenceDate.getMonth() - (month - 1);
  let days = referenceDate.getDate() - day;

  if (days < 0) {
    months -= 1;
    const prevMonthDays = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      0
    ).getDate();
    days += prevMonthDays;
  }

  if (months < 0) {
    years -= 1;
    months += 12;
  }

  // JBC Nearest Birthday Rule: +1 year if 6 months or more past last birthday
  const jbcAge = months >= 6 ? years + 1 : years;

  return {
    age: jbcAge,
    exactText: `${years} বছর ${months} মাস ${days} দিন`,
    error: "",
  };
}

export function formatDisplayDate(dobInput) {
  if (!dobInput) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(dobInput)) {
    const [y, m, d] = dobInput.split("-");
    return `${d}/${m}/${y}`;
  }
  return dobInput;
}