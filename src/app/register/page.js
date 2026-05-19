'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('הסיסמה חייבת להכיל לפחות 6 תווים');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'שגיאה בהרשמה');
        setLoading(false);
        return;
      }
      router.push('/');
      router.refresh();
    } catch (err) {
      setError('שגיאת תקשורת עם השרת');
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-logo">
          <span className="auth-logo-icon">🛠️</span>
          <h1>הרשמה למערכת</h1>
          <p>צור חשבון חדש לניהול העבודות שלך</p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {error && <div className="auth-error">⚠️ {error}</div>}

          <div className="auth-field">
            <label>שם (אופציונלי)</label>
            <input
              type="text"
              className="auth-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="השם שלך"
              autoComplete="name"
            />
          </div>

          <div className="auth-field">
            <label>אימייל</label>
            <input
              type="email"
              className="auth-input ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              autoComplete="email"
            />
          </div>

          <div className="auth-field">
            <label>סיסמה (לפחות 6 תווים)</label>
            <input
              type="password"
              className="auth-input ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              autoComplete="new-password"
            />
          </div>

          <button type="submit" className="auth-submit" disabled={loading}>
            {loading ? 'נרשם...' : 'הרשמה'}
          </button>
        </form>

        <div className="auth-switch">
          כבר יש לך חשבון? <Link href="/login">התחבר כאן</Link>
        </div>

        <div className="auth-db-warning">
          💡 אם ההרשמה נכשלת עם שגיאת שרת - ודא שהגדרת את ה-DATABASE_URL בקובץ .env
          ושהרצת <strong>npm run db:push</strong> ליצירת הטבלאות.
        </div>
      </div>
    </div>
  );
}
