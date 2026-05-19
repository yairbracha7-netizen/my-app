'use client';

import { useState, useEffect } from 'react';
import { formatCurrency } from '@/lib/calc';
import { Collapsible, Modal } from './ui';

// ===== פריט בודד במחירון =====
function SupplierItemRow({ item, onPatch, onDelete }) {
  const [name, setName] = useState(item.name);
  const [price, setPrice] = useState(item.price || '');

  useEffect(() => {
    setName(item.name);
    setPrice(item.price || '');
  }, [item.id]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="expense-item supplier-item-row">
      <div className="expense-main-row">
        <div
          className="expense-icon"
          style={{ background: 'rgba(74, 144, 226, 0.12)', color: 'var(--primary)' }}
        >
          📋
        </div>
        <input
          type="text"
          className="expense-name-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => name.trim() !== item.name && onPatch({ name: name.trim() || 'פריט' })}
          placeholder="שם הפריט"
        />
        <input
          type="number"
          className="expense-amount-input"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          onBlur={() =>
            Number(price) !== (item.price || 0) && onPatch({ price: Number(price) || 0 })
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
    </div>
  );
}

// ===== מודל הוספת פריט =====
function AddItemModal({ onClose, onAdd }) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');

  function confirm() {
    if (!name.trim()) return;
    onAdd({ name: name.trim(), price: Number(price) || 0 });
    onClose();
  }

  return (
    <Modal onClose={onClose}>
      <div className="modal-title">📋 פריט חדש במחירון</div>
      <div className="modal-text">הזן שם הפריט והמחיר שאתה מקבל מהספק</div>
      <input
        type="text"
        className="modal-input"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="שם הפריט"
        autoFocus
      />
      <input
        type="number"
        className="modal-input amount"
        value={price}
        onChange={(e) => setPrice(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && confirm()}
        placeholder="מחיר בש״ח"
        min="0"
        step="any"
      />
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

// ===== מודל התאמת יתרה (זכות/חוב) =====
function AdjustBalanceModal({ action, currentBalance, onClose, onConfirm }) {
  const isCredit = action === 'credit';
  const [amount, setAmount] = useState('');

  function confirm() {
    const val = Number(amount);
    if (!val || val <= 0) return;
    const delta = isCredit ? val : -val;
    onConfirm(currentBalance + delta);
    onClose();
  }

  return (
    <Modal onClose={onClose}>
      <div className="modal-title">{isCredit ? '💰 הוספת זכות' : '📝 הוספת חוב'}</div>
      <div className="modal-text">
        {isCredit
          ? 'הזן סכום שיתווסף לזכות שלך בחנות'
          : 'הזן סכום של חוב שנוסף לחנות'}
      </div>
      <input
        type="number"
        className="modal-input amount"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && confirm()}
        placeholder="סכום בש״ח"
        min="0"
        step="any"
        autoFocus
      />
      <div className="modal-actions">
        <button className="modal-btn secondary" onClick={onClose}>
          ביטול
        </button>
        <button className={`modal-btn ${isCredit ? 'primary' : 'danger'}`} onClick={confirm}>
          {isCredit ? 'הוסף זכות' : 'הוסף חוב'}
        </button>
      </div>
    </Modal>
  );
}

// ===== מודל עדכון יתרה ישיר =====
function SetBalanceModal({ currentBalance, onClose, onConfirm }) {
  const [value, setValue] = useState(String(currentBalance));

  function confirm() {
    onConfirm(Number(value) || 0);
    onClose();
  }

  return (
    <Modal onClose={onClose}>
      <div className="modal-title">✏️ עדכון יתרה</div>
      <div className="modal-text">
        הזן את היתרה הנוכחית. ערך חיובי = זכות, ערך שלילי = חוב
      </div>
      <input
        type="number"
        className="modal-input amount"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && confirm()}
        placeholder="0"
        step="any"
        autoFocus
      />
      <div className="modal-actions">
        <button className="modal-btn secondary" onClick={onClose}>
          ביטול
        </button>
        <button className="modal-btn primary" onClick={confirm}>
          שמור
        </button>
      </div>
    </Modal>
  );
}

export default function SupplierDetailView({
  supplier,
  goBack,
  patchSupplier,
  createSupplierItem,
  patchSupplierItem,
  deleteSupplierItem,
  collapsed,
  toggleCollapse,
}) {
  const [supplierName, setSupplierName] = useState(supplier ? supplier.name : '');
  const [addItemOpen, setAddItemOpen] = useState(false);
  const [adjustAction, setAdjustAction] = useState(null); // 'credit' | 'debt' | null
  const [setBalanceOpen, setSetBalanceOpen] = useState(false);

  useEffect(() => {
    if (supplier) setSupplierName(supplier.name);
  }, [supplier && supplier.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!supplier) {
    return (
      <div className="empty-state">
        <div className="empty-icon">❓</div>
        <div className="empty-text">הספק לא נמצא</div>
        <button className="add-job-btn" style={{ marginTop: 20 }} onClick={goBack}>
          חזרה לרשימה
        </button>
      </div>
    );
  }

  const bal = Number(supplier.balance) || 0;
  const balClass = bal > 0 ? 'credit' : bal < 0 ? 'debt' : 'zero';
  const items = supplier.items || [];

  function saveName() {
    if (supplierName.trim() !== supplier.name) {
      patchSupplier(supplier.id, { name: supplierName.trim() || 'ספק ללא שם' }, { toast: 'שם עודכן' });
    }
  }

  return (
    <div className="job-detail">
      <div className="header">
        <div className="header-content">
          <div className="header-text">
            <h1>פרטי ספק</h1>
            <p>ערוך מחירון ויתרה</p>
          </div>
          <button className="back-btn" onClick={goBack}>
            →
          </button>
        </div>
      </div>

      <input
        type="text"
        className="job-name-input"
        value={supplierName}
        onChange={(e) => setSupplierName(e.target.value)}
        onBlur={saveName}
        placeholder="שם הספק"
      />

      {/* יתרה */}
      <Collapsible
        collapseKey="balance"
        collapsed={collapsed['balance']}
        onToggle={toggleCollapse}
        className={`section balance-section ${balClass}`}
        headerClassName="section-title"
        header={
          <>
            <span className="section-icon">💳</span>
            <span>יתרה {bal > 0 ? '(זכות)' : bal < 0 ? '(חוב)' : ''}</span>
          </>
        }
        summary={
          bal !== 0 ? (bal > 0 ? '+' : '-') + formatCurrency(Math.abs(bal)) : '₪0'
        }
        summaryClass={bal > 0 ? 'positive' : bal < 0 ? 'negative' : ''}
      >
        <div className="balance-display">
          <div className={`balance-amount ${balClass}`}>{formatCurrency(Math.abs(bal))}</div>
          <div className="balance-status">
            {bal > 0
              ? '✓ יש לך זכות בחנות'
              : bal < 0
              ? '⚠️ אתה חייב לחנות'
              : 'אין יתרה פתוחה'}
          </div>
        </div>
        <div className="balance-actions">
          <button className="balance-btn credit-btn" onClick={() => setAdjustAction('credit')}>
            <span>➕</span>
            <span>הוסף זכות</span>
          </button>
          <button className="balance-btn debt-btn" onClick={() => setAdjustAction('debt')}>
            <span>➖</span>
            <span>הוסף חוב</span>
          </button>
          <button className="balance-btn edit-btn" onClick={() => setSetBalanceOpen(true)}>
            <span>✏️</span>
            <span>עדכן ישירות</span>
          </button>
        </div>
      </Collapsible>

      {/* מחירון פריטים */}
      <Collapsible
        collapseKey="items"
        collapsed={collapsed['items']}
        onToggle={toggleCollapse}
        className="section"
        headerClassName="section-title"
        header={
          <>
            <span className="section-icon">📋</span>
            <span>מחירון פריטים ({items.length})</span>
          </>
        }
        summary={`${items.length} פריטים`}
      >
        {items.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '24px 12px',
              color: 'var(--text-muted)',
              fontSize: 14,
            }}
          >
            <div style={{ fontSize: 36, marginBottom: 8, opacity: 0.4 }}>📋</div>
            <div>אין פריטים במחירון. הוסף פריט ראשון.</div>
          </div>
        ) : (
          <div className="expenses-list">
            {items.map((item) => (
              <SupplierItemRow
                key={item.id}
                item={item}
                onPatch={(data) => patchSupplierItem(supplier.id, item.id, data)}
                onDelete={() => deleteSupplierItem(supplier.id, item.id)}
              />
            ))}
          </div>
        )}
        <button className="add-expense-btn" onClick={() => setAddItemOpen(true)}>
          <span style={{ fontSize: 18 }}>+</span>
          <span>הוסף פריט למחירון</span>
        </button>
      </Collapsible>

      {addItemOpen && (
        <AddItemModal
          onClose={() => setAddItemOpen(false)}
          onAdd={(data) => createSupplierItem(supplier.id, data)}
        />
      )}

      {adjustAction && (
        <AdjustBalanceModal
          action={adjustAction}
          currentBalance={bal}
          onClose={() => setAdjustAction(null)}
          onConfirm={(newBalance) =>
            patchSupplier(
              supplier.id,
              { balance: newBalance },
              { toast: adjustAction === 'credit' ? 'נוספה זכות' : 'נוסף חוב' }
            )
          }
        />
      )}

      {setBalanceOpen && (
        <SetBalanceModal
          currentBalance={bal}
          onClose={() => setSetBalanceOpen(false)}
          onConfirm={(newBalance) =>
            patchSupplier(supplier.id, { balance: newBalance }, { toast: 'היתרה עודכנה' })
          }
        />
      )}
    </div>
  );
}
