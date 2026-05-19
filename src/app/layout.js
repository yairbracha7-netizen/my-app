import './globals.css';

export const metadata = {
  title: 'מערכת ניהול עבודות - טכנאי מזגנים',
  description: 'ניהול עבודות, הוצאות, רווחים, מע״מ וספקים לטכנאי מזגנים',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }) {
  return (
    <html lang="he" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
