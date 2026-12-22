import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardList,
  ShoppingBag,
  Image as ImageIcon,
  Layers,
  Shirt,
  FileSpreadsheet,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Tag,
  ArrowLeftRight,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem('ka_user') || '{}');
    } catch {
      return {};
    }
  })();

  const adminMode = localStorage.getItem('ka_admin_mode') || 'orders';
  const isCatalogMode = adminMode === 'catalog';

  const handleLogout = () => {
    localStorage.removeItem('ka_token');
    localStorage.removeItem('ka_user');
    localStorage.removeItem('ka_admin_mode');
    toast.success('Berhasil keluar dari panel admin.');
    navigate('/admin/login');
  };

  const navItems = isCatalogMode
    ? [
        { to: '/admin/products', label: 'Produk Katalog', icon: ShoppingBag },
        { to: '/admin/product-categories', label: 'Kategori Produk', icon: Tag },
        { to: '/admin/materials', label: 'Jenis Bahan (Katalog)', icon: Layers },
      ]
    : [
        { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/admin/orders', label: 'Pesanan Pelanggan', icon: ClipboardList },
        { to: '/admin/materials', label: 'Jenis Bahan', icon: Layers },
        { to: '/admin/uniform-types', label: 'Jenis Seragam', icon: Shirt },
        { to: '/admin/banners', label: 'Manajemen Banner', icon: ImageIcon },
        { to: '/admin/reports', label: 'Laporan & Excel', icon: FileSpreadsheet },
        { to: '/admin/settings', label: 'Pengaturan Toko', icon: Settings },
      ];

  const renderNavLinks = (isMobile = false) =>
    navItems.map(({ to, label, icon: Icon }) => (
      <NavLink
        key={to}
        to={to}
        onClick={() => isMobile && setMobileMenuOpen(false)}
        className={({ isActive }) =>
          `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
            isActive
              ? 'bg-brand-700 text-white shadow-sm'
              : 'text-slate-600 hover:bg-brand-50 hover:text-brand-800'
          } ${sidebarCollapsed && !isMobile ? 'justify-center' : ''}`
        }
        title={sidebarCollapsed && !isMobile ? label : undefined}
      >
        <Icon className="w-5 h-5 shrink-0" />
        {(!sidebarCollapsed || isMobile) && <span className="truncate">{label}</span>}
      </NavLink>
    ));

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col bg-white border-r border-slate-200 transition-all duration-300 ease-in-out shrink-0 ${
          sidebarCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-100">
          <Link to={isCatalogMode ? '/admin/products' : '/admin/dashboard'} className="flex items-center gap-2.5 overflow-hidden">
            <img src="/logo.png" alt="Logo" className="h-9 w-auto shrink-0 object-contain" />
            {!sidebarCollapsed && (
              <span className="font-extrabold text-sm text-brand-800 truncate">
                {isCatalogMode ? 'Manage Katalog' : 'Manage Pesanan'}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
            aria-label="Collapse sidebar"
          >
            {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">{renderNavLinks(false)}</nav>

        <div className="p-3 border-t border-slate-100 space-y-1.5">
          <Link
            to="/admin/pilih-menu"
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-brand-700 bg-brand-50 hover:bg-brand-100 transition ${
              sidebarCollapsed ? 'justify-center' : ''
            }`}
            title="Ganti Menu Admin"
          >
            <ArrowLeftRight className="w-5 h-5 shrink-0" />
            {!sidebarCollapsed && <span>Ganti Mode Admin</span>}
          </Link>
          <Link
            to="/"
            target="_blank"
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition ${
              sidebarCollapsed ? 'justify-center' : ''
            }`}
            title="Lihat Website"
          >
            <ExternalLink className="w-5 h-5 shrink-0" />
            {!sidebarCollapsed && <span>Lihat Website</span>}
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50 transition ${
              sidebarCollapsed ? 'justify-center' : ''
            }`}
            title="Keluar"
          >
            <LogOut className="w-5 h-5 shrink-0" />
            {!sidebarCollapsed && <span>Keluar</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      <div
        className={`fixed inset-0 z-50 lg:hidden transition-opacity duration-300 ${
          mobileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
        <aside
          className={`fixed inset-y-0 left-0 w-72 bg-white shadow-2xl flex flex-col transform transition-transform duration-300 ease-in-out ${
            mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="h-16 flex items-center justify-between px-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <img src="/logo.png" alt="Logo" className="h-9 w-auto object-contain" />
              <span className="font-extrabold text-sm text-brand-800">Almuslimah Admin</span>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">{renderNavLinks(true)}</nav>
          <div className="p-3 border-t border-slate-100 space-y-1.5">
            <Link
              to="/admin/pilih-menu"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-brand-700 bg-brand-50 hover:bg-brand-100"
            >
              <ArrowLeftRight className="w-5 h-5" />
              <span>Ganti Mode Admin</span>
            </Link>
            <Link
              to="/"
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              <ExternalLink className="w-5 h-5" />
              <span>Lihat Website</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50"
            >
              <LogOut className="w-5 h-5" />
              <span>Keluar</span>
            </button>
          </div>
        </aside>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition"
              aria-label="Buka menu admin"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-bold text-slate-800 truncate">
              {isCatalogMode ? 'Manage Katalog Produk' : 'Manage Pesanan Pelanggan Tetap'}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-bold text-slate-800">{user?.name || 'Admin'}</p>
              <p className="text-[11px] text-slate-500">{user?.email || 'Administrator'}</p>
            </div>
            <div className="w-9 h-9 rounded-full bg-brand-700 text-white flex items-center justify-center font-bold text-sm">
              {(user?.name || 'A').charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
