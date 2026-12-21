import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Save, Loader2 } from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { getRequest, putRequest, extractErrorMessage } from '@/utils/request';

export default function AdminSettingsPage({ onSettingsUpdated }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    site_name: '',
    tagline: '',
    whatsapp: '',
    email: '',
    address: '',
    operational_hours: '',
    about_text: '',
  });

  useEffect(() => {
    getRequest(API_ENDPOINTS.SETTINGS.GET)
      .then((res) => {
        if (res.data) setForm(res.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.whatsapp || !form.address) {
      toast.error('Nomor WhatsApp dan alamat wajib diisi.');
      return;
    }
    setSaving(true);
    try {
      const res = await putRequest(API_ENDPOINTS.SETTINGS.UPDATE, form);
      toast.success('Pengaturan konveksi berhasil disimpan!');
      if (onSettingsUpdated && res.data) onSettingsUpdated(res.data);
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Gagal menyimpan pengaturan.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-sm text-slate-500">Memuat pengaturan...</div>;
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Pengaturan Toko & Kontak WA</h2>
        <p className="text-sm text-slate-500">Kelola nomor WhatsApp pemesanan, alamat konveksi, email, dan jam operasional.</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Nama Konveksi</label>
            <input
              type="text"
              value={form.site_name || ''}
              onChange={(e) => setForm({ ...form, site_name: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-brand-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Nomor WhatsApp Admin *</label>
            <input
              type="text"
              required
              value={form.whatsapp || ''}
              onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
              placeholder="083129083854"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-brand-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Email Konveksi</label>
            <input
              type="email"
              value={form.email || ''}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-brand-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Jam Operasional</label>
            <input
              type="text"
              value={form.operational_hours || ''}
              onChange={(e) => setForm({ ...form, operational_hours: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-brand-600 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Tagline</label>
          <input
            type="text"
            value={form.tagline || ''}
            onChange={(e) => setForm({ ...form, tagline: e.target.value })}
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-brand-600 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Alamat Lengkap *</label>
          <textarea
            rows={2}
            required
            value={form.address || ''}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-brand-600 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Profil / Tentang Konveksi</label>
          <textarea
            rows={3}
            value={form.about_text || ''}
            onChange={(e) => setForm({ ...form, about_text: e.target.value })}
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-brand-600 focus:outline-none"
          />
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-700 text-white text-sm font-bold hover:bg-brand-800 disabled:opacity-60 transition"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Simpan Pengaturan
          </button>
        </div>
      </form>
    </div>
  );
}
