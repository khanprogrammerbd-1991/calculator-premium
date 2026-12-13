export const PLAN_POLICYHOLDER_LIMITS = {
  pro: 30,
  premium: Infinity,
};

const MODE_MONTH_STEPS = {
  yearly: 12,
  half_yearly: 6,
  monthly: 1,
};

function addMonthsClamped(utcDate, monthsToAdd) {
  const year = utcDate.getUTCFullYear();
  const month = utcDate.getUTCMonth() + monthsToAdd;
  const day = utcDate.getUTCDate();

  const targetYear = year + Math.floor(month / 12);
  const targetMonth = ((month % 12) + 12) % 12;
  const maxDayInMonth = new Date(
    Date.UTC(targetYear, targetMonth + 1, 0)
  ).getUTCDate();

  return new Date(
    Date.UTC(targetYear, targetMonth, Math.min(day, maxDayInMonth))
  );
}

export function formatIsoDateUTC(dateObj) {
  const y = dateObj.getUTCFullYear();
  const m = String(dateObj.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function deriveInitialNextDueDate(commencementDate, paymentMode) {
  if (paymentMode === "single") return "";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(
    String(commencementDate || "").trim()
  );
  if (!match) return "";

  const stepMonths = MODE_MONTH_STEPS[paymentMode] || 12;
  let candidate = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  );

  const now = new Date();
  const todayUtc = new Date(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  );
  const msPerDay = 86_400_000;

  let guard = 0;
  while (
    Math.round((candidate.getTime() - todayUtc.getTime()) / msPerDay) < -30 &&
    guard < 600
  ) {
    candidate = addMonthsClamped(candidate, stepMonths);
    guard += 1;
  }

  return formatIsoDateUTC(candidate);
}

export function computeDueInfo(doc) {
  const paymentMode = doc.paymentMode || "yearly";
  if (paymentMode === "single") {
    return { nextDueDate: null, daysUntilDue: null, status: "single" };
  }

  const targetIso =
    doc.nextDueDate ||
    deriveInitialNextDueDate(doc.commencementDate, paymentMode);

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(targetIso || "").trim());
  if (!match) {
    return { nextDueDate: null, daysUntilDue: null, status: "none" };
  }

  const candidate = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  );
  const now = new Date();
  const todayUtc = new Date(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  );
  const daysUntilDue = Math.round(
    (candidate.getTime() - todayUtc.getTime()) / 86_400_000
  );

  let status = "upcoming";
  if (daysUntilDue < 0) status = "overdue";
  else if (daysUntilDue <= 15) status = "due_soon";

  return {
    nextDueDate: formatIsoDateUTC(candidate),
    daysUntilDue,
    status,
  };
}

export function advanceDueDateByOneCycle(doc) {
  const paymentMode = doc.paymentMode || "yearly";
  if (paymentMode === "single") return "";

  const currentIso =
    doc.nextDueDate ||
    deriveInitialNextDueDate(doc.commencementDate, paymentMode);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(
    String(currentIso || "").trim()
  );
  if (!match) return "";

  const stepMonths = MODE_MONTH_STEPS[paymentMode] || 12;
  const base = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  );
  return formatIsoDateUTC(addMonthsClamped(base, stepMonths));
}