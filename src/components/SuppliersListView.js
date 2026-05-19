'use client';

import { useState } from 'react';
import { formatCurrency } from '@/lib/calc';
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

export default function SuppliersListView({
  suppliers,
  openSupplier,
  createSupplier,
  deleteSupplier,
  collapsed,
  toggleCollapse,
  switchTab,
  activeTab,
  handleLogout,
  user,
}) {
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const totals = suppliers.reduce(
    (acc, s) => {
      const bal = Number(s.balance) || 0;
      if (bal >= 0) acc.credit += bal;
      else acc.debt += -bal;
      return acc;
    },
    { credit: 0, debt: 0 }
  );

  function confirmAdd() {
    const name = newName.trim();
    if (!name) return;
    createSupplier(name);
    setNewName('');
    setAddModalOpen(false);
  }

  return (
    <>
      <div className="header">
        <div className="header-content">
          <div className="header-text">
            <h1>ניהול ספקים</h1>
            <p>מחירון, חובות וזכויות</p>
          </div>
          <div className="header-actions">
            <button className="logout-btn" onClick={handleLogout} title="התנתק">
              <span>🚪</span>
              <span>יציאה</span>
            </button>
            <div className="header-icon">📦</div>
          </div>
        </div>
      </div>

      <TabBar
        activeTab={activeTab}
        switchTab={switchTab}
        suppliersCount={suppliers.length}
        isAdmin={user?.isAdmin}
      />

      <Collapsible
        collapseKey="sup-stats"
        collapsed={collapsed['sup-stats']}
        onToggle={toggleCollapse}
        className="stats-wrapper"
        headerClassName="stats-wrapper-header"
        header={
          <>
            <span className="section-icon">📊</span>
            <span className="stats-wrapper-title">סטטיסטיקות ספקים</span>
            <span className="stats-wrapper-sub">{suppliers.length} ספקים</span>
          </>
        }
      >
        <div className="stats-bar">
          <div className="stat-card">
            <div className="stat-label">🏪 ספקים</div>
            <div className="stat-value blue">{suppliers.length}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">💰 סה״כ זכויות</div>
            <div className="stat-value green">{formatCurrency(totals.credit)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">📝 סה״כ חובות</div>
            <div className="stat-value" style={{ color: 'var(--danger)' }}>
              {formatCurrency(totals.debt)}
            </div>
          </div>
        </div>
      </Collapsible>

      <button className="add-job-btn" onClick={() => setAddModalOpen(true)}>
        <span className="plus-icon">+</span>
        <span>הוסף ספק חדש</span>
      </button>

      {suppliers.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📦</div>
          <div className="empty-text">אין ספקים עדיין</div>
          <div className="empty-subtext">לחץ על "הוסף ספק חדש" כדי להתחיל</div>
        </div>
      ) : (
        <div className="jobs-list">
          {suppliers.map((sup, i) => {
            const bal = Number(sup.balance) || 0;
            const balClass = bal > 0 ? 'credit' : bal < 0 ? 'debt' : 'zero';
            return (
              <div
                key={sup.id}
                className={`supplier-card balance-${balClass}`}
                style={{ animationDelay: `${i * 0.05}s` }}
                onClick={() => openSupplier(sup.id)}
              >
                <div className="job-card-header">
                  <div className="job-name">
                    <span className="job-name-icon">🏪</span>
                    <span>{sup.name}</span>
                  </div>
                  <button
                    className="delete-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteTarget(sup);
                    }}
                  >
                    🗑️
                  </button>
                </div>
                <div className="job-stats">
                  <div className="job-stat">
                    <div className="job-stat-label">📋 פריטים במחירון</div>
                    <div className="job-stat-value">{(sup.items || []).length}</div>
                  </div>
                  <div className="job-stat">
                    <div className="job-stat-label">
                      {bal > 0 ? '💰 יתרת זכות' : bal < 0 ? '📝 יתרת חובה' : '⚖️ יתרה'}
                    </div>
                    <div
                      className={`job-stat-value ${
                        bal > 0 ? 'income' : bal < 0 ? 'expense' : ''
                      }`}
                    >
                      {formatCurrency(Math.abs(bal))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {addModalOpen && (
        <Modal onClose={() => setAddModalOpen(false)}>
          <div className="modal-title">🏪 ספק חדש</div>
          <div className="modal-text">הזן שם של הספק/חנות שלך</div>
          <input
            type="text"
            className="modal-input"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && confirmAdd()}
            placeholder="לדוגמה: חשמל מרכזי / מזגנים אקספרס"
            autoFocus
          />
          <div className="modal-actions">
            <button className="modal-btn secondary" onClick={() => setAddModalOpen(false)}>
              ביטול
            </button>
            <button className="modal-btn primary" onClick={confirmAdd}>
              הוסף ספק
            </button>
          </div>
        </Modal>
      )}

      {deleteTarget && (
        <Modal onClose={() => setDeleteTarget(null)}>
          <div className="modal-title">🗑️ מחיקת ספק</div>
          <div className="modal-text">
            האם למחוק את "{deleteTarget.name}"? כל הפריטים והיתרה יימחקו.
          </div>
          <div className="modal-actions">
            <button className="modal-btn secondary" onClick={() => setDeleteTarget(null)}>
              ביטול
            </button>
            <button
              className="modal-btn danger"
              onClick={() => {
                deleteSupplier(deleteTarget.id);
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
