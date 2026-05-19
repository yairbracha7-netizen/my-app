// ==================================================================
// לוגיקת חישובים - מע״מ, מס הכנסה, ביטוח לאומי, תאריכים
// (הועתק והותאם מהגרסה המקורית של האפליקציה)
// ==================================================================

export const VAT_RATE = 0.18; // מע״מ בישראל נכון ל-2025

export const HEBREW_MONTHS = [
  'ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני',
  'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר',
];

// ==== מדרגות מס הכנסה לעצמאי בישראל 2025 (שנתי, ש״ח) ====
export const INCOME_TAX_BRACKETS = [
  { limit: 84120, rate: 0.10 },
  { limit: 120720, rate: 0.14 },
  { limit: 193800, rate: 0.20 },
  { limit: 269280, rate: 0.31 },
  { limit: 560280, rate: 0.35 },
  { limit: 721560, rate: 0.47 },
  { limit: Infinity, rate: 0.50 },
];

// ==== ביטוח לאומי + מס בריאות לעצמאי 2025 ====
export const BITUACH_LEUMI = {
  lowerLimit: 90264,
  upperLimit: 608340,
  lowerRate: 0.0597,
  upperRate: 0.1783,
};

// ===== תאריכים וחודשים =====
export function getCurrentMonth() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}

export function getTodayLabel() {
  const d = new Date();
  return HEBREW_MONTHS[d.getMonth()] + ' ' + d.getDate();
}

export function getJobMonth(job) {
  if (job && job.month) return job.month;
  const d = new Date((job && job.createdAt) || Date.now());
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}

export function formatMonthLabel(monthKey, short) {
  if (monthKey === 'all') return 'כל החודשים';
  const parts = monthKey.split('-');
  const year = parts[0];
  const month = Number(parts[1]);
  const m = HEBREW_MONTHS[month - 1] || '';
  if (short) return m + ' ' + year.slice(2);
  return m + ' ' + year;
}

export function formatMonthPillLabel(monthKey) {
  if (monthKey === 'all') return 'הכל';
  if (monthKey === getCurrentMonth()) return getTodayLabel();
  return formatMonthLabel(monthKey, true);
}

export function getAvailableMonths(jobs) {
  const months = new Set();
  months.add(getCurrentMonth());
  (jobs || []).forEach((j) => months.add(getJobMonth(j)));
  return Array.from(months).sort().reverse();
}

export function getMonthOptionsForJob(jobs) {
  const months = new Set();
  const now = new Date();
  for (let i = 12; i >= -3; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.add(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'));
  }
  (jobs || []).forEach((j) => months.add(getJobMonth(j)));
  return Array.from(months).sort().reverse();
}

// ===== עזרי תצוגה =====
export function formatCurrency(n) {
  n = Number(n) || 0;
  return '₪' + n.toLocaleString('he-IL', { maximumFractionDigits: 0 });
}

export function formatDateShort(iso) {
  if (!iso) return '';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return parseInt(parts[2], 10) + '/' + parseInt(parts[1], 10) + '/' + parts[0].slice(2);
}

export function formatDateLong(iso) {
  if (!iso) return '';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const day = parseInt(parts[2], 10);
  const monthName = HEBREW_MONTHS[parseInt(parts[1], 10) - 1] || '';
  return day + ' ב' + monthName + ' ' + parts[0];
}

export function formatDateRange(start, end) {
  if (start && end) return formatDateShort(start) + ' ← ' + formatDateShort(end);
  if (start) return 'התחיל: ' + formatDateShort(start);
  if (end) return 'הסתיים: ' + formatDateShort(end);
  return '';
}

export function calcDaysBetween(start, end) {
  if (!start || !end) return 0;
  const s = new Date(start);
  const e = new Date(end);
  const diff = Math.round((e - s) / (1000 * 60 * 60 * 24));
  return Math.max(0, diff + 1);
}

export function parseDate(iso) {
  if (!iso) return { day: '', month: '', year: '' };
  const parts = iso.split('-');
  return {
    year: parts[0] || '',
    month: parts[1] ? String(parseInt(parts[1], 10)) : '',
    day: parts[2] ? String(parseInt(parts[2], 10)) : '',
  };
}

export function buildDate(parts) {
  if (!parts || !parts.year || !parts.month || !parts.day) return null;
  const y = parts.year;
  const m = String(parts.month).padStart(2, '0');
  const d = String(parts.day).padStart(2, '0');
  return y + '-' + m + '-' + d;
}

export function getJobDateParts(job, dateType) {
  const partsKey = dateType + 'DateParts';
  const dateKey = dateType + 'Date';
  if (job[partsKey] && typeof job[partsKey] === 'object') return job[partsKey];
  if (job[dateKey]) return parseDate(job[dateKey]);
  return { day: '', month: '', year: '' };
}

export function getYearOptions() {
  const now = new Date().getFullYear();
  const years = [];
  for (let y = now - 3; y <= now + 2; y++) years.push(y);
  return years;
}

// ===== חישובי עבודה =====
export function getExpenseAmount(exp) {
  if (!exp) return 0;
  if (exp.type === 'per-meter') {
    return (Number(exp.pricePerMeter) || 0) * (Number(exp.meters) || 0);
  }
  return Number(exp.amount) || 0;
}

export function calcJob(job) {
  // המשתמש מקליד סכום BASE (ללא מע״מ) - המערכת מוסיפה 18% לתצוגה
  const baseIncome = Number(job.income) || 0;
  const baseExpenses = (job.expenses || []).reduce((s, e) => s + getExpenseAmount(e), 0);

  let income, expenses, vatAmount, vatOnExpenses, incomeExVat, netProfit, netPercent, profit, percent;

  if (job.noVat) {
    income = baseIncome;
    expenses = baseExpenses;
    vatAmount = 0;
    vatOnExpenses = 0;
    incomeExVat = baseIncome;
    profit = baseIncome - baseExpenses;
    percent = baseIncome > 0 ? (profit / baseIncome) * 100 : 0;
    netProfit = profit;
    netPercent = percent;
  } else {
    income = baseIncome * (1 + VAT_RATE);
    expenses = baseExpenses * (1 + VAT_RATE);
    vatAmount = baseIncome * VAT_RATE;
    vatOnExpenses = baseExpenses * VAT_RATE;
    incomeExVat = baseIncome;
    profit = income - expenses;
    percent = income > 0 ? (profit / income) * 100 : 0;
    netProfit = baseIncome - baseExpenses;
    netPercent = income > 0 ? (netProfit / income) * 100 : 0;
  }

  return {
    income, expenses, profit, percent,
    vatAmount, vatOnExpenses, incomeExVat,
    netProfit, netPercent,
    noVat: !!job.noVat,
    baseIncome, baseExpenses,
  };
}

export function profitClass(percent, hasIncome) {
  if (!hasIncome) return 'profit-none';
  if (percent >= 40) return 'profit-high';
  if (percent >= 20) return 'profit-medium';
  return 'profit-low';
}

export function meterColor(percent, hasIncome) {
  if (!hasIncome) return '';
  if (percent >= 40) return 'green';
  if (percent >= 20) return 'orange';
  return 'red';
}

// ===== חישובי מס =====
export function calcIncomeTaxAnnual(annualNetIncome) {
  if (annualNetIncome <= 0) return 0;
  let tax = 0;
  let prev = 0;
  for (const b of INCOME_TAX_BRACKETS) {
    if (annualNetIncome <= prev) break;
    const taxable = Math.min(annualNetIncome, b.limit) - prev;
    tax += taxable * b.rate;
    prev = b.limit;
  }
  return tax;
}

export function calcBituachLeumiAnnual(annualGross) {
  if (annualGross <= 0) return 0;
  let total = 0;
  const lower = Math.min(annualGross, BITUACH_LEUMI.lowerLimit);
  total += lower * BITUACH_LEUMI.lowerRate;
  if (annualGross > BITUACH_LEUMI.lowerLimit) {
    const upper = Math.min(annualGross, BITUACH_LEUMI.upperLimit) - BITUACH_LEUMI.lowerLimit;
    total += upper * BITUACH_LEUMI.upperRate;
  }
  return total;
}

export function calcMonthlyTaxes(monthlyGross) {
  const annualGross = monthlyGross * 12;
  const annualIncomeTax = calcIncomeTaxAnnual(annualGross);
  const annualBL = calcBituachLeumiAnnual(annualGross);
  return {
    incomeTax: annualIncomeTax / 12,
    bituachLeumi: annualBL / 12,
    total: (annualIncomeTax + annualBL) / 12,
  };
}

export function calcPeriodTaxes(grossIncome, isFullYear) {
  if (isFullYear) {
    const incomeTax = calcIncomeTaxAnnual(grossIncome);
    const bl = calcBituachLeumiAnnual(grossIncome);
    return { incomeTax, bituachLeumi: bl, total: incomeTax + bl };
  }
  return calcMonthlyTaxes(grossIncome);
}

export function getFilteredJobs(jobs, selectedMonth) {
  if (selectedMonth === 'all') return jobs;
  return jobs.filter((j) => getJobMonth(j) === selectedMonth);
}
