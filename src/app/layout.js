import './globals.css';

export const metadata = {
  title: 'PeatLab Sabangau — Sistem Peringatan Dini Kebakaran Gambut',
  description: 'Proyek UAS Sistem Informasi Kehutanan — NIM H343600284 (Konsep 4)',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body className="antialiased bg-slate-100 text-slate-900">{children}</body>
    </html>
  );
}