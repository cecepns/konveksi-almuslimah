import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardList, ShoppingBag, ArrowRight, LogOut } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminModeSelectPage() {
  const navigate = useNavigate();

  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem('ka_user') || '{}');
    } catch {
      return {};
    }
  })();

  const selectWorkspace = (mode, targetPath) => {
    localStorage.setItem('ka_admin_mode', mode);
    navigate(targetPath);
  };

  const handleLogout = () => {
    localStorage.removeItem('ka_token');
    localStorage.removeItem('ka_user');
    localStorage.removeItem('ka_admin_mode');
    toast.success('Berhasil keluar.');
    navigate('/admin/login');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-900 via-brand-800 to-emerald-800 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl space-y-8">
        <div className="text-center text-white space-y-2">
          <div className="inline-flex bg-white p-2.5 rounded-2xl shadow-lg mb-2">
            <img src="/logo.png" alt="Konveksi Almuslimah" className="h-12 w-auto object-contain" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">
            Selamat Datang, {user?.name || 'Administrator'}
          </h1>
          <p className="text-sm text-emerald-100">
            Pilih area pengelolaan yang ingin Anda akses saat ini
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <button
            type="button"
            onClick={() => selectWorkspace('orders', '/admin/dashboard')}
            className="group text-left bg-white rounded-3xl p-7 shadow-2xl border-2 border-transparent hover:border-gold-400 hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between space-y-6"
          >
            <div className="space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center group-hover:bg-brand-700 group-hover:text-white transition">
                <ClipboardList className="w-7 h-7" />
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">MANAGE PESANAN PELANGGAN TETAP</h2>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Kelola pesanan sekolah & pelanggan tetap, isi harga satuan, cetak struk thermal Bluetooth, jenis bahan, jenis seragam, banner, laporan Excel, dan pengaturan toko.
                </p>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 text-sm font-bold text-brand-700 group-hover:gap-3 transition-all">
              Masuk ke Manajemen Pesanan <ArrowRight className="w-4 h-4" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => selectWorkspace('catalog', '/admin/products')}
            className="group text-left bg-white rounded-3xl p-7 shadow-2xl border-2 border-transparent hover:border-gold-400 hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between space-y-6"
          >
            <div className="space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">MANAGE KATALOG</h2>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Kelola produk katalog untuk pelanggan baru, kategori produk, serta jenis bahan khusus yang ditampilkan di katalog.
                </p>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 text-sm font-bold text-amber-700 group-hover:gap-3 transition-all">
              Masuk ke Manajemen Katalog <ArrowRight className="w-4 h-4" />
            </div>
          </button>
        </div>

        <div className="text-center">
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition"
          >
            <LogOut className="w-4 h-4" /> Keluar dari Akun
          </button>
        </div>
      </div>
    </div>
  );
}
