import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Lock, Mail, Loader2, ArrowLeft, Eye, EyeOff, Download, Smartphone, X } from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { postRequest, extractErrorMessage } from '@/utils/request';
import { usePWAInstall } from '@/hooks/usePWAInstall';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const navigate = useNavigate();
  const { canPrompt, isInstalled, isIOS, promptInstall } = usePWAInstall();

  const handleInstallPWA = async () => {
    if (canPrompt) {
      const result = await promptInstall();
      if (result.outcome === 'accepted') {
        toast.success('Aplikasi Konveksi Almuslimah berhasil diinstall!');
      }
      return;
    }
    if (isIOS) {
      setShowIOSGuide((prev) => !prev);
      return;
    }
    toast('Buka menu browser (⋮) lalu pilih "Install App" atau "Tambahkan ke Layar Utama".', {
      icon: '📱',
      duration: 5000,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Email dan password wajib diisi.');
      return;
    }
    setLoading(true);
    try {
      const res = await postRequest(API_ENDPOINTS.AUTH.LOGIN, { email, password });
      localStorage.setItem('ka_token', res.data.token);
      localStorage.setItem('ka_user', JSON.stringify(res.data.user));
      toast.success('Selamat datang kembali, Admin!');
      navigate('/admin/pilih-menu');
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Login gagal. Periksa email & password.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-900 via-brand-800 to-emerald-800 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-8 space-y-6">
        <div className="text-center space-y-2">
          <img src="/logo.png" alt="Konveksi Almuslimah" className="h-16 w-auto mx-auto object-contain" />
          <h1 className="text-2xl font-extrabold text-slate-900">Login Admin</h1>
          <p className="text-xs text-slate-500">Panel Manajemen Konveksi Almuslimah</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Email Admin</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Masukkan email admin"
                className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-10 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-brand-700 text-white font-bold text-sm hover:bg-brand-800 disabled:opacity-60 transition shadow-md"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? 'Memproses...' : 'Masuk ke Panel Admin'}
          </button>
        </form>

        <div className="pt-2 text-center border-t border-slate-100">
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-brand-700">
            <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Halaman Utama
          </Link>
        </div>
      </div>

      {/* Floating Install Aplikasi Button */}
      {!isInstalled && (
        <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2">
          {showIOSGuide && (
            <div className="max-w-xs bg-white text-slate-700 p-3.5 rounded-2xl shadow-xl border border-slate-200 text-xs flex items-start gap-2.5">
              <Smartphone className="w-4 h-4 text-brand-700 shrink-0 mt-0.5" />
              <span className="flex-1">
                Di Safari iPhone/iPad: tap ikon <strong>Share (kotak panah atas)</strong> lalu pilih{' '}
                <strong>Add to Home Screen</strong>.
              </span>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="text-slate-400 hover:text-slate-700"
                aria-label="Tutup panduan"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleInstallPWA}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-white text-brand-800 font-bold text-xs sm:text-sm shadow-xl border border-emerald-200 hover:bg-emerald-50 hover:scale-105 transition-all duration-200"
          >
            <Download className="w-4 h-4 text-brand-700" />
            Install Aplikasi
          </button>
        </div>
      )}
    </div>
  );
}
