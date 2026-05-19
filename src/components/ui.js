'use client';

import { useEffect } from 'react';

// ===== Toast =====
export function Toast({ toast }) {
  if (!toast) return null;
  return (
    <div className={`toast show ${toast.type || ''}`}>
      {toast.type === 'success' ? '✓ ' : toast.type === 'error' ? '⚠ ' : ''}
      {toast.message}
    </div>
  );
}

// ===== Modal =====
export function Modal({ onClose, children }) {
  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">{children}</div>
    </div>
  );
}

// ===== Collapsible section =====
// className: 'section' / 'tax-section' / 'month-selector-wrapper' / 'stats-wrapper' וכו'
// headerClassName: הקלאס של אזור הכותרת (למשל 'section-title')
export function Collapsible({
  collapseKey,
  collapsed,
  onToggle,
  className,
  headerClassName,
  header,
  summary,
  summaryClass,
  children,
}) {
  return (
    <div className={`${className} collapsible${collapsed ? ' collapsed' : ''}`}>
      <div className={`${headerClassName} collapsible-header`} onClick={() => onToggle(collapseKey)}>
        {header}
        {summary !== undefined && summary !== null && (
          <span className={`collapsible-summary ${summaryClass || ''}`}>{summary}</span>
        )}
        <span className="collapse-arrow">▼</span>
      </div>
      <div className="collapsible-content">{children}</div>
    </div>
  );
}
