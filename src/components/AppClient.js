'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { getCurrentMonth } from '@/lib/calc';
import { Toast } from './ui';
import JobsListView from './JobsListView';
import JobDetailView from './JobDetailView';
import SuppliersListView from './SuppliersListView';
import SupplierDetailView from './SupplierDetailView';
import AdminView from './AdminView';

const COLLAPSE_KEY = 'hvac_collapsed_v1';

export default function AppClient({ user }) {
  const router = useRouter();

  const [jobs, setJobs] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [activeTab, setActiveTab] = useState('jobs'); // 'jobs' | 'suppliers' | 'admin'
  const [view, setView] = useState('list'); // 'list' | 'detail' | 'supplier-list' | 'supplier-detail' | 'admin'
  const [currentJobId, setCurrentJobId] = useState(null);
  const [currentSupplierId, setCurrentSupplierId] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());

  const [collapsed, setCollapsed] = useState({});
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  // ===== טעינת נתונים ראשונית =====
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [jobsRes, suppliersRes] = await Promise.all([api.getJobs(), api.getSuppliers()]);
        if (!mounted) return;
        setJobs(jobsRes.jobs || []);
        setSuppliers(suppliersRes.suppliers || []);
      } catch (e) {
        if (!mounted) return;
        setLoadError(e.message || 'שגיאה בטעינת הנתונים');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // ===== העדפות קיפול (localStorage) =====
  useEffect(() => {
    try {
      const saved = localStorage.getItem(COLLAPSE_KEY);
      if (saved) setCollapsed(JSON.parse(saved));
    } catch (e) {}
  }, []);

  const toggleCollapse = useCallback((key) => {
    setCollapsed((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(COLLAPSE_KEY, JSON.stringify(next));
      } catch (e) {}
      return next;
    });
  }, []);

  // ===== Toast =====
  const showToast = useCallback((message, type) => {
    setToast({ message, type });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2500);
  }, []);

  // ===== עדכון אוטומטי של תווית "היום" =====
  const [, forceTick] = useState(0);
  useEffect(() => {
    let lastDay = new Date().getDate();
    const interval = setInterval(() => {
      const today = new Date().getDate();
      if (today !== lastDay) {
        lastDay = today;
        forceTick((t) => t + 1);
      }
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  // ===== ניווט =====
  const switchTab = useCallback((tab) => {
    setActiveTab(tab);
    if (tab === 'jobs') {
      setView('list');
      setCurrentSupplierId(null);
    } else if (tab === 'suppliers') {
      setView('supplier-list');
      setCurrentJobId(null);
    } else if (tab === 'admin') {
      setView('admin');
      setCurrentJobId(null);
      setCurrentSupplierId(null);
    }
  }, []);

  const openJob = useCallback((id) => {
    setCurrentJobId(id);
    setView('detail');
  }, []);

  const goBackToJobs = useCallback(() => {
    setView('list');
    setCurrentJobId(null);
  }, []);

  const openSupplier = useCallback((id) => {
    setCurrentSupplierId(id);
    setView('supplier-detail');
  }, []);

  const goBackToSuppliers = useCallback(() => {
    setView('supplier-list');
    setCurrentSupplierId(null);
  }, []);

  async function handleLogout() {
    try {
      await api.logout();
    } catch (e) {}
    router.push('/login');
    router.refresh();
  }

  // ===== פעולות עבודות =====
  const updateJobInState = useCallback((updated) => {
    setJobs((prev) => prev.map((j) => (j.id === updated.id ? updated : j)));
  }, []);

  async function createJob(name) {
    const month = selectedMonth === 'all' ? getCurrentMonth() : selectedMonth;
    try {
      const { job } = await api.createJob({ name, month });
      setJobs((prev) => [job, ...prev]);
      setCurrentJobId(job.id);
      setView('detail');
      showToast('עבודה חדשה נוצרה', 'success');
    } catch (e) {
      showToast(e.message, 'error');
    }
  }

  async function deleteJob(id) {
    try {
      await api.deleteJob(id);
      setJobs((prev) => prev.filter((j) => j.id !== id));
      if (currentJobId === id) {
        setCurrentJobId(null);
        setView('list');
      }
      showToast('העבודה נמחקה', 'success');
    } catch (e) {
      showToast(e.message, 'error');
    }
  }

  async function patchJob(id, data, opts = {}) {
    try {
      const { job } = await api.updateJob(id, data);
      updateJobInState(job);
      if (opts.toast) showToast(opts.toast, 'success');
      return job;
    } catch (e) {
      showToast(e.message, 'error');
      return null;
    }
  }

  // ===== פעולות הוצאות =====
  async function createExpense(jobId, data) {
    try {
      const { expense } = await api.createExpense({ jobId, ...data });
      setJobs((prev) =>
        prev.map((j) =>
          j.id === jobId ? { ...j, expenses: [...(j.expenses || []), expense] } : j
        )
      );
      showToast('הוצאה נוספה', 'success');
    } catch (e) {
      showToast(e.message, 'error');
    }
  }

  async function patchExpense(jobId, expenseId, data) {
    try {
      const { expense } = await api.updateExpense(expenseId, data);
      setJobs((prev) =>
        prev.map((j) =>
          j.id === jobId
            ? { ...j, expenses: j.expenses.map((e) => (e.id === expenseId ? expense : e)) }
            : j
        )
      );
    } catch (e) {
      showToast(e.message, 'error');
    }
  }

  async function deleteExpense(jobId, expenseId) {
    try {
      await api.deleteExpense(expenseId);
      setJobs((prev) =>
        prev.map((j) =>
          j.id === jobId
            ? { ...j, expenses: j.expenses.filter((e) => e.id !== expenseId) }
            : j
        )
      );
      showToast('הוצאה נמחקה', 'success');
    } catch (e) {
      showToast(e.message, 'error');
    }
  }

  // ===== פעולות ספקים =====
  async function createSupplier(name) {
    try {
      const { supplier } = await api.createSupplier({ name });
      setSuppliers((prev) => [supplier, ...prev]);
      setCurrentSupplierId(supplier.id);
      setView('supplier-detail');
      showToast('ספק חדש נוסף', 'success');
    } catch (e) {
      showToast(e.message, 'error');
    }
  }

  async function deleteSupplier(id) {
    try {
      await api.deleteSupplier(id);
      setSuppliers((prev) => prev.filter((s) => s.id !== id));
      if (currentSupplierId === id) {
        setCurrentSupplierId(null);
        setView('supplier-list');
      }
      showToast('הספק נמחק', 'success');
    } catch (e) {
      showToast(e.message, 'error');
    }
  }

  async function patchSupplier(id, data, opts = {}) {
    try {
      const { supplier } = await api.updateSupplier(id, data);
      setSuppliers((prev) => prev.map((s) => (s.id === id ? supplier : s)));
      if (opts.toast) showToast(opts.toast, 'success');
    } catch (e) {
      showToast(e.message, 'error');
    }
  }

  async function createSupplierItem(supplierId, data) {
    try {
      const { item } = await api.createSupplierItem({ supplierId, ...data });
      setSuppliers((prev) =>
        prev.map((s) =>
          s.id === supplierId ? { ...s, items: [...(s.items || []), item] } : s
        )
      );
      showToast('פריט נוסף למחירון', 'success');
    } catch (e) {
      showToast(e.message, 'error');
    }
  }

  async function patchSupplierItem(supplierId, itemId, data) {
    try {
      const { item } = await api.updateSupplierItem(itemId, data);
      setSuppliers((prev) =>
        prev.map((s) =>
          s.id === supplierId
            ? { ...s, items: s.items.map((i) => (i.id === itemId ? item : i)) }
            : s
        )
      );
    } catch (e) {
      showToast(e.message, 'error');
    }
  }

  async function deleteSupplierItem(supplierId, itemId) {
    try {
      await api.deleteSupplierItem(itemId);
      setSuppliers((prev) =>
        prev.map((s) =>
          s.id === supplierId ? { ...s, items: s.items.filter((i) => i.id !== itemId) } : s
        )
      );
      showToast('הפריט נמחק', 'success');
    } catch (e) {
      showToast(e.message, 'error');
    }
  }

  // ===== מצבי טעינה =====
  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <div className="loading-text">טוען נתונים...</div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="app">
        <div className="header">
          <div className="header-content">
            <div className="header-text">
              <h1>שגיאה בטעינה</h1>
              <p>לא הצלחנו לטעון את הנתונים</p>
            </div>
            <div className="header-icon">⚠️</div>
          </div>
        </div>
        <div className="section">
          <p style={{ lineHeight: 1.7, color: 'var(--text-muted)' }}>
            {loadError}
            <br />
            <br />
            ודא ש:
            <br />
            1. הגדרת את <strong>DATABASE_URL</strong> בקובץ <code>.env</code> (connection string מ-Neon)
            <br />
            2. הרצת <strong>npm run db:push</strong> ליצירת הטבלאות במסד הנתונים
            <br />
            3. הרצת מחדש את שרת הפיתוח
          </p>
          <button
            className="add-job-btn"
            style={{ marginTop: 20 }}
            onClick={() => window.location.reload()}
          >
            נסה שוב
          </button>
        </div>
      </div>
    );
  }

  // ===== רינדור התצוגות =====
  const sharedProps = {
    user,
    collapsed,
    toggleCollapse,
    showToast,
    switchTab,
    activeTab,
    handleLogout,
  };

  let content;
  if (activeTab === 'admin' && user.isAdmin) {
    content = <AdminView {...sharedProps} suppliersCount={suppliers.length} />;
  } else if (activeTab === 'suppliers') {
    if (view === 'supplier-detail') {
      const supplier = suppliers.find((s) => s.id === currentSupplierId);
      content = (
        <SupplierDetailView
          {...sharedProps}
          supplier={supplier}
          goBack={goBackToSuppliers}
          patchSupplier={patchSupplier}
          createSupplierItem={createSupplierItem}
          patchSupplierItem={patchSupplierItem}
          deleteSupplierItem={deleteSupplierItem}
        />
      );
    } else {
      content = (
        <SuppliersListView
          {...sharedProps}
          suppliers={suppliers}
          openSupplier={openSupplier}
          createSupplier={createSupplier}
          deleteSupplier={deleteSupplier}
        />
      );
    }
  } else {
    if (view === 'detail') {
      const job = jobs.find((j) => j.id === currentJobId);
      content = (
        <JobDetailView
          {...sharedProps}
          job={job}
          jobs={jobs}
          goBack={goBackToJobs}
          patchJob={patchJob}
          createExpense={createExpense}
          patchExpense={patchExpense}
          deleteExpense={deleteExpense}
        />
      );
    } else {
      content = (
        <JobsListView
          {...sharedProps}
          jobs={jobs}
          suppliers={suppliers}
          selectedMonth={selectedMonth}
          setSelectedMonth={setSelectedMonth}
          openJob={openJob}
          createJob={createJob}
          deleteJob={deleteJob}
        />
      );
    }
  }

  return (
    <>
      <div className="app">{content}</div>
      <Toast toast={toast} />
    </>
  );
}
