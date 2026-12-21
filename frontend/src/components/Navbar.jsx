import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, ClipboardList, ShoppingBag, ShieldCheck } from 'lucide-react';

export default function Navbar({ settings }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const navLinks = [
    { to: '/', label: 'Katalog Produk', icon: ShoppingBag },
    { to: '/pelanggan-tetap', label: 'Form Pelanggan Tetap', icon: ClipboardList },
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2.5 group">
            <img src="/logo.png" alt="Konveksi Almuslimah" className="h-11 w-auto object-contain" />
            <div className="hidden sm:block">
              <p className="text-sm font-extrabold text-brand-800 leading-tight tracking-tight">
                {settings?.site_name || 'Konveksi Almuslimah'}
              </p>
              <p className="text-[11px] text-slate-500 leading-tight">Seragam Berkualitas, Pelayanan Terbaik</p>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-2">
            {navLinks.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
                  isActive(to)
                    ? 'bg-brand-700 text-white shadow-sm'
                    : 'text-slate-700 hover:bg-brand-50 hover:text-brand-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </Link>
            ))}

            <Link
              to="/admin/login"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition"
            >
              <ShieldCheck className="w-4 h-4" />
              Admin
            </Link>
          </nav>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-100 bg-white px-4 py-3 space-y-2 shadow-lg">
          {navLinks.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
                isActive(to) ? 'bg-brand-700 text-white' : 'text-slate-700 hover:bg-brand-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          ))}
          <Link
            to="/admin/login"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100"
          >
            <ShieldCheck className="w-4 h-4" />
            Panel Admin
          </Link>
        </div>
      )}
    </header>
  );
}
