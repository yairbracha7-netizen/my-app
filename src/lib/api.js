// פונקציות עזר לקריאות API מצד הלקוח

async function req(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  let data = {};
  try {
    data = await res.json();
  } catch (e) {
    // ignore
  }
  if (!res.ok) {
    throw new Error(data.error || 'שגיאת שרת');
  }
  return data;
}

export const api = {
  // Jobs
  getJobs: () => req('/api/jobs'),
  createJob: (body) => req('/api/jobs', { method: 'POST', body: JSON.stringify(body) }),
  updateJob: (id, body) => req(`/api/jobs/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteJob: (id) => req(`/api/jobs/${id}`, { method: 'DELETE' }),

  // Expenses
  createExpense: (body) => req('/api/expenses', { method: 'POST', body: JSON.stringify(body) }),
  updateExpense: (id, body) =>
    req(`/api/expenses/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteExpense: (id) => req(`/api/expenses/${id}`, { method: 'DELETE' }),

  // Suppliers
  getSuppliers: () => req('/api/suppliers'),
  createSupplier: (body) => req('/api/suppliers', { method: 'POST', body: JSON.stringify(body) }),
  updateSupplier: (id, body) =>
    req(`/api/suppliers/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteSupplier: (id) => req(`/api/suppliers/${id}`, { method: 'DELETE' }),

  // Supplier items
  createSupplierItem: (body) =>
    req('/api/supplier-items', { method: 'POST', body: JSON.stringify(body) }),
  updateSupplierItem: (id, body) =>
    req(`/api/supplier-items/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteSupplierItem: (id) => req(`/api/supplier-items/${id}`, { method: 'DELETE' }),

  // Auth
  logout: () => req('/api/auth/logout', { method: 'POST' }),

  // Admin
  getAdminUsers: () => req('/api/admin/users'),
  updateAdminUser: (id, body) =>
    req(`/api/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteAdminUser: (id) => req(`/api/admin/users/${id}`, { method: 'DELETE' }),
  resetUserPassword: (id, password) =>
    req(`/api/admin/users/${id}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),
};
