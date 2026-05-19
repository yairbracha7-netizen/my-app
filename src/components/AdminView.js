'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Modal } from './ui';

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

function formatDate(iso) {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('he-IL');
  } catch {
    return '';
  }
}

export default function AdminView({
  user,
  activeTab,
  switchTab,
  handleLogout,
  showToast,
  suppliersCount,
}) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [resetTarget, setResetTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [adminTarget, setAdminTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  async function loadUsers() {
    setLoading(true);
    setError('');
    try {
      const { users: list } = await api.getAdminUsers();
      setUsers(list);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  async function confirmResetPassword() {
    if (newPassword.length < 6) {
      showToast('הסיסמה חייבת להכיל לפחות 6 תווים', 'error');
      return;
    }
    setBusy(true);
    try {
      await api.resetUserPassword(resetTarget.id, newPassword);
      showToast(`הסיסמה של ${resetTarget.email} עודכנה`, 'success');
      setResetTarget(null);
      setNewPassword('');
      setShowPassword(false);
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function confirmDeleteUser() {
    setBusy(true);
    try {
      await api.deleteAdminUser(deleteTarget.id);
      showToast(`המשתמש ${deleteTarget.email} נמחק`, 'success');
      setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function confirmToggleAdmin() {
    setBusy(true);
    try {
      const { user: updated } = await api.updateAdminUser(adminTarget.id, {
        isAdmin: !adminTarget.isAdmin,
      });
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      showToast(
        updated.isAdmin
          ? `${updated.email} קיבל הרשאת אדמין`
          : `הוסרה הרשאת אדמין מ-${updated.email}`,
        'success'
      );
      setAdminTarget(null);
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  function generatePassword() {
    const chars = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let pw = '';
    for (let i = 0; i < 10; i++) pw += chars[Math.floor(Math.random() * chars.length)];
    setNewPassword(pw);
    setShowPassword(true);
  }

  return (
    <>
      <div className="header">
        <div className="header-content">
          <div className="header-text">
            <h1>פאנל ניהול</h1>
            <p>ניהול משתמשים והרשאות</p>
          </div>
          <div className="header-actions">
            <button className="logout-btn" onClick={handleLogout} title="התנתק">
              <span>🚪</span>
              <span>יציאה</span>
            </button>
            <div className="header-icon">🛡️</div>
          </div>
        </div>
      </div>

      <TabBar
        activeTab={activeTab}
        switchTab={switchTab}
        suppliersCount={suppliersCount}
        isAdmin={user.isAdmin}
      />

      <div className="stats-wrapper">
        <div className="stats-wrapper-header">
          <span className="section-icon">👥</span>
          <span className="stats-wrapper-title">משתמשי המערכת</span>
          <span className="stats-wrapper-sub">{users.length} משתמשים</span>
        </div>
      </div>

      {loading ? (
        <div className="loading-screen" style={{ minHeight: 200 }}>
          <div className="spinner" />
          <div className="loading-text">טוען משתמשים...</div>
        </div>
      ) : error ? (
        <div className="empty-state">
          <div className="empty-icon">⚠️</div>
          <div className="empty-text">{error}</div>
          <button className="add-job-btn" style={{ marginTop: 20 }} onClick={loadUsers}>
            נסה שוב
          </button>
        </div>
      ) : (
        <div className="jobs-list">
          {users.map((u, i) => {
            const isMe = u.id === user.id;
            return (
              <div
                key={u.id}
                className="user-card"
                style={{ animationDelay: `${i * 0.04}s` }}
              >
                <div className="user-card-header">
                  <div className="user-info">
                    <div className="user-avatar">
                      {u.isAdmin ? '🛡️' : '👤'}
                    </div>
                    <div className="user-meta">
                      <div className="user-name">
                        {u.name || '(ללא שם)'}
                        {isMe && <span className="user-me-badge">אתה</span>}
                        {u.isAdmin && <span className="user-admin-badge">אדמין</span>}
                      </div>
                      <div className="user-email">{u.email}</div>
                      <div className="user-sub">
                        📅 הצטרף: {formatDate(u.createdAt)} · 🛠️ {u._count?.jobs || 0} עבודות
                        · 📦 {u._count?.suppliers || 0} ספקים
                      </div>
                    </div>
                  </div>
                </div>
                <div className="user-actions">
                  <button
                    className="user-action-btn primary"
                    onClick={() => {
                      setResetTarget(u);
                      setNewPassword('');
                      setShowPassword(false);
                    }}
                  >
                    🔑 איפוס סיסמה
                  </button>
                  {!isMe && (
                    <button
                      className={`user-action-btn ${u.isAdmin ? 'warning' : 'secondary'}`}
                      onClick={() => setAdminTarget(u)}
                    >
                      {u.isAdmin ? '⬇️ הסר אדמין' : '⬆️ הפוך לאדמין'}
                    </button>
                  )}
                  {!isMe && (
                    <button
                      className="user-action-btn danger"
                      onClick={() => setDeleteTarget(u)}
                    >
                      🗑️ מחק
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* מודל איפוס סיסמה */}
      {resetTarget && (
        <Modal onClose={() => !busy && setResetTarget(null)}>
          <div className="modal-title">🔑 איפוס סיסמה</div>
          <div className="modal-text">
            מגדיר סיסמה חדשה עבור <strong>{resetTarget.email}</strong>
            <br />
            המשתמש יוכל להתחבר עם הסיסמה החדשה מיד.
          </div>
          <div style={{ position: 'relative' }}>
            <input
              type={showPassword ? 'text' : 'password'}
              className="modal-input ltr"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="סיסמה חדשה (לפחות 6 תווים)"
              autoFocus
              dir="ltr"
            />
          </div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 4 }}>
            <button
              type="button"
              className="modal-btn secondary"
              style={{ padding: 10, fontSize: 12, flex: 1 }}
              onClick={() => setShowPassword((s) => !s)}
            >
              {showPassword ? '🙈 הסתר' : '👁️ הצג סיסמה'}
            </button>
            <button
              type="button"
              className="modal-btn secondary"
              style={{ padding: 10, fontSize: 12, flex: 1 }}
              onClick={generatePassword}
            >
              🎲 צור אקראית
            </button>
          </div>
          <div className="modal-actions">
            <button
              className="modal-btn secondary"
              onClick={() => setResetTarget(null)}
              disabled={busy}
            >
              ביטול
            </button>
            <button
              className="modal-btn primary"
              onClick={confirmResetPassword}
              disabled={busy}
            >
              {busy ? 'מעדכן...' : 'אפס סיסמה'}
            </button>
          </div>
        </Modal>
      )}

      {/* מודל מחיקת משתמש */}
      {deleteTarget && (
        <Modal onClose={() => !busy && setDeleteTarget(null)}>
          <div className="modal-title">🗑️ מחיקת משתמש</div>
          <div className="modal-text">
            למחוק את <strong>{deleteTarget.email}</strong>?
            <br />
            <span style={{ color: 'var(--danger)' }}>
              ⚠️ כל העבודות, ההוצאות והספקים שלו יימחקו לצמיתות.
            </span>
          </div>
          <div className="modal-actions">
            <button
              className="modal-btn secondary"
              onClick={() => setDeleteTarget(null)}
              disabled={busy}
            >
              ביטול
            </button>
            <button className="modal-btn danger" onClick={confirmDeleteUser} disabled={busy}>
              {busy ? 'מוחק...' : 'מחק לצמיתות'}
            </button>
          </div>
        </Modal>
      )}

      {/* מודל שינוי הרשאת אדמין */}
      {adminTarget && (
        <Modal onClose={() => !busy && setAdminTarget(null)}>
          <div className="modal-title">
            {adminTarget.isAdmin ? '⬇️ הסרת הרשאת אדמין' : '⬆️ הענקת הרשאת אדמין'}
          </div>
          <div className="modal-text">
            {adminTarget.isAdmin ? (
              <>
                להסיר את הרשאת האדמין מ-<strong>{adminTarget.email}</strong>?
                <br />
                הוא לא יוכל יותר לראות את פאנל הניהול.
              </>
            ) : (
              <>
                להעניק הרשאת אדמין ל-<strong>{adminTarget.email}</strong>?
                <br />
                <span style={{ color: 'var(--warning)' }}>
                  ⚠️ אדמין יכול לראות, לערוך ולמחוק כל משתמש במערכת.
                </span>
              </>
            )}
          </div>
          <div className="modal-actions">
            <button
              className="modal-btn secondary"
              onClick={() => setAdminTarget(null)}
              disabled={busy}
            >
              ביטול
            </button>
            <button
              className={`modal-btn ${adminTarget.isAdmin ? 'danger' : 'primary'}`}
              onClick={confirmToggleAdmin}
              disabled={busy}
            >
              {busy ? 'מעדכן...' : 'אשר'}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
