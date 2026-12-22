import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { Plus, Search, Edit3, Trash2, Loader2, Upload } from 'lucide-react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { getRequest, uploadRequest, deleteRequest, extractErrorMessage } from '@/utils/request';
import { compressImageFile } from '@/utils/compressImage';
import { getImageUrl } from '@/utils/formatters';
import { useDebounce } from '@/hooks/useDebounce';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import { confirmDeleteToast } from '@/components/ConfirmToast';
import { TableSkeleton, EmptyState } from '@/components/LoadingSkeleton';

export default function AdminBannersPage() {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');

  const [form, setForm] = useState({
    title: '',
    subtitle: '',
    cta_text: 'Pesan Sekarang',
    cta_link: '',
    sort_order: 0,
    is_active: true,
  });

  const fetchBanners = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getRequest(API_ENDPOINTS.BANNERS.LIST, {
        page,
        limit,
        search: debouncedSearch,
      });
      setBanners(res.data || []);
      setPagination(res.pagination || { total: 0, totalPages: 1 });
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Gagal memuat banner.'));
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch]);

  useEffect(() => {
    fetchBanners();
  }, [fetchBanners]);

  const openCreateModal = () => {
    setEditing(null);
    setImageFile(null);
    setImagePreview('');
    setForm({
      title: '',
      subtitle: '',
      cta_text: 'Pesan Sekarang',
      cta_link: '',
      sort_order: 0,
      is_active: true,
    });
    setModalOpen(true);
  };

  const openEditModal = (banner) => {
    setEditing(banner);
    setImageFile(null);
    setImagePreview(getImageUrl(banner.image));
    setForm({
      title: banner.title || '',
      subtitle: banner.subtitle || '',
      cta_text: banner.cta_text || 'Pesan Sekarang',
      cta_link: banner.cta_link || '',
      sort_order: banner.sort_order || 0,
      is_active: Number(banner.is_active) === 1,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast.error('Judul banner wajib diisi.');
      return;
    }
    if (!editing && !imageFile) {
      toast.error('Gambar banner wajib diunggah.');
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title.trim());
      fd.append('subtitle', form.subtitle || '');
      fd.append('cta_text', form.cta_text || 'Pesan Sekarang');
      fd.append('cta_link', (form.cta_link || '').trim());
      fd.append('sort_order', String(form.sort_order || 0));
      fd.append('is_active', form.is_active ? '1' : '0');
      if (imageFile) fd.append('image', imageFile);

      if (editing) {
        await uploadRequest(API_ENDPOINTS.BANNERS.UPDATE(editing.id), fd, 'put');
        toast.success('Banner berhasil diperbarui!');
      } else {
        await uploadRequest(API_ENDPOINTS.BANNERS.CREATE, fd, 'post');
        toast.success('Banner baru berhasil ditambahkan!');
      }
      setModalOpen(false);
      fetchBanners();
    } catch (error) {
      toast.error(extractErrorMessage(error, 'Gagal menyimpan banner.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (banner) => {
    confirmDeleteToast({
      title: 'Hapus Banner',
      message: `Hapus banner "${banner.title}"?`,
      onConfirm: async () => {
        try {
          await deleteRequest(API_ENDPOINTS.BANNERS.DELETE(banner.id));
          toast.success('Banner berhasil dihapus.');
          fetchBanners();
        } catch (error) {
          toast.error(extractErrorMessage(error, 'Gagal menghapus banner.'));
        }
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Manajemen Banner</h2>
          <p className="text-sm text-slate-500">Atur banner promo yang tampil di halaman utama landing page katalog.</p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-700 text-white text-sm font-bold hover:bg-brand-800 transition shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Tambah Banner
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari judul banner..."
            className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-brand-600"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6">
        {loading ? (
          <TableSkeleton rows={4} cols={5} />
        ) : banners.length === 0 ? (
          <EmptyState title="Belum ada banner" description="Tambahkan banner promo untuk ditampilkan di halaman depan." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3 rounded-l-xl">Preview</th>
                  <th className="px-4 py-3">Judul & Subjudul</th>
                  <th className="px-4 py-3">Urutan</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 rounded-r-xl text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {banners.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <img src={getImageUrl(b.image)} alt={b.title} className="w-28 h-16 object-cover rounded-xl border border-slate-200" />
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{b.title}</p>
                      <p className="text-xs text-slate-500 line-clamp-1">{b.subtitle || '-'}</p>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-700">{b.sort_order}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          Number(b.is_active) === 1 ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {Number(b.is_active) === 1 ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(b)}
                        className="p-2 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 transition"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(b)}
                        className="p-2 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={page}
          limit={limit}
          total={pagination.total}
          totalPages={pagination.totalPages}
          onPageChange={setPage}
          onLimitChange={(val) => {
            setLimit(val);
            setPage(1);
          }}
        />
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Banner' : 'Tambah Banner Baru'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Judul Banner *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Contoh: Pemesanan Seragam Tahun 2027 Dibuka!"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:border-brand-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Subjudul / Deskripsi Singkat</label>
            <textarea
              rows={2}
              value={form.subtitle}
              onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:border-brand-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Teks Tombol</label>
              <input
                type="text"
                value={form.cta_text}
                onChange={(e) => setForm({ ...form, cta_text: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Link Tujuan (Opsional)</label>
              <input
                type="text"
                value={form.cta_link}
                onChange={(e) => setForm({ ...form, cta_link: e.target.value })}
                placeholder="/pelanggan-tetap (kosong = tanpa tombol)"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Urutan</label>
              <input
                type="number"
                value={form.sort_order}
                onChange={(e) => setForm({ ...form, sort_order: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                className="w-4 h-4 accent-brand-700"
              />
              Tampilkan Banner di Landing Page
            </label>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700">Gambar Banner (Rekomendasi 16:9) *</label>
            {imagePreview && (
              <img src={imagePreview} alt="Preview" className="w-full max-h-48 object-cover rounded-xl border border-slate-200" />
            )}
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-dashed border-brand-400 bg-brand-50/50 text-brand-800 text-xs font-semibold cursor-pointer">
              <Upload className="w-4 h-4" /> Pilih Gambar Banner
              <input
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const rawFile = e.target.files?.[0];
                  if (rawFile) {
                    const compressed = await compressImageFile(rawFile, { maxWidth: 1920, maxHeight: 1080, quality: 0.8 });
                    setImageFile(compressed);
                    setImagePreview(URL.createObjectURL(compressed));
                  }
                }}
                className="hidden"
              />
            </label>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-brand-700 text-white text-sm font-bold hover:bg-brand-800 disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Simpan Banner
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
