'use client';

import { useState } from 'react';
import {
  calcJob,
  profitClass,
  formatCurrency,
  formatMonthLabel,
  formatMonthPillLabel,
  formatDateRange,
  getAvailableMonths,
  getCurrentMonth,
  getFilteredJobs,
  calcPeriodTaxes,
  VAT_RATE,
} from '@/lib/calc';
import { Collapsible, Modal } from './ui';

function TabBar({ activeTab, switchTab, suppliersCount, isAdmin }) {
  return (
    <div className="tab-bar">
      <button
        className={`tab ${activeTab === 'jobs' ? 'active' : ''}`}
        onClick={() => switchTab('jobs')}
      >
        <span className="tab-icon">🛠️</span>
        <span>עבודות</span>
      </button>
      <button
        className={`tab ${activeTab === 'suppliers' ? 'active' : ''}`}
        onClick={() => switchTab('suppliers')}
      >
        <span className="tab-icon">📦</span>
        <span>ספקים</span>
        {suppliersCount > 0 && <span className="tab-badge">{suppliersCount}</span>}
      </button>
      {isAdmin && (
        <button
          className={`tab ${activeTab === 'admin' ? 'active' : ''}`}
          onClick={() => switchTab('admin')}
        >
          <span className="tab-icon">🛡️</span>
          <span>ניהול</span>
        </button>
      )}
    </div>
  );
}

export default function JobsListView({
  jobs,
  suppliers,
  selectedMonth,
  setSelectedMonth,
  openJob,
  createJob,
  deleteJob,
  collapsed,
  toggleCollapse,
  switchTab,
  activeTab,
  handleLogout,
  user,
}) {
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newJobName, setNewJobName] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filteredJobs = getFilteredJobs(jobs, selectedMonth);
  const totals = filteredJobs.reduce(
    (acc, job) => {
      const c = calcJob(job);
      acc.income += c.income;
      acc.expenses += c.expenses;
      acc.netProfit += c.netProfit;
      acc.vatAmount += c.vatAmount;
      acc.incomeExVat += c.incomeExVat;
      return acc;
    },
    { income: 0, expenses: 0, netProfit: 0, vatAmount: 0, incomeExVat: 0 }
  );

  const months = getAvailableMonths(jobs);
  const currentMonth = getCurrentMonth();

  // ===== חישוב מסים =====
  const isFullYear = selectedMonth === 'all';
  const taxes = calcPeriodTaxes(totals.incomeExVat, isFullYear);

  function confirmAddJob() {
    const name = newJobName.trim();
    if (!name) return;
    createJob(name);
    setNewJobName('');
    setAddModalOpen(false);
  }

  return (
    <>
      <div className="header">
        <div className="header-content">
          <div className="header-text">
            <h1>ניהול עבודות</h1>
            <p>טכנאי מזגנים מקצועי</p>
          </div>
          <div className="header-actions">
            <button className="logout-btn" onClick={handleLogout} title="התנתק">
              <span>🚪</span>
              <span>יציאה</span>
            </button>
            <div className="header-icon">🛠️</div>
          </div>
        </div>
      </div>

      <TabBar
        activeTab={activeTab}
        switchTab={switchTab}
        suppliersCount={suppliers.length}
        isAdmin={user?.isAdmin}
      />

      {/* בורר חודש */}
      <Collapsible
        collapseKey="month"
        collapsed={collapsed['month']}
        onToggle={toggleCollapse}
        className="month-selector-wrapper"
        headerClassName="month-selector-header"
        header={
          <>
            <span className="month-selector-icon">📅</span>
            <span className="month-selector-label">תצוגה לפי חודש:</span>
            <span className="month-selector-current">{formatMonthLabel(selectedMonth)}</span>
          </>
        }
      >
        <div className="month-pills">
          <button
            className={`month-pill ${selectedMonth === 'all' ? 'active' : ''}`}
            onClick={() => setSelectedMonth('all')}
          >
            <span>🗂️</span>
            <span>הכל</span>
          </button>
          {months.map((m) => (
            <button
              key={m}
              className={`month-pill ${selectedMonth === m ? 'active' : ''}${
                m === currentMonth ? ' is-today' : ''
              }`}
              onClick={() => setSelectedMonth(m)}
            >
              {m === currentMonth && <span className="today-dot">●</span>}
              <span>{formatMonthPillLabel(m)}</span>
            </button>
          ))}
        </div>
      </Collapsible>

      {/* סטטיסטיקות */}
      <Collapsible
        collapseKey="stats"
        collapsed={collapsed['stats']}
        onToggle={toggleCollapse}
        className="stats-wrapper"
        headerClassName="stats-wrapper-header"
        header={
          <>
            <span className="section-icon">📊</span>
            <span className="stats-wrapper-title">סטטיסטיקות החודש</span>
            <span className="stats-wrapper-sub">{filteredJobs.length} עבודות</span>
          </>
        }
      >
        <div className="stats-bar">
          <div className="stat-card">
            <div className="stat-label">💰 סה״כ הכנסה (כולל מע״מ)</div>
            <div className="stat-value blue">{formatCurrency(totals.income)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">📤 סה״כ הוצאות (כולל מע״מ)</div>
            <div className="stat-value">{formatCurrency(totals.expenses)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">🧾 מע״מ ({(VAT_RATE * 100).toFixed(0)}%)</div>
            <div className="stat-value vat">{formatCurrency(totals.vatAmount)}</div>
          </div>
          <div className="stat-card stat-card-wide">
            <div className="stat-label">💚 סה״כ רווח נטו (אחרי קיזוז מע״מ)</div>
            <div
              className={`stat-value ${totals.netProfit >= 0 ? 'green' : ''}`}
              style={totals.netProfit < 0 ? { color: 'var(--danger)' } : {}}
            >
              {formatCurrency(totals.netProfit)}
            </div>
          </div>
        </div>
      </Collapsible>

      {/* חישוב מסים */}
      <Collapsible
        collapseKey="tax"
        collapsed={collapsed['tax']}
        onToggle={toggleCollapse}
        className="tax-section"
        headerClassName="tax-header"
        header={
          <>
            <span className="tax-icon">📋</span>
            <div className="tax-header-text">
              <div className="tax-title">
                חישוב מסים - {isFullYear ? 'שנתי משוער' : formatMonthLabel(selectedMonth)}
              </div>
              <div className="tax-subtitle">
                חוקי מס בישראל 2025 {isFullYear ? '(לפי הנתונים בפועל)' : '(ע״פ תחזית שנתית ×12)'}
              </div>
            </div>
          </>
        }
      >
        <div className="tax-grid">
          <div className="tax-item">
            <div className="tax-item-label">📊 מס הכנסה משוער</div>
            <div className="tax-item-sub">על הכנסה ברוטו {formatCurrency(totals.incomeExVat)}</div>
            <div className="tax-item-value income-tax">{formatCurrency(taxes.incomeTax)}</div>
          </div>
          <div className="tax-item">
            <div className="tax-item-label">🏥 ביטוח לאומי + בריאות</div>
            <div className="tax-item-sub">על הכנסה ברוטו {formatCurrency(totals.incomeExVat)}</div>
            <div className="tax-item-value bl-tax">{formatCurrency(taxes.bituachLeumi)}</div>
          </div>
        </div>
        <div className="tax-total-row">
          <span className="tax-total-label">💼 סה״כ חבות מס משוערת</span>
          <span className="tax-total-value">{formatCurrency(taxes.total)}</span>
        </div>
        <div className="tax-note-small">
          💡 הערכה משוערת לפי מדרגות מס פרוגרסיביות 2025. שני החישובים מבוצעים על ההכנסה ברוטו.
          החישוב הסופי תלוי בנתונים נוספים (זיכויים, ניכויים) - מומלץ להתייעץ עם רואה חשבון.
        </div>
      </Collapsible>

      <button className="add-job-btn" onClick={() => setAddModalOpen(true)}>
        <span className="plus-icon">+</span>
        <span>הוסף עבודה חדשה</span>
      </button>

      {/* רשימת עבודות */}
      {jobs.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🔧</div>
          <div className="empty-text">אין עבודות עדיין</div>
          <div className="empty-subtext">לחץ על "הוסף עבודה חדשה" כדי להתחיל</div>
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📅</div>
          <div className="empty-text">אין עבודות בחודש {formatMonthLabel(selectedMonth)}</div>
          <div className="empty-subtext">בחר חודש אחר או הוסף עבודה חדשה</div>
        </div>
      ) : (
        <div className="jobs-list">
          {filteredJobs.map((job, i) => {
            const c = calcJob(job);
            const cls = profitClass(c.netPercent, c.incomeExVat > 0);
            const widthPct = Math.max(0, Math.min(100, c.netPercent));
            return (
              <div
                key={job.id}
                className={`job-card ${cls}`}
                style={{ animationDelay: `${i * 0.05}s` }}
                onClick={() => openJob(job.id)}
              >
                <div className="job-card-header">
                  <div className="job-name">
                    <span className="job-name-icon">❄️</span>
                    <span>{job.name}</span>
                  </div>
                  {c.noVat && <span className="no-vat-badge">🚫 ללא מע״מ</span>}
                  <button
                    className="delete-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteTarget(job);
                    }}
                  >
                    🗑️
                  </button>
                </div>

                {(job.startDate || job.endDate) && (
                  <div className="job-date-range">
                    <span className="job-date-icon">📆</span>
                    <span>{formatDateRange(job.startDate, job.endDate)}</span>
                  </div>
                )}

                <div className="job-stats">
                  <div className="job-stat">
                    <div className="job-stat-label">
                      💰 הכנסה{c.noVat ? '' : ' (כולל מע״מ)'}
                    </div>
                    <div className="job-stat-value income">{formatCurrency(c.income)}</div>
                  </div>
                  <div className="job-stat">
                    <div className="job-stat-label">
                      📤 הוצאות{c.noVat ? '' : ' (כולל מע״מ)'}
                    </div>
                    <div className="job-stat-value expense">{formatCurrency(c.expenses)}</div>
                  </div>
                </div>

                <div className="job-net-row">
                  <div className="job-net-item">
                    <span className="job-net-icon">🧾</span>
                    <span className="job-net-label">מע״מ:</span>
                    <span className="job-net-value vat">
                      {c.noVat ? '—' : formatCurrency(c.vatAmount)}
                    </span>
                  </div>
                  <div className="job-net-item">
                    <span className="job-net-icon">💚</span>
                    <span className="job-net-label">רווח נטו:</span>
                    <span className={`job-net-value net ${c.netProfit >= 0 ? '' : 'negative'}`}>
                      {formatCurrency(c.netProfit)}
                    </span>
                  </div>
                </div>

                <div className="profit-bar-container">
                  <span className="profit-bar-label">📊 רווח נטו</span>
                  <div className="profit-bar-track">
                    <div className="profit-bar-fill" style={{ width: `${widthPct}%` }} />
                  </div>
                  <span className="profit-percent">
                    {c.incomeExVat > 0 ? c.netPercent.toFixed(0) + '%' : '–'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* מודל הוספת עבודה */}
      {addModalOpen && (
        <Modal onClose={() => setAddModalOpen(false)}>
          <div className="modal-title">✨ עבודה חדשה</div>
          <div className="modal-text">תן שם לעבודה כדי להתחיל לעקוב אחר ההוצאות וההכנסות</div>
          <input
            type="text"
            className="modal-input"
            value={newJobName}
            onChange={(e) => setNewJobName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && confirmAddJob()}
            placeholder="לדוגמה: התקנת מזגן ברחוב הרצל"
            autoFocus
          />
          <div className="modal-actions">
            <button className="modal-btn secondary" onClick={() => setAddModalOpen(false)}>
              ביטול
            </button>
            <button className="modal-btn primary" onClick={confirmAddJob}>
              צור עבודה
            </button>
          </div>
        </Modal>
      )}

      {/* מודל מחיקת עבודה */}
      {deleteTarget && (
        <Modal onClose={() => setDeleteTarget(null)}>
          <div className="modal-title">🗑️ מחיקת עבודה</div>
          <div className="modal-text">
            האם אתה בטוח שברצונך למחוק את "{deleteTarget.name}"? לא ניתן לשחזר את הפעולה.
          </div>
          <div className="modal-actions">
            <button className="modal-btn secondary" onClick={() => setDeleteTarget(null)}>
              ביטול
            </button>
            <button
              className="modal-btn danger"
              onClick={() => {
                deleteJob(deleteTarget.id);
                setDeleteTarget(null);
              }}
            >
              מחק
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
