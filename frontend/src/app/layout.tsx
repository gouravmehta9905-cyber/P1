import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import Link from 'next/link';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'ROBMS - Restaurant Management',
  description: 'Real-time Restaurant Order & Billing Management System',
};

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Floor Map' },
  { href: '/menu', label: 'Take Order' },
  { href: '/kds', label: 'Kitchen (KDS)' },
  { href: '/billing', label: 'Billing' },
];

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} flex min-h-screen flex-col md:flex-row bg-background text-foreground`}>
        {/* Mobile Top Navigation */}
        <header className="flex items-center justify-between border-b border-white/10 bg-black/40 px-4 py-3 md:hidden">
          <Link href="/dashboard" className="text-xl font-bold text-gradient tracking-tight">
            ROBMS
          </Link>
          <nav className="flex flex-wrap gap-2">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-gray-200 hover:bg-white/10"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </header>

        {/* Desktop Navigation Sidebar */}
        <aside className="w-64 border-r border-white/10 bg-black/20 p-6 flex-col gap-4 hidden md:flex shrink-0">
          <div className="mb-8">
            <Link href="/dashboard" className="text-2xl font-bold text-gradient tracking-tight block">
              ROBMS
            </Link>
            <p className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Management System</p>
          </div>

          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="px-4 py-3 rounded-xl hover:bg-white/5 transition text-gray-300 hover:text-white font-medium border border-transparent hover:border-white/10"
            >
              {item.label}
            </Link>
          ))}
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </body>
    </html>
  );
}
