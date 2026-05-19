'use client';

import { useState, useEffect } from 'react';
import {
  calcJob,
  getExpenseAmount,
  formatCurrency,
  formatMonthLabel,
  formatDateLong,
  formatDateRange,
  getMonthOptionsForJob,
  getJobMonth,
  getJobDateParts,
  buildDate,
  calcDaysBetween,
  getYearOptions,
  HEBREW_MONTHS,
  VAT_RATE,
  meterColor,
} from '@/lib/calc';
import { Collapsible, Modal } from './ui';

// ===== פריט הוצאה בודד (עם state מקומי, שמירה ב-blur) =====
function ExpenseItem({ expense, jobNoVat, onPatch, onDelete }) {
  const isPerMeter = expense.type === 'per-meter';
  const [name, setName] = useState(expense.name);
  const [amount, setAmount] = useState(expense.amount || '');
  const [pricePerMeter, setPricePerMeter] = useState(expense.pricePerMeter || '');
  const [meters, setMeters] = useState(expense.meters || '');

  useEffect(() => {
    setName(expense.name);
    setAmount(expense.amount || '');
    setPricePerMeter(expense.pricePerMeter || '');
    setMeters(expense.meters || '');
  }, [expense.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const liveTotal = isPerMeter
    ? (Number(pricePerMeter) || 0) * (Number(meters) || 0)
    : Number(amount) || 0;
  const totalWithVat = jobNoVat ? liveTotal : liveTotal * (1 + VAT_RATE);

  function saveName() {
    if (name.trim() !== expense.name) onPatch({ name: name.trim() || 'הוצאה' });
  }

  if (isPerMeter) {
    return (
      <div className="expense-item per-meter">
        <div className="expense-main-row">
          <div
            className="expense-icon"
            style={{ background: 'rgba(245, 158, 11, 0.15)', color: 'var(--warning)' }}
          >
            📏
          </div>
          <input
            type="text"
            className="expense-name-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={saveName}
            placeholder="שם הוצאה"
          />
          <span className="expense-type-badge">למטר</span>
          <button className="expense-delete" onClick={onDelete}>
            ✕
          </button>
        </div>
        <div className="expense-meter-row">
          <input
            type="number"
            className="meter-input"
            value={pricePerMeter}
            onChange={(e) => setPricePerMeter(e.target.value)}
            onBlur={() =>
              Number(pricePerMeter) !== (expense.pricePerMeter || 0) &&
              onPatch({ pricePerMeter: Number(pricePerMeter) || 0 })
            }
            placeholder="0"
            min="0"
            step="any"
          />
          <span className="meter-unit">₪/מ׳</span>
          <span className="meter-multiply">×</span>
          <input
            type="number"
            className="meter-input"
            value={meters}
            onChange={(e) => setMeters(e.target.value)}
            onBlur={() =>
              Number(meters) !== (expense.meters || 0) &&
              onPatch({ meters: Number(meters) || 0 })
            }
            placeholder="0"
            min="0"
            step="any"
          />
          <span className="meter-unit">מ׳</span>
          <span className="meter-equals">=</span>
          <span className="meter-total">{formatCurrency(liveTotal)}</span>
        </div>
        {!jobNoVat && liveTotal > 0 && (
          <div className="expense-with-vat">
            <span>💡 כולל מע״מ:</span>
            <strong>{formatCurrency(totalWithVat)}</strong>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="expense-item">
      <div className="expense-main-row">
        <div className="expense-icon">💸</div>
        <input
          type="text"
          className="expense-name-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={saveName}
          placeholder="שם הוצאה"
        />
        <input
          type="number"
          className="expense-amount-input"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          onBlur={() =>
            Number(amount) !== (expense.amount || 0) && onPatch({ amount: Number(amount) || 0 })
          }
          placeholder="0"
          min="0"
          step="any"
        />
        <span className="expense-currency">₪</span>
        <button className="expense-delete" onClick={onDelete}>
          ✕
        </button>
      </div>
      {!jobNoVat && liveTotal > 0 && (
        <div className="expense-with-vat">
          <span>💡 כולל מע״מ:</span>
          <strong>{formatCurrency(totalWithVat)}</strong>
        </div>
      )}
    </div>
  );
}

// ===== מודל הוספת הוצאה =====
function AddExpenseModal({ onClose, onAdd }) {
  const [type, setType] = useState('fixed');
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [pricePerMeter, setPricePerMeter] = useState('');
  const [meters, setMeters] = useState('');

  const meterTotal = (Number(pricePerMeter) || 0) * (Number(meters) || 0);

  function confirm() {
    if (!name.trim()) return;
    const data = { name: name.trim(), type };
    if (type === 'per-meter') {
      data.pricePerMeter = Number(pricePerMeter) || 0;
      data.meters = Number(meters) || 0;
    } else {
      data.amount = Number(amount) || 0;
    }
    onAdd(data);
    onClose();
  }

  return (
    <Modal onClose={onClose}>
      <div className="modal-title">💸 הוסף הוצאה</div>
      <div className="modal-text">בחר סוג חישוב והזן את הפרטים</div>

      <div className="type-toggle">
        <button
          type="button"
          className={`toggle-btn ${type === 'fixed' ? 'active' : ''}`}
          onClick={() => setType('fixed')}
        >
          <span>💸</span>
          <span>סכום קבוע</span>
        </button>
        <button
          type="button"
          className={`toggle-btn ${type === 'per-meter' ? 'active' : ''}`}
          onClick={() => setType('per-meter')}
        >
          <span>📏</span>
          <span>מחיר למטר</span>
        </button>
      </div>

      <input
        type="text"
        className="modal-input"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="שם ההוצאה (למשל: מזגן / צינור נחושת)"
        autoFocus
      />

      {type === 'fixed' ? (
        <input
          type="number"
          className="modal-input amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="סכום בש״ח (ללא מע״מ)"
          min="0"
          step="any"
        />
      ) : (
        <>
          <div className="meter-fields-group">
            <input
              type="number"
              className="modal-input amount"
              value={pricePerMeter}
              onChange={(e) => setPricePerMeter(e.target.value)}
              placeholder="₪ למטר"
              min="0"
              step="any"
            />
            <input
              type="number"
              className="modal-input amount"
              value={meters}
              onChange={(e) => setMeters(e.target.value)}
              placeholder="כמות מטרים"
              min="0"
              step="any"
            />
          </div>
          <div className="meter-calc-display">
            <span className="calc-label">סה״כ עלות:</span>
            <span className="calc-value">{formatCurrency(meterTotal)}</span>
          </div>
        </>
      )}

      <div className="modal-actions">
        <button className="modal-btn secondary" onClick={onClose}>
          ביטול
        </button>
        <button className="modal-btn primary" onClick={confirm}>
          הוסף
        </button>
      </div>
    </Modal>
  );
}

export default function JobDetailView({
  job,
  jobs,
  goBack,
  patchJob,
  createExpense,
  patchExpense,
  deleteExpense,
  collapsed,
  toggleCollapse,
}) {
  const [jobName, setJobName] = useState(job ? job.name : '');
  const [income, setIncome] = useState(job ? job.income || '' : '');
  const [addExpenseOpen, setAddExpenseOpen] = useState(false);

  useEffect(() => {
    if (job) {
      setJobName(job.name);
      setIncome(job.income || '');
    }
  }, [job && job.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!job) {
    return (
      <div className="empty-state">
        <div className="empty-icon">❓</div>
        <div className="empty-text">העבודה לא נמצאה</div>
        <button className="add-job-btn" style={{ marginTop: 20 }} onClick={goBack}>
          חזרה לרשימה
        </button>
      </div>
    );
  }

  const c = calcJob(job);
  const widthPct = Math.max(0, Math.min(100, c.netPercent));
  const mColor = meterColor(c.netPercent, c.incomeExVat > 0);
  const liveIncome = Number(income) || 0;
  const liveIncomeWithVat = job.noVat ? liveIncome : liveIncome * (1 + VAT_RATE);

  function saveJobName() {
    if (jobName.trim() !== job.name) {
      patchJob(job.id, { name: jobName.trim() || 'עבודה ללא שם' }, { toast: 'שם עודכן' });
    }
  }

  function saveIncome() {
    if (Number(income) !== (job.income || 0)) {
      patchJob(job.id, { income: Number(income) || 0 });
    }
  }

  function toggleNoVat() {
    patchJob(
      job.id,
      { noVat: !job.noVat },
      { toast: !job.noVat ? 'העבודה מחושבת ללא מע״מ' : 'העבודה מחושבת כולל מע״מ' }
    );
  }

  function changeMonth(value) {
    patchJob(job.id, { month: value }, { toast: 'החודש עודכן' });
  }

  function changeDatePart(dateType, part, value) {
    const parts = { ...getJobDateParts(job, dateType), [part]: value };
    const isoDate = buildDate(parts);
    const partsKey = dateType + 'DateParts';
    const dateKey = dateType + 'Date';
    patchJob(job.id, { [partsKey]: parts, [dateKey]: isoDate });
  }

  function clearDate(dateType) {
    const partsKey = dateType + 'DateParts';
    const dateKey = dateType + 'Date';
    patchJob(
      job.id,
      { [partsKey]: { day: '', month: '', year: '' }, [dateKey]: null },
      { toast: 'התאריך נוקה' }
    );
  }

  const monthOptions = getMonthOptionsForJob(jobs);
  const yearOptions = getYearOptions();
  const expenses = job.expenses || [];
  const profitColorClass = c.profit >= 0 ? 'profit-positive' : 'profit-negative';

  return (
    <div className="job-detail">
      <div className="header">
        <div className="header-content">
          <div className="header-text">
            <h1>פרטי עבודה</h1>
            <p>ערוך את הפרטים וההוצאות</p>
          </div>
          <button className="back-btn" onClick={goBack}>
            →
          </button>
        </div>
      </div>

      {/* כפתור ללא מע״מ */}
      <div className="vat-toggle-bar">
        <button
          className={`vat-toggle-btn ${job.noVat ? 'active' : ''}`}
          onClick={toggleNoVat}
        >
          <span className="vat-toggle-icon">{job.noVat ? '🚫' : '💼'}</span>
          <div className="vat-toggle-text">
            <div className="vat-toggle-title">ללא מע״מ</div>
            <div className="vat-toggle-sub">
              {job.noVat ? 'מצב פעיל - חישוב ללא מע״מ' : 'לחץ לחישוב ללא מע״מ'}
            </div>
          </div>
          <div className={`vat-toggle-switch ${job.noVat ? 'on' : ''}`}>
            <div className="vat-toggle-knob" />
          </div>
        </button>
      </div>

      <input
        type="text"
        className="job-name-input"
        value={jobName}
        onChange={(e) => setJobName(e.target.value)}
        onBlur={saveJobName}
        placeholder="שם העבודה"
      />

      <div className="job-month-bar">
        <span className="job-month-icon">📅</span>
        <span className="job-month-text">חודש העבודה:</span>
        <select
          className="job-month-select"
          value={getJobMonth(job)}
          onChange={(e) => changeMonth(e.target.value)}
        >
          {monthOptions.map((m) => (
            <option key={m} value={m}>
              {formatMonthLabel(m)}
            </option>
          ))}
        </select>
      </div>

      {/* תאריכי העבודה */}
      <Collapsible
        collapseKey="dates"
        collapsed={collapsed['dates']}
        onToggle={toggleCollapse}
        className="section"
        headerClassName="section-title"
        header={
          <>
            <span className="section-icon">📆</span>
            <span>תאריכי העבודה</span>
          </>
        }
        summary={formatDateRange(job.startDate, job.endDate) || 'לא הוגדרו'}
      >
        <div className="dates-grid">
          {['start', 'end'].map((dateType) => {
            const parts = getJobDateParts(job, dateType);
            const dateValue = dateType === 'start' ? job.startDate : job.endDate;
            const hasAnyPart = parts.day || parts.month || parts.year;
            const icon = dateType === 'start' ? '▶️' : '⏹️';
            const label = dateType === 'start' ? 'תחילת עבודה' : 'סיום עבודה';
            return (
              <div className="date-field" key={dateType}>
                <label className="date-label">
                  {icon} {label}
                </label>
                <div className="date-selectors">
                  <select
                    className="date-select"
                    value={parts.day}
                    onChange={(e) => changeDatePart(dateType, 'day', e.target.value)}
                  >
                    <option value="">— יום —</option>
                    {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <select
                    className="date-select"
                    value={parts.month}
                    onChange={(e) => changeDatePart(dateType, 'month', e.target.value)}
                  >
                    <option value="">— חודש —</option>
                    {HEBREW_MONTHS.map((m, idx) => (
                      <option key={idx} value={idx + 1}>
                        {m}
                      </option>
                    ))}
                  </select>
                  <select
                    className="date-select"
                    value={parts.year}
                    onChange={(e) => changeDatePart(dateType, 'year', e.target.value)}
                  >
                    <option value="">— שנה —</option>
                    {yearOptions.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
                {dateValue ? (
                  <div className="date-pretty-row">
                    <span className="date-pretty">{formatDateLong(dateValue)}</span>
                    <button className="date-clear-btn" onClick={() => clearDate(dateType)}>
                      ✕ נקה
                    </button>
                  </div>
                ) : hasAnyPart ? (
                  <div className="date-pretty-row">
                    <span
                      className="date-pretty"
                      style={{
                        color: 'var(--warning)',
                        background: 'rgba(245, 158, 11, 0.1)',
                        borderColor: 'rgba(245, 158, 11, 0.2)',
                      }}
                    >
                      ⚠️ השלם את שלושת השדות
                    </span>
                    <button className="date-clear-btn" onClick={() => clearDate(dateType)}>
                      ✕ נקה
                    </button>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
        {job.startDate && job.endDate && (
          <div className="dates-duration">
            ⏱️ משך העבודה: <strong>{calcDaysBetween(job.startDate, job.endDate)} ימים</strong>
          </div>
        )}
      </Collapsible>

      {/* מחיר שגבית מהלקוח */}
      <Collapsible
        collapseKey="income"
        collapsed={collapsed['income']}
        onToggle={toggleCollapse}
        className="section"
        headerClassName="section-title"
        header={
          <>
            <span className="section-icon">💰</span>
            <span>מחיר שגבית מהלקוח{job.noVat ? '' : ' (ללא מע״מ)'}</span>
          </>
        }
        summary={formatCurrency(c.income)}
      >
        <div className="income-input-wrapper">
          <input
            type="number"
            className="income-input"
            value={income}
            onChange={(e) => setIncome(e.target.value)}
            onBlur={saveIncome}
            placeholder="0"
            min="0"
            step="any"
          />
          <span className="currency-symbol">₪</span>
        </div>
        {!job.noVat && (
          <div className="income-with-vat">
            <span className="iwv-label">💡 כולל מע״מ ({(VAT_RATE * 100).toFixed(0)}%):</span>
            <span className="iwv-value">{formatCurrency(liveIncomeWithVat)}</span>
          </div>
        )}
      </Collapsible>

      {/* הוצאות */}
      <Collapsible
        collapseKey="expenses"
        collapsed={collapsed['expenses']}
        onToggle={toggleCollapse}
        className="section"
        headerClassName="section-title"
        header={
          <>
            <span className="section-icon">📤</span>
            <span>הוצאות ({expenses.length})</span>
          </>
        }
        summary={formatCurrency(c.expenses)}
      >
        {expenses.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '24px 12px',
              color: 'var(--text-muted)',
              fontSize: 14,
            }}
          >
            <div style={{ fontSize: 36, marginBottom: 8, opacity: 0.4 }}>📋</div>
            <div>אין הוצאות עדיין. לחץ על הכפתור למטה להוספה.</div>
          </div>
        ) : (
          <div className="expenses-list">
            {expenses.map((exp) => (
              <ExpenseItem
                key={exp.id}
                expense={exp}
                jobNoVat={job.noVat}
                onPatch={(data) => patchExpense(job.id, exp.id, data)}
                onDelete={() => deleteExpense(job.id, exp.id)}
              />
            ))}
          </div>
        )}
        <button className="add-expense-btn" onClick={() => setAddExpenseOpen(true)}>
          <span style={{ fontSize: 18 }}>+</span>
          <span>הוסף הוצאה</span>
        </button>
      </Collapsible>

      {/* סיכום העבודה */}
      <Collapsible
        collapseKey="summary"
        collapsed={collapsed['summary']}
        onToggle={toggleCollapse}
        className="section summary-section"
        headerClassName="section-title"
        header={
          <>
            <span className="section-icon">📊</span>
            <span>סיכום העבודה</span>
          </>
        }
        summary={formatCurrency(c.netProfit)}
      >
        <div className="summary-grid">
          <div className="summary-item">
            <div className="summary-label">
              💰 הכנסה {job.noVat ? '(ללא מע״מ)' : '(כולל מע״מ)'}
            </div>
            <div className="summary-value">{formatCurrency(c.income)}</div>
          </div>
          <div className="summary-item">
            <div className="summary-label">📤 סה״כ הוצאות {job.noVat ? '' : '(כולל מע״מ)'}</div>
            <div className="summary-value">{formatCurrency(c.expenses)}</div>
          </div>
          <div className="summary-item vat-item">
            <div className="summary-label">
              🧾 מע״מ {job.noVat ? '(לא רלוונטי)' : `(${(VAT_RATE * 100).toFixed(0)}%)`}
            </div>
            <div className="summary-value vat-value">
              {job.noVat ? '—' : formatCurrency(c.vatAmount)}
            </div>
          </div>
          <div className="summary-item">
            <div className="summary-label">💵 הכנסה ללא מע״מ</div>
            <div className="summary-value">{formatCurrency(c.incomeExVat)}</div>
          </div>
          <div className="summary-item">
            <div className="summary-label">💎 רווח גולמי {job.noVat ? '' : '(כולל מע״מ)'}</div>
            <div className={`summary-value ${profitColorClass}`}>{formatCurrency(c.profit)}</div>
          </div>
          <div className="summary-item">
            <div className="summary-label">
              💚 רווח נטו {job.noVat ? '' : '(אחרי קיזוז מע״מ)'}
            </div>
            <div
              className={`summary-value ${
                c.netProfit >= 0 ? 'profit-positive' : 'profit-negative'
              }`}
            >
              {formatCurrency(c.netProfit)}
            </div>
          </div>
        </div>

        <div className="profit-meter">
          <div className="meter-header">
            <span className="meter-label">📈 אחוז רווח נטו</span>
            <span className="meter-percent">
              {c.incomeExVat > 0 ? c.netPercent.toFixed(1) + '%' : '–'}
            </span>
          </div>
          <div className="meter-track">
            <div className={`meter-fill ${mColor}`} style={{ width: `${widthPct}%` }} />
          </div>
          <div className="vat-note">
            {job.noVat
              ? '🚫 העבודה מסומנת כ"ללא מע״מ" - הסכומים נשמרים כפי שהוקלדו ללא תוספת מע״מ.'
              : `💡 הסכומים שאתה מקליד הם ללא מע״מ. המע״מ (${(VAT_RATE * 100).toFixed(
                  0
                )}%) מתווסף אוטומטית לתצוגה ולחישובים.`}
          </div>
        </div>
      </Collapsible>

      {addExpenseOpen && (
        <AddExpenseModal
          onClose={() => setAddExpenseOpen(false)}
          onAdd={(data) => createExpense(job.id, data)}
        />
      )}
    </div>
  );
}
